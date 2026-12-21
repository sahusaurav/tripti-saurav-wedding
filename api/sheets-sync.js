const { createHmac, timingSafeEqual } = require('node:crypto');

function createSheetsSync(db, {
  webhookUrl = process.env.RSVP_SYNC_WEBHOOK_URL,
  webhookSecret = process.env.RSVP_SYNC_WEBHOOK_SECRET,
  fetchImpl = globalThis.fetch,
  clock = Date.now,
  loadRsvp,
  logger = console.error
} = {}) {
  const configured = Boolean(webhookUrl || webhookSecret);
  if (configured && (!webhookUrl || !webhookSecret)) {
    throw new Error('Set both RSVP_SYNC_WEBHOOK_URL and RSVP_SYNC_WEBHOOK_SECRET to enable Sheets sync.');
  }
  if (configured) {
    const url = new URL(webhookUrl);
    if (url.protocol !== 'https:' || webhookSecret.length < 32) {
      throw new Error('Sheets sync requires an HTTPS URL and a webhook secret of at least 32 characters.');
    }
  }

  let inFlight = null;
  let interval = null;

  async function dispatchPending() {
    if (!configured) return 0;
    if (inFlight) return inFlight;
    inFlight = sendBatch();
    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  }

  async function sendBatch() {
    const now = clock();
    const rows = db.prepare(`SELECT event_id, lookup_code, event_type, attempts FROM rsvp_sync_outbox
      WHERE delivered_at IS NULL AND next_attempt_at <= ? ORDER BY created_at LIMIT 20`).all(new Date(now).toISOString());
    let delivered = 0;
    for (const row of rows) {
      try {
        const rsvp = loadRsvp(row.lookup_code);
        if (!rsvp) throw Object.assign(new Error('RSVP no longer exists.'), { syncStatus: 'RSVP_NOT_FOUND' });
        const payload = JSON.stringify({ eventId: row.event_id, eventType: row.event_type, rsvp });
        const timestamp = String(Math.floor(clock() / 1000));
        const signature = sign(webhookSecret, `${timestamp}.${payload}`);
        const response = await fetchImpl(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timestamp, payload, signature }),
          signal: AbortSignal.timeout(5000)
        });
        if (!response.ok) throw Object.assign(new Error('Webhook rejected the event.'), { syncStatus: `HTTP_${response.status}` });
        db.prepare('UPDATE rsvp_sync_outbox SET delivered_at = ?, last_error = NULL WHERE event_id = ?')
          .run(new Date(clock()).toISOString(), row.event_id);
        delivered += 1;
      } catch (error) {
        const attempts = row.attempts + 1;
        const retryAfter = Math.min(30_000 * (2 ** Math.min(row.attempts, 7)), 3_600_000);
        const nextAttempt = new Date(clock() + retryAfter).toISOString();
        const reason = error.syncStatus || (error.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK_ERROR');
        db.prepare(`UPDATE rsvp_sync_outbox SET attempts = ?, next_attempt_at = ?, last_error = ?
          WHERE event_id = ?`).run(attempts, nextAttempt, reason, row.event_id);
        logger(JSON.stringify({ event: 'rsvp_sync_failed', eventId: row.event_id, reason, attempts }));
      }
    }
    return delivered;
  }

  function start() {
    if (!configured || interval) return;
    dispatchPending().catch((error) => logger(JSON.stringify({ event: 'rsvp_sync_worker_failed', reason: error.name })));
    interval = setInterval(() => {
      dispatchPending().catch((error) => logger(JSON.stringify({ event: 'rsvp_sync_worker_failed', reason: error.name })));
    }, 30_000);
    interval.unref();
  }

  function stop() {
    if (interval) clearInterval(interval);
    interval = null;
  }

  function pendingCount() {
    return db.prepare('SELECT COUNT(*) AS count FROM rsvp_sync_outbox WHERE delivered_at IS NULL').get().count;
  }

  return { enabled: configured, dispatchPending, pendingCount, start, stop };
}

function sign(secret, value) {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function verifySignature(secret, value, signature) {
  const actual = Buffer.from(sign(secret, value), 'hex');
  let supplied;
  try { supplied = Buffer.from(signature, 'hex'); } catch { return false; }
  return actual.length === supplied.length && timingSafeEqual(actual, supplied);
}

module.exports = { createSheetsSync, sign, verifySignature };
