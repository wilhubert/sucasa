import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import type { GameConfig } from './config';
import type { GameState, HomeDecisions, UpgradeStat } from './types';
import { createGame, playDay, previewDay } from './tick';
import { generateArrivals, eventForDay, previewArrivals } from './guests';
import { actionCost, applyActionEffects, canPerformAction, suggestedActions } from './actions';
import { hospitalityInfo, xpForStay } from './hospitality';
import { resolveChallenge } from './challenges';
import { applyCrossStay, canCrossStay, resolveWager, wagerScore } from './optional';

const cfg = CONFIG;

function newGame(seed = 42, overrides: Partial<GameConfig> = {}): GameState {
  const merged = { ...cfg, ...overrides } as GameConfig;
  return createGame({
    seed,
    groupName: 'Test collective',
    cfg: merged,
    homes: [{ memberId: 'm1', accommodation: 'apartment', group: 'pristine', location: 'oldTown' }],
  });
}

const welcome: HomeDecisions[] = [{ homeId: 'home-1', actions: [], welcome: true, challengeResponses: {} }];

describe('createGame (5.1)', () => {
  it('starts with the pot after paying for homes', () => {
    const s = newGame();
    expect(s.pot).toBe(400); // 1000 - 600
  });
});

describe('previewDay (section 3 daily flow)', () => {
  it('shows seeded arrivals, the event, suggestions and a price hint', () => {
    const s = newGame(7);
    const p = previewDay(s, cfg);
    expect(p.day).toBe(1);
    expect(p.eventId).toBe(eventForDay(cfg, 7, 1));
    expect(p.arrivals.length).toBeGreaterThan(0);
    expect(p.rating).toBeNull();
    expect(p.suggestions.length).toBeLessThanOrEqual(cfg.suggestedActionsCount);
    expect(p.priceHint.max).toBeGreaterThan(0);
  });
  it('is stable for a given seed', () => {
    expect(previewDay(newGame(7), cfg)).toEqual(previewDay(newGame(7), cfg));
  });
});

describe('playDay determinism and idempotence', () => {
  it('produces identical states for identical seeds and decisions', () => {
    const a = playDay(newGame(99), welcome, cfg);
    const b = playDay(newGame(99), welcome, cfg);
    expect(a.state).toEqual(b.state);
  });
  it('advances the day and appends a recap', () => {
    const { state, log } = playDay(newGame(99), welcome, cfg);
    expect(state.day).toBe(1);
    expect(state.log).toHaveLength(1);
    expect(log.potAfter).toBe(state.pot);
  });
});

