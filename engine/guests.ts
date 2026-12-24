// Guest arrival generation (spec 5.3): a few guests per day from a seeded
// generator so runs can be replayed.

import type { GameConfig } from './config';
import type { ArrivalPreview, EventId, Guest, HomeState, SegmentId, StayResult } from './types';
import { chance, randomInt, rngFor, weightedPick } from './rng';
import { effectiveBudgetFor, guestBlockers, priceRatioFor } from './hosting';
import { planBookingDay } from './booking';
import { pickPersonaId } from './personas';

/** A generated arrival: a Guest without the fit blockers (computed per home). */
export type GeneratedGuest = Omit<Guest, 'blockers'>;

/**
 * Candidate segments for a home on a day. Unrated homes only attract segments
 * whose minimum rating is at or below the unrated threshold (spec 5.3); the
 * remaining rating, cleanliness and comfort gates are applied at hosting time.
 */
function arrivalWeights(cfg: GameConfig, home: HomeState): { id: SegmentId; weight: number }[] {
  const group = cfg.groups[home.group];
  return (Object.keys(cfg.segments) as SegmentId[])
    .map((segment) => ({
      id: segment,
      weight:
        cfg.segments[segment].arrivalWeight *
        (group.segmentWeightBias[segment] ?? 1),
    }))
    .filter((e) => e.weight > 0);
}

export function generateArrivals(
  cfg: GameConfig,
  seed: number,
  day: number,
  home: HomeState
): GeneratedGuest[] {
  const group = cfg.groups[home.group];
  const rng = rngFor(seed, 'arrivals', day, home.id);
  // Separate stream so persona draws never shift the segment draws above.
  const personas = cfg.personas && cfg.personas.guests.length > 0 ? cfg.personas : null;
  const personaRng = personas ? rngFor(seed, 'persona', day, home.id) : null;
  const eventId = eventForDay(cfg, seed, day);
  const target = cfg.arrivals.min + randomInt(rng, 0, cfg.arrivals.extra + 1);
  const scaled = cfg.arrivals.min + (target - cfg.arrivals.min) * group.demandMultiplier;
  const count = Math.max(1, Math.round(scaled));
  const guests: GeneratedGuest[] = [];
  // One persona can appear at most once per day's arrivals, so a booking
  // conflict is always between different guests (falls back to repeats only
  // when the segment's persona pool is exhausted).
  const usedPersonas = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (i >= cfg.arrivals.min && !chance(rng, cfg.arrivals.extraChance)) continue;
    const segment = weightedPick(rng, arrivalWeights(cfg, home));
    const personaId =
      personas && personaRng
        ? pickPersonaId(personas, personaRng, segment, home.accommodation, usedPersonas)
        : undefined;
    if (personaId) usedPersonas.add(personaId);
    guests.push({
      id: `d${day}-${home.id}-${i}`,
      segment,
      personaId,
      effectiveBudget: effectiveBudgetFor(cfg, home, segment, eventId),
    });
  }
  return guests;
}

export function eventForDay(cfg: GameConfig, seed: number, day: number): EventId {
  const rng = rngFor(seed, 'event', day);
  return weightedPick(
    rng,
    (Object.keys(cfg.events) as EventId[]).map((id) => ({ id, weight: cfg.events[id].weight }))
  );
}

/** Preview arrivals with fit information for the UI, including the tactical layer's decorations. */
export function previewArrivals(
  cfg: GameConfig,
  seed: number,
  day: number,
  home: HomeState,
  flaggedPersonas?: string[]
): ArrivalPreview[] {
  const eventId = eventForDay(cfg, seed, day);
  const plan = planBookingDay(cfg, seed, day, home, generateArrivals(cfg, seed, day, home));
  return plan.arrivals.map((g) => {
    const blockers = guestBlockers(cfg, home, g.segment, eventId, g.personaId);
    return {
      ...g,
      blockers,
      fits: blockers.length === 0 && home.rate <= g.effectiveBudget,
      priceRatio: priceRatioFor(home.rate, g.effectiveBudget),
      ...(g.personaId && flaggedPersonas?.includes(g.personaId) ? { coHostWarned: true } : {}),
    };
  });
}

export type { StayResult };
