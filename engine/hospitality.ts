// Hospitality level: uncapped personal progression that rises with good
// stays (spec section 2). Cumulative XP for level n = levelStep * (n-1) * n.

import type { GameConfig } from './config';

export interface HospitalityInfo {
  level: number;
  xp: number;
  /** XP needed for the next level, or null at... never (level is uncapped). */
  nextLevelXp: number;
  xpIntoLevel: number;
  xpToNext: number;
}

export function hospitalityInfo(cfg: GameConfig, xp: number): HospitalityInfo {
  const step = cfg.hospitality.levelStep;
  // level n spans [step*(n-1)*n, step*n*(n+1))
  let level = 1;
  while (xp >= step * level * (level + 1)) {
    level += 1;
  }
  const levelStart = step * (level - 1) * level;
  const nextLevelXp = step * level * (level + 1);
  return {
    level,
    xp,
    nextLevelXp,
    xpIntoLevel: xp - levelStart,
    xpToNext: nextLevelXp - xp,
  };
}

/** XP awarded for a successful stay with a given review score. [placeholder] */
export function xpForStay(cfg: GameConfig, reviewScore: number): number {
  return Math.round(reviewScore * cfg.hospitality.xpPerStayScore);
}
