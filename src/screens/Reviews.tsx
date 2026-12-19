// Wireframe 3 Reviews: each guest leaves stars and a short comment with what
// helped and hurt, income, and one line on what moved the rating.

import { CONFIG } from '../../engine/config';
import type { GameState, Review, StayResult } from '../../engine/types';
import { ratingOf } from '../../engine/reviews';
import { Stars } from '../components/bits';
import { topFactors } from './shared';

export function Reviews({ state }: { state: GameState }) {
  const home = state.homes[0];
  const rating = ratingOf(CONFIG, home);
  const stays: { day: number; income: number; review: Review }[] = state.log.flatMap((l) =>
    l.homes
      .find((h) => h.homeId === home.id)
      ?.results.filter((r): r is StayResult & { review: Review } => r.status === 'success' && r.review !== undefined)
      .map((r) => ({ day: l.day, income: r.income, review: r.review })) ?? []
  );

  return (
    <div className="screen">
      <section className="card">
        <h2>Reviews</h2>
        <p>
          {rating === null ? (
            <em className="muted">Your rating appears after your first guest. New for now.</em>
          ) : (
            <>
              <Stars value={rating} /> <strong>{rating.toFixed(2)}</strong> <span className="muted small">(average of the last {CONFIG.review.ratingWindow} reviews)</span>
            </>
          )}
        </p>
        {stays.length === 0 && <p className="muted small">No reviews yet.</p>}
        {[...stays].reverse().map((s, i) => (
          <article className="review" key={`${s.day}-${i}`}>
            <header className="review-head">
              <Stars value={s.review.score} />
              <span className="muted small">
                Day {s.day} · {CONFIG.segments[s.review.guestSegment].label} · earned {s.income} coins
              </span>
            </header>
            <p className="review-comment">“{s.review.comment}”</p>
            <p className="muted small">Moved by: {topFactors(s.review.breakdown)}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
