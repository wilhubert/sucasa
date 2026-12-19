// Text-only solo prototype (build-order step 1). Plain buttons and lists,
// no art: if the loop is not fun as text, art will not fix it.

import { useEffect, useMemo, useState } from 'react';
import { CONFIG } from '../engine/config';
import type {
  ActionId,
  ChallengeResponse,
  ChallengeState,
  DayLog,
  EventId,
  GameState,
  GroupId,
  LocationPresetId,
  StayResult,
  UpgradeStat,
} from '../engine/types';
import { previewDay, playDay } from '../engine/tick';
import { ratingOf } from '../engine/reviews';
import { actionCost, canPerformAction } from '../engine/actions';
import { hospitalityInfo } from '../engine/hospitality';
import { clearGame, loadGame, newGame, saveGame } from './store';

const GROUP_IDS: GroupId[] = ['exotic', 'pristine', 'cozy', 'heritage'];
const LOCATION_IDS: LocationPresetId[] = ['oldTown', 'canalSide', 'stationArea', 'quietSuburb'];
const ALL_ACTIONS: ActionId[] = ['clean', 'furnish', 'promote', 'soundproof', 'localPartners', 'upgrade'];

export default function App() {
  const [state, setState] = useState<GameState | null>(() => loadGame());

  useEffect(() => {
    if (state) saveGame(state);
  }, [state]);

  if (!state) {
    return (
      <NewGame
        onCreate={(opts) => {
          clearGame();
          setState(newGame(opts));
        }}
      />
    );
  }
  return (
    <Game
      state={state}
      onEndDay={(decisions) => {
        const played = playDay(state, [decisions], CONFIG);
        setState(played.state);
      }}
      onSendPostcard={(text) => {
        const withCard = structuredClone(state);
        withCard.postcards.push({
          id: `pc-${withCard.postcards.length + 1}`,
          day: withCard.day,
          fromMemberId: 'you',
          text,
        });
        setState(withCard);
      }}
      onRestart={() => {
        if (confirm('Start over? Your current guesthouse will be deleted.')) {
          clearGame();
          setState(null);
        }
      }}
    />
  );
}

// --- New game ---------------------------------------------------------------

function NewGame({ onCreate }: { onCreate: (o: { groupName: string; group: GroupId; accommodation: string; location: LocationPresetId; seed: number }) => void }) {
  const [groupName, setGroupName] = useState('');
  const [group, setGroup] = useState<GroupId>('pristine');
  const [accommodation, setAccommodation] = useState('apartment');
  const [location, setLocation] = useState<LocationPresetId>('oldTown');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));

  const heritageLevel = CONFIG.heritageUnlock.hospitalityLevel;

  return (
    <main className="card">
      <h1>Open Door Collective</h1>
      <p className="muted">Text-only prototype. Pick your guesthouse and play two minutes a day.</p>

      <label>
        Network name
        <input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. The Landing Places" />
      </label>

      <fieldset>
        <legend>Your guesthouse</legend>
        {GROUP_IDS.map((gid) => {
          const g = CONFIG.groups[gid];
          const locked = gid === 'heritage';
          return (
            <div key={gid} className="option">
              <label className={locked ? 'muted' : ''}>
                <input
                  type="radio"
                  name="group"
                  checked={group === gid}
                  disabled={locked}
                  onChange={() => {
                    setGroup(gid);
                    setAccommodation(g.accommodations[0].id);
                  }}
                />
                {g.label}
                <span className="muted"> — {g.accommodations.map((a) => a.label).join(', ')}</span>
              </label>
              {locked && (
                <p className="note muted">Unlocks at Hospitality level {heritageLevel}. Starts as one restored wing.</p>
              )}
            </div>
          );
        })}
        <label>
          Type
          <select value={accommodation} onChange={(e) => setAccommodation(e.target.value)}>
            {CONFIG.groups[group].accommodations.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Your area</legend>
        {LOCATION_IDS.map((lid) => {
          const loc = CONFIG.locations[lid];
          return (
            <label key={lid} className="option">
              <input type="radio" name="location" checked={location === lid} onChange={() => setLocation(lid)} />
              {loc.label} <span className="muted">(noise {loc.noise}, amenities {loc.amenities})</span>
            </label>
          );
        })}
        <p className="note muted">In the full game these come from open map data for your real location.</p>
      </fieldset>

      <label>
        Game seed
        <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
      </label>

      <button className="primary" onClick={() => onCreate({ groupName, group, accommodation, location, seed })}>
        Open your guesthouse
      </button>
      <p className="note muted">Starting pot: {CONFIG.economy.startingPot - CONFIG.economy.homeCost} coins (the {CONFIG.economy.homeCost}-coin build cost is already paid).</p>
    </main>
  );
}

