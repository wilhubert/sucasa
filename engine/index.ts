// Public API of the pure rules engine. The future server imports exactly this.

export { CONFIG } from './config';
export type { GameConfig } from './config';
export type * from './types';
export { rngFor, mulberry32 } from './rng';
export {
  canSwitchAccommodation,
  clampAmenities,
  clampFame,
  clampNoise,
  clampStat,
  createHome,
} from './homes';
export { eventForDay, generateArrivals, previewArrivals } from './guests';
export {
  bookingActive,
  bookingConflictFor,
  conflictCandidatesOf,
  planBookingDay,
} from './booking';
export type { DayPlan } from './booking';
export {
  attemptStay,
  effectiveBudgetFor,
  eventBudgetMultiplier,
  guestBlockers,
  locationFactor,
  priceRatioFor,
  starFactor,
} from './hosting';
export {
  amenitiesForDay,
  canHostReply,
  makeReview,
  noiseForDay,
  postHostReply,
  priceValueFor,
  ratingOf,
  reviewComment,
  scoreReview,
} from './reviews';
export type { BookingScoreAdjust, HostReplyOutcome } from './reviews';
export {
  actionCost,
  applyActionEffects,
  canPerformAction,
  maxRoomsForLevel,
  nextSoundproofReduction,
  noiseFloorFor,
  soundproofReduction,
  suggestedActions,
} from './actions';
export {
  createChallenge,
  resolveChallenge,
  shouldTriggerChallenge,
  totalStays,
} from './challenges';
export { hospitalityInfo, xpForStay } from './hospitality';
export { createGame, playDay, previewDay } from './tick';
export type { CreateHomeOptions } from './tick';
export { applyCrossStay, canCrossStay, resolveWager, wagerScore } from './optional';
export type { WagerTier } from './optional';
