// First day (design: first_day_mobile + first_day_desktop). Guided three-step
// opening: set your first price, then the flow explains welcoming and postcards.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import { IMAGES } from '../cohosts';
import { archetypeLabelOf, guestById } from '../data/guests';

export function FirstDay({
  state,
  preview,
  onDone,
}: {
  state: GameState;
  preview: DayPreview;
  onDone: (rate: number) => void;
}) {
  const home = state.homes[0];
  const [rate, setRate] = useState(home.rate);
  const sweet = preview.priceHint.sweet;
  const checkIn = preview.arrivals.find((a) => a.fits && !a.cancelled) ?? preview.arrivals[0];
  const checkInPersona = guestById(checkIn?.personaId);

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <span className="font-body text-label-sm text-light-primary">Day 1 · SuCasa</span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Your first guesthouse
          </h1>
        </div>
        <span className="px-gutter-md md:px-gutter-lg py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm md:text-label-lg">
          New · No reviews yet
        </span>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.2fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Left: the guesthouse scene */}
        <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-md border border-light-outline-variant/40">
          <img
            src={IMAGES.treehut}
            alt="Your new guesthouse"
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-gutter-sm left-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface">
            <span className="font-body text-label-sm">
              {CONFIG.locations[home.location].label} · No reviews yet
            </span>
          </div>
        </div>

        {/* Right: check-in, the three steps + CTA */}
        <div className="flex flex-col gap-gutter-lg">
        {checkIn && checkInPersona && (
          <section
            aria-label="Today's check-in"
            className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-primary/30 flex items-center gap-gutter-md"
          >
            <img
              src={checkInPersona.avatar}
              alt={checkInPersona.name}
              className="w-14 h-14 rounded-full object-cover shrink-0 shadow-sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <h2 className="font-body text-title-md text-light-on-surface">
                  {checkInPersona.name}
                </h2>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                  {archetypeLabelOf(checkInPersona)}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                Checking in today from {checkInPersona.originCity} · staying{' '}
                {checkInPersona.stayNights} night{checkInPersona.stayNights === 1 ? '' : 's'}
                {checkIn.fits ? '' : ` · ${checkIn.blockers[0] ?? 'still deciding'}`}
              </p>
            </div>
          </section>
        )}

        <section aria-label="Your first three steps" className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Your first three steps
          </h2>

          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-primary/30 flex flex-col gap-gutter-sm">
            <div className="flex items-baseline justify-between">
              <h3 className="font-body text-title-md text-light-on-surface">
                1. Set your first price
              </h3>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                ${rate} / night
              </span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              New homes get more guests at friendly prices. Guests today expect about{' '}
              ${preview.priceHint.max}.
            </p>
            <input
              type="range"
              min={10}
              max={Math.max(120, preview.priceHint.max + 20)}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-light-primary"
              aria-label="Nightly price"
            />
          </article>

          <article className="rounded-xl bg-light-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-body text-title-md text-light-on-surface">
                2. Welcome your first guest
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Their review becomes your first stars.
              </p>
            </div>
            <Icon name="schedule" className="text-light-on-surface-variant" />
          </article>

          <article className="rounded-xl bg-light-surface-container-low p-gutter-md flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-body text-title-md text-light-on-surface">
                3. Send a postcard
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Say hello to Maya and Mateo.
              </p>
            </div>
            <Icon name="mail" className="text-light-on-surface-variant" />
          </article>
        </section>

        <Button variant="primary" size="lg" className="w-full" onClick={() => onDone(rate)}>
          <span className="font-body text-label-lg">Set price and continue</span>
        </Button>
        <p className="font-body text-body-sm text-light-on-surface-variant text-center">
          Sweet spot today is around ${sweet}.
        </p>
        </div>
      </main>
    </Page>
  );
}
