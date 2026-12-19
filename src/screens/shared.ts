// Shared types and helpers for the prototype screens.

import type { ActionId, ChallengeResponse, EventId, HomeState, ReviewBreakdown, UpgradeStat } from '../../engine/types';

/** The player's not-yet-committed choices for the current day. */
export interface Pending {
  rate: number;
  actions: Set<ActionId>;
  challengeChoices: Record<string, ChallengeResponse>;
}

export function eventDescription(eventId: EventId, cfg: { events: Record<EventId, { budgetMultiplier: number; amenityDelta: number; noiseDelta: number }> }): string {
  const e = cfg.events[eventId];
  const parts = [
    `guests pay ${e.budgetMultiplier}x`,
    e.amenityDelta ? `${e.amenityDelta > 0 ? '+' : ''}${e.amenityDelta} amenity today` : '',
    e.noiseDelta ? `${e.noiseDelta > 0 ? '+' : ''}${e.noiseDelta} noise today` : '',
  ].filter(Boolean);
  return parts.join(', ') + '.';
}

const FACTOR_LABELS: Record<keyof Omit<ReviewBreakdown, 'total'>, string> = {
  cleanliness: 'cleanliness',
  comfort: 'comfort',
  amenities: 'the area',
  noise: 'noise',
  priceValue: 'price',
  suspicion: 'suspiciously low price',
};

/** The top factors that moved a review score, e.g. "cleanliness +0.72, price +0.80". */
export function topFactors(breakdown: ReviewBreakdown, count = 2): string {
  return (Object.keys(FACTOR_LABELS) as (keyof typeof FACTOR_LABELS)[])
    .map((key) => ({ key, value: breakdown[key] }))
    .filter((f) => Math.abs(f.value) >= 0.15)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, count)
    .map((f) => `${FACTOR_LABELS[f.key]} ${f.value >= 0 ? '+' : ''}${f.value.toFixed(2)}`)
    .join(' · ') || 'nothing in particular';
}

export function priceLabel(home: HomeState, pending: Pending): string {
  return pending.rate === home.rate ? 'current rate' : `changing to ${pending.rate}`;
}

export type { ActionId, ChallengeResponse, UpgradeStat };
