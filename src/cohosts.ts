// The co-hosts: static placeholder friends (multiplayer comes at milestone 4).
// Times come live from Intl.DateTimeFormat; distances from client-side
// haversine math. Map pins, SVG arc endpoints and unlock lists follow the
// fixed presets in the design spec.

import type { LocationPresetId } from '../engine/types';

export interface CoHost {
  id: string;
  name: string;
  city: string;
  house: string;
  timeZone: string;
  lat: number;
  lon: number;
  status: string;
  img: string;
  /** Pin position on the illustrated map, as % of the frame. */
  pin: { left: number; top: number };
  /** Arc endpoint on the 400x300 SVG overlay, and the Bézier control point. */
  svg: { x: number; y: number };
  ctrl: { x: number; y: number };
  /** Dashed arc styling from the design. */
  arc: { stroke: string; width: number; opacity: number };
  /** Pin avatar ring color class from the design. */
  ring: string;
  /** Float animation variant: staggered so the pins don't bob in unison. */
  float: 'pin' | 'delayed';
}

// Local assets served from public/images/ (Vite serves /images/* as-is).
export const IMAGES = {
  worldMap: '/images/world-map.jpg',
  treehut: '/images/treehut.jpg',
  houseboat: '/images/houseboat.jpg',
  loft: '/images/loft.jpg',
  cottage: '/images/cottage.jpg',
  manor: '/images/manor.jpg',
};

export const CO_HOSTS: CoHost[] = [
  {
    id: 'maya',
    name: 'Maya',
    city: 'Utrecht',
    house: 'Canal Houseboat',
    timeZone: 'Europe/Amsterdam',
    lat: 52.09,
    lon: 5.12,
    status: 'Rainy morning · Brewing mint tea',
    img: IMAGES.houseboat,
    pin: { left: 55, top: 29 },
    svg: { x: 220, y: 87 },
    ctrl: { x: 148, y: 52 },
    arc: { stroke: '#FFF8F6', width: 2.2, opacity: 0.92 },
    ring: 'ring-light-tertiary',
    float: 'delayed',
  },
  {
    id: 'mateo',
    name: 'Mateo',
    city: 'Lisbon',
    house: 'Terracotta Loft',
    timeZone: 'Europe/Lisbon',
    lat: 38.72,
    lon: -9.14,
    status: 'Sunny breeze · Opening shutters',
    img: IMAGES.loft,
    pin: { left: 43, top: 45 },
    svg: { x: 172, y: 135 },
    ctrl: { x: 124, y: 148 },
    arc: { stroke: '#FFF8F6', width: 2, opacity: 0.85 },
    ring: 'ring-light-secondary',
    float: 'pin',
  },
  {
    id: 'kenji',
    name: 'Kenji',
    city: 'Kyoto',
    house: 'Cedar Cottage',
    timeZone: 'Asia/Tokyo',
    lat: 35.01,
    lon: 135.77,
    status: 'Golden hour · Paper lanterns lit',
    img: IMAGES.cottage,
    pin: { left: 82, top: 38 },
    svg: { x: 328, y: 114 },
    ctrl: { x: 204, y: 42 },
    arc: { stroke: '#D8ECEF', width: 2.2, opacity: 0.92 },
    ring: 'ring-light-primary-container',
    float: 'delayed',
  },
];

/** Unlocked guesthouse metadata for the co-host map's unlock chips. */
export const UNLOCK_META: Record<string, { icon: string; label: string; color: string }> = {
  treehouse: { icon: 'park', label: 'Treehut', color: 'text-success' },
  cottage: { icon: 'cottage', label: 'Cottage', color: 'text-light-primary' },
  houseboat: { icon: 'directions_boat', label: 'Houseboat', color: 'text-light-tertiary' },
  loft: { icon: 'apartment', label: 'Terracotta Loft', color: 'text-light-secondary' },
  manorWing: { icon: 'castle', label: 'Manor', color: 'text-light-primary' },
};

/** Player home-base city presets (map pin, SVG arc start, unlocks). */
export const HOME_BASE_CITIES = [
  {
    id: 'portland',
    label: 'Portland',
    lat: 45.52,
    lon: -122.68,
    timeZone: 'America/Los_Angeles',
    pin: { left: 19, top: 34 },
    svg: { x: 76, y: 102 },
    unlocks: ['treehouse', 'cottage'],
  },
  {
    id: 'austin',
    label: 'Austin',
    lat: 30.27,
    lon: -97.74,
    timeZone: 'America/Chicago',
    pin: { left: 23, top: 41 },
    svg: { x: 92, y: 123 },
    unlocks: ['cottage', 'loft'],
  },
  {
    id: 'vancouver',
    label: 'Vancouver',
    lat: 49.28,
    lon: -123.12,
    timeZone: 'America/Vancouver',
    pin: { left: 18, top: 29 },
    svg: { x: 72, y: 87 },
    unlocks: ['houseboat', 'treehouse'],
  },
] as const;

