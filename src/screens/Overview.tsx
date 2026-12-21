// Overview (design: overview_mobile + overview_desktop). Home screen with a
// collapsible postcard inbox, compact progress, the collective's guesthouses,
// and invites. Single column on phones, grids from md up.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState } from '../../engine/types';
import { hospitalityInfo } from '../../engine/hospitality';
import { Button, Card, Icon, Page } from '../ui/bits';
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
  onOpenHouse,
  onManage,
  onReviews,
  onCoHostMap,
}: {
  state: GameState;
  preview: DayPreview;
  onOpenHouse: () => void;
  onManage: () => void;
  onReviews: () => void;
  onCoHostMap: () => void;
}) {
  const home = state.homes[0];
  const group = CONFIG.groups[home.group];
  const hospitality = hospitalityInfo(CONFIG, state.hospitalityXp);
  const totalStays = state.homes.reduce((sum, h) => sum + h.totalStays, 0);
  const collectiveLevel = 1 + Math.floor(totalStays / 5);
  const collectiveFraction = (totalStays % 5) / 5;
  const [inviteCopied, setInviteCopied] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  const houseImage = ACCOMMODATION_IMAGE[home.accommodation] ?? IMAGES.treehut;
  const houseTitle = CONFIG.groups[home.group].accommodations.find(
    (a) => a.id === home.accommodation
  )?.label ?? 'Guesthouse';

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
    <Page>
      {/* Header: compact on mobile, full width row on desktop */}
      <header className="flex items-center justify-between gap-gutter-sm md:gap-gutter-lg md:pb-gutter-md md:border-b md:border-light-outline-variant/50">
        <div className="flex items-center gap-gutter-md min-w-0">
          <div className="hidden md:flex w-12 h-12 rounded-xl bg-light-primary text-light-on-primary items-center justify-center shadow-sm shrink-0">
            <Icon name="cottage" className="text-headline-md" />
          </div>
          <div className="min-w-0">
            <span className="font-body text-label-sm text-light-primary">SuCasa</span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance truncate">
              {state.groupName}
            </h1>
            <p className="hidden md:block font-body text-body-sm text-light-on-surface-variant">
              Season {state.season.index} · Day {state.day} · 3 active guesthouses
            </p>
            <p className="md:hidden font-body text-label-sm text-light-on-surface-variant">
              Season {state.season.index} · Day {state.day}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-xs md:gap-gutter-sm shrink-0">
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
            <Icon name="mail" className="text-title-md" />
            <span className="hidden md:inline font-body text-label-lg">Inbox</span>
            <span className="absolute md:static -top-1 -right-1 w-4 h-4 md:w-auto md:h-auto rounded-full bg-light-secondary md:bg-light-secondary-container md:px-1.5 md:py-0.5 text-light-on-secondary md:text-light-on-secondary-container font-mono text-[10px] md:text-mono-sm leading-none md:leading-normal flex items-center justify-center tabular-nums">
              {postcards.length}
            </span>
          </button>

          <Button variant="neutral" aria-label="Open world map" onClick={onCoHostMap} className="!px-gutter-md">
            <Icon name="public" className="text-title-md text-light-tertiary" />
            <span className="hidden md:inline font-body text-label-lg">World map</span>
          </Button>
          <Button
            variant="tertiary"
            onClick={copyInvite}
            className="hidden md:inline-flex"
          >
            <Icon name="person_add" className="text-title-md" />
            <span className="font-body text-label-lg">
              {inviteCopied ? 'Invite link copied!' : 'Invite a co-host'}
            </span>
          </Button>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:gap-gutter-xl">
        {/* Collapsible postcard inbox: all postcards live behind the toggle */}
        {inboxOpen && (
          <section
            id="postcard-inbox"
            aria-label="Postcard inbox"
            className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-md border border-light-outline-variant/60 flex flex-col gap-gutter-sm md:gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <Icon name="mark_email_unread" className="text-title-md md:text-title-lg text-light-primary" />
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Postcard inbox
                </h2>
                <span className="font-body text-label-sm text-light-tertiary">
                  {postcards.length} postcards
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInboxOpen(false)}
                className="inline-flex items-center gap-1 px-gutter-md py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm hover:bg-light-surface-container transition-colors shrink-0"
              >
                <span>Close</span>
                <Icon name="close" className="text-base" />
              </button>
            </div>

            <div className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter-md items-stretch">
              {postcards.map((p, i) => {
                const fromGuest = p.from.startsWith('Leo');
                return (
                  <article
                    key={i}
                    className={`rounded-lg md:rounded-xl p-gutter-sm md:p-gutter-md border border-light-outline-variant/40 flex flex-col justify-between gap-gutter-xs ${
                      fromGuest ? 'bg-light-secondary-container/40' : 'bg-light-surface-container-low'
                    }`}
                  >
                    <header className="flex items-center justify-between gap-gutter-xs">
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
          <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
            <span className="font-mono text-mono-sm text-light-primary bg-light-surface-container-lowest px-gutter-sm py-1 rounded-full border border-light-outline-variant/40 shrink-0 tabular-nums">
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
                Next unlock: Hanging Fairy Lights
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
            <span className="font-mono text-mono-sm text-light-tertiary bg-light-surface-container-lowest px-gutter-sm py-1 rounded-full border border-light-outline-variant/40 shrink-0 tabular-nums">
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
            <span className="font-body text-label-sm text-light-on-surface-variant">3 active</span>
          </div>

          <div className="grid gap-gutter-sm md:grid-cols-3 md:gap-gutter-lg items-stretch">
            {/* Your guesthouse */}
            <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-md border border-light-primary/30 flex flex-col md:justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md md:flex-col">
                <img
                  src={houseImage}
                  alt={`${houseTitle} in ${CONFIG.locations[home.location].label}`}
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
                  <h3 className="font-body text-title-lg text-light-on-surface">{houseTitle}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {CONFIG.locations[home.location].label} · Lv. {home.level} ·{' '}
                    {group.label} collective
                  </p>
                </div>
              </div>
              <footer className="grid grid-cols-2 md:grid-cols-[1.4fr_1fr] gap-gutter-sm">
                <Button variant="primary" onClick={onOpenHouse}>
                  <Icon name="palette" className="text-title-md" />
                  <span className="font-body text-label-lg">Open &amp; decorate</span>
                </Button>
                <Button variant="secondary" onClick={onManage}>
                  <span className="font-body text-label-lg">Manage</span>
                </Button>
              </footer>
            </article>

            {/* Friend houses */}
            {CO_HOSTS.slice(0, 2).map((m) => (
              <article
                key={m.id}
                className="rounded-xl bg-light-surface-container-low p-gutter-md md:p-gutter-lg shadow-sm flex flex-col md:justify-between gap-gutter-md"
              >
                <div className="flex items-center gap-gutter-md md:flex-col">
                  <img
                    src={m.img}
                    alt={`${m.name}'s ${m.house} in ${m.city}`}
                    className="w-24 h-20 md:w-full md:h-44 object-cover rounded-lg shrink-0"
                  />
                  <div className="min-w-0 flex-1 flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {m.name}'s house
                    </span>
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
          <Card className="!bg-light-surface-container !p-gutter-lg flex items-center justify-between gap-gutter-md">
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
          </Card>
        </section>
      </main>
    </Page>
  );
}
