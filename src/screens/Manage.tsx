// Manage & grow (design: manage_mobile + manage_desktop). Nightly price,
// suggested actions, more actions, crew challenge, finish day. Two columns
// on desktop, single column on mobile.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { ActionId, DayPreview, GameState } from '../../engine/types';
import { actionCost, canPerformAction } from '../../engine/actions';
import { resolveChallenge } from '../../engine/challenges';
import type { Pending } from './shared';
import { Button, Icon, Page } from '../ui/bits';

const ACTION_ICON: Record<ActionId, string> = {
  clean: 'cleaning_services',
  furnish: 'chair',
  promote: 'campaign',
  soundproof: 'volume_off',
  localPartners: 'storefront',
  upgrade: 'upgrade',
  growth: 'add_home',
};

const ACTION_BLURB: Record<ActionId, string> = {
  clean: 'Fresh linens & cedar polish',
  furnish: 'Cozy chair & soft throws',
  promote: 'Get the word out around town',
  soundproof: 'Fixes recent noise feedback',
  localPartners: 'Tea & pastry deals nearby',
  upgrade: 'Raises home level — growth needs it',
  growth: 'One more bookable guest slot',
};

const ALL_ACTIONS: ActionId[] = ['clean', 'furnish', 'promote', 'soundproof', 'localPartners', 'upgrade', 'growth'];

export function Manage({
  state,
  preview,
  pending,
  setPending,
  houseTitle,
  onBack,
  onFinishDay,
}: {
  state: GameState;
  preview: DayPreview;
  pending: Pending;
  setPending: (p: Pending) => void;
  houseTitle: string;
  onBack: () => void;
  onFinishDay: () => void;
}) {
  const home = state.homes[0];
  const [showMore, setShowMore] = useState(false);
  const sliderMax = Math.max(200, preview.priceHint.max + 20, home.rate + 20);

  const toggleAction = (id: ActionId) => {
    const next = new Set(pending.actions);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPending({ ...pending, actions: next });
  };

  const priceHint =
    pending.rate <= preview.priceHint.sweet
      ? `Guests expect about ${preview.priceHint.max} coins. Friendly price boosts bookings.`
      : pending.rate <= preview.priceHint.max
        ? `Right around what guests expect (about ${preview.priceHint.max} coins).`
        : `Above the ${preview.priceHint.max}-coin expectation — fewer bookings, higher pot per stay.`;

  const openChallenge = state.challenges.find((c) => !c.resolved);

  const challengeOutcome = (response: 'full' | 'patch' | 'ignore') => {
    if (!openChallenge) return null;
    return resolveChallenge(CONFIG, openChallenge, response);
  };

  const selectedSpend = [...pending.actions].reduce(
    (sum, id) => sum + actionCost(CONFIG, id, home),
    0
  );

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Button variant="icon" aria-label="Back to guesthouse" onClick={onBack}>
            <Icon name="arrow_back" />
          </Button>
          <div>
            <span className="font-body text-label-sm text-light-primary">
              {houseTitle} · SuCasa
            </span>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface">
              Manage &amp; grow
            </h1>
          </div>
        </div>
        <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="savings" className="text-base" />
          <span className="font-mono text-mono-sm tabular-nums">{state.pot}</span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-2 md:gap-gutter-xl md:items-start">
        {/* Left: price + suggested */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm">
            <div className="flex items-baseline justify-between">
              <h2 className="font-body text-title-md text-light-on-surface">Nightly price</h2>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                {pending.rate} coins
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={sliderMax}
              value={Math.min(pending.rate, sliderMax)}
              onChange={(e) => setPending({ ...pending, rate: Math.max(0, Number(e.target.value)) })}
              className="w-full accent-light-primary"
              aria-label="Nightly price"
            />
            <p className="font-body text-body-sm text-light-on-surface-variant">{priceHint}</p>
          </section>

          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Suggested for you
            </h2>
            {preview.suggestions.map((id) => (
              <ActionRow
                key={id}
                id={id}
                home={home}
                selected={pending.actions.has(id)}
                highlighted
                onToggle={() => toggleAction(id)}
              />
            ))}
          </section>

          {showMore && (
            <section className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                More actions
              </h2>
              {ALL_ACTIONS.filter(
                (id) => !preview.suggestions.includes(id)
              ).map((id) => (
                <ActionRow
                  key={id}
                  id={id}
                  home={home}
                  selected={pending.actions.has(id)}
                  onToggle={() => toggleAction(id)}
                />
              ))}
            </section>
          )}
        </div>

        {/* Right: more-actions toggle, challenge, finish */}
        <div className="flex flex-col gap-gutter-lg">
          <button
            type="button"
            onClick={() => setShowMore(!showMore)}
            className="flex items-center justify-between rounded-xl bg-light-surface-container-low px-gutter-lg py-gutter-md"
          >
            <span className="font-body text-title-md text-light-on-surface">
              {showMore ? 'Hide more actions' : 'More actions'}
            </span>
            <span className="font-body text-label-sm text-light-primary">
              Decor · House rules
            </span>
          </button>

          {openChallenge ? (
            <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-warning/30 flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-secondary-container text-warning flex items-center justify-center shrink-0">
                  <Icon name="plumbing" />
                </div>
                <div>
                  <span className="font-body text-label-sm text-warning">Crew challenge</span>
                  <h2 className="font-body text-title-md text-light-on-surface">
                    {CONFIG.challenges.table[openChallenge.type].label}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                    Pitch in {CONFIG.challenges.table[openChallenge.type].cost} coins from the
                    shared pot, patch it for half, or let the default timer decide.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <Button
                  variant="primary"
                  onClick={() =>
                    setPending({
                      ...pending,
                      challengeChoices: { ...pending.challengeChoices, [openChallenge.id]: 'full' },
                    })
                  }
                  className={
                    pending.challengeChoices[openChallenge.id] === 'full' ? 'opacity-80' : ''
                  }
                >
                  <span className="font-body text-label-lg">
                    Help ({challengeOutcome('full')?.cost})
                  </span>
                </Button>
                <Button
                  variant="neutral"
                  onClick={() =>
                    setPending({
                      ...pending,
                      challengeChoices: { ...pending.challengeChoices, [openChallenge.id]: 'ignore' },
                    })
                  }
                  className={
                    pending.challengeChoices[openChallenge.id] === 'ignore' ? 'opacity-80' : ''
                  }
                >
                  <span className="font-body text-label-lg">Skip</span>
                </Button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {pending.challengeChoices[openChallenge.id]
                  ? pending.challengeChoices[openChallenge.id] === 'full'
                    ? `Sending ${challengeOutcome('full')?.cost} coins from the shared pot when the day ends.`
                    : 'Skipped for today—Maya or the default timer will cover it.'
                  : `Unanswered challenges resolve with the group default after ${CONFIG.challenges.windowDays} days.`}
              </p>
            </section>
          ) : (
            <section className="rounded-xl bg-light-surface-container-low px-gutter-lg py-gutter-md">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No crew challenges today—a quiet week in {state.groupName}.
              </p>
            </section>
          )}

          <div className="rounded-xl bg-light-surface-container p-gutter-md flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Selected actions and challenge costs are paid when the day ends, plus{' '}
              {CONFIG.groups[home.group].upkeepPerDay} coins daily upkeep.
            </span>
            <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
              {selectedSpend}
            </span>
          </div>

          <Button variant="primary" size="lg" className="w-full" onClick={onFinishDay}>
            <span className="font-body text-label-lg">Finish day</span>
          </Button>
        </div>
      </main>
    </Page>
  );
}

