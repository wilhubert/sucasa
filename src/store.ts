// Browser persistence for the text-only solo prototype (build-order step 1:
// no backend, browser storage only).

import { CONFIG } from '../engine/config';
import { createGame } from '../engine/tick';
import type { GameState, GroupId, LocationPresetId } from '../engine/types';

const STORAGE_KEY = 'sucasa-prototype-v1';

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearGame(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function newGame(opts: {
  groupName: string;
  group: GroupId;
  accommodation: string;
  location: LocationPresetId;
  seed: number;
}): GameState {
  return createGame({
    seed: opts.seed,
    groupName: opts.groupName || 'Our collective',
    cfg: CONFIG,
    homes: [
      {
        memberId: 'you',
        accommodation: opts.accommodation,
        group: opts.group,
        location: opts.location,
      },
    ],
  });
}
