// The tactical booking layer (v0.5): booking conflicts, red-flag screening,
// last-minute cancellations, co-host standby referrals, turnover requests and
// amenity breakdowns. Everything here is derived deterministically from the
// seed and is dormant while no persona registry is injected, so the
// registry-free simulation and spec-guard runs behave exactly as before.

import type { GameConfig } from './config';
import type {
  AmenityIssue,
  ArrivalPreview,
  BookingConflict,
  CancellationNotice,
  CoHostReferralOffer,
  EventId,
  HomeState,
  RequestKind,
} from './types';
import type { GeneratedGuest } from './guests';
import { chance, randomInt, rngFor, weightedPick } from './rng';
import { effectiveBudgetFor, guestBlockers } from './hosting';
import { eventForDay } from './guests';
import { personaById } from './personas';

/** The tactical layer only runs with named guests behind the arrivals. */
export function bookingActive(cfg: GameConfig): boolean {
  return !!cfg.personas && cfg.personas.guests.length > 0;
}

export interface DayPlan {
  /** Arrivals for the day, decorated with red flags, requests, cancellations. */
  arrivals: GeneratedGuest[];
  eventId: EventId;
  /** A confirmed booking that cancelled last-minute, freeing a slot. */
  cancellation?: CancellationNotice;
  /** An overbooked co-host's waitlisted guest for the freed slot. */
  referral?: CoHostReferralOffer;
  /** One amenity broken for the day, when the dice rolled one. */
  amenityIssue?: AmenityIssue;
}

/**
 * Whether this arrival is a confirmed booking at the home's standing rate:
 * no blockers and the rate fits the effective budget.
 */
function fitsAt(cfg: GameConfig, home: HomeState, guest: GeneratedGuest, eventId: EventId): boolean {
  const blockers = guestBlockers(cfg, home, guest.segment, eventId, guest.personaId);
  return blockers.length === 0 && home.rate <= guest.effectiveBudget;
}

/**
 * Decorate one day's arrivals with the tactical layer: red-flag clues and
 * overlapping-time requests per archetype, a possible last-minute
 * cancellation of the top confirmed booking, the co-host's standby
 * referral for the freed slot, and a possible amenity breakdown.
 * Deterministic: same seed + day + home = same plan.
 */
