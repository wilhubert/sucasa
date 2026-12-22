// SuCasa — responsive app shell. One state machine for the whole daily flow:
// join → choose guesthouse → co-host map (drop your spot) → first day →
// overview / guesthouse / manage / reviews / co-host map, with the end-of-day
// recap after each played day. All screens share the engine's GameState.

import { useEffect, useMemo, useState } from 'react';
import { CONFIG } from '../engine/config';
import type { DayLog, GameState } from '../engine/types';
import { previewDay, playDay } from '../engine/tick';
import { canPerformAction } from '../engine/actions';
import { clampAmenities, clampNoise } from '../engine/homes';
import { postHostReply } from '../engine/reviews';
import { clearGame, loadGame, newGame, saveGame } from './store';
import { GAME_CONFIG } from './data/guests';
import type { Pending } from './screens/shared';
import { DEFAULT_SPOT, IMAGES, type YourSpot } from './cohosts';
import { Join } from './screens/Join';
import { ChooseGuesthouse, type GuesthouseChoice } from './screens/ChooseGuesthouse';
import { FirstDay } from './screens/FirstDay';
import { Overview } from './screens/Overview';
import { YourGuesthouse } from './screens/YourGuesthouse';
import { Manage } from './screens/Manage';
import { Reviews } from './screens/Reviews';
import { CoHostMap } from './screens/CoHostMap';
import { EndOfDay } from './screens/EndOfDay';
import { WelcomeBack } from './screens/WelcomeBack';
import { CoreBottomNav, CoreNavPills, type CoreNavItem } from './screens/CoreNav';

type View =
  | 'join'
  | 'choose'
  | 'cohostmap-onboard'
  | 'firstday'
  | 'welcomeback'
  | 'overview'
  | 'house'
  | 'manage'
  | 'reviews'
  | 'cohostmap'
  | 'endofday';

const NAME_KEY = 'sucasa-player-name-v1';
const SPOT_KEY = 'sucasa-spot-v1';
const GIFT_KEY = 'sucasa-gift-day-v1';
const STARTER_KEY = 'sucasa-starter-v1';

/** The starter property the player picked (design card name + image). */
export interface StarterChoice {
  title: string;
  img: string;
}

function loadStarter(): StarterChoice | null {
  try {
    const raw = localStorage.getItem(STARTER_KEY);
    if (raw) return JSON.parse(raw) as StarterChoice;
  } catch {
    // fall through to the engine accommodation label
  }
  return null;
}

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

function loadName(): string {
  return localStorage.getItem(NAME_KEY) ?? '';
}

function loadSpot(): YourSpot {
  try {
    const raw = localStorage.getItem(SPOT_KEY);
    if (raw) return JSON.parse(raw) as YourSpot;
  } catch {
    // fall through to default
  }
  return DEFAULT_SPOT;
}

function houseImageOf(state: GameState, starter: StarterChoice | null): string {
  if (starter?.img) return starter.img;
  const home = state.homes[0];
  return ACCOMMODATION_IMAGE[home.accommodation] ?? IMAGES.treehut;
}

function houseTitleOf(state: GameState, starter: StarterChoice | null): string {
  if (starter?.title) return starter.title;
  const home = state.homes[0];
  return (
    CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label ??
    'Guesthouse'
  );
}

