// One-off: re-crop the 15 property photos from the user's FRESH roster
// screenshot (the export landed with an updated layout), then diff against
// the current app images to see which artwork actually changed.
// Usage: node scripts/extract-fresh-crops.mjs

import { mkdirSync } from 'node:fs';
import sharp from '/Users/alex_daemen/node_modules/sharp/dist/index.cjs';

const SHOT =
  '../design-screens/stitch_cozy_guesthouse_collective/images/property-cards/' +
  'bnb_roster_realistic_mario_3d_desktop/screen.png';
const OUT = '/tmp/fresh-crops/';
const ORDER = [
  'iglu', 'ranch', 'treehouse', 'surfshack', 'teahouse', 'apartment',
  'bunker', 'hut', 'hanok', 'farm', 'boathouse', 'ruin',
  'bus', 'station', 'container',
];

mkdirSync(OUT, { recursive: true });

const raw = await sharp(SHOT).raw().toBuffer({ resolveWithObject: true });
const { data } = raw;
const { width: W, height: H, channels: C } = raw.info;
const lum = (x, y) => {
  const i = (y * W + x) * C;
  return (data[i] + data[i + 1] + data[i + 2]) / 3;
};

// Row bands: ink profile per y (count of non-white pixels across a horizontal
// slice of the page interior), then keep bands ~175px tall.
const X0 = 40, X1 = W - 40;
const rowInk = new Array(H).fill(0);
for (let y = 0; y < H; y++) {
  let n = 0;
  for (let x = X0; x < X1; x += 2) if (lum(x, y) < 236) n++;
  rowInk[y] = n;
}
const rowThresh = (X1 - X0) / 2 / 8; // ~12.5% of slice non-white
const bands = [];
{
  let start = -1, gap = 0;
  for (let y = 100; y < H; y++) {
    if (rowInk[y] > rowThresh) {
      if (start === -1) start = y;
      gap = 0;
    } else if (start !== -1) {
      if (++gap > 10) {
        const hgt = y - gap - start;
        if (hgt >= 140 && hgt <= 220) bands.push([start, hgt]);
        start = -1; gap = 0;
      }
    }
  }
}
console.log('bands:', JSON.stringify(bands));
if (bands.length !== 5) throw new Error('expected 5 bands, got ' + bands.length);

// Column edges: ink profile per x within band 0.
function columnsOf(band) {
  const [y0, hgt] = band;
  const ink = new Array(W).fill(0);
  for (let x = 0; x < W; x++) {
    let n = 0;
    for (let y = y0; y < y0 + hgt; y += 2) if (lum(x, y) < 236) n++;
    ink[x] = n;
  }
  const thresh = hgt / 2 / 8;
  const cols = [];
  let start = -1, gap = 0;
  for (let x = 0; x < W; x++) {
    if (ink[x] > thresh) {
      if (start === -1) start = x;
      gap = 0;
    } else if (start !== -1) {
      if (++gap > 10) {
        const w = x - gap - start;
        if (w >= 200) cols.push([start, w]);
        start = -1; gap = 0;
      }
    }
  }
  return cols;
}
// Use the band whose photos are most inked (row of darker scenes) to find
// columns, then verify every band yields the same three columns.
let cols = null;
for (const b of bands) {
  const c = columnsOf(b);
  if (c.length === 3) { cols = c; break; }
}
if (!cols) throw new Error('no band yielded 3 columns');
console.log('cols:', JSON.stringify(cols));

for (let i = 0; i < ORDER.length; i++) {
  const key = ORDER[i];
  const r = Math.floor(i / 3);
  const c = i % 3;
  const [x, w] = cols[c];
  const [y, hgt] = bands[r];
  await sharp(SHOT)
    .extract({ left: x + 2, top: y + 2, width: w - 4, height: hgt - 4 })
    .jpeg({ quality: 92 })
    .toFile(OUT + key + '.jpg');
}
console.log('cropped 15 to ' + OUT);

// Diff fresh crops against current app images at a common size.
for (const key of ORDER) {
  const a = await sharp(OUT + key + '.jpg').resize(260, 171, { fit: 'fill' }).raw().toBuffer();
  const b = await sharp('../public/images/properties/' + key + '.jpg')
    .resize(260, 171, { fit: 'fill' }).raw().toBuffer();
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
  console.log(key.padEnd(11), 'mean abs diff:', (diff / a.length).toFixed(1));
}
