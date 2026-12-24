// Review scoring, rating, and review comments (spec 5.6).

import type { GameConfig } from './config';
import type { EventId, GameState, HomeState, Review, ReviewBreakdown, SegmentId } from './types';
import { clampFame } from './homes';
import { rngFor } from './rng';

/** Price value tiers by price ratio (rate / effective budget). [spec 5.6] */
export function priceValueFor(cfg: GameConfig, ratio: number): number {
  if (ratio <= 0.7) return cfg.review.priceValue.bargain;
  if (ratio <= 0.85) return cfg.review.priceValue.good;
  if (ratio <= 0.95) return cfg.review.priceValue.fair;
  return cfg.review.priceValue.none;
}

/** Effective noise for the day: home noise plus the event's location effect. */
export function noiseForDay(cfg: GameConfig, home: HomeState, eventId: EventId): number {
  return home.noise + cfg.events[eventId].noiseDelta;
}

/** Effective amenities for the day: home amenities plus the event's location effect. */
export function amenitiesForDay(cfg: GameConfig, home: HomeState, eventId: EventId): number {
  return home.amenities + cfg.events[eventId].amenityDelta;
}

/** How a persona related to the home for this stay (from personaFit). */
export interface PersonaMood {
  /** True when matching decor/upgrades made an off-type booking feel at home. */
  soothed: boolean;
  /** Review score penalty for a difficult (mismatched, unsoothed) guest. */
  penalty: number;
}

/** Extra tactical score adjustments applied to a review (v0.5 booking layer). */
export interface BookingScoreAdjust {
  /** VIP critic bonus or broken-amenity penalty. */
  critic?: number;
  /** Unresolved amenity breakdown penalty. */
  amenityIssue?: number;
  /** Declined overlapping-time request penalty. */
  request?: number;
  /** Breakfast was served: flat review bonus. */
  breakfast?: number;
}

export function scoreReview(
  cfg: GameConfig,
  home: HomeState,
  segment: SegmentId,
  eventId: EventId,
  priceRatio: number,
  personaMood?: PersonaMood,
  adjust?: BookingScoreAdjust
): { score: number; breakdown: ReviewBreakdown } {
  const seg = cfg.segments[segment];
  const noise = noiseForDay(cfg, home, eventId);
  const amenities = amenitiesForDay(cfg, home, eventId);

  const cleanliness = cfg.review.cleanlinessWeight * home.cleanliness;
  const comfort = cfg.review.comfortWeight * home.comfort;
  const amenityPart = cfg.review.amenitiesWeight * amenities * seg.amenityWeight;
  const noisePart = -cfg.review.noiseWeight * noise * seg.noiseSensitivity;
  const priceValue = priceValueFor(cfg, priceRatio);
  const suspicious = priceRatio < cfg.review.suspicion.priceRatio;
  const suspicion = suspicious ? -cfg.review.suspicion.scorePenalty : 0;
  const personaPenalty = personaMood?.penalty ?? 0;
  // 0 = difficult guest won over by decor; negative = difficult and unsoothed.
  const mismatch = personaMood
    ? personaMood.soothed
      ? 0
      : -personaPenalty
    : undefined;
  const criticAdj = adjust?.critic ?? 0;
  const amenityAdj = adjust?.amenityIssue ?? 0;
  const requestAdj = adjust?.request ?? 0;
  const breakfastAdj = adjust?.breakfast ?? 0;

  const raw =
    cfg.review.base + cleanliness + comfort + amenityPart + noisePart + priceValue + suspicion -
    personaPenalty + criticAdj + amenityAdj + requestAdj + breakfastAdj;
  const score = Math.max(cfg.review.clamp.min, Math.min(cfg.review.clamp.max, raw));

  return {
    score,
    breakdown: {
      cleanliness,
      comfort,
      amenities: amenityPart,
      noise: noisePart,
      priceValue,
      suspicion,
      ...(mismatch !== undefined ? { mismatch } : {}),
      ...(criticAdj !== 0 ? { critic: criticAdj } : {}),
      ...(amenityAdj !== 0 ? { amenityIssue: amenityAdj } : {}),
      ...(requestAdj !== 0 ? { request: requestAdj } : {}),
      ...(breakfastAdj !== 0 ? { breakfast: breakfastAdj } : {}),
      total: score,
    },
  };
}

