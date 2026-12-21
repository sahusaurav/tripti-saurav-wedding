require('../config/load-env');
const { createDatabase } = require('../api/database');
const { createRsvpService } = require('../api/rsvp-service');

const db = createDatabase();
const existing = db.prepare('SELECT COUNT(*) AS count FROM guests').get().count;
if (existing > 0) {
  console.log('Database already contains RSVPs; demo seed was not added.');
  db.close();
  process.exit(0);
}

const save = createRsvpService(db).save;
const examples = [
  {
    name: 'Demo Guest - Confirmed',
    contact: 'confirmed@example.test',
    side: 'BRIDE',
    status: 'YES',
    headcount: 2,
    plusOneNames: ['Demo Plus One'],
    events: ['mehendi', 'sangeet', 'phere', 'reception'],
    notes: 'Seeded demo record',
    travel: { mode: 'TRAIN', hub: 'RJN', arrivalAt: '2027-01-30T12:30:00+05:30', carrierNumber: 'DEMO-123' }
  },
  {
    name: 'Demo Guest - Tentative',
    contact: 'tentative@example.test',
    side: 'GROOM',
    status: 'TENTATIVE',
    tentativeConfirmBy: '2027-01-15',
    headcount: 1,
    plusOneNames: [],
    events: ['haldi', 'reception'],
    notes: 'Seeded demo record',
    travel: { mode: 'FLIGHT', hub: 'RPR', carrierNumber: 'DEMO-456' }
  }
];
examples.forEach((example) => {
  const record = save(example);
  console.log(`${record.name}: ${record.lookupCode}`);
});
db.close();