export default function App() {
  const [state, setState] = useState<GameState | null>(() => loadGame());
  const [view, setView] = useState<View>(() => (loadGame() ? 'welcomeback' : 'join'));
  const [playerName, setPlayerName] = useState(() => loadName() || 'Sam');
  const [spot, setSpot] = useState<YourSpot>(() => loadSpot());
  const [starter, setStarter] = useState<StarterChoice | null>(() => loadStarter());
  const [endOfDayLog, setEndOfDayLog] = useState<DayLog | null>(null);

  useEffect(() => {
    if (state) saveGame(state);
  }, [state]);

  useEffect(() => {
    localStorage.setItem(SPOT_KEY, JSON.stringify(spot));
  }, [spot]);

  const preview = useMemo(
    () => (state ? previewDay(state, GAME_CONFIG) : null),
    [state]
  );

  const [pending, setPending] = useState<Pending>(() =>
    freshPending(loadGame())
  );

  function freshPending(s: GameState | null): Pending {
    if (!s) {
      return {
        rate: 0,
        actions: new Set(),
        declined: new Set(),
        challengeChoices: {},
        conflictChoices: {},
        requestChoices: {},
        acceptReferral: false,
      };
    }
    // Suggestions are shown as hints only — the player opts in to every expense.
    return {
      rate: s.homes[0].rate,
      actions: new Set(),
      declined: new Set(),
      challengeChoices: {},
      conflictChoices: {},
      requestChoices: {},
      acceptReferral: false,
    };
  }

  // Switch the neighborhood feel: update the home's location and re-apply
  // the preset's noise/amenities so the engine stays consistent.
  function setLocation(loc: GameState['homes'][number]['location']) {
    if (!state) return;
    const s = structuredClone(state);
    const home = s.homes[0];
    home.location = loc;
    const group = CONFIG.groups[home.group];
    home.noise = clampNoise(CONFIG, CONFIG.locations[loc].noise + group.inherentNoise);
    home.amenities = clampAmenities(CONFIG, CONFIG.locations[loc].amenities);
    setState(s);
  }

  // Decor with gameplay tags (pet bowls, late-night lanterns) lives in the
  // guesthouse scene but affects who books: sync it into the home state.
  function setDecorTags(tags: string[]) {
    if (!state) return;
    const current = state.homes[0].decorTags ?? [];
    if (current.length === tags.length && tags.every((t) => current.includes(t))) return;
    const s = structuredClone(state);
    s.homes[0].decorTags = tags;
    setState(s);
  }

  // A new day resets the player's not-yet-committed choices.
  useEffect(() => {
    if (state) setPending(freshPending(state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.day]);

  if (!state || !preview) {
    return (
      <>
        {view === 'choose' ? (
          <ChooseGuesthouse
            onBack={() => setView('join')}
            onChoose={(choice: GuesthouseChoice) => {
              const fresh = newGame({
                groupName: 'BAMs Hotels',
                group: choice.group,
                accommodation: choice.accommodation,
                location: choice.location,
                seed: Math.floor(Math.random() * 1_000_000),
              });
              const picked = { title: choice.title, img: choice.img };
              localStorage.setItem(STARTER_KEY, JSON.stringify(picked));
              setStarter(picked);
              setState(fresh);
              setView('cohostmap-onboard');
            }}
          />
        ) : view === 'cohostmap-onboard' && state ? null : (
          <Join
            hasSave={false}
            onJoin={(name) => {
              setPlayerName(name);
              localStorage.setItem(NAME_KEY, name);
              setView('choose');
            }}
            onContinue={() => setView('join')}
          />
        )}
      </>
    );
  }

  // Onboarding continues once the game state exists.
  if (view === 'cohostmap-onboard') {
    return (
      <CoHostMap
        mode="onboarding"
        spot={spot}
        setSpot={setSpot}
        location={state.homes[0].location}
        onSetLocation={setLocation}
        playerName={playerName}
        onPlace={() => setView('firstday')}
        onBack={() => setView('choose')}
      />
    );
  }

  if (view === 'firstday') {
    return (
      <FirstDay
        state={state}
        preview={preview}
        playerName={playerName}
        houseTitle={houseTitleOf(state, starter)}
        houseImage={houseImageOf(state, starter)}
        onDone={(rate) => {
          const s = structuredClone(state);
          s.homes[0].rate = rate;
          setState(s);
          setPending({ ...freshPending(s), rate });
          setView('house');
        }}
      />
    );
  }

  // Core loop navigation (design: overview/manage/reviews/welcome_back exports).
  const coreNavActions = {
    onHome: () => setView('house'),
    onManage: () => setView('manage'),
    onCoHosts: () => setView('cohostmap'),
    onReviews: () => setView('reviews'),
  };
  const coreNavPills = (current: CoreNavItem) => (
    <CoreNavPills current={current} actions={coreNavActions} />
  );

  if (view === 'welcomeback') {
    const giftDay = Number(localStorage.getItem(GIFT_KEY) ?? '-1');
    return (
      <WelcomeBack
        state={state}
        playerName={playerName}
        houseTitle={houseTitleOf(state, starter)}
        houseImage={houseImageOf(state, starter)}
        nav={coreNavPills('home')}
        onCollect={() => {
          if (giftDay >= state.day) return;
          const s = structuredClone(state);
          s.pot += 50;
          setState(s);
          localStorage.setItem(GIFT_KEY, String(state.day));
        }}
        onContinue={() => setView('house')}
      />
    );
  }

  const home = state.homes[0];
  const houseTitle = houseTitleOf(state, starter);
  const houseImage = houseImageOf(state, starter);
  const locationLabel = CONFIG.locations[home.location].label;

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
          declinedGuestIds: [...pending.declined],
          challengeResponses: Object.fromEntries(
            (state.challenges.filter((c) => !c.resolved) ?? [])
              .filter((ch) => pending.challengeChoices[ch.id])
              .map((ch) => [ch.type, pending.challengeChoices[ch.id]])
          ),
          conflictChoices: preview.conflicts.length > 0 ? pending.conflictChoices : undefined,
          requestChoices: Object.keys(pending.requestChoices).length > 0 ? pending.requestChoices : undefined,
          ...(pending.amenityIssue ? { amenityIssueResponse: pending.amenityIssue } : {}),
          ...(preview.referral ? { acceptReferral: pending.acceptReferral } : {}),
        },
      ],
      GAME_CONFIG
    );
    setState(played.state);
    setEndOfDayLog(played.log);
    setView('endofday');
  };

  // Host reply on a sub-4-star checkout review: recovers lost fame and marks
  // the review as replied (engine handles the pot/ledger for perks).
  const postReply = (reviewIndex: number, optionId: string) => {
    const s = structuredClone(state);
    postHostReply(GAME_CONFIG, s, home.id, reviewIndex, optionId);
    setState(s);
  };

  // Co-host standby: accept the overbooked co-host's waitlisted guest for the
  // slot the last-minute cancellation left open (before doors open).
  const acceptReferral = () => {
    setPending((p) => ({ ...p, acceptReferral: true }));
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
      localStorage.removeItem(GIFT_KEY);
      localStorage.removeItem(STARTER_KEY);
      setStarter(null);
      setState(null);
      setEndOfDayLog(null);
      setView('join');
    }
  };

  return (
    <>
      {view === 'overview' && (
        <Overview
          state={state}
          preview={preview}
          houseTitle={houseTitle}
          houseImage={houseImage}
          onOpenHouse={() => setView('house')}
          onManage={() => setView('manage')}
          onReviews={() => setView('reviews')}
          onCoHostMap={() => setView('cohostmap')}
        />
      )}

      {view === 'house' && (
        <YourGuesthouse
          state={state}
          preview={preview}
          houseImage={houseImage}
          houseTitle={houseTitle}
          declined={pending.declined}
          pending={pending}
          setPending={setPending}
          onToggleDecline={(id) =>
            setPending((p) => {
              const declined = new Set(p.declined);
              if (declined.has(id)) declined.delete(id);
              else declined.add(id);
              return { ...p, declined };
            })
          }
          onBack={() => setView('overview')}
          onManage={() => setView('manage')}
          onEndDay={endDay}
          onDecorTags={setDecorTags}
        />
      )}

      {view === 'manage' && (
        <Manage
          state={state}
          preview={preview}
          pending={pending}
          setPending={setPending}
          houseTitle={houseTitle}
          nav={coreNavPills('manage')}
          onBack={() => setView('house')}
          onFinishDay={endDay}
        />
      )}

      {view === 'reviews' && (
        <Reviews
          state={state}
          preview={preview}
          houseTitle={houseTitle}
          nav={coreNavPills('reviews')}
          onBack={() => setView('house')}
          onManage={() => setView('manage')}
          onReply={postReply}
        />
      )}

      {view === 'cohostmap' && (
        <CoHostMap
          mode="visit"
          spot={spot}
          setSpot={setSpot}
          location={home.location}
          onSetLocation={setLocation}
          playerName={playerName}
          coHostAssists={state.coHostAssists}
          referral={preview.referral}
          acceptReferral={pending.acceptReferral}
          onAcceptReferral={acceptReferral}
          onPlace={() => setView('house')}
          onBack={() => setView('overview')}
        />
      )}

      {view === 'endofday' && endOfDayLog && (
        <EndOfDay
          state={state}
          log={endOfDayLog}
          preview={preview}
          playerName={playerName}
          houseTitle={houseTitle}
          locationLabel={locationLabel}
          onSendPostcard={sendPostcard}
          onClose={() => setView('overview')}
        />
      )}

      {/* Mobile bottom nav for the core-loop screens that use it */}
      {(view === 'manage' || view === 'reviews') && (
        <CoreBottomNav
          current={view === 'manage' ? 'manage' : 'reviews'}
          actions={coreNavActions}
        />
      )}

      {/* A quiet way out, kept out of the design flow. */}
      {view === 'overview' && (
        <button
          type="button"
          onClick={restart}
          className="fixed bottom-4 right-4 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface-variant font-body text-label-sm shadow-sm z-50 hover:bg-light-surface-container-highest"
        >
          Start over
        </button>
      )}
    </>
  );
}
