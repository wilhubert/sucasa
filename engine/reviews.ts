// Review scoring, rating, and review comments (spec 5.6).

import type { GameConfig } from './config';
import type { EventId, HomeState, Review, ReviewBreakdown, SegmentId } from './types';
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

export function scoreReview(
  cfg: GameConfig,
  home: HomeState,
  segment: SegmentId,
  eventId: EventId,
  priceRatio: number,
  personaMood?: PersonaMood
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

  const raw =
    cfg.review.base + cleanliness + comfort + amenityPart + noisePart + priceValue + suspicion -
    personaPenalty;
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
  personaId?: string
): Review {
  const { score, breakdown } = scoreReview(cfg, home, segment, eventId, priceRatio, personaMood);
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
