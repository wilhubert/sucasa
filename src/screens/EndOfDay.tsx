// Wireframe 5 End of day: recap, optional postcard prompt, tomorrow teaser,
// daily reminder setting.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayLog, EventId, GameState } from '../../engine/types';
import { previewDay } from '../../engine/tick';
import { Stars } from '../components/bits';
import { eventDescription } from './shared';

export function EndOfDay({
  state,
  log,
  onSendPostcard,
  onClose,
}: {
  state: GameState;
  log: DayLog;
  onSendPostcard: (text: string) => void;
  onClose: () => void;
}) {
  const home = state.homes[0];
  const homeLog = log.homes.find((h) => h.homeId === home.id);
  const tomorrow = previewDay(state, CONFIG);
  const [postcard, setPostcard] = useState('');
  const [sent, setSent] = useState(false);

  const successes = homeLog?.results.filter((r) => r.status === 'success') ?? [];

  return (
    <div className="overlay" role="dialog" aria-label="End of day">
      <div className="overlay-card">
        <h2>Day {log.day} recap</h2>
        {successes.length === 0 ? (
          <p className="muted">No guests stayed today.</p>
        ) : (
          successes.map((r, i) => (
            <p key={i}>
              <strong>{CONFIG.segments[r.guestSegment].label}</strong> stayed for {r.income} coins
              {r.review && (
                <>
                  {' '}
                  — <Stars value={r.review.score} /> “{r.review.comment}”
                </>
              )}
            </p>
          ))
        )}
        {(homeLog?.results ?? []).some((r) => r.status !== 'success') && (
          <p className="muted small">
            {(homeLog?.results ?? [])
              .filter((r) => r.status !== 'success')
              .map((r, i) => (
                <span key={i}>
                  {CONFIG.segments[r.guestSegment].label}: {r.reason}.{' '}
                </span>
              ))}
          </p>
        )}
        <p className="small">
          Income {homeLog?.income ?? 0} · spent {log.spend} · pot now <strong>{log.potAfter} coins</strong>
          {log.hospitalityXpGained > 0 ? ` · +${log.hospitalityXpGained} hospitality xp` : ''}
        </p>
        {log.challenges.map((c) => (
          <p key={c.type} className="small">
            Challenge {CONFIG.challenges.table[c.type].label}: answered with {c.response} ({c.cost} coins,{' '}
            {c.rewardCoins > 0 ? `+${c.rewardCoins} coins` : `${c.rewardRating > 0 ? '+' : ''}${c.rewardRating} rating`}).
          </p>
        ))}
        {log.seasonEnded && (
          <p className="season-note">The season finished — a scrapbook page was added to your keepsakes.</p>
        )}

        <h3>Send a postcard</h3>
        {sent ? (
          <p className="muted small">Postcard sent. Thanks for sharing.</p>
        ) : (
          <>
            <textarea
              value={postcard}
              onChange={(e) => setPostcard(e.target.value)}
              placeholder="A line about today's guest, the weather, or a tip..."
              rows={2}
            />
            <div className="row">
              <button
                disabled={postcard.trim().length === 0}
                onClick={() => {
                  onSendPostcard(postcard.trim());
                  setPostcard('');
                  setSent(true);
                }}
              >
                Send postcard
              </button>
              <span className="muted small">Optional — never required.</span>
            </div>
          </>
        )}

        <h3>Tomorrow</h3>
        <p className="small">
          <strong>{CONFIG.events[tomorrow.eventId as EventId].label}</strong> —{' '}
          {eventDescription(tomorrow.eventId as EventId, CONFIG)}
        </p>
        <p className="muted small">
          {tomorrow.arrivals.length > 0
            ? `Arriving: ${tomorrow.arrivals.map((a) => CONFIG.segments[a.segment].label.toLowerCase()).join(', ')}.`
            : 'A quiet day — nobody arriving yet.'}
        </p>
        <p className="muted small">Daily reminders arrive with the online version.</p>

        <button className="primary" onClick={onClose}>
          See you tomorrow
        </button>
      </div>
    </div>
  );
}
