// Guest Directory: the full 60-persona roster with portraits, one section
// per archetype. Also shows your co-hosts' red-flag warnings, so hosts can
// study who might apply next.

import type { GameState } from '../../engine/types';
import { Button, Card, Icon, Page } from '../ui/bits';
import { ARCHETYPES, GUESTS, type ArchetypeId } from '../data/guests';

export function GuestDirectory({
  state,
  onBack,
}: {
  state: GameState;
  onBack: () => void;
}) {
  const flagged = new Set(state.flaggedPersonas ?? []);
  const archetypes = Object.keys(ARCHETYPES) as ArchetypeId[];

  return (
    <Page maxW="md:max-w-5xl">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <Button variant="icon" aria-label="Back to overview" onClick={onBack}>
            <Icon name="arrow_back" />
          </Button>
          <div>
            <span className="font-body text-label-sm text-light-primary">
              {state.groupName} · SuCasa
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Guest directory
            </h1>
          </div>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm">
          <Icon name="groups" className="text-base" />
          {GUESTS.length} guests · {archetypes.length} archetypes
        </span>
      </header>

      <main className="flex flex-col gap-gutter-lg">
        {archetypes.map((id) => {
          const archetype = ARCHETYPES[id];
          const guests = GUESTS.filter((g) => g.archetype === id);
          return (
            <section key={id} aria-label={archetype.label} className="flex flex-col gap-gutter-sm">
              <div className="flex items-baseline justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {archetype.label}
                </h2>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  {archetype.blurb}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-gutter-sm">
                {guests.map((g) => (
                  <article
                    key={g.id}
                    className="rounded-xl bg-light-surface-container-lowest p-gutter-md border border-light-outline-variant/40 flex flex-col items-center gap-gutter-xs text-center shadow-sm"
                  >
                    <img
                      src={g.avatar}
                      alt={`${g.name}, ${archetype.label} from ${g.originCity}`}
                      className="w-16 h-16 rounded-full object-cover shadow-sm"
                    />
                    <h3 className="font-body text-title-md text-light-on-surface leading-tight">
                      {g.name}
                    </h3>
                    <p className="font-body text-label-sm text-light-on-surface-variant">
                      {g.originCity} · {g.stayNights} night{g.stayNights === 1 ? '' : 's'}
                    </p>
                    {flagged.has(g.id) && (
                      <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low border border-warning/50 text-light-primary font-body text-label-sm">
                        <Icon name="flag" className="text-sm" />
                        co-hosts warned
                      </span>
                    )}
                  </article>
                ))}
              </div>
            </section>
          );
        })}

        <Card className="!bg-light-surface-container-low">
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            Portraits come straight from the guesthouse photo album — the same faces you
            host on Today's Guests, greet again on Welcome back, and read on Reviews.
          </p>
        </Card>
      </main>
    </Page>
  );
}
