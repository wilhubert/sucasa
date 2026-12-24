// The daily tick: the single entry point the future server-side scheduled job
// will call. Pure: state in, new state out, same seed + decisions = same run.

import type { GameConfig } from './config';
import { CONFIG } from './config';
import type {
  ArrivalPreview,
  DayLog,
  DayPreview,
  GameState,
  GroupId,
  HomeDecisions,
  HomeDayLog,
  LedgerEntry,
  LocationPresetId,
  StayResult,
} from './types';
import { clampAmenities, clampFame, clampNoise, clampStat, createHome } from './homes';
import { eventForDay, generateArrivals } from './guests';
import { bookingConflictFor, planBookingDay } from './booking';
import { attemptStay, guestBlockers, priceRatioFor } from './hosting';
import { ratingOf } from './reviews';
import { actionCost, applyActionEffects, canPerformAction, suggestedActions } from './actions';
import {
  createChallenge,
  resolveChallenge,
  shouldTriggerChallenge,
  totalStays,
} from './challenges';
import { hospitalityInfo, xpForStay } from './hospitality';
import { chance, rngFor } from './rng';

export interface CreateHomeOptions {
  memberId: string;
  accommodation: string;
  group: GroupId;
  location: LocationPresetId;
  noise?: number;
  amenities?: number;
}

export function createGame(
  opts: { seed: number; groupName: string; homes: CreateHomeOptions[]; cfg?: GameConfig; pot?: number },
): GameState {
  const cfg = opts.cfg ?? CONFIG;
  const homes = opts.homes.map((h, i) => createHome(cfg, { id: `home-${i + 1}`, ...h }));
  return {
    seed: opts.seed,
    day: 0,
    groupName: opts.groupName,
    // Solo formula from spec 5.1 (start 1000, each home costs 600). Group pots
    // are decided at milestone 4; never start a group in debt.
    pot: Math.max(0, opts.pot ?? cfg.economy.startingPot - cfg.economy.homeCost * homes.length),
    ledger: [],
    homes,
    hospitalityXp: 0,
    challenges: [],
    log: [],
    postcards: [],
    season: { index: 1, day: 0 },
    coHostAssists: 0,
    flaggedPersonas: [],
  };
}

/** The day that will be played next (1-based). */
function nextDayNumber(state: GameState): number {
  return state.day + 1;
}

/** Everything the player sees when opening the game (spec section 3 daily flow). */
export function previewDay(state: GameState, cfg: GameConfig = CONFIG, homeId?: string): DayPreview {
  const day = nextDayNumber(state);
  const eventId = eventForDay(cfg, state.seed, day);
  const home = state.homes.find((h) => h.id === homeId) ?? state.homes[0];

  // The tactical day plan (red flags, requests, cancellation, referral,
  // amenity issue) plus the contested slot, if demand exceeds capacity.
  const plan = planBookingDay(cfg, state.seed, day, home, generateArrivals(cfg, state.seed, day, home));
  const arrivals: ArrivalPreview[] = plan.arrivals.map((g) => {
    const blockers = guestBlockers(cfg, home, g.segment, eventId, g.personaId);
    return {
      ...g,
      blockers,
      fits: blockers.length === 0 && home.rate <= g.effectiveBudget,
      priceRatio: priceRatioFor(home.rate, g.effectiveBudget),
      ...(g.personaId && state.flaggedPersonas.includes(g.personaId) ? { coHostWarned: true } : {}),
    };
  });
  const conflict = bookingConflictFor(
    cfg,
    day,
    home,
    arrivals.map((a) => ({
      id: a.id,
      effectiveBudget: a.effectiveBudget,
      fits: a.fits,
      ...(a.cancelled ? { cancelled: true } : {}),
    }))
  );

  const fitting = arrivals.filter((a) => a.fits);
  const bestBudget = Math.max(0, ...fitting.map((a) => a.effectiveBudget), ...arrivals.map((a) => a.effectiveBudget));
  const likelySegment = fitting[0]?.segment ?? arrivals[0]?.segment ?? 'couple';

  return {
    day,
    eventId,
    arrivals,
    challenges: state.challenges.filter((c) => !c.resolved),
    suggestions: suggestedActions(cfg, home, likelySegment),
    priceHint: {
      min: Math.round(cfg.hosting.bargainRatio * bestBudget),
      max: Math.round(bestBudget),
      sweet: Math.round(0.87 * bestBudget),
    },
    rating: ratingOf(cfg, home),
    hospitality: hospitalityInfo(cfg, state.hospitalityXp),
    season: { index: state.season.index, day: day, lengthDays: cfg.season.lengthDays },
    conflicts: conflict ? [conflict] : [],
    ...(plan.cancellation ? { cancellation: plan.cancellation } : {}),
    ...(plan.referral ? { referral: plan.referral } : {}),
    ...(plan.amenityIssue ? { amenityIssue: plan.amenityIssue } : {}),
  };
}

