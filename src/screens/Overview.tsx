// Overview (design: overview_mobile + overview_desktop). Home screen with the
// collective's story + shared resort pot, a collapsible postcard inbox,
// compact progress, the collective's guesthouses, and invites. Single column
// on phones (with a fixed bottom nav), grids + header nav pill from md up.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState } from '../../engine/types';
import { hospitalityInfo } from '../../engine/hospitality';
import { Button, Icon, Page } from '../ui/bits';
import { CoreBottomNav, CoreNavPills } from './CoreNav';
import { CO_HOSTS, IMAGES } from '../cohosts';

const ACCOMMODATION_IMAGE: Record<string, string> = {
  houseboat: IMAGES.houseboat,
  treehouse: IMAGES.treehut,
  windmill: IMAGES.treehut,
  lighthouse: IMAGES.treehut,
  apartment: IMAGES.loft,
  cityHouse: IMAGES.loft,
  loft: IMAGES.loft,
  cottage: IMAGES.cottage,
  cabin: IMAGES.cottage,
  farmhouse: IMAGES.cottage,
  chalet: IMAGES.cottage,
  manorWing: IMAGES.manor,
  castle: IMAGES.manor,
  riad: IMAGES.manor,
};

// Co-host review scores shown on the friend house cards (design example
// data; live co-host ratings aren't modelled in the engine yet).
const FRIEND_RATINGS: Record<string, number> = {
  maya: 4.6,
  mateo: 4.3,
};

const DEMO_POSTCARDS = [
  {
    from: 'Maya · Utrecht',
    when: '2h ago',
    text: 'Rainy morning on the canal—sent a cyclist couple your way!',
  },
  {
    from: 'Mateo · Lisbon',
    when: '1d ago',
    text: 'Pastéis are warm! Left a 5-star review at your treehut.',
  },
  {
    from: 'Leo the Botanist',
    when: '2/3 stamps',
    text: 'Traveller passport: heading to Oakridge next for the spring bloom.',
  },
];

