// Overview (design: overview_mobile + overview_desktop). Home screen with
// postcards, progress, the collective's guesthouses, and invites. Merged into
// one responsive layout: single column on phones, grids from md up.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState } from '../../engine/types';
import { hospitalityInfo } from '../../engine/hospitality';
import { Button, Card, CoinPill, Icon, Page, ProgressBar } from '../ui/bits';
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
  onDirectory,
}: {
  state: GameState;
  preview: DayPreview;
  onOpenHouse: () => void;
  onManage: () => void;
  onReviews: () => void;
  onCoHostMap: () => void;
  onDirectory: () => void;
}) {
  const home = state.homes[0];
  const group = CONFIG.groups[home.group];
  const hospitality = hospitalityInfo(CONFIG, state.hospitalityXp);
  const totalStays = state.homes.reduce((sum, h) => sum + h.totalStays, 0);
  const collectiveLevel = 1 + Math.floor(totalStays / 5);
  const collectiveFraction = (totalStays % 5) / 5;
  const openChallenge = state.challenges.find((c) => !c.resolved);
  const [inviteCopied, setInviteCopied] = useState(false);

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

        <div className="flex items-center gap-gutter-xs md:gap-gutter-md shrink-0">
          <CoinPill coins={state.pot} showWord />
          <Button variant="neutral" aria-label="Open world map" onClick={onCoHostMap} className="!px-gutter-md">
            <Icon name="public" className="text-title-md text-light-tertiary" />
            <span className="hidden md:inline font-body text-label-lg">World map</span>
          </Button>
          <Button variant="neutral" aria-label="Open the guest directory" onClick={onDirectory} className="!px-gutter-md">
            <Icon name="groups" className="text-title-md text-light-tertiary" />
            <span className="hidden md:inline font-body text-label-lg">Guests</span>
          </Button>
          <Button variant="tertiary" onClick={copyInvite} className="hidden md:inline-flex">
            <Icon name="person_add" className="text-title-md" />
            <span className="font-body text-label-lg">Invite a friend</span>
          </Button>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:gap-gutter-xl">
        {/* Postcards: horizontal scroll on mobile, grid on desktop */}
        <section aria-label="Postcard strip" className="flex flex-col gap-gutter-sm md:gap-gutter-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">Postcards</h2>
            <span className="font-body text-label-sm text-light-tertiary">
              {postcards.length} waiting
            </span>
          </div>
          <div className="flex gap-gutter-sm overflow-x-auto pb-gutter-xs md:grid md:grid-cols-3 md:gap-gutter-lg md:overflow-visible">
            {postcards.map((p, i) => (
              <article
                key={i}
                className={`shrink-0 w-64 md:w-auto rounded-xl p-gutter-md md:p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col justify-between gap-gutter-xs md:gap-gutter-sm ${
                  i === 0 ? 'bg-light-surface-container-lowest' : 'bg-light-surface-container-low'
                }`}
              >
                <header className="flex items-center justify-between gap-gutter-xs">
                  <span
                    className={`font-body text-title-md ${
                      p.from.startsWith('Leo') ? 'text-light-tertiary' : 'text-light-on-surface'
                    }`}
                  >
                    {p.from}
                  </span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      p.from.startsWith('Leo') ? 'text-light-tertiary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {p.when}
                  </span>
                </header>
                <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty">
                  {p.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Progress strip */}
        <section
          aria-label="Hospitality and collective progress"
          className="grid grid-cols-2 md:grid-cols-3 gap-gutter-sm md:gap-gutter-lg items-stretch"
        >
          <article className="rounded-xl bg-light-surface-container-low p-gutter-md md:p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Your Hospitality
            </span>
            <span className="font-headline text-headline-md text-light-primary tabular-nums">
              Level {hospitality.level}
            </span>
            <ProgressBar
              fraction={hospitality.xpIntoLevel / (hospitality.xpIntoLevel + hospitality.xpToNext)}
            />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Next unlock: Hanging Fairy Lights
            </span>
          </article>

          <article className="rounded-xl bg-light-surface-container-low p-gutter-md md:p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Collective Level
            </span>
            <span className="font-headline text-headline-md text-light-tertiary tabular-nums">
              Level {collectiveLevel}
            </span>
            <ProgressBar fraction={collectiveFraction} tone="tertiary" />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              3 houses · {totalStays} guests hosted
            </span>
          </article>

          <article className="col-span-2 md:col-span-1 rounded-xl bg-light-surface-container p-gutter-md md:p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
            <div className="flex items-baseline justify-between">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                The Charter
              </span>
              <span className="font-body text-label-sm text-light-primary">
                {openChallenge ? 'Vote open' : 'Quiet week'}
              </span>
            </div>
            <p className="font-body text-title-md text-light-on-surface">
              {openChallenge
                ? CONFIG.challenges.table[openChallenge.type].label
                : 'Nothing to decide'}
            </p>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {openChallenge
                ? `Day ${openChallenge.deadlineDay} deadline · answer in Manage`
                : 'Charter votes appear when your co-hosts need you.'}
            </span>
          </article>
        </section>

        {/* Guesthouses: stacked cards on mobile, grid on desktop */}
        <section aria-label="Collective guesthouses" className="flex flex-col gap-gutter-sm md:gap-gutter-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">Guesthouses</h2>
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

        {/* Invite a friend */}
        <section aria-label="Invite a friend">
          <Card className="!bg-light-surface-container !p-gutter-lg flex items-center justify-between gap-gutter-md">
            <div>
              <h3 className="font-body text-title-md text-light-on-surface">Invite a friend</h3>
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