function addLedger(state: GameState, entry: LedgerEntry): void {
  state.ledger.push(entry);
}

function spend(state: GameState, amount: number, day: number, label: string): number {
  const actual = Math.min(state.pot, amount);
  state.pot -= actual;
  addLedger(state, { day, label, amount: -actual });
  return actual;
}

function earn(state: GameState, amount: number, day: number, label: string): void {
  state.pot += amount;
  addLedger(state, { day, label, amount });
}

/**
 * Play one day. Homes with decisions run in active mode; every other home runs
 * in house-sitter mode (spec 4.4: an absent member's house keeps running
 * slowly, and nothing is ever blocked by absence).
 */
export function playDay(
  state: GameState,
  decisions: HomeDecisions[],
  cfg: GameConfig = CONFIG
): { state: GameState; log: DayLog } {
  const s: GameState = structuredClone(state);
  const day = nextDayNumber(s);
  const eventId = eventForDay(cfg, s.seed, day);
  const prevStays = totalStays(s);
  const homeLogs: HomeDayLog[] = [];
  const challengeEvents: DayLog['challenges'] = [];
  let hospitalityXpGained = 0;
  let spendTotal = 0;

  for (const home of s.homes) {
    const decision = decisions.find((d) => d.homeId === home.id);
    const mode: 'active' | 'sitter' = decision ? 'active' : 'sitter';
    const group = cfg.groups[home.group];

    // The tactical day plan (red flags, requests, cancellations, referrals,
    // amenity issues) and the contested slot are derived from the pre-decision
    // home state, so the player answers exactly the dilemmas the preview
    // showed. Unchanged stats = unchanged plan = replayable runs.
    const plan = planBookingDay(cfg, s.seed, day, home, generateArrivals(cfg, s.seed, day, home));
    const conflict = bookingConflictFor(
      cfg,
      day,
      home,
      plan.arrivals.map((g) => ({
        id: g.id,
        effectiveBudget: g.effectiveBudget,
        fits: guestBlockers(cfg, home, g.segment, eventId, g.personaId).length === 0 &&
          home.rate <= g.effectiveBudget,
        ...(g.cancelled ? { cancelled: true } : {}),
      }))
    );
    const conflictChoice = conflict ? decision?.conflictChoices?.[conflict.id] : undefined;
    const conflictLoserId =
      conflict && conflictChoice && conflict.candidateIds.includes(conflictChoice.winnerId)
        ? conflict.candidateIds.find((id) => id !== conflictChoice.winnerId)
        : undefined;

    if (mode === 'active' && decision) {
      if (decision.rate !== undefined) {
        home.rate = Math.max(0, Math.round(decision.rate));
      }
      for (const action of decision.actions) {
        const cost = actionCost(cfg, action.id, home);
        if (s.pot < cost) continue;
        if (!canPerformAction(cfg, home, action.id).ok) continue;
        const actionLabel =
          action.id === 'growth' ? group.growth.label : cfg.actions[action.id].label;
        spendTotal += spend(s, cost, day, `Action: ${actionLabel}`);
        applyActionEffects(cfg, home, action.id, action.stat);
      }
    }

    // Normalize stats after any action effects.
    home.cleanliness = clampStat(cfg, home.cleanliness);
    home.comfort = clampStat(cfg, home.comfort);
    home.fame = clampFame(cfg, home.fame);
    home.noise = clampNoise(cfg, home.noise);
    home.amenities = clampAmenities(cfg, home.amenities);

    // Amenity breakdown answer: a steep solo rush repair from the pot, a
    // co-host supply/repair boost paid with co-host assists, or absorb the
    // review hit on every stay of the day.
    let amenityPenalty = 0;
    if (plan.amenityIssue) {
      const issue = plan.amenityIssue;
      const response = decision?.amenityIssueResponse;
      if (response === 'rush' && s.pot >= issue.rushRepairCost) {
        spendTotal += spend(s, issue.rushRepairCost, day, `Rush repair (${issue.label})`);
      } else if (response === 'cohost' && s.coHostAssists >= cfg.amenityIssue.coHostFixAssists) {
        s.coHostAssists -= cfg.amenityIssue.coHostFixAssists;
      } else {
        amenityPenalty = issue.reviewPenalty;
      }
    }

    // Active members walk every arrival in booking order: turned-away guests
    // never take a slot (someone else may book in their place), but turning
    // away a guest who would have booked costs word-of-mouth fame — unless
    // the booking carried red-flag clues, which is free and warns your co-hosts.
    // Sitter homes only sometimes get a guest, auto-hosted at the standing rate.
    const arrivals = plan.arrivals;
    const sitterRng = rngFor(s.seed, 'sitter', day, home.id);
    const declined = new Set(decision?.declinedGuestIds ?? []);
    const candidates =
      mode === 'active' && decision?.welcome
        ? [...arrivals].filter((g) => !g.cancelled).sort((a, b) => b.effectiveBudget - a.effectiveBudget)
        : mode === 'sitter'
          ? arrivals.filter((g) => !g.cancelled && chance(sitterRng, cfg.sitter.arrivalChance))
          : [];

    const results: StayResult[] = [];
    let income = 0;
    let staysToday = 0;
    let refusedFame = 0;
    let coHostAssistsGained = 0;
    let noiseStrikes = 0;
    let requestAccepted = false;
    let turnoverCrunch = false;
    // Capacity: the group's base plus purchased growth slots (rooms / sites /
    // restoration projects), which are themselves gated by home level.
    const capacity = group.maxStaysPerDay + home.rooms;

    /** Resolve one candidate's stay attempt and apply income, wear and fame. */
    const hostGuest = (
      guest: (typeof arrivals)[number],
      flags: { viaCoHost?: boolean; extraFame?: number } = {}
    ): boolean => {
      const result = attemptStay(cfg, {
        seed: s.seed,
        day,
        home,
        segment: guest.segment,
        eventId,
        personaId: guest.personaId,
        redFlag: !!guest.redFlagNote,
        requestDeclined: decision?.requestChoices?.[guest.id] === 'decline',
        viaCoHost: flags.viaCoHost ?? guest.viaCoHost,
        amenityIssuePenalty: amenityPenalty,
        breakfast: decision?.serveBreakfast,
      });
      results.push(result);
      if (result.status !== 'success') return false;

      staysToday += 1;
      home.totalStays += 1;
      income += result.income;
      earn(s, result.income, day, `Stay income (${cfg.segments[guest.segment].label})`);
      if (result.review) {
        home.reviews.push(result.review);
        hospitalityXpGained += xpForStay(cfg, result.review.score);
      }

      // Fame beyond normal wear: VIP critic verdicts and co-host standby thanks.
      const fameExtra = (result.fameBonus ?? 0) + (flags.extraFame ?? 0);
      if (fameExtra !== 0) home.fame = clampFame(cfg, home.fame + fameExtra);

      // Red-flag guests who stay: extra mess, and maybe a neighbour noise
      // strike that makes the home noisier and costs word-of-mouth fame.
      if (guest.redFlagNote) {
        home.cleanliness = clampStat(cfg, home.cleanliness + cfg.booking.redFlag.stay.cleanlinessHit);
        const strikeRng = rngFor(s.seed, 'noise-strike', day, guest.id);
        if (chance(strikeRng, cfg.booking.redFlag.stay.noiseStrikeChance)) {
          home.noise = clampNoise(cfg, home.noise + cfg.booking.redFlag.stay.noiseStrikeNoise);
          home.fame = clampFame(cfg, home.fame + cfg.booking.redFlag.stay.noiseStrikeFame);
          noiseStrikes += 1;
        }
      }
      if (guest.request && decision?.requestChoices?.[guest.id] !== 'decline') requestAccepted = true;

      const wearScale = mode === 'sitter' ? cfg.sitter.wearMultiplier : 1;
      home.cleanliness = clampStat(cfg, home.cleanliness + cfg.hosting.wear.cleanliness * wearScale);
      home.comfort = clampStat(cfg, home.comfort + cfg.hosting.wear.comfort * wearScale);
      home.fame = clampFame(cfg, home.fame + (cfg.hosting.wear.fame + group.fameGainPerStay) * wearScale);
      return true;
    };

    // Co-host standby: an overbooked co-host's waitlisted guest fills the slot
    // the last-minute cancellation left open, before doors open — so the
    // referral is hosted before the day's walk-in wear can turn them away.
    if (mode === 'active' && decision?.acceptReferral && plan.referral && staysToday < capacity) {
      hostGuest(
        {
          id: `d${day}-${home.id}-referral`,
          segment: plan.referral.segment,
          personaId: plan.referral.personaId,
          effectiveBudget: plan.referral.effectiveBudget,
          viaCoHost: true,
        },
        { viaCoHost: true, extraFame: cfg.booking.referral.fameBonus }
      );
    }

    for (const guest of candidates) {
      if (declined.has(guest.id)) {
        // Would this guest have stayed? Same gates and price/capacity rules
        // as a real booking; if so, the refusal costs fame. Red-flag
        // turn-aways are free and flag the guest for your co-hosts instead.
        const blockers = guestBlockers(cfg, home, guest.segment, eventId, guest.personaId);
        const wouldBook =
          staysToday < capacity &&
          (staysToday === 0 || home.rate <= cfg.hosting.bargainRatio * guest.effectiveBudget) &&
          blockers.length === 0 &&
          home.rate <= guest.effectiveBudget;
        if (wouldBook) {
          const penalty = guest.redFlagNote
            ? cfg.refusal.redFlagFamePenalty
            : cfg.refusal.famePenalty;
          if (penalty !== 0) {
            home.fame = clampFame(cfg, home.fame + penalty);
            refusedFame += penalty;
          }
          if (guest.redFlagNote && guest.personaId && !s.flaggedPersonas.includes(guest.personaId)) {
            s.flaggedPersonas.push(guest.personaId);
          }
        }
        continue;
      }
      // The contested slot: the runner-up of a booking conflict never takes
      // it. Passed to a co-host, they earn the player a co-host assist and a
      // little fame; declined, the turn-away is free.
      if (conflictLoserId !== undefined && guest.id === conflictLoserId) {
        if (conflictChoice?.runnerUpToCoHost) {
          coHostAssistsGained += cfg.booking.conflict.passToCoHostAssists;
          home.fame = clampFame(cfg, home.fame + cfg.booking.conflict.passToCoHostFame);
        }
        continue;
      }
      if (staysToday >= capacity) break;
      if (staysToday >= 1 && home.rate > cfg.hosting.bargainRatio * guest.effectiveBudget) {
        continue; // second stay of the day only at a bargain price (spec 5.5)
      }
      hostGuest(guest);
    }

    // Turnover crunch: overlapping early check-in / late check-out requests
    // that were accepted on a multi-stay day cost extra cleanliness.
    if (staysToday >= 2 && requestAccepted) {
      home.cleanliness = clampStat(cfg, home.cleanliness + cfg.booking.requests.crunchCleanliness);
      turnoverCrunch = true;
    }

    // Breakfast service: a flat per-guest cost for every stay hosted today.
    if (decision?.serveBreakfast && staysToday > 0) {
      spendTotal += spend(
        s,
        cfg.hosting.breakfast.costPerGuest * staysToday,
        day,
        `Breakfast service (${staysToday} guest${staysToday === 1 ? '' : 's'})`
      );
    }

    s.coHostAssists += coHostAssistsGained;

    const upkeep = Math.min(s.pot, group.upkeepPerDay);
    if (upkeep > 0) spendTotal += spend(s, upkeep, day, `Upkeep (${group.label})`);

    homeLogs.push({
      homeId: home.id,
      mode,
      results,
      income,
      upkeep,
      refusedFame,
      ...(coHostAssistsGained !== 0 ? { coHostAssistsGained } : {}),
      ...(noiseStrikes !== 0 ? { noiseStrikes } : {}),
      ...(turnoverCrunch ? { turnoverCrunch: true } : {}),
      ...(decision?.serveBreakfast && staysToday > 0 ? { breakfastServed: staysToday } : {}),
    });
  }

  s.hospitalityXp += hospitalityXpGained;

  // Resolve open challenges: explicit responses win, then the timeout default.
  const responses = decisions.flatMap((d) => Object.entries(d.challengeResponses) as [keyof typeof cfg.challenges.table, ('full' | 'patch' | 'ignore')][]);
  for (const challenge of s.challenges) {
    if (challenge.resolved) continue;
    const explicit = responses.find(([type]) => type === challenge.type)?.[1];
    const timedOut = day >= challenge.deadlineDay;
    if (!explicit && !timedOut) continue;

    let outcome = resolveChallenge(cfg, challenge, explicit);
    if (outcome.cost > s.pot) {
      const patched = resolveChallenge(cfg, challenge, 'patch');
      if (patched.cost <= s.pot) {
        outcome = patched;
      } else {
        outcome = resolveChallenge(cfg, challenge, 'ignore');
      }
    }
    spendTotal += spend(s, outcome.cost, day, `Challenge: ${outcome.label} (${outcome.response})`);
    if (outcome.rewardCoins > 0) {
      earn(s, outcome.rewardCoins, day, `Challenge reward: ${outcome.label}`);
    }
    if (outcome.rewardRating !== 0) {
      const def = cfg.challenges.table[challenge.type];
      const targets = def.affectsAllHomes ? s.homes : s.homes.filter((h) => h.id === challenge.homeId);
      for (const target of targets) {
        target.ratingAdjustments.push({ value: outcome.rewardRating, label: `${outcome.label} (${outcome.response})` });
      }
    }
    challenge.resolved = { response: outcome.response, cost: outcome.cost, rewardCoins: outcome.rewardCoins, rewardRating: outcome.rewardRating, day };
    challengeEvents.push({
      type: challenge.type,
      response: outcome.response,
      cost: outcome.cost,
      rewardCoins: outcome.rewardCoins,
      rewardRating: outcome.rewardRating,
    });
  }

  // New challenge: when total stays crossed a trigger value, or on schedule.
  const staysNow = totalStays(s);
  const crossedTrigger = cfg.challenges.triggerAtTotalStays.some(
    (trigger) => prevStays < trigger && staysNow >= trigger
  );
  if (crossedTrigger || shouldTriggerChallenge(cfg, s, day)) {
    if (!s.challenges.some((c) => day - c.openedDay < cfg.challenges.windowDays)) {
      s.challenges.push(createChallenge(cfg, s, day));
    }
  }

  // Season advance.
  let seasonEnded = false;
  if (day % cfg.season.lengthDays === 0) {
    seasonEnded = true;
    s.season = { index: s.season.index + 1, day: 0 };
  }

  const log: DayLog = {
    day,
    eventId,
    homes: homeLogs,
    spend: spendTotal,
    potAfter: s.pot,
    hospitalityXpGained,
    challenges: challengeEvents,
    seasonEnded,
  };
  s.day = day;
  s.log.push(log);
  return { state: s, log };
}