export function reviewComment(cfg: GameConfig, breakdown: ReviewBreakdown, seed: number, day: number): string {
  const factors: { key: 'cleanliness' | 'comfort' | 'amenities' | 'noise' | 'price' | 'suspicion'; value: number }[] = [
    { key: 'cleanliness', value: breakdown.cleanliness },
    { key: 'comfort', value: breakdown.comfort },
    { key: 'amenities', value: breakdown.amenities },
    { key: 'noise', value: breakdown.noise },
    { key: 'price', value: breakdown.priceValue },
    { key: 'suspicion', value: breakdown.suspicion },
  ];
  const strongest = factors.reduce((a, b) => (Math.abs(b.value) > Math.abs(a.value) ? b : a));
  if (Math.abs(strongest.value) < 0.15) {
    const options = cfg.review.comments.neutral;
    return options[rngFor(seed, 'comment', day)() * options.length | 0];
  }
  const bank = strongest.value >= 0 ? cfg.review.comments.positive : cfg.review.comments.negative;
  const text = bank[strongest.key];
  return text || cfg.review.comments.neutral[0];
}

export function makeReview(
  cfg: GameConfig,
  seed: number,
  home: HomeState,
  segment: SegmentId,
  eventId: EventId,
  priceRatio: number,
  day: number,
  personaMood?: PersonaMood,
  personaId?: string,
  adjust?: BookingScoreAdjust
): Review {
  const { score, breakdown } = scoreReview(cfg, home, segment, eventId, priceRatio, personaMood, adjust);
  return {
    day,
    guestSegment: segment,
    ...(personaId ? { personaId } : {}),
    score,
    comment: reviewComment(cfg, breakdown, seed, day),
    breakdown,
  };
}

/** Rating = average of the last N review scores plus adjustments; New until the first review. [spec 5.6] */
export function ratingOf(cfg: GameConfig, home: HomeState): number | null {
  if (home.reviews.length === 0) return null;
  const window = home.reviews.slice(-cfg.review.ratingWindow);
  const mean = window.reduce((s, r) => s + r.score, 0) / window.length;
  const adjustment = home.ratingAdjustments.reduce((s, a) => s + a.value, 0);
  const raw = mean + adjustment;
  return Math.max(cfg.review.clamp.min, Math.min(cfg.review.clamp.max, raw));
}

// ---------------------------------------------------------------------------
// Host replies (v0.5): one-tap replies on sub-par checkout reviews recover a
// configurable amount of lost fame and mark the review as replied.
// ---------------------------------------------------------------------------

/** Whether a review is eligible for a host reply (sub-par, not yet replied). */
export function canHostReply(cfg: GameConfig, review: Review): boolean {
  return !review.replied && review.score < cfg.reviews.minScore;
}

export interface HostReplyOutcome {
  ok: boolean;
  reason?: string;
  /** Fame recovered from the review's word-of-mouth damage. */
  fameRecovered: number;
  /** Coins paid from the pot (perks); 0 for free replies. */
  cost: number;
}

/**
 * Post a host reply under a checkout review. Pure-in-pure-out like the rest of
 * the engine: the caller passes a cloned GameState; this mutates the clone's
 * home (review marks + fame), the pot and the ledger, and returns the outcome.
 */
export function postHostReply(
  cfg: GameConfig,
  state: GameState,
  homeId: string,
  reviewIndex: number,
  optionId: string
): HostReplyOutcome {
  const home = state.homes.find((h) => h.id === homeId);
  const review = home?.reviews[reviewIndex];
  if (!home || !review) {
    return { ok: false, reason: 'review not found', fameRecovered: 0, cost: 0 };
  }
  if (!canHostReply(cfg, review)) {
    return { ok: false, reason: 'not eligible for a reply', fameRecovered: 0, cost: 0 };
  }
  const option = cfg.reviews.options.find((o) => o.id === optionId);
  if (!option) {
    return { ok: false, reason: 'unknown reply option', fameRecovered: 0, cost: 0 };
  }
  const cost = Math.min(state.pot, option.cost);
  if (option.cost > state.pot) {
    return { ok: false, reason: 'not enough in the pot', fameRecovered: 0, cost: 0 };
  }

  state.pot -= cost;
  if (cost > 0) {
    state.ledger.push({ day: state.day, label: `Host reply (${option.label})`, amount: -cost });
  }
  home.fame = clampFame(cfg, home.fame + cfg.reviews.replyFameRecovery);
  review.replied = true;
  review.replyOptionId = option.id;
  review.replyText = option.text;

  return { ok: true, fameRecovered: cfg.reviews.replyFameRecovery, cost };
}
