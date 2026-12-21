// @vitest-environment jsdom
// Smoke test for the responsive app shell: walks the whole player flow —
// join, choose guesthouse, co-host map, first day, guesthouse, manage, end of
// day, overview — and checks each screen renders its headline content.

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { GAME_CONFIG } from './data/guests';
import { createGame } from '../engine/tick';
import type { GameState } from '../engine/types';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

/** Walk onboarding up to the Your Guesthouse screen. */
function onboard() {
  fireEvent.click(screen.getByRole('button', { name: /Join the group/i }));
  fireEvent.click(screen.getByRole('button', { name: /Choose Houseboat/i }));
  fireEvent.click(screen.getByRole('button', { name: /Place my guesthouse/i }));
  fireEvent.click(screen.getByRole('button', { name: /Set price and continue/i }));
}

/**
 * Drop a deterministically-seeded save into localStorage so tactical
 * scenarios (conflicts, breakdowns, referrals) can be tested without
 * fishing for random seeds.
 */
function injectSave(seed: number, accommodation = 'houseboat', group: GameState['homes'][number]['group'] = 'exotic'): GameState {
  const state = createGame({
    seed,
    groupName: 'Porchlight Collective',
    cfg: GAME_CONFIG,
    homes: [{ memberId: 'you', accommodation, group, location: 'oldTown' }],
  });
  localStorage.setItem('sucasa-prototype-v1', JSON.stringify(state));
  return state;
}

