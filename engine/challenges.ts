// Co-host challenges (spec 5.9).

import type { GameConfig } from './config';
import type { ChallengeResponse, ChallengeState, GameState } from './types';
import { rngFor, weightedPick } from './rng';

let challengeCounter = 0;
function nextChallengeId(): string {
  challengeCounter += 1;
  return `ch-${challengeCounter}`;
}

export function totalStays(state: GameState): number {
  return state.homes.reduce((sum, h) => sum + h.totalStays, 0);
}

/**
 * Challenge scheduling: first at 2, 4, 6 total guests, then one every
 * intervalDays days (placeholder).
 */
export function shouldTriggerChallenge(cfg: GameConfig, state: GameState, nextDay: number): boolean {
  const stays = totalStays(state);
  if (cfg.challenges.triggerAtTotalStays.includes(stays)) return true;
  const afterTriggers = cfg.challenges.triggerAtTotalStays[cfg.challenges.triggerAtTotalStays.length - 1];
  if (stays > afterTriggers) {
    const lastOpened = state.challenges.reduce(
      (max, c) => Math.max(max, c.openedDay),
      cfg.challenges.triggerAtTotalStays.length
    );
    return nextDay - lastOpened >= cfg.challenges.intervalDays;
  }
  return false;
}

export function createChallenge(cfg: GameConfig, state: GameState, day: number): ChallengeState {
  const rng = rngFor(state.seed, 'challenge', day, state.challenges.length);
  const types = Object.keys(cfg.challenges.table) as (keyof typeof cfg.challenges.table)[];
  const type = weightedPick(rng, types.map((t) => ({ id: t, weight: 1 })));
  const home = state.homes[Math.floor(rng() * state.homes.length) % state.homes.length];
  return {
    id: nextChallengeId(),
    type,
    homeId: home.id,
    openedDay: day,
    deadlineDay: day + cfg.challenges.windowDays,
  };
}

export interface ChallengeOutcome {
  response: ChallengeResponse;
  cost: number;
  rewardCoins: number;
  rewardRating: number;
  label: string;
  type: ChallengeState['type'];
}

/**
 * Resolve a challenge. Full pays full cost for full reward; Patch is half and
 * half; Ignore takes a small rating penalty (all spec 5.9 plus placeholders).
 * Cost is returned; the caller moves coins and applies rating adjustments.
 */
export function resolveChallenge(
  cfg: GameConfig,
  challenge: ChallengeState,
  response: ChallengeResponse | undefined
): ChallengeOutcome {
  const def = cfg.challenges.table[challenge.type];
  const chosen: ChallengeResponse = response ?? cfg.challenges.defaultResponse;
  switch (chosen) {
    case 'full':
      return { response: 'full', cost: def.cost, rewardCoins: def.rewardCoins, rewardRating: def.rewardRating, label: def.label, type: challenge.type };
    case 'patch':
      return {
        response: 'patch',
        cost: Math.round(def.cost * cfg.challenges.patchCostFactor),
        rewardCoins: Math.round(def.rewardCoins * cfg.challenges.patchRewardFactor),
        rewardRating: def.rewardRating * cfg.challenges.patchRewardFactor,
        label: def.label,
        type: challenge.type,
      };
    case 'ignore':
      return {
        response: 'ignore',
        cost: 0,
        rewardCoins: 0,
        rewardRating: cfg.challenges.ignoreRatingPenalty,
        label: def.label,
        type: challenge.type,
      };
  }
}
