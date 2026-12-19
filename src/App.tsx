// Text-only solo prototype (build-order step 1), styled to follow the ten
// wireframe screens: A/B/C onboarding wizard, tabbed daily flow
// (Overview / Guesthouse / Reviews / Manage), End-of-day overlay, and the
// wireframe D first-day guided steps.

import { useEffect, useMemo, useState } from 'react';
import { CONFIG } from '../engine/config';
import type { DayLog, GameState, GroupId, LocationPresetId } from '../engine/types';
import { previewDay, playDay } from '../engine/tick';
import { canPerformAction } from '../engine/actions';
import { clearGame, loadGame, newGame, saveGame } from './store';
import { Overview } from './screens/Overview';
import { Guesthouse } from './screens/Guesthouse';
import { Reviews } from './screens/Reviews';
import { Manage } from './screens/Manage';
import { EndOfDay } from './screens/EndOfDay';
import type { Pending } from './screens/shared';

const GROUP_IDS: GroupId[] = ['exotic', 'pristine', 'cozy', 'heritage'];
const LOCATION_IDS: LocationPresetId[] = ['oldTown', 'canalSide', 'stationArea', 'quietSuburb'];

type Tab = 'overview' | 'guesthouse' | 'reviews' | 'manage';

export default function App() {
  const [state, setState] = useState<GameState | null>(() => loadGame());

  useEffect(() => {
    if (state) saveGame(state);
  }, [state]);

  if (!state) {
    return (
      <Wizard
        onCreate={(opts) => {
          clearGame();
          setState(newGame(opts));
        }}
      />
    );
  }

  return <Game state={state} setState={(s) => setState(s)} />;
}

// --- Game shell --------------------------------------------------------------

