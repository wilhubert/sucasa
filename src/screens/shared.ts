// Shared types for the screens.

import type { ActionId, ChallengeResponse } from '../../engine/types';

/** The player's not-yet-committed choices for the current day. */
export interface Pending {
  rate: number;
  actions: Set<ActionId>;
  /** Arrival ids the player turned away; they book elsewhere when the day ends. */
  declined: Set<string>;
  challengeChoices: Record<string, ChallengeResponse>;
}
