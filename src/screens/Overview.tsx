// Wireframe 1 Overview: postcard strip on top, progress strip (Hospitality
// level, next unlock, group progress), your guesthouse card, invite-a-friend.

import { CONFIG } from '../../engine/config';
import type { GameState } from '../../engine/types';
import { hospitalityInfo } from '../../engine/hospitality';
import { ratingOf } from '../../engine/reviews';
import { Stars, Ph } from '../components/bits';

export function Overview({
  state,
  onGoTab,
  onRestart,
}: {
  state: GameState;
  onGoTab: (tab: 'guesthouse' | 'manage') => void;
  onRestart: () => void;
}) {
  const home = state.homes[0];
  const rating = ratingOf(CONFIG, home);
  const hosp = hospitalityInfo(CONFIG, state.hospitalityXp);
  const heritageLevel = CONFIG.heritageUnlock.hospitalityLevel;
  const progressPct = Math.min(100, (hosp.xpIntoLevel / (hosp.xpIntoLevel + hosp.xpToNext)) * 100);
  const typeLabel = CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label ?? home.accommodation;

  return (
    <>
      <section>
        <h2>Postcards</h2>
        {state.postcards.length === 0 ? (
          <p className="m">No postcards yet. The end-of-day prompt invites you to write one.</p>
        ) : (
          <div className="strip">
            {[...state.postcards].reverse().map((p) => (
              <article className="card col me" key={p.id}>
                <span className="m">Day {p.day}</span>
                <p style={{ margin: 0 }}>{p.text}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card col me">
        <h2>Progress</h2>
        <div className="sp">
          <span>Hospitality level <b>{hosp.level}</b></span>
          <span className="m">{hosp.xpToNext} xp to level {hosp.level + 1}</span>
        </div>
        <div className="bar">
          <i style={{ width: `${progressPct}%` }} />
        </div>
        <span className="m">Next unlock: Heritage guesthouses (Manor wing) at level {heritageLevel}.</span>
        <div className="sp">
          <span>Shared pot</span>
          <b>{state.pot} coins</b>
        </div>
        <div className="sp">
          <span>Rating</span>
          {rating === null ? (
            <span className="m">New</span>
          ) : (
            <span>
              <Stars value={rating} /> <b>{rating.toFixed(2)}</b>
            </span>
          )}
        </div>
      </section>

      <section className="card me">
        <Ph label="House" />
        <div className="grow">
          <b>{typeLabel}</b>
          <span className="m">
            {CONFIG.locations[home.location].label} · level {home.level} · {home.totalStays} stays
          </span>
        </div>
        <button onClick={() => onGoTab('guesthouse')}>Open</button>
      </section>

      <section className="card dashed col">
        <h2>Invite a friend</h2>
        <p className="m" style={{ margin: 0 }}>
          Invite links and the shared network arrive with the online version. For now your game lives in this browser.
        </p>
      </section>

      <button className="link" onClick={onRestart}>
        Start a new game
      </button>
    </>
  );
}
