const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');
const test = require('node:test');
const { createRequestObservability } = require('../api/observability');

test('request logs are structured, include correlation IDs, and redact RSVP lookup codes', async () => {
  const entries = [];
  const observability = createRequestObservability({ logger: (entry) => entries.push(JSON.parse(entry)) });
  const app = express();
  app.use(observability.middleware);
  app.get('/api/rsvp/:lookupCode', (req, res) => res.status(500).json({ error: 'test failure' }));
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const code = 'A'.repeat(32);

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/rsvp/${code}`);
    const requestId = response.headers.get('x-request-id');
    assert.match(requestId, /^[0-9a-f-]{36}$/i);
    assert.equal(response.status, 500);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }

  assert.deepEqual(observability.snapshot().apiRequests, 1);
  assert.equal(observability.snapshot().serverErrors, 1);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, '/api/rsvp/:lookupCode');
  assert.equal(JSON.stringify(entries).includes(code), false);
});
