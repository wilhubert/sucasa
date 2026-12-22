// Co-host Map (design source screens: crew_map_desktop + crew_map_mobile):
// illustrated world map with floating avatar pins (translate(-50%,-50%) +
// floatPin animation), a 400x300 SVG overlay (preserveAspectRatio="none")
// for the dashed quadratic Bézier arcs, a desktop-only quick co-host strip
// under the map, and the postcard/home-base column on the right. Mobile shows
// the compact friend strip with an inline Wave button; friend times tick live.

import { Fragment, useEffect, useState } from 'react';
import type { CoHostReferralOffer, LocationPresetId } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import { guestById } from '../data/guests';
import {
  CO_HOSTS,
  FEEL_PRESETS,
  HOME_BASE_CITIES,
  IMAGES,
  UNLOCK_META,
  distanceKm,
  fetchGpsSpot,
  formatDistance,
  hourDiffFrom,
  localTimeIn,
  type CoHost,
  type YourSpot,
} from '../cohosts';

const WAVES_KEY = 'sucasa-waves-v1';

function loadWaves(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(WAVES_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

export function CoHostMap({
  mode,
  spot,
  setSpot,
  location,
  onSetLocation,
  playerName,
  coHostAssists,
  referral,
  acceptReferral,
  onAcceptReferral,
  onPlace,
  onBack,
}: {
  mode: 'onboarding' | 'visit';
  spot: YourSpot;
  setSpot: (s: YourSpot) => void;
  location: LocationPresetId;
  onSetLocation: (loc: LocationPresetId) => void;
  playerName: string;
  /** Co-op currency from passing guests to co-hosts (visit mode). */
  coHostAssists?: number;
  /** An overbooked co-host's waitlisted guest for the player's open slot. */
  referral?: CoHostReferralOffer;
  /** Whether the player already accepted the referral. */
  acceptReferral?: boolean;
  onAcceptReferral?: () => void;
  onPlace: () => void;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState<{ kind: 'you' } | { kind: 'cohost'; member: CoHost }>({
    kind: 'cohost',
    member: CO_HOSTS[0],
  });
  const [waves, setWaves] = useState<Set<string>>(() => loadWaves());
  const [now, setNow] = useState(() => new Date());
  const [locating, setLocating] = useState(false);

  // Live clock: refresh friend times every 30 seconds.
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const toggleWave = (id: string) => {
    const next = new Set(waves);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setWaves(next);
    localStorage.setItem(WAVES_KEY, JSON.stringify([...next]));
  };

  // The GPS button uses the browser's Geolocation API to drop the pin on the
  // player's real position; when it is unavailable (denied, no GPS, timeout)
  // the current spot is left untouched.
  const useGps = async () => {
    setLocating(true);
    const gps = await fetchGpsSpot();
    if (gps) setSpot(gps);
    setLocating(false);
  };

  const feel = FEEL_PRESETS.find((f) => f.id === location) ?? FEEL_PRESETS[0];
  const unlocked = [...new Set([...spot.unlocks, ...feel.unlocks])];
  const isSelected = (id: string) => selected.kind === 'cohost' && selected.member.id === id;

  // Desktop grid: 1.4fr map column against a 1fr control column; the left
  // column spans all rows so the map stretches to full height. Mobile: single
  // column in DOM order (heading, map, friend strip, home base, CTA).
  const showReferral = mode === 'visit' && !!referral;
  const postcardRow = showReferral ? 'md:row-start-3' : 'md:row-start-2';
  const baseRow = showReferral ? 'md:row-start-4' : 'md:row-start-3';
  const ctaRow = showReferral ? 'md:row-start-5' : 'md:row-start-4';
  const leftSpan = showReferral ? 'md:row-span-5' : 'md:row-span-4';

  return (
    <Page maxW="md:max-w-7xl" className="md:gap-gutter-xl">
      {/* Mobile: back, pill and step spread across the header (justify-between
          via display:contents). Desktop: back + pill grouped on the left. */}
      <header className="flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div className="contents md:flex md:items-center md:gap-gutter-md">
          <Button variant="icon" aria-label="Back" onClick={onBack}>
            <Icon name="arrow_back" />
          </Button>
          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface">
            <Icon name="public" className="text-sm md:text-base text-light-primary" />
            <span className="font-body text-label-sm">
              Porchlight Collective
              <span className="hidden md:inline"> · Season 1</span>
            </span>
          </div>
        </div>
        {mode === 'onboarding' ? (
          <>
            <span className="md:hidden font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              1/3
            </span>
            <span className="hidden md:inline font-body text-label-lg text-light-on-surface-variant">
              Step 1 of 3 · SuCasa
            </span>
          </>
        ) : (
          <span className="font-body text-label-lg text-light-on-surface-variant whitespace-nowrap">
            {waves.size}/{CO_HOSTS.length} waved
          </span>
        )}
      </header>

      {mode === 'visit' && coHostAssists !== undefined && (
        <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container self-start">
          <Icon name="volunteer_activism" className="text-base" />
          <span className="font-body text-label-sm">
            {coHostAssists} co-host assist{coHostAssists === 1 ? '' : 's'} — earned by passing guests to
            co-hosts, spent on repairs
          </span>
        </div>
      )}

      <main className="grid flex-1 gap-gutter-md md:grid-cols-[1.4fr_1fr] md:gap-x-section md:gap-y-gutter-lg md:items-stretch">
        {/* Heading + intro (right column top on desktop) */}
        <div className={`flex flex-col gap-gutter-xs md:col-start-2 md:row-start-1`}>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Your co-hosts across the world
          </h1>
          <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty">
            <span className="md:hidden">
              Tap a friend’s house to wave across time zones, or drop your pin to unlock local
              guesthouses.
            </span>
            <span className="hidden md:inline">
              See what time it is at your friends’ guesthouses, send a quick wave across the ocean,
              and drop your own pin.
            </span>
          </p>
        </div>

        {/* Left: the connected co-host world map + quick co-host strip */}
        <div className={`flex flex-col gap-gutter-md md:col-start-1 md:row-start-1 ${leftSpan}`}>
          <div className="relative w-full aspect-[4/3] md:aspect-auto md:flex-1 md:min-h-[460px] rounded-xl overflow-hidden shadow-md border border-light-outline-variant/50 bg-light-surface-container">
            <img
              src={IMAGES.worldMap}
              alt="Illustrated 3D world map showing where your friends live abroad"
              className="absolute inset-0 w-full h-full object-cover select-none"
            />

            {/* Dotted postcard connection arcs: M start Q control end */}
            <svg
              viewBox="0 0 400 300"
              className="pointer-events-none absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
            >
              {CO_HOSTS.map((m) => (
                <path
                  key={m.id}
                  d={`M ${spot.svg.x} ${spot.svg.y} Q ${m.ctrl.x} ${m.ctrl.y} ${m.svg.x} ${m.svg.y}`}
                  fill="none"
                  stroke={m.arc.stroke}
                  strokeWidth={m.arc.width}
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                  opacity={m.arc.opacity}
                />
              ))}
            </svg>

            <div className="pointer-events-none absolute top-gutter-sm md:top-gutter-md left-gutter-sm md:left-gutter-md px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface inline-flex items-center gap-gutter-xs shadow-sm">
              <span className="w-2 h-2 rounded-full bg-success inline-block" />
              <span className="font-mono text-mono-sm tabular-nums">
                {CO_HOSTS.length} friends abroad
                <span className="hidden md:inline"> · Live time zones</span>
              </span>
            </div>

            {/* Your pin */}
            <button
              type="button"
              style={{ left: `${spot.pin.left}%`, top: `${spot.pin.top}%` }}
              onClick={() => setSelected({ kind: 'you' })}
              className="cohost-pin absolute z-20 flex flex-col items-center group rounded-full focus-visible:ring-2 focus-visible:ring-light-primary"
              aria-label={`Your pin in ${spot.label}`}
            >
              <span className="w-11 h-11 md:w-12 md:h-12 rounded-full p-0.5 bg-light-primary shadow-md ring-2 ring-light-surface-container-lowest overflow-hidden transition-transform group-hover:scale-105">
                <img
                  src={IMAGES.treehut}
                  alt="Your Treehut"
                  className="w-full h-full object-cover rounded-full"
                />
              </span>
              <span className="mt-0.5 md:mt-1 px-gutter-sm py-0.5 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm shadow-sm whitespace-nowrap">
                You
                <span className="hidden md:inline"> · {spot.label}</span>
              </span>
            </button>

            {/* Friend pins */}
            {CO_HOSTS.map((m) => (
              <button
                key={m.id}
                type="button"
                style={{ left: `${m.pin.left}%`, top: `${m.pin.top}%` }}
                onClick={() => setSelected({ kind: 'cohost', member: m })}
                className={`${
                  m.float === 'pin' ? 'cohost-pin' : 'cohost-pin-delayed'
                } absolute z-10 flex flex-col items-center group rounded-full focus-visible:ring-2 focus-visible:ring-light-primary`}
                aria-label={`${m.name} in ${m.city}`}
              >
                <span
                  className={`w-10 h-10 md:w-11 md:h-11 rounded-full p-0.5 bg-light-surface-container-lowest shadow-md ring-2 ${m.ring} overflow-hidden transition-transform group-hover:scale-110`}
                >
                  <img
                    src={m.img}
                    alt={`${m.name}'s ${m.house}`}
                    className="w-full h-full object-cover rounded-full"
                  />
                </span>
                <span className="mt-0.5 md:mt-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm shadow-sm whitespace-nowrap">
                  {m.name}
                  <span className="hidden md:inline"> · {localTimeIn(m.timeZone, now)}</span>
                </span>
              </button>
            ))}
          </div>

          {/* Quick co-host strip (desktop only) */}
          <div className="hidden md:grid grid-cols-3 gap-gutter-sm">
            {CO_HOSTS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelected({ kind: 'cohost', member: m })}
                className={`rounded-xl p-gutter-sm flex items-center gap-gutter-sm text-left ${
                  isSelected(m.id)
                    ? 'bg-light-surface-container-lowest border border-light-primary shadow-sm'
                    : 'bg-light-surface-container-low border border-light-outline-variant/60'
                }`}
              >
                <img
                  src={m.img}
                  alt={m.name}
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
                <span className="min-w-0">
                  <span className="block font-body text-label-sm text-light-on-surface truncate">
                    {m.name}
                  </span>
                  <span
                    className={`block font-mono text-mono-sm tabular-nums truncate ${
                      isSelected(m.id) ? 'text-light-tertiary' : 'text-light-on-surface-variant'
                    }`}
                  >
                    {m.city} · {hourDiffFrom(spot.timeZone, m.timeZone, now)}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Co-host standby: an overbooked co-host's guest for the open slot */}
        {mode === 'visit' && referral && (
          <article
            className="rounded-xl bg-light-surface-container-lowest border border-light-tertiary/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-sm md:col-start-2 md:row-start-2"
            aria-label="Co-host standby referral"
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
            >
              <Icon name="check_circle" className="text-title-md" />
              <span className="font-body text-label-lg">
                {acceptReferral ? 'Referral accepted' : 'Take them in'}
              </span>
            </Button>
          </article>
        )}

        {/* Focused friend postcard (right column; compact strip on mobile) */}
        <article
          className={`rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 p-gutter-sm md:p-gutter-lg shadow-sm flex items-center md:flex-col md:items-stretch gap-gutter-sm md:gap-gutter-md md:col-start-2 ${postcardRow}`}
        >
          <div className="flex items-center gap-gutter-md">
            {selected.kind === 'cohost' ? (
              <img
                src={selected.member.img}
                alt={`${selected.member.name}'s ${selected.member.house}`}
                className="w-11 h-11 md:w-20 md:h-20 rounded-lg md:rounded-xl object-cover shrink-0 border border-light-outline-variant/40"
              />
            ) : (
              <img
                src={IMAGES.treehut}
                alt="Your Treehut"
                className="w-11 h-11 md:w-20 md:h-20 rounded-lg md:rounded-xl object-cover shrink-0 border border-light-outline-variant/40"
              />
            )}
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="flex items-center md:justify-between gap-gutter-xs">
                <h2 className="font-body text-title-md md:text-title-lg text-light-on-surface truncate">
                  {selected.kind === 'cohost'
                    ? `${selected.member.name} · ${selected.member.city}`
                    : `${playerName} · ${spot.label}`}
                </h2>
                <span className="font-mono text-mono-sm text-light-tertiary tabular-nums shrink-0">
                  {selected.kind === 'cohost'
                    ? `${localTimeIn(selected.member.timeZone, now)} · ${hourDiffFrom(spot.timeZone, selected.member.timeZone, now)}`
                    : `${localTimeIn(spot.timeZone, now)} · Local`}
                </span>
              </div>
              {selected.kind === 'cohost' ? (
                (() => {
                  const m = selected.member;
                  const status = waves.has(m.id) ? 'Saw your wave! Lantern glowing' : m.status;
                  const dist = `${formatDistance(
                    distanceKm(spot.lat, spot.lon, m.lat, m.lon)
                  )} away · ${m.house}`;
                  return (
                    <>
                      {/* Mobile: status and distance share one truncated line */}
                      <p className="md:hidden font-body text-body-sm text-light-on-surface-variant truncate">
                        {`${status.split(' · ')[0]} · ${dist.split(' · ')[0]}`}
                      </p>
                      <p className="hidden md:block font-body text-body-sm text-light-on-surface-variant">
                        {status}
                      </p>
                      <p className="hidden md:block font-mono text-mono-sm text-light-secondary tabular-nums">
                        {dist}
                      </p>
                    </>
                  );
                })()
              ) : (
                <>
                  <p className="md:hidden font-body text-body-sm text-light-on-surface-variant truncate">
                    {`Home base · You are here`}
                  </p>
                  <p className="hidden md:block font-body text-body-sm text-light-on-surface-variant">
                    Home base · Lantern ready
                  </p>
                  <p className="hidden md:block font-mono text-mono-sm text-light-secondary tabular-nums">
                    {`You are here · ${feel.label}`}
                  </p>
                </>
              )}
            </div>
          </div>

          {selected.kind === 'cohost' && (
            <button
              type="button"
              onClick={() => toggleWave(selected.member.id)}
              className={`shrink-0 md:shrink md:w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full font-body text-label-sm md:shadow-sm transition-colors ${
                waves.has(selected.member.id)
                  ? 'bg-success text-light-on-primary'
                  : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-primary hover:text-light-on-primary'
              }`}
            >
              <Icon name="waving_hand" className="text-base" />
              <span className="md:hidden">
                {waves.has(selected.member.id) ? 'Waved!' : 'Wave'}
              </span>
              <span className="hidden md:inline">
                {waves.has(selected.member.id)
                  ? `Waved to ${selected.member.name}!`
                  : `Send a wave to ${selected.member.name}`}
              </span>
            </button>
          )}
        </article>

        {/* Home base, neighborhood feel & unlocks (right column) */}
        <article
          className={`rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm md:col-start-2 ${baseRow}`}
          aria-label="Your local spot"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-body text-title-md text-light-on-surface">Your home base</h2>
            <div className="flex items-center gap-gutter-xs">
              <select
                aria-label="Home base city"
                value={spot.label}
                onChange={(e) => {
                  const city = HOME_BASE_CITIES.find((c) => c.label === e.target.value);
                  if (city) setSpot(city);
                }}
                className="rounded-full bg-light-surface-container-low border border-light-outline-variant/60 pl-gutter-md pr-gutter-xl py-1 font-body text-label-sm text-light-on-surface focus:ring-2 focus:ring-light-primary focus:border-light-primary"
              >
                {!HOME_BASE_CITIES.some((c) => c.label === spot.label) && (
                  <option value={spot.label}>{spot.label}</option>
                )}
                {HOME_BASE_CITIES.map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Use my location"
                onClick={useGps}
                disabled={locating}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-low border border-light-outline-variant/60 text-light-tertiary hover:bg-light-tertiary hover:text-light-on-tertiary transition-colors"
              >
                <Icon name="my_location" className="text-base" />
              </button>
            </div>
          </div>

          {locating && (
            <p className="font-body text-body-sm text-light-tertiary">Finding your spot…</p>
          )}

          <div className="flex items-baseline justify-between gap-gutter-xs pt-gutter-xs md:pt-gutter-sm border-t border-light-outline-variant/40">
            <span className="font-body text-label-sm text-light-on-surface">
              Neighborhood feel
            </span>
            <span className="font-mono text-mono-sm text-light-tertiary tabular-nums">
              {`Noise ${feel.noise}/10 · Amen ${feel.amenities}/10`}
            </span>
          </div>

          <div className="flex flex-wrap gap-gutter-xs">
            {FEEL_PRESETS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onSetLocation(f.id)}
                aria-pressed={location === f.id}
                className={`px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full font-body text-label-sm ${
                  location === f.id
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-light-surface-container-high text-light-on-surface'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <p className="flex flex-wrap items-center gap-gutter-xs pt-gutter-xs font-body text-body-sm text-light-on-surface-variant">
            <span>
              <span className="md:hidden">Unlocks:</span>
              <span className="hidden md:inline">Local spot unlocks:</span>
            </span>
            {unlocked.map((id, i) => (
              <Fragment key={id}>
                {i > 0 && <span aria-hidden="true">·</span>}
                <span className="inline-flex items-center gap-1 text-light-on-surface">
                  <Icon
                    name={UNLOCK_META[id]?.icon ?? 'cottage'}
                    className={`text-sm ${UNLOCK_META[id]?.color ?? 'text-light-primary'}`}
                  />
                  {UNLOCK_META[id]?.label ?? id}
                </span>
              </Fragment>
            ))}
          </p>
        </article>

        {/* Primary CTA (right column bottom) */}
        <div className={`md:col-start-2 ${ctaRow}`}>
          {mode === 'onboarding' ? (
            <button
              type="button"
              onClick={onPlace}
              className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary shadow-md hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span className="font-body text-label-lg">Place my guesthouse</span>
              <Icon name="arrow_forward" className="text-title-lg" />
            </button>
          ) : (
            <Button variant="neutral" className="w-full" onClick={onBack}>
              <span className="font-body text-label-lg">Back to your guesthouse</span>
            </Button>
          )}
        </div>
      </main>
    </Page>
  );
}
