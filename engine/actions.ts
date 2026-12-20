// Pot actions (spec 5.8) and the "suggested actions" heuristic.
//
// v0.3 economy rules (see docs/simulation-report.md):
// - Maintenance action costs scale with home level; level 1 keeps the spec cost.
// - Growth (per-group rooms / sites / restoration projects) is the real coin
//   sink: escalating cost, and purchases are gated by home level so upgrades
//   become the mandatory gateway to capacity.
// - Soundproof has logarithmic diminishing returns and can never remove the
//   group's inherent noise, so a noisy group stays noisy at heart.

import type { GameConfig } from './config';
import type { ActionId, HomeState, SegmentId, UpgradeStat } from './types';

export function actionCost(cfg: GameConfig, action: ActionId, home: HomeState): number {
  if (action === 'upgrade') return cfg.actions.upgrade.costPerLevel * home.level;
  if (action === 'growth') {
    return Math.round(cfg.actions.growth.costBase * Math.pow(cfg.actions.growth.costFactor, home.rooms));
  }
  // [v0.3] Maintenance scales with home level (spec cost at level 1, up to 2.5x
  // at level 4): a bigger home costs more to run, so actions stay meaningful
  // choices instead of daily auto-buys.
  return Math.round(cfg.actions[action].cost * (1 + (home.level - 1) / 2));
}

/** Number of growth purchases the home's level allows (upgrades gate growth). */
export function maxRoomsForLevel(home: HomeState): number {
  return Math.max(0, home.level - 1);
}

/**
 * Cumulative noise reduction after n soundproof purchases, capped by a
 * logarithmic curve: round(base * log2(1 + n)). Marginal gain shrinks with
 * every purchase, so noise can never be bought all the way down.
 */
export function soundproofReduction(cfg: GameConfig, purchases: number): number {
  const base = Math.abs(cfg.actions.soundproof.noise ?? 0);
  return Math.round(base * Math.log2(1 + purchases));
}

/** Noise reduction the NEXT soundproof purchase would give (may be 0). */
export function nextSoundproofReduction(cfg: GameConfig, home: HomeState): number {
  const purchases = home.actionCounts.soundproof ?? 0;
  return soundproofReduction(cfg, purchases + 1) - soundproofReduction(cfg, purchases);
}

/**
 * Per-group noise floor: soundproofing removes location noise but never the
 * building's inherent noise (Pristine keeps its designed weakness).
 */
export function noiseFloorFor(cfg: GameConfig, home: HomeState): number {
  return Math.max(cfg.home.noiseClamp.min, cfg.groups[home.group].inherentNoise);
}

export function canPerformAction(
  cfg: GameConfig,
  home: HomeState,
  action: ActionId
): { ok: boolean; reason?: string } {
  if (action === 'upgrade') {
    if (home.level >= cfg.actions.upgrade.maxLevel) return { ok: false, reason: 'max level reached' };
    return { ok: true };
  }
  if (action === 'growth') {
    if (home.rooms >= maxRoomsForLevel(home)) {
      return { ok: false, reason: 'requires a higher home level' };
    }
    return { ok: true };
  }
  if (action === 'soundproof') {
    if (home.noise <= noiseFloorFor(cfg, home)) {
      return { ok: false, reason: 'noise already at its floor' };
    }
    if (nextSoundproofReduction(cfg, home) <= 0) {
      return { ok: false, reason: 'no further gain from soundproofing' };
    }
    return { ok: true };
  }
  return { ok: true };
}

/** Applies an action's stat effects to the home (cost is handled by the caller). */
export function applyActionEffects(
  cfg: GameConfig,
  home: HomeState,
  action: ActionId,
  stat?: UpgradeStat
): void {
  if (action === 'soundproof') {
    const reduction = Math.min(
      nextSoundproofReduction(cfg, home),
      home.noise - noiseFloorFor(cfg, home)
    );
    home.noise = Math.max(noiseFloorFor(cfg, home), home.noise - Math.max(0, reduction));
    home.actionCounts[action] = (home.actionCounts[action] ?? 0) + 1;
    return;
  }

  home.actionCounts[action] = (home.actionCounts[action] ?? 0) + 1;

  if (action === 'upgrade') {
    home.level += 1;
    home.rate += cfg.actions.upgrade.rateBonus;
    const target = stat ?? 'cleanliness';
    if (target === 'cleanliness' || target === 'comfort' || target === 'fame') {
      home[target] += cfg.actions.upgrade.statBonus;
    }
    return;
  }
  if (action === 'growth') {
    home.rooms += 1;
    return;
  }
  const a = cfg.actions[action];
  if (a.cleanliness) home.cleanliness += a.cleanliness;
  if (a.comfort) home.comfort += a.comfort;
  if (a.fame) home.fame += a.fame;
  if (a.noise) home.noise += a.noise;
  if (a.amenities) home.amenities += a.amenities;
}

/**
 * Suggested actions ranked by marginal review-score gain per coin, based on
 * what hurts the most likely guest's review (spec 5.8: show 2-3 suggestions,
 * rest behind "More actions").
 */
export function suggestedActions(
  cfg: GameConfig,
  home: HomeState,
  likelySegment: SegmentId
): ActionId[] {
  const seg = cfg.segments[likelySegment];
  // Gains count only the headroom left on each stat: an action on a saturated
  // stat is a waste of pot and must not be suggested.
  const marginal: { id: ActionId; gain: number }[] = ([
    {
      id: 'clean',
      gain:
        cfg.review.cleanlinessWeight *
        Math.min(cfg.actions.clean.cleanliness!, cfg.home.statClamp.max - home.cleanliness),
    },
    {
      id: 'furnish',
      gain:
        cfg.review.comfortWeight *
        Math.min(cfg.actions.furnish.comfort!, cfg.home.statClamp.max - home.comfort),
    },
    {
      id: 'soundproof',
      gain: nextSoundproofReduction(cfg, home) * cfg.review.noiseWeight * seg.noiseSensitivity,
    },
    {
      id: 'localPartners',
      gain:
        cfg.review.amenitiesWeight *
        seg.amenityWeight *
        Math.min(
          cfg.actions.localPartners.amenities!,
          cfg.home.amenitiesClamp.max - home.amenities
        ),
    },
  ] as { id: ActionId; gain: number }[]).filter((m) => m.gain > 0 && canPerformAction(cfg, home, m.id).ok);
  marginal.sort((a, b) => b.gain / actionCost(cfg, b.id, home) - a.gain / actionCost(cfg, a.id, home));

  const suggestions = marginal.slice(0, cfg.suggestedActionsCount).map((m) => m.id);
  const promoteThreshold = cfg.actions.promote.suggestBelowFame;
  if (promoteThreshold !== undefined && home.fame < promoteThreshold && !suggestions.includes('promote')) {
    suggestions.push('promote');
  }
  return suggestions.slice(0, cfg.suggestedActionsCount);
}
