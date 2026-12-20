// Play policies for the 60-day simulation (spec 5.11 and build order step 2):
// careless, sensible and optimal players, plus a pricing-strategy sweep used to
// check that "always price just under budget" is not dominant.

import type { GameConfig } from '../engine/config';
import type { ActionId, ChallengeResponse, DayPreview, GameState, HomeDecisions, HomeState, UpgradeStat } from '../engine/types';
import { actionCost, canPerformAction } from '../engine/actions';
import { guestBlockers, priceRatioFor } from '../engine/hosting';
import { scoreReview } from '../engine/reviews';

export type PolicyId =
  | 'careless'
  | 'sensible'
  | 'optimal'
  | 'fixed80'
  | 'lowball'
  | 'justUnder'
  | 'sweetSpot'
  | 'premium';

export interface PolicyContext {
  cfg: GameConfig;
  state: GameState;
  home: HomeState;
  preview: DayPreview;
}

export interface Policy {
  id: PolicyId;
  label: string;
  description: string;
  decide(ctx: PolicyContext): HomeDecisions;
}

function decisions(base: Omit<HomeDecisions, 'homeId' | 'welcome' | 'challengeResponses'> & { challengeResponses?: Partial<Record<string, ChallengeResponse>> }): Omit<HomeDecisions, 'homeId'> {
  return { welcome: true, challengeResponses: {}, ...base };
}

/**
 * v0.3 strategic buys, shared by the active policies: upgrade first (it gates
 * growth), then the per-group growth route. One of each per day, only while
 * the reserve survives the purchase.
 */
function addStrategicBuys(
  ctx: PolicyContext,
  actions: { id: ActionId; stat?: UpgradeStat }[],
  reserve: number
): { id: ActionId; stat?: UpgradeStat }[] {
  const out = [...actions];
  let pot = ctx.state.pot;
  for (const a of out) pot -= actionCost(ctx.cfg, a.id, ctx.home);
  for (const id of ['upgrade', 'growth'] as const) {
    if (!canPerformAction(ctx.cfg, ctx.home, id).ok) continue;
    if (id === 'growth') {
      // Only grow when demand actually exceeds capacity: arrivals that clear
      // the gates outnumber the slots the home can host today.
      const capacity = ctx.cfg.groups[ctx.home.group].maxStaysPerDay + ctx.home.rooms;
      const unblocked = ctx.preview.arrivals.filter((a) => a.blockers.length === 0).length;
      if (unblocked <= capacity) continue;
    }
    const cost = actionCost(ctx.cfg, id, ctx.home);
    if (pot - cost >= reserve) {
      out.push({ id, stat: id === 'upgrade' ? 'cleanliness' : undefined });
      pot -= cost;
    }
  }
  return out;
}

function bestFittingBudget(ctx: PolicyContext): number {
  const fitting = ctx.preview.arrivals.filter((a) => a.fits);
  if (fitting.length > 0) return Math.max(...fitting.map((a) => a.effectiveBudget));
  return Math.max(0, ...ctx.preview.arrivals.map((a) => a.effectiveBudget));
}

// --- The three play styles from the spec -------------------------------------

export const careless: Policy = {
  id: 'careless',
  label: 'Careless',
  description: 'Never reprices (stays at 80), never buys actions, never answers challenges.',
  decide(ctx) {
    return { homeId: ctx.home.id, ...decisions({ actions: [] }) };
  },
};

export const sensible: Policy = {
  id: 'sensible',
  label: 'Sensible',
  description: 'Prices at ~90% of the best guest budget, buys suggested actions plus upgrade/growth while keeping a 100-coin reserve, answers challenges with patch.',
  decide(ctx) {
    const budget = bestFittingBudget(ctx);
    const rate = budget > 0 ? Math.round(0.9 * budget) : undefined;
    const actions: { id: ActionId; stat?: UpgradeStat }[] = [];
    let pot = ctx.state.pot;
    for (const id of ctx.preview.suggestions) {
      const cost = actionCost(ctx.cfg, id, ctx.home);
      if (pot - cost >= 100) {
        actions.push({ id });
        pot -= cost;
      }
    }
    const challengeResponses: Partial<Record<string, ChallengeResponse>> = {};
    for (const ch of ctx.preview.challenges) {
      challengeResponses[ch.type] = 'patch';
    }
    return { homeId: ctx.home.id, ...decisions({ rate, actions: addStrategicBuys(ctx, actions, 100), challengeResponses }) };
  },
};

/**
 * Expected value of a rate for today's arrivals: sum of stay incomes for
 * guests who fit and fit the capacity/bargain rules, plus a long-run value on
 * the review score (rating feeds the star factor and thus future budgets).
 */
