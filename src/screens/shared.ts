// Shared types for the screens.

import type { ActionId, ChallengeResponse } from '../../engine/types';

/** The player's not-yet-committed choices for the current day. */
export interface Pending {
  rate: number;
  actions: Set<ActionId>;
  challengeChoices: Record<string, ChallengeResponse>;
}
