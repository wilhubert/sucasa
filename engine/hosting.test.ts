import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import type { HomeState, SegmentId } from './types';
import { starFactor, locationFactor, effectiveBudgetFor, attemptStay, guestBlockers, priceRatioFor, eventBudgetMultiplier } from './hosting';
import { priceValueFor, scoreReview, ratingOf, amenitiesForDay, noiseForDay } from './reviews';

const cfg = CONFIG;

/** A home literal under full test control (createHome adds group noise etc.). */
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

describe('starFactor (5.5)', () => {
  it('is 0.85 for unrated homes', () => {
    expect(starFactor(cfg, null)).toBe(0.85);
  });
  it('is 0.7 + 0.1 * rating otherwise', () => {
    expect(starFactor(cfg, 4.4)).toBeCloseTo(1.14, 10);
    expect(starFactor(cfg, 5)).toBeCloseTo(1.2, 10);
  });
});

describe('locationFactor (5.5)', () => {
  it('is 1 at the amenity baseline', () => {
    expect(locationFactor(cfg, 5)).toBe(1);
  });
  it('moves 2% per amenity', () => {
    expect(locationFactor(cfg, 9)).toBeCloseTo(1.08, 10);
    expect(locationFactor(cfg, 3)).toBeCloseTo(0.96, 10);
  });
});

describe('effectiveBudgetFor (5.5)', () => {
  it('multiplies segment budget by event, star and location factors', () => {
    // 90 * 1.1 (sunny) * 0.85 (new) * 1.1 (old town amenities 9 + 1 event) = 92.565
    const home = makeHome();
    expect(effectiveBudgetFor(cfg, home, 'budgetTraveler', 'sunnyWeekend')).toBeCloseTo(92.565, 2);
  });
  it('scales event swings by the group weather sensitivity (5.2 placeholder)', () => {
    expect(eventBudgetMultiplier(cfg, 'pristine', 'cityFestival')).toBeCloseTo(1.3, 10);
    expect(eventBudgetMultiplier(cfg, 'pristine', 'rainyWeek')).toBeCloseTo(0.9, 10);
    expect(eventBudgetMultiplier(cfg, 'exotic', 'cityFestival')).toBeCloseTo(1.45, 10);
    expect(eventBudgetMultiplier(cfg, 'exotic', 'rainyWeek')).toBeCloseTo(0.85, 10);
    // And the effective budget inherits the scaling (exotic quiet = 0.7x, festival = 1.45x;
    // both events leave amenities untouched):
    const a = makeHome({ group: 'exotic' });
    const b = makeHome({ group: 'exotic' });
    expect(effectiveBudgetFor(cfg, a, 'couple', 'cityFestival') / effectiveBudgetFor(cfg, b, 'couple', 'quietSeason')).toBeCloseTo(
      1.45 / 0.7,
      5
    );
  });
});

describe('priceValueFor tiers (5.6)', () => {
  it('bargain up to 70%, good to 85%, fair to 95%, none above', () => {
    expect(priceValueFor(cfg, 0.7)).toBe(1.0);
    expect(priceValueFor(cfg, 0.71)).toBe(0.8);
    expect(priceValueFor(cfg, 0.85)).toBe(0.8);
    expect(priceValueFor(cfg, 0.86)).toBe(0.3);
    expect(priceValueFor(cfg, 0.95)).toBe(0.3);
    expect(priceValueFor(cfg, 0.96)).toBe(0);
  });
});

describe('scoreReview (5.6)', () => {
  it('matches the formula for a known home', () => {
    const home = makeHome(); // clean 60, comfort 50, amenities 9, noise 7
    const { score, breakdown } = scoreReview(cfg, home, 'budgetTraveler', 'quietSeason', 0.6);
    // 1.2 + 0.72 + 0.5 + 0.9 - 0.21 + 1.0 = 4.11
    expect(score).toBeCloseTo(4.11, 10);
    expect(breakdown.cleanliness).toBeCloseTo(0.72, 10);
    expect(breakdown.noise).toBeCloseTo(-0.21, 10);
    expect(breakdown.priceValue).toBe(1.0);
  });
  it('clamps to 1..5', () => {
    const terrible = makeHome({ cleanliness: 0, comfort: 0, amenities: 0, noise: 10 });
    const low = scoreReview(cfg, terrible, 'family', 'cityFestival', 1.0);
    expect(low.score).toBe(1);
    const perfect = makeHome({ cleanliness: 100, comfort: 100, amenities: 15, noise: 0 });
    const high = scoreReview(cfg, perfect, 'budgetTraveler', 'sunnyWeekend', 0.5);
    expect(high.score).toBe(5);
  });
  it('penalises suspiciously low prices (5.6 too-low rule)', () => {
    const home = makeHome();
    const normal = scoreReview(cfg, home, 'budgetTraveler', 'quietSeason', 0.6);
    const suspicious = scoreReview(cfg, home, 'budgetTraveler', 'quietSeason', 0.45);
    expect(suspicious.score).toBeCloseTo(normal.score - cfg.review.suspicion.scorePenalty, 10);
    expect(suspicious.breakdown.suspicion).toBe(-cfg.review.suspicion.scorePenalty);
  });
});

