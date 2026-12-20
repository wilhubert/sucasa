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
  const failures = homeLog?.results.filter((r) => r.status !== 'success') ?? [];
  const tomorrowEventId = tomorrow.eventId as EventId;

  return (
    <div className="overlay" role="dialog" aria-label="End of day">
      <div className="card col me">
        <h2>Day {log.day} recap</h2>
        {successes.length === 0 && <p className="m" style={{ margin: 0 }}>No guests stayed today.</p>}
        {successes.map((r, i) => (
          <div key={i}>
            <div className="sp">
              <b>{CONFIG.segments[r.guestSegment].label}</b>
              <span>{r.income} coins</span>
            </div>
            {r.review && (
              <div className="sp">
                <Stars value={r.review.score} />
                <span className="m">“{r.review.comment}”</span>
              </div>
            )}
          </div>
        ))}
        {failures.length > 0 && (
          <span className="m">
            {failures.map((r, i) => (
              <span key={i}>
                {CONFIG.segments[r.guestSegment].label}: {r.reason}.{' '}
              </span>
            ))}
          </span>
        )}
        <div className="sp">
          <span>Income</span>
          <b>{homeLog?.income ?? 0}</b>
        </div>
        <div className="sp">
          <span>Spent</span>
          <b>{log.spend}</b>
        </div>
        <div className="sp">
          <span>Pot now</span>
          <b>{log.potAfter} coins</b>
        </div>
        {log.hospitalityXpGained > 0 && (
          <div className="sp">
            <span>Hospitality</span>
            <b>+{log.hospitalityXpGained} xp</b>
          </div>
        )}
        {log.challenges.map((c) => (
          <span className="m" key={c.type}>
            Challenge {CONFIG.challenges.table[c.type].label}: answered with {c.response} ({c.cost} coins,{' '}
            {c.rewardCoins > 0 ? `+${c.rewardCoins} coins` : `${c.rewardRating > 0 ? '+' : ''}${c.rewardRating} rating`}
            ).
          </span>
        ))}
        {log.seasonEnded && <b>The season finished — a scrapbook page was added to your keepsakes.</b>}

        <h2>Send a postcard</h2>
        {sent ? (
          <span className="m">Postcard sent. Thanks for sharing.</span>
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
              <span className="m">Optional — never required.</span>
            </div>
          </>
        )}

        <h2>Tomorrow</h2>
        <div className="sp">
          <b>{CONFIG.events[tomorrowEventId].label}</b>
          <span className="m">{eventDescription(tomorrowEventId, CONFIG)}</span>
        </div>
        <span className="m">
          {tomorrow.arrivals.length > 0
            ? `Arriving: ${tomorrow.arrivals.map((a) => CONFIG.segments[a.segment].label.toLowerCase()).join(', ')}.`
            : 'A quiet day — nobody arriving yet.'}
        </span>
        <span className="m">Daily reminders arrive with the online version.</span>

        <button className="pri wide" onClick={onClose}>
          See you tomorrow
        </button>
      </div>
    </div>
  );
}
