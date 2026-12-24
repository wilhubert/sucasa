import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import type { GameConfig, PersonaRules } from './config';
import type { HomeState, SegmentId } from './types';
import { rngFor } from './rng';
import { pickPersonaId, personaFit, personaById } from './personas';
import { generateArrivals, previewArrivals } from './guests';
import { guestBlockers, attemptStay } from './hosting';
import { createGame, playDay, previewDay } from './tick';
import type { HomeDecisions } from './types';

// A miniature registry: enough to test weights, off-type rolls, mismatch
// gates and soothing, without importing the UI's full 40-guest table.
function rules(overrides: Partial<PersonaRules> = {}): PersonaRules {
  return {
    offTypeChance: 0.15,
    mismatchWeightFloor: 1,
    mismatchRatingThreshold: 4.3,
    mismatchScorePenalty: 0.7,
    sootheTagFromActions: { soundproof: 'quiet' },
    guests: [
      { id: 'quiet1', segment: 'couple', houses: { treehouse: 5, loft: 0.3 }, likes: ['quiet'] },
      { id: 'city1', segment: 'couple', houses: { loft: 5 }, likes: [] },
      { id: 'cohost1', segment: 'budgetTraveler', houses: { loft: 1.5, treehouse: 1.5, cottage: 1.5 }, likes: [] },
      { id: 'fam1', segment: 'family', houses: { manorWing: 4.5, cottage: 0.3 }, likes: ['food'] },
      { id: 'biz1', segment: 'businessTraveler', houses: { loft: 4, manorWing: 2 }, likes: [] },
    ],
    ...overrides,
  };
}

function cfgWith(personaRules: PersonaRules): GameConfig {
  return { ...CONFIG, personas: personaRules };
}

function makeHome(overrides: Partial<HomeState> = {}): HomeState {
  const review = (score: number) => ({
    day: 1,
    guestSegment: 'couple' as SegmentId,
    score,
    comment: '',
    breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: score },
  });
  return {
    id: 'home-1',
    memberId: 'm1',
    accommodation: 'loft',
    group: 'pristine',
    location: 'oldTown',
    noise: 7,
    amenities: 9,
    level: 1,
    rate: 60,
    cleanliness: 80,
    comfort: 80,
    fame: 20,
    totalStays: 0,
    rooms: 0,
    actionCounts: {},
    reviews: [review(4.0), review(4.0)],
    ratingAdjustments: [],
    ...overrides,
  };
}

describe('pickPersonaId (weighted matching)', () => {
  it('picks personas of the arrival segment only', () => {
    const r = rules();
    const picked = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const id = pickPersonaId(r, rngFor(i, 't'), 'couple', 'loft');
      expect(id).toBeDefined();
      picked.add(id!);
      expect(['quiet1', 'city1']).toContain(id);
    }
    expect(picked.size).toBeGreaterThan(0);
  });

  it('returns undefined when the registry has no guest for the segment', () => {
    const r = rules({ guests: rules().guests.filter((g) => g.segment !== 'family') });
    expect(pickPersonaId(r, rngFor(1, 't'), 'family', 'cottage')).toBeUndefined();
  });

  it('favours house weights and honours the off-type chance', () => {
    // With offTypeChance 0, city1 (loft 5) must dominate quiet1 (loft 0.3).
    const strict = rules({ offTypeChance: 0 });
    let city = 0;
    for (let i = 0; i < 500; i++) {
      if (pickPersonaId(strict, rngFor(i, 't'), 'couple', 'loft') === 'city1') city++;
    }
    expect(city).toBeGreaterThanOrEqual(450); // ~94% expected: 5 / 5.3

    // With offTypeChance 1, both are possible (uniform over the segment pool).
    const off = rules({ offTypeChance: 1 });
    const picked = new Set<string>();
    for (let i = 0; i < 500; i++) {
      picked.add(pickPersonaId(off, rngFor(i, 't'), 'couple', 'loft')!);
    }
    expect(picked).toEqual(new Set(['quiet1', 'city1']));
  });

  it('falls back to a uniform pick when nobody weights the house', () => {
    const r = rules({ offTypeChance: 0 });
    const picked = new Set<string>();
    for (let i = 0; i < 100; i++) {
      picked.add(pickPersonaId(r, rngFor(i, 't'), 'couple', 'windmill')!);
    }
    expect(picked.size).toBe(2); // both couple personas, none weights windmill
  });

  it('is deterministic for a given rng', () => {
    const r = rules();
    expect(pickPersonaId(r, rngFor(7, 't'), 'couple', 'loft')).toBe(
      pickPersonaId(r, rngFor(7, 't'), 'couple', 'loft')
    );
  });
});

