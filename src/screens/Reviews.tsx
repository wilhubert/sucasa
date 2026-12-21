// Guest reviews (design: reviews_mobile + reviews_desktop). Mobile stacks
// summary, reviews, insight, CTA; desktop puts the reviews in a wide left
// column and summary + insight + CTA in the right one.

import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState, ReviewBreakdown } from '../../engine/types';
import { canHostReply } from '../../engine/reviews';
import { Button, Card, Icon, Page, Stars } from '../ui/bits';
import { archetypeLabelOf, guestById } from '../data/guests';

const SEGMENT_LABEL_NOTE: Record<string, string> = {
  budget: 'Passing through town',
  couple: 'Quiet canal strolls',
  family: 'Here for the space',
  business: 'In town for work',
};

const ADJUST_LABEL: Partial<Record<keyof Omit<ReviewBreakdown, 'total'>, string>> = {
  critic: 'Critic verdict',
  amenityIssue: 'Broken amenity',
  request: 'Declined request',
};

function factorChips(breakdown: ReviewBreakdown): { label: string; positive: boolean }[] {
  const entries: [keyof Omit<ReviewBreakdown, 'total'>, number][] = [
    ['cleanliness', breakdown.cleanliness],
    ['comfort', breakdown.comfort],
    ['amenities', breakdown.amenities],
    ['noise', breakdown.noise],
    ['priceValue', breakdown.priceValue],
    ['suspicion', breakdown.suspicion],
    ['critic', breakdown.critic ?? 0],
    ['amenityIssue', breakdown.amenityIssue ?? 0],
    ['request', breakdown.request ?? 0],
  ];
  return entries
    .filter(([, v]) => Math.abs(v) >= 0.15)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 3)
    .map(([key, v]) => ({
      label: `${v >= 0 ? '+' : '-'}${
        key === 'priceValue'
          ? 'Price'
          : key === 'amenities'
            ? 'Things to do'
            : ADJUST_LABEL[key] ?? key[0].toUpperCase() + key.slice(1)
      }`,
      positive: v >= 0,
    }));
}

