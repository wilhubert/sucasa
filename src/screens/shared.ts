// Shared types for the screens.

import type { ActionId, ChallengeResponse } from '../../engine/types';

/** The player's not-yet-committed choices for the current day. */
export interface Pending {
  rate: number;
  actions: Set<ActionId>;
  /** Arrival ids the player turned away; they book elsewhere when the day ends. */
  declined: Set<string>;
  challengeChoices: Record<string, ChallengeResponse>;
  /** Booking conflict answers: the accepted candidate, and whether the runner-up is passed to a co-host. */
  conflictChoices: Record<string, { winnerId: string; runnerUpToCoHost: boolean }>;
  /** Overlapping-time request answers (accept is the default). */
  requestChoices: Record<string, 'accept' | 'decline'>;
  /** Answer to the day's amenity breakdown. */
  amenityIssue?: 'rush' | 'absorb' | 'cohost';
  /** Accept the overbooked co-host's waitlisted guest into the open slot. */
  acceptReferral: boolean;
  /** Serve breakfast today: per-guest cost, happier reviews. */
  serveBreakfast: boolean;
}