describe('personaFit (difficult guests)', () => {
  it('marks low-weight houses as mismatched', () => {
    const cfg = cfgWith(rules());
    const fit = personaFit(cfg, makeHome(), 'quiet1');
    expect(fit.mismatched).toBe(true);
    expect(fit.soothed).toBe(false);
    expect(fit.penalty).toBeCloseTo(0.7, 10);
  });

  it('never marks an everywhere-goer as mismatched', () => {
    const cfg = cfgWith(rules());
    for (const accommodation of ['loft', 'treehouse', 'cottage']) {
      const fit = personaFit(cfg, makeHome({ accommodation }), 'cohost1');
      expect(fit.mismatched).toBe(false);
      expect(fit.penalty).toBe(0);
    }
  });

  it('soothes a difficult guest with matching decor tags', () => {
    const cfg = cfgWith(rules());
    const home = makeHome({ decorTags: ['quiet'] });
    const fit = personaFit(cfg, home, 'quiet1');
    expect(fit.soothed).toBe(true);
    expect(fit.penalty).toBe(0);
  });

  it('soothes via bought upgrades (soundproof -> quiet)', () => {
    const cfg = cfgWith(rules());
    const home = makeHome({ actionCounts: { soundproof: 1 } });
    expect(personaFit(cfg, home, 'quiet1').soothed).toBe(true);
  });

  it('ignores unknown persona ids and empty registries', () => {
    expect(personaFit(CONFIG, makeHome(), 'quiet1')).toEqual({
      mismatched: false,
      soothed: false,
      penalty: 0,
    });
    expect(personaFit(cfgWith(rules()), makeHome(), 'nobody')).toEqual({
      mismatched: false,
      soothed: false,
      penalty: 0,
    });
    expect(personaById(cfgWith(rules()), undefined)).toBeUndefined();
  });
});

describe('guestBlockers with personas', () => {
  it('difficult guests demand a higher rating at mismatched homes', () => {
    const cfg = cfgWith(rules());
    const home = makeHome(); // rating 4.0 < 4.3
    expect(guestBlockers(cfg, home, 'couple', 'quietSeason', 'quiet1')).toEqual([
      'picky off-type guest: rating below 4.3',
    ]);
    const good = makeHome({ reviews: home.reviews.map((r) => ({ ...r, score: 4.5 })) });
    expect(guestBlockers(cfg, good, 'couple', 'quietSeason', 'quiet1')).toEqual([]);
  });

  it('unrated mismatched homes are a no-go until proven', () => {
    const cfg = cfgWith(rules());
    const home = makeHome({ reviews: [] });
    expect(guestBlockers(cfg, home, 'couple', 'quietSeason', 'quiet1')).toContain(
      'wants a proven home before booking off the beaten path'
    );
  });

  it('soothed difficult guests book normally', () => {
    const cfg = cfgWith(rules());
    const home = makeHome({ decorTags: ['quiet'] }); // rating 4.0, but soothed
    expect(guestBlockers(cfg, home, 'couple', 'quietSeason', 'quiet1')).toEqual([]);
  });

  it('matched guests are unaffected', () => {
    const cfg = cfgWith(rules());
    expect(guestBlockers(cfg, makeHome(), 'couple', 'quietSeason', 'city1')).toEqual([]);
  });
});