describe('hosting through the tick (5.5)', () => {
  it('hosts fitting guests and applies wear', () => {
    let s = newGame(1234);
    // Find a seed-dependent set of arrivals; welcome them all at a low price.
    s = playDay(s, [{ ...welcome[0], rate: 40 }], cfg).state;
    const log = s.log[0];
    const successes = log.homes[0].results.filter((r) => r.status === 'success');
    expect(successes.length).toBeGreaterThan(0);
    expect(s.homes[0].totalStays).toBe(successes.length);
    expect(s.homes[0].cleanliness).toBe(60 - 15 * successes.length);
    expect(s.homes[0].comfort).toBe(50 - 5 * successes.length);
    expect(s.homes[0].reviews.length).toBe(successes.length);
  });
  it('gives hospitality XP for good stays', () => {
    let s = newGame(1234);
    s = playDay(s, [{ ...welcome[0], rate: 40 }], cfg).state;
    const scores = s.homes[0].reviews.map((r) => r.score);
    const expectedXp = scores.reduce((sum, sc) => sum + xpForStay(cfg, sc), 0);
    expect(s.hospitalityXp).toBe(expectedXp);
    expect(s.hospitalityXp).toBeGreaterThan(0);
  });
  it('enforces the bargain rule for a second stay', () => {
    // Exotic homes allow only one stay per day.
    const s = createGame({
      seed: 5,
      groupName: 't',
      cfg,
      homes: [{ memberId: 'm1', accommodation: 'houseboat', group: 'exotic', location: 'oldTown' }],
    });
    const after = playDay(s, [{ ...welcome[0], rate: 20 }], cfg).state;
    const successes = after.log[0].homes[0].results.filter((r) => r.status === 'success');
    expect(successes.length).toBeLessThanOrEqual(1);
  });
  it('runs absent homes in house-sitter mode and never blocks', () => {
    const twoHomes = createGame({
      seed: 21,
      groupName: 't',
      cfg,
      homes: [
        { memberId: 'm1', accommodation: 'apartment', group: 'pristine', location: 'oldTown' },
        { memberId: 'm2', accommodation: 'cottage', group: 'cozy', location: 'quietSuburb' },
      ],
    });
    // Only member 1 plays; member 2's home is absent (sitter).
    const { state } = playDay(twoHomes, welcome, cfg);
    expect(state.homes[1].totalStays).toBeGreaterThanOrEqual(0); // no throw, keeps running
    expect(state.pot).toBeGreaterThanOrEqual(0);
  });
  it('never lets the pot go negative', () => {
    let s = newGame(3);
    s.pot = 10;
    for (let i = 0; i < 10; i++) {
      s = playDay(s, welcome, cfg).state;
      expect(s.pot).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('actions through the tick (5.8)', () => {
  it('spends the pot and applies effects', () => {
    let s = newGame(11);
    const potBefore = s.pot;
    s = playDay(s, [{ ...welcome[0], actions: [{ id: 'clean' }] }], cfg).state;
    expect(s.pot).toBe(potBefore - 25 + s.log[0].homes[0].income - s.log[0].homes[0].upkeep);
    expect(s.log[0].spend).toBe(25 + s.log[0].homes[0].upkeep);
    expect(s.pot).toBe(potBefore + s.log[0].homes[0].income - s.log[0].spend);
    expect(s.homes[0].cleanliness).toBe(80 - 15 * (s.log[0].homes[0].results.filter((r) => r.status === 'success').length));
  });
  it('rejects upgrades past max level', () => {
    const s = newGame(11);
    s.homes[0].level = 4;
    expect(canPerformAction(cfg, s.homes[0], 'upgrade').ok).toBe(false);
  });
  it('upgrade costs 100 * level and raises the rate', () => {
    const s = newGame(11);
    expect(actionCost(cfg, 'upgrade', s.homes[0])).toBe(100);
    const home = structuredClone(s.homes[0]);
    applyActionEffects(cfg, home, 'upgrade', 'comfort' as UpgradeStat);
    expect(home.level).toBe(2);
    expect(home.rate).toBe(90);
    expect(home.comfort).toBe(70);
  });
});

describe('suggestedActions (5.8)', () => {
  it('recommends the highest-leverage fixes', () => {
    const home = structuredClone(newGame(1).homes[0]);
    home.cleanliness = 20;
    home.comfort = 50;
    const suggestions = suggestedActions(cfg, home, 'couple');
    expect(suggestions[0]).toBe('clean');
  });
});

describe('challenges through the tick (5.9)', () => {
  it('triggers at 2, 4 and 6 total guests, then on schedule', () => {
    let s = newGame(77);
    let challengeCount = 0;
    for (let day = 1; day <= 40; day++) {
      s = playDay(s, [{ ...welcome[0], rate: 30 }], cfg).state; // cheap: many successes
      const open = s.challenges.filter((c) => !c.resolved);
      if (open.length > 0) challengeCount = Math.max(challengeCount, s.challenges.length);
    }
    expect(challengeCount).toBeGreaterThanOrEqual(3);
  });
  it('resolves full/patch/ignore with the right economics', () => {
    let s = newGame(77);
    // play until a challenge exists
    for (let day = 1; day <= 6 && s.challenges.length === 0; day++) {
      s = playDay(s, [{ ...welcome[0], rate: 30 }], cfg).state;
    }
    expect(s.challenges.length).toBeGreaterThan(0);
    const ch = structuredClone(s.challenges[0]);
    const def = cfg.challenges.table[ch.type];
    const full = resolveChallenge(cfg, ch, 'full');
    const patch = resolveChallenge(cfg, ch, 'patch');
    const ignored = resolveChallenge(cfg, ch, 'ignore');
    const defaulted = resolveChallenge(cfg, ch, undefined);
    expect(full).toMatchObject({ cost: def.cost, rewardCoins: def.rewardCoins, rewardRating: def.rewardRating });
    expect(patch.cost).toBe(Math.round(def.cost * 0.5));
    expect(patch.rewardCoins).toBe(Math.round(def.rewardCoins * 0.5));
    expect(ignored.cost).toBe(0);
    expect(ignored.rewardRating).toBe(cfg.challenges.ignoreRatingPenalty);
    expect(defaulted.response).toBe(cfg.challenges.defaultResponse);
  });
  it('applies the default after the window when nobody answers', () => {
    let s = newGame(77);
    for (let day = 1; day <= 6 && s.challenges.filter((c) => !c.resolved).length === 0; day++) {
      s = playDay(s, [{ ...welcome[0], rate: 30 }], cfg).state;
    }
    const open = s.challenges.find((c) => !c.resolved);
    expect(open).toBeDefined();
    for (let i = 0; i < 5; i++) {
      s = playDay(s, welcome, cfg).state;
    }
    expect(s.challenges.find((c) => c.id === open!.id)?.resolved?.response).toBe(cfg.challenges.defaultResponse);
  });
});

describe('hospitality (section 2)', () => {
  it('is uncapped with visible milestones', () => {
    expect(hospitalityInfo(cfg, 0)).toMatchObject({ level: 1, nextLevelXp: 250 });
    expect(hospitalityInfo(cfg, 250)).toMatchObject({ level: 2, nextLevelXp: 750 });
    expect(hospitalityInfo(cfg, 10_000_000).level).toBeGreaterThan(280);
  });
});

describe('seasons (section 2)', () => {
  it('rolls over every lengthDays days and keeps everything', () => {
    const shortCfg = { ...cfg, season: { ...cfg.season, lengthDays: 2 } } as GameConfig;
    let s = createGame({ seed: 5, groupName: 't', cfg: shortCfg, homes: [{ memberId: 'm1', accommodation: 'apartment', group: 'pristine', location: 'oldTown' }] });
    s = playDay(s, welcome, shortCfg).state;
    expect(s.season.index).toBe(1);
    expect(s.log[0].seasonEnded).toBe(false);
    s = playDay(s, welcome, shortCfg).state;
    expect(s.log[1].seasonEnded).toBe(true);
    s = playDay(s, welcome, shortCfg).state;
    expect(s.season.index).toBe(2);
    expect(s.homes[0].reviews.length).toBeGreaterThan(0); // carried over
  });
});

describe('optional features (5.10)', () => {
  const twoHomes = () =>
    createGame({
      seed: 9,
      groupName: 't',
      cfg,
      pot: 500,
      homes: [
        { memberId: 'm1', accommodation: 'apartment', group: 'pristine', location: 'oldTown' },
        { memberId: 'm2', accommodation: 'cottage', group: 'cozy', location: 'quietSuburb' },
      ],
    });

  it('cross-stay gates on both homes and pays both', () => {
    const s = twoHomes();
    expect(canCrossStay(cfg, s.homes[0], s.homes[1])).toBe(false);
    for (const h of s.homes) {
      h.reviews.push(
        { day: 1, guestSegment: 'couple', score: 4.5, comment: '', breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: 0 } }
      );
      h.cleanliness = 60;
      h.comfort = 50;
    }
    const after = applyCrossStay(s, cfg);
    expect(after).not.toBeNull();
    expect(after!.pot).toBe(s.pot + cfg.crossStay.rewardCoins);
    expect(after!.homes.every((h) => h.cleanliness === 60 - cfg.crossStay.upkeepCleanliness)).toBe(true);
  });

  it('wager scores and pays thresholds', () => {
    const s = twoHomes();
    const score = wagerScore(cfg, s);
    const result = resolveWager(s, cfg, 'safe');
    expect(result).not.toBeNull();
    expect(result!.state.pot).toBe(s.pot - cfg.wager.stake + (score >= cfg.wager.safeThreshold ? cfg.wager.safePayout : 0));
    expect(result!.won).toBe(score >= cfg.wager.safeThreshold);
    expect(result!.state.pot).toBeGreaterThanOrEqual(0);
  });
});

describe('guest generation (5.3)', () => {
  it('is seeded and replayable', () => {
    const s = newGame(314);
    expect(generateArrivals(cfg, 314, 1, s.homes[0])).toEqual(generateArrivals(cfg, 314, 1, s.homes[0]));
    expect(generateArrivals(cfg, 314, 1, s.homes[0])).not.toEqual(generateArrivals(cfg, 314, 2, s.homes[0]));
  });
});

describe('turning guests away (per-arrival refusal)', () => {
  it('declined arrivals never stay; the rest of the day is untouched', () => {
    const base = playDay(newGame(77), welcome, cfg);
    const baseStays = base.log.homes[0].results.filter((r) => r.status === 'success').length;
    expect(baseStays).toBeGreaterThan(0); // seed 77 books someone on day 1

    const arrivals = generateArrivals(cfg, 77, 1, newGame(77).homes[0]);
    const allDeclined: HomeDecisions[] = [
      { ...welcome[0], declinedGuestIds: arrivals.map((a) => a.id) },
    ];
    const played = playDay(newGame(77), allDeclined, cfg);
    expect(played.log.homes[0].results).toEqual([]);
    expect(played.state.homes[0].totalStays).toBe(0);
    expect(played.log.homes[0].income).toBe(0);
  });

  it('declining one guest leaves the others bookable', () => {
    const arrivals = generateArrivals(cfg, 77, 1, newGame(77).homes[0]);
    const oneDeclined: HomeDecisions[] = [{ ...welcome[0], declinedGuestIds: [arrivals[0].id] }];
    const a = playDay(newGame(77), oneDeclined, cfg);
    const b = playDay(newGame(77), oneDeclined, cfg);
    expect(a.state).toEqual(b.state); // deterministic with refusals
    const stays = a.log.homes[0].results.filter((r) => r.status === 'success').length;
    const base = playDay(newGame(77), welcome, cfg);
    const baseStays = base.log.homes[0].results.filter((r) => r.status === 'success').length;
    expect(stays).toBeLessThanOrEqual(baseStays);
  });

  it('charges fame for each turned-away guest who would have booked', () => {
    const home = newGame(77).homes[0];
    const previews = previewArrivals(cfg, 77, 1, home);
    const wouldBook = previews.filter((p) => p.fits).length;
    expect(wouldBook).toBeGreaterThan(0); // seed 77 has at least one eager guest

    const allDeclined: HomeDecisions[] = [
      { ...welcome[0], declinedGuestIds: previews.map((p) => p.id) },
    ];
    const played = playDay(newGame(77), allDeclined, cfg);
    // Initial fame 20, no stays (so no wear), one penalty per would-be booking.
    expect(played.state.homes[0].fame).toBe(20 + wouldBook * cfg.refusal.famePenalty);
    expect(played.log.homes[0].refusedFame).toBe(wouldBook * cfg.refusal.famePenalty);
  });

  it('refusing guests who could not have booked costs nothing', () => {
    const s = newGame(77);
    s.homes[0].cleanliness = 0; // nobody passes the cleanliness gates
    const ids = generateArrivals(cfg, 77, 1, s.homes[0]).map((a) => a.id);
    const played = playDay(s, [{ ...welcome[0], declinedGuestIds: ids }], cfg);
    expect(played.state.homes[0].fame).toBe(20);
    expect(played.log.homes[0].refusedFame).toBe(0);
  });
});

describe('breakfast service', () => {
  it('charges per hosted guest, logs the service and keeps reviews happier', () => {
    const base = newGame(7);
    const plain = playDay(base, welcome, cfg);
    const fed = playDay(base, [{ ...welcome[0], serveBreakfast: true }], cfg);

    const stays = plain.log.homes[0].results.filter((r) => r.status === 'success');
    expect(stays.length).toBeGreaterThan(0);

    // Pot difference is exactly the per-guest cost; the ledger names it.
    expect(fed.state.pot).toBe(
      plain.state.pot - cfg.hosting.breakfast.costPerGuest * stays.length
    );
    expect(fed.log.homes[0].breakfastServed).toBe(stays.length);
    expect(
      fed.state.ledger.some((e) => e.label.startsWith('Breakfast service'))
    ).toBe(true);

    // Every served review carries the breakfast bonus.
    const fedReviews = fed.log.homes[0].results.filter((r) => r.review);
    expect(fedReviews.length).toBe(stays.length);
    for (const r of fedReviews) {
      expect(r.review!.breakdown.breakfast).toBe(cfg.hosting.breakfast.reviewBonus);
    }
  });

  it('costs nothing on a day without guests', () => {
    // Seed 3 with a rate far above every budget: nobody books.
    const base = newGame(3);
    base.homes[0].rate = 999;
    const plain = playDay(base, welcome, cfg);
    const fed = playDay(base, [{ ...welcome[0], serveBreakfast: true }], cfg);
    expect(fed.state.pot).toBe(plain.state.pot);
    expect(fed.log.homes[0].breakfastServed).toBeUndefined();
  });
});
