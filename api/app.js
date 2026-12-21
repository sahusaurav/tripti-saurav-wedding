const express = require('express');
const path = require('node:path');
const { createDatabase } = require('./database');
const { eventSlugs, rsvpSchema } = require('./validation');
const { createRsvpService } = require('./rsvp-service');
const { createSheetsSync } = require('./sheets-sync');

const origins = new Set((process.env.CORS_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000').split(',').map((item) => item.trim()));
const rateWindowMs = 15 * 60 * 1000;
const rateLimit = 12;

function createApp({ db = createDatabase(), adminToken = process.env.ADMIN_API_TOKEN, clock = Date.now, sheetsSyncConfig } = {}) {
  const app = express();
  let service;
  const sheetsSync = createSheetsSync(db, {
    ...(sheetsSyncConfig || {}),
    loadRsvp: (lookupCode) => service.getByCode(lookupCode)
  });
  service = createRsvpService(db, { syncEnabled: sheetsSync.enabled });
  app.locals.sheetsSync = sheetsSync;
  const attempts = new Map();
  app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-Frame-Options', 'SAMEORIGIN');
    next();
  });
  app.use((req, res, next) => {
    const origin = req.get('origin');
    let sameOrigin = false;
    if (origin) {
      try { sameOrigin = new URL(origin).host === req.get('host'); } catch { sameOrigin = false; }
    }
    if (origin && (sameOrigin || origins.has(origin))) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    } else if (origin) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '16kb', strict: true }));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  function limitRequests(req, res, kind, limit) {
    const now = clock();
    const ip = `${kind}:${req.ip}`;
    const prior = attempts.get(ip) || [];
    const recent = prior.filter((time) => now - time < rateWindowMs);
    if (recent.length >= limit) {
      res.set('Retry-After', String(Math.ceil((recent[0] + rateWindowMs - now) / 1000)));
      res.status(429).json({ error: 'Too many requests. Please try again later.' });
      return false;
    }
    recent.push(now);
    attempts.set(ip, recent);
    if (attempts.size > 1000) {
      for (const [key, timestamps] of attempts) {
        if (timestamps.every((time) => now - time >= rateWindowMs)) attempts.delete(key);
      }
    }
    return true;
  }

  app.post('/api/rsvp', (req, res) => {
    if (!limitRequests(req, res, 'write', 12)) return;
    const parsed = rsvpSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please check the RSVP details.', details: parsed.error.issues.map(({ path: issuePath, message }) => ({ field: issuePath.join('.'), message })) });
    try {
      const record = service.save(parsed.data);
      res.status(201).json(record);
    } catch (error) {
      if (error.code?.startsWith('ERR_SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'This guest has already submitted an RSVP. Use the lookup code to update it.' });
      throw error;
    }
  });

  app.get('/api/rsvp/:lookupCode', (req, res) => {
    if (!limitRequests(req, res, 'lookup', 30)) return;
    if (!/^[A-F0-9]{32}$/i.test(req.params.lookupCode)) return res.status(404).json({ error: 'RSVP not found.' });
    const record = service.getByCode(req.params.lookupCode);
    return record ? res.json(record) : res.status(404).json({ error: 'RSVP not found.' });
  });

  app.patch('/api/rsvp/:lookupCode', (req, res) => {
    if (!limitRequests(req, res, 'lookup', 30)) return;
    if (!/^[A-F0-9]{32}$/i.test(req.params.lookupCode)) return res.status(404).json({ error: 'RSVP not found.' });
    const parsed = rsvpSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Please check the RSVP details.', details: parsed.error.issues.map(({ path: issuePath, message }) => ({ field: issuePath.join('.'), message })) });
    try {
      const record = service.save(parsed.data, req.params.lookupCode.toUpperCase());
      return record ? res.json(record) : res.status(404).json({ error: 'RSVP not found.' });
    } catch (error) {
      throw error;
    }
  });

  app.use('/api/admin', (req, res, next) => {
    if (!adminToken) return res.status(503).json({ error: 'Admin access is not configured.' });
    if (req.get('authorization') !== `Bearer ${adminToken}`) return res.status(401).json({ error: 'Authentication required.' });
    next();
  });

  app.get('/api/admin/rsvps', (req, res) => {
    const status = req.query.status;
    const event = req.query.event;
    const travel = req.query.travel;
    if (status && !['YES', 'TENTATIVE', 'NO'].includes(status)) return res.status(400).json({ error: 'Invalid status filter.' });
    if (event && !eventSlugs.includes(event)) return res.status(400).json({ error: 'Invalid event filter.' });
    if (travel && !['FLIGHT', 'TRAIN', 'BUS', 'CAR', 'LOCAL'].includes(travel)) return res.status(400).json({ error: 'Invalid travel filter.' });
    let rows = db.prepare(`SELECT g.full_name AS name, g.email_or_phone AS contact, g.side, g.lookup_code AS lookupCode,
      r.status, r.tentative_confirm_by AS tentativeConfirmBy, r.headcount, r.plus_one_names AS plusOneNames,
      r.notes, t.mode AS travelMode, t.hub AS travelHub, t.arrival_timestamp AS arrivalAt, t.carrier_number AS carrierNumber, r.id AS rsvpId
      FROM guests g JOIN rsvps r ON r.guest_id = g.id LEFT JOIN travel_details t ON t.rsvp_id = r.id ORDER BY g.full_name COLLATE NOCASE`).all();
    if (status) rows = rows.filter((row) => row.status === status);
    if (travel) rows = rows.filter((row) => row.travelMode === travel);
    if (event) {
      const matching = new Set(db.prepare('SELECT rsvp_id FROM rsvp_events WHERE event_slug = ?').all(event).map((row) => row.rsvp_id));
      rows = rows.filter((row) => matching.has(row.rsvpId));
    }
    res.json(rows.map(({ rsvpId, plusOneNames, ...row }) => ({
      ...row,
      plusOneNames: JSON.parse(plusOneNames),
      events: db.prepare('SELECT event_slug FROM rsvp_events WHERE rsvp_id = ? ORDER BY event_slug').all(rsvpId).map((item) => item.event_slug)
    })));
  });

  app.get('/api/admin/stats', (req, res) => {
    const counts = db.prepare(`SELECT COUNT(*) AS responses,
      COALESCE(SUM(CASE WHEN status = 'YES' THEN headcount ELSE 0 END), 0) AS confirmedHeadcount,
      SUM(CASE WHEN status = 'TENTATIVE' THEN 1 ELSE 0 END) AS tentative,
      SUM(CASE WHEN status = 'NO' THEN 1 ELSE 0 END) AS declined FROM rsvps`).get();
    const byEvent = Object.fromEntries(eventSlugs.map((slug) => [slug, db.prepare(`SELECT COALESCE(SUM(r.headcount), 0) AS count FROM rsvps r
      JOIN rsvp_events e ON e.rsvp_id = r.id WHERE e.event_slug = ? AND r.status = 'YES'`).get(slug).count]));
    res.json({ ...counts, tentative: counts.tentative || 0, declined: counts.declined || 0, byEvent });
  });

  app.get('/api/admin/export', (req, res) => {
    if (req.query.format && req.query.format !== 'csv') return res.status(400).json({ error: 'Only CSV export is supported.' });
    const rows = db.prepare(`SELECT g.full_name, g.email_or_phone, r.status, r.headcount, r.tentative_confirm_by,
      t.mode, t.hub, t.arrival_timestamp, t.carrier_number, r.notes
      FROM guests g JOIN rsvps r ON r.guest_id = g.id LEFT JOIN travel_details t ON t.rsvp_id = r.id ORDER BY g.full_name COLLATE NOCASE`).all();
    const headers = ['Guest', 'Contact', 'Status', 'Headcount', 'Confirm by', 'Travel mode', 'Arrival hub', 'Arrival time', 'Carrier', 'Notes'];
    const csv = [headers, ...rows.map((row) => Object.values(row))].map((row) => row.map(csvCell).join(',')).join('\r\n');
    res.type('text/csv').set('Content-Disposition', 'attachment; filename="wedding-rsvps.csv"').send(csv);
  });

  app.use((error, req, res, next) => {
    console.error(`Request ${req.method} ${req.path} failed:`, error.message);
    if (res.headersSent) return next(error);
    const status = error.type === 'entity.parse.failed' ? 400 : error.type === 'entity.too.large' ? 413 : 500;
    res.status(status).json({ error: status === 500 ? 'An unexpected server error occurred.' : 'The request body is invalid or too large.' });
  });

  return app;
}

function csvCell(value) {
  const text = value == null ? '' : String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

module.exports = { createApp };
