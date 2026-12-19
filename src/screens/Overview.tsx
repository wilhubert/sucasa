// Wireframe 1 Overview: postcard strip on top, progress strip (Hospitality
// level, next unlock, group progress), your guesthouse card, invite-a-friend.

import { CONFIG } from '../../engine/config';
import type { GameState } from '../../engine/types';
import { hospitalityInfo } from '../../engine/hospitality';
import { ratingOf } from '../../engine/reviews';
import { Scene } from '../components/Scene';
import { Stars } from '../components/bits';

export function Overview({
  state,
  onGoTab,
}: {
  state: GameState;
  onGoTab: (tab: 'guesthouse' | 'manage') => void;
}) {
  const home = state.homes[0];
  const rating = ratingOf(CONFIG, home);
  const hosp = hospitalityInfo(CONFIG, state.hospitalityXp);
  const heritageLevel = CONFIG.heritageUnlock.hospitalityLevel;
  const progressPct = Math.min(100, (hosp.xpIntoLevel / (hosp.xpIntoLevel + hosp.xpToNext)) * 100);

  return (
    <div className="screen">
      <section className="strip-wrap">
        <h2 className="strip-title">Postcards</h2>
        {state.postcards.length === 0 ? (
          <p className="muted small no-strip">No postcards yet. The end-of-day prompt invites you to write one.</p>
        ) : (
          <div className="strip">
            {[...state.postcards].reverse().map((p) => (
              <article className="postcard" key={p.id}>
                <span className="muted small">Day {p.day}</span>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card progress">
        <div className="progress-row">
          <div>
            <span className="big">{hosp.level}</span>
            <span className="progress-label">Hospitality level</span>
          </div>
          <div>
            <span className="big">{state.pot}</span>
            <span className="progress-label">Shared pot</span>
          </div>
          <div>
            <span className="big">{rating === null ? 'New' : rating.toFixed(1)}</span>
            <span className="progress-label">Rating</span>
          </div>
        </div>
        <div className="bar">
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${progressPct}%` }} />
          </span>
          <span className="bar-value muted small">{hosp.xpToNext} xp to level {hosp.level + 1}</span>
        </div>
        <p className="muted small">
          Next unlock: Heritage guesthouses (Manor wing) at Hospitality level {heritageLevel}.
        </p>
      </section>

      <section className="card">
        <Scene group={home.group} />
        <h3>
          {CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label} ·{' '}
          {CONFIG.locations[home.location].label}
        </h3>
        <p className="muted small">
          {rating === null ? 'Rating: New' : <><Stars value={rating} /> {rating.toFixed(2)}</>} ·{' '}
          {home.totalStays} stays · level {home.level}
        </p>
        <div className="row">
          <button onClick={() => onGoTab('guesthouse')}>Open guesthouse</button>
          <button onClick={() => onGoTab('manage')}>Manage</button>
        </div>
      </section>

      <section className="card">
        <h3>Invite a friend</h3>
        <p className="muted small">Invite links and the shared network arrive with the online version. For now your game lives in this browser.</p>
      </section>
    </div>
  );
}
