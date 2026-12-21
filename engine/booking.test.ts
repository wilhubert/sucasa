import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import type { GameConfig, PersonaRules } from './config';
import type { HomeState, SegmentId } from './types';
import { planBookingDay, bookingConflictFor, bookingActive } from './booking';
import { previewArrivals, generateArrivals } from './guests';
import { attemptStay } from './hosting';
import { postHostReply, ratingOf } from './reviews';
import { createGame, playDay, previewDay } from './tick';

// A miniature registry with the v0.5 archetypes so the tactical layer has
// named guests to work with, mirroring the shape src/data/guests.ts injects.
// Everyone weights the test homes evenly so no booking is "off the beaten
// path": the mismatch gate never fires and stays succeed or fail for the
// reason each test is isolating.
function rules(): PersonaRules {
  const houses = { houseboat: 5, loft: 5, apartment: 5, cityHouse: 5 };
  return {
    offTypeChance: 0,
    mismatchWeightFloor: 1,
    mismatchRatingThreshold: 4.3,
    mismatchScorePenalty: 0.7,
    sootheTagFromActions: { soundproof: 'quiet' },
    guests: [
      // Couples: party-risk (red flags) and one plain guest.
      { id: 'partyA', archetype: 'partyRisk', segment: 'couple', houses, likes: ['nightlife'] },
      { id: 'partyB', archetype: 'partyRisk', segment: 'couple', houses, likes: ['nightlife'] },
      { id: 'plainA', archetype: 'plain', segment: 'couple', houses, likes: [] },
      // Wellness: the co-host standby referral pool.
      { id: 'zenA', archetype: 'wellness', segment: 'couple', houses, likes: ['quiet'] },
      // Event group with check-in requests.
      { id: 'groupA', archetype: 'eventGroup', segment: 'family', houses, likes: ['food'] },
      // VIP critic and a plain business traveler to compare against.
      { id: 'criticA', archetype: 'vipCritic', segment: 'businessTraveler', houses, likes: ['quiet'] },
      { id: 'bizA', archetype: 'plain', segment: 'businessTraveler', houses, likes: [] },
    ],
  };
}

interface Tuning {
  redFlagChance?: number;
  requestChance?: number;
  cancellationChance?: number;
  referralChance?: number;
  amenityChance?: number;
  noiseStrikeChance?: number;
  arrivalWeights?: Partial<Record<SegmentId, number>>;
  /** Restrict the registry to these guest ids. */
  onlyGuests?: string[];
}

function cfgWith(tuning: Tuning = {}): GameConfig {
  const all = rules().guests;
  const guests = tuning.onlyGuests ? all.filter((g) => tuning.onlyGuests!.includes(g.id)) : all;
  return {
    ...CONFIG,
    segments: {
      ...CONFIG.segments,
      ...Object.fromEntries(
        Object.entries(tuning.arrivalWeights ?? {}).map(([id, w]) => [
          id,
          { ...CONFIG.segments[id as SegmentId], arrivalWeight: w },
        ])
      ),
    },
    // Pin the day to exactly two arrivals so scenarios are deterministic.
    arrivals: { min: 2, extra: 0, extraChance: 0 },
    booking: {
      ...CONFIG.booking,
      redFlag: {
        ...CONFIG.booking.redFlag,
        chanceByArchetype: { partyRisk: tuning.redFlagChance ?? 0 },
        stay: { ...CONFIG.booking.redFlag.stay, noiseStrikeChance: tuning.noiseStrikeChance ?? 0.6 },
      },
      requests: {
        ...CONFIG.booking.requests,
        chanceByArchetype: { eventGroup: tuning.requestChance ?? 0 },
      },
      cancellation: { chance: tuning.cancellationChance ?? 0 },
      referral: { ...CONFIG.booking.referral, chance: tuning.referralChance ?? 0.75 },
    },
    amenityIssue: { ...CONFIG.amenityIssue, chance: tuning.amenityChance ?? 0 },
    personas: { ...rules(), guests },
  };
}

