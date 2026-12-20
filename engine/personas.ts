// Persona layer (v0.4): named guests on top of the segment system.
// The registry (weights, likes, segments) is data injected through
// GameConfig.personas; with no registry the engine behaves as before.

import type { GameConfig, PersonaRules } from './config';
import type { HomeState, SegmentId } from './types';
import type { Rng } from './rng';
import { chance, randomInt, weightedPick } from './rng';

/** The registry entry for a persona id, or undefined when the id is unknown. */
export function personaById(cfg: GameConfig, personaId?: string): PersonaRules['guests'][number] | undefined {
  if (!cfg.personas || !personaId) return undefined;
  return cfg.personas.guests.find((g) => g.id === personaId);
}

/**
 * Pick the persona behind an arrival: usually weighted by how well the
 * archetypes like this guesthouse, with a small off-type chance (~15%) that
 * books any same-segment persona regardless of house. Deterministic per rng.
 */
export function pickPersonaId(
  rules: PersonaRules,
  rng: Rng,
  segment: SegmentId,
  accommodation: string
): string | undefined {
  const pool = rules.guests.filter((g) => g.segment === segment);
  if (pool.length === 0) return undefined;
  if (chance(rng, rules.offTypeChance)) {
    return pool[randomInt(rng, 0, pool.length)].id;
  }
  const weighted = pool
    .map((g) => ({ id: g.id, weight: Math.max(0, g.houses[accommodation] ?? 0) }))
    .filter((e) => e.weight > 0);
  if (weighted.length === 0) {
    return pool[randomInt(rng, 0, pool.length)].id;
  }
  return weightedPick(rng, weighted);
}

/** Gameplay tags the home currently offers to soothe difficult guests. */
export function homeSootheTags(cfg: GameConfig, home: HomeState): Set<string> {
  const tags = new Set(home.decorTags ?? []);
  const fromActions = cfg.personas?.sootheTagFromActions ?? {};
  for (const [action, tag] of Object.entries(fromActions)) {
    if (tag && (home.actionCounts[action as keyof typeof home.actionCounts] ?? 0) > 0) {
      tags.add(tag);
    }
  }
  return tags;
}

export interface PersonaFit {
  /** True when the guest is booking a guesthouse their archetype ignores. */
  mismatched: boolean;
  /** True when placed decor / upgrades make the mismatch feel at home. */
  soothed: boolean;
  /** Review score penalty applied after the stay (0 when not difficult). */
  penalty: number;
}

const NO_FIT: PersonaFit = { mismatched: false, soothed: false, penalty: 0 };

/**
 * How a persona relates to this home: an off-type booking is "difficult" —
 * it demands a higher rating at booking time and docks the review — unless
 * the home offers something the guest likes (soundproofing, a pet bowl,
 * a late-night lantern, ...).
 */
export function personaFit(
  cfg: GameConfig,
  home: HomeState,
  personaId?: string
): PersonaFit {
  const persona = personaById(cfg, personaId);
  if (!cfg.personas || !persona) return NO_FIT;
  const weight = persona.houses[home.accommodation] ?? 0;
  const mismatched = weight < cfg.personas.mismatchWeightFloor;
  if (!mismatched) return { mismatched: false, soothed: false, penalty: 0 };
  const tags = homeSootheTags(cfg, home);
  const soothed = persona.likes.some((like) => tags.has(like));
  return {
    mismatched: true,
    soothed,
    penalty: soothed ? 0 : cfg.personas.mismatchScorePenalty,
  };
}
