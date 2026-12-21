const HEADERS = [
  'Lookup code', 'Name', 'Contact', 'Family', 'Status', 'Confirm by',
  'Headcount', 'Additional guests', 'Events', 'Travel mode', 'Arrival hub',
  'Arrival time', 'Carrier', 'Notes', 'Last event'
];

function doPost(event) {
  const envelope = JSON.parse(event.postData.contents);
  const secret = PropertiesService.getScriptProperties().getProperty('RSVP_SYNC_WEBHOOK_SECRET');
  if (!secret || !validSignature(envelope, secret)) {
    throw new Error('Webhook signature rejected.');
  }

  const message = JSON.parse(envelope.payload);
  const rsvp = message.rsvp;
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName('Wedding RSVPs') || spreadsheet.insertSheet('Wedding RSVPs');
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

  const codeColumn = 1;
  const codeCells = sheet.getLastRow() > 1
    ? sheet.getRange(2, codeColumn, sheet.getLastRow() - 1, 1).getValues()
    : [];
  const existingIndex = codeCells.findIndex((row) => row[0] === rsvp.lookupCode);
  const rowNumber = existingIndex < 0 ? sheet.getLastRow() + 1 : existingIndex + 2;
  sheet.getRange(rowNumber, 1, 1, HEADERS.length).setValues([[
    safeCell(rsvp.lookupCode),
    safeCell(rsvp.name),
    safeCell(rsvp.contact),
    safeCell(rsvp.side),
    safeCell(rsvp.status),
    safeCell(rsvp.tentativeConfirmBy || ''),
    rsvp.headcount,
    safeCell(rsvp.plusOneNames.join(', ')),
    safeCell(rsvp.events.join(', ')),
    safeCell(rsvp.travel.mode || ''),
    safeCell(rsvp.travel.hub || ''),
    safeCell(rsvp.travel.arrivalAt || ''),
    safeCell(rsvp.travel.carrierNumber || ''),
    safeCell(rsvp.notes),
    safeCell(message.eventId)
  ]]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}

function safeCell(value) {
  const text = String(value == null ? '' : value);
  return /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
}

function validSignature(envelope, secret) {
  const timestamp = Number(envelope.timestamp);
  if (!Number.isFinite(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
  const bytes = Utilities.computeHmacSha256Signature(`${envelope.timestamp}.${envelope.payload}`, secret);
  const expected = bytes.map((byte) => (`0${(byte & 255).toString(16)}`).slice(-2)).join('');
  if (typeof envelope.signature !== 'string' || envelope.signature.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < expected.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ envelope.signature.charCodeAt(index);
  }
  return difference === 0;
}
