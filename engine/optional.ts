// Optional group features (spec 5.10). Implemented as pure functions; not
// wired into the solo flow or the daily tick. Tune later.

import type { GameConfig } from './config';
import type { GameState, HomeState } from './types';
import { ratingOf } from './reviews';
import { clampStat } from './homes';

/** Cross-stay requires both homes rated 4.0+, cleanliness 50+, comfort 40+. */
export function canCrossStay(cfg: GameConfig, a: HomeState, b: HomeState): boolean {
  const min = cfg.crossStay;
  return [a, b].every(
    (h) =>
      (ratingOf(cfg, h) ?? 0) >= min.minRating &&
      h.cleanliness >= min.minCleanliness &&
      h.comfort >= min.minComfort
  );
}

/**
 * Apply a cross-stay: +coins, +guest (bookings), +rating to both homes, and
 * cleanliness upkeep on both. Returns the new state or null when ineligible.
 */
export function applyCrossStay(state: GameState, cfg: GameConfig): GameState | null {
  if (state.homes.length < 2) return null;
  const [a, b] = state.homes;
  if (!canCrossStay(cfg, a, b)) return null;
  const s: GameState = structuredClone(state);
  const day = s.day;
  s.pot += cfg.crossStay.rewardCoins;
  s.ledger.push({ day, label: 'Cross-stay reward', amount: cfg.crossStay.rewardCoins });
  for (const h of s.homes) {
    h.ratingAdjustments.push({ value: cfg.crossStay.rewardRating, label: 'Cross-stay' });
    h.cleanliness = clampStat(cfg, h.cleanliness - cfg.crossStay.upkeepCleanliness);
  }
  return s;
}

/** Wager score = sum of (rating + cleanliness/100 + comfort/100) across homes. */
export function wagerScore(cfg: GameConfig, state: GameState): number {
  return state.homes.reduce((sum, h) => {
    const rating = ratingOf(cfg, h) ?? 0;
    return sum + rating + h.cleanliness / 100 + h.comfort / 100;
  }, 0);
}

export type WagerTier = 'safe' | 'risky';

/**
 * Resolve a wager: pay the stake, win if the score clears the tier threshold.
 * Returns the new state plus the outcome, or null when the stake is unaffordable.
 */
export function resolveWager(
  state: GameState,
  cfg: GameConfig,
  tier: WagerTier
): { state: GameState; won: boolean; payout: number } | null {
  if (state.pot < cfg.wager.stake) return null;
  const s: GameState = structuredClone(state);
  const day = s.day;
  s.pot -= cfg.wager.stake;
  s.ledger.push({ day, label: 'Wager stake', amount: -cfg.wager.stake });
  const score = wagerScore(cfg, s);
  const threshold = tier === 'safe' ? cfg.wager.safeThreshold : cfg.wager.riskyThreshold;
  const payout = tier === 'safe' ? cfg.wager.safePayout : cfg.wager.riskyPayout;
  const won = score >= threshold;
  if (won) {
    s.pot += payout;
    s.ledger.push({ day, label: 'Wager win', amount: payout });
  } else {
    for (const h of s.homes) {
      h.ratingAdjustments.push({ value: -cfg.wager.lossRatingPenalty, label: 'Lost wager' });
    }
  }
  return { state: s, won, payout: won ? payout : 0 };
}