function makeHome(overrides: Partial<HomeState> = {}): HomeState {
  const review = (score: number) => ({
    day: 1,
    guestSegment: 'couple' as SegmentId,
    score,
    comment: '',
    breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: score },
  });
  return {
    id: 'home-1',
    memberId: 'm1',
    accommodation: 'houseboat',
    group: 'exotic',
    location: 'canalSide',
    noise: 4,
    amenities: 7,
    level: 1,
    rate: 40,
    cleanliness: 80,
    comfort: 80,
    fame: 20,
    totalStays: 0,
    rooms: 0,
    actionCounts: {},
    reviews: [review(4.5), review(4.5)],
    ratingAdjustments: [],
    ...overrides,
  };
}

function game(cfg: GameConfig, accommodation = 'houseboat', group: HomeState['group'] = 'exotic') {
  const state = createGame({
    seed: 4242,
    groupName: 'Test',
    cfg,
    homes: [{ memberId: 'm1', accommodation, group, location: 'canalSide' }],
  });
  // Fresh homes start at 60/50; multi-stay days would trip the mid-day
  // cleanliness/comfort gates, so the flow tests start from a tidy home.
  state.homes[0].rate = 40;
  state.homes[0].cleanliness = 90;
  state.homes[0].comfort = 80;
  return state;
}

const welcome = (extra: Record<string, unknown> = {}) => [
  { homeId: 'home-1', actions: [], welcome: true, challengeResponses: {}, ...extra },
];

/** Give a fresh game's home a proven 4.5 rating (family and business gates). */
function rated(state: ReturnType<typeof game>) {
  const review = (score: number) => ({
    day: 0,
    guestSegment: 'family' as SegmentId,
    score,
    comment: '',
    breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: score },
  });
  state.homes[0].reviews.push(review(4.5), review(4.5));
  return state;
}

