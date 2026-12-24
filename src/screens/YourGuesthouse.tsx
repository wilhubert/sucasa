// Your guesthouse (design: your_guesthouse). The house scene with today's
// event, guests from the engine preview, a seeded 3-day forecast, and town
// stats.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { CoHostReferralOffer, DayPreview, EventId, GameState } from '../../engine/types';
import { eventForDay } from '../../engine/guests';
import { conflictCandidatesOf } from '../../engine/booking';
import { ARCHETYPES, archetypeLabelOf, guestById } from '../data/guests';
import { CO_HOSTS } from '../cohosts';
import type { Pending } from './shared';
import { Button, Card, Icon, Page } from '../ui/bits';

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

export function YourGuesthouse({
  state,
  preview,
  houseImage,
  houseTitle,
  declined,
  pending,
  setPending,
  referral,
  acceptReferral,
  onAcceptReferral,
  onToggleDecline,
  onBack,
  onManage,
  onEndDay,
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
  /** An overbooked co-host's waitlisted guest for the slot a cancellation freed. */
  referral?: CoHostReferralOffer;
  /** Whether the player already accepted the referral. */
  acceptReferral?: boolean;
  onAcceptReferral?: () => void;
  onToggleDecline: (arrivalId: string) => void;
  onBack: () => void;
  onManage: () => void;
  onEndDay: () => void;
}) {
  const home = state.homes[0];
  const [welcomed, setWelcomed] = useState(false);

  const eventDef = CONFIG.events[preview.eventId];
  const forecast = [0, 1, 2].map((offset) => eventForDay(CONFIG, state.seed, preview.day + offset));
  const location = CONFIG.locations[home.location];
  const conflictPairs = conflictCandidatesOf(preview);

  return (
    <Page>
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
        {/* House scene: left column on desktop */}
        <section aria-label="Guesthouse scene" className="flex flex-col gap-gutter-sm">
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
            </div>
          </div>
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

          {/* Breakfast service: opt-in per day, charged per hosted guest */}
          <button
            type="button"
            onClick={() => setPending({ ...pending, serveBreakfast: !pending.serveBreakfast })}
            aria-pressed={pending.serveBreakfast}
            className={`self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full font-body text-label-sm transition-colors ${
              pending.serveBreakfast
                ? 'bg-success text-light-on-primary shadow-sm'
                : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-primary hover:text-light-on-primary'
            }`}
          >
            <Icon name="bakery_dining" className="text-base" />
            {pending.serveBreakfast ? 'Breakfast on' : 'Serve breakfast'}
            <span className="font-mono text-mono-sm tabular-nums">
              {`+$${CONFIG.hosting.breakfast.costPerGuest}/guest`}
            </span>
          </button>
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
                const turnedAway = declined.has(a.id);
                const requestChoice = pending.requestChoices[a.id] ?? 'accept';
                // Archetype + stay length; only problems add a status hint —
                // happy guests simply book, their willingness to pay is not
                // shown (the player sets the rate, guests respond).
                const sub = a.cancelled
                  ? 'cancelled last-minute — the slot stays open'
                  : persona
                    ? `${archetypeLabelOf(persona)} · ${persona.stayNights} night${
                        persona.stayNights === 1 ? '' : 's'
                      }${
                        turnedAway
                          ? a.fits
                            ? a.redFlagNote
                              ? ' · turned away — red flags, no fame cost'
                              : ` · turned away — word gets around (${-CONFIG.refusal.famePenalty} fame)`
                            : ' · turned away — they were not going to book anyway'
                          : a.fits
                            ? ''
                            : ` · ${a.blockers[0] ?? 'looking elsewhere'}`
                      }`
                    : turnedAway
                      ? 'Turned away for today'
                      : a.fits
                        ? ''
                        : a.blockers[0] ?? 'Looking elsewhere';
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
                          {sub && (
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {sub}
                            </p>
                          )}
                        </div>
                      </div>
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
                            {persona ? archetypeLabelOf(persona) : CONFIG.segments[cand.segment].label}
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

        {/* Co-host standby: an overbooked co-host's guest for the open slot */}
        {referral && (
          <section
            aria-label="Co-host standby referral"
            className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-tertiary/50 flex flex-col gap-gutter-sm"
          >
            <div className="flex items-start gap-gutter-md">
              <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-tertiary flex items-center justify-center shrink-0">
                <Icon name="connecting_airports" />
              </div>
              <div className="min-w-0">
                <span className="font-body text-label-sm text-light-tertiary">Co-host standby</span>
                <h2 className="font-body text-title-md text-light-on-surface">
                  {CO_HOSTS[0].name} is overbooked
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                  {(() => {
                    const persona = guestById(referral.personaId);
                    return acceptReferral
                      ? `${persona ? persona.name : 'Their guest'} takes your open slot when doors open — your co-host owes you one.`
                      : `${persona ? persona.name : 'A waitlisted guest'} can fill the slot today's cancellation left open, before doors open.`;
                  })()}
                </p>
              </div>
            </div>
            <Button
              variant={acceptReferral ? 'neutral' : 'primary'}
              disabled={acceptReferral}
              onClick={onAcceptReferral}
              className="self-start"
            >
              <Icon name="check_circle" className="text-title-md" />
              <span className="font-body text-label-lg">
                {acceptReferral ? 'Referral accepted' : 'Take them in'}
              </span>
            </Button>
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
