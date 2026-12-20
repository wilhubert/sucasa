// v0.3 economy rules: level-scaled action costs, the growth coin sink, and
// logarithmic soundproofing with a per-group noise floor.
// See docs/simulation-report.md "Tuning pass (v0.2 -> v0.3)".

import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import type { HomeState } from './types';
import {
  actionCost,
  applyActionEffects,
  canPerformAction,
  maxRoomsForLevel,
  nextSoundproofReduction,
  noiseFloorFor,
  soundproofReduction,
} from './actions';
import { createGame, playDay } from './tick';

const cfg = CONFIG;

function makeHome(overrides: Partial<HomeState> = {}): HomeState {
  return {
    id: 'home-1',
    memberId: 'member-1',
    accommodation: 'apartment',
    group: 'pristine',
    location: 'oldTown',
    noise: 7,
    amenities: 9,
    level: 1,
    rate: 80,
    cleanliness: 60,
    comfort: 50,
    fame: 20,
    totalStays: 0,
    rooms: 0,
    actionCounts: {},
    reviews: [],
    ratingAdjustments: [],
    ...overrides,
  };
}

describe('action costs scale with home level (v0.3)', () => {
  it('keeps the spec cost at level 1 and scales up with level', () => {
    expect(actionCost(cfg, 'clean', makeHome({ level: 1 }))).toBe(25);
    expect(actionCost(cfg, 'clean', makeHome({ level: 3 }))).toBe(50); // 25 * (1 + 2/2)
    expect(actionCost(cfg, 'soundproof', makeHome({ level: 2 }))).toBe(90); // 60 * 1.5
    // Upgrade keeps its own spec formula: 100 * level.
    expect(actionCost(cfg, 'upgrade', makeHome({ level: 2 }))).toBe(200);
  });
});

describe('growth: the per-group coin sink (v0.3)', () => {
  it('is gated by home level: level 1 buys nothing, each level adds one slot', () => {
    expect(maxRoomsForLevel(makeHome({ level: 1 }))).toBe(0);
    expect(maxRoomsForLevel(makeHome({ level: 4 }))).toBe(3);
    expect(canPerformAction(cfg, makeHome({ level: 1 }), 'growth').ok).toBe(false);
    expect(canPerformAction(cfg, makeHome({ level: 2 }), 'growth').ok).toBe(true);
  });

  it('escalates in cost and adds stay capacity through the tick', () => {
    const home = makeHome({ level: 2 });
    expect(actionCost(cfg, 'growth', home)).toBe(400);
    applyActionEffects(cfg, home, 'growth');
    expect(home.rooms).toBe(1);
    expect(actionCost(cfg, 'growth', home)).toBe(800);
    // Two rooms need level 3.
    expect(canPerformAction(cfg, home, 'growth').ok).toBe(false);
    home.level = 3;
    expect(canPerformAction(cfg, home, 'growth').ok).toBe(true);
  });

  it('lets a purchased room host one more guest per day', () => {
    // Exotic homes allow one stay per day at the base; a bought site adds one.
    let state = createGame({
      seed: 5,
      groupName: 't',
      cfg,
      homes: [{ memberId: 'm1', accommodation: 'houseboat', group: 'exotic', location: 'oldTown' }],
    });
    // Give the home level 2 and one growth purchase, then price at a bargain
    // so the second-stay rule allows filling both slots.
    state.homes[0].level = 2;
    state.homes[0].rooms = 1;
    state.homes[0].rate = 40;
    let maxStays = 0;
    for (let day = 1; day <= 10; day++) {
      const played = playDay(state, [
        { homeId: 'home-1', actions: [], welcome: true, challengeResponses: {} },
      ], cfg);
      state = played.state;
      const successes = played.log.homes[0].results.filter((r) => r.status === 'success').length;
      maxStays = Math.max(maxStays, successes);
    }
    expect(maxStays).toBeGreaterThan(1);
  });
});

describe('soundproof: logarithmic returns and a per-group floor (v0.3)', () => {
  it('shrinks marginal gains logarithmically and blocks zero-gain purchases', () => {
    // base 2: cumulative round(2 * log2(1 + n)) = 2, 3, 4, 5, 5, ...
    expect(soundproofReduction(cfg, 0)).toBe(0);
    expect(soundproofReduction(cfg, 1)).toBe(2);
    expect(soundproofReduction(cfg, 2)).toBe(3);
    expect(soundproofReduction(cfg, 4)).toBe(5);
    const home = makeHome({ noise: 7 });
    expect(nextSoundproofReduction(cfg, home)).toBe(2);
    applyActionEffects(cfg, home, 'soundproof');
    expect(home.noise).toBe(5);
    expect(nextSoundproofReduction(cfg, home)).toBe(1);
    applyActionEffects(cfg, home, 'soundproof');
    expect(home.noise).toBe(4);
    home.actionCounts.soundproof = 4; // total reduction now capped at 5
    expect(nextSoundproofReduction(cfg, home)).toBe(0);
    expect(canPerformAction(cfg, home, 'soundproof').ok).toBe(false);
  });

  it('never removes the group inherent noise: Pristine keeps its weakness', () => {
    expect(noiseFloorFor(cfg, makeHome({ group: 'pristine' }))).toBe(2);
    expect(noiseFloorFor(cfg, makeHome({ group: 'exotic', noise: 0 }))).toBe(0);
    const home = makeHome({ group: 'pristine', noise: 7 });
    for (let i = 0; i < 10; i++) {
      if (!canPerformAction(cfg, home, 'soundproof').ok) break;
      applyActionEffects(cfg, home, 'soundproof');
    }
    expect(home.noise).toBeGreaterThanOrEqual(2);
    expect(canPerformAction(cfg, home, 'soundproof').ok).toBe(false);
  });
});
