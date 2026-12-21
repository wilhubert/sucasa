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
    const state = JSON.parse(raw) as GameState;
    // v0.3 migration: homes gain `rooms` and `actionCounts` mid-prototype.
    // v0.4: `decorTags` (gameplay tags from placed decor) default to none.
    // v0.5: `coHostAssists` (co-op currency) and `flaggedPersonas` (co-host
    // warnings from red-flag turn-aways) join the state.
    for (const home of state.homes ?? []) {
      if (home.rooms === undefined) home.rooms = 0;
      if (home.actionCounts === undefined) home.actionCounts = {};
      if (home.decorTags === undefined) home.decorTags = [];
    }
    if (state.coHostAssists === undefined) {
      // v0.6 rename: the co-op currency used to be `crewAssists`.
      const legacy = state as GameState & { crewAssists?: number };
      state.coHostAssists = legacy.crewAssists ?? 0;
    }
    if (state.flaggedPersonas === undefined) state.flaggedPersonas = [];
    return state;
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