export function Overview({
  state,
  preview,
  houseTitle,
  houseImage,
  onOpenHouse,
  onManage,
  onReviews,
  onCoHostMap,
}: {
  state: GameState;
  preview: DayPreview;
  /** Display name of the chosen starter property, e.g. "Passenger Bus". */
  houseTitle?: string;
  /** Card image of the chosen starter property. */
  houseImage?: string;
  onOpenHouse: () => void;
  onManage: () => void;
  onReviews: () => void;
  onCoHostMap: () => void;
}) {
  const home = state.homes[0];
  const hospitality = hospitalityInfo(CONFIG, state.hospitalityXp);
  const totalStays = state.homes.reduce((sum, h) => sum + h.totalStays, 0);
  const collectiveLevel = 1 + Math.floor(totalStays / 5);
  const collectiveFraction = (totalStays % 5) / 5;
  const [inviteCopied, setInviteCopied] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  // New props carry the chosen starter property; fall back to the internal
  // accommodation lookup when they aren't supplied.
  const resolvedHouseTitle =
    houseTitle ??
    CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label ??
    'Guesthouse';
  const resolvedHouseImage = houseImage ?? ACCOMMODATION_IMAGE[home.accommodation] ?? IMAGES.treehut;

  const locationLabel = CONFIG.locations[home.location].label;
  const guestCount = preview.arrivals.length;
  const friendHouses = CO_HOSTS.slice(0, 2);
  const activeHouses = 1 + friendHouses.length;

  const postcards = [
    ...state.postcards.slice(-3).reverse().map((p) => ({
      from: `You · Day ${p.day}`,
      when: 'sent',
      text: p.text,
    })),
    ...DEMO_POSTCARDS,
  ];

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard unavailable (insecure context); the flip still gives feedback.
    }
    setInviteCopied(true);
  };

  return (
    <Page className="pb-24 md:pb-gutter-xl">
      {/* Header: compact on mobile, full row with nav pill on desktop */}
      <header className="flex items-center justify-between gap-gutter-sm md:gap-gutter-md md:pb-gutter-md md:border-b md:border-light-outline-variant/50">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <img
            src="/images/sucasa-logo.jpg"
            alt="SuCasa"
            className="w-11 h-11 md:w-14 md:h-14 rounded-full object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <span className="font-body text-label-sm text-light-primary">SuCasa</span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-secondary text-balance md:truncate">
              {state.groupName}
            </h1>
            <p className="font-body text-label-sm md:text-body-sm text-light-on-surface-variant">
              Co-host group · Season {state.season.index}
              <span className="hidden md:inline"> · {activeHouses} active guesthouses</span>
            </p>
          </div>
        </div>

        {/* Desktop nav pill (mobile uses the bottom nav + icon buttons) */}
        <CoreNavPills
          current="home"
          actions={{
            onHome: () => {},
            onManage,
            onCoHosts: onCoHostMap,
            onReviews,
          }}
          className="hidden md:inline-flex shrink-0"
        />

        <div className="flex items-center gap-gutter-xs shrink-0">
          {/* Shared pot */}
          <div className="inline-flex items-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant/50 shadow-sm">
            <Icon name="payments" fill className="text-title-md text-light-primary" />
            <span className="font-mono text-mono-sm md:text-mono-md text-light-on-surface tabular-nums">
              ${state.pot}
            </span>
          </div>

          {/* Inbox toggle */}
          <button
            type="button"
            aria-label="Open postcard inbox"
            aria-expanded={inboxOpen}
            aria-controls="postcard-inbox"
            onClick={() => setInboxOpen(!inboxOpen)}
            className="relative inline-flex items-center justify-center md:gap-gutter-xs w-10 h-10 md:w-auto md:px-gutter-md md:py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-primary md:text-light-on-surface border border-light-outline-variant/60 shadow-sm hover:bg-light-surface-container transition-colors duration-state-change"
          >
            <Icon name="mail" className="md:text-title-md" />
            <span className="hidden md:inline font-body text-label-lg">Inbox</span>
            <span className="absolute md:static -top-1 -right-1 w-4 h-4 md:w-auto md:h-auto rounded-full bg-light-secondary md:bg-light-secondary-container md:px-1.5 md:py-0.5 text-light-on-secondary md:text-light-on-secondary-container font-mono text-[10px] md:text-mono-sm leading-none md:leading-normal flex items-center justify-center tabular-nums">
              {postcards.length}
            </span>
          </button>

          {/* World map (mobile icon button; desktop lives in the nav pill) */}
          <button
            type="button"
            aria-label="Open world map"
            onClick={onCoHostMap}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-tertiary shadow-sm border border-light-outline-variant/60 hover:bg-light-surface-container transition-colors duration-state-change"
          >
            <Icon name="public" />
          </button>

          <Button variant="tertiary" onClick={copyInvite} className="hidden md:inline-flex">
            <Icon name="person_add" className="text-title-md" />
            <span className="font-body text-label-lg">
              {inviteCopied ? 'Invite link copied!' : 'Invite'}
            </span>
          </Button>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-md md:gap-gutter-xl">
        {/* Group story & shared resort pot */}
        <section
          aria-label="Shared resort goal"
          className="rounded-2xl bg-light-secondary-container/55 md:bg-gradient-to-r md:from-light-secondary-container/75 md:via-light-surface-container-lowest md:to-light-surface-container-low p-gutter-md md:p-gutter-lg shadow-md border-2 border-light-primary/25 flex flex-col gap-gutter-sm md:gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-xs md:gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs md:gap-gutter-sm min-w-0">
              <Icon name="auto_stories" className="md:hidden text-light-secondary" />
              <span className="hidden md:flex w-8 h-8 rounded-full bg-light-secondary text-light-on-secondary items-center justify-center shrink-0">
                <Icon name="auto_stories" className="text-lg" />
              </span>
              <div className="flex flex-wrap items-baseline gap-x-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  The {state.groupName} story
                </h2>
                <span className="hidden md:inline font-body text-body-sm text-light-on-secondary-container font-bold">
                  Three friends pooled their savings to launch BnBs and retire together
                </span>
              </div>
            </div>
            <span className="px-gutter-sm md:px-gutter-md py-0.5 md:py-1 rounded-full bg-light-secondary text-light-on-secondary font-body text-label-sm font-bold shrink-0">
              <span className="md:hidden">The pact</span>
              <span className="hidden md:inline">Chapter 1 · The pact</span>
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs md:grid md:grid-cols-[1.45fr_1fr] md:gap-gutter-lg md:items-stretch">
            <div className="flex flex-col gap-gutter-xs md:justify-center">
              <div className="md:flex md:items-start md:gap-gutter-xs bg-light-surface-container-lowest rounded-xl px-gutter-sm md:px-gutter-md py-gutter-xs border border-light-outline-variant/40 shadow-sm">
                <span className="hidden md:flex w-6 h-6 rounded-full bg-light-secondary text-light-on-secondary items-center justify-center font-body text-label-sm font-bold shrink-0 mt-0.5">
                  My
                </span>
                <p className="font-body text-body-sm text-light-on-surface text-pretty">
                  <strong className="text-light-secondary">Maya:</strong>{' '}
                  <span className="md:hidden">
                    “We split the pot to launch our BnBs—every $ earned goes right back in.”
                  </span>
                  <span className="hidden md:inline">
                    “We split the pot to launch our BnBs—now every $ earned goes right back in.”
                  </span>
                </p>
              </div>
              <div className="md:flex md:items-start md:gap-gutter-xs bg-light-surface-container-lowest rounded-xl px-gutter-sm md:px-gutter-md py-gutter-xs border border-light-outline-variant/40 shadow-sm">
                <span className="hidden md:flex w-6 h-6 rounded-full bg-light-tertiary text-light-on-tertiary items-center justify-center font-body text-label-sm font-bold shrink-0 mt-0.5">
                  Mt
                </span>
                <p className="font-body text-body-sm text-light-on-surface text-pretty">
                  <strong className="text-light-tertiary">Mateo:</strong>{' '}
                  <span className="md:hidden">
                    “Make enough together and we retire on our own private resort!”
                  </span>
                  <span className="hidden md:inline">
                    “Keep those beds full, Sam! Private resort retirement is waiting.”
                  </span>
                </p>
              </div>
            </div>

            {/* Private resort pot (design example figures; no engine source yet) */}
            <div className="rounded-xl bg-light-surface-container-lowest px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm border border-light-secondary/35 shadow-sm flex flex-col gap-1 md:gap-1.5 md:justify-center">
              <div className="flex items-center justify-between gap-gutter-xs md:gap-gutter-sm">
                <span className="inline-flex items-center gap-1 font-body text-label-sm text-light-on-surface font-bold">
                  <Icon name="beach_access" className="text-base text-light-secondary" />
                  Private resort pot
                </span>
                <span className="font-mono text-mono-sm md:text-mono-md text-light-secondary font-bold tabular-nums">
                  $1,240 / $5,000
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-light-surface-container-highest overflow-hidden">
                <div className="h-full w-1/4 rounded-full bg-light-secondary" />
              </div>
              <span className="hidden md:block font-body text-label-sm text-light-on-surface-variant">
                Goal: Build &amp; retire on our own island resort
              </span>
            </div>
          </div>
        </section>

        {/* Collapsible postcard inbox: all postcards live behind the toggle */}
        {inboxOpen && (
          <section
            id="postcard-inbox"
            aria-label="Postcard inbox"
            className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-md border border-light-outline-variant/60 flex flex-col gap-gutter-sm md:gap-gutter-md"
          >
            <div className="flex items-center justify-between md:gap-gutter-md">
              <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
                <Icon
                  name="mark_email_unread"
                  className="text-title-md md:text-title-lg text-light-primary"
                />
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Postcard inbox
                </h2>
                <span className="hidden md:inline font-body text-label-sm text-light-tertiary">
                  {postcards.length} unread
                </span>
              </div>
              <button
                type="button"
                aria-label="Close inbox"
                onClick={() => setInboxOpen(false)}
                className="inline-flex items-center justify-center md:gap-1 w-7 h-7 md:w-auto md:px-gutter-md md:py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm hover:bg-light-surface-container transition-colors shrink-0"
              >
                <span className="hidden md:inline">Close</span>
                <Icon name="close" className="text-base" />
              </button>
            </div>

            <div className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter-md items-stretch">
              {postcards.map((p, i) => {
                const fromGuest = p.from.startsWith('Leo');
                return (
                  <article
                    key={i}
                    className={`rounded-lg md:rounded-xl p-gutter-sm md:p-gutter-md border border-light-outline-variant/40 flex flex-col gap-1 md:gap-gutter-xs md:justify-between ${
                      fromGuest ? 'bg-light-secondary-container/40' : 'bg-light-surface-container-low'
                    }`}
                  >
                    <header className="flex items-center justify-between gap-gutter-xs md:gap-gutter-sm">
                      <span
                        className={`font-body text-title-md ${
                          fromGuest ? 'text-light-tertiary' : 'text-light-on-surface'
                        }`}
                      >
                        {p.from}
                      </span>
                      <span
                        className={`font-mono text-mono-sm tabular-nums ${
                          fromGuest ? 'text-light-tertiary' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {p.when}
                      </span>
                    </header>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      {p.text}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Compact progress strip */}
        <section
          aria-label="Hospitality and collective progress"
          className="rounded-xl bg-light-surface-container-low px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md border border-light-outline-variant/40 grid grid-cols-2 gap-gutter-md md:gap-gutter-xl items-center"
        >
          <div className="flex flex-col gap-1 min-w-0 md:flex-row md:items-center md:gap-gutter-md">
            <div className="flex items-baseline justify-between gap-1 md:hidden">
              <span className="font-body text-label-sm text-light-on-surface-variant truncate">
                Hospitality
              </span>
              <span className="font-mono text-mono-sm text-light-primary tabular-nums shrink-0">
                Lv. {hospitality.level}
              </span>
            </div>
            <span className="hidden md:inline font-mono text-mono-sm text-light-primary bg-light-surface-container-lowest px-gutter-sm py-1 rounded-full border border-light-outline-variant/40 shrink-0 tabular-nums">
              Hospitality Lv. {hospitality.level}
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="w-full h-1.5 md:h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-primary"
                  style={{
                    width: `${
                      hospitality.xpToNext
                        ? (hospitality.xpIntoLevel / (hospitality.xpIntoLevel + hospitality.xpToNext)) * 100
                        : 100
                    }%`,
                  }}
                />
              </div>
              <span className="font-body text-label-sm text-light-on-surface-variant truncate">
                <span className="md:hidden">Next: Fairy Lights</span>
                <span className="hidden md:inline">Next unlock: Hanging Fairy Lights</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1 min-w-0 md:flex-row md:items-center md:gap-gutter-md">
            <div className="flex items-baseline justify-between gap-1 md:hidden">
              <span className="font-body text-label-sm text-light-on-surface-variant truncate">
                Collective
              </span>
              <span className="font-mono text-mono-sm text-light-tertiary tabular-nums shrink-0">
                Lv. {collectiveLevel}
              </span>
            </div>
            <span className="hidden md:inline font-mono text-mono-sm text-light-tertiary bg-light-surface-container-lowest px-gutter-sm py-1 rounded-full border border-light-outline-variant/40 shrink-0 tabular-nums">
              Collective Lv. {collectiveLevel}
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-1">
              <div className="w-full h-1.5 md:h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
                <div
                  className="h-full rounded-full bg-light-tertiary"
                  style={{ width: `${collectiveFraction * 100}%` }}
                />
              </div>
              <span className="font-body text-label-sm text-light-on-surface-variant truncate">
                {totalStays} guests hosted
              </span>
            </div>
          </div>
        </section>

        {/* Guesthouses: stacked cards on mobile, grid on desktop */}
        <section aria-label="Collective guesthouses" className="flex flex-col gap-gutter-sm md:gap-gutter-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              <span className="md:hidden">Guesthouses</span>
              <span className="hidden md:inline">Collective guesthouses</span>
            </h2>
            <span className="md:hidden font-body text-label-sm text-light-on-surface-variant">
              {activeHouses} active
            </span>
          </div>

          <div className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter-lg items-stretch">
            {/* Your guesthouse */}
            <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-md border border-light-primary/30 flex flex-col gap-gutter-md md:justify-between">
              <div className="flex items-center gap-gutter-md md:flex-col">
                <img
                  src={resolvedHouseImage}
                  alt={`${resolvedHouseTitle} in ${locationLabel}`}
                  className="w-24 h-20 md:w-full md:h-44 object-cover rounded-lg shrink-0"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                      Your house
                    </span>
                    {preview.rating !== null ? (
                      <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-primary tabular-nums">
                        <Icon name="star" fill className="text-body-sm" />
                        {preview.rating.toFixed(1)}
                      </span>
                    ) : (
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        New
                      </span>
                    )}
                  </div>
                  <h3 className="font-body text-title-lg text-light-on-surface">
                    {resolvedHouseTitle}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {locationLabel} ·{' '}
                    {guestCount === 0
                      ? 'No guests'
                      : `${guestCount} ${guestCount === 1 ? 'guest' : 'guests'}`}
                    <span className="hidden md:inline">{guestCount === 0 ? '' : ' arriving'}</span>
                  </p>
                </div>
              </div>
              <footer className="grid grid-cols-[1.5fr_1fr] md:grid-cols-[1.4fr_1fr] gap-gutter-sm">
                <Button variant="primary" onClick={onOpenHouse}>
                  <Icon name="cottage" className="text-title-md" />
                  <span className="font-body text-label-lg">Open your guesthouse</span>
                </Button>
                <Button variant="secondary" onClick={onManage}>
                  <span className="font-body text-label-lg">Manage</span>
                </Button>
              </footer>
            </article>

            {/* Friend houses */}
            {friendHouses.map((m) => (
              <article
                key={m.id}
                className="rounded-xl bg-light-surface-container-low p-gutter-md md:p-gutter-lg shadow-sm flex flex-col gap-gutter-md md:justify-between"
              >
                <div className="flex items-center gap-gutter-md md:flex-col">
                  <img
                    src={m.img}
                    alt={`${m.name}'s ${m.house} in ${m.city}`}
                    className="w-24 h-20 md:w-full md:h-44 object-cover rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        {m.name}'s house
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-primary tabular-nums">
                        <Icon name="star" fill className="text-body-sm" />
                        {(FRIEND_RATINGS[m.id] ?? 4.5).toFixed(1)}
                      </span>
                    </div>
                    <h3 className="font-body text-title-lg text-light-on-surface">{m.house}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {m.city} · {m.status.split(' · ')[0]}
                    </p>
                  </div>
                </div>
                <footer>
                  <Button variant="neutral" className="w-full" onClick={onReviews}>
                    <Icon name="luggage" className="text-title-md text-light-tertiary" />
                    <span className="font-body text-label-lg">Stay &amp; leave review</span>
                  </Button>
                </footer>
              </article>
            ))}
          </div>
        </section>

        {/* Invite a co-host (mobile; desktop lives in the header) */}
        <section aria-label="Invite a co-host" className="md:hidden">
          <article className="rounded-xl bg-light-surface-container p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-body text-title-md text-light-on-surface">Invite a co-host</h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                3 spots open in your collective
              </p>
            </div>
            <Button variant="tertiary" onClick={copyInvite} className="shrink-0">
              <Icon name="share" className="text-title-md" />
              <span className="font-body text-label-lg">
                {inviteCopied ? 'Link copied!' : 'Copy link'}
              </span>
            </Button>
          </article>
        </section>
      </main>

      {/* Bottom navigation bar (mobile; desktop uses the header nav pill) */}
      <CoreBottomNav
        current="home"
        actions={{
          onHome: () => {},
          onManage,
          onCoHosts: onCoHostMap,
          onReviews,
        }}
      />
    </Page>
  );
}
