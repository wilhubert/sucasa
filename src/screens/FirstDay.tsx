// First day (design: first_day_mobile + first_day_desktop). Guided three-step
// opening: set your opening price, welcome your first guest (accept / pass to
// a co-host / turn away) and send your opening postcard. The co-host note and
// host playbook open as pop-up feature tips on arrival (note first, then the
// playbook); the tiles re-open them. The "Open your doors" CTA is the only
// engine interaction: it calls onDone(rate).

import { useState } from 'react';
import type { DayPreview, GameState } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import { CO_HOSTS } from '../cohosts';
import { archetypeLabelOf, guestById } from '../data/guests';

type GuestStep = 'idle' | 'accepted' | 'passed' | 'turned';

export function FirstDay({
  state,
  preview,
  playerName,
  houseTitle,
  houseImage,
  onDone,
}: {
  state: GameState;
  preview: DayPreview;
  playerName: string;
  houseTitle: string;
  houseImage: string;
  onDone: (rate: number) => void;
}) {
  const home = state.homes[0];
  const [rate, setRate] = useState(home.rate);
  const [guestStep, setGuestStep] = useState<GuestStep>('idle');
  const [passedTo, setPassedTo] = useState('');
  const [postcardSent, setPostcardSent] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  // Feature tips open on arrival: the co-host note first, then the playbook.
  const [infoOpen, setInfoOpen] = useState<'note' | 'rules' | null>('note');

  const checkIn = preview.arrivals.find((a) => a.fits && !a.cancelled) ?? preview.arrivals[0];
  const checkInPersona = guestById(checkIn?.personaId);
  const slots = home.rooms + 1;

  // The two co-hosts who welcome you into BAMs Hotels on day one.
  const maya = CO_HOSTS.find((c) => c.id === 'maya')!;
  const mateo = CO_HOSTS.find((c) => c.id === 'mateo')!;

  const done = 1 + (guestStep !== 'idle' ? 1 : 0) + (postcardSent ? 1 : 0);

  // Step 2 card styling + copy per guest decision (mirrors the design demo).
  const guestCardClass =
    guestStep === 'accepted'
      ? 'rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border border-success/50 flex flex-col gap-gutter-sm transition-colors'
      : guestStep === 'turned'
        ? 'rounded-xl bg-light-surface-container-low opacity-85 p-gutter-md md:p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm transition-colors'
        : 'rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm transition-colors';
  const guestBadgeClass =
    guestStep === 'accepted'
      ? 'w-6 h-6 rounded-full bg-success text-light-on-primary flex items-center justify-center font-body text-label-sm font-bold shrink-0'
      : guestStep === 'passed'
        ? 'w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-body text-label-sm font-bold shrink-0'
        : 'w-6 h-6 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-body text-label-sm font-bold shrink-0';
  const guestBadgeText = guestStep === 'accepted' || guestStep === 'passed' ? '✓' : '2';
  const guestSub =
    guestStep === 'accepted'
      ? 'Welcomed for tonight · First review incoming'
      : guestStep === 'passed'
        ? `Passed to ${passedTo}’s queue (+1 co-host assist)`
        : guestStep === 'turned'
          ? 'Turned away (0 fame cost on Day 1)'
          : checkInPersona
            ? `${archetypeLabelOf(checkInPersona)} · ${checkInPersona.stayNights} night${
                checkInPersona.stayNights === 1 ? '' : 's'
              } · “Excited to be your first guest!”`
            : '';
  const guestSubClass =
    guestStep === 'accepted'
      ? 'font-body text-body-sm text-success text-pretty md:truncate'
      : guestStep === 'passed'
        ? 'font-body text-body-sm text-light-primary text-pretty md:truncate'
        : 'font-body text-body-sm text-light-on-surface-variant text-pretty md:truncate';
  const guestStatus =
    guestStep === 'accepted'
      ? 'Ready'
      : guestStep === 'passed'
        ? 'Passed'
        : guestStep === 'turned'
          ? 'Turned away'
          : '1st request';
  const guestStatusClass =
    guestStep === 'accepted'
      ? 'font-body text-label-sm text-success'
      : guestStep === 'passed'
        ? 'font-body text-label-sm text-light-primary'
        : 'font-body text-label-sm text-light-on-surface-variant';
  const acceptLabel = guestStep === 'accepted' ? 'Accepted' : 'Accept';
  const turnLabel = guestStep === 'passed' || guestStep === 'turned' ? 'Undo' : 'Turn away';

  const acceptBtn = (
    <button
      type="button"
      onClick={() => setGuestStep(guestStep === 'accepted' ? 'idle' : 'accepted')}
      className="w-full px-gutter-md py-1.5 rounded-full border border-light-primary/20 bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors"
    >
      {acceptLabel}
    </button>
  );
  const turnBtn = (
    <button
      type="button"
      onClick={() => {
        if (guestStep === 'passed' || guestStep === 'turned') setGuestStep('idle');
        else setModalOpen(true);
      }}
      className="w-full px-gutter-md py-1.5 rounded-full bg-light-surface-container-low hover:bg-light-surface-container-high md:bg-transparent md:hover:bg-light-surface-container-low text-light-on-surface-variant font-body text-label-sm hover:text-light-on-surface transition-colors"
    >
      {turnLabel}
    </button>
  );

  const passTo = (coHostName: string) => {
    setPassedTo(coHostName);
    setGuestStep('passed');
    setModalOpen(false);
  };

  return (
    <Page maxW="md:max-w-md lg:max-w-6xl">
      <header className="flex items-start justify-between gap-gutter-sm md:items-center md:gap-0">
        <div className="min-w-0">
          <span className="font-body text-label-sm text-light-primary">
            Day 1 · SuCasa · <span className="text-light-secondary font-bold">BAMs Hotels</span>
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
            Welcome to your first guesthouse
          </h1>
        </div>
        <span className="px-gutter-md md:px-gutter-lg py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm md:text-label-lg shrink-0 mt-1">
          Opening day · Lv. {home.level}
        </span>
      </header>

      <main className="flex flex-col gap-gutter-md lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-gutter-xl lg:items-start">
        {/* Left (desktop): property preview + welcome note + host playbook */}
        <section className="flex flex-col gap-gutter-md">
          {/* Property preview */}
          <div className="relative w-full aspect-[4/3] md:h-52 rounded-xl overflow-hidden shadow-md border border-light-outline-variant/40">
            <img src={houseImage} alt={`${houseTitle} BnB`} className="w-full h-full object-cover" />
            <div className="absolute bottom-gutter-sm left-gutter-sm md:bottom-gutter-md md:left-gutter-md px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface">
              <span className="font-body text-label-sm">
                {playerName} · {houseTitle} · {slots} guest slot{slots === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          {/* Note from Maya & Mateo (opens a popup with the full note) */}
          <button
            type="button"
            onClick={() => setInfoOpen('note')}
            className="rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-sm border border-light-outline-variant/40 flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-low transition-colors"
          >
            <div className="flex -space-x-2 shrink-0">
              <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                {maya.name[0]}
              </span>
              <span className="w-8 h-8 rounded-full bg-light-tertiary-container text-light-on-tertiary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                {mateo.name[0]}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-body text-title-md text-light-on-surface truncate">
                Note from {maya.name} &amp; {mateo.name}
              </h2>
              <p className="font-body text-label-sm text-light-secondary truncate">
                BAMs Hotels co-hosts · tap to read
              </p>
            </div>
            <Icon name="chevron_right" className="text-light-primary shrink-0" />
          </button>

          {/* Rules & strategies (opens a popup with the host playbook) */}
          <button
            type="button"
            onClick={() => setInfoOpen('rules')}
            className="rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-sm border border-light-outline-variant/40 flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-low transition-colors"
          >
            <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <Icon name="menu_book" className="text-base text-light-on-secondary-container" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-body text-title-md text-light-on-surface truncate">
                Rules &amp; strategies
              </h2>
              <p className="font-body text-label-sm text-light-secondary truncate">
                Host playbook · tap to read
              </p>
            </div>
            <Icon name="chevron_right" className="text-light-primary shrink-0" />
          </button>
        </section>

        {/* Right (desktop): your first three steps + primary CTA */}
        <section className="flex flex-col gap-gutter-md">
          <section
            aria-label="Your first three steps"
            className="flex flex-col gap-gutter-sm pt-gutter-xs lg:contents"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Your first three steps
              </h2>
              <span className="font-body text-label-sm text-light-primary">
                {done === 3 ? 'All 3 steps ready' : `${done} of 3 ready`}
              </span>
            </div>

            {/* Step 1: Set opening price */}
            <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border border-light-primary/30 flex flex-col gap-gutter-sm">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-body text-label-sm font-bold shrink-0">
                    1
                  </span>
                  <h3 className="font-body text-title-md text-light-on-surface">
                    Set your opening price
                  </h3>
                </div>
                <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                  {`$${rate} / night`}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                Friendly opening rates help new homes book fast. Guests expect about $
                {preview.priceHint.max}.
              </p>
              <input
                type="range"
                min={40}
                max={Math.max(120, preview.priceHint.max + 20)}
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-light-primary"
                aria-label="Nightly price"
              />
            </article>

            {/* Step 2: Welcome your first guest */}
            {checkIn && checkInPersona && (
              <article className={guestCardClass}>
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <span className={guestBadgeClass}>{guestBadgeText}</span>
                    <h3 className="font-body text-title-md text-light-on-surface">
                      Welcome your first guest
                    </h3>
                  </div>
                  <span className={guestStatusClass}>{guestStatus}</span>
                </div>

                <div className="flex items-center justify-between gap-gutter-md pt-1">
                  <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
                    <img
                      src={checkInPersona.avatar}
                      alt={checkInPersona.name}
                      className="w-11 h-11 rounded-full object-cover ring-2 ring-light-outline-variant/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-body text-title-md text-light-on-surface md:truncate">
                        {checkInPersona.name}
                      </h4>
                      <p className={guestSubClass}>{guestSub}</p>
                    </div>
                  </div>
                  <div className="hidden md:flex flex-col gap-1.5 shrink-0 w-32">
                    {acceptBtn}
                    {turnBtn}
                  </div>
                </div>

                <div className="md:hidden grid grid-cols-2 gap-gutter-xs pt-1">
                  {acceptBtn}
                  {turnBtn}
                </div>
              </article>
            )}

            {/* Step 3: Send opening postcard */}
            <article
              className={`rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border ${
                postcardSent ? 'border-success/50' : 'border-light-outline-variant/40'
              } flex flex-col gap-gutter-sm md:flex-row md:items-center md:justify-between md:gap-gutter-md transition-colors`}
            >
              <div className="flex items-start gap-gutter-xs min-w-0">
                <span
                  className={
                    postcardSent
                      ? 'w-6 h-6 rounded-full bg-success text-light-on-primary flex items-center justify-center font-body text-label-sm font-bold shrink-0 mt-0.5'
                      : 'w-6 h-6 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-body text-label-sm font-bold shrink-0 mt-0.5'
                  }
                >
                  {postcardSent ? '✓' : '3'}
                </span>
                <div className="min-w-0">
                  <h3 className="font-body text-title-md text-light-on-surface">
                    Send opening postcard
                  </h3>
                  <p
                    className={`${
                      postcardSent
                        ? 'font-body text-body-sm text-success text-pretty md:truncate'
                        : 'font-body text-body-sm text-light-on-surface-variant text-pretty md:truncate'
                    }`}
                  >
                    {postcardSent
                      ? `Sent to ${maya.name} & ${mateo.name} in BAMs Hotels!`
                      : `“${houseTitle} is open in BAMs Hotels! Come visit anytime.”`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPostcardSent(!postcardSent)}
                className="w-full md:w-32 md:shrink-0 px-gutter-md py-1.5 rounded-full border border-light-primary/20 bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors"
              >
                {postcardSent ? 'Sent ✓' : 'Send hello'}
              </button>
            </article>
          </section>

          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <Button variant="primary" size="lg" className="w-full" onClick={() => onDone(rate)}>
              <span className="font-body text-label-lg">Open your doors</span>
            </Button>
          </div>
        </section>
      </main>

      {/* Note from co-hosts / Host playbook popup */}
      {infoOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInfoOpen(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="first-day-info-title"
            className="bg-light-surface-container-lowest rounded-2xl border border-light-outline-variant/60 shadow-xl max-w-sm md:max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            {infoOpen === 'note' ? (
              <>
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <div className="flex -space-x-2 shrink-0">
                      <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                        {maya.name[0]}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-light-tertiary-container text-light-on-tertiary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                        {mateo.name[0]}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3
                        id="first-day-info-title"
                        className="font-body text-title-md text-light-on-surface truncate"
                      >
                        Note from {maya.name} &amp; {mateo.name}
                      </h3>
                      <p className="font-body text-label-sm text-light-secondary">
                        BAMs Hotels co-hosts
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setInfoOpen(null)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container transition-colors shrink-0"
                  >
                    <Icon name="close" className="text-[20px]" />
                  </button>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  Welcome to the group, {playerName}! Your {houseTitle} is parked and ready. Finish
                  these three quick steps to set your opening rate, greet your first guest, and let
                  your co-hosts know you’re open.
                </p>
                <div className="flex justify-end pt-gutter-xs border-t border-light-outline-variant/40">
                  <button
                    type="button"
                    onClick={() => setInfoOpen('rules')}
                    className="px-gutter-md py-1.5 rounded-full border border-light-primary/20 bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors"
                  >
                    Next: Rules &amp; strategies
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <h3
                      id="first-day-info-title"
                      className="font-body text-title-md text-light-on-surface"
                    >
                      Rules &amp; strategies
                    </h3>
                    <p className="font-body text-label-sm text-light-secondary">Host playbook</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setInfoOpen(null)}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container transition-colors shrink-0"
                  >
                    <Icon name="close" className="text-[20px]" />
                  </button>
                </div>
                <ul className="flex flex-col gap-gutter-sm">
                  <li className="flex items-start gap-gutter-xs">
                    <Icon name="payments" className="text-base text-light-primary shrink-0 mt-0.5" />
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      <strong className="text-light-on-surface">Price for momentum:</strong> Lower
                      opening rates fill your slot fast; raise your price once your reviews climb.
                    </p>
                  </li>
                  <li className="flex items-start gap-gutter-xs">
                    <Icon name="swap_horiz" className="text-base text-light-primary shrink-0 mt-0.5" />
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      <strong className="text-light-on-surface">Pass misfits to co-hosts:</strong>{' '}
                      Turning away costs fame—pass travelers to {maya.name} or {mateo.name} when
                      their home fits better (+1 assist, 0 fame cost).
                    </p>
                  </li>
                  <li className="flex items-start gap-gutter-xs">
                    <Icon name="auto_awesome" className="text-base text-light-primary shrink-0 mt-0.5" />
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      <strong className="text-light-on-surface">Reinvest in your home:</strong>{' '}
                      Happy stays earn $ and ratings to unlock new guest slots and rarer travelers.
                    </p>
                  </li>
                </ul>
                <div className="flex justify-end pt-gutter-xs border-t border-light-outline-variant/40">
                  <button
                    type="button"
                    onClick={() => setInfoOpen(null)}
                    className="px-gutter-md py-1.5 rounded-full border border-light-primary/20 bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm hover:bg-light-primary hover:text-light-on-primary transition-colors"
                  >
                    Got it
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Turn away / Pass along popup */}
      {modalOpen && checkIn && checkInPersona && (
        <div
          className="fixed inset-0 z-50 bg-light-on-surface/40 backdrop-blur-[2px] flex items-center justify-center p-gutter-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="first-day-turnaway-title"
            className="bg-light-surface-container-lowest rounded-2xl border border-light-outline-variant/60 shadow-xl max-w-sm md:max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md"
          >
            <div className="flex items-start justify-between gap-gutter-sm md:gap-gutter-md">
              <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
                <img
                  src={checkInPersona.avatar}
                  alt={checkInPersona.name}
                  className="w-11 h-11 md:w-12 md:h-12 rounded-full object-cover ring-2 ring-light-outline-variant/40 shrink-0"
                />
                <div className="min-w-0">
                  <h3
                    id="first-day-turnaway-title"
                    className="font-headline text-headline-md text-light-on-surface truncate"
                  >
                    Turn away {checkInPersona.name}?
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    Pass them to a{' '}
                    <span className="text-light-secondary font-bold">BAMs Hotels</span> co-host or
                    turn away.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container transition-colors shrink-0"
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <p className="font-body text-label-sm text-light-on-surface-variant">
                Pass along to a co-host (+1 assist · 0 fame cost)
              </p>
              <div className="grid grid-cols-2 gap-gutter-sm">
                {[maya, mateo].map((coHost) => (
                  <button
                    key={coHost.id}
                    type="button"
                    onClick={() => passTo(coHost.name)}
                    className="rounded-xl border border-light-primary/30 bg-light-secondary-container/40 hover:bg-light-secondary-container p-gutter-md text-left transition-colors"
                  >
                    <div className="font-body text-title-md text-light-on-secondary-container">
                      Pass to {coHost.name}
                    </div>
                    <div className="font-body text-label-sm text-light-on-surface-variant">
                      {coHost.house} · 1 slot
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/40">
              <button
                type="button"
                onClick={() => {
                  setGuestStep('turned');
                  setModalOpen(false);
                }}
                className="px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-high transition-colors"
              >
                Turn away without passing
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-gutter-md py-gutter-xs md:py-gutter-sm rounded-full text-light-on-surface-variant font-body text-label-sm hover:bg-light-surface-container transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </Page>
  );
}
