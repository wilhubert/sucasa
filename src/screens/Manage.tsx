// Manage & grow (design: manage_mobile + manage_desktop). Guesthouse levels,
// nightly price, suggested actions in the left column; host actions, the
// co-host challenge and finish day in the right aside.

import { CONFIG } from '../../engine/config';
import type { ActionId, ChallengeId, DayPreview, GameState } from '../../engine/types';
import { actionCost, canPerformAction } from '../../engine/actions';
import { resolveChallenge } from '../../engine/challenges';
import type { Pending } from './shared';
import { Button, Icon, Page } from '../ui/bits';
import type { ReactNode } from 'react';
import { IMAGES } from '../cohosts';

// Same accommodation → image mapping App.tsx uses (App should ideally pass
// houseImage as a prop; until then this mirrors houseImageOf, starter first).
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

/** Hero avatar of the player's guesthouse (starter image when one was picked). */
function houseImageOf(state: GameState): string {
  try {
    const raw = localStorage.getItem('sucasa-starter-v1');
    if (raw) {
      const starter = JSON.parse(raw) as { img?: string };
      if (starter?.img) return starter.img;
    }
  } catch {
    // fall through to the accommodation map
  }
  return ACCOMMODATION_IMAGE[state.homes[0].accommodation] ?? IMAGES.treehut;
}

const ACTION_ICON: Record<ActionId, string> = {
  clean: 'cleaning_services',
  furnish: 'chair',
  promote: 'campaign',
  soundproof: 'volume_off',
  localPartners: 'handshake',
  upgrade: 'upgrade',
  growth: 'add_home',
};

