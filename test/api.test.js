const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const { createApp } = require('../api/app');
const { createDatabase } = require('../api/database');
const { verifySignature } = require('../api/sheets-sync');
const { rsvpSchema } = require('../api/validation');

const validRsvp = {
  name: 'Demo Guest',
  contact: 'guest@example.test',
  status: 'YES',
  headcount: 2,
  plusOneNames: ['Additional Guest'],
  events: ['mehendi', 'reception'],
  notes: '',
  travel: { mode: 'TRAIN', hub: 'RJN', arrivalAt: '2027-01-30T12:30:00+05:30', carrierNumber: 'EX123' }
};

async function withServer(run, options = {}) {
  const db = createDatabase(':memory:');
  const app = createApp({
    db,
    adminToken: options.adminToken || 'test-admin-token',
    clock: options.clock,
    sheetsSyncConfig: options.sheetsSyncConfig
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run({ base, db, app });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    db.close();
  }
}

test('RSVP schema requires tentative date and rejects unexpected payload keys', () => {
  assert.equal(rsvpSchema.safeParse({ ...validRsvp, status: 'TENTATIVE' }).success, false);
  assert.equal(rsvpSchema.safeParse({ ...validRsvp, status: 'TENTATIVE', tentativeConfirmBy: '2027-01-15' }).success, true);
  assert.equal(rsvpSchema.safeParse({ ...validRsvp, admin: true }).success, false);
});

test('RSVP create, lookup, and edit persist normalized event and travel details', async () => {
  await withServer(async ({ base, db }) => {
    const createdResponse = await fetch(`${base}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validRsvp)
    });
    assert.equal(createdResponse.status, 201);
    const created = await createdResponse.json();
    assert.match(created.lookupCode, /^[A-F0-9]{32}$/);
    assert.deepEqual(created.events, ['mehendi', 'reception']);
    assert.equal(created.travel.hub, 'RJN');

    const lookup = await fetch(`${base}/api/rsvp/${created.lookupCode}`);
    assert.equal((await lookup.json()).name, 'Demo Guest');

    const updatedResponse = await fetch(`${base}/api/rsvp/${created.lookupCode}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validRsvp, status: 'TENTATIVE', tentativeConfirmBy: '2027-01-20', headcount: 3, events: ['sangeet'] })
    });
    assert.equal(updatedResponse.status, 200);
    const updated = await updatedResponse.json();
    assert.equal(updated.status, 'TENTATIVE');
    assert.equal(updated.headcount, 3);
    assert.deepEqual(updated.events, ['sangeet']);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM guests').get().count, 1);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM rsvps').get().count, 1);
  });
});

test('invalid submissions and unauthorized admin requests are rejected', async () => {
  await withServer(async ({ base }) => {
    const invalid = await fetch(`${base}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validRsvp, status: 'TENTATIVE' })
    });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).details[0].field, 'tentativeConfirmBy');

    const unauthorized = await fetch(`${base}/api/admin/rsvps`);
    assert.equal(unauthorized.status, 401);
    const disallowedOrigin = await fetch(`${base}/api/health`, { headers: { Origin: 'https://attacker.example' } });
    assert.equal(disallowedOrigin.status, 403);
    const sameOrigin = await fetch(`${base}/api/health`, { headers: { Origin: base } });
    assert.equal(sameOrigin.status, 200);
  });
});

test('admin stats and CSV export are authenticated and spreadsheet-safe', async () => {
  await withServer(async ({ base }) => {
    await fetch(`${base}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validRsvp, notes: '=HYPERLINK("https://example.test","open")' })
    });
    const headers = { Authorization: 'Bearer test-admin-token' };
    const statsResponse = await fetch(`${base}/api/admin/stats`, { headers });
    assert.equal(statsResponse.status, 200);
    const stats = await statsResponse.json();
    assert.equal(stats.responses, 1);
    assert.equal(stats.confirmedHeadcount, 2);
    assert.equal(stats.byEvent.mehendi, 2);

    const csvResponse = await fetch(`${base}/api/admin/export?format=csv`, { headers });
    assert.equal(csvResponse.status, 200);
    const csv = await csvResponse.text();
    assert.match(csv, /"'=HYPERLINK/);
    assert.equal((await fetch(`${base}/api/admin/export?format=xlsx`, { headers })).status, 400);
  });
});

test('RSVP submissions are rate limited by client IP', async () => {
  const now = 1_000_000;
  await withServer(async ({ base }) => {
    for (let index = 0; index < 12; index += 1) {
      const response = await fetch(`${base}/api/rsvp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      assert.equal(response.status, 400);
    }
    const limited = await fetch(`${base}/api/rsvp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(limited.status, 429);
  }, { clock: () => now });
});

test('optional Sheets outbox signs deliveries and retries failures without exposing payloads in logs', async () => {
  const secret = 'test-secret-with-more-than-thirty-two-characters';
  let now = Date.now();
  let callCount = 0;
  const deliveries = [];
  const logs = [];
  await withServer(async ({ base, db, app }) => {
    const response = await fetch(`${base}/api/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validRsvp)
    });
    assert.equal(response.status, 201);
    const created = await response.json();
    assert.equal(callCount, 0, 'the outbox does not send until the worker is explicitly started or dispatched');
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM rsvp_sync_outbox').get().count, 1);

    const updatedResponse = await fetch(`${base}/api/rsvp/${created.lookupCode}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validRsvp, status: 'TENTATIVE', tentativeConfirmBy: '2027-01-20' })
    });
    assert.equal(updatedResponse.status, 200);

    now = Date.now() + 1_000;
    const failed = await app.locals.sheetsSync.dispatchPending();
    assert.equal(failed, 0);
    assert.equal(db.prepare('SELECT attempts FROM rsvp_sync_outbox WHERE event_type = ?').get('created').attempts, 1);
    assert.equal(logs.length, 2);
    assert.ok(logs.every((line) => !line.includes(created.contact)));

    now += 31_000;
    const delivered = await app.locals.sheetsSync.dispatchPending();
    assert.equal(delivered, 2);
    assert.equal(app.locals.sheetsSync.pendingCount(), 0);
    assert.equal(deliveries.length, 2);
    const envelope = deliveries[0];
    assert.equal(verifySignature(secret, `${envelope.timestamp}.${envelope.payload}`, envelope.signature), true);
    const payload = JSON.parse(envelope.payload);
    assert.equal(payload.eventType, 'created');
    assert.equal(payload.rsvp.status, 'TENTATIVE');
  }, {
    sheetsSyncConfig: {
      webhookUrl: 'https://script.google.com/macros/s/test/exec',
      webhookSecret: secret,
      clock: () => now,
      logger: (line) => logs.push(line),
      fetchImpl: async (url, options) => {
        callCount += 1;
        if (callCount <= 2) return { ok: false, status: 503 };
        deliveries.push(JSON.parse(options.body));
        return { ok: true, status: 200 };
      }
    }
  });
});
