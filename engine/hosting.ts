// Hosting rules (spec 5.5): budgets, fit gates, income, and the stay outcome.

import type { GameConfig } from './config';
import type { EventId, GroupId, HomeState, Review, SegmentId, StayResult } from './types';
import { makeReview, ratingOf } from './reviews';
import { personaById, personaFit } from './personas';

/** Star factor: 0.85 for New homes, otherwise 0.7 + 0.1 * rating. [spec 5.5] */
export function starFactor(cfg: GameConfig, rating: number | null): number {
  if (rating === null) return cfg.hosting.starFactor.unrated;
  return cfg.hosting.starFactor.base + cfg.hosting.starFactor.perRating * rating;
}

/** Location factor: 1 + 0.02 * (amenities - 5). [spec 5.5] */
export function locationFactor(cfg: GameConfig, amenities: number): number {
  return 1 + cfg.hosting.locationFactor.perAmenity * (amenities - cfg.hosting.locationFactor.baseline);
}

/** Event budget multiplier, scaled by the group's weather sensitivity. [placeholder] */
export function eventBudgetMultiplier(cfg: GameConfig, group: GroupId, eventId: EventId): number {
  const m = cfg.events[eventId].budgetMultiplier;
  const sensitivity = cfg.groups[group].weatherSensitivity;
  return 1 + (m - 1) * sensitivity;
}

/** Effective budget = segment budget * event * star * location. [spec 5.5] */
export function effectiveBudgetFor(
  cfg: GameConfig,
  home: HomeState,
  segment: SegmentId,
  eventId: EventId
): number {
  const seg = cfg.segments[segment];
  const eventMult = eventBudgetMultiplier(cfg, home.group, eventId);
  const rating = ratingOf(cfg, home);
  const amenities = home.amenities + cfg.events[eventId].amenityDelta;
  return seg.baseBudget * eventMult * starFactor(cfg, rating) * locationFactor(cfg, amenities);
}

export function priceRatioFor(rate: number, effectiveBudget: number): number {
  return effectiveBudget > 0 ? rate / effectiveBudget : Infinity;
}

/**
 * Fit gates from spec 5.5 step 2: rating (or unrated status), cleanliness,
 * comfort. Also blocks premium segments from suspiciously cheap homes.
 * A difficult guest (persona booking off their beaten path, not soothed by
 * matching decor/upgrades) additionally demands a higher proven rating.
 * An empty list means the guest is a potential fit.
 */
export function guestBlockers(
  cfg: GameConfig,
  home: HomeState,
  segment: SegmentId,
  eventId: EventId,
  personaId?: string
): string[] {
  const seg = cfg.segments[segment];
  const rating = ratingOf(cfg, home);
  const blockers: string[] = [];

  if (rating === null) {
    if (seg.minRating !== null && seg.minRating > cfg.hosting.unratedMaxMinRating) {
      blockers.push('wants a proven home');
    }
  } else if (seg.minRating !== null && rating < seg.minRating) {
    blockers.push(`rating below ${seg.minRating}`);
  }
  if (home.cleanliness < seg.minCleanliness) blockers.push(`cleanliness below ${seg.minCleanliness}`);
  if (home.comfort < seg.minComfort) blockers.push(`comfort below ${seg.minComfort}`);

  if (seg.premium) {
    const budget = effectiveBudgetFor(cfg, home, segment, eventId);
    if (home.rate < cfg.review.suspicion.priceRatio * budget) {
      blockers.push('price looks too good to be true');
    }
  }

  if (cfg.personas && personaById(cfg, personaId)) {
    const fit = personaFit(cfg, home, personaId);
    if (fit.mismatched && !fit.soothed) {
      const threshold = cfg.personas.mismatchRatingThreshold;
      if (rating === null) {
        blockers.push('wants a proven home before booking off the beaten path');
      } else if (rating < threshold) {
        blockers.push(`picky off-type guest: rating below ${threshold}`);
      }
    }
  }
  return blockers;
}