describe('attemptStay with personas', () => {
  // Rating 4.5 so the difficult-guest gate (threshold 4.3) lets them book.
  const proven = () => makeHome({ reviews: [review4(4.5), review4(4.5)] });

  function review4(score: number): HomeState['reviews'][number] {
    return {
      day: 1,
      guestSegment: 'couple',
      score,
      comment: '',
      breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: score },
    };
  }

  it('docks the review of a difficult guest and records the persona', () => {
    const cfg = cfgWith(rules());
    const base = attemptStay(cfg, { seed: 1, day: 1, home: proven(), segment: 'couple', eventId: 'quietSeason', personaId: 'city1' });
    const hard = attemptStay(cfg, { seed: 1, day: 1, home: proven(), segment: 'couple', eventId: 'quietSeason', personaId: 'quiet1' });
    expect(base.status).toBe('success');
    expect(hard.status).toBe('success');
    expect(hard.review!.score).toBeCloseTo(base.review!.score - 0.7, 10);
    expect(hard.review!.breakdown.mismatch).toBeCloseTo(-0.7, 10);
    expect(hard.review!.personaId).toBe('quiet1');
    expect(hard.personaId).toBe('quiet1');
  });

  it('a soothed difficult guest reviews like a matched one', () => {
    const cfg = cfgWith(rules());
    const soothedHome = makeHome({ decorTags: ['quiet'] });
    const soothed = attemptStay(cfg, {
      seed: 1, day: 1, home: soothedHome, segment: 'couple', eventId: 'quietSeason', personaId: 'quiet1',
    });
    const matched = attemptStay(cfg, {
      seed: 1, day: 1, home: soothedHome, segment: 'couple', eventId: 'quietSeason', personaId: 'city1',
    });
    expect(soothed.review!.breakdown.mismatch).toBe(0); // won over, no penalty
    expect(soothed.review!.score).toBeCloseTo(matched.review!.score, 10);
  });
});

describe('arrival generation with personas', () => {
  it('assigns personas to arrivals, deterministically', () => {
    const cfg = cfgWith(rules());
    const seed = 1234;
    const a = generateArrivals(cfg, seed, 1, makeHome());
    const b = generateArrivals(cfg, seed, 1, makeHome());
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    for (const guest of a) {
      expect(guest.personaId).toBeDefined();
      expect(cfg.personas!.guests.some((g) => g.id === guest.personaId)).toBe(true);
    }
  });

  it('keeps persona and segment consistent', () => {
    const cfg = cfgWith(rules());
    for (const guest of generateArrivals(cfg, 99, 2, makeHome())) {
      const persona = personaById(cfg, guest.personaId);
      expect(persona!.segment).toBe(guest.segment);
    }
  });

  it('leaves arrivals persona-free when no registry is injected', () => {
    const a = generateArrivals(CONFIG, 99, 2, makeHome());
    expect(a.every((g) => g.personaId === undefined)).toBe(true);
    const p = previewArrivals(CONFIG, 99, 2, makeHome());
    expect(p.every((g) => g.personaId === undefined)).toBe(true);
  });

  it('never repeats a persona within one day when the pool allows it', () => {
    // A fat registry for every segment, so repeats can always be avoided.
    const segments = Object.keys(CONFIG.segments) as SegmentId[];
    const many: PersonaRules['guests'] = segments.flatMap((segment) =>
      Array.from({ length: 20 }, (_, i) => ({
        id: `${segment}${i}`,
        segment,
        houses: { loft: 5 },
        likes: [],
      }))
    );
    const cfg = cfgWith(rules({ guests: many }));
    for (let seed = 1; seed <= 40; seed++) {
      for (let day = 1; day <= 3; day++) {
        const ids = generateArrivals(cfg, seed, day, makeHome())
          .map((g) => g.personaId)
          .filter((id): id is string => !!id);
        expect(new Set(ids).size, `seed ${seed} day ${day}`).toBe(ids.length);
      }
    }
  });

  it('falls back to repeats only when the segment pool is exhausted', () => {
    const rng = rngFor(1, 'persona', 1, 'home-1');
    const r = rules(); // only quiet1 and city1 are couples
    const used = new Set(['quiet1', 'city1']);
    const pick = pickPersonaId(r, rng, 'couple', 'loft', used);
    expect(pick).toBeDefined(); // pool exhausted: a repeat beats no guest
    expect(['quiet1', 'city1']).toContain(pick);
  });
});