function Game({ state, setState }: { state: GameState; setState: (s: GameState | null) => void }) {
  const home = state.homes[0];
  const preview = useMemo(() => previewDay(state, CONFIG), [state]);
  const [tab, setTab] = useState<Tab>('guesthouse');
  const [pending, setPending] = useState<Pending>(() => ({
    rate: state.homes[0].rate,
    actions: new Set(previewDay(state, CONFIG).suggestions),
    challengeChoices: {},
  }));
  const [endOfDayLog, setEndOfDayLog] = useState<DayLog | null>(null);

  // A new day: reset the player's not-yet-committed choices.
  useEffect(() => {
    setPending({
      rate: state.homes[0].rate,
      actions: new Set(previewDay(state, CONFIG).suggestions),
      challengeChoices: {},
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.day]);

  const endDay = () => {
    const played = playDay(
      state,
      [
        {
          homeId: home.id,
          rate: pending.rate !== home.rate ? Math.max(0, Math.round(pending.rate)) : undefined,
          actions: [...pending.actions]
            .filter((id) => canPerformAction(CONFIG, home, id).ok)
            .map((id) => ({ id, stat: 'cleanliness' as const })),
          welcome: true,
          challengeResponses: Object.fromEntries(
            preview.challenges
              .filter((ch) => pending.challengeChoices[ch.id])
              .map((ch) => [ch.type, pending.challengeChoices[ch.id]])
          ),
        },
      ],
      CONFIG
    );
    setState(played.state);
    setEndOfDayLog(played.log);
  };

  const sendPostcard = (text: string) => {
    const s = structuredClone(state);
    s.postcards.push({
      id: `pc-${s.postcards.length + 1}`,
      day: s.day,
      fromMemberId: 'you',
      text,
    });
    setState(s);
  };

  const firstDay = {
    priceSet: pending.rate !== CONFIG.home.initial.rate,
    welcomed: state.log.length > 0,
    sentPostcard: state.postcards.length > 0,
  };

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <h1>{state.groupName}</h1>
          <p className="muted small">
            Day {preview.day} · Season {state.season.index} · Pot {state.pot} coins
          </p>
        </div>
        <button
          className="link danger"
          onClick={() => {
            if (confirm('Start over? Your current guesthouse will be deleted.')) {
              clearGame();
              setState(null);
            }
          }}
        >
          New game
        </button>
      </header>

      {tab === 'overview' && <Overview state={state} onGoTab={(t) => setTab(t)} />}
      {tab === 'guesthouse' && (
        <Guesthouse
          state={state}
          preview={preview}
          firstDay={firstDay}
          onEndDay={endDay}
          onGoManage={() => setTab('manage')}
        />
      )}
      {tab === 'reviews' && <Reviews state={state} />}
      {tab === 'manage' && <Manage state={state} preview={preview} pending={pending} setPending={setPending} />}

      <nav className="tabbar">
        {([
          ['overview', 'Overview'],
          ['guesthouse', 'Guesthouse'],
          ['reviews', 'Reviews'],
          ['manage', 'Manage'],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {endOfDayLog && (
        <EndOfDay
          state={state}
          log={endOfDayLog}
          onSendPostcard={sendPostcard}
          onClose={() => setEndOfDayLog(null)}
        />
      )}
    </div>
  );
}

// --- Onboarding wizard: wireframes A (join), B (location), C (guesthouse) ----

function Wizard({
  onCreate,
}: {
  onCreate: (o: { groupName: string; group: GroupId; accommodation: string; location: LocationPresetId; seed: number }) => void;
}) {
  const [step, setStep] = useState<'a' | 'b' | 'c'>('a');
  const [groupName, setGroupName] = useState('');
  const [location, setLocation] = useState<LocationPresetId>('oldTown');
  const [group, setGroup] = useState<GroupId>('pristine');
  const [accommodation, setAccommodation] = useState('apartment');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const heritageLevel = CONFIG.heritageUnlock.hospitalityLevel;

  return (
    <div className="app">
      <ol className="wizard-steps">
        <li className={step === 'a' ? 'active' : 'done'}>1. Join</li>
        <li className={step === 'b' ? 'active' : ''}>2. Area</li>
        <li className={step === 'c' ? 'active' : ''}>3. Guesthouse</li>
      </ol>

      {step === 'a' && (
        <section className="card">
          <h1>Join the group</h1>
          <p className="muted small">No account, no password. Your game saves itself in this browser.</p>
          <label>
            Network name
            <input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="e.g. The Landing Places"
              autoFocus
            />
          </label>
          <button className="primary" onClick={() => setStep('b')}>
            Next: pick your area
          </button>
        </section>
      )}

      {step === 'b' && (
        <section className="card">
          <h1>Pick your area</h1>
          <p className="muted small">
            In the full game this comes from your real location and open map data. For the prototype, choose a feel.
          </p>
          {LOCATION_IDS.map((lid) => {
            const loc = CONFIG.locations[lid];
            return (
              <button
                key={lid}
                className={location === lid ? 'choice selected' : 'choice'}
                onClick={() => setLocation(lid)}
              >
                <strong>{loc.label}</strong>
                <span className="muted small">
                  {' '}
                  noise {loc.noise}/10 · amenities {loc.amenities}/10
                </span>
              </button>
            );
          })}
          <div className="row">
            <button onClick={() => setStep('a')}>Back</button>
            <button className="primary" onClick={() => setStep('c')}>
              Next: choose your guesthouse
            </button>
          </div>
        </section>
      )}

      {step === 'c' && (
        <section className="card">
          <h1>Choose your guesthouse</h1>
          {GROUP_IDS.map((gid) => {
            const g = CONFIG.groups[gid];
            const locked = gid === 'heritage';
            return (
              <button
                key={gid}
                className={group === gid ? 'choice selected' : 'choice'}
                disabled={locked}
                onClick={() => {
                  setGroup(gid);
                  setAccommodation(g.accommodations[0].id);
                }}
              >
                <strong>{g.label}</strong>
                <span className="muted small"> — {g.accommodations.map((a) => a.label).join(', ')}</span>
                {locked && (
                  <span className="muted small">
                    <br />
                    Unlocks at Hospitality level {heritageLevel}. Starts as one restored wing.
                  </span>
                )}
              </button>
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
          <details>
            <summary className="muted small">Advanced: game seed</summary>
            <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
          </details>
          <div className="row">
            <button onClick={() => setStep('b')}>Back</button>
            <button
              className="primary"
              onClick={() => onCreate({ groupName, group, accommodation, location, seed })}
            >
              Open your guesthouse
            </button>
          </div>
          <p className="muted small">
            Starting pot: {CONFIG.economy.startingPot - CONFIG.economy.homeCost} coins (the {CONFIG.economy.homeCost}-coin build cost is already paid).
          </p>
        </section>
      )}
    </div>
  );
}
