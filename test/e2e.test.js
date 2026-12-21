const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const { chromium } = require('playwright');
const { createApp } = require('../api/app');
const { createDatabase } = require('../api/database');

const db = createDatabase(':memory:');
const server = http.createServer(createApp({ db, adminToken: 'e2e-test-only-token' }));
let browser;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
});

test.after(async () => {
  await browser?.close();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  db.close();
});

test('mobile guests can open the invitation, browse the lightbox, submit and update an RSVP', async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('#open-btn').click();
  await page.waitForFunction(() => !document.querySelector('#explore-btn').disabled, { timeout: 15_000 });
  await page.locator('#explore-btn').click();
  await page.waitForFunction(() => !document.querySelector('#invitation-content').hidden);
  assert.equal(await page.locator('#events-timeline article').count(), 5);

  await page.locator('#gallery').scrollIntoViewIfNeeded();
  await page.locator('.photo-card').first().click();
  assert.equal(await page.locator('#lightbox').isVisible(), true);
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('#lightbox-caption').textContent.includes('(2 / 8)'));
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#lightbox').isVisible(), false);

  await page.locator('#rsvp').scrollIntoViewIfNeeded();
  await page.locator('#rsvp-name').fill('Browser E2E Guest');
  await page.locator('#rsvp-contact').fill('e2e@example.test');
  await page.locator('#rsvp-status').selectOption('TENTATIVE');
  assert.equal(await page.locator('#tentative-field').isVisible(), true);
  await page.locator('#rsvp-confirm-by').fill('2027-01-20');
  await page.locator('input[name="events"][value="mehendi"]').check();
  await page.locator('#rsvp-submit').click();
  await page.waitForFunction(() => document.querySelector('#rsvp-feedback').textContent.includes('Save this edit code'));

  const lookupCode = await page.locator('#rsvp-lookup-code').inputValue();
  assert.match(lookupCode, /^[A-F0-9]{32}$/);
  await page.locator('#rsvp-lookup').click();
  await page.waitForFunction(() => document.querySelector('#rsvp-feedback').textContent.includes('ready to edit'));
  await page.locator('#rsvp-status').selectOption('YES');
  await page.locator('#rsvp-submit').click();
  await page.waitForFunction(() => document.querySelector('#rsvp-feedback').textContent.includes('Save this edit code'));

  const saved = await fetch(`${baseUrl}/api/rsvp/${lookupCode}`).then((response) => response.json());
  assert.equal(saved.status, 'YES');
  assert.deepEqual(saved.events, ['mehendi']);
  const noHorizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  assert.equal(noHorizontalOverflow, true);
  await page.close();
});

test('desktop opens the same mobile invitation inside the phone frame', async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  const invitation = page.frameLocator('iframe.device-frame');
  await invitation.locator('#open-btn').click();
  await invitation.locator('#avatar-intro').waitFor({ state: 'visible' });
  assert.equal(await invitation.locator('#explore-btn').isVisible(), true);
  await page.close();
});