describe('ratingOf (5.6)', () => {
  it('is New until the first review', () => {
    expect(ratingOf(cfg, makeHome())).toBeNull();
  });
  it('averages the last 8 review scores', () => {
    const reviews = Array.from({ length: 12 }, (_, i) => ({
      day: i + 1,
      guestSegment: 'couple' as SegmentId,
      score: i < 4 ? 1 : 5,
      comment: '',
      breakdown: {
        cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: 0,
      },
    }));
    expect(ratingOf(cfg, makeHome({ reviews }))).toBe(5);
  });
  it('adds rating adjustments and clamps to 1..5', () => {
    const reviews = Array.from({ length: 3 }, (_, i) => ({
      day: i + 1,
      guestSegment: 'couple' as SegmentId,
      score: 4,
      comment: '',
      breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: 0 },
    }));
    const home = makeHome({ reviews, ratingAdjustments: [{ value: 0.2, label: 'Critic visit (full)' }] });
    expect(ratingOf(cfg, home)).toBeCloseTo(4.2, 10);
    const home2 = makeHome({ reviews, ratingAdjustments: [{ value: 5, label: 'x' }] });
    expect(ratingOf(cfg, home2)).toBe(5);
  });
});

describe('guestBlockers (5.5 step 2)', () => {
  it('unrated homes reject segments needing more than 3.5 stars (5.3)', () => {
    const home = makeHome(); // unrated
    expect(guestBlockers(cfg, home, 'budgetTraveler', 'quietSeason')).toEqual([]);
    expect(guestBlockers(cfg, home, 'couple', 'quietSeason')).toEqual([]);
    expect(guestBlockers(cfg, home, 'family', 'quietSeason')).toContain('wants a proven home');
    expect(guestBlockers(cfg, home, 'businessTraveler', 'quietSeason')).toContain('wants a proven home');
  });
  it('blocks on cleanliness and comfort minimums', () => {
    const home = makeHome({ cleanliness: 30, comfort: 20 });
    expect(guestBlockers(cfg, home, 'budgetTraveler', 'quietSeason')).toContain('cleanliness below 40');
    expect(guestBlockers(cfg, home, 'budgetTraveler', 'quietSeason')).toContain('comfort below 30');
  });
  it('premium segments avoid suspiciously cheap homes', () => {
    const home = makeHome({ rate: 40 }); // far below a 200*... budget
    expect(guestBlockers(cfg, home, 'couple', 'quietSeason')).toEqual([]);
    const business = guestBlockers(cfg, home, 'businessTraveler', 'quietSeason');
    expect(business.join(' ')).toContain('too good to be true');
  });
});

describe('attemptStay (5.5)', () => {
  it('skips when the rate is above the effective budget', () => {
    const home = makeHome({ rate: 150 });
    const result = attemptStay(cfg, { seed: 1, day: 1, home, segment: 'budgetTraveler', eventId: 'sunnyWeekend' });
    expect(result.status).toBe('skipped');
    expect(result.income).toBe(0);
  });
  it('computes income as (rate + fame/2) * tip multiplier', () => {
    const home = makeHome({ rate: 60, fame: 20 });
    const result = attemptStay(cfg, { seed: 1, day: 1, home, segment: 'budgetTraveler', eventId: 'sunnyWeekend' });
    expect(result.status).toBe('success');
    // (60 + 10) * 1.1 = 77
    expect(result.income).toBe(77);
    expect(result.review).toBeDefined();
  });
  it('adds the high-rating bonus at 4.5+ stars and 90%+ of budget', () => {
    const reviews = Array.from({ length: 5 }, (_, i) => ({
      day: i + 1,
      guestSegment: 'couple' as SegmentId,
      score: 4.8,
      comment: '',
      breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: 0 },
    }));
    const home = makeHome({ reviews, rate: 85, fame: 20 });
    // budgetTraveler at 4.8 rating: 90 * 1 * (0.7+0.48) * 1.1 = 116.8 -> ratio 85/116.8 = 0.73
    const budget = effectiveBudgetFor(cfg, home, 'budgetTraveler', 'quietSeason');
    const result = attemptStay(cfg, { seed: 1, day: 1, home, segment: 'budgetTraveler', eventId: 'quietSeason' });
    expect(result.status).toBe('success');
    const base = Math.round((85 + 10) * 0.8);
    expect(85 / budget).toBeGreaterThanOrEqual(0.9);
    expect(result.income).toBe(base + 20);
  });
});

describe('event day modifiers', () => {
  it('events shift the day noise and amenities', () => {
    const home = makeHome({ noise: 7, amenities: 9 });
    expect(noiseForDay(cfg, home, 'cityFestival')).toBe(9);
    expect(amenitiesForDay(cfg, home, 'sunnyWeekend')).toBe(10);
  });
});

describe('priceRatioFor', () => {
  it('handles zero budgets', () => {
    expect(priceRatioFor(80, 0)).toBe(Infinity);
  });
});
