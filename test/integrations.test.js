const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

test('Google Apps Script webhook adapter parses as JavaScript', () => {
  const file = path.join(__dirname, '..', 'integrations', 'google-sheets', 'Code.gs');
  new vm.Script(fs.readFileSync(file, 'utf8'), { filename: file });
});