describe('breakfast service', () => {
  it('soothes food-loving off-type guests when breakfast is served', () => {
    const cfg = cfgWith(rules());
    // fam1 (likes food) only likes manor wings; a loft stay is off-type.
    const home = makeHome({ accommodation: 'loft' });
    const fitOff = personaFit(cfg, home, 'fam1');
    expect(fitOff.mismatched).toBe(true);
    expect(fitOff.soothed).toBe(false);
    expect(fitOff.penalty).toBe(CONFIG.personas!.mismatchScorePenalty);

    const fitFed = personaFit(cfg, home, 'fam1', new Set([CONFIG.hosting.breakfast.sootheTag]));
    expect(fitFed.mismatched).toBe(true);
    expect(fitFed.soothed).toBe(true);
    expect(fitFed.penalty).toBe(0);
  });

  it('adds the configured review bonus to every served stay', () => {
    const cfg = cfgWith(rules());
    const home = makeHome();
    const input = {
      seed: 1,
      day: 1,
      home,
      segment: 'couple' as SegmentId,
      eventId: 'quietSeason' as const,
      personaId: 'city1',
    };
    const plain = attemptStay(cfg, input);
    const fed = attemptStay(cfg, { ...input, breakfast: true });
    expect(plain.review!.breakdown.breakfast).toBeUndefined();
    expect(fed.review!.breakdown.breakfast).toBe(CONFIG.hosting.breakfast.reviewBonus);
    expect(fed.review!.score).toBeCloseTo(
      plain.review!.score + CONFIG.hosting.breakfast.reviewBonus,
      10
    );
  });
});

describe('playDay with personas', () => {
  function game(cfg: GameConfig) {
    return createGame({
      seed: 55,
      groupName: 'Test',
      cfg,
      homes: [{ memberId: 'm1', accommodation: 'loft', group: 'pristine', location: 'oldTown' }],
    });
  }
  const welcome: HomeDecisions[] = [
    { homeId: 'home-1', actions: [], welcome: true, challengeResponses: {} },
  ];

  it('threads persona ids through stays and reviews', () => {
    const cfg = cfgWith(rules());
    const { state, log } = playDay(game(cfg), welcome, cfg);
    const results = log.homes[0].results;
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.personaId).toBeDefined();
      if (r.review) {
        expect(r.review.personaId).toBe(r.personaId);
        const persona = personaById(cfg, r.personaId);
        expect(persona!.segment).toBe(r.guestSegment);
      }
    }
    for (const review of state.homes[0].reviews) {
      expect(review.personaId).toBeDefined();
    }
  });

  it('stays deterministic and identical to a persona-free run otherwise', () => {
    const cfg = cfgWith(rules());
    const a = playDay(game(cfg), welcome, cfg);
    const b = playDay(game(cfg), welcome, cfg);
    expect(a.state).toEqual(b.state);
    expect(a.log).toEqual(b.log);

    // Same seed, no registry: the underlying day must not change.
    const plain = playDay(game(CONFIG), welcome, CONFIG);
    const withEmpty = playDay(game(cfgWith(rules({ guests: [] }))), welcome, cfgWith(rules({ guests: [] })));
    expect(plain.log.potAfter).toBe(withEmpty.log.potAfter);
    expect(plain.log.homes[0].income).toBe(withEmpty.log.homes[0].income);
  });

  it('preview shows the persona behind each arrival', () => {
    const cfg = cfgWith(rules());
    const p = previewDay(game(cfg), cfg);
    expect(p.arrivals.length).toBeGreaterThan(0);
    expect(p.arrivals.every((a) => typeof a.personaId === 'string')).toBe(true);
  });
});
