// Wireframe 4 Manage and grow: shared pot, price slider with expected price
// hint, three suggested actions, more actions, crew challenge.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { ActionId, ChallengeResponse, ChallengeState, DayPreview, GameState } from '../../engine/types';
import { actionCost, canPerformAction } from '../../engine/actions';
import type { Pending } from './shared';

const ALL_ACTIONS: ActionId[] = ['clean', 'furnish', 'promote', 'soundproof', 'localPartners', 'upgrade'];

export function Manage({
  state,
  preview,
  pending,
  setPending,
}: {
  state: GameState;
  preview: DayPreview;
  pending: Pending;
  setPending: (p: Pending) => void;
}) {
  const home = state.homes[0];
  const [showMore, setShowMore] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const sliderMax = Math.max(200, preview.priceHint.max + 20, home.rate + 20);

  const toggleAction = (id: ActionId) => {
    const next = new Set(pending.actions);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPending({ ...pending, actions: next });
  };

  return (
    <>
      <section className="card col me">
        <h2>Shared pot</h2>
        <b>{state.pot} coins</b>
        <span className="m">Selected actions and challenge costs are paid when the day ends.</span>

        <h2>Nightly rate</h2>
        <div className="slider-row">
          <input
            type="range"
            min={10}
            max={sliderMax}
            value={Math.min(pending.rate, sliderMax)}
            onChange={(e) => setPending({ ...pending, rate: Number(e.target.value) })}
          />
          <input
            type="number"
            value={pending.rate}
            onChange={(e) => setPending({ ...pending, rate: Math.max(0, Number(e.target.value)) })}
          />
        </div>
        <button className="link" onClick={() => setShowHelp(!showHelp)}>
          {showHelp ? 'Hide help' : 'Get help'}
        </button>
        {showHelp && (
          <span className="m">
            Guests today expect around {preview.priceHint.min}–{preview.priceHint.max} coins. Sweet spot: about{' '}
            {preview.priceHint.sweet}. Too low looks suspicious; too high sends them away.
          </span>
        )}

        <h2>Suggested actions</h2>
        <div className="row">
          {preview.suggestions.map((id) => (
            <ActionChip
              key={id}
              id={id}
              home={home}
              selected={pending.actions.has(id)}
              onToggle={() => toggleAction(id)}
            />
          ))}
        </div>
        <button className="link" onClick={() => setShowMore(!showMore)}>
          {showMore ? 'Hide more actions' : 'More actions'}
        </button>
        {showMore && (
          <div className="row">
            {ALL_ACTIONS.filter((id) => !preview.suggestions.includes(id)).map((id) => (
              <ActionChip
                key={id}
                id={id}
                home={home}
                selected={pending.actions.has(id)}
                onToggle={() => toggleAction(id)}
              />
            ))}
          </div>
        )}
      </section>

      {preview.challenges.length > 0 && (
        <section className="card col me">
          <h2>Crew challenge</h2>
          {preview.challenges.map((ch) => (
            <ChallengeBlock
              key={ch.id}
              challenge={ch}
              choice={pending.challengeChoices[ch.id]}
              onChoose={(r: ChallengeResponse) =>
                setPending({ ...pending, challengeChoices: { ...pending.challengeChoices, [ch.id]: r } })
              }
            />
          ))}
          <span className="m">
            Unanswered challenges resolve with the group default ({CONFIG.challenges.defaultResponse}) after{' '}
            {CONFIG.challenges.windowDays} days.
          </span>
        </section>
      )}
    </>
  );
}

function ActionChip({
  id,
  home,
  selected,
  onToggle,
}: {
  id: ActionId;
  home: GameState['homes'][number];
  selected: boolean;
  onToggle: () => void;
}) {
  const def = CONFIG.actions[id];
  const cost = actionCost(CONFIG, id, home);
  const check = canPerformAction(CONFIG, home, id);
  const stats = id === 'upgrade'
    ? null
    : (CONFIG.actions[id] as {
        cleanliness?: number;
        comfort?: number;
        fame?: number;
        noise?: number;
        amenities?: number;
      });
  const effect =
    id === 'upgrade'
      ? `level +1, rate +${CONFIG.actions.upgrade.rateBonus}, one stat +${CONFIG.actions.upgrade.statBonus}`
      : [
          stats?.cleanliness ? `cleanliness +${stats.cleanliness}` : '',
          stats?.comfort ? `comfort +${stats.comfort}` : '',
          stats?.fame ? `fame +${stats.fame}` : '',
          stats?.noise ? `noise ${stats.noise}` : '',
          stats?.amenities ? `amenities +${stats.amenities}` : '',
        ]
          .filter(Boolean)
          .join(', ');
  return (
    <button
      className={selected ? 'chip on' : 'chip'}
      disabled={!check.ok}
      onClick={onToggle}
      title={check.ok ? `${effect} — costs ${cost} coins` : check.reason ?? ''}
    >
      {def.label} · {cost} coins
    </button>
  );
}

function ChallengeBlock({
  challenge,
  choice,
  onChoose,
}: {
  challenge: ChallengeState;
  choice: ChallengeResponse | undefined;
  onChoose: (r: ChallengeResponse) => void;
}) {
  const def = CONFIG.challenges.table[challenge.type];
  return (
    <div>
      <div className="sp">
        <b>{def.label}</b>
        <span className="m">affects {def.affectsAllHomes ? 'the whole network' : 'your home'}</span>
      </div>
      {(['full', 'patch', 'ignore'] as ChallengeResponse[]).map((r) => (
        <label className="radio" key={r}>
          <input type="radio" name={challenge.id} checked={choice === r} onChange={() => onChoose(r)} />
          {r === 'full' && `Fix it fully — ${def.cost} coins for ${def.rewardCoins} coins${def.rewardRating ? ` and +${def.rewardRating} rating` : ''}`}
          {r === 'patch' && `Patch it — ${Math.round(def.cost * CONFIG.challenges.patchCostFactor)} coins for half the reward`}
          {r === 'ignore' && 'Ignore it — small rating penalty'}
        </label>
      ))}
    </div>
  );
}
