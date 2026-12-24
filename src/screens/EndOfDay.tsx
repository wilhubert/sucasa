// End of day (design: end_of_day_mobile + end_of_day_desktop). Recap,
// optional postcard, tomorrow teaser. Single column on mobile; on desktop
// the recap and postcard sit left, the teaser and CTA right.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayLog, DayPreview, GameState, StayResult } from '../../engine/types';
import { guestById } from '../data/guests';
import { Button, Icon, Page } from '../ui/bits';

/** Turns an engine blocker string into a human explanation. */
function explainBlocker(blocker: string): string {
  let m = blocker.match(/^rating below ([\d.]+)$/);
  if (m) return `they only book homes rated ${m[1]} or higher`;
  m = blocker.match(/^picky off-type guest: rating below ([\d.]+)$/);
  if (m) return `this stay was off their beaten path, and such guests need a ${m[1]}+ rating first`;
  m = blocker.match(/^cleanliness below (\d+)$/);
  if (m) return `your cleanliness was under their ${m[1]} threshold`;
  m = blocker.match(/^comfort below (\d+)$/);
  if (m) return `your comfort was under their ${m[1]} threshold`;
  switch (blocker) {
    case 'wants a proven home':
      return 'your home is still unrated, and they only book proven places';
    case 'wants a proven home before booking off the beaten path':
      return 'your home is still unrated, and this stay was off their beaten path';
    case 'price looks too good to be true':
      return 'your rate looked suspiciously cheap to this seasoned guest';
    default:
      return blocker;
  }
}

function explainNoStay(result: StayResult, rate: number): string {
  if (result.status === 'skipped') {
    // Soft on purpose: the player's own rate is the lever, the guest's exact
    // budget stays hidden (you set the price, guests respond).
    return `No booking: your $${rate} rate was more than they wanted to spend.`;
  }
  if (!result.reason) return 'They moved on without saying why.';
  const explained = result.reason.split('; ').map(explainBlocker).join(' and ');
  return `No booking: ${explained}.`;
}

/**
 * The day's pricing signal, in real-host terms: what your rate did to demand.
 * Walk-aways split into price walks (skipped or "too cheap to be true") and
 * quality walks (blockers the player can fix); the signal names the lever
 * without ever revealing a guest's budget.
 */
function pricingSignal(
  rate: number,
  guests: number,
  priceWalks: number,
  qualityWalks: number,
  slotsOpen: number
): string {
  const guestWord = guests === 1 ? 'guest' : 'guests';
  if (priceWalks === 0 && qualityWalks === 0) {
    return guests > 0
      ? `Your $${rate} rate did the talking — everyone who knocked booked.`
      : '';
  }
  if (priceWalks === 0) {
    return guests > 0
      ? `${guests} ${guestWord} booked at $${rate} — the ones who walked went over your home's condition, not the price.`
      : `No bookings today, and the price wasn't the problem — guests walked over your home's condition. Cleaning or comforts might win them over.`;
  }
  if (guests > 0) {
    const openHint = slotsOpen > 0 ? ` A softer rate might have filled the ${slotsOpen === 1 ? 'empty slot' : `${slotsOpen} empty slots`}.` : '';
    return `${guests} ${guestWord} booked at $${rate}, but ${priceWalks} walked away over the price.${openHint}`;
  }
  return qualityWalks > 0
    ? `No bookings at $${rate} — some guests walked over the price, others over your home's condition.`
    : `Nobody bit at $${rate} today — every walk-away was about the price. A softer rate might fill the slot tomorrow.`;
}

