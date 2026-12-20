// @vitest-environment jsdom
// Smoke test for the responsive app shell: walks the whole player flow —
// join, choose guesthouse, crew map, first day, guesthouse, manage, end of
// day, overview — and checks each screen renders its headline content.

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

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

describe('app flow', () => {
  it('onboards a new player through to the daily loop', () => {
    render(<App />);

    // Join
    expect(screen.getByText(/You're invited/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Join the group/i }));

    // Choose guesthouse
    expect(screen.getByText('Choose your guesthouse')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Choose Houseboat/i }));

    // Crew map (onboarding)
    expect(screen.getByText('Your crew across the world')).toBeTruthy();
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

    // Crew map reachable from overview
    fireEvent.click(screen.getByRole('button', { name: /World map/i }));
    expect(screen.getByText('Your crew across the world')).toBeTruthy();
  });

  it('waves at a friend and remembers it', () => {
    render(<App />);
    onboard();
    // Waves live on the crew map, reachable from the guesthouse's overview.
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

    // Crew map onboarding: default Portland + canal side feel.
    const firstPath = document.querySelector('svg[viewBox="0 0 400 300"] path');
    expect(firstPath?.getAttribute('d')).toMatch(/^M 76 102 Q 148 52 220 87$/);

    // Switching the city moves the arc start and the unlock list.
    fireEvent.change(screen.getByLabelText('Home base city'), {
      target: { value: 'Austin' },
    });
    expect(firstPath?.getAttribute('d')).toMatch(/^M 92 123 Q 148 52 220 87$/);
    expect(screen.getByText('Terracotta Loft')).toBeTruthy();

    // The GPS button drops the pin on the Vancouver preset.
    fireEvent.click(screen.getByRole('button', { name: /Use my location/i }));
    await waitFor(() =>
      expect(firstPath?.getAttribute('d')).toMatch(/^M 72 87 Q 148 52 220 87$/)
    );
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
});
