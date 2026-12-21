// Join screen (design: join_mobile + join_desktop, adapted per feedback).
// The header text spans the full width; the invite image and the join card
// align edge to edge — side by side on desktop, stacked on mobile.

import { useState } from 'react';
import { Button, Icon, Page } from '../ui/bits';
import { IMAGES } from '../cohosts';

export function Join({
  hasSave,
  savedName,
  onJoin,
  onContinue,
}: {
  hasSave: boolean;
  savedName?: string;
  onJoin: (name: string) => void;
  onContinue: () => void;
}) {
  const [name, setName] = useState(savedName ?? '');

  return (
    <Page maxW="md:max-w-5xl" className="md:justify-center">
      {/* Header spread across the entire width */}
      <header className="flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-gutter-md">
          <div className="w-16 h-16 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shadow-md shrink-0">
            <Icon name="cottage" className="text-display-lg-mobile" />
          </div>
          <span className="font-body text-label-sm text-light-primary">SuCasa</span>
        </div>
        <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
          You're invited to Porchlight Collective
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          Maya (Utrecht) and Mateo (Lisbon) are already hosting. Run a tiny guesthouse in your real
          town—two minutes a day, no streaks, no pressure.
        </p>
      </header>

      {/* Image and join card, edge-aligned: 2 columns on desktop, stacked on mobile */}
      <div className="w-full flex flex-col gap-gutter-lg md:grid md:grid-cols-2 md:gap-gutter-xl md:items-center">
        <div className="rounded-xl overflow-hidden shadow-md border border-light-outline-variant/40">
          <img
            src={IMAGES.treehut}
            alt="Pixar-style sunlit treehut guesthouse"
            className="w-full h-56 md:h-72 object-cover"
          />
        </div>

        <main className="flex flex-col gap-gutter-lg">
          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-lg md:p-gutter-xl shadow-md border border-light-outline-variant/40 flex flex-col gap-gutter-md md:gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="player-name" className="font-body text-label-lg text-light-on-surface">
                Your name
              </label>
              <input
                id="player-name"
                type="text"
                value={name}
                placeholder="How your friends know you"
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="group-code" className="font-body text-label-lg text-light-on-surface">
                Group code
              </label>
              <input
                id="group-code"
                type="text"
                value="PORCH-482"
                readOnly
                className="w-full rounded-lg border border-light-outline-variant/60 bg-light-surface-container px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface-variant"
              />
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => onJoin(name.trim() || 'Sam')}
            >
              <Icon name="door_open" className="text-title-lg" />
              <span className="font-body text-label-lg">Join the group</span>
            </Button>

            <p className="font-body text-body-sm text-light-on-surface-variant text-center text-pretty">
              No account or password needed. Your personal link is your key, so save it.
            </p>
          </article>

          {hasSave && (
            <article className="rounded-xl bg-light-surface-container-low p-gutter-lg flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                Been here before? Continue from your saved game.
              </p>
              <Button
                variant="secondary"
                className="w-full md:w-auto shrink-0"
                onClick={onContinue}
              >
                <span className="font-body text-label-lg">Continue as {savedName ?? 'Sam'}</span>
              </Button>
            </article>
          )}
        </main>
      </div>
    </Page>
  );
}