function ActionRow({
  id,
  home,
  selected,
  highlighted = false,
  onToggle,
}: {
  id: ActionId;
  home: GameState['homes'][number];
  selected: boolean;
  highlighted?: boolean;
  onToggle: () => void;
}) {
  const cost = actionCost(CONFIG, id, home);
  const check = canPerformAction(CONFIG, home, id);
  const afford = cost > 0;

  return (
    <article
      className={`rounded-xl bg-light-surface-container-lowest p-gutter-md flex items-center justify-between gap-gutter-md ${
        highlighted && selected ? 'border border-light-primary/30' : 'border border-light-outline-variant/40'
      }`}
    >
      <div className="flex items-center gap-gutter-md">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            selected
              ? 'bg-light-secondary-container text-light-on-secondary-container'
              : 'bg-light-surface-container-high text-light-on-surface'
          }`}
        >
          <Icon name={ACTION_ICON[id]} />
        </div>
        <div>
          <h3 className="font-body text-title-md text-light-on-surface">
            {id === 'growth'
              ? CONFIG.groups[home.group].growth.label
              : CONFIG.actions[id].label}
            {id === 'upgrade' ? ` to Lv. ${home.level + 1}` : ''}
            {id === 'growth' ? ` (${home.rooms + 1}. slot)` : ''}
          </h3>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {check.ok
              ? id === 'growth'
                ? CONFIG.groups[home.group].growth.effect
                : ACTION_BLURB[id]
              : check.reason}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={!check.ok || !afford}
        onClick={onToggle}
        aria-pressed={selected}
        className={`px-gutter-md py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums shrink-0 transition-colors duration-state-change ${
          selected
            ? 'bg-light-surface-container-low text-success'
            : 'bg-light-primary text-light-on-primary disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant'
        }`}
      >
        {selected ? 'Done' : cost}
      </button>
    </article>
  );
}
