const path = require('node:path');
const sharp = require('sharp');

const imageDirectory = path.join(__dirname, '..', 'public', 'images');
const jpegAssets = [
  'hero.jpg',
  'events-bg.jpg',
  'mehendi-poster.jpg',
  'haldi-poster.jpg',
  'sangeet-poster.jpg',
  'baraat-phere-poster.jpg',
  'reception-poster.jpg',
  'photo-01.jpg',
  'photo-02.jpg',
  'photo-03.jpg',
  'photo-04.jpg',
  'photo-05.jpg',
  'photo-06.jpg',
  'photo-07.jpg',
  'photo-08.jpg'
];

async function optimize() {
  for (const asset of jpegAssets) {
    const source = path.join(imageDirectory, asset);
    const output = source.replace(/\.jpg$/, '.webp');
    const quality = asset.endsWith('-poster.jpg') ? 88 : 82;
    await sharp(source)
      .rotate()
      .resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true })
      .webp({ quality, effort: 5 })
      .toFile(output);
    console.log(`${asset} -> ${path.basename(output)}`);
  }

  await sharp(path.join(imageDirectory, 'couple-avatar.gif'), { animated: true })
    .webp({ quality: 76, effort: 4 })
    .toFile(path.join(imageDirectory, 'couple-avatar.webp'));
  console.log('couple-avatar.gif -> couple-avatar.webp (animated)');
}

optimize().catch((error) => {
  console.error('Media optimization failed:', error);
  process.exitCode = 1;
});
