import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { CONFIG } from '../../engine/config';
import {
  ARCHETYPES,
  GUESTS,
  GAME_CONFIG,
  guestById,
  recentGuests,
  type ArchetypeId,
} from './guests';

const ALL_ACCOMMODATIONS = Object.values(CONFIG.groups).flatMap((g) =>
  g.accommodations.map((a) => a.id)
);

/** Tags the home can actually offer (decor + the soundproof upgrade). */
const SOOTHABLE_TAGS = new Set(['quiet', 'pets', 'nightlife', 'food', 'nature']);

describe('guest registry', () => {
  it('has exactly 60 guests, 5 per archetype across all 12 archetypes', () => {
    expect(GUESTS).toHaveLength(60);
    for (const id of Object.keys(ARCHETYPES) as ArchetypeId[]) {
      const pool = GUESTS.filter((g) => g.archetype === id);
      expect(pool, id).toHaveLength(5);
    }
  });

  it('has unique ids and avatars, and every avatar file name is unique', () => {
    expect(new Set(GUESTS.map((g) => g.id)).size).toBe(60);
    expect(new Set(GUESTS.map((g) => g.avatar)).size).toBe(60);
    for (const g of GUESTS) {
      expect(g.avatar).toMatch(/^\/images\/personas\/guest_[a-z0-9_]+\.jpg$/);
    }
  });

  it('points every avatar at a real portrait file in public/images/personas', () => {
    for (const g of GUESTS) {
      expect(existsSync(`public${g.avatar}`), g.avatar).toBe(true);
    }
  });

  it('covers every engine segment and weights every accommodation', () => {
    const segments = new Set(GUESTS.map((g) => ARCHETYPES[g.archetype].segment));
    for (const segment of Object.keys(CONFIG.segments)) {
      expect(segments.has(segment as never), segment).toBe(true);
    }
    for (const g of GUESTS) {
      for (const accommodation of ALL_ACCOMMODATIONS) {
        expect(g.preferredHouses[accommodation], `${g.id} -> ${accommodation}`).toBeDefined();
        expect(g.preferredHouses[accommodation]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('gives every archetype a soothe path against a difficult off-type booking', () => {
    for (const id of Object.keys(ARCHETYPES) as ArchetypeId[]) {
      const likes = GUESTS.filter((g) => g.archetype === id).flatMap((g) => g.likes);
      expect(
        likes.some((like) => SOOTHABLE_TAGS.has(like)),
        id
      ).toBe(true);
    }
  });

  it('injects the full registry into the game config the app plays with', () => {
    expect(GAME_CONFIG.personas).toBeDefined();
    expect(GAME_CONFIG.personas!.guests).toHaveLength(60);
    expect(GAME_CONFIG.personas!.offTypeChance).toBe(CONFIG.personas!.offTypeChance);
    const first = GAME_CONFIG.personas!.guests[0];
    expect(first.houses).toBe(GUESTS[0].preferredHouses);
  });

  it('looks up guests by id and tolerates legacy ids', () => {
    expect(guestById('theo')?.name).toBe('Theo');
    expect(guestById('nope')).toBeUndefined();
    expect(guestById(undefined)).toBeUndefined();
  });

  it('collects the distinct recent guests of a home from the last logged days', () => {
    const state: Parameters<typeof recentGuests>[0] = {
      log: [
        { homes: [{ homeId: 'home-1', results: [
          { guestSegment: 'couple', personaId: 'theo', status: 'success', income: 1 },
          { guestSegment: 'couple', personaId: 'theo', status: 'success', income: 1 },
          { guestSegment: 'couple', personaId: 'nobody', status: 'success', income: 1 },
        ] }] },
        { homes: [{ homeId: 'home-2', results: [] }] },
        { homes: [{ homeId: 'home-1', results: [
          { guestSegment: 'family', personaId: 'bea-sam', status: 'cancelled', income: 0 },
          { guestSegment: 'couple', personaId: 'jun', status: 'success', income: 2 },
        ] }] },
      ],
    };
    const recent = recentGuests(state, 'home-1', 3);
    expect(recent.map((g) => g.id)).toEqual(['theo', 'jun']);
    // Window respected: only the last logged day.
    expect(recentGuests(state, 'home-1', 1).map((g) => g.id)).toEqual(['jun']);
  });
});
