const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const sharp = require('sharp');

const imageDirectory = path.join(__dirname, '..', 'public', 'images');
const variants = [
  ['hero.jpg', 'hero.webp'],
  ['events-bg.jpg', 'events-bg.webp'],
  ['mehendi-poster.jpg', 'mehendi-poster.webp'],
  ['haldi-poster.jpg', 'haldi-poster.webp'],
  ['sangeet-poster.jpg', 'sangeet-poster.webp'],
  ['baraat-phere-poster.jpg', 'baraat-phere-poster.webp'],
  ['reception-poster.jpg', 'reception-poster.webp'],
  ...Array.from({ length: 8 }, (_, index) => {
    const name = `photo-${String(index + 1).padStart(2, '0')}`;
    return [`${name}.jpg`, `${name}.webp`];
  }),
  ['couple-avatar.gif', 'couple-avatar.webp']
];

test('optimized WebP assets preserve formats and reduce total image payload by at least 50%', async () => {
  let originalBytes = 0;
  let optimizedBytes = 0;

  for (const [originalName, optimizedName] of variants) {
    const originalPath = path.join(imageDirectory, originalName);
    const optimizedPath = path.join(imageDirectory, optimizedName);
    const originalSize = fs.statSync(originalPath).size;
    const optimizedSize = fs.statSync(optimizedPath).size;
    const metadata = await sharp(optimizedPath, { animated: true }).metadata();
    assert.equal(metadata.format, 'webp', optimizedName);
    assert.ok(metadata.width > 0 && metadata.height > 0, optimizedName);
    assert.ok(optimizedSize < originalSize, `${optimizedName} should be smaller than its fallback`);
    originalBytes += originalSize;
    optimizedBytes += optimizedSize;
  }

  const animated = await sharp(path.join(imageDirectory, 'couple-avatar.webp'), { animated: true }).metadata();
  assert.ok(animated.pages > 1, 'animated WebP should retain the welcome animation');
  assert.ok(optimizedBytes <= originalBytes / 2, 'optimized images should reduce the total payload by at least 50%');
});
