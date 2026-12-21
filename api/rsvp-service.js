const { randomBytes, randomUUID } = require('node:crypto');

function createRsvpService(db, { syncEnabled = false } = {}) {
  const findByCode = db.prepare(`
    SELECT g.id AS guestId, g.full_name AS name, g.email_or_phone AS contact, g.side,
      g.lookup_code AS lookupCode, r.id AS rsvpId, r.status, r.tentative_confirm_by AS tentativeConfirmBy,
      r.headcount, r.plus_one_names AS plusOneNames, r.notes, r.created_at AS createdAt, r.updated_at AS updatedAt,
      t.mode AS travelMode, t.hub AS travelHub, t.arrival_timestamp AS arrivalAt, t.carrier_number AS carrierNumber
    FROM guests g JOIN rsvps r ON r.guest_id = g.id
    LEFT JOIN travel_details t ON t.rsvp_id = r.id WHERE g.lookup_code = ?
  `);
  const eventsFor = db.prepare('SELECT event_slug FROM rsvp_events WHERE rsvp_id = ? ORDER BY event_slug');

  function getByCode(code) {
    const row = findByCode.get(code.toUpperCase());
    if (!row) return null;
    return {
      lookupCode: row.lookupCode,
      name: row.name,
      contact: row.contact,
      side: row.side,
      status: row.status,
      tentativeConfirmBy: row.tentativeConfirmBy,
      headcount: row.headcount,
      plusOneNames: JSON.parse(row.plusOneNames),
      notes: row.notes,
      events: eventsFor.all(row.rsvpId).map((event) => event.event_slug),
      travel: { mode: row.travelMode, hub: row.travelHub, arrivalAt: row.arrivalAt, carrierNumber: row.carrierNumber },
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  }

  function save(data, lookupCode) {
    const now = new Date().toISOString();
    const rsvpId = randomUUID();
    const code = lookupCode || randomBytes(16).toString('hex').toUpperCase();
    db.exec('BEGIN IMMEDIATE');
    try {
      if (lookupCode) {
        const existing = db.prepare('SELECT id FROM guests WHERE lookup_code = ?').get(lookupCode);
        if (!existing) {
          db.exec('ROLLBACK');
          return null;
        }
        const actualGuestId = existing.id;
        const current = db.prepare('SELECT id, created_at FROM rsvps WHERE guest_id = ?').get(actualGuestId);
        if (!current) throw new Error('Guest RSVP record is missing.');
        db.prepare('UPDATE guests SET full_name = ?, email_or_phone = ?, side = ?, updated_at = ? WHERE id = ?')
          .run(data.name, data.contact, data.side, now, actualGuestId);
        db.prepare(`UPDATE rsvps SET status = ?, tentative_confirm_by = ?, headcount = ?, plus_one_names = ?,
          notes = ?, updated_at = ? WHERE id = ?`)
          .run(data.status, data.tentativeConfirmBy || null, data.headcount, JSON.stringify(data.plusOneNames), data.notes, now, current.id);
        db.prepare('DELETE FROM rsvp_events WHERE rsvp_id = ?').run(current.id);
        db.prepare('DELETE FROM travel_details WHERE rsvp_id = ?').run(current.id);
        data.events.forEach((slug) => db.prepare('INSERT INTO rsvp_events (rsvp_id, event_slug) VALUES (?, ?)').run(current.id, slug));
        writeTravel(db, current.id, data.travel);
        if (syncEnabled) enqueueSync(db, lookupCode, 'updated', now);
        db.exec('COMMIT');
        return getByCode(lookupCode);
      }

      const actualGuestId = randomUUID();
      db.prepare(`INSERT INTO guests (id, full_name, email_or_phone, side, lookup_code, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(actualGuestId, data.name, data.contact, data.side, code, now, now);
      db.prepare(`INSERT INTO rsvps (id, guest_id, status, tentative_confirm_by, headcount, plus_one_names, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(rsvpId, actualGuestId, data.status, data.tentativeConfirmBy || null, data.headcount, JSON.stringify(data.plusOneNames), data.notes, now, now);
      data.events.forEach((slug) => db.prepare('INSERT INTO rsvp_events (rsvp_id, event_slug) VALUES (?, ?)').run(rsvpId, slug));
      writeTravel(db, rsvpId, data.travel);
      if (syncEnabled) enqueueSync(db, code, 'created', now);
      db.exec('COMMIT');
      return getByCode(code);
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  return { save, getByCode };
}

function enqueueSync(db, lookupCode, eventType, now) {
  db.prepare(`INSERT INTO rsvp_sync_outbox (event_id, lookup_code, event_type, created_at, next_attempt_at)
    VALUES (?, ?, ?, ?, ?)`).run(randomUUID(), lookupCode, eventType, now, now);
}

function writeTravel(db, rsvpId, travel = {}) {
  db.prepare(`INSERT INTO travel_details (rsvp_id, mode, hub, arrival_timestamp, carrier_number)
    VALUES (?, ?, ?, ?, ?)`).run(rsvpId, travel.mode || null, travel.hub || null, travel.arrivalAt || null, travel.carrierNumber || '');
}

module.exports = { createRsvpService };