export interface YourSpot {
  label: string;
  lat: number;
  lon: number;
  timeZone: string;
  pin: { left: number; top: number };
  svg: { x: number; y: number };
  unlocks: readonly string[];
}

const CITY_OF = (id: string) => HOME_BASE_CITIES.find((c) => c.id === id) ?? HOME_BASE_CITIES[0];

export const DEFAULT_SPOT: YourSpot = CITY_OF('portland');

/** Neighborhood feel presets (co-host map display values + unlocks). */
export const FEEL_PRESETS: {
  id: LocationPresetId;
  label: string;
  noise: number;
  amenities: number;
  unlocks: string[];
}[] = [
  { id: 'quietSuburb', label: 'Quiet suburb', noise: 2, amenities: 6, unlocks: ['treehouse', 'cottage'] },
  { id: 'canalSide', label: 'Canal side', noise: 4, amenities: 7, unlocks: ['houseboat', 'cottage'] },
  { id: 'oldTown', label: 'Old town', noise: 5, amenities: 9, unlocks: ['loft', 'cottage'] },
  { id: 'stationArea', label: 'Station area', noise: 8, amenities: 9, unlocks: ['loft', 'manorWing'] },
];

/** Great-circle distance between two coordinates, in km. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km: number): string {
  return `${Math.round(km).toLocaleString('en')} km`;
}

/** Live local time in a zone, e.g. "09:20". */
export function localTimeIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(now);
}

/** Whole-hour difference between two zones relative to the player, e.g. "+9h". */
export function hourDiffFrom(playerZone: string, otherZone: string, now: Date = new Date()): string {
  const hourFmt = (tz: string) =>
    Number(
      new Intl.DateTimeFormat('en-GB', { hour: 'numeric', timeZone: tz, hour12: false }).format(now)
    );
  const diff = Math.round((hourFmt(otherZone) - hourFmt(playerZone) + 36) % 24);
  if (diff === 0) return 'same time';
  const sign = diff <= 12 ? '+' : '-';
  const mag = diff <= 12 ? diff : 24 - diff;
  return `${sign}${mag}h`;
}

/**
 * Cities we can pin exactly: the co-host cities plus the home-base presets.
 * A GPS fix within SNAP_KM of one of these reuses its hand-tuned pin, label
 * and time zone so the stylized map stays coherent.
 */
const KNOWN_CITY_SPOTS: {
  label: string;
  lat: number;
  lon: number;
  timeZone: string;
  pin: { left: number; top: number };
  svg: { x: number; y: number };
}[] = [
  ...CO_HOSTS.map((m) => ({
    label: m.city,
    lat: m.lat,
    lon: m.lon,
    timeZone: m.timeZone,
    pin: m.pin,
    svg: m.svg,
  })),
  ...HOME_BASE_CITIES.map((c) => ({
    label: c.label,
    lat: c.lat,
    lon: c.lon,
    timeZone: c.timeZone,
    pin: { ...c.pin },
    svg: { ...c.svg },
  })),
];

const SNAP_KM = 150;

/**
 * Project lat/lon onto the 400x300 SVG overlay of the illustrated map. The
 * map is stylized, so this is a best-fit linear projection calibrated on the
 * known city pins (least squares over the six fixed presets).
 */
function projectOntoMap(lat: number, lon: number): { x: number; y: number } {
  return { x: Math.round(0.999 * lon + 195.27), y: Math.round(187.49 - 1.901 * lat) };
}

/** Build a home-base spot from GPS coordinates. */
export function spotFromCoords(lat: number, lon: number): YourSpot {
  const known = KNOWN_CITY_SPOTS.find((k) => distanceKm(lat, lon, k.lat, k.lon) <= SNAP_KM);
  const timeZone = known
    ? known.timeZone
    : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const label =
    known?.label ?? timeZone.split('/').pop()?.replace(/_/g, ' ') ?? 'Your area';
  const svg = known ? known.svg : projectOntoMap(lat, lon);
  const pin = known ? known.pin : { left: (svg.x / 400) * 100, top: (svg.y / 300) * 100 };
  // Unlocks are display chips on the map; borrow them from the nearest
  // home-base preset so a custom spot still shows a sensible set.
  const base = HOME_BASE_CITIES.reduce((best, c) =>
    distanceKm(lat, lon, c.lat, c.lon) < distanceKm(lat, lon, best.lat, best.lon) ? c : best
  );
  return { label, lat, lon, timeZone, pin, svg, unlocks: base.unlocks };
}

/**
 * Ask the browser's built-in Geolocation API for the player's position and
 * translate it into a home-base spot on the illustrated map. Resolves to null
 * when geolocation is unavailable, the permission prompt is denied, or the
 * request times out — callers then keep the current spot.
 */
export function fetchGpsSpot(): Promise<YourSpot | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(spotFromCoords(pos.coords.latitude, pos.coords.longitude)),
      () => resolve(null),
      { timeout: 30_000, maximumAge: 600_000 }
    );
  });
}