const ACTION_BLURB: Record<ActionId, string> = {
  clean: 'Fresh linens & cedar polish',
  furnish: 'Cozy chair & soft throws',
  promote: 'Get the word out around town',
  soundproof: 'Fixes recent noise feedback',
  localPartners: 'Co-op tours & guides · more things to do nearby',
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

/** One condition bar of the Guesthouse levels card (cleanliness/comfort/fame). */
function LevelBar({
  label,
  value,
  barColor,
  textColor,
}: {
  label: string;
  value: number;
  barColor: string;
  textColor: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between text-body-sm">
        <span className="font-body text-light-on-surface">{label}</span>
        <span className={`font-mono text-mono-sm tabular-nums ${textColor}`}>{pct}%</span>
      </div>
      <div className="w-full h-2 md:h-2.5 rounded-full bg-light-surface-container-high overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function Manage({
  state,
  preview,
  pending,
  setPending,
  houseTitle,
  nav,
  onBack,
  onFinishDay,
}: {
  state: GameState;
  preview: DayPreview;
  pending: Pending;
  setPending: (p: Pending) => void;
  houseTitle: string;
  /** Core loop nav pill (desktop header; mobile uses the App bottom bar). */
  nav?: ReactNode;
  onBack: () => void;
  onFinishDay: () => void;
}) {
  const home = state.homes[0];
  const houseImage = houseImageOf(state);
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

  const comfort = Math.max(0, Math.min(100, Math.round(home.comfort)));
  const challengeChoice = openChallenge ? pending.challengeChoices[openChallenge.id] : undefined;

  return (
    <Page maxW="md:max-w-5xl" className="pb-24 md:pb-gutter-xl">
      <header className="flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <button
            type="button"
            aria-label="Back to guesthouse"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center shrink-0 hover:bg-light-surface-container-highest transition-colors"
          >
            <Icon name="arrow_back" />
          </button>
          <img
            src={houseImage}
            alt="SuCasa"
            className="w-11 h-11 md:w-14 md:h-14 rounded-full object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <span className="font-body text-label-sm text-light-primary">
              {houseTitle} · SuCasa
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Manage &amp; grow
            </h1>
          </div>
        </div>
        {nav && <div className="hidden md:block shrink-0">{nav}</div>}
        <div className="inline-flex items-center gap-gutter-xs md:gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="savings" className="text-base md:text-lg" />
          <span className="hidden md:inline font-body text-label-lg">Shared pot:</span>
          <span className="font-mono text-mono-sm md:text-mono-md tabular-nums">${state.pot}</span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.15fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Left: levels, price + suggested upgrades */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm md:gap-gutter-md">
            <div className="flex items-baseline justify-between">
              <h2 className="font-body text-title-md md:font-headline md:text-headline-md text-light-on-surface">
                Guesthouse levels
              </h2>
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Lv. {home.level} {houseTitle}
              </span>
            </div>
            <div className="flex flex-col gap-gutter-sm md:grid md:grid-cols-3 md:gap-gutter-md">
              <LevelBar
                label="Cleanliness"
                value={home.cleanliness}
                barColor="bg-light-primary"
                textColor="text-light-primary"
              />
              <LevelBar
                label="Comfort"
                value={home.comfort}
                barColor={comfort >= 75 ? 'bg-success' : 'bg-warning'}
                textColor={comfort >= 75 ? 'text-success' : 'text-warning'}
              />
              <LevelBar
                label="Fame"
                value={home.fame}
                barColor="bg-light-tertiary"
                textColor="text-light-tertiary"
              />
            </div>
          </section>

          <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-sm border border-light-outline-variant/40 flex flex-col gap-gutter-sm md:gap-gutter-md">
            <div className="flex items-baseline justify-between">
              <h2 className="font-body text-title-md md:font-headline md:text-headline-md text-light-on-surface">
                Nightly price
              </h2>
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
            <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant">
              {priceHint}
            </p>
          </section>

          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Suggested for you
            </h2>
            {preview.suggestions.map((id, i) => (
              <ActionRow
                key={id}
                id={id}
                home={home}
                selected={pending.actions.has(id)}
                highlighted={i === 0}
                potLeft={potLeft}
                onToggle={() => toggleAction(id)}
              />
            ))}
          </section>
        </div>

        {/* Right: host actions, challenge, finish */}
        <div className="flex flex-col gap-gutter-lg">
          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Host actions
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
            <section className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl border border-warning/30 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <div className="w-10 h-10 md:w-11 md:h-11 rounded-full bg-light-secondary-container text-warning flex items-center justify-center shrink-0">
                  <Icon name="plumbing" />
                </div>
                <div>
                  <span className="font-body text-label-sm text-warning">Co-host challenge</span>
                  <h2 className="font-body text-title-md md:font-headline md:text-headline-md text-light-on-surface">
                    {CONFIG.challenges.table[openChallenge.type].label}
                  </h2>
                  <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty mt-gutter-xs">
                    {CHALLENGE_BLURB[openChallenge.type]}
                  </p>
                </div>
              </div>
              {!challengeChoice && (
                <div className="grid grid-cols-2 gap-gutter-sm">
                  <button
                    type="button"
                    disabled={(challengeOutcome('full')?.cost ?? 0) > challengeHeadroom}
                    onClick={() =>
                      setPending({
                        ...pending,
                        challengeChoices: { ...pending.challengeChoices, [openChallenge.id]: 'full' },
                      })
                    }
                    className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-body text-label-lg disabled:opacity-50"
                  >
                    Help (${challengeOutcome('full')?.cost})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPending({
                        ...pending,
                        challengeChoices: { ...pending.challengeChoices, [openChallenge.id]: 'ignore' },
                      })
                    }
                    className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-high text-light-on-surface font-body text-label-lg"
                  >
                    Skip
                  </button>
                </div>
              )}
              {challengeChoice && (
                <p
                  className={`font-body text-body-sm ${
                    challengeChoice === 'full' ? 'text-success' : 'text-light-on-surface-variant'
                  }`}
                >
                  {challengeChoice === 'full'
                    ? `Full repair funded — $${challengeOutcome('full')?.cost} leaves the pot when the day ends, ${rewardText(challengeOutcome('full')!)}.`
                    : `Skipped for today — your co-hosts will patch it themselves after day ${openChallenge.deadlineDay}.`}
                </p>
              )}
            </section>
          ) : (
            <section className="rounded-xl bg-light-surface-container-low px-gutter-lg py-gutter-md">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No co-host challenges today—a quiet week in {state.groupName}.
              </p>
            </section>
          )}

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
      className={`rounded-xl bg-light-surface-container-lowest p-gutter-md md:p-gutter-lg flex items-center justify-between gap-gutter-md ${
        highlighted || selected
          ? 'border border-light-primary/30'
          : 'border border-light-outline-variant/40'
      }`}
    >
      <div className="flex items-center gap-gutter-md">
        <div
          className={`w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center shrink-0 ${
            selected || highlighted
              ? 'bg-light-secondary-container text-light-on-secondary-container'
              : id === 'localPartners'
                ? 'bg-light-surface-container-high text-light-tertiary'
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
        className={`px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full font-mono text-mono-sm tabular-nums shrink-0 transition-colors duration-state-change ${
          selected
            ? 'bg-light-surface-container-low text-success'
            : id === 'localPartners'
              ? 'bg-light-tertiary text-light-on-tertiary disabled:opacity-50'
              : highlighted
                ? 'bg-light-primary text-light-on-primary disabled:bg-light-surface-container-high disabled:text-light-on-surface-variant'
                : 'bg-light-surface-container-high text-light-on-surface disabled:opacity-50'
        }`}
      >
        {selected ? 'Done' : `$${cost}`}
      </button>
    </article>
  );
}
