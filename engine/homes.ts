// Home creation and stat clamping.

import type { GameConfig } from './config';
import type { GroupId, HomeState, LocationPresetId } from './types';

export function createHome(
  cfg: GameConfig,
  opts: {
    id: string;
    memberId: string;
    accommodation: string;
    group: GroupId;
    location: LocationPresetId;
    /** Player overrides for when the derived area data feels wrong (spec 5.7). */
    noise?: number;
    amenities?: number;
  }
): HomeState {
  const loc = cfg.locations[opts.location];
  const group = cfg.groups[opts.group];
  const home: HomeState = {
    id: opts.id,
    memberId: opts.memberId,
    accommodation: opts.accommodation,
    group: opts.group,
    location: opts.location,
    noise: opts.noise ?? loc.noise,
    amenities: opts.amenities ?? loc.amenities,
    level: cfg.home.initial.level,
    rate: cfg.home.initial.rate,
    cleanliness: cfg.home.initial.cleanliness,
    comfort: cfg.home.initial.comfort,
    fame: cfg.home.initial.fame,
    totalStays: 0,
    rooms: 0,
    actionCounts: {},
    reviews: [],
    ratingAdjustments: [],
  };
  home.noise = clampNoise(cfg, home.noise + group.inherentNoise);
  return home;
}

export function clampStat(cfg: GameConfig, v: number): number {
  return Math.max(cfg.home.statClamp.min, Math.min(cfg.home.statClamp.max, v));
}

export function clampFame(cfg: GameConfig, v: number): number {
  return Math.max(cfg.home.fameClamp.min, Math.min(cfg.home.fameClamp.max, v));
}

export function clampNoise(cfg: GameConfig, v: number): number {
  return Math.max(cfg.home.noiseClamp.min, Math.min(cfg.home.noiseClamp.max, v));
}

export function clampAmenities(cfg: GameConfig, v: number): number {
  return Math.max(cfg.home.amenitiesClamp.min, Math.min(cfg.home.amenitiesClamp.max, v));
}

/** Accommodation type can be switched during the opening window (spec 5.2). */
export function canSwitchAccommodation(cfg: GameConfig, day: number): boolean {
  return day <= cfg.home.switchWindowDays;
}
