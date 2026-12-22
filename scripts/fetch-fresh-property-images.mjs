// One-off: the user re-exported the BnB roster with fresh hosted image URLs.
// Try to download the 15 property originals at full resolution; on success
// they replace the recovered screenshot crops in public/images/properties/.
// Usage: node scripts/fetch-fresh-property-images.mjs

import { readFile, writeFile } from 'node:fs/promises';

const ROSTER =
  '../design-screens/stitch_cozy_guesthouse_collective/images/property-cards/' +
  'bnb_roster_realistic_mario_3d_desktop/code.html';
const OUT = '../public/images/properties/';

const html = await readFile(ROSTER, 'utf8');

// alt text -> property key
const ALT_TO_KEY = [
  ['Transformed Passenger Bus', 'bus'],
  ['Renovated Train Station', 'station'],
  ['Converted Shipping Container', 'container'],
  ['Iglu in Nuuk', 'iglu'],
  ['Ranch in Texas', 'ranch'],
  ['Treehouse near the Amazon', 'treehouse'],
  ['Surfshack in Weligama', 'surfshack'],
  ['Teahouse in Istanbul', 'teahouse'],
  ['Apartment in Luanda', 'apartment'],
  ['Bunker in Berlin', 'bunker'],
  ['Mountain hut in Langza', 'hut'],
  ['Hanok in Seoul', 'hanok'],
  ['Farm in Saba', 'farm'],
  ['Boathouse on the River Nile', 'boathouse'],
  ['Stone Ruin in Syracuse', 'ruin'],
];

const keyForAlt = (alt) => ALT_TO_KEY.find(([frag]) => alt.startsWith(frag))?.[1];

const jobs = [];
for (const m of html.matchAll(/<img[^>]*?src="(https:\/\/lh3\.googleusercontent\.com\/[^"]+)"[^>]*?alt="([^"]*)"/g)) {
  const key = keyForAlt(m[2]);
  if (key) jobs.push({ key, url: m[1], alt: m[2] });
}
console.log('found', jobs.length, 'property images to fetch');

let ok = 0;
for (const { key, url } of jobs) {
  try {
    const res = await fetch(url);
    const buf = Buffer.from(await res.arrayBuffer());
    if (res.ok && buf[0] === 0xff && buf[1] === 0xd8) {
      await writeFile(OUT + key + '.jpg', buf);
      ok++;
      console.log(`${key}: ${res.status} ${(buf.length / 1024).toFixed(0)} kB`);
    } else {
      console.log(`${key}: NOT AN IMAGE (status ${res.status}, ${buf.slice(0, 30).toString().replace(/\s+/g, ' ')})`);
    }
  } catch (e) {
    console.log(`${key}: FETCH FAILED ${e.message}`);
  }
}
console.log(`\n${ok}/${jobs.length} originals downloaded.`);
