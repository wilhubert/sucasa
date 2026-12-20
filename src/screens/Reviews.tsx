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
    <>
      <section className="card col me">
        <h2>Your rating</h2>
        {rating === null ? (
          <span className="m">Your rating appears after your first guest. New for now.</span>
        ) : (
          <>
            <div className="sp">
              <Stars value={rating} />
              <b>{rating.toFixed(2)}</b>
            </div>
            <span className="m">Average of the last {CONFIG.review.ratingWindow} reviews.</span>
          </>
        )}
      </section>

      {stays.length === 0 && <p className="m">No reviews yet.</p>}
      {[...stays].reverse().map((s, i) => (
        <article className="card col" key={`${s.day}-${i}`}>
          <div className="sp">
            <Stars value={s.review.score} />
            <span className="m">
              Day {s.day} · {CONFIG.segments[s.review.guestSegment].label} · {s.income} coins
            </span>
          </div>
          <p style={{ margin: 0 }}>“{s.review.comment}”</p>
          <span className="m">Moved by: {topFactors(s.review.breakdown)}</span>
        </article>
      ))}
    </>
  );
}
