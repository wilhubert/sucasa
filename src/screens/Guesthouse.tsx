// Wireframe 2 Your guesthouse: scene, today's guests with budgets, 3-day
// forecast with its effect explained, town situation, Welcome guests / Manage.
// Also hosts the wireframe D first-day guided steps.

import { CONFIG } from '../../engine/config';
import type { DayPreview, EventId, GameState } from '../../engine/types';
import { eventForDay } from '../../engine/guests';
import { Bar, Ph } from '../components/bits';
import { eventDescription } from './shared';

export function Guesthouse({
  state,
  preview,
  firstDay,
  onEndDay,
  onGoManage,
}: {
  state: GameState;
  preview: DayPreview;
  firstDay: { priceSet: boolean; welcomed: boolean; sentPostcard: boolean };
  onEndDay: () => void;
  onGoManage: () => void;
}) {
  const home = state.homes[0];
  const nextDays: number[] = [preview.day + 1, preview.day + 2, preview.day + 3];
  const showFirstDay = state.log.length === 0;
  const eventId = preview.eventId as EventId;

  return (
    <>
      {showFirstDay && (
        <section className="card col me">
          <h2>Your first day</h2>
          <ol className="steps">
            <li className={firstDay.priceSet ? 'done' : ''}>Set a friendly first price (in Manage)</li>
            <li className={firstDay.welcomed ? 'done' : ''}>Welcome your first guest</li>
            <li className={firstDay.sentPostcard ? 'done' : ''}>Send your first postcard</li>
          </ol>
        </section>
      )}

      <Ph label="House scene" height={150} />

      <section className="card col me">
        <h2>Today</h2>
        <div className="sp">
          <b>{CONFIG.events[eventId].label}</b>
          <span className="m">{eventDescription(eventId, CONFIG)}</span>
        </div>
        <h2>Arriving guests</h2>
        {preview.arrivals.length === 0 && <p className="m" style={{ margin: 0 }}>Nobody is arriving today.</p>}
        {preview.arrivals.map((a) => (
          <div className="sp" key={a.id}>
            <span>{CONFIG.segments[a.segment].label}</span>
            <span className="m">up to {Math.round(a.effectiveBudget)} coins</span>
            {a.fits ? (
              <span className="tag ok">fits at {home.rate}</span>
            ) : (
              <span className="tag bad">
                {a.blockers.length > 0 ? a.blockers.join('; ') : 'too pricey for them'}
              </span>
            )}
          </div>
        ))}
      </section>

      <section className="card col">
        <h2>Forecast</h2>
        <ul style={{ paddingLeft: 0, listStyle: 'none', margin: 0 }}>
          <li>
            <b>Today</b> <span className="m">{CONFIG.events[eventId].label}</span>
          </li>
          {nextDays.map((d) => {
            const ev = eventForDay(CONFIG, state.seed, d);
            return (
              <li key={d}>
                <b>In {d - state.day} days</b> <span className="m">{CONFIG.events[ev].label}</span>
              </li>
            );
          })}
        </ul>
        <span className="m">Events explain their effect when they arrive; they are never a penalty for you alone.</span>
      </section>

      <section className="card col">
        <h2>Town situation</h2>
        <Bar label="Noise" value={home.noise} max={10} />
        <Bar label="Amenities" value={home.amenities} max={10} />
      </section>

      <div className="row">
        <button className="pri fill" onClick={onEndDay}>
          Welcome guests and end the day
        </button>
        <button onClick={onGoManage}>Manage</button>
      </div>
    </>
  );
}
