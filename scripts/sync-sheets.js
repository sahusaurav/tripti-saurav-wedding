require('../config/load-env');
const { createDatabase } = require('../api/database');
const { createRsvpService } = require('../api/rsvp-service');
const { createSheetsSync } = require('../api/sheets-sync');

const db = createDatabase();
const service = createRsvpService(db);
const sync = createSheetsSync(db, { loadRsvp: (lookupCode) => service.getByCode(lookupCode) });

if (!sync.enabled) {
  db.close();
  throw new Error('Configure both RSVP_SYNC_WEBHOOK_URL and RSVP_SYNC_WEBHOOK_SECRET before syncing.');
}

sync.dispatchPending()
  .then((delivered) => console.log(JSON.stringify({ delivered, pending: sync.pendingCount() })))
  .catch((error) => {
    console.error('Manual Sheets sync failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.close());