// --- Main game screen --------------------------------------------------------

function Game({
  state,
  onEndDay,
  onSendPostcard,
  onRestart,
}: {
  state: GameState;
  onEndDay: (d: { homeId: string; rate?: number; actions: { id: ActionId; stat?: UpgradeStat }[]; welcome: boolean; challengeResponses: Partial<Record<string, ChallengeResponse>> }) => void;
  onSendPostcard: (text: string) => void;
  onRestart: () => void;
}) {
  const home = state.homes[0];
  const preview = useMemo(() => previewDay(state, CONFIG), [state]);
  const rating = ratingOf(CONFIG, home);
  const hosp = hospitalityInfo(CONFIG, state.hospitalityXp);
  const lastLog: DayLog | undefined = state.log[state.log.length - 1];

  const [rateInput, setRateInput] = useState(String(home.rate));
  const [challengeChoice, setChallengeChoice] = useState<Record<string, ChallengeResponse>>({});
  const [showMore, setShowMore] = useState(false);
  const [selectedActions, setSelectedActions] = useState<Set<ActionId>>(() => new Set(preview.suggestions));
  const [postcard, setPostcard] = useState('');
  const [postcardSent, setPostcardSent] = useState(false);

  // New day: reset the price field and action selection.
  useEffect(() => {
    setRateInput(String(state.homes[0].rate));
    setSelectedActions(new Set(previewDay(state, CONFIG).suggestions));
    setChallengeChoice({});
    setPostcardSent(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.day]);

  const dayLogForHome = lastLog?.homes.find((h) => h.homeId === home.id);

  return (
    <main>
      <header className="card">
        <h1>{state.groupName}</h1>
        <p>
          Day {preview.day} · Season {state.season.index} (day {preview.season.day} of {preview.season.lengthDays}) · Pot: <strong>{state.pot} coins</strong>
        </p>
        <p>
          {CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label ?? home.accommodation} in {CONFIG.locations[home.location].label} ·{' '}
          {rating === null ? (
            <em>Rating: New</em>
          ) : (
            <>Rating: <strong>{rating.toFixed(2)} stars</strong></>
          )}{' '}
          · Hospitality level {hosp.level} ({hosp.xpToNext} xp to level {hosp.level + 1})
        </p>
        <p className="muted small">
          Cleanliness {Math.round(home.cleanliness)} · Comfort {Math.round(home.comfort)} · Fame {Math.round(home.fame)} · Noise {home.noise} · Amenities {home.amenities} · Level {home.level}
        </p>
      </header>

      {lastLog && (
        <section className="card">
          <h2>Yesterday's recap (day {lastLog.day})</h2>
          <Recap log={lastLog} homeResults={dayLogForHome?.results ?? []} />
        </section>
      )}

      <section className="card">
        <h2>Today: {CONFIG.events[preview.eventId as EventId].label}</h2>
        <p className="muted">{eventDescription(preview.eventId)}</p>

        <h3>Arriving guests</h3>
        {preview.arrivals.length === 0 && <p className="muted">Nobody is arriving today.</p>}
        <ul>
          {preview.arrivals.map((a) => (
            <li key={a.id}>
              <strong>{CONFIG.segments[a.segment].label}</strong> — budget {Math.round(a.effectiveBudget)} coins{' '}
              {a.fits ? (
                <span className="ok">fits at your current price</span>
              ) : (
                <span className="bad">{a.blockers.length > 0 ? a.blockers.join('; ') : 'rate above their budget'}</span>
              )}
            </li>
          ))}
        </ul>

        <h3>Your nightly rate</h3>
        <div className="row">
          <input type="number" value={rateInput} onChange={(e) => setRateInput(e.target.value)} />
          <span className="muted">
            Expected around {preview.priceHint.min}–{preview.priceHint.max} coins. Sweet spot: about {preview.priceHint.sweet}.
          </span>
        </div>

        <h3>Actions (shared pot: {state.pot})</h3>
        <p className="note muted">Tap to select what to buy when the day ends. Suggested actions are pre-selected.</p>
        <div className="actions">
          {preview.suggestions.map((id) => (
            <ActionButton
              key={id}
              id={id}
              home={home}
              selected={selectedActions.has(id)}
              onToggle={() => toggleAction(id, selectedActions, setSelectedActions)}
            />
          ))}
        </div>
        <button className="link" onClick={() => setShowMore(!showMore)}>
          {showMore ? 'Hide more actions' : 'More actions'}
        </button>
        {showMore && (
          <div className="actions">
            {ALL_ACTIONS.filter((id) => !preview.suggestions.includes(id)).map((id) => (
              <ActionButton
                key={id}
                id={id}
                home={home}
                selected={selectedActions.has(id)}
                onToggle={() => toggleAction(id, selectedActions, setSelectedActions)}
              />
            ))}
          </div>
        )}

        {preview.challenges.length > 0 && (
          <>
            <h3>Crew challenge</h3>
            {preview.challenges.map((ch) => (
              <ChallengeBlock
                key={ch.id}
                challenge={ch}
                choice={challengeChoice[ch.id]}
                onChoose={(r) => setChallengeChoice({ ...challengeChoice, [ch.id]: r })}
              />
            ))}
            <p className="note muted">If you end the day without answering, the group default ({CONFIG.challenges.defaultResponse}) applies after {CONFIG.challenges.windowDays} days.</p>
          </>
        )}

        <button
          className="primary"
          onClick={() => {
            const rate = Number(rateInput);
            onEndDay({
              homeId: home.id,
              rate: Number.isFinite(rate) && rate >= 0 ? Math.round(rate) : undefined,
              actions: [...selectedActions]
                .filter((id) => canPerformAction(CONFIG, home, id).ok)
                .map((id) => ({ id, stat: 'cleanliness' as UpgradeStat })),
              welcome: true,
              challengeResponses: Object.fromEntries(
                preview.challenges
                  .filter((ch) => challengeChoice[ch.id])
                  .map((ch) => [ch.type, challengeChoice[ch.id]])
              ),
            });
          }}
        >
          Welcome guests and end the day
        </button>
      </section>

      <section className="card">
        <h2>Postcard to the guestbook</h2>
        {postcardSent ? (
          <p className="muted">Postcard sent. Thanks for sharing.</p>
        ) : (
          <>
            <textarea
              value={postcard}
              onChange={(e) => setPostcard(e.target.value)}
              placeholder="A line about today's guest, the weather, or a tip for the others..."
              rows={2}
            />
            <button
              disabled={postcard.trim().length === 0}
              onClick={() => {
                onSendPostcard(postcard.trim());
                setPostcard('');
                setPostcardSent(true);
              }}
            >
              Send postcard (optional)
            </button>
          </>
        )}
        {state.postcards.length > 0 && (
          <>
            <h3>Guestbook</h3>
            <ul>
              {[...state.postcards].reverse().map((p) => (
                <li key={p.id}>
                  <span className="muted">Day {p.day}:</span> {p.text}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <footer className="card">
        <details>
          <summary>History ({state.log.length} days)</summary>
          {[...state.log].reverse().slice(0, 10).map((log) => (
            <p key={log.day} className="small">
              Day {log.day}: {log.homes[0].results.filter((r) => r.status === 'success').length} stay(s),{' '}
              {log.homes[0].income} coins income, pot {log.potAfter}
              {log.challenges.length > 0 && ` · challenge: ${log.challenges.map((c) => `${CONFIG.challenges.table[c.type].label} (${c.response})`).join(', ')}`}
            </p>
          ))}
        </details>
        <button className="link danger" onClick={onRestart}>
          Start a new game
        </button>
      </footer>
    </main>
  );
}

function toggleAction(id: ActionId, selected: Set<ActionId>, setSelected: (s: Set<ActionId>) => void): void {
  const next = new Set(selected);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  setSelected(next);
}

function ActionButton({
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
  const stats =
    id === 'upgrade'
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
      className={selected ? 'chip selected' : 'chip'}
      title={check.ok ? `${effect} — costs ${cost}` : check.reason ?? ''}
      disabled={!check.ok}
      onClick={onToggle}
    >
      {def.label}: {cost} coins <span className="muted">({effect})</span>
      {selected ? ' [selected]' : ''}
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
        <strong>{def.label}.</strong> Affects {def.affectsAllHomes ? 'the whole network' : 'your home'}. Answer by day {challenge.deadlineDay} or the default applies.
      </p>
      {(['full', 'patch', 'ignore'] as ChallengeResponse[]).map((r) => (
        <label key={r} className="option">
          <input type="radio" name={challenge.id} checked={choice === r} onChange={() => onChoose(r)} />
          {r === 'full' && `Fix it fully — ${def.cost} coins for ${def.rewardCoins} coins${def.rewardRating ? ` and +${def.rewardRating} rating` : ''}`}
          {r === 'patch' && `Patch it — ${Math.round(def.cost * CONFIG.challenges.patchCostFactor)} coins for half the reward`}
          {r === 'ignore' && `Ignore it — small rating penalty`}
        </label>
      ))}
    </div>
  );
}

function Recap({ log, homeResults }: { log: DayLog; homeResults: StayResult[] }) {
  return (
    <div>
      {homeResults.length === 0 && <p className="muted">No guests came.</p>}
      {homeResults.map((r, i) => (
        <p key={i}>
          {CONFIG.segments[r.guestSegment].label}:{' '}
          {r.status === 'success' ? (
            <>
              <strong>stayed</strong> for {r.income} coins
              {r.review && (
                <>
                  {' '}
                  — {r.review.score.toFixed(1)} stars: “{r.review.comment}”
                </>
              )}
            </>
          ) : (
            <span className="bad">
              {r.status} ({r.reason})
            </span>
          )}
        </p>
      ))}
      <p className="small">
        Income {log.homes[0].income} · spent {log.spend} · pot now {log.potAfter} ·{' '}
        {log.hospitalityXpGained > 0 ? `+${log.hospitalityXpGained} hospitality xp` : 'no new xp'}
        {log.seasonEnded && ' · season finished — a scrapbook page was added to the keepsakes'}
      </p>
      {log.challenges.map((c) => (
        <p key={c.type} className="small">
          Challenge {CONFIG.challenges.table[c.type].label}: answered with {c.response} ({c.cost} coins,{' '}
          {c.rewardCoins > 0 ? `+${c.rewardCoins} coins` : `${c.rewardRating > 0 ? '+' : ''}${c.rewardRating} rating`}
          ).
        </p>
      ))}
    </div>
  );
}

function eventDescription(eventId: EventId): string {
  const e = CONFIG.events[eventId];
  const parts = [
    `guests pay ${e.budgetMultiplier}x`,
    e.amenityDelta ? `${e.amenityDelta > 0 ? '+' : ''}${e.amenityDelta} amenity today` : '',
    e.noiseDelta ? `${e.noiseDelta > 0 ? '+' : ''}${e.noiseDelta} noise today` : '',
  ].filter(Boolean);
  return parts.join(', ') + '.';
}