export function planBookingDay(
  cfg: GameConfig,
  seed: number,
  day: number,
  home: HomeState,
  arrivals: GeneratedGuest[]
): DayPlan {
  const eventId = eventForDay(cfg, seed, day);
  if (!bookingActive(cfg)) {
    return { arrivals, eventId };
  }

  const flagRng = rngFor(seed, 'redflag', day, home.id);
  const requestRng = rngFor(seed, 'request', day, home.id);
  const decorated = arrivals.map((guest) => {
    const archetype = personaById(cfg, guest.personaId)?.archetype ?? '';
    let redFlagNote: string | undefined;
    let request: RequestKind | undefined;

    // Both streams draw once per guest so adding guests never shifts rolls.
    const flagChance = cfg.booking.redFlag.chanceByArchetype[archetype] ?? 0;
    if (flagChance > 0 && chance(flagRng, flagChance)) {
      const templates = cfg.booking.redFlag.noteTemplates;
      const first = templates[randomInt(flagRng, 0, templates.length)];
      const second = templates[randomInt(flagRng, 0, templates.length)];
      redFlagNote = second !== first ? `${first} · ${second}` : first;
    }
    const requestChance = cfg.booking.requests.chanceByArchetype[archetype] ?? 0;
    if (requestChance > 0 && chance(requestRng, requestChance)) {
      request = chance(requestRng, 0.5) ? 'earlyCheckIn' : 'lateCheckOut';
    }

    return { ...guest, ...(redFlagNote ? { redFlagNote } : {}), ...(request ? { request } : {}) };
  });

  const plan: DayPlan = { arrivals: decorated, eventId };

  // Last-minute cancellation: one confirmed booking bows out at day start,
  // freeing a slot (which your co-hosts may refill by referral below).
  const cancelRng = rngFor(seed, 'cancel', day, home.id);
  if (chance(cancelRng, cfg.booking.cancellation.chance)) {
    const confirmed = decorated
      .filter((g) => fitsAt(cfg, home, g, eventId))
      .sort((a, b) => b.effectiveBudget - a.effectiveBudget);
    const victim = confirmed[0];
    if (victim) {
      victim.cancelled = true;
      plan.cancellation = { arrivalId: victim.id, ...(victim.personaId ? { personaId: victim.personaId } : {}) };

      // Co-host standby: an overbooked co-host offers a waitlisted guest.
      const referralRng = rngFor(seed, 'referral', day, home.id);
      if (chance(referralRng, cfg.booking.referral.chance)) {
        const arrivalPersonas = new Set(
          decorated.flatMap((g) => (g.personaId ? [g.personaId] : []))
        );
        const archetypeFilter = (g: NonNullable<typeof cfg.personas>['guests'][number]) =>
          cfg.booking.referral.archetypePool.includes(g.archetype ?? '');
        const pool = cfg.personas!.guests.filter(archetypeFilter);
        // The standby guest should not be someone already at the door today.
        const fresh = pool.filter((g) => !arrivalPersonas.has(g.id));
        const candidates = fresh.length > 0 ? fresh : pool;
        if (candidates.length > 0) {
          const weighted = candidates
            .map((g) => ({ id: g.id, weight: Math.max(0.1, g.houses[home.accommodation] ?? 0) }));
          const personaId = weightedPick(referralRng, weighted);
          const persona = pool.find((g) => g.id === personaId)!;
          plan.referral = {
            personaId,
            segment: persona.segment,
            effectiveBudget: effectiveBudgetFor(cfg, home, persona.segment, eventId),
          };
        }
      }
    }
  }

  // Amenity breakdown: one amenity (Wi-Fi, heating, ...) is broken for the day.
  const amenityRng = rngFor(seed, 'amenity', day, home.id);
  if (chance(amenityRng, cfg.amenityIssue.chance)) {
    const ids = Object.keys(cfg.amenityIssue.table);
    const id = ids[Math.floor(amenityRng() * ids.length) % ids.length];
    const def = cfg.amenityIssue.table[id];
    plan.amenityIssue = {
      id,
      label: def.label,
      rushRepairCost: def.rushRepairCost,
      reviewPenalty: def.reviewPenalty,
    };
  }

  return plan;
}

/**
 * The contested slot: when more candidates fit than there are stay slots,
 * the last open slot is decided by the player instead of auto-filling in
 * queue order. The pair is the (capacity)th and (capacity+1)th fitting
 * candidate, in queue order (highest budget first, arrival order as tiebreak).
 */
export function bookingConflictFor(
  cfg: GameConfig,
  day: number,
  home: HomeState,
  candidates: (Pick<GeneratedGuest, 'id' | 'effectiveBudget'> & { fits: boolean; cancelled?: boolean })[]
): BookingConflict | undefined {
  const capacity = cfg.groups[home.group].maxStaysPerDay + home.rooms;
  const fitting = candidates
    .filter((g) => g.fits && !g.cancelled)
    .sort((a, b) => b.effectiveBudget - a.effectiveBudget || (a.id < b.id ? -1 : 1));
  if (fitting.length <= capacity) return undefined;
  return {
    id: `d${day}-${home.id}-conflict`,
    candidateIds: [fitting[capacity - 1].id, fitting[capacity].id],
  };
}

/** The preview entries of the two competing candidates, for the UI. */
export function conflictCandidatesOf(
  preview: { arrivals: ArrivalPreview[]; conflicts: BookingConflict[] }
): { conflict: BookingConflict; candidates: [ArrivalPreview, ArrivalPreview] }[] {
  return preview.conflicts.flatMap((conflict) => {
    const [a, b] = conflict.candidateIds.map((id) => preview.arrivals.find((x) => x.id === id));
    return a && b ? [{ conflict, candidates: [a, b] as [ArrivalPreview, ArrivalPreview] }] : [];
  });
}
