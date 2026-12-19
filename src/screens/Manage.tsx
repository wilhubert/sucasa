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
  const sliderMax = Math.max(200, preview.priceHint.max + 20, home.rate + 20);

  const toggleAction = (id: ActionId) => {
    const next = new Set(pending.actions);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPending({ ...pending, actions: next });
  };

  return (
    <div className="screen">
      <section className="card">
        <h2>Manage and grow</h2>
        <p>
          Shared pot: <strong>{state.pot} coins</strong>
        </p>

        <h3>Nightly rate</h3>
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
            className="rate-input"
            value={pending.rate}
            onChange={(e) => setPending({ ...pending, rate: Math.max(0, Number(e.target.value)) })}
          />
        </div>
        <p className="muted small">
          Guests today expect around {preview.priceHint.min}–{preview.priceHint.max} coins. Sweet spot: about {preview.priceHint.sweet}. Too low looks suspicious; too high sends them away.
        </p>

        <h3>Suggested actions</h3>
        <div className="actions">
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
          <div className="actions">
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
        <p className="muted small">Selected actions are paid from the pot when you end the day.</p>
      </section>

      {preview.challenges.length > 0 && (
        <section className="card">
          <h3>Crew challenge</h3>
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
          <p className="muted small">
            Unanswered challenges resolve with the group default ({CONFIG.challenges.defaultResponse}) after{' '}
            {CONFIG.challenges.windowDays} days.
          </p>
        </section>
      )}
    </div>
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
  const stats = id === 'upgrade' ? null : (CONFIG.actions[id] as { cleanliness?: number; comfort?: number; fame?: number; noise?: number; amenities?: number });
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
      className={selected ? 'chip selected' : 'chip'}
      disabled={!check.ok}
      onClick={onToggle}
      title={check.ok ? `${effect} — costs ${cost} coins` : check.reason ?? ''}
    >
      {def.label}: {cost} coins <span className="muted">({effect})</span>
      {!check.ok && <span className="bad"> — {check.reason}</span>}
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
    <div className="challenge">
      <p>
        <strong>{def.label}.</strong> Affects {def.affectsAllHomes ? 'the whole network' : 'your home'}.
      </p>
      {(['full', 'patch', 'ignore'] as ChallengeResponse[]).map((r) => (
        <label key={r} className="option">
          <input type="radio" name={challenge.id} checked={choice === r} onChange={() => onChoose(r)} />
          {r === 'full' && `Fix it fully — ${def.cost} coins for ${def.rewardCoins} coins${def.rewardRating ? ` and +${def.rewardRating} rating` : ''}`}
          {r === 'patch' && `Patch it — ${Math.round(def.cost * CONFIG.challenges.patchCostFactor)} coins for half the reward`}
          {r === 'ignore' && 'Ignore it — small rating penalty'}
        </label>
      ))}
    </div>
  );
}
