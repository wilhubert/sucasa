// Guest reviews (design: reviews_mobile + reviews_desktop). Mobile stacks
// summary, reviews, insight, CTA; desktop puts the reviews in a wide left
// column and summary + insight + CTA in the right one.

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { DayPreview, GameState, ReviewBreakdown } from '../../engine/types';
import { canHostReply } from '../../engine/reviews';
import { Button, Icon, Page } from '../ui/bits';
import type { ReactNode } from 'react';
import { archetypeLabelOf, guestById } from '../data/guests';
import { CO_HOSTS } from '../cohosts';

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
  nav,
  onBack,
  onManage,
  onReply,
}: {
  state: GameState;
  preview: DayPreview;
  houseTitle: string;
  /** Core loop nav pill (desktop header; mobile uses the App bottom bar). */
  nav?: ReactNode;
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

  // The design's "Golden Guest" chain-gift card: a 5-star VIP critic review.
  // The recommendation is visual feedback only for now — persisting the
  // +$40 chain bonus needs an engine hook + App prop (see screen notes).
  const [sentGifts, setSentGifts] = useState<Record<string, string>>({});

  return (
    <Page maxW="md:max-w-5xl" className="pb-24 md:pb-gutter-xl">
      <header className="flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
          <button
            type="button"
            aria-label="Back to guesthouse"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-light-surface-container-high text-light-on-surface flex items-center justify-center shrink-0 hover:bg-light-surface-container-highest transition-colors"
          >
            <Icon name="arrow_back" />
          </button>
          <img
            src="/images/sucasa-logo.jpg"
            alt="SuCasa"
            className="w-11 h-11 md:w-14 md:h-14 rounded-full object-cover shrink-0 shadow-sm"
          />
          <div className="min-w-0">
            <span className="font-body text-label-sm text-light-primary">
              Checkout · {houseTitle && <span className="hidden md:inline">{houseTitle} · </span>}
              SuCasa
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Guest reviews
            </h1>
          </div>
        </div>
        {nav && <div className="hidden md:block shrink-0">{nav}</div>}
        <div className="inline-flex items-center gap-gutter-xs md:gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container">
          <Icon name="star" className="text-base md:text-lg" />
          <span className="font-mono text-mono-sm md:text-mono-md tabular-nums">
            {rating}
            <span className="hidden md:inline"> Rating</span>
          </span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg md:grid md:grid-cols-[1.2fr_1fr] md:gap-gutter-xl md:items-start">
        {/* Summary strip: first on mobile, top of the right column on desktop.
            `contents` on mobile lets its children join the column flow. */}
        <aside className="contents md:flex md:flex-col md:gap-gutter-lg md:col-start-2 md:row-start-1">
          <section
            className="order-1 md:order-none rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-sm border border-light-outline-variant/40 grid grid-cols-2 gap-gutter-md"
            aria-label="Review summary"
          >
            <div className="rounded-lg bg-light-surface-container-low p-gutter-md">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Guesthouse rating
              </span>
              <div className="flex items-center gap-gutter-xs mt-gutter-xs">
                <Icon name="star" className="text-light-primary text-xl md:text-2xl" />
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {rating}
                </span>
              </div>
            </div>
            <div className="rounded-lg bg-light-surface-container-low p-gutter-md">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                <span className="md:hidden">Added to shared pot</span>
                <span className="hidden md:inline">Shared pot</span>
              </span>
              <div className="flex items-center gap-gutter-xs mt-gutter-xs">
                <Icon name="savings" className="text-success text-xl md:text-2xl" />
                <span className="font-mono text-mono-md text-success tabular-nums">
                  {`+$${lastStayCoins}`}
                </span>
              </div>
            </div>
          </section>

          {/* Insight */}
          {reviews.length > 0 && (
            <section
              className="order-3 md:order-none rounded-xl bg-light-surface-container-low p-gutter-lg md:p-gutter-xl border border-light-outline-variant/40 flex items-start gap-gutter-md"
              aria-label="Review insight"
            >
              <Icon name="lightbulb" className="text-light-tertiary text-2xl shrink-0" />
              <div>
                <h2 className="font-body text-title-md md:font-headline md:text-headline-md text-light-on-surface">
                  What changed it
                </h2>
                <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty mt-gutter-xs">
                  Both stays loved your cleanliness and fair price, and both mentioned street
                  noise. Soundproofing the shutters will lift your next rating.
                </p>
              </div>
            </section>
          )}

          {/* Next */}
          <div className="order-4 md:order-none">
            <Button variant="primary" size="lg" className="w-full" onClick={onManage}>
              <span className="font-body text-label-lg">Next: manage and grow</span>
              <Icon name="arrow_forward" className="text-lg" />
            </Button>
          </div>
        </aside>

        {/* Reviews: main flow on mobile, wide left column on desktop */}
        <section
          className="order-2 md:order-none md:col-start-1 md:row-start-1 flex flex-col gap-gutter-sm md:gap-gutter-md"
          aria-label="Individual guest reviews"
        >
          <h2 className="font-headline text-headline-md text-light-on-surface">
            This morning&rsquo;s checkouts
          </h2>
          {reviews.length === 0 && (
            <div className="rounded-xl bg-light-surface-container-lowest p-gutter-lg border border-light-outline-variant/40">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                No reviews yet—your first guests will leave some stars.
              </p>
            </div>
          )}
          {reviews.map(({ review: r, index }) => {
            const seg = CONFIG.segments[r.guestSegment];
            const persona = guestById(r.personaId);
            const isGolden = persona?.archetype === 'vipCritic' && r.score >= 4.95;
            const giftKey = `${r.day}-${index}`;
            const sentGift = sentGifts[giftKey];
            const sentCoHost = CO_HOSTS.find((c) => c.name === sentGift);
            const replyOptions = canHostReply(CONFIG, r)
              ? CONFIG.reviews.options.filter((o) => o.cost <= state.pot)
              : [];
            return (
              <article
                key={giftKey}
                className={`rounded-xl bg-light-surface-container-lowest p-gutter-lg border flex flex-col gap-gutter-sm ${
                  isGolden
                    ? 'border-light-primary/40 shadow-sm'
                    : 'border-light-outline-variant/40 md:shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
                    {persona ? (
                      <img
                        src={persona.avatar}
                        alt={persona.name}
                        className={`w-11 h-11 md:w-12 md:h-12 rounded-full object-cover shrink-0 ring-2 ${
                          isGolden ? 'ring-light-primary/50' : 'ring-light-outline-variant/40'
                        }`}
                      />
                    ) : (
                      <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-light-surface-container-high ring-2 ring-light-outline-variant/40 flex items-center justify-center shrink-0">
                        <Icon name="person" className="text-light-on-surface-variant text-xl" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-gutter-xs">
                        <h3 className="font-body text-title-md md:text-title-lg text-light-on-surface truncate">
                          {persona ? persona.name : seg.label} · Day {r.day}
                        </h3>
                        {isGolden && (
                          <span className="px-gutter-sm py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm shrink-0">
                            Golden Guest
                          </span>
                        )}
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {persona
                          ? `${archetypeLabelOf(persona)} · from ${persona.originCity}`
                          : SEGMENT_LABEL_NOTE[r.guestSegment] ?? 'Checked out this morning'}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-mono text-mono-sm md:text-mono-md tabular-nums shrink-0 ${
                      isGolden
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-secondary-container text-light-on-secondary-container'
                    }`}
                  >
                    <Icon name="star" className="text-sm md:text-base" />
                    {r.score.toFixed(1)}
                  </span>
                </div>
                <p className="font-body text-body-sm md:text-body-md text-light-on-surface-variant text-pretty">
                  &ldquo;{r.comment}&rdquo;
                </p>
                <div className="flex flex-wrap gap-gutter-xs">
                  {factorChips(r.breakdown).map((c) => (
                    <span
                      key={c.label}
                      className={`px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full font-body text-label-sm ${
                        c.positive
                          ? 'bg-light-surface-container-high text-success'
                          : 'bg-light-surface-container-low border border-warning/40 text-light-primary'
                      }`}
                    >
                      {c.label}
                    </span>
                  ))}
                  {persona && r.breakdown.mismatch !== undefined && r.breakdown.mismatch < 0 && (
                    <span className="px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full font-body text-label-sm bg-light-surface-container-low border border-warning/40 text-light-primary">
                      -Picky guest
                    </span>
                  )}
                  {persona && r.breakdown.mismatch === 0 && (
                    <span className="px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full font-body text-label-sm bg-light-surface-container-high text-success">
                      +Won over
                    </span>
                  )}
                </div>

                {/* Golden Guest: recommend the happy guest to a co-host */}
                {isGolden && !sentCoHost && (
                  <div className="pt-gutter-xs md:pt-gutter-sm border-t border-light-outline-variant/40 flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-sm text-light-primary">
                      Recommend to a co-host (+$40 chain bonus):
                    </span>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {CO_HOSTS.map((coHost, i) => (
                        <button
                          key={coHost.id}
                          type="button"
                          onClick={() => setSentGifts((prev) => ({ ...prev, [giftKey]: coHost.name }))}
                          className={
                            i === 0
                              ? 'px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-body text-label-sm hover:bg-light-primary-container transition-colors'
                              : 'px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-high transition-colors'
                          }
                        >
                          {`Send to ${coHost.name}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {isGolden && sentCoHost && (
                  <div className="pt-gutter-xs md:pt-gutter-sm border-t border-light-outline-variant/40 flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-sm text-light-primary">
                      Golden Guest recommended:
                    </span>
                    <p className="font-body text-body-sm text-success text-pretty">
                      {`Sent ${persona?.name ?? 'your guest'} to ${sentCoHost.name} (${sentCoHost.city}) — “Loved our stay!” (+$40 chain bonus)`}
                    </p>
                  </div>
                )}

                {/* Host reply to recover fame */}
                {r.replied && r.replyText ? (
                  <div className="pt-gutter-xs md:pt-gutter-sm border-t border-light-outline-variant/40 flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-sm text-light-primary">
                      {`Your reply · +${CONFIG.reviews.replyFameRecovery} fame recovered`}
                    </span>
                    <p className="font-body text-body-sm text-success text-pretty">
                      &ldquo;{r.replyText}&rdquo;
                    </p>
                  </div>
                ) : replyOptions.length > 0 ? (
                  <div className="pt-gutter-xs md:pt-gutter-sm border-t border-light-outline-variant/40 flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-sm text-light-primary">
                      {`Reply to win back ${CONFIG.reviews.replyFameRecovery} fame — one tap:`}
                    </span>
                    <div className="flex flex-wrap gap-gutter-xs">
                      {replyOptions.map((option, i) => (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => onReply(index, option.id)}
                          className={
                            i === 0
                              ? 'px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full border border-light-primary/40 bg-light-surface-container-low text-light-on-surface font-body text-label-sm hover:bg-light-secondary-container transition-colors'
                              : 'px-gutter-sm md:px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-high transition-colors'
                          }
                        >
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
      </main>
    </Page>
  );
}
