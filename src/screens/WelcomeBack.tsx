// Welcome back (design: welcome_back_mobile + welcome_back_desktop).
// Returning-player screen: house-sitter recap, welcome-back gift, waiting
// postcards, and the continue CTA. Single column on mobile; on desktop the
// hero sits left and the gift/postcards/CTA stack right.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { GameState } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import { archetypeLabelOf, firstNameOf, recentGuests } from '../data/guests';

export function WelcomeBack({
  state,
  playerName,
  houseTitle,
  houseImage,
  onCollect,
  onContinue,
}: {
  state: GameState;
  playerName: string;
  houseTitle: string;
  houseImage: string;
  onCollect: () => void;
  onContinue: () => void;
}) {
  const home = state.homes[0];
  const [collected, setCollected] = useState(false);
  const totalStays = state.homes.reduce((sum, h) => sum + h.totalStays, 0);
  const lastIncome = state.log
    .slice(-3)
    .reduce((sum, l) => sum + (l.homes.find((h) => h.homeId === home.id)?.income ?? 0), 0);
  const location = CONFIG.locations[home.location];
  // The named guests who actually stayed while the player was away.
  const recent = recentGuests(state, home.id, 3);

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div>
          <span className="font-body text-label-sm text-light-primary">
            {state.groupName} · SuCasa
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Welcome back, {playerName}
          </h1>
        </div>
        <div className="inline-flex items-center gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="savings" className="text-base md:text-lg" />
          <span className="hidden md:inline font-body text-label-lg">Shared pot:</span>
          <span className="font-mono text-mono-sm md:text-mono-md tabular-nums">${state.pot}</span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.15fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Left: house-sitter recap */}
        <section className="rounded-xl bg-light-surface-container-lowest overflow-hidden shadow-sm border border-light-outline-variant/40">
          <div className="relative w-full aspect-[16/9] md:aspect-[16/10]">
            <img
              src={houseImage}
              alt={`${houseTitle} kept cozy while you were away`}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-gutter-sm md:bottom-gutter-md left-gutter-sm md:left-gutter-md px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface">
              <span className="font-body text-label-sm">
                {houseTitle} · {location.label}
              </span>
            </div>
          </div>
          <div className="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md md:gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Your house-sitter kept things warm
              </h2>
              <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty mt-gutter-xs">
                Nothing wilted and no guests were turned away while you took a breather.
                Everything carried right on at your pace.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm md:gap-gutter-md">
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {totalStays}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Guests hosted
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="font-mono text-mono-md text-success tabular-nums">
                  +${lastIncome}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Added to pot
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="font-mono text-mono-md text-light-primary tabular-nums">
                  Lv. {home.level}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Guesthouse
                </div>
              </div>
            </div>
            {recent.length > 0 && (
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Recent guests hosted
                </span>
                <div className="flex items-center gap-gutter-sm">
                  <div className="flex -space-x-3">
                    {recent.slice(0, 6).map((g) => (
                      <img
                        key={g.id}
                        src={g.avatar}
                        alt={g.name}
                        title={`${g.name} · ${archetypeLabelOf(g)}`}
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-light-surface-container-lowest shrink-0"
                      />
                    ))}
                  </div>
                  <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {recent
                      .slice(0, 2)
                      .map((g) => firstNameOf(g))
                      .join(', ')}
                    {recent.length > 2 ? ` +${recent.length - 2} more` : ''}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: gift, postcards, and continue */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-secondary-container/40 border border-light-primary/25 p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Icon name="redeem" />
              </div>
              <div>
                <h2 className="font-body text-title-md md:text-title-lg text-light-on-surface">
                  Welcome-back gift
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  $50 for your shared pot
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              className={`shrink-0 ${collected ? 'opacity-90' : ''}`}
              disabled={collected}
              onClick={() => {
                onCollect();
                setCollected(true);
              }}
            >
              <span className="font-body text-label-lg">{collected ? 'Collected' : 'Collect'}</span>
            </Button>
          </section>

          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {Math.max(1, state.postcards.length)} postcard
                {state.postcards.length === 1 ? '' : 's'} waiting
              </h2>
              <span className="font-body text-label-sm text-light-tertiary">From your co-hosts</span>
            </div>

            <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg border border-light-outline-variant/40 flex items-start gap-gutter-md">
              <div className="w-10 h-10 rounded-full bg-light-tertiary text-light-on-tertiary flex items-center justify-center shrink-0">
                <Icon name="directions_boat" className="text-lg" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <h3 className="font-body text-title-md text-light-on-surface">Maya · Utrecht</h3>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    Yesterday
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                  "Canal mist rolled right up to the porthole this morning. Saved you a cinnamon
                  bun."
                </p>
              </div>
            </article>

            <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg border border-light-outline-variant/40 flex items-start gap-gutter-md">
              <div className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Icon name="apartment" className="text-lg" />
              </div>
              <div className="flex-1">
                <div className="flex items-baseline justify-between gap-gutter-sm">
                  <h3 className="font-body text-title-md text-light-on-surface">Mateo · Lisbon</h3>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    2 days ago
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                  "Your birdfeeder note got my guests talking about Oakridge all dinner."
                </p>
              </div>
            </article>
          </section>

          <Button variant="primary" size="lg" className="w-full" onClick={onContinue}>
            <span className="font-body text-label-lg">Open today's guesthouse</span>
            <Icon name="arrow_forward" className="text-lg" />
          </Button>
        </div>
      </main>
    </Page>
  );
}
