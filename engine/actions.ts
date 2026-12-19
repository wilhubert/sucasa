// Pot actions (spec 5.8) and the "suggested actions" heuristic.

import type { GameConfig } from './config';
import type { ActionId, HomeState, SegmentId, UpgradeStat } from './types';

export function actionCost(cfg: GameConfig, action: ActionId, home: HomeState): number {
  if (action === 'upgrade') return cfg.actions.upgrade.costPerLevel * home.level;
  return cfg.actions[action].cost;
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
  return { ok: true };
}

/** Applies an action's stat effects to the home (cost is handled by the caller). */
export function applyActionEffects(
  cfg: GameConfig,
  home: HomeState,
  action: ActionId,
  stat?: UpgradeStat
): void {
  if (action === 'upgrade') {
    home.level += 1;
    home.rate += cfg.actions.upgrade.rateBonus;
    const target = stat ?? 'cleanliness';
    if (target === 'cleanliness' || target === 'comfort' || target === 'fame') {
      home[target] += cfg.actions.upgrade.statBonus;
    }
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
  const marginal: { id: ActionId; gain: number }[] = [
    { id: 'clean', gain: cfg.actions.clean.cleanliness! * cfg.review.cleanlinessWeight },
    { id: 'furnish', gain: cfg.actions.furnish.comfort! * cfg.review.comfortWeight },
    {
      id: 'soundproof',
      gain:
        Math.abs(cfg.actions.soundproof.noise!) *
        cfg.review.noiseWeight *
        seg.noiseSensitivity,
    },
    {
      id: 'localPartners',
      gain: cfg.actions.localPartners.amenities! * cfg.review.amenitiesWeight * seg.amenityWeight,
    },
  ];
  marginal.sort((a, b) => b.gain / actionCost(cfg, b.id, home) - a.gain / actionCost(cfg, a.id, home));

  const suggestions = marginal.slice(0, cfg.suggestedActionsCount).map((m) => m.id);
  const promoteThreshold = cfg.actions.promote.suggestBelowFame;
  if (promoteThreshold !== undefined && home.fame < promoteThreshold && !suggestions.includes('promote')) {
    suggestions.push('promote');
  }
  return suggestions.slice(0, cfg.suggestedActionsCount);
}
