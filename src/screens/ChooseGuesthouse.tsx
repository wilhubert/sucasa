// Choose your guesthouse (design: choose_guesthouse_mobile + _desktop).
// Mobile: horizontal option rows. Desktop: the export's 4-column grid of
// vertical cards (image on top, Selected/Select chip at the foot).

import { useState } from 'react';
import { CONFIG } from '../../engine/config';
import type { GroupId, LocationPresetId } from '../../engine/types';
import { Button, Card, Icon, Page } from '../ui/bits';
import { IMAGES } from '../cohosts';

interface Option {
  key: string;
  title: string;
  blurb: string;
  img: string;
  group: GroupId;
  accommodation: string;
  locked?: boolean;
}

const OPTIONS: Option[] = [
  {
    key: 'houseboat',
    title: 'Houseboat',
    blurb: 'Charming and well known on the canal, but small.',
    img: IMAGES.houseboat,
    group: 'exotic',
    accommodation: 'houseboat',
  },
  {
    key: 'apartment',
    title: 'Apartment',
    blurb: 'Central with plenty nearby, but lively at night.',
    img: IMAGES.loft,
    group: 'pristine',
    accommodation: 'apartment',
  },
  {
    key: 'cottage',
    title: 'Cottage',
    blurb: 'Quiet and cheap to run, with fewer guests nearby.',
    img: IMAGES.cottage,
    group: 'cozy',
    accommodation: 'cottage',
  },
  {
    key: 'manor',
    title: 'Manor wing',
    blurb: 'Unlocks at level 5. Start with one wing, restore the rest.',
    img: IMAGES.manor,
    group: 'heritage',
    accommodation: 'manorWing',
    locked: true,
  },
];

const FEELS: { id: LocationPresetId; label: string }[] = [
  { id: 'quietSuburb', label: 'Quiet suburb' },
  { id: 'canalSide', label: 'Canal side' },
  { id: 'oldTown', label: 'Old town' },
  { id: 'stationArea', label: 'Station area' },
];

export interface GuesthouseChoice {
  group: GroupId;
  accommodation: string;
  location: LocationPresetId;
}

export function ChooseGuesthouse({
  cityLabel,
  onChoose,
  onBack,
}: {
  cityLabel: string;
  onChoose: (choice: GuesthouseChoice) => void;
  onBack: () => void;
}) {
  const [selected, setSelected] = useState<Option>(OPTIONS[0]);
  const [feel, setFeel] = useState<LocationPresetId>('canalSide');
  const heritageLevel = CONFIG.heritageUnlock.hospitalityLevel;

  return (
    <Page>
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Button variant="icon" aria-label="Back" onClick={onBack} className="shrink-0">
            <Icon name="arrow_back" />
          </Button>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Choose your guesthouse
            </h1>
            <p className="hidden md:block font-body text-body-md text-light-on-surface-variant text-pretty">
              Matched to {cityLabel}: canals, a lively centre, and green edges. You can switch in
              your first 3 days.
            </p>
            <p className="md:hidden font-body text-body-sm text-light-on-surface-variant text-pretty">
              Matched to {cityLabel}. You can switch in your first 3 days.
            </p>
          </div>
        </div>
        <span className="font-body text-label-sm md:text-label-lg text-light-on-surface-variant shrink-0">
          Step 2 of 3 · SuCasa
        </span>
      </header>

      <main className="flex flex-col gap-gutter-md md:gap-gutter-lg">
        {/* Option cards: horizontal rows on mobile, 4-column grid on desktop */}
        <div className="grid gap-gutter-md md:grid-cols-2 lg:grid-cols-4 md:gap-gutter-lg items-stretch">
          {OPTIONS.map((opt) => {
            const isSelected = selected.key === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                disabled={opt.locked}
                onClick={() => setSelected(opt)}
                aria-pressed={isSelected}
                className={`text-left rounded-xl p-gutter-md md:p-gutter-lg flex md:flex-col items-center md:items-stretch justify-between gap-gutter-md transition-colors duration-state-change ${
                  isSelected
                    ? 'bg-light-surface-container-lowest shadow-md border-2 border-light-primary'
                    : opt.locked
                      ? 'bg-light-surface-container shadow-none border border-transparent cursor-not-allowed'
                      : 'bg-light-surface-container-low shadow-sm border border-transparent hover:bg-light-surface-container-lowest'
                }`}
              >
                <div className="flex items-center gap-gutter-md md:flex-col md:gap-gutter-md w-full min-w-0">
                  <img
                    src={opt.img}
                    alt={opt.title}
                    className={`w-24 h-20 md:w-full md:h-40 object-cover rounded-lg shrink-0 ${
                      opt.locked ? 'opacity-75' : ''
                    }`}
                  />
                  <div className="min-w-0 flex-1 md:w-full flex flex-col gap-gutter-xs">
                    {opt.locked ? (
                      <div className="flex items-center gap-gutter-xs">
                        <Icon name="lock" className="text-body-md text-light-on-surface-variant" />
                        <h2 className="font-body text-title-lg text-light-on-surface">
                          {opt.title}
                        </h2>
                      </div>
                    ) : (
                      <h2 className="font-body text-title-lg text-light-on-surface">{opt.title}</h2>
                    )}
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      {opt.blurb}
                    </p>
                    {opt.locked && (
                      <span className="font-body text-label-sm text-light-on-surface-variant">
                        Unlocks at Hospitality level {heritageLevel}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`hidden md:block px-gutter-md py-gutter-xs rounded-full text-center font-body text-label-sm shrink-0 ${
                    opt.locked
                      ? 'bg-light-surface-container-highest text-light-on-surface-variant'
                      : isSelected
                        ? 'bg-light-primary/10 text-light-primary'
                        : 'bg-light-surface-container-highest text-light-on-surface'
                  }`}
                >
                  {opt.locked ? 'Locked' : isSelected ? 'Selected' : 'Select'}
                </span>
              </button>
            );
          })}
        </div>

        <Card className="flex flex-col gap-gutter-sm">
          <span className="font-body text-label-sm text-light-on-surface-variant">
            Neighborhood feel
          </span>
          <div className="flex flex-wrap gap-gutter-xs">
            {FEELS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFeel(f.id)}
                aria-pressed={feel === f.id}
                className={`px-gutter-sm py-gutter-xs rounded-full font-body text-label-sm transition-colors duration-state-change ${
                  feel === f.id
                    ? 'bg-light-secondary-container text-light-on-secondary-container'
                    : 'bg-light-surface-container-high text-light-on-surface'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-mono-sm text-light-tertiary tabular-nums">
            Noise {CONFIG.locations[feel].noise}/10 · Things to do {CONFIG.locations[feel].amenities}/10
            /10
          </span>
        </Card>

        <Button
          variant="primary"
          size="lg"
          className="w-full"
          onClick={() =>
            onChoose({
              group: selected.group,
              accommodation: selected.accommodation,
              location: feel,
            })
          }
        >
          <span className="font-body text-label-lg">Choose {selected.title}</span>
        </Button>
      </main>
    </Page>
  );
}
