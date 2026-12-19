// Wireframe 2 Your guesthouse: scene, today's guests with budgets, 3-day
// forecast with its effect explained, town situation, Welcome guests / Manage.
// Also hosts the wireframe D first-day guided steps.

import { CONFIG } from '../../engine/config';
import type { DayPreview, EventId, GameState } from '../../engine/types';
import { eventForDay } from '../../engine/guests';
import { Scene } from '../components/Scene';
import { Bar } from '../components/bits';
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

  return (
    <div className="screen">
      {showFirstDay && (
        <section className="card firstday">
          <h2>Your first day</h2>
          <p className="muted small">Three small steps to open the doors.</p>
          <ol className="steps">
            <li className={firstDay.priceSet ? 'done' : ''}>Set a friendly first price (in Manage)</li>
            <li className={firstDay.welcomed ? 'done' : ''}>Welcome your first guest</li>
            <li className={firstDay.sentPostcard ? 'done' : ''}>Send your first postcard</li>
          </ol>
        </section>
      )}

      <section className="card">
        <Scene group={home.group} />
        <h2>
          {CONFIG.groups[home.group].accommodations.find((a) => a.id === home.accommodation)?.label} ·{' '}
          {CONFIG.locations[home.location].label}
        </h2>
        <p className="muted small">Nightly rate {home.rate} coins · level {home.level} · {home.totalStays} stays so far</p>
      </section>

      <section className="card">
        <h3>Today: {CONFIG.events[preview.eventId as EventId].label}</h3>
        <p className="muted small">{eventDescription(preview.eventId as EventId, CONFIG)}</p>

        <h3>Arriving guests</h3>
        {preview.arrivals.length === 0 && <p className="muted small">Nobody is arriving today.</p>}
        <ul className="arrivals">
          {preview.arrivals.map((a) => (
            <li key={a.id} className={a.fits ? 'arrival fits' : 'arrival'}>
              <span className="arrival-segment">{CONFIG.segments[a.segment].label}</span>
              <span className="muted">up to {Math.round(a.effectiveBudget)} coins</span>
              {a.fits ? (
                <span className="tag ok">fits at {home.rate}</span>
              ) : (
                <span className="tag bad">{a.blockers.length > 0 ? a.blockers.join('; ') : 'too pricey for them'}</span>
              )}
            </li>
          ))}
        </ul>

        <h3>Forecast</h3>
        <ul className="forecast">
          <li>
            <strong>Today</strong> <span className="muted">{CONFIG.events[preview.eventId as EventId].label} — {eventDescription(preview.eventId as EventId, CONFIG)}</span>
          </li>
          {nextDays.map((d) => {
            const ev = eventForDay(CONFIG, state.seed, d);
            return (
              <li key={d}>
                <strong>In {d - state.day} days</strong>{' '}
                <span className="muted">
                  {CONFIG.events[ev].label} — {eventDescription(ev, CONFIG)}
                </span>
              </li>
            );
          })}
        </ul>

        <h3>Town situation</h3>
        <Bar label="Noise" value={home.noise} max={10} />
        <Bar label="Amenities" value={home.amenities} max={10} />

        <div className="row endday-buttons">
          <button className="primary" onClick={onEndDay}>
            Welcome guests and end the day
          </button>
          <button onClick={onGoManage}>Manage</button>
        </div>
      </section>
    </div>
  );
}
