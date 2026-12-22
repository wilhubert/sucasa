// One-off: recovers the 15 starter-property photos from the design exports'
// rendered screenshot (design-screens/.../bnb_roster_realistic_mario_3d_desktop/
// screen.png), because the hosted lh3.googleusercontent.com URLs in the design
// HTML now redirect to a Google sign-in page and are unrecoverable.
//
// The screenshot renders the same 15 photos the choose-guesthouse design uses
// (identical URL set). Card photos carry a small "Global"/"Local" badge in the
// top-left corner; we fill that area by mirroring the same strip from the
// photo's top-right (sky-like in these renders).
// Usage: node scripts/extract-property-images.mjs

import { writeFile } from 'node:fs/promises';
import sharp from '/Users/alex_daemen/node_modules/sharp/dist/index.cjs';

const SHOT =
  '../design-screens/stitch_cozy_guesthouse_collective/images/property-cards/' +
  'bnb_roster_realistic_mario_3d_desktop/screen.png';
const OUT_DIR = '../public/images/properties/';

// Row-major order of the roster grid (12 global, then 3 local).
const ORDER = [
  'iglu', 'ranch', 'treehouse', 'surfshack', 'teahouse', 'apartment',
  'bunker', 'hut', 'hanok', 'farm', 'boathouse', 'ruin',
  'bus', 'station', 'container',
];

const raw = await sharp(SHOT).raw().toBuffer({ resolveWithObject: true });
const { data } = raw;
const { width: W, height: H, channels: C } = raw.info;
const at = (x, y) => {
  const i = (y * W + x) * C;
  return (data[i] + data[i + 1] + data[i + 2]) / 3;
};
const nonWhite = (x, y) => at(x, y) < 236;

// --- Calibrate: find the photo bands along a vertical line in grid column 0.
// Column 0's photo center is around x=265 (page margin 88 + padding ~17 + ~160).
function findBands(x) {
  const bands = [];
  let start = -1;
  let gap = 0;
  for (let y = 0; y < H; y++) {
    if (nonWhite(x, y)) {
      if (start === -1) start = y;
      gap = 0;
    } else if (start !== -1) {
      if (++gap > 6) {
        if (y - gap - start >= 120) bands.push([start, y - gap - start]);
        start = -1;
        gap = 0;
      }
    }
  }
  return bands;
}

// Probe a few x values inside column 0 and keep the x with 5 clean bands.
let bands = [];
for (const x of [250, 265, 280, 300, 240]) {
  const b = findBands(x);
  if (b.length === 5) {
    bands = b;
    break;
  }
  if (b.length > bands.length) bands = b;
}
if (bands.length !== 5) throw new Error(`expected 5 photo bands, found ${bands.length}`);
console.log('bands:', JSON.stringify(bands));

// --- Calibrate columns: scan a horizontal line through the first band's center.
const yc = Math.round(bands[0][0] + bands[0][1] / 2);
function findCols(y) {
  const cols = [];
  let start = -1;
  let gap = 0;
  for (let x = 0; x < W; x++) {
    if (nonWhite(x, y)) {
      if (start === -1) start = x;
      gap = 0;
    } else if (start !== -1) {
      if (++gap > 6) {
        if (x - gap - start >= 250) cols.push([start, x - gap - start]);
        start = -1;
        gap = 0;
      }
    }
  }
  return cols;
}
let cols = findCols(yc);
if (cols.length !== 3) {
  for (const dy of [-40, 40, 60, -60]) {
    cols = findCols(yc + dy);
    if (cols.length === 3) break;
  }
}
if (cols.length !== 3) throw new Error(`expected 3 photo columns, found ${cols.length}`);
console.log('cols:', JSON.stringify(cols));

// --- Crop every card photo, patch the badge corner, save as JPEG.
// Badge estimate: top-2.5/left-2.5 (10px) chip ~60x23 + its soft shadow.
const BADGE_W = 78;
const BADGE_H = 40;

for (let i = 0; i < ORDER.length; i++) {
  const key = ORDER[i];
  const r = Math.floor(i / 3);
  const c = i % 3;
  const [x, w] = cols[c];
  const [y, h] = bands[r];
  const left = x + 2;
  const top = y + 2;
  const width = w - 4;
  const height = h - 4;

  const crop = await sharp(SHOT)
    .extract({ left, top, width, height })
    .toBuffer();

  // Patch the badge: overwrite the top-left area with the horizontally
  // mirrored strip from the photo's top-right corner.
  const badgeSrc = await sharp(SHOT)
    .extract({ left: left + width - BADGE_W, top, width: BADGE_W, height: BADGE_H })
    .flop()
    .toBuffer();

  const patched = await sharp(crop)
    .composite([{ input: badgeSrc, left: 0, top: 0 }])
    .jpeg({ quality: 88 })
    .toBuffer();

  await writeFile(`${OUT_DIR}${key}.jpg`, patched);

  const stats = await sharp(patched).stats();
  const sd = stats.channels
    .slice(0, 3)
    .map((s) => Math.round(s.stdev))
    .join('/');
  console.log(`${key}: ${width}x${height} stdev ${sd}`);
}

console.log(`\nExtracted ${ORDER.length} property photos to public/images/properties/`);