function expectedDayValue(ctx: PolicyContext, rate: number, reviewWeight = 25): number {
  const { cfg, home, preview } = ctx;
  const group = cfg.groups[home.group];
  const arrivals = [...preview.arrivals].sort((a, b) => b.effectiveBudget - a.effectiveBudget);
  const homeAtRate: HomeState = { ...home, rate };
  let value = 0;
  let stays = 0;
  const capacity = group.maxStaysPerDay + home.rooms;
  for (const guest of arrivals) {
    if (stays >= capacity) break;
    if (guestBlockers(cfg, homeAtRate, guest.segment, preview.eventId).length > 0) continue;
    if (rate > guest.effectiveBudget) continue;
    if (stays >= 1 && rate > cfg.hosting.bargainRatio * guest.effectiveBudget) continue;
    stays += 1;
    const tipMult = 1 + (cfg.events[preview.eventId].tipMultiplier - 1) * group.weatherSensitivity;
    value += Math.round((rate + Math.round(home.fame / cfg.hosting.income.fameDivisor)) * tipMult);
    const ratio = priceRatioFor(rate, guest.effectiveBudget);
    const { score } = scoreReview(cfg, home, guest.segment, preview.eventId, ratio);
    value += reviewWeight * (score - 3.5);
  }
  return value;
}

export const optimal: Policy = {
  id: 'optimal',
  label: 'Optimal',
  description: 'Grid-searches the price with the highest expected value for today, buys actions greedily (including upgrade/growth), answers challenges with full when affordable.',
  decide(ctx) {
    const budgets = ctx.preview.arrivals.map((a) => a.effectiveBudget).filter((b) => b > 0);
    let rate: number | undefined;
    if (budgets.length > 0) {
      const candidates = new Set<number>();
      for (const b of budgets) {
        candidates.add(Math.max(1, Math.floor(b) - 1));
        candidates.add(Math.round(0.95 * b));
        candidates.add(Math.round(0.87 * b));
        candidates.add(Math.round(0.7 * b));
        candidates.add(Math.round(0.55 * b));
      }
      let bestValue = -Infinity;
      for (const candidate of candidates) {
        const v = expectedDayValue(ctx, candidate);
        if (v > bestValue) {
          bestValue = v;
          rate = candidate;
        }
      }
    }
    const actions: { id: ActionId; stat?: UpgradeStat }[] = [];
    let pot = ctx.state.pot;
    for (const id of ctx.preview.suggestions) {
      const cost = actionCost(ctx.cfg, id, ctx.home);
      if (pot - cost >= 150) {
        actions.push({ id, stat: id === 'upgrade' ? 'cleanliness' : undefined });
        pot -= cost;
      }
    }
    const challengeResponses: Partial<Record<string, ChallengeResponse>> = {};
    for (const ch of ctx.preview.challenges) {
      const def = ctx.cfg.challenges.table[ch.type];
      challengeResponses[ch.type] = ctx.state.pot >= def.cost + 150 ? 'full' : 'patch';
    }
    return { homeId: ctx.home.id, ...decisions({ rate, actions: addStrategicBuys(ctx, actions, 150), challengeResponses }) };
  },
};

// --- Pricing-strategy sweep (same action/challenge policy as sensible) -------

function pricingPolicy(id: PolicyId, label: string, description: string, ratio: number | 'fixed80' | 'justUnder'): Policy {
  return {
    id,
    label,
    description,
    decide(ctx) {
      let rate: number | undefined;
      if (ratio === 'fixed80') {
        rate = 80;
      } else {
        const budget = bestFittingBudget(ctx);
        rate = budget > 0 ? (ratio === 'justUnder' ? Math.max(1, Math.floor(budget) - 1) : Math.round(ratio * budget)) : undefined;
      }
      const actions: { id: ActionId; stat?: UpgradeStat }[] = [];
      let pot = ctx.state.pot;
      for (const id2 of ctx.preview.suggestions) {
        const cost = actionCost(ctx.cfg, id2, ctx.home);
        if (pot - cost >= 100) {
          actions.push({ id: id2 });
          pot -= cost;
        }
      }
      const challengeResponses: Partial<Record<string, ChallengeResponse>> = {};
      for (const ch of ctx.preview.challenges) {
        challengeResponses[ch.type] = 'patch';
      }
      return { homeId: ctx.home.id, ...decisions({ rate, actions: addStrategicBuys(ctx, actions, 100), challengeResponses }) };
    },
  };
}

export const PRICING_STRATEGIES: Policy[] = [
  pricingPolicy('fixed80', 'Fixed 80', 'Never reprices from the starting rate.', 'fixed80'),
  pricingPolicy('lowball', 'Lowball ~50%', 'Prices at half the best guest budget (suspicion territory).', 0.5),
  pricingPolicy('justUnder', 'Just under budget', 'Always one coin under the best guest budget.', 'justUnder'),
  pricingPolicy('sweetSpot', 'Sweet spot ~87%', 'Prices at 87% of the best guest budget.', 0.87),
  pricingPolicy('premium', 'Premium ~105%', 'Prices above the best guest budget (skipped by design).', 1.05),
];

export const PLAY_STYLES: Policy[] = [careless, sensible, optimal];

export const ALL_POLICIES: Policy[] = [...PLAY_STYLES, ...PRICING_STRATEGIES];

export function policyById(id: PolicyId): Policy {
  const p = ALL_POLICIES.find((p2) => p2.id === id);
  if (!p) throw new Error(`unknown policy ${id}`);
  return p;
}