export function EndOfDay({
  state,
  log,
  preview,
  playerName,
  locationLabel,
  houseTitle: starterTitle,
  onSendPostcard,
  onClose,
}: {
  state: GameState;
  log: DayLog;
  preview: DayPreview;
  playerName: string;
  locationLabel: string;
  /** Chosen starter property's display name (falls back to the engine label). */
  houseTitle?: string;
  onSendPostcard: (text: string) => void;
  onClose: () => void;
}) {
  const home = state.homes[0];
  const homeLog = log.homes.find((h) => h.homeId === home.id);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const guests = homeLog?.results.filter((r) => r.status === 'success').length ?? 0;
  const noStays = homeLog?.results.filter((r) => r.status !== 'success') ?? [];
  // Demand split for the pricing signal: price walks vs fixable-quality walks.
  const priceWalks = noStays.filter(
    (r) => r.status === 'skipped' || (r.reason ?? '').includes('price looks too good to be true')
  ).length;
  const qualityWalks = noStays.length - priceWalks;
  const slots = home.rooms + 1;
  const signal = pricingSignal(home.rate, guests, priceWalks, qualityWalks, slots - guests);
  const tomorrowEvent = CONFIG.events[preview.eventId];
  const houseTitle =
    starterTitle ??
    CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label ??
    home.accommodation;
  // "New → 4.0": the home's first-ever rating, earned with today's reviews.
  const ratingLabel =
    preview.rating === null
      ? 'New'
      : home.reviews.every((r) => r.day >= log.day)
        ? `New → ${preview.rating.toFixed(1)}`
        : preview.rating.toFixed(1);

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between">
        <div>
          <span className="font-body text-label-sm text-light-primary">
            <span className="md:hidden">{houseTitle} · SuCasa</span>
            <span className="hidden md:inline">
              {houseTitle} · {locationLabel} · SuCasa
            </span>
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Good night, {playerName}
          </h1>
        </div>
        <span className="px-gutter-md md:px-gutter-lg py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm md:text-label-lg">
          Day wrapped
        </span>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.15fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Left: recap & postcard */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">Today's recap</h2>
            <div className="grid grid-cols-3 gap-gutter-sm md:gap-gutter-md">
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="flex items-center justify-center gap-1 font-mono text-mono-md text-light-on-surface tabular-nums">
                  {guests}
                  <span aria-hidden="true">👫</span>
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  <span className="md:hidden">Guests</span>
                  <span className="hidden md:inline">Guests hosted</span>
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="flex items-center justify-center gap-1 font-mono text-mono-md text-success tabular-nums">
                  +{homeLog?.income ?? 0}
                  <span aria-hidden="true">🪙</span>
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  <span className="md:hidden">Coins</span>
                  <span className="hidden md:inline">Coins earned</span>
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-sm md:p-gutter-md text-center">
                <div className="flex items-center justify-center gap-1 font-mono text-mono-md text-light-primary tabular-nums">
                  {ratingLabel}
                  <span aria-hidden="true">⭐</span>
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Rating
                </div>
              </div>
            </div>
            {/* The day's pricing signal: what your rate did to demand. */}
            {signal && (
              <div className="flex items-start gap-gutter-sm rounded-lg bg-light-secondary-container/45 p-gutter-md border border-light-primary/20">
                <Icon name="insights" className="text-light-primary mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="font-body text-label-sm text-light-on-surface">
                    Pricing signal
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    {signal}
                  </p>
                </div>
              </div>
            )}
            {/* Log-driven day flags (not in the design export; engine wiring). */}
            {((homeLog?.coHostAssistsGained ?? 0) > 0 ||
              (homeLog?.noiseStrikes ?? 0) > 0 ||
              homeLog?.turnoverCrunch ||
              (homeLog?.breakfastServed ?? 0) > 0 ||
              state.coHostAssists > 0) && (
              <div className="flex flex-wrap gap-gutter-xs">
                {(homeLog?.breakfastServed ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                    <Icon name="bakery_dining" className="text-sm" />
                    Breakfast served to {homeLog!.breakfastServed}{' '}
                    {homeLog!.breakfastServed === 1 ? 'guest' : 'guests'} — happier reviews
                  </span>
                )}
                {(homeLog?.coHostAssistsGained ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                    <Icon name="volunteer_activism" className="text-sm" />
                    +{homeLog!.coHostAssistsGained} co-host assist
                    {homeLog!.coHostAssistsGained === 1 ? '' : 's'} (total {state.coHostAssists})
                  </span>
                )}
                {(homeLog?.noiseStrikes ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-warning/50 text-light-primary font-body text-label-sm">
                    <Icon name="volume_up" className="text-sm" />
                    {homeLog!.noiseStrikes} neighbour noise{' '}
                    {homeLog!.noiseStrikes === 1 ? 'strike' : 'strikes'} from red-flag guests
                  </span>
                )}
                {homeLog?.turnoverCrunch && (
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-warning/40 text-light-primary font-body text-label-sm">
                    <Icon name="schedule" className="text-sm" />
                    turnover crunch — overlapping times cost extra cleanliness
                  </span>
                )}
              </div>
            )}
            {/* Guests who left without booking, and why (engine wiring). */}
            {noStays.length > 0 && (
              <div className="flex flex-col gap-gutter-sm border-t border-light-outline-variant/40 pt-gutter-md">
                <h3 className="font-body text-label-lg text-light-on-surface-variant">
                  Guests who didn't stay, and why
                </h3>
                {noStays.map((r, i) => {
                  const persona = guestById(r.personaId);
                  return (
                    <div
                      key={i}
                      className="flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low p-gutter-md"
                    >
                      <Icon
                        name="door_front"
                        className="text-body-md text-light-on-surface-variant mt-gutter-xs"
                      />
                      <div className="min-w-0">
                        <span className="font-body text-label-sm text-light-on-surface">
                          {persona ? persona.name : CONFIG.segments[r.guestSegment].label}
                        </span>
                        <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                          {explainNoStay(r, home.rate)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Optional postcard */}
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl border border-light-outline-variant/40 flex flex-col gap-gutter-sm md:gap-gutter-md md:shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-body text-title-md md:font-headline md:text-headline-md text-light-on-surface">
                Send a postcard to your co-hosts?
              </h2>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Optional
              </span>
            </div>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Hope the Lisbon pipe holds steady tonight!"
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-sm md:text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-light-primary"
            />
            <div className="flex items-center justify-between gap-gutter-sm">
              {sent && (
                <span className="font-body text-body-sm text-success">
                  Postcard tucked in your co-hosts' mailbox.
                </span>
              )}
              <button
                type="button"
                disabled={note.trim().length === 0 || sent}
                className="ml-auto px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-lg"
                onClick={() => {
                  onSendPostcard(note.trim());
                  setSent(true);
                  setNote('');
                }}
              >
                {sent ? 'Sent' : 'Send postcard'}
              </button>
            </div>
          </section>
        </div>

        {/* Right: tomorrow teaser & CTA */}
        <aside className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-surface-container-low p-gutter-lg md:p-gutter-xl border border-light-outline-variant/40 flex flex-col gap-gutter-sm md:gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Tomorrow in {locationLabel}
            </h2>
            <div className="flex items-center gap-gutter-sm md:gap-gutter-md text-light-on-surface-variant">
              <Icon name="wb_sunny" className="text-light-primary text-lg md:text-xl" />
              <span className="font-body text-body-sm md:text-body-md">
                {preview.arrivals.length > 0
                  ? `Arriving: ${preview.arrivals
                      .map((a) => CONFIG.segments[a.segment].label.toLowerCase())
                      .join(', ')}`
                  : 'A quiet day—nobody arriving yet.'}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm md:gap-gutter-md text-light-on-surface-variant">
              <Icon name="auto_awesome" className="text-light-tertiary text-lg md:text-xl" />
              <span className="font-body text-body-sm md:text-body-md">
                {tomorrowEvent.label} tomorrow
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm md:gap-gutter-md text-light-on-surface-variant">
              <Icon
                name="notifications_active"
                className="text-light-on-surface-variant text-lg md:text-xl"
              />
              <span className="font-body text-body-sm md:text-body-md">
                Daily reminder at 19:00
              </span>
            </div>
          </section>

          <Button variant="primary" size="lg" className="w-full" onClick={onClose}>
            <span className="font-body text-label-lg">Back to overview</span>
          </Button>
        </aside>
      </main>
    </Page>
  );
}
