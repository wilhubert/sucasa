// Your guesthouse (design: your_guesthouse). The interactive decoration
// scene: 5 hotspots on the house, a decoration picker drawer, today's guests
// from the engine preview, a seeded 3-day forecast, and town stats.
// Placed decor persists in localStorage — cosmetic only, per the design.

import { useEffect, useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, EventId, GameState } from '../../engine/types';
import { eventForDay } from '../../engine/guests';
import { conflictCandidatesOf } from '../../engine/booking';
import { personaFit } from '../../engine/personas';
import { GAME_CONFIG, ARCHETYPES, archetypeLabelOf, guestById } from '../data/guests';
import type { Pending } from './shared';
import { Button, Card, Icon, Page } from '../ui/bits';


const DECOR_KEY = 'sucasa-decor-v1';

interface DecorItem {
  id: string;
  name: string;
  svg: string;
  /** Gameplay tag: soothes difficult guests who like this (see data/guests). */
  tag?: string;
}

interface DecorSpot {
  id: string;
  name: string;
  x: number;
  y: number;
  items: DecorItem[];
}

// Decor items from the design's sticker sheet, as inline SVG.
const SPOTS: DecorSpot[] = [
  {
    id: 'porch',
    name: 'Balcony Eave',
    x: 62,
    y: 53,
    items: [
      {
        id: 'lantern',
        name: 'Brass Lantern',
        tag: 'nightlife',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><circle cx="20" cy="22" r="11" fill="#FFB692" opacity="0.45"/><path d="M16 10h8l2 5H14l2-5z" fill="#663C26"/><rect x="13" y="15" width="14" height="14" rx="4" fill="#FA8F56" stroke="#663C26" stroke-width="2"/><circle cx="20" cy="22" r="4" fill="#FFF8F6"/></svg>',
      },
      {
        id: 'star',
        name: 'Paper Star',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><polygon points="20,5 24,15 35,15 26,22 29,33 20,26 11,33 14,22 5,15 16,15" fill="#FFDBCB" stroke="#97430E" stroke-width="2"/></svg>',
      },
      { id: 'none', name: 'Empty', svg: '' },
    ],
  },
  {
    id: 'door',
    name: 'Front Doorway',
    x: 42,
    y: 56,
    items: [
      {
        id: 'wreath',
        name: 'Herb Wreath',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><circle cx="20" cy="20" r="11" fill="none" stroke="#2E6F40" stroke-width="6"/><circle cx="14" cy="13" r="2.5" fill="#DA763F"/><circle cx="26" cy="14" r="2.5" fill="#DA763F"/><circle cx="20" cy="29" r="3" fill="#97430E"/></svg>',
      },
      {
        id: 'mat',
        name: 'Woven Mat',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><rect x="6" y="18" width="28" height="13" rx="4" fill="#D89E82" stroke="#663C26" stroke-width="2"/><line x1="11" y1="24" x2="29" y2="24" stroke="#97430E" stroke-width="2" stroke-linecap="round"/></svg>',
      },
      { id: 'none', name: 'Empty', svg: '' },
    ],
  },
  {
    id: 'gable',
    name: 'Gable Peak',
    x: 43,
    y: 36,
    items: [
      {
        id: 'flag',
        name: 'Collective Flag',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><line x1="10" y1="7" x2="10" y2="34" stroke="#552000" stroke-width="3" stroke-linecap="round"/><path d="M11 9h20l-4 6 4 6H11V9z" fill="#00657B" stroke="#003542" stroke-width="1.5"/><circle cx="18" cy="15" r="3" fill="#FFB692"/></svg>',
      },
      {
        id: 'planter',
        name: 'Window Box',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><rect x="8" y="21" width="24" height="10" rx="3" fill="#97430E"/><circle cx="14" cy="18" r="5" fill="#2E6F40"/><circle cx="21" cy="16" r="6" fill="#538962"/><circle cx="27" cy="18" r="4.5" fill="#2E6F40"/><circle cx="20" cy="15" r="2.2" fill="#FFB692"/></svg>',
      },
      { id: 'none', name: 'Empty', svg: '' },
    ],
  },
  {
    id: 'dock',
    name: 'Rope Bridge',
    x: 28,
    y: 69,
    items: [
      {
        id: 'bistro',
        name: 'Tea Table',
        tag: 'food',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><ellipse cx="20" cy="17" rx="12" ry="5" fill="#FFF8F6" stroke="#82533B" stroke-width="2"/><line x1="20" y1="22" x2="20" y2="33" stroke="#663C26" stroke-width="3"/><line x1="13" y1="33" x2="27" y2="33" stroke="#663C26" stroke-width="3" stroke-linecap="round"/></svg>',
      },
      {
        id: 'herbs',
        name: 'Herb Pots',
        tag: 'nature',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><path d="M10 22h10l-2 10h-6l-2-10z" fill="#BA5D28"/><path d="M22 24h9l-1.5 8h-6l-1.5-8z" fill="#9A4510"/><circle cx="15" cy="18" r="5" fill="#2E6F40"/><circle cx="26.5" cy="20" r="4" fill="#538962"/></svg>',
      },
      { id: 'none', name: 'Empty', svg: '' },
    ],
  },
  {
    id: 'roof',
    name: 'Roof Ridge',
    x: 56,
    y: 23,
    items: [
      {
        id: 'vane',
        name: 'Weathervane',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><line x1="20" y1="10" x2="20" y2="33" stroke="#552000" stroke-width="2.5"/><path d="M10 15h20l-4-4v8l4-4" fill="#DA763F" stroke="#552000" stroke-width="1.5"/></svg>',
      },
      {
        id: 'birdhouse',
        name: 'Birdhouse',
        svg: '<svg viewBox="0 0 40 40" class="w-9 h-9 drop-shadow-md"><polygon points="20,7 31,17 9,17" fill="#00657B"/><rect x="12" y="17" width="16" height="14" rx="2" fill="#FFDBCB" stroke="#663C26" stroke-width="1.5"/><circle cx="20" cy="23" r="3" fill="#341100"/></svg>',
      },
      { id: 'none', name: 'Empty', svg: '' },
    ],
  },
];

