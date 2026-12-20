// Text-only solo prototype (build-order step 1), built on the wireframe
// stylesheet: A/B/C onboarding screens, a tabbed daily shell for screens 1-4,
// the End-of-day overlay (screen 5), and the wireframe D first-day steps.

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

  return <Game state={state} setState={setState} />;
}

// --- Game shell (screens 1-5) ----------------------------------------------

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

  const restart = () => {
    if (confirm('Start over? Your current guesthouse will be deleted.')) {
      clearGame();
      setState(null);
    }
  };

  const firstDay = {
    priceSet: pending.rate !== CONFIG.home.initial.rate,
    welcomed: state.log.length > 0,
    sentPostcard: state.postcards.length > 0,
  };

  return (
    <div className="screen daily">
      <header className="top">
        <h1>{state.groupName}</h1>
        <div className="row">
          <span className="chip">Day {preview.day}</span>
          <span className="chip">Season {state.season.index}</span>
          <span className="chip">{state.pot} coins</span>
        </div>
      </header>

      {tab === 'overview' && <Overview state={state} onGoTab={(t) => setTab(t)} onRestart={restart} />}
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

      <nav className="tabs push">
        {([
          ['overview', 'Overview'],
          ['guesthouse', 'Guesthouse'],
          ['reviews', 'Reviews'],
          ['manage', 'Manage'],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} className={tab === id ? 'chip on' : 'chip'} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>

      {endOfDayLog && (
        <EndOfDay state={state} log={endOfDayLog} onSendPostcard={sendPostcard} onClose={() => setEndOfDayLog(null)} />
      )}
    </div>
  );
}

// --- Onboarding screens: wireframes A (join), B (location), C (guesthouse) ---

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
    <div className="screen">
      <header className="top">
        <h1>{step === 'a' ? 'Join the group' : step === 'b' ? 'Pick your area' : 'Choose your guesthouse'}</h1>
        <span className="chip on">
          {step === 'a' ? 'Step 1' : step === 'b' ? 'Step 2' : 'Step 3'} of 3
        </span>
      </header>

      {step === 'a' && (
        <>
          <section className="card col me">
            <h2>Join the group</h2>
            <p className="m" style={{ margin: 0 }}>
              No account, no password. Your game saves itself in this browser and returning players continue where they
              left off.
            </p>
            <label>
              Network name
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. The Landing Places"
                autoFocus
              />
            </label>
          </section>
          <button className="pri wide push" onClick={() => setStep('b')}>
            Next: pick your area
          </button>
        </>
      )}

      {step === 'b' && (
        <>
          <section className="card col">
            <h2>Where do you live?</h2>
            <p className="m" style={{ margin: 0 }}>
              In the full game this comes from your real location and open map data. For the prototype, choose a feel.
            </p>
          </section>
          {LOCATION_IDS.map((lid) => {
            const loc = CONFIG.locations[lid];
            return (
              <button
                key={lid}
                className={location === lid ? 'card me' : 'card'}
                onClick={() => setLocation(lid)}
              >
                <div className="ph">Map</div>
                <div className="grow">
                  <b>{loc.label}</b>
                  <span className="m">
                    noise {loc.noise}/10 · amenities {loc.amenities}/10
                  </span>
                </div>
                {location === lid && <span className="chip on">Selected</span>}
              </button>
            );
          })}
          <div className="row push">
            <button onClick={() => setStep('a')}>Back</button>
            <button className="pri fill" onClick={() => setStep('c')}>
              Next
            </button>
          </div>
        </>
      )}

      {step === 'c' && (
        <>
          {GROUP_IDS.map((gid) => {
            const g = CONFIG.groups[gid];
            const locked = gid === 'heritage';
            if (locked) {
              return (
                <section className="card dashed" key={gid}>
                  <div className="ph">Locked</div>
                  <div className="grow">
                    <b>{g.label}</b>
                    <span className="m">
                      Manor wing, castle, riad — unlocks at Hospitality level {heritageLevel}.
                    </span>
                  </div>
                </section>
              );
            }
            return (
              <button
                key={gid}
                className={group === gid ? 'card me lg' : 'card lg'}
                onClick={() => {
                  setGroup(gid);
                  setAccommodation(g.accommodations[0].id);
                }}
              >
                <div className="ph">{g.label}</div>
                <div className="grow">
                  <b>{g.label}</b>
                  <span className="m">{g.accommodations.map((a) => a.label).join(', ')}</span>
                </div>
                {group === gid && <span className="chip on">Selected</span>}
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
            <summary className="m">Advanced: game seed</summary>
            <input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
          </details>
          <div className="row push">
            <button onClick={() => setStep('b')}>Back</button>
            <button
              className="pri fill"
              onClick={() => onCreate({ groupName, group, accommodation, location, seed })}
            >
              Open your guesthouse
            </button>
          </div>
          <span className="m">
            Starting pot: {CONFIG.economy.startingPot - CONFIG.economy.homeCost} coins (the{' '}
            {CONFIG.economy.homeCost}-coin build cost is already paid).
          </span>
        </>
      )}
    </div>
  );
}