describe('planBookingDay (the tactical day plan)', () => {
  it('is dormant without a persona registry: arrivals pass through untouched', () => {
    const home = makeHome();
    const raw = generateArrivals(CONFIG, 99, 2, home);
    const plan = planBookingDay(CONFIG, 99, 2, home, raw);
    expect(bookingActive(CONFIG)).toBe(false);
    expect(plan.arrivals).toEqual(raw);
    expect(plan.cancellation).toBeUndefined();
    expect(plan.referral).toBeUndefined();
    expect(plan.amenityIssue).toBeUndefined();
  });

  it('stamps red-flag notes only on flagged archetypes, deterministically', () => {
    const cfg = cfgWith({ redFlagChance: 1, arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const home = makeHome();
    const plan = planBookingDay(cfg, 4242, 3, home, generateArrivals(cfg, 4242, 3, home));
    expect(plan.arrivals.length).toBeGreaterThan(0);
    for (const g of plan.arrivals) {
      if (g.personaId === 'partyA' || g.personaId === 'partyB') {
        expect(g.redFlagNote ?? '').not.toBe('');
      } else {
        expect(g.redFlagNote).toBeUndefined();
      }
    }
    const again = planBookingDay(cfg, 4242, 3, home, generateArrivals(cfg, 4242, 3, home));
    expect(again).toEqual(plan);
  });

  it('cancels a confirmed booking at day start and offers a wellness standby referral', () => {
    const cfg = cfgWith({ cancellationChance: 1, referralChance: 1, arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const preview = previewDay(game(cfg), cfg);
    expect(preview.cancellation).toBeDefined();
    const cancelled = preview.arrivals.find((a) => a.id === preview.cancellation!.arrivalId);
    expect(cancelled?.cancelled).toBe(true);
    expect(preview.referral).toBeDefined();
    expect(preview.referral!.personaId).toBe('zenA');
    expect(preview.referral!.segment).toBe('couple');
  });

  it('marks one amenity broken for the day when the dice roll one', () => {
    const cfg = cfgWith({ amenityChance: 1 });
    const home = makeHome();
    const plan = planBookingDay(cfg, 4242, 5, home, generateArrivals(cfg, 4242, 5, home));
    expect(plan.amenityIssue).toBeDefined();
    expect(Object.keys(CONFIG.amenityIssue.table)).toContain(plan.amenityIssue!.id);
    expect(plan.amenityIssue!.rushRepairCost).toBe(
      CONFIG.amenityIssue.table[plan.amenityIssue!.id].rushRepairCost
    );
  });
});

describe('booking conflicts', () => {
  // Exotic homes take a single stay per day: two fitting couple arrivals
  // always leave the one slot contested.
  const twoCoupleCfg = () => cfgWith({ arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
  const famePerStay = (group: HomeState['group']) =>
    CONFIG.hosting.wear.fame + CONFIG.groups[group].fameGainPerStay;

  it('generates a conflict pair for the open slot when demand exceeds capacity', () => {
    const cfg = twoCoupleCfg();
    const preview = previewDay(game(cfg), cfg);
    expect(preview.conflicts).toHaveLength(1);
    const [a, b] = preview.conflicts[0].candidateIds;
    const fitting = preview.arrivals.filter((x) => x.fits && !x.cancelled);
    expect(fitting.length).toBeGreaterThanOrEqual(2);
    expect(new Set([a, b])).toEqual(new Set([fitting[0].id, fitting[1].id]));
  });

  it('awards the slot to the chosen winner and declines the runner-up at 0 fame', () => {
    const cfg = twoCoupleCfg();
    const state = game(cfg);
    const preview = previewDay(state, cfg);
    const conflict = preview.conflicts[0];
    const winner = preview.arrivals.find((a) => a.id === conflict.candidateIds[1])!;
    const loserId = conflict.candidateIds[0];

    const { state: after, log } = playDay(
      state,
      welcome({ conflictChoices: { [conflict.id]: { winnerId: winner.id, runnerUpToCoHost: false } } }),
      cfg
    );
    const homeLog = log.homes[0];
    expect(homeLog.refusedFame ?? 0).toBe(0);
    expect(after.homes[0].fame).toBe(state.homes[0].fame + famePerStay('exotic')); // one stay's wear only
    const stayed = homeLog.results.filter((r) => r.status === 'success');
    expect(stayed).toHaveLength(1);
    expect(stayed[0].personaId).toBe(winner.personaId);
    expect(homeLog.results.some((r) => r.status === 'success' && r.personaId === preview.arrivals.find((a) => a.id === loserId)?.personaId)).toBe(false);
  });

  it('sending the runner-up to a co-host earns a co-host assist and fame', () => {
    const cfg = twoCoupleCfg();
    const state = game(cfg);
    const preview = previewDay(state, cfg);
    const conflict = preview.conflicts[0];
    const winnerId = conflict.candidateIds[0];

    const { state: after, log } = playDay(
      state,
      welcome({ conflictChoices: { [conflict.id]: { winnerId, runnerUpToCoHost: true } } }),
      cfg
    );
    expect(after.coHostAssists).toBe(CONFIG.booking.conflict.passToCoHostAssists);
    expect(log.homes[0].coHostAssistsGained).toBe(CONFIG.booking.conflict.passToCoHostAssists);
    expect(after.homes[0].fame).toBe(
      state.homes[0].fame + famePerStay('exotic') + CONFIG.booking.conflict.passToCoHostFame
    );
  });

  it('keeps the conflict helper dormant when there is no contest', () => {
    const cfg = twoCoupleCfg();
    const home = makeHome({ rooms: 3 }); // capacity 4: nothing is contested
    const arrivals = previewArrivals(cfg, 4242, 3, home);
    expect(bookingConflictFor(cfg, 3, home, arrivals)).toBeUndefined();
  });
});

describe('red-flag screening and the turn-away fairness rule', () => {
  // Only party personas exist, so every arrival is red-flagged; the strike
  // chance is forced to 1 so consequences are deterministic.
  const flaggedCfg = () =>
    cfgWith({
      redFlagChance: 1,
      noiseStrikeChance: 1,
      onlyGuests: ['partyA', 'partyB'],
      arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 },
    });

  it('a red-flag stay costs extra cleanliness and files a neighbour noise strike', () => {
    const cfg = flaggedCfg();
    const state = game(cfg, 'apartment', 'pristine');
    const plan = planBookingDay(cfg, state.seed, 1, state.homes[0], generateArrivals(cfg, state.seed, 1, state.homes[0]));
    expect(plan.arrivals.every((g) => g.redFlagNote !== undefined)).toBe(true);

    const { state: after, log } = playDay(state, welcome(), cfg);
    const homeLog = log.homes[0];
    const stays = homeLog.results.filter((r) => r.status === 'success').length;
    expect(stays).toBe(2); // pristine capacity 2, both arrivals fit
    expect(homeLog.noiseStrikes).toBe(stays);
    // Extra mess beyond normal wear, plus the strike's noise.
    expect(after.homes[0].noise).toBe(
      state.homes[0].noise + CONFIG.booking.redFlag.stay.noiseStrikeNoise * stays
    );
    expect(after.homes[0].cleanliness).toBe(
      state.homes[0].cleanliness +
        stays * (CONFIG.hosting.wear.cleanliness + CONFIG.booking.redFlag.stay.cleanlinessHit)
    );
  });

  it('turning away a red-flag guest costs no fame and flags them to your co-hosts', () => {
    const cfg = flaggedCfg();
    const state = game(cfg, 'apartment', 'pristine');
    const preview = previewDay(state, cfg);
    const victim = preview.arrivals.find((a) => a.redFlagNote && a.fits && !a.cancelled)!;

    const { state: after, log } = playDay(state, welcome({ declinedGuestIds: [victim.id] }), cfg);
    expect(log.homes[0].refusedFame ?? 0).toBe(0); // CONFIG.refusal.redFlagFamePenalty
    expect(after.flaggedPersonas).toContain(victim.personaId);
    // The flag surfaces as a co-host warning when that guest applies again.
    const warned = previewArrivals(cfg, 4242, 1, after.homes[0], after.flaggedPersonas);
    expect(warned.filter((a) => a.coHostWarned).map((a) => a.personaId)).toContain(victim.personaId);
  });

  it('turning away a fair guest still costs the word-of-mouth penalty', () => {
    const cfg = cfgWith({ onlyGuests: ['plainA'], arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const state = game(cfg, 'apartment', 'pristine');
    const preview = previewDay(state, cfg);
    const victim = preview.arrivals.find((a) => a.fits && !a.cancelled)!;

    const { state: after, log } = playDay(state, welcome({ declinedGuestIds: [victim.id] }), cfg);
    expect(log.homes[0].refusedFame).toBe(CONFIG.refusal.famePenalty);
    expect(after.homes[0].fame).toBeLessThan(state.homes[0].fame);
    expect(after.flaggedPersonas).toEqual([]);
  });
});

describe('co-host standby (last-minute cancellation + referral)', () => {
  const cancelledCfg = () =>
    cfgWith({
      cancellationChance: 1,
      referralChance: 1,
      arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 },
    });

  it('an accepted referral fills the freed slot and earns co-host fame', () => {
    const cfg = cancelledCfg();
    const state = game(cfg, 'apartment', 'pristine');
    const { state: after, log } = playDay(state, welcome({ acceptReferral: true }), cfg);
    const homeLog = log.homes[0];
    const referral = homeLog.results.find((r) => r.personaId === 'zenA');
    expect(referral?.status).toBe('success');
    // Two stays: the surviving arrival plus the co-host's guest.
    expect(homeLog.results.filter((r) => r.status === 'success')).toHaveLength(2);
    expect(after.homes[0].fame).toBe(
      state.homes[0].fame + 2 * CONFIG.hosting.wear.fame + CONFIG.booking.referral.fameBonus
    );
  });

  it('an unaccepted referral leaves the slot empty', () => {
    const cfg = cancelledCfg();
    const state = game(cfg, 'apartment', 'pristine');
    const { state: after, log } = playDay(state, welcome({}), cfg);
    const homeLog = log.homes[0];
    // One arrival cancelled at day start, the other stayed; the co-host's
    // guest never took the freed slot.
    expect(homeLog.results.filter((r) => r.status === 'success')).toHaveLength(1);
    expect(after.homes[0].totalStays).toBe(1);
  });
});

describe('amenity breakdowns', () => {
  it('an unresolved breakdown docks every stay review; a rush repair pays instead', () => {
    const cfg = cfgWith({ amenityChance: 1, arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const plan = planBookingDay(cfg, 4242, 7, makeHome(), generateArrivals(cfg, 4242, 7, makeHome()));
    const issue = plan.amenityIssue!;

    const base = attemptStay(cfg, { seed: 1, day: 7, home: makeHome(), segment: 'couple', eventId: 'quietSeason', personaId: 'plainA' });
    const hit = attemptStay(cfg, { seed: 1, day: 7, home: makeHome(), segment: 'couple', eventId: 'quietSeason', personaId: 'plainA', amenityIssuePenalty: issue.reviewPenalty });
    expect(hit.review!.score).toBeCloseTo(base.review!.score + issue.reviewPenalty, 10);
    expect(hit.review!.breakdown.amenityIssue).toBeCloseTo(issue.reviewPenalty, 10);
  });

  it('the rush repair is paid from the pot and clears the penalty for the day', () => {
    const cfg = cfgWith({ amenityChance: 1, arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const state = game(cfg, 'apartment', 'pristine');
    const issue = previewDay(state, cfg).amenityIssue!;
    const { state: after, log } = playDay(state, welcome({ amenityIssueResponse: 'rush' }), cfg);
    expect(log.spend).toBeGreaterThanOrEqual(issue.rushRepairCost);
    const repair = after.ledger.find((e) => e.label === `Rush repair (${issue.label})`);
    expect(repair?.amount).toBe(-issue.rushRepairCost);
    for (const r of log.homes[0].results) {
      if (r.review) expect(r.review.breakdown.amenityIssue).toBeUndefined();
    }
  });

  it('a co-host repair boost spends co-host assists instead of coins', () => {
    const cfg = cfgWith({ amenityChance: 1, arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const state = game(cfg, 'apartment', 'pristine');
    state.coHostAssists = CONFIG.amenityIssue.coHostFixAssists;
    const { state: after, log } = playDay(state, welcome({ amenityIssueResponse: 'cohost' }), cfg);
    expect(after.coHostAssists).toBe(0);
    expect(log.spend).toBeLessThan(previewDay(state, cfg).amenityIssue!.rushRepairCost);
    for (const r of log.homes[0].results) {
      if (r.review) expect(r.review.breakdown.amenityIssue).toBeUndefined();
    }
  });

  it('is especially severe with critic guests: harsher review and fame penalty', () => {
    const cfg = cfgWith({ onlyGuests: ['criticA', 'bizA'], arrivalWeights: { couple: 0, family: 0, budgetTraveler: 0 } });
    const home = makeHome({ rate: 100, cleanliness: 70, amenities: 5 }); // rated 4.5, premium-safe price, not spotless
    const broken = attemptStay(cfg, {
      seed: 1, day: 9, home, segment: 'businessTraveler', eventId: 'quietSeason',
      personaId: 'criticA', amenityIssuePenalty: CONFIG.amenityIssue.table.wifi.reviewPenalty,
    });
    const intact = attemptStay(cfg, {
      seed: 1, day: 9, home, segment: 'businessTraveler', eventId: 'quietSeason', personaId: 'criticA',
    });
    expect(broken.status).toBe('success');
    expect(broken.review!.breakdown.critic).toBe(CONFIG.booking.critic.broken.reviewPenalty);
    expect(broken.review!.score).toBeCloseTo(intact.review!.score + CONFIG.booking.critic.broken.reviewPenalty, 10);
    expect(broken.fameBonus).toBe(CONFIG.booking.critic.broken.fame);
  });
});

describe('VIP critic bonus and archetype payouts', () => {
  it('rewards a spotless, intact home with fame and review bonus', () => {
    const cfg = cfgWith({ onlyGuests: ['criticA', 'bizA'], arrivalWeights: { couple: 0, family: 0, budgetTraveler: 0 } });
    const home = makeHome({ cleanliness: 90, amenities: 9, rate: 100 });
    const critic = attemptStay(cfg, { seed: 2, day: 4, home, segment: 'businessTraveler', eventId: 'quietSeason', personaId: 'criticA' });
    const plain = attemptStay(cfg, { seed: 2, day: 4, home, segment: 'businessTraveler', eventId: 'quietSeason', personaId: 'bizA' });
    expect(critic.status).toBe('success');
    expect(plain.status).toBe('success');
    expect(critic.review!.breakdown.critic).toBe(CONFIG.booking.critic.bonus.reviewBonus);
    expect(critic.review!.score).toBeCloseTo(plain.review!.score + CONFIG.booking.critic.bonus.reviewBonus, 10);
    expect(critic.fameBonus).toBe(CONFIG.booking.critic.bonus.fame);
  });

  it('a grubby home earns the critic neither bonus nor penalty', () => {
    const cfg = cfgWith({ onlyGuests: ['criticA', 'bizA'], arrivalWeights: { couple: 0, family: 0, budgetTraveler: 0 } });
    const home = makeHome({ cleanliness: 70, amenities: 5, rate: 100 });
    const critic = attemptStay(cfg, { seed: 2, day: 4, home, segment: 'businessTraveler', eventId: 'quietSeason', personaId: 'criticA' });
    expect(critic.status).toBe('success');
    expect(critic.review!.breakdown.critic).toBeUndefined();
    expect(critic.fameBonus).toBeUndefined();
  });

  it('party guests pay out more than a plain guest in the same segment', () => {
    const cfg = cfgWith({ onlyGuests: ['partyA', 'plainA'], arrivalWeights: { family: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const home = makeHome({ accommodation: 'loft', group: 'pristine' });
    const party = attemptStay(cfg, { seed: 3, day: 5, home, segment: 'couple', eventId: 'quietSeason', personaId: 'partyA' });
    const plain = attemptStay(cfg, { seed: 3, day: 5, home, segment: 'couple', eventId: 'quietSeason', personaId: 'plainA' });
    expect(party.income).toBe(Math.round(plain.income * CONFIG.booking.archetypeIncomeMult.partyRisk));
  });
});

describe('early check-in / late check-out crunch', () => {
  it('declining the request costs the guest some tip and a sliver of rating', () => {
    const cfg = cfgWith({ onlyGuests: ['groupA'], arrivalWeights: { couple: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const home = makeHome({ comfort: 80 });
    const accepted = attemptStay(cfg, { seed: 4, day: 6, home, segment: 'family', eventId: 'quietSeason', personaId: 'groupA' });
    const declined = attemptStay(cfg, { seed: 4, day: 6, home, segment: 'family', eventId: 'quietSeason', personaId: 'groupA', requestDeclined: true });
    expect(accepted.status).toBe('success');
    expect(declined.status).toBe('success');
    expect(declined.income).toBe(
      Math.round(accepted.income * (1 - CONFIG.booking.requests.declineTipPenalty))
    );
    expect(declined.review!.breakdown.request).toBeCloseTo(-CONFIG.booking.requests.declineRatingPenalty, 10);
    expect(declined.review!.score).toBeCloseTo(accepted.review!.score - CONFIG.booking.requests.declineRatingPenalty, 10);
  });

  it('accepting overlapping times on a multi-stay day crunches turnover cleanliness', () => {
    const cfg = cfgWith({ requestChance: 1, onlyGuests: ['groupA'], arrivalWeights: { couple: 0, businessTraveler: 0, budgetTraveler: 0 } });
    const state = rated(game(cfg, 'apartment', 'pristine'));
    const { state: after, log } = playDay(state, welcome(), cfg);
    const homeLog = log.homes[0];
    const stays = homeLog.results.filter((r) => r.status === 'success');
    expect(stays.length).toBeGreaterThanOrEqual(2);
    expect(homeLog.turnoverCrunch).toBe(true);
    const wear =
      stays.length * CONFIG.hosting.wear.cleanliness + CONFIG.booking.requests.crunchCleanliness;
    expect(after.homes[0].cleanliness).toBe(state.homes[0].cleanliness + wear);
  });
});

describe('host replies on reviews', () => {
  function stateWithReview(score: number) {
    const cfg = cfgWith({});
    const state = game(cfg);
    state.homes[0].reviews.push({
      day: 1,
      guestSegment: 'couple',
      personaId: 'plainA',
      score,
      comment: 'Meh.',
      breakdown: { cleanliness: 0, comfort: 0, amenities: 0, noise: 0, priceValue: 0, suspicion: 0, total: score },
    });
    return state;
  }

  it('recovers fame, marks the review replied and posts the text', () => {
    const cfg = cfgWith({});
    const state = stateWithReview(3);
    const fameBefore = state.homes[0].fame;
    const outcome = postHostReply(cfg, state, 'home-1', 0, 'explainFix');
    expect(outcome.ok).toBe(true);
    expect(outcome.cost).toBe(0);
    expect(outcome.fameRecovered).toBe(CONFIG.reviews.replyFameRecovery);
    expect(state.homes[0].fame).toBe(fameBefore + CONFIG.reviews.replyFameRecovery);
    const review = state.homes[0].reviews[0];
    expect(review.replied).toBe(true);
    expect(review.replyOptionId).toBe('explainFix');
    expect(review.replyText).toBe(CONFIG.reviews.options[0].text);
  });

  it('a reply with a perk cost is paid from the pot and journalled', () => {
    const cfg = cfgWith({});
    const state = stateWithReview(2.5);
    const potBefore = state.pot;
    const perk = cfg.reviews.options.find((o) => o.cost > 0)!;
    const outcome = postHostReply(cfg, state, 'home-1', 0, perk.id);
    expect(outcome.ok).toBe(true);
    expect(outcome.cost).toBe(perk.cost);
    expect(state.pot).toBe(potBefore - perk.cost);
    expect(state.ledger.some((e) => e.label === `Host reply (${perk.label})`)).toBe(true);
  });

  it('guards: already replied, happy reviews, unknown options, missing funds', () => {
    const cfg = cfgWith({});
    const state = stateWithReview(3);
    expect(postHostReply(cfg, state, 'home-1', 0, 'explainFix').ok).toBe(true);
    expect(postHostReply(cfg, state, 'home-1', 0, 'explainFix').ok).toBe(false);

    const happy = stateWithReview(4.5);
    expect(postHostReply(cfg, happy, 'home-1', 0, 'explainFix').ok).toBe(false);

    expect(postHostReply(cfg, stateWithReview(3), 'home-1', 0, 'nope').ok).toBe(false);

    const poor = stateWithReview(3);
    poor.pot = 0;
    const perk = cfg.reviews.options.find((o) => o.cost > 0)!;
    expect(postHostReply(cfg, poor, 'home-1', 0, perk.id).ok).toBe(false);
  });

  it('leaves the rating math alone (replies change fame, not scores)', () => {
    const cfg = cfgWith({});
    const state = stateWithReview(3);
    const before = ratingOf(cfg, state.homes[0]);
    postHostReply(cfg, state, 'home-1', 0, 'explainFix');
    expect(ratingOf(cfg, state.homes[0])).toBe(before);
  });
});