/** Continue past Welcome back into the guesthouse screen of an injected save. */
function enterHouse() {
  fireEvent.click(screen.getByRole('button', { name: /Open today's guesthouse/i }));
  expect(screen.getByText(/Today's guests/i)).toBeTruthy();
}

describe('app flow', () => {
  it('onboards a new player through to the daily loop', () => {
    render(<App />);

    // Join
    expect(screen.getByText(/You're invited/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Join the group/i }));

    // Choose guesthouse
    expect(screen.getByText('Choose your guesthouse')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Choose Houseboat/i }));

    // Co-host map (onboarding)
    expect(screen.getByText('Your co-hosts across the world')).toBeTruthy();
    expect(screen.getByText(/friends abroad/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Place my guesthouse/i }));

    // First day
    expect(screen.getByText('Your first guesthouse')).toBeTruthy();
    // The arriving guest shows as a named persona check-in with a stay length.
    expect(screen.getByText(/Checking in today from/i)).toBeTruthy();
    expect(screen.getByText(/staying \d+ nights?/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Set price and continue/i }));

    // Your guesthouse
    expect(screen.getByText(/Today's guests/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Decorate' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Manage/i }));

    // Manage
    expect(screen.getByText('Manage & grow')).toBeTruthy();
    expect(screen.getByText('Nightly price')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Finish day/i }));

    // End of day
    expect(screen.getByText(/Good night, Sam/i)).toBeTruthy();
    expect(screen.getByText("Today's recap")).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));

    // Overview
    expect(screen.getByText('Postcards')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Guesthouses' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Copy link/i })).toBeTruthy();

    // Co-host map reachable from overview
    fireEvent.click(screen.getByRole('button', { name: /World map/i }));
    expect(screen.getByText('Your co-hosts across the world')).toBeTruthy();
  });

  it('waves at a friend and remembers it', () => {
    render(<App />);
    onboard();
    // Waves live on the co-host map, reachable from the guesthouse's overview.
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    fireEvent.click(screen.getByRole('button', { name: /World map/i }));

    fireEvent.click(screen.getByRole('button', { name: /Send a wave to Maya/i }));
    expect(screen.getByText('Waved to Maya!')).toBeTruthy();
    expect(screen.getByText('Saw your wave! Lantern glowing')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('sucasa-waves-v1') ?? '[]')).toContain('maya');
  });

  it('moves the home base and rewrites arcs and unlocks', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Join the group/i }));
    fireEvent.click(screen.getByRole('button', { name: /Choose Houseboat/i }));

    // Co-host map onboarding: default Portland + canal side feel.
    const firstPath = document.querySelector('svg[viewBox="0 0 400 300"] path');
    expect(firstPath?.getAttribute('d')).toMatch(/^M 76 102 Q 148 52 220 87$/);

    // Switching the city moves the arc start and the unlock list.
    fireEvent.change(screen.getByLabelText('Home base city'), {
      target: { value: 'Austin' },
    });
    expect(firstPath?.getAttribute('d')).toMatch(/^M 92 123 Q 148 52 220 87$/);
    expect(screen.getByText('Terracotta Loft')).toBeTruthy();

    // The GPS button drops the pin on the player's real position: a Utrecht
    // fix snaps to Maya's exact city pin, label and time zone.
    Object.defineProperty(window.navigator, 'geolocation', {
      value: {
        getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void) =>
          ok({ coords: { latitude: 52.09, longitude: 5.12 } }),
      },
      configurable: true,
    });
    fireEvent.click(screen.getByRole('button', { name: /Use my location/i }));
    await waitFor(() =>
      expect(firstPath?.getAttribute('d')).toMatch(/^M 220 87 Q 148 52 220 87$/)
    );
    expect(screen.getByRole('button', { name: 'Your pin in Utrecht' })).toBeTruthy();
    expect((screen.getByLabelText('Home base city') as HTMLSelectElement).value).toBe('Utrecht');
    Reflect.deleteProperty(window.navigator, 'geolocation');
  });

  it('decorates a hotspot and persists the choice', () => {
    render(<App />);
    onboard();

    fireEvent.click(screen.getByRole('button', { name: 'Decorate' }));
    fireEvent.click(screen.getByRole('button', { name: /Balcony Eave/i }));
    fireEvent.click(screen.getByText('Brass Lantern'));

    const placed = JSON.parse(localStorage.getItem('sucasa-decor-v1') ?? '{}');
    expect(placed.porch).toBe('lantern');
  });

  it('turns an arriving guest away before the day ends', () => {
    render(<App />);
    onboard();

    // Refuse the first arrival; the card flips to an undo state.
    fireEvent.click(screen.getAllByRole('button', { name: /Turn away/i })[0]);
    expect(screen.getByRole('button', { name: /Welcome them back/i })).toBeTruthy();
    expect(screen.getByText(/will be turned away when the day ends/i)).toBeTruthy();

    // Undo also works.
    fireEvent.click(screen.getByRole('button', { name: /Welcome them back/i }));
    expect(screen.getAllByRole('button', { name: /Turn away/i }).length).toBeGreaterThan(0);

    // Refuse again and finish the day with the guest turned away.
    fireEvent.click(screen.getAllByRole('button', { name: /Turn away/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Welcome guests/i }));
    expect(screen.getByText(/Good night, Sam/i)).toBeTruthy();
    expect(screen.getByText("Today's recap")).toBeTruthy();
  });

  it('renders the full 60-persona guest directory with portraits', () => {
    render(<App />);
    onboard();
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    fireEvent.click(screen.getByRole('button', { name: /Open the guest directory/i }));

    expect(screen.getByText('Guest directory')).toBeTruthy();
    expect(screen.getByText('60 guests · 12 archetypes')).toBeTruthy();
    // Every persona's portrait renders, including the 20 new ones.
    const imgs = document.querySelectorAll('img');
    expect(imgs.length).toBe(60);
    expect(screen.getByText('Diego')).toBeTruthy();
    expect(screen.getByText('Paloma')).toBeTruthy();
    expect(screen.getByText('Amara')).toBeTruthy();
    expect(screen.getByText('Dev & Maya')).toBeTruthy();
  });

  it('resolves a booking conflict: pass the runner-up to a co-host', () => {
    // Seed 5: two fitting couples compete for the exotic home's single slot.
    const state = injectSave(5);
    render(<App />);
    enterHouse();

    expect(screen.getByText(/One open slot, two candidates/i)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Pass to co-host/i })[0]);
    expect(screen.getByText(/takes the slot; .* heads to a co-host/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Welcome guests/i }));
    expect(screen.getByText(/Good night, Sam/i)).toBeTruthy();
    expect(screen.getByText(/\+1 co-host assist \(total 1\)/i)).toBeTruthy();
    // No fame was lost to the runner-up's turn-away.
    expect(screen.queryByText(/fame lost to refusals/i)).toBeNull();
    // The assist persists into the saved state.
    const saved = JSON.parse(localStorage.getItem('sucasa-prototype-v1') ?? '{}') as GameState;
    expect(saved.coHostAssists).toBe(1);
    expect(saved.homes[0].fame).toBe(state.homes[0].fame); // -5 wear, +3 exotic stay, +2 co-host thanks: a wash
  });

  it('answers an amenity breakdown from the Manage screen', () => {
    // Seed 13: one amenity is broken for the day.
    injectSave(13);
    render(<App />);
    enterHouse();

    fireEvent.click(screen.getByRole('button', { name: /Manage/i }));
    expect(screen.getByText('Amenity breakdown')).toBeTruthy();
    expect(screen.getByText(/Wi-Fi is down|Heating is out|Hot water is gone/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Take the hit/i }));

    fireEvent.click(screen.getByRole('button', { name: /Finish day/i }));
    expect(screen.getByText(/Good night, Sam/i)).toBeTruthy();
  });

  it('accepts a co-host standby referral for a cancelled booking', () => {
    // Seed 14 (cozy cottage, two slots): a confirmed booking cancels
    // at day start and an overbooked co-host offers their waitlisted guest
    // for the open slot.
    injectSave(14, 'cottage', 'cozy');
    render(<App />);
    enterHouse();

    expect(screen.getByText(/their slot is open for the day/i)).toBeTruthy();
    expect(screen.getByText(/Co-host standby/i)).toBeTruthy();

    // Answer on the world map before doors open.
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    fireEvent.click(screen.getByRole('button', { name: /World map/i }));
    expect(screen.getByText(/is overbooked/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Take them in/i }));
    expect(screen.getByText(/Referral accepted/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to your guesthouse/i }));
    fireEvent.click(screen.getByRole('button', { name: /Open & decorate/i }));
    fireEvent.click(screen.getByRole('button', { name: /Welcome guests/i }));
    expect(screen.getByText(/Good night, Sam/i)).toBeTruthy();
    // The co-host's wellness guest (Yuna) filled the freed slot.
    const saved = JSON.parse(localStorage.getItem('sucasa-prototype-v1') ?? '{}') as GameState;
    const results = saved.log[0].homes[0].results;
    expect(results.some((r) => r.personaId === 'yuna' && r.status === 'success')).toBe(true);
    expect(saved.homes[0].totalStays).toBe(1);
  });

  it('posts a host reply on a sub-4-star review and recovers fame', () => {
    const state = injectSave(13);
    state.homes[0].fame = 12;
    state.homes[0].reviews.push({
      day: 1,
      guestSegment: 'couple',
      personaId: 'yuna',
      score: 3.2,
      comment: 'The turnover felt rushed.',
      breakdown: {
        cleanliness: -0.2, comfort: 0, amenities: 0, noise: 0, priceValue: 0.3,
        suspicion: 0, total: 3.2,
      },
    });
    localStorage.setItem('sucasa-prototype-v1', JSON.stringify(state));
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Open today's guesthouse/i }));
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    // The Reviews screen is reached from a friend house card.
    fireEvent.click(screen.getAllByRole('button', { name: /Stay & leave review/i })[0]);

    // Yuna's portrait and sub-par review render with the one-tap replies.
    expect(screen.getByText(/Yuna · Day 1/)).toBeTruthy();
    expect(screen.getByText(/Reply to win back 4 fame/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Explain the fix/i }));

    // The reply posts, fame recovers, and the state persists it.
    expect(screen.getByText(/Your reply · \+4 fame recovered/i)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('sucasa-prototype-v1') ?? '{}') as GameState;
    expect(saved.homes[0].fame).toBe(16);
    expect(saved.homes[0].reviews[0].replied).toBe(true);
    expect(saved.homes[0].reviews[0].replyOptionId).toBe('explainFix');
  });
});
