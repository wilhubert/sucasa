// Welcome back (design: welcome_back_mobile + welcome_back_desktop — the two
// exports are identical). Returning-player screen: house-sitter recap with
// away-stats, welcome-back gift, postcard inbox (with modal), and the continue
// CTA. Two-column layout: hero left, gift/inbox/CTA right.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import { ratingOf } from '../../engine/reviews';
import type { GameState, Review } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import type { ReactNode } from 'react';
import { recentGuests } from '../data/guests';

// Co-host postcards waiting for the player (static demo content per design).
const WAITING_POSTCARDS = [
  {
    icon: 'directions_boat',
    tone: 'bg-light-tertiary text-light-on-tertiary',
    name: 'Maya',
    city: 'Utrecht',
    when: 'Yesterday',
    text: '“Canal mist rolled right up to the porthole this morning. Saved you a cinnamon bun.”',
  },
  {
    icon: 'apartment',
    tone: 'bg-light-primary text-light-on-primary',
    name: 'Mateo',
    city: 'Lisbon',
    when: '2 days ago',
    text: '“Your birdfeeder note got my guests talking about Oakridge all dinner.”',
  },
];

export function WelcomeBack({
  state,
  playerName,
  houseTitle,
  houseImage,
  nav,
  onCollect,
  onContinue,
}: {
  state: GameState;
  playerName: string;
  houseTitle: string;
  houseImage: string;
  /** Core loop nav pill (desktop header; mobile uses the App bottom bar). */
  nav?: ReactNode;
  onCollect: () => void;
  onContinue: () => void;
}) {
  const home = state.homes[0];
  const [collected, setCollected] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxRead, setInboxRead] = useState(false);
  const totalStays = state.homes.reduce((sum, h) => sum + h.totalStays, 0);
  const lastIncome = state.log
    .slice(-3)
    .reduce((sum, l) => sum + (l.homes.find((h) => h.homeId === home.id)?.income ?? 0), 0);
  const location = CONFIG.locations[home.location];
  // The named guests who actually stayed while the player was away.
  const recent = recentGuests(state, home.id, 3);

  // Rating moved while the player was away: "before → now" over the recap window.
  const awayLog = state.log.slice(-3);
  const firstAwayDay = awayLog.length > 0 ? awayLog[0].day : state.day;
  const ratingFrom = (reviews: Review[]) => {
    if (reviews.length === 0) return null;
    const window = reviews.slice(-CONFIG.review.ratingWindow);
    const mean = window.reduce((s, r) => s + r.score, 0) / window.length;
    const adjustment = home.ratingAdjustments.reduce((s, a) => s + a.value, 0);
    return Math.max(CONFIG.review.clamp.min, Math.min(CONFIG.review.clamp.max, mean + adjustment));
  };
  const ratingNow = ratingOf(CONFIG, home);
  const ratingBefore = ratingFrom(home.reviews.filter((r) => r.day < firstAwayDay));
  const ratingLabel =
    ratingNow == null
      ? '—'
      : ratingBefore != null && ratingBefore !== ratingNow
        ? `${ratingBefore.toFixed(1)} → ${ratingNow.toFixed(1)}`
        : ratingNow.toFixed(1);

  const waitingCount = WAITING_POSTCARDS.length;
  const inboxTitle = inboxRead
    ? 'All caught up'
    : `${waitingCount} postcard${waitingCount === 1 ? '' : 's'} waiting`;

  return (
    <Page maxW="md:max-w-5xl" className="pb-24 md:pb-gutter-xl">
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md min-w-0">
          <img
            src="/images/sucasa-logo.jpg"
            alt="SuCasa"
            className="w-14 h-14 rounded-full object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              <span className="text-light-secondary">{state.groupName}</span> · Co-host group
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Welcome back, {playerName}
            </h1>
          </div>
        </div>
        {nav && <div className="hidden md:block shrink-0">{nav}</div>}

        <div className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="savings" className="text-lg" />
          <span className="font-body text-label-lg">Shared pot:</span>
          <span className="font-mono text-mono-md tabular-nums">${state.pot}</span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.15fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Left: house-sitter recap */}
        <section className="rounded-xl bg-light-surface-container-lowest overflow-hidden shadow-sm border border-light-outline-variant/40">
          <div className="relative w-full aspect-[16/10]">
            <img
              src={houseImage}
              alt={`${houseTitle} kept cozy while you were away`}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-gutter-md left-gutter-md px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface">
              <span className="font-body text-label-sm">
                {houseTitle} · {location.label}
              </span>
            </div>
          </div>
          <div className="p-gutter-xl flex flex-col gap-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Your house-sitter kept things warm
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty mt-gutter-xs">
                Nothing wilted and no guests were turned away while you took a breather.
                Everything carried right on at your pace.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-gutter-md">
              <div className="rounded-lg bg-light-surface-container-low p-gutter-md text-center">
                <div className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {totalStays}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Guests hosted
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-md text-center">
                <div className="font-mono text-mono-md text-success tabular-nums">
                  +${lastIncome}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Added to pot
                </div>
              </div>
              <div className="rounded-lg bg-light-surface-container-low p-gutter-md text-center">
                <div className="font-mono text-mono-md text-light-primary tabular-nums">
                  {ratingLabel}
                </div>
                <div className="font-body text-label-sm text-light-on-surface-variant">
                  Rating
                </div>
              </div>
            </div>

            {recent.length > 0 && (
              <div className="pt-gutter-sm border-t border-light-outline-variant/40 flex items-center justify-between gap-gutter-md">
                <div className="flex items-center -space-x-2">
                  {recent.map((g) => (
                    <img
                      key={g.id}
                      src={g.avatar}
                      alt={g.name}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-light-surface-container-lowest"
                    />
                  ))}
                </div>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {recent.map((g) => g.name).join(', ')}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: gift, postcard inbox, and continue */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-secondary-container/40 border border-light-primary/25 p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Icon name="redeem" />
              </div>
              <div>
                <h2 className="font-body text-title-lg text-light-on-surface">
                  Welcome-back gift
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  $50 for your shared pot
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={collected}
              onClick={() => {
                onCollect();
                setCollected(true);
              }}
              className={`px-gutter-lg py-gutter-sm rounded-full font-body transition-colors duration-state-change shrink-0 ${
                collected
                  ? 'bg-light-surface-container-high text-success'
                  : 'bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container'
              }`}
            >
              <span className="font-body text-label-lg">{collected ? 'Collected' : 'Collect'}</span>
            </button>
          </section>

          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-light-outline-variant/40 flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md min-w-0">
              <div className="flex items-center -space-x-2 shrink-0">
                {WAITING_POSTCARDS.map((p) => (
                  <div
                    key={p.name}
                    className={`w-10 h-10 rounded-full ring-2 ring-light-surface-container-lowest flex items-center justify-center ${p.tone}`}
                  >
                    <Icon name={p.icon} className="text-lg" />
                  </div>
                ))}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-gutter-xs">
                  <h2 className="font-body text-title-md text-light-on-surface">{inboxTitle}</h2>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                  {`Notes from ${WAITING_POSTCARDS.map((p) => `${p.name} (${p.city})`).join(' & ')}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm hover:bg-light-primary/15 transition-colors shrink-0"
            >
              <Icon name="mail" className="text-base" />
              <span>Open inbox</span>
            </button>
          </section>

          <Button variant="primary" size="lg" className="w-full" onClick={onContinue}>
            <span className="font-body text-label-lg">Open today's guesthouse</span>
            <Icon name="arrow_forward" className="text-lg" />
          </Button>
        </div>
      </main>

      {/* Postcard Inbox Modal */}
      {inboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Postcard Inbox"
          className="fixed inset-0 z-50 bg-light-on-surface/40 flex items-center justify-center p-gutter-lg"
          onClick={() => setInboxOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-light-surface-container-lowest p-gutter-xl shadow-xl border border-light-outline-variant/60 flex flex-col gap-gutter-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  <span className="text-light-secondary">{state.groupName}</span> · Co-host group
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Postcard Inbox
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close inbox"
                onClick={() => setInboxOpen(false)}
                className="w-9 h-9 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-highest transition-colors"
              >
                <Icon name="close" className="text-lg" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {WAITING_POSTCARDS.map((p) => (
                <article
                  key={p.name}
                  className="rounded-xl bg-light-surface-container-low p-gutter-lg border border-light-outline-variant/40 flex items-start gap-gutter-md"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${p.tone}`}
                  >
                    <Icon name={p.icon} className="text-lg" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-baseline justify-between gap-gutter-sm">
                      <h3 className="font-body text-title-md text-light-on-surface">
                        {p.name} · {p.city}
                      </h3>
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        {p.when}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                      {p.text}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setInboxRead(true);
                setInboxOpen(false);
              }}
              className="w-full py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-body text-label-lg hover:bg-light-primary-container transition-colors"
            >
              Send a wave back &amp; mark read
            </button>
          </div>
        </div>
      )}
    </Page>
  );
}
