/**
 * @file Automated checks for the static invitation (Node's built-in test runner).
 * Run with `npm test`; no dependencies need to be installed.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

// Load the real content file into a sandbox so tests check the shipped configuration.
const site = path.join(__dirname, '..', 'public');
const read = (file) => fs.readFileSync(path.join(site, file), 'utf8');
const html = read('index.html');
const context = vm.createContext({ window: {} });
vm.runInContext(read('js/content/invitation.js'), context);
const config = context.window.WEDDING_CONFIG;

// Walk each directory segment to catch case mistakes even on Windows.
function assertAsset(from, url) {
  if (!/^\.{1,2}\//.test(url)) return;
  const target = path.resolve(site, path.dirname(from), url);
  const segments = path.relative(site, target).split(path.sep);
  let directory = site;
  for (const segment of segments) {
    assert.ok(fs.readdirSync(directory).includes(segment), `${from}: missing or mis-cased asset ${url}`);
    directory = path.join(directory, segment);
  }
  assert.ok(fs.statSync(directory).isFile(), `${from}: ${url} must be a file`);
}

// Every data-copy key in the HTML must resolve to non-empty text in the content file.
test('all guest-facing HTML bindings point to configured copy', () => {
  vm.runInContext(read('js/ui/render.js'), context);
  const nodes = [...html.matchAll(/data-copy="([^"]+)"(?: data-copy-attribute="([^"]+)")?/g)]
    .map(([, copy, copyAttribute]) => ({
      dataset: { copy, copyAttribute },
      setAttribute(name, value) { this[name] = value; }
    }));
  context.window.WeddingApp.renderCopy({ querySelectorAll: () => nodes }, config.copy);
  assert.ok(nodes.length > 0);
  for (const node of nodes) {
    assert.ok(node[node.dataset.copyAttribute || 'textContent']?.trim(), node.dataset.copy);
  }
});

test('Hindi covers all invitation copy and translates event and gallery text', () => {
  const browser = vm.createContext({ window: {} });
  vm.runInContext(read('js/content/hindi.js'), browser);
  const hindi = browser.window.WEDDING_HINDI;
  assert.equal(hindi.copy.cover.conjunction, 'संग');
  assert.ok(!JSON.stringify(hindi).includes('तृप्ति और सौरभ'));
  function checkCopy(base, translated) {
    for (const [key, value] of Object.entries(base)) {
      if (key === 'deviceFrame') continue;
      assert.ok(Object.hasOwn(translated, key), `Missing Hindi translation: ${key}`);
      if (typeof value === 'object') checkCopy(value, translated[key]);
      else if (typeof value === 'function') assert.match(translated[key](1, 'तस्वीर'), /[\u0900-\u097F]/u);
      else assert.ok(translated[key].trim(), key);
    }
  }
  checkCopy(config.copy, hindi.copy);
  const { name, address } = config.venue;
  checkCopy({ name, address }, hindi.venue);
  for (const event of config.events) {
    const fields = ['title', 'time', 'dressCode', 'imageAlt', 'description'];
    if (event.location) fields.push('location');
    for (const field of fields) assert.match(hindi.events[event.id][field], /[\u0900-\u097F]/u);
  }
  for (const { src } of config.photos) {
    const { alt, caption } = hindi.photos[path.basename(src)];
    assert.match(alt, /[\u0900-\u097F]/u);
    assert.match(caption, /[\u0900-\u097F]/u);
  }
  assert.match(hindi.rsvp.buttonLabel, /[\u0900-\u097F]/u);
});

test('Hindi mode hides translated poster date, time, and dress-code details', () => {
  const coverStyles = read('css/cover.css');
  const sectionStyles = read('css/sections.css');
  assert.doesNotMatch(coverStyles, /\.hero:lang\(hi\)\s+\.date-banner\s*\{\s*display:\s*none/s);
  assert.match(sectionStyles, /\.has-poster:lang\(hi\)\s+\.event-info\s*\{[^}]*display:\s*none/s);
});

test('Sangeet uses एवं and background audio preserves playback across tab switches', () => {
  const browser = vm.createContext({ window: {} });
  vm.runInContext(read('js/content/hindi.js'), browser);
  assert.match(
    browser.window.WEDDING_HINDI.events.sangeet.imageAlt,
    /तृप्ति एवं सौरभ/
  );
  assert.doesNotMatch(
    read('js/features/audio.js'),
    /visibilitychange|document\.hidden/
  );
});

test('Mehendi venue is grouped with event details beneath the poster', () => {
  const element = (tag) => ({
    tag,
    children: [],
    classList: { add() {} },
    setAttribute() {},
    append(...children) { this.children.push(...children); },
    appendChild(child) { this.append(child); }
  });
  const browser = vm.createContext({
    window: {},
    document: {
      createElement: element,
      createElementNS: (_, tag) => element(tag),
      createDocumentFragment: () => element('fragment')
    }
  });
  vm.runInContext(read('js/ui/render.js'), browser);
  let cards;
  browser.window.WeddingApp.renderEvents({
    replaceChildren(fragment) { cards = fragment.children; }
  }, config.events, config.copy.festivities);

  const details = cards[0].children.find((child) => child.className === 'event-details');
  const venue = details?.children.find((child) => child.className === 'event-location');
  assert.equal(details?.tag, 'p');
  assert.equal(venue?.tag, 'span');
  assert.equal(venue.textContent, 'Venue: Bride’s home, Rajnandgaon');
  assert.equal(venue.children.length, 0);
  assert.equal(cards[0].children[cards[0].children.indexOf(details) - 1].className, 'event-info');
  assert.ok(cards.slice(1).every((card) => card.children.every((child) => child.className !== 'event-details' || !child.children.some((nested) => nested.className === 'event-location'))));
});

// Catches broken paths, script syntax errors, and non-HTTPS external links before deploy.
test('the static site ships the files referenced by its HTML, styles, and event data', () => {
  for (const [, url] of html.matchAll(/(?:src|href|content)="(\.\/[^"]+)"/g)) {
    assertAsset('index.html', url);
    if (url.endsWith('.js')) new vm.Script(read(url), { filename: url });
    if (url.endsWith('.css')) {
      for (const [, asset] of read(url).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
        assertAsset(url, asset);
      }
    }
  }
  for (const asset of [config.audio.src, config.avatarGif.src, ...config.events.map((event) => event.image), ...config.photos.map((photo) => photo.src)]) {
    assertAsset('index.html', asset);
  }
  for (const url of [config.venue.mapsUrl, config.rsvp.formUrl]) {
    assert.equal(new URL(url).protocol, 'https:');
  }
});

// Uses a fake clock to check the countdown math and its zero clamp.
test('countdown renders remaining time and clamps to zero after the event begins', () => {
  let now = Date.parse('2027-02-01T11:29:00+05:30');
  let tick;
  const browser = vm.createContext({
    window: {},
    Date: class extends Date { static now() { return now; } },
    setInterval(callback) { tick = callback; }
  });
  vm.runInContext(read('js/features/countdown.js'), browser);
  const clock = { days: {}, hours: {}, minutes: {} };
  const values = () => Object.values(clock).map((unit) => unit.textContent);
  browser.window.WeddingApp.initCountdown(config.countdownTarget, clock);
  assert.deepEqual(values(), ['01', '00', '31']);
  now = Date.parse(config.countdownTarget) + 60_000;
  tick();
  assert.deepEqual(values(), ['00', '00', '00']);
  assert.throws(() => browser.window.WeddingApp.initCountdown('invalid', clock), /Invalid invitation countdown date/);
});

// Desktop windows must host the phone-width frame; phones and the framed copy must not.
test('only wide top-level windows switch to the phone-width frame', () => {
  const fakeWindow = (width, embedded = false) => {
    const win = { matchMedia: (query) => ({ matches: width >= Number(query.match(/\d+/)[0]) }) };
    win.self = win;
    win.top = embedded ? {} : win;
    return win;
  };
  // Load as a phone so the script's own start-up check doesn't touch the fake document.
  const browser = vm.createContext({ window: fakeWindow(390), document: {} });
  vm.runInContext(read('js/core/device-frame.js'), browser);
  const { shouldUseDeviceFrame } = browser.window.WeddingApp;

  assert.equal(shouldUseDeviceFrame(fakeWindow(1280)), true);
  assert.equal(shouldUseDeviceFrame(fakeWindow(390)), false);
  assert.equal(shouldUseDeviceFrame(fakeWindow(1280, true)), false);
});