export function Reviews({
  state,
  preview,
  houseTitle,
  onBack,
  onManage,
  onReply,
}: {
  state: GameState;
  preview: DayPreview;
  houseTitle: string;
  onBack: () => void;
  onManage: () => void;
  /** Posts a host reply under the review at home.reviews[reviewIndex]. */
  onReply: (reviewIndex: number, optionId: string) => void;
}) {
  const home = state.homes[0];
  // Newest first for display, but each keeps its index into home.reviews so
  // replies land on the right review.
  const reviews = home.reviews
    .map((review, index) => ({ review, index }))
    .slice(-4)
    .reverse();
  const lastStayCoins = state.log.slice(-1)[0]?.homes.find((h) => h.homeId === home.id)?.income ?? 0;
  const rating = preview.rating !== null ? preview.rating.toFixed(1) : 'New';

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Button variant="icon" aria-label="Back" onClick={onBack}>
            <Icon name="arrow_back" />
          </Button>
          <div>
            <span className="font-body text-label-sm text-light-primary">Checkout · SuCasa</span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Guest reviews
            </h1>
          </div>
        </div>
        <div className="inline-flex items-center gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="star" className="text-base md:text-lg" />
          <span className="font-mono text-mono-sm md:text-mono-md tabular-nums">{rating}</span>
        </div>
      </header>

      <main className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-gutter-lg md:gap-gutter-xl md:items-start">
        {/* Summary strip: first on mobile, top-right on desktop */}
        <section
          className="order-1 md:order-none md:col-start-2 md:row-start-1 rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-sm border border-light-outline-variant/40 grid grid-cols-2 gap-gutter-md"
          aria-label="Review summary"
        >
          <div className="rounded-lg bg-light-surface-container-low p-gutter-md">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              {houseTitle} rating
            </span>
            <div className="flex items-center gap-gutter-xs mt-gutter-xs">
              <Icon name="star" fill className="text-light-primary text-xl" />
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                {rating}
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-light-surface-container-low p-gutter-md">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Added to shared pot
            </span>
            <div className="flex items-center gap-gutter-xs mt-gutter-xs">
              <Icon name="savings" className="text-success text-xl" />
              <span className="font-mono text-mono-md text-success tabular-nums">
                +${lastStayCoins}
              </span>
            </div>
          </div>
        </section>

        {/* Reviews: main flow on mobile, wide left column on desktop */}
        <section
          className="order-2 md:order-none md:col-start-1 md:row-start-1 md:row-span-3 flex flex-col gap-gutter-sm"
          aria-label="Individual guest reviews"
        >
          <h2 className="font-headline text-headline-md text-light-on-surface">
            This morning's checkouts
          </h2>
          {reviews.length === 0 && (
            <Card className="!bg-light-surface-container-low">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No reviews yet—your first guests will leave some stars.
              </p>
            </Card>
          )}
          {reviews.map(({ review: r, index }) => {
            const seg = CONFIG.segments[r.guestSegment];
            const persona = guestById(r.personaId);
            const replyOptions = canHostReply(CONFIG, r)
              ? CONFIG.reviews.options.filter((o) => o.cost <= state.pot)
              : [];
            return (
              <article
                key={`${r.day}-${index}`}
                className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-light-outline-variant/40 flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-md min-w-0">
                    {persona ? (
                      <img
                        src={persona.avatar}
                        alt={persona.name}
                        className="w-12 h-12 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-light-surface-container-high flex items-center justify-center shrink-0">
                        <Icon name="person" className="text-light-on-surface-variant text-xl" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-body text-title-md text-light-on-surface truncate">
                        {persona ? persona.name : seg.label} · Day {r.day}
                      </h3>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {persona
                          ? `${archetypeLabelOf(persona)} · from ${persona.originCity}`
                          : SEGMENT_LABEL_NOTE[r.guestSegment] ?? 'Checked out this morning'}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm tabular-nums shrink-0">
                    <Stars value={r.score} />
                    {r.score.toFixed(1)}
                  </span>
                </div>
                <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty">
                  "{r.comment}"
                </p>
                <div className="flex flex-wrap gap-gutter-xs">
                  {factorChips(r.breakdown).map((c) => (
                    <span
                      key={c.label}
                      className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm ${
                        c.positive
                          ? 'bg-light-surface-container-high text-success'
                          : 'bg-light-surface-container-low border border-warning/40 text-light-primary'
                      }`}
                    >
                      {c.label}
                    </span>
                  ))}
                  {persona && r.breakdown.mismatch !== undefined && r.breakdown.mismatch < 0 && (
                    <span className="px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm bg-light-surface-container-low border border-warning/40 text-light-primary">
                      -Picky guest
                    </span>
                  )}
                  {persona && r.breakdown.mismatch === 0 && (
                    <span className="px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm bg-light-surface-container-high text-success">
                      +Won over
                    </span>
                  )}
                </div>
                {r.replied && r.replyText ? (
                  <div className="flex items-start gap-gutter-sm rounded-lg bg-light-surface-container-low p-gutter-md border border-light-outline-variant/40">
                    <Icon name="reply" className="text-body-md text-light-primary mt-gutter-xs" />
                    <div className="min-w-0">
                      <span className="font-body text-label-sm text-light-primary">
                        Your reply · +{CONFIG.reviews.replyFameRecovery} fame recovered
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface-variant text-pretty mt-gutter-xs">
                        "{r.replyText}"
                      </p>
                    </div>
                  </div>
                ) : replyOptions.length > 0 ? (
                  <div className="flex flex-col gap-gutter-xs rounded-lg bg-light-surface-container-low p-gutter-md border border-light-outline-variant/40">
                    <span className="font-body text-label-sm text-light-on-surface-variant">
                      Reply to win back {CONFIG.reviews.replyFameRecovery} fame — one tap:
                    </span>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {replyOptions.map((option) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => onReply(index, option.id)}
                          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-body text-label-sm shadow-sm hover:opacity-90 active:translate-y-0.5 transition-transform duration-state-change"
                        >
                          <Icon name="quickreply" className="text-sm" />
                          {option.label}
                          {option.cost > 0 ? ` ($${option.cost})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </section>

        {/* Insight */}
        {reviews.length > 0 && (
          <section
            className="order-3 md:order-none md:col-start-2 md:row-start-2 rounded-xl bg-light-surface-container-low p-gutter-lg md:p-gutter-xl border border-light-outline-variant/40 flex items-start gap-gutter-md"
            aria-label="Review insight"
          >
            <Icon name="lightbulb" className="text-light-tertiary text-2xl shrink-0" />
            <div>
              <h2 className="font-body text-title-md text-light-on-surface">What changed it</h2>
              <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty mt-gutter-xs">
                Recent guests loved your hospitality and fair price. Keep an eye on noise and
                cleanliness—soundproof shutters will lift your next rating.
              </p>
            </div>
          </section>
        )}

        {/* Next */}
        <div className="order-4 md:order-none md:col-start-2 md:row-start-3">
          <Button variant="primary" size="lg" className="w-full" onClick={onManage}>
            <span className="font-body text-label-lg">Next: manage and grow</span>
            <Icon name="arrow_forward" className="text-lg" />
          </Button>
        </div>
      </main>
    </Page>
  );
}
