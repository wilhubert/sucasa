// Manage & grow (design: manage_mobile + manage_desktop). Nightly price,
// suggested actions, more actions, co-host challenge, finish day. Two columns
// on desktop, single column on mobile.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { ActionId, ChallengeId, DayPreview, GameState } from '../../engine/types';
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
  localPartners: 'Tea & pastry deals — more things to do nearby',
  upgrade: 'Raises home level — growth needs it',
  growth: 'One more bookable guest slot',
};

const ALL_ACTIONS: ActionId[] = ['clean', 'furnish', 'promote', 'soundproof', 'localPartners', 'upgrade', 'growth'];

const CHALLENGE_BLURB: Record<ChallengeId, string> = {
  burstPipe:
    'A pipe burst in one of your co-hosts\' houses. The shared pot can fund a proper repair — or just a quick patch.',
  criticVisit:
    'A travel critic is touring the collective this week. A little pot money for sprucing up could earn a glowing write-up.',
  twoCityFestival:
    'A joint festival with the co-hosts from the next town. Chipping in from the pot helps everyone put on a good show.',
};

/** Reward summary of a challenge outcome, in player words. */
function rewardText(outcome: { rewardCoins: number; rewardRating: number }): string {
  const parts: string[] = [];
  if (outcome.rewardCoins > 0) parts.push(`+$${outcome.rewardCoins} back to the pot`);
  if (outcome.rewardRating !== 0) {
    parts.push(
      `${outcome.rewardRating > 0 ? '+' : ''}${outcome.rewardRating.toFixed(1)} on the collective's rating`
    );
  }
  return parts.length > 0 ? parts.join(' and ') : 'no reward';
}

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
      ? `Guests expect about $${preview.priceHint.max}. Friendly price boosts bookings.`
      : pending.rate <= preview.priceHint.max
        ? `Right around what guests expect (about $${preview.priceHint.max}).`
        : `Above the $${preview.priceHint.max} expectation — fewer bookings, higher pot per stay.`;

  const openChallenge = state.challenges.find((c) => !c.resolved);

  const challengeOutcome = (response: 'full' | 'patch' | 'ignore') => {
    if (!openChallenge) return null;
    return resolveChallenge(CONFIG, openChallenge, response);
  };

  const actionSpend = [...pending.actions].reduce(
    (sum, id) => sum + actionCost(CONFIG, id, home),
    0
  );
  // Cost of the player's current answer to the open challenge (ignore = free).
  const chosenChallengeCost = openChallenge
    ? challengeOutcome(pending.challengeChoices[openChallenge.id] ?? 'ignore')?.cost ?? 0
    : 0;
  const amenityIssue = preview.amenityIssue;
  const issueRushCost = amenityIssue && pending.amenityIssue === 'rush' ? amenityIssue.rushRepairCost : 0;
  const selectedSpend = actionSpend + chosenChallengeCost + issueRushCost;
  // Pot left after everything currently selected. Anything costing more than
  // this is muted, so expenses can never push the pot below zero.
  const potLeft = state.pot - selectedSpend;
  // Headroom for a challenge answer, independent of the currently chosen one.
  const challengeHeadroom = state.pot - actionSpend;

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
          <span className="font-mono text-mono-sm tabular-nums">${state.pot}</span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-2 md:gap-gutter-xl md:items-start">
        {/* Left: price + suggested */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm">
            <div className="flex items-baseline justify-between">
              <h2 className="font-body text-title-md text-light-on-surface">Nightly price</h2>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                ${pending.rate}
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
                potLeft={potLeft}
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
                  potLeft={potLeft}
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

          {amenityIssue ? (
            <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-error/40 flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-secondary-container text-error flex items-center justify-center shrink-0">
                  <Icon name="handyman" />
                </div>
                <div>
                  <span className="font-body text-label-sm text-error">Amenity breakdown</span>
                  <h2 className="font-body text-title-md text-light-on-surface">
                    {amenityIssue.label}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                    Every review today takes a {Math.abs(amenityIssue.reviewPenalty)} score hit
                    while it stays broken — critics are especially harsh. Rush the repair solo,
                    or ask a co-host for a supply/repair boost.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <Button
                  variant="primary"
                  disabled={amenityIssue.rushRepairCost > state.pot - actionSpend}
                  onClick={() => setPending({ ...pending, amenityIssue: 'rush' })}
                  className={pending.amenityIssue === 'rush' ? 'opacity-80' : ''}
                >
                  <span className="font-body text-label-sm">
                    Rush repair (${amenityIssue.rushRepairCost})
                  </span>
                </Button>
                <Button
                  variant="neutral"
                  disabled={state.coHostAssists < CONFIG.amenityIssue.coHostFixAssists}
                  onClick={() => setPending({ ...pending, amenityIssue: 'cohost' })}
                  className={pending.amenityIssue === 'cohost' ? 'opacity-80' : ''}
                >
                  <span className="font-body text-label-sm">
                    Ask co-host ({CONFIG.amenityIssue.coHostFixAssists} assist
                    {CONFIG.amenityIssue.coHostFixAssists === 1 ? '' : 's'})
                  </span>
                </Button>
                <Button
                  variant="neutral"
                  onClick={() => setPending({ ...pending, amenityIssue: 'absorb' })}
                  className={pending.amenityIssue === 'absorb' ? 'opacity-80' : ''}
                >
                  <span className="font-body text-label-sm">Take the hit</span>
                </Button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {pending.amenityIssue === 'rush'
                  ? `A co-host dashes over with parts — $${amenityIssue.rushRepairCost} leaves the shared pot when the day ends.`
                  : pending.amenityIssue === 'cohost'
                    ? `A co-host talks a supplier into a rush job — costs ${CONFIG.amenityIssue.coHostFixAssists} co-host assist${CONFIG.amenityIssue.coHostFixAssists === 1 ? '' : 's'} (you have ${state.coHostAssists}).`
                    : pending.amenityIssue === 'absorb'
                      ? `You let it ride — today's reviews take the ${Math.abs(amenityIssue.reviewPenalty)} score hit.`
                      : `No answer yet — doing nothing means taking the review hit.`}
              </p>
            </section>
          ) : null}

          {openChallenge ? (
            <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-warning/30 flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-secondary-container text-warning flex items-center justify-center shrink-0">
                  <Icon name="plumbing" />
                </div>
                <div>
                  <span className="font-body text-label-sm text-warning">Co-host challenge</span>
                  <h2 className="font-body text-title-md text-light-on-surface">
                    {CONFIG.challenges.table[openChallenge.type].label}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                    {CHALLENGE_BLURB[openChallenge.type]}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-gutter-xs rounded-lg bg-light-surface-container-low p-gutter-md">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  What each answer does
                </span>
                <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface-variant">
                  <li>
                    <span className="text-light-on-surface">Help fully (${challengeOutcome('full')?.cost})</span>{' '}
                    — the pot pays the full repair, your co-hosts get the full reward ({rewardText(challengeOutcome('full')!)}).
                  </li>
                  <li>
                    <span className="text-light-on-surface">Patch (${challengeOutcome('patch')?.cost})</span>{' '}
                    — half the cost, half the reward ({rewardText(challengeOutcome('patch')!)}).
                  </li>
                  <li>
                    <span className="text-light-on-surface">Skip</span> — free, but the collective's
                    rating takes a small hit ({challengeOutcome('ignore')?.rewardRating}).
                  </li>
                </ul>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Answer by day {openChallenge.deadlineDay} — after that your co-hosts patch it by
                  default.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-gutter-sm">
                <Button
                  variant="primary"
                  disabled={(challengeOutcome('full')?.cost ?? 0) > challengeHeadroom}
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
                  <span className="font-body text-label-sm">
                    Help (${challengeOutcome('full')?.cost})
                  </span>
                </Button>
                <Button
                  variant="neutral"
                  disabled={(challengeOutcome('patch')?.cost ?? 0) > challengeHeadroom}
                  onClick={() =>
                    setPending({
                      ...pending,
                      challengeChoices: { ...pending.challengeChoices, [openChallenge.id]: 'patch' },
                    })
                  }
                  className={
                    pending.challengeChoices[openChallenge.id] === 'patch' ? 'opacity-80' : ''
                  }
                >
                  <span className="font-body text-label-sm">
                    Patch (${challengeOutcome('patch')?.cost})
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
                  <span className="font-body text-label-sm">Skip</span>
                </Button>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {pending.challengeChoices[openChallenge.id]
                  ? pending.challengeChoices[openChallenge.id] === 'full'
                    ? `Full fix: $${challengeOutcome('full')?.cost} leaves the shared pot when the day ends.`
                    : pending.challengeChoices[openChallenge.id] === 'patch'
                      ? `Quick patch: $${challengeOutcome('patch')?.cost} leaves the shared pot when the day ends.`
                      : `Skipping it — free, but the collective's rating takes a ${challengeOutcome('ignore')?.rewardRating} hit.`
                  : `No answer yet — costs and rewards above apply when the day ends.`}
              </p>
            </section>
          ) : (
            <section className="rounded-xl bg-light-surface-container-low px-gutter-lg py-gutter-md">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No co-host challenges today—a quiet week in {state.groupName}.
              </p>
            </section>
          )}

          <div className="rounded-xl bg-light-surface-container p-gutter-md flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Selected actions and challenge costs are paid when the day ends, plus{' '}
              ${CONFIG.groups[home.group].upkeepPerDay} daily upkeep.
            </span>
            <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
              ${selectedSpend} · ${Math.max(0, potLeft)} left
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
  potLeft,
  onToggle,
}: {
  id: ActionId;
  home: GameState['homes'][number];
  selected: boolean;
  highlighted?: boolean;
  /** Pot left after the currently selected expenses. */
  potLeft: number;
  onToggle: () => void;
}) {
  const cost = actionCost(CONFIG, id, home);
  const check = canPerformAction(CONFIG, home, id);
  // A selected row stays toggleable (its cost is already counted in potLeft);
  // an unselected one is muted when the pot can't cover it.
  const affordable = selected || cost <= potLeft;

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
          } ${!check.ok || !affordable ? 'opacity-50' : ''}`}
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
            {!check.ok
              ? check.reason
              : !affordable
                ? `Not enough in the pot today — needs $${cost}`
                : id === 'growth'
                  ? CONFIG.groups[home.group].growth.effect
                  : ACTION_BLURB[id]}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={!check.ok || !affordable}
        onClick={onToggle}
        aria-pressed={selected}
        className={`px-gutter-md py-gutter-xs rounded-full font-mono text-mono-sm tabular-nums shrink-0 transition-colors duration-state-change ${
          selected
            ? 'bg-light-surface-container-low text-success'
            : 'bg-light-primary text-light-on-primary disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant'
        }`}
      >
        {selected ? 'Done' : `$${cost}`}
      </button>
    </article>
  );
}
