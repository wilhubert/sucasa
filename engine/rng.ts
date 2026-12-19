// Deterministic seeded RNG (mulberry32) with domain-separated streams so that
// adding a new random draw never changes the results of existing ones.

export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A seeded RNG for one purpose on one day: rngFor(seed, 'arrivals', day, homeId). */
export function rngFor(seed: number, ...parts: (string | number)[]): Rng {
  return mulberry32(hashString(`${seed}:${parts.join('/')}`));
}

export function randomInt(rng: Rng, minInclusive: number, maxExclusive: number): number {
  return minInclusive + Math.floor(rng() * (maxExclusive - minInclusive));
}

export function chance(rng: Rng, p: number): boolean {
  return rng() < p;
}

/** Weighted pick; weights need not sum to 1. */
export function weightedPick<T extends string>(rng: Rng, entries: readonly { id: T; weight: number }[]): T {
  const total = entries.reduce((sum, e) => sum + Math.max(0, e.weight), 0);
  let roll = rng() * total;
  for (const e of entries) {
    roll -= Math.max(0, e.weight);
    if (roll < 0) return e.id;
  }
  return entries[entries.length - 1].id;
}