export interface AttemptStayInput {
  seed: number;
  day: number;
  home: HomeState;
  segment: SegmentId;
  eventId: EventId;
  personaId?: string;
  /** The booking carried red-flag clues (extra friends, late arrival, ...). */
  redFlag?: boolean;
  /** The guest's overlapping-time request was declined. */
  requestDeclined?: boolean;
  /** The guest was sent over by an overbooked co-host (co-host standby). */
  viaCoHost?: boolean;
  /** Score penalty from the day's unresolved amenity breakdown (0 = none). */
  amenityIssuePenalty?: number;
  /** Breakfast was served today: happier review + the food soothe tag. */
  breakfast?: boolean;
}

/**
 * Resolve one stay attempt (spec 5.5). Pure: returns the outcome without
 * mutating the home; the caller (tick) applies income, wear, and the review.
 */
export function attemptStay(cfg: GameConfig, input: AttemptStayInput): StayResult {
  const { home, segment, eventId, day, seed, personaId } = input;
  const blockers = guestBlockers(cfg, home, segment, eventId, personaId);
  if (blockers.length > 0) {
    return { guestSegment: segment, personaId, status: 'cancelled', reason: blockers.join('; '), income: 0 };
  }

  const effectiveBudget = effectiveBudgetFor(cfg, home, segment, eventId);
  const ratio = priceRatioFor(home.rate, effectiveBudget);
  if (home.rate > effectiveBudget) {
    return { guestSegment: segment, personaId, status: 'skipped', reason: 'rate above guest budget', income: 0 };
  }

  const rating = ratingOf(cfg, home);
  const tipMult = eventBudgetMultiplier(cfg, home.group, eventId);
  let income = Math.round((home.rate + Math.round(home.fame / cfg.hosting.income.fameDivisor)) * tipMult);

  // Tactical layer (v0.5): party guests and event groups pay out more, and
  // declining an overlapping-time request costs the guest's tip.
  const persona = personaById(cfg, personaId);
  const archetype = persona?.archetype ?? '';
  const incomeMult = cfg.booking.archetypeIncomeMult[archetype];
  if (incomeMult !== undefined) income = Math.round(income * incomeMult);
  if (input.requestDeclined) {
    income = Math.round(income * (1 - cfg.booking.requests.declineTipPenalty));
  }

  const bonus = cfg.hosting.income.highRatingBonus;
  if (rating !== null && rating >= bonus.minRating && ratio >= bonus.minPriceRatio) {
    income += bonus.amount;
  }

  // VIP critics: generous when spotless and intact, harsh when an amenity
  // is broken (on top of the regular breakdown penalty).
  const criticCfg = cfg.booking.critic;
  let fameBonus = 0;
  let criticAdj = 0;
  let amenityAdj = 0;
  if (archetype === criticCfg.archetype) {
    if (input.amenityIssuePenalty) {
      criticAdj = criticCfg.broken.reviewPenalty;
      fameBonus = criticCfg.broken.fame;
    } else if (
      home.cleanliness >= criticCfg.bonus.minCleanliness &&
      home.amenities >= criticCfg.bonus.minAmenities
    ) {
      criticAdj = criticCfg.bonus.reviewBonus;
      fameBonus = criticCfg.bonus.fame;
    }
  } else {
    amenityAdj = input.amenityIssuePenalty ?? 0;
  }

  const { penalty, soothed } = personaFit(
    cfg,
    home,
    personaId,
    input.breakfast ? new Set([cfg.hosting.breakfast.sootheTag]) : undefined
  );
  const review: Review = makeReview(
    cfg,
    seed,
    home,
    segment,
    eventId,
    ratio,
    day,
    { soothed, penalty },
    personaId,
    {
      ...(input.breakfast ? { breakfast: cfg.hosting.breakfast.reviewBonus } : {}),
      ...(criticAdj !== 0 ? { critic: criticAdj } : {}),
      ...(amenityAdj !== 0 ? { amenityIssue: amenityAdj } : {}),
      ...(input.requestDeclined ? { request: -cfg.booking.requests.declineRatingPenalty } : {}),
    }
  );
  return {
    guestSegment: segment,
    personaId,
    status: 'success',
    income,
    review,
    ...(fameBonus !== 0 ? { fameBonus } : {}),
    ...(input.redFlag ? { redFlag: true } : {}),
    ...(input.requestDeclined ? { requestDeclined: true } : {}),
  };
}