const EVENT_ICON: Record<EventId, string> = {
  sunnyWeekend: 'wb_sunny',
  rainyWeek: 'rainy',
  cityFestival: 'celebration',
  quietSeason: 'air',
};

const SEGMENT_ICON: Record<string, string> = {
  budget: 'hiking',
  couple: 'diversity_1',
  family: 'family_restroom',
  business: 'work',
};

function loadPlaced(): Record<string, string> {
  try {
    return { porch: 'none', door: 'none', gable: 'none', dock: 'none', roof: 'none', ...JSON.parse(localStorage.getItem(DECOR_KEY) ?? '{}') };
  } catch {
    return { porch: 'none', door: 'none', gable: 'none', dock: 'none', roof: 'none' };
  }
}

export function YourGuesthouse({
  state,
  preview,
  houseImage,
  houseTitle,
  declined,
  pending,
  setPending,
  onToggleDecline,
  onBack,
  onManage,
  onEndDay,
  onDecorTags,
}: {
  state: GameState;
  preview: DayPreview;
  houseImage: string;
  houseTitle: string;
  /** Arrival ids the player has turned away for today. */
  declined: Set<string>;
  /** The day's not-yet-committed tactical choices (conflicts, requests). */
  pending: Pending;
  setPending: (p: Pending) => void;
  onToggleDecline: (arrivalId: string) => void;
  onBack: () => void;
  onManage: () => void;
  onEndDay: () => void;
  /** Receives the gameplay tags of the currently placed decor. */
  onDecorTags?: (tags: string[]) => void;
}) {
  const home = state.homes[0];
  const [placed, setPlaced] = useState<Record<string, string>>(() => loadPlaced());
  const [activeSpot, setActiveSpot] = useState<string | null>(null);
  const [welcomed, setWelcomed] = useState(false);

  useEffect(() => {
    localStorage.setItem(DECOR_KEY, JSON.stringify(placed));
  }, [placed]);

  // Tagged decor has a gameplay effect: it soothes difficult off-type guests.
  useEffect(() => {
    const tags = SPOTS.flatMap((s) => {
      const item = s.items.find((i) => i.id === placed[s.id]);
      return item && item.id !== 'none' && item.tag ? [item.tag] : [];
    });
    onDecorTags?.([...new Set(tags)]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed]);

  const placedCount = SPOTS.filter((s) => placed[s.id] && placed[s.id] !== 'none').length;
  const decorateMode = activeSpot !== null;
  const eventDef = CONFIG.events[preview.eventId];
  const forecast = [0, 1, 2].map((offset) => eventForDay(CONFIG, state.seed, preview.day + offset));
  const location = CONFIG.locations[home.location];
  const conflictPairs = conflictCandidatesOf(preview);

  const pickSpot = (id: string) => {
    setActiveSpot(id);
  };

  const toggleDecorate = () => {
    setActiveSpot(decorateMode ? null : 'porch');
  };

  const closeDrawer = () => {
    setActiveSpot(null);
  };

  const place = (spotId: string, itemId: string) => {
    setPlaced((p) => ({ ...p, [spotId]: itemId }));
  };

  const spot = SPOTS.find((s) => s.id === activeSpot);

  return (
    <Page>
      {/* Pop-in settle animation for newly placed decor (from the design export). */}
      <style>{`
        @keyframes sucasaDecorPop {
          0% { transform: scale(0.55); opacity: 0; }
          70% { transform: scale(1.12); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        .decor-pop { animation: sucasaDecorPop 280ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
      `}</style>
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <Button variant="icon" aria-label="Back to overview" onClick={onBack} className="shrink-0">
            <Icon name="arrow_back" />
          </Button>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
              {houseTitle}
            </h1>
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
              <span className="font-body text-label-sm">{location.label}</span>
              <span className="font-body text-label-sm">·</span>
              <span className="font-mono text-mono-sm tabular-nums">Lv. {home.level}</span>
              <span className="font-body text-label-sm">·</span>
              <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm tabular-nums text-light-primary">
                <Icon name="star" fill className="text-body-sm" />
                {preview.rating !== null ? preview.rating.toFixed(1) : 'New'}
              </span>
            </div>
          </div>
        </div>
        <div className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant/50 shadow-sm">
          <Icon name="toll" fill className="text-title-md text-light-primary" />
          <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
            {state.pot}
          </span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.15fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Interactive scene: left column on desktop */}
        <section aria-label="Interactive guesthouse scene" className="flex flex-col gap-gutter-sm">
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-md bg-light-surface-container-high border border-light-outline-variant/40">
            <img
              src={houseImage}
              alt="Your guesthouse among the neighbourhood"
              className="w-full h-full object-cover select-none"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-light-inverse-surface/40 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-light-inverse-surface/50 to-transparent" />

            <div className="absolute top-gutter-md inset-x-gutter-md flex items-center justify-between gap-gutter-sm">
              <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/95 text-light-on-surface shadow-sm">
                <Icon name={EVENT_ICON[preview.eventId] ?? 'wb_sunny'} fill className="text-body-md text-light-tertiary" />
                <span className="font-body text-label-sm">{eventDef.label}</span>
              </span>
              <button
                type="button"
                aria-pressed={decorateMode}
                onClick={toggleDecorate}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/95 text-light-on-surface border border-light-outline-variant/60 shadow-md hover:bg-light-surface-container-low active:translate-y-0.5 transition-transform duration-state-change ease-state-change"
              >
                <Icon name="palette" className="text-body-md text-light-primary" />
                <span className="font-body text-label-sm">
                  {decorateMode ? 'Done' : 'Decorate'}
                </span>
              </button>
            </div>

            {/* Decoration hotspots — always visible, per the design */}
            <div className="absolute inset-0">
              {SPOTS.map((s) => {
                const item = s.items.find((i) => i.id === placed[s.id]);
                const selected = activeSpot === s.id;
                const base =
                  'absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full transition-transform duration-decor-place ease-decor-place focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary';
                return (
                  <button
                    key={s.id}
                    type="button"
                    style={{ left: `${s.x}%`, top: `${s.y}%` }}
                    onClick={() => pickSpot(s.id)}
                    aria-label={`Decorate ${s.name}`}
                    className={
                      item && item.id !== 'none'
                        ? `${base} w-11 h-11 hover:scale-110 ${
                            selected ? 'ring-2 ring-light-primary bg-light-surface-container-lowest/70' : ''
                          }`
                        : `${base} w-8 h-8 border-2 border-light-surface-container-lowest shadow-md ${
                            selected
                              ? 'bg-light-primary text-light-on-primary scale-110'
                              : 'bg-light-surface-container-lowest/85 text-light-primary hover:scale-110'
                          }`
                    }
                  >
                    {item && item.id !== 'none' ? (
                      <span
                        key={item.id}
                        className="decor-pop inline-flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: item.svg }}
                      />
                    ) : (
                      <Icon name="add" className="text-body-md" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="absolute bottom-gutter-sm inset-x-gutter-sm flex items-center justify-between gap-gutter-xs">
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-inverse-surface/90 font-body text-label-sm text-light-inverse-on-surface">
                Tap a spot on the house
              </span>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-inverse-surface/90 font-mono text-mono-sm text-light-inverse-on-surface tabular-nums">
                {placedCount}/{SPOTS.length} placed
              </span>
            </div>
          </div>

          {/* Decoration picker drawer (opens when a spot is tapped or Decorate is active) */}
          {spot && (
            <div className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-md border border-light-outline-variant/60 flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-body text-title-md text-light-on-surface">{spot.name}</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Cosmetic only · Pick an item to place here
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close decoration picker"
                  onClick={closeDrawer}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  <Icon name="close" className="text-title-md" />
                </button>
              </div>

              <div className="flex items-center gap-gutter-xs overflow-x-auto pb-gutter-xs">
                {SPOTS.map((s) => {
                  const isCurrent = s.id === activeSpot;
                  const pillClass = `shrink-0 px-gutter-md py-gutter-xs rounded-full font-body text-label-sm transition-colors duration-state-change ${
                    isCurrent
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-high text-light-on-surface hover:bg-light-secondary-container'
                  }`;
                  // The current spot is a marker, not a button — picking it again
                  // is a no-op, so it stays out of the tab order.
                  return isCurrent ? (
                    <span key={s.id} aria-current="true" className={pillClass}>
                      {s.name}
                    </span>
                  ) : (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveSpot(s.id)}
                      className={pillClass}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-gutter-sm items-stretch">
                {spot.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => place(spot.id, item.id)}
                    aria-pressed={placed[spot.id] === item.id}
                    className={`rounded-lg p-gutter-sm flex flex-col items-center justify-center gap-gutter-xs border transition-transform duration-state-change active:translate-y-0.5 ${
                      placed[spot.id] === item.id
                        ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container shadow-sm'
                        : 'bg-light-surface-container-low border-light-outline-variant/40 text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    <div className="w-10 h-10 flex items-center justify-center">
                      {item.svg ? (
                        <span dangerouslySetInnerHTML={{ __html: item.svg }} />
                      ) : (
                        <Icon name="block" className="text-headline-md text-light-on-surface-variant" />
                      )}
                    </div>
                    <span className="font-body text-label-sm text-center">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right column on desktop: guests, actions, forecast, town */}
        <div className="flex flex-col gap-gutter-lg">
          {/* Today's guests */}
        <section aria-label="Today's guests" className="flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Today's guests
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {`Rate: ${home.rate} coins`}
            </span>
          </div>
          {preview.cancellation && (
            <div className="rounded-xl bg-light-surface-container-low border border-dashed border-light-outline-variant px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <Icon name="event_busy" className="text-light-on-surface-variant" />
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {(() => {
                  const persona = guestById(preview.cancellation?.personaId);
                  return `${persona ? persona.name : 'A confirmed guest'} cancelled last-minute — their slot is open for the day.`;
                })()}
              </p>
            </div>
          )}
          {preview.arrivals.length === 0 ? (
            <Card className="!bg-light-surface-container-low">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                A quiet day—nobody arriving yet.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-gutter-sm">
              {preview.arrivals.slice(0, 4).map((a) => {
                const seg = CONFIG.segments[a.segment];
                const persona = guestById(a.personaId);
                const fit = personaFit(GAME_CONFIG, home, a.personaId);
                const budget = Math.round(a.effectiveBudget);
                const turnedAway = declined.has(a.id);
                const requestChoice = pending.requestChoices[a.id] ?? 'accept';
                return (
                  <article
                    key={a.id}
                    className={`rounded-xl p-gutter-lg shadow-sm flex flex-col gap-gutter-sm ${
                      a.cancelled
                        ? 'bg-light-surface-container-low opacity-60 border border-dashed border-light-outline-variant'
                        : turnedAway
                          ? 'bg-light-surface-container-low opacity-60 border border-dashed border-light-outline-variant'
                          : a.fits
                            ? 'bg-light-surface-container-low'
                            : 'bg-light-surface-container-low opacity-70'
                    }`}
                  >
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-md">
                        {persona ? (
                          <img
                            src={persona.avatar}
                            alt={persona.name}
                            className={`w-10 h-10 rounded-full object-cover shrink-0 ${turnedAway || a.cancelled ? 'grayscale' : ''}`}
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              a.fits
                                ? 'bg-light-secondary-container text-light-on-secondary-container'
                                : 'bg-light-surface-variant text-light-on-surface-variant'
                            }`}
                          >
                            <Icon name={SEGMENT_ICON[a.segment] ?? 'person'} />
                          </div>
                        )}
                        <div>
                          <h3 className="font-body text-title-md text-light-on-surface">
                            {persona ? persona.name : seg.label}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {a.cancelled
                              ? 'cancelled last-minute — the slot stays open'
                              : persona
                                ? `${archetypeLabelOf(persona)} · ${persona.stayNights} night${persona.stayNights === 1 ? '' : 's'} · ${
                                    turnedAway
                                      ? a.fits
                                        ? a.redFlagNote
                                          ? 'turned away — red flags, no fame cost'
                                          : `turned away — word gets around (${-CONFIG.refusal.famePenalty} fame)`
                                        : 'turned away — they were not going to book anyway'
                                      : a.fits
                                        ? fit.mismatched && fit.soothed
                                          ? 'off their beaten path, but your decor won them over'
                                          : 'ready to book your place'
                                        : a.blockers[0] ?? 'looking elsewhere'
                                  }`
                                : turnedAway
                                  ? 'Turned away for today'
                                  : a.fits
                                    ? 'Ready to book your place'
                                    : a.blockers[0] ?? 'Looking elsewhere'}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest font-mono text-mono-sm text-light-tertiary tabular-nums">
                        {`${budget} coins`}
                      </span>
                    </header>
                    {(a.redFlagNote || a.coHostWarned || a.request) && !a.cancelled && (
                      <div className="flex flex-wrap gap-gutter-xs">
                        {a.redFlagNote && (
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-warning/50 text-light-primary font-body text-label-sm">
                            <Icon name="flag" className="text-sm" />
                            {a.redFlagNote}
                          </span>
                        )}
                        {a.coHostWarned && (
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-warning/50 text-light-primary font-body text-label-sm">
                            <Icon name="notifications_active" className="text-sm" />
                            the co-hosts warned you about them
                          </span>
                        )}
                        {a.request && (
                          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
                            <Icon name="schedule" className="text-sm" />
                            {a.request === 'earlyCheckIn' ? 'asks for early check-in' : 'asks for late check-out'}
                          </span>
                        )}
                      </div>
                    )}
                    {a.request && a.fits && !a.cancelled && !turnedAway && (
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-lg bg-light-surface-container-lowest px-gutter-md py-gutter-sm border border-light-outline-variant/40">
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Overlapping times cost extra prep if you host several stays —
                          declining keeps the house fresh for a smaller tip.
                        </p>
                        <div className="flex gap-gutter-xs">
                          <Button
                            variant={requestChoice === 'accept' ? 'secondary' : 'neutral'}
                            size="sm"
                            onClick={() =>
                              setPending({
                                ...pending,
                                requestChoices: { ...pending.requestChoices, [a.id]: 'accept' },
                              })
                            }
                          >
                            <span className="font-body text-label-sm">Accept time</span>
                          </Button>
                          <Button
                            variant={requestChoice === 'decline' ? 'secondary' : 'neutral'}
                            size="sm"
                            onClick={() =>
                              setPending({
                                ...pending,
                                requestChoices: { ...pending.requestChoices, [a.id]: 'decline' },
                              })
                            }
                          >
                            <span className="font-body text-label-sm">Decline</span>
                          </Button>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-gutter-sm">
                      {a.fits && !turnedAway && !a.cancelled && (
                        <p className="font-body text-body-sm text-light-on-surface-variant text-pretty flex-1">
                          {home.rate <= a.effectiveBudget * 0.8
                            ? `Your ${home.rate}-coin rate is a great bargain for them—room for a second guest today.`
                            : `Your ${home.rate}-coin rate fits their ${budget} coins.`}
                        </p>
                      )}
                      {!a.cancelled &&
                        (turnedAway ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            className="ml-auto"
                            onClick={() => onToggleDecline(a.id)}
                          >
                            <span className="font-body text-label-sm">Welcome them back</span>
                          </Button>
                        ) : (
                          <Button
                            variant="neutral"
                            size="sm"
                            className="ml-auto shrink-0"
                            onClick={() => onToggleDecline(a.id)}
                          >
                            <Icon name="door_front" className="text-body-md" />
                            <span className="font-body text-label-sm">Turn away</span>
                          </Button>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Booking conflict: one open slot, two candidates */}
        {conflictPairs.map(({ conflict, candidates }) => {
          const choice = pending.conflictChoices[conflict.id];
          return (
            <section
              key={conflict.id}
              aria-label="Booking conflict"
              className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-warning/40 flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-secondary-container text-warning flex items-center justify-center shrink-0">
                  <Icon name="call_split" />
                </div>
                <div>
                  <span className="font-body text-label-sm text-warning">Booking conflict</span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    One open slot, two candidates
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                    More guests want in than you have slots. Accepting one turns the other
                    away for free; passing to the co-host sends the runner-up to a co-host
                    with an open slot for{' '}
                    +{CONFIG.booking.conflict.passToCoHostAssists} co-host assist
                    {CONFIG.booking.conflict.passToCoHostAssists === 1 ? '' : 's'}.
                  </p>
                </div>
              </div>
              <div className="grid gap-gutter-sm md:grid-cols-2">
                {candidates.map((cand) => {
                  const persona = guestById(cand.personaId);
                  const isSelected = choice?.winnerId === cand.id;
                  return (
                    <article
                      key={cand.id}
                      className={`rounded-xl p-gutter-md border flex flex-col gap-gutter-sm ${
                        isSelected
                          ? 'bg-light-secondary-container/40 border-light-primary/50'
                          : 'bg-light-surface-container-low border-light-outline-variant/40'
                      }`}
                    >
                      <div className="flex items-center gap-gutter-sm">
                        {persona ? (
                          <img
                            src={persona.avatar}
                            alt={persona.name}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-light-surface-container-high flex items-center justify-center shrink-0">
                            <Icon name="person" className="text-light-on-surface-variant text-xl" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-body text-title-md text-light-on-surface truncate">
                            {persona ? persona.name : CONFIG.segments[cand.segment].label}
                          </h3>
                          <span className="font-body text-label-sm text-light-on-surface-variant">
                            {persona ? archetypeLabelOf(persona) : CONFIG.segments[cand.segment].label} ·
                            pays about ${Math.round(cand.effectiveBudget)}
                          </span>
                        </div>
                      </div>
                      <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface-variant">
                        {cand.redFlagNote && (
                          <li className="inline-flex items-center gap-gutter-xs text-light-primary">
                            <Icon name="flag" className="text-sm" />
                            {cand.redFlagNote} — cleanliness &amp; noise risk
                          </li>
                        )}
                        {cand.request && (
                          <li className="inline-flex items-center gap-gutter-xs">
                            <Icon name="schedule" className="text-sm" />
                            {cand.request === 'earlyCheckIn' ? 'early check-in request' : 'late check-out request'}
                          </li>
                        )}
                        {persona && ARCHETYPES[persona.archetype].segment === 'businessTraveler' && !cand.redFlagNote && (
                          <li className="inline-flex items-center gap-gutter-xs">
                            <Icon name="star" className="text-sm" />
                            proven spender — steady rating
                          </li>
                        )}
                      </ul>
                      <div className="grid grid-cols-2 gap-gutter-xs mt-auto">
                        <Button
                          variant={isSelected && !choice?.runnerUpToCoHost ? 'primary' : 'neutral'}
                          size="sm"
                          onClick={() =>
                            setPending({
                              ...pending,
                              conflictChoices: {
                                ...pending.conflictChoices,
                                [conflict.id]: { winnerId: cand.id, runnerUpToCoHost: false },
                              },
                            })
                          }
                        >
                          <span className="font-body text-label-sm">
                            {isSelected && !choice?.runnerUpToCoHost ? 'Accepted' : 'Accept'}
                          </span>
                        </Button>
                        <Button
                          variant={isSelected && choice?.runnerUpToCoHost ? 'primary' : 'neutral'}
                          size="sm"
                          onClick={() =>
                            setPending({
                              ...pending,
                              conflictChoices: {
                                ...pending.conflictChoices,
                                [conflict.id]: { winnerId: cand.id, runnerUpToCoHost: true },
                              },
                            })
                          }
                        >
                          <Icon name="diversity_3" className="text-body-md" />
                          <span className="font-body text-label-sm">
                            {isSelected && choice?.runnerUpToCoHost ? 'To co-host' : 'Pass to co-host'}
                          </span>
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
              {choice && (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {(() => {
                    const winner = candidates.find((c) => c.id === choice.winnerId);
                    const loser = candidates.find((c) => c.id !== choice.winnerId);
                    const winnerName = guestById(winner?.personaId)?.name ?? 'the first guest';
                    const loserName = guestById(loser?.personaId)?.name ?? 'the runner-up';
                    return choice.runnerUpToCoHost
                      ? `${winnerName} takes the slot; ${loserName} heads to a co-host with an open slot — you bank +${CONFIG.booking.conflict.passToCoHostAssists} co-host assist.`
                      : `${winnerName} takes the slot; ${loserName} is turned away at no fame cost.`;
                  })()}
                </p>
              )}
            </section>
          );
        })}

        {/* Co-host standby note (the answer itself lives on the Co-host Map) */}
        {preview.referral && (
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-tertiary/50 flex items-start gap-gutter-md">
            <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-tertiary flex items-center justify-center shrink-0">
              <Icon name="connecting_airports" />
            </div>
            <div>
              <h2 className="font-body text-title-md text-light-on-surface">Co-host standby</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                {(() => {
                  const persona = guestById(preview.referral.personaId);
                  return pending.acceptReferral
                    ? `${persona ? persona.name : 'Their guest'} takes the open slot when doors open — your co-host owes you one.`
                    : `An overbooked co-host wants to send ${persona ? persona.name : 'a waitlisted guest'} to your open slot. Answer on the world map before doors open.`;
                })()}
              </p>
            </div>
          </section>
        )}

        {/* Primary actions */}
        <section aria-label="Daily actions" className="grid grid-cols-[1.4fr_1fr] gap-gutter-sm">
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              setWelcomed(true);
              onEndDay();
            }}
          >
            <Icon name="door_open" className="text-title-lg" />
            <span className="font-body text-label-lg">Welcome guests</span>
          </Button>
          <Button variant="secondary" size="lg" onClick={onManage}>
            <Icon name="tune" className="text-title-lg" />
            <span className="font-body text-label-lg">Manage</span>
          </Button>
        </section>

        {declined.size > 0 && (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {declined.size} {declined.size === 1 ? 'guest will be' : 'guests will be'} turned away
            when the day ends — each fair one who would have booked costs{' '}
            {-CONFIG.refusal.famePenalty} fame (red-flag guests are free, and your co-hosts get
            warned). Promote wins fame back.
          </p>
        )}

        {welcomed && (
          <div className="rounded-xl bg-light-tertiary text-light-on-tertiary p-gutter-lg shadow-sm flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <Icon name="check_circle" fill />
              <div>
                <p className="font-body text-title-md">Guests welcomed!</p>
                <p className="font-body text-body-sm opacity-90">
                  The day is wrapping up—see your recap.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 3-day forecast */}
        <section aria-label="3-day forecast" className="flex flex-col gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">3-day forecast</h2>
          <div className="grid grid-cols-3 gap-gutter-sm items-stretch">
            {forecast.map((eventId, i) => {
              const e = CONFIG.events[eventId];
              return (
                <article
                  key={i}
                  className="rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      {i === 0 ? 'Today' : `Day ${preview.day + i}`}
                    </span>
                    <Icon
                      name={EVENT_ICON[eventId] ?? 'wb_sunny'}
                      fill={i === 0}
                      className={`text-title-md ${i === 0 ? 'text-light-primary' : 'text-light-tertiary'}`}
                    />
                  </div>
                  <span className="font-body text-title-md text-light-on-surface">{e.label}</span>
                  <span
                    className={`font-body text-body-sm ${
                      i === 0 ? 'text-light-tertiary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {e.amenityDelta > 0
                      ? `+${e.amenityDelta} amenity`
                      : e.amenityDelta < 0
                        ? `${e.amenityDelta} amenity`
                        : e.noiseDelta > 0
                          ? `+${e.noiseDelta} noise`
                          : 'Steady stay'}
                  </span>
                </article>
              );
            })}
          </div>
        </section>

        {/* Town situation */}
        <Card className="!bg-light-surface-container-lowest !p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <Icon name="location_on" className="text-title-md text-light-tertiary" />
              <h3 className="font-body text-title-md text-light-on-surface text-balance">
                {`Town situation · ${location.label}`}
              </h3>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {`Clean ${Math.round(home.cleanliness)} · Comfort ${Math.round(home.comfort)}`}
            </span>
          </header>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            {`${eventDef.label} in ${location.label} (Noise ${Math.round(home.noise)}/10). Things to do nearby sit at ${Math.round(home.amenities)}/10.`}
          </p>
        </Card>
        </div>
      </main>
    </Page>
  );
}
