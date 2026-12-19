import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';

// Guards against accidentally editing spec numbers during refactors.
describe('config holds the spec section 5 numbers', () => {
  it('economy (5.1)', () => {
    expect(CONFIG.economy.startingPot).toBe(1000);
    expect(CONFIG.economy.homeCost).toBe(600);
    expect(CONFIG.home.initial).toEqual({ cleanliness: 60, comfort: 50, fame: 20, rate: 80, level: 1 });
  });

  it('segments (5.3)', () => {
    expect(CONFIG.segments.budgetTraveler).toMatchObject({
      baseBudget: 90, minRating: null, minCleanliness: 40, minComfort: 30, noiseSensitivity: 0.3, amenityWeight: 1.0,
    });
    expect(CONFIG.segments.couple).toMatchObject({
      baseBudget: 140, minRating: 3.5, minCleanliness: 55, minComfort: 45, noiseSensitivity: 0.6, amenityWeight: 0.8,
    });
    expect(CONFIG.segments.family).toMatchObject({
      baseBudget: 170, minRating: 4.0, minCleanliness: 60, minComfort: 55, noiseSensitivity: 1.0, amenityWeight: 0.5,
    });
    expect(CONFIG.segments.businessTraveler).toMatchObject({
      baseBudget: 200, minRating: 4.4, minCleanliness: 65, minComfort: 50, noiseSensitivity: 0.9, amenityWeight: 0.7,
    });
  });

  it('events (5.4)', () => {
    expect(CONFIG.events.sunnyWeekend).toMatchObject({ budgetMultiplier: 1.1, amenityDelta: 1, noiseDelta: 0 });
    expect(CONFIG.events.rainyWeek).toMatchObject({ budgetMultiplier: 0.9, amenityDelta: -1, noiseDelta: 0 });
    expect(CONFIG.events.cityFestival).toMatchObject({ budgetMultiplier: 1.3, amenityDelta: 0, noiseDelta: 2 });
    expect(CONFIG.events.quietSeason).toMatchObject({ budgetMultiplier: 0.8, amenityDelta: 0, noiseDelta: 0 });
  });

  it('hosting and review (5.5, 5.6)', () => {
    expect(CONFIG.hosting.starFactor).toEqual({ unrated: 0.85, base: 0.7, perRating: 0.1 });
    expect(CONFIG.hosting.locationFactor).toEqual({ perAmenity: 0.02, baseline: 5 });
    expect(CONFIG.hosting.wear).toEqual({ cleanliness: -15, comfort: -5, fame: -5 });
    expect(CONFIG.hosting.bargainRatio).toBe(0.7);
    // base tuned 1.5 -> 1.2 in v0.2 (see config comment and simulation report)
    expect(CONFIG.review.base).toBe(1.2);
    expect(CONFIG.review.cleanlinessWeight).toBe(0.012);
    expect(CONFIG.review.comfortWeight).toBe(0.01);
    expect(CONFIG.review.amenitiesWeight).toBe(0.1);
    expect(CONFIG.review.noiseWeight).toBe(0.1);
    expect(CONFIG.review.ratingWindow).toBe(8);
    expect(CONFIG.review.priceValue).toEqual({ bargain: 1.0, good: 0.8, fair: 0.3, none: 0 });
  });

  it('actions and challenges (5.8, 5.9)', () => {
    expect(CONFIG.actions.clean).toMatchObject({ cost: 25, cleanliness: 20 });
    expect(CONFIG.actions.furnish).toMatchObject({ cost: 50, comfort: 20 });
    expect(CONFIG.actions.promote).toMatchObject({ cost: 35, fame: 15 });
    expect(CONFIG.actions.soundproof).toMatchObject({ cost: 60, noise: -2 });
    expect(CONFIG.actions.localPartners).toMatchObject({ cost: 40, amenities: 1 });
    expect(CONFIG.actions.upgrade).toMatchObject({ costPerLevel: 100, maxLevel: 4, rateBonus: 10, statBonus: 20 });
    expect(CONFIG.challenges.triggerAtTotalStays).toEqual([2, 4, 6]);
    expect(CONFIG.challenges.table.burstPipe).toMatchObject({ cost: 80, rewardCoins: 120, rewardRating: 0 });
    expect(CONFIG.challenges.table.criticVisit).toMatchObject({ cost: 120, rewardCoins: 0, rewardRating: 0.2 });
    expect(CONFIG.challenges.table.twoCityFestival).toMatchObject({ cost: 100, rewardCoins: 100, rewardRating: 0.1 });
  });

  it('locations (5.7)', () => {
    expect(CONFIG.locations.oldTown).toEqual({ label: 'Old town', noise: 7, amenities: 9 });
    expect(CONFIG.locations.canalSide).toEqual({ label: 'Canal side', noise: 4, amenities: 7 });
    expect(CONFIG.locations.stationArea).toEqual({ label: 'Station area', noise: 8, amenities: 6 });
    expect(CONFIG.locations.quietSuburb).toEqual({ label: 'Quiet suburb', noise: 2, amenities: 3 });
  });
});
