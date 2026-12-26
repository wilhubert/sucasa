// First day (design: first_day_mobile + first_day_desktop). Welcome screen
// right after choosing a starter guesthouse: the property preview on the
// left, the co-host welcome note and the host playbook (rules & strategies)
// beside it — the note and playbook are shown inline here, not as popups.
// The "Open your doors" CTA is the only engine interaction: it calls
// onDone(rate).

import type { GameState } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import { CO_HOSTS } from '../cohosts';

export function FirstDay({
  state,
  playerName,
  houseTitle,
  houseImage,
  onDone,
}: {
  state: GameState;
  playerName: string;
  houseTitle: string;
  houseImage: string;
  onDone: (rate: number) => void;
}) {
  const home = state.homes[0];
  const slots = home.rooms + 1;

  // The two co-hosts who welcome you into BAMs Hotels on day one.
  const maya = CO_HOSTS.find((c) => c.id === 'maya')!;
  const mateo = CO_HOSTS.find((c) => c.id === 'mateo')!;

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
        {/* Left (desktop): property preview */}
        <section aria-label="Property preview" className="flex flex-col gap-gutter-md">
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-md border border-light-outline-variant/40">
            <img src={houseImage} alt={`${houseTitle} BnB`} className="w-full h-full object-cover" />
            <div className="absolute bottom-gutter-sm left-gutter-sm md:bottom-gutter-md md:left-gutter-md px-gutter-md py-gutter-xs rounded-full bg-light-inverse-surface/90 text-light-inverse-on-surface">
              <span className="font-body text-label-sm">
                {playerName} · {houseTitle} · {slots} guest slot{slots === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </section>

        {/* Right (desktop): co-host note, host playbook and primary CTA */}
        <section className="flex flex-col gap-gutter-md">
          {/* Note from Maya & Mateo */}
          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="flex -space-x-2 shrink-0">
                <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                  {maya.name[0]}
                </span>
                <span className="w-8 h-8 rounded-full bg-light-tertiary-container text-light-on-tertiary-container border-2 border-light-surface-container-lowest flex items-center justify-center font-body text-label-sm font-bold">
                  {mateo.name[0]}
                </span>
              </div>
              <div className="min-w-0">
                <h2 className="font-body text-title-md text-light-on-surface">
                  Note from {maya.name} &amp; {mateo.name}
                </h2>
                <p className="font-body text-label-sm text-light-secondary">
                  BAMs Hotels co-hosts
                </p>
              </div>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              Welcome to the group, {playerName}! Your {houseTitle} is parked and ready. Whenever
              you’re ready, open your doors — your first guests are already lining up.
            </p>
          </article>

          {/* Rules & strategies (host playbook) */}
          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
                <Icon name="menu_book" className="text-base text-light-on-secondary-container" />
              </span>
              <div className="min-w-0">
                <h2 className="font-body text-title-md text-light-on-surface">
                  Rules &amp; strategies
                </h2>
                <p className="font-body text-label-sm text-light-secondary">Host playbook</p>
              </div>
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
                  Turning away costs fame—pass travelers to {maya.name} or {mateo.name} when their
                  home fits better (+1 assist, 0 fame cost).
                </p>
              </li>
              <li className="flex items-start gap-gutter-xs">
                <Icon name="auto_awesome" className="text-base text-light-primary shrink-0 mt-0.5" />
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  <strong className="text-light-on-surface">Reinvest in your home:</strong> Happy
                  stays earn $ and ratings to unlock new guest slots and rarer travelers.
                </p>
              </li>
            </ul>
          </article>

          <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
            <Button variant="primary" size="lg" className="w-full" onClick={() => onDone(home.rate)}>
              <span className="font-body text-label-lg">Open your doors</span>
            </Button>
          </div>
        </section>
      </main>
    </Page>
  );
}
