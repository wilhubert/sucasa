// Choose your starter BnB (design: choose_guesthouse_mobile + _desktop).
// The pills switch between the 3 universal local plays and the 12 global
// spots; the active list renders inline. "Use my location" re-selects the
// first local play; the global pill re-selects the first global spot.

import { useState } from 'react';
import type { GroupId, LocationPresetId } from '../../engine/types';
import { Button, Icon, Page } from '../ui/bits';
import {
  GLOBAL_PROPERTIES,
  LOCAL_PROPERTIES,
  STARTER_BUDGET,
  STARTER_PROPERTIES,
  type StarterProperty,
} from '../properties';

export interface GuesthouseChoice {
  group: GroupId;
  accommodation: string;
  location: LocationPresetId;
  /** Display name of the chosen starter property, e.g. "Passenger Bus". */
  title: string;
  /** Card image of the chosen starter property. */
  img: string;
}

const CARD_BASE =
  'cursor-pointer text-left rounded-xl p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm md:gap-gutter-md md:justify-between transition-all duration-state-change';
const CARD_SELECTED = 'bg-light-surface-container-lowest shadow-md border-2 border-light-primary';
const CARD_IDLE = 'bg-light-surface-container-low shadow-sm border border-light-outline-variant/40';

function BnbCard({
  property,
  selected,
  onSelect,
}: {
  property: StarterProperty;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`${CARD_BASE} ${selected ? CARD_SELECTED : CARD_IDLE}`}
    >
      <div className="flex items-center gap-gutter-md md:flex md:flex-col md:items-stretch md:gap-gutter-sm">
        <img
          src={property.img}
          alt={property.alt}
          className="w-24 h-20 md:w-full md:h-40 object-cover rounded-lg shrink-0"
        />
        <div className="min-w-0 flex-1 md:w-full">
          <div className="flex items-baseline md:items-start justify-between gap-gutter-xs">
            <div className="min-w-0">
              <h2 className="font-body text-title-lg text-light-on-surface">{property.name}</h2>
              <p className="font-body text-label-sm text-light-on-surface-variant">
                {property.place} · Lv. 1–5
              </p>
            </div>
            <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
              {`$${property.price}`}
            </span>
          </div>
        </div>
        {/* Desktop trait list with icons */}
        <ul className="hidden md:flex flex-col gap-1.5 pt-1 text-body-sm font-body w-full">
          {property.traits.map((t) => (
            <li
              key={t.label}
              className={`flex items-center gap-2 ${t.positive ? 'text-success' : 'text-light-secondary'}`}
            >
              <Icon name={t.icon} className="text-base shrink-0" />
              <span>
                <strong>{`${t.label}:`}</strong> {t.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {/* Mobile trait grid, no icons */}
      <div className="grid grid-cols-2 gap-1.5 text-body-sm font-body md:hidden">
        {property.traits.map((t) => (
          <span key={t.label} className={t.positive ? 'text-success' : 'text-light-secondary'}>
            <strong>{`${t.label}:`}</strong> {t.short}
          </span>
        ))}
      </div>
      <span
        className={`hidden md:block px-gutter-md py-gutter-xs rounded-full text-center font-body text-label-sm shrink-0 ${
          selected
            ? 'bg-light-primary/10 text-light-primary'
            : 'bg-light-surface-container-highest text-light-on-surface'
        }`}
      >
        {selected ? 'Selected' : 'Select'}
      </span>
    </button>
  );
}

export function ChooseGuesthouse({
  onChoose,
  onBack,
}: {
  onChoose: (choice: GuesthouseChoice) => void;
  onBack: () => void;
}) {
  const [selectedKey, setSelectedKey] = useState(LOCAL_PROPERTIES[0].key);

  const selected = STARTER_PROPERTIES.find((p) => p.key === selectedKey) ?? STARTER_PROPERTIES[0];
  const isLocal = selected.local;
  const shownProperties = isLocal ? LOCAL_PROPERTIES : GLOBAL_PROPERTIES;

  const pillBase =
    'flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 md:gap-gutter-xs px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md rounded-full font-body text-label-sm transition-colors duration-state-change';
  const pillActive = 'bg-light-primary text-light-on-primary shadow-sm';
  const pillIdle = 'bg-light-surface-container-high text-light-on-surface hover:bg-light-surface-container-highest';

  const select = (property: StarterProperty) => {
    setSelectedKey(property.key);
  };

  return (
    <Page maxW="md:max-w-md lg:max-w-6xl">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-md min-w-0">
          <Button variant="icon" aria-label="Back" onClick={onBack} className="shrink-0">
            <Icon name="arrow_back" />
          </Button>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              Choose your starter BnB
            </h1>
            <p className="hidden md:block font-body text-body-md text-light-on-surface-variant text-pretty">
              Use your location for 3 local plays — your location data is never saved — or pick
              from 12 global starter properties (Lv. 1–5).
            </p>
            <p className="md:hidden font-body text-body-sm text-light-on-surface-variant text-pretty">
              Use your location for 3 universal local plays, or pick any of the 12 global spots
              (Lv. 1–5) within your ${STARTER_BUDGET} budget.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <span className="hidden md:inline-flex items-center gap-1.5 px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm tabular-nums">
            {`Budget: $${STARTER_BUDGET}`}
          </span>
          <span className="font-body text-label-sm md:text-label-lg text-light-on-surface-variant">
            <span className="hidden md:inline">Step 2 of 3 · SuCasa</span>
            <span className="md:hidden">Step 2 of 3</span>
          </span>
        </div>
      </header>

      <main className="flex flex-col gap-gutter-md md:gap-gutter-xl">
        {/* Onboarding mode switch: Use my location (3 local plays) vs 12 global spots */}
        <section
          aria-label="Location or global choice"
          className="md:rounded-xl md:bg-light-surface-container-lowest md:border md:border-light-outline-variant/60 md:p-gutter-md md:shadow-sm md:flex md:flex-col md:gap-gutter-md"
        >
          <div className="flex flex-wrap md:items-center md:justify-between gap-gutter-sm">
            <div className="flex gap-gutter-xs md:gap-gutter-sm w-full md:w-auto">
              <button
                type="button"
                onClick={() => select(LOCAL_PROPERTIES[0])}
                className={`${pillBase} ${isLocal ? pillActive : pillIdle}`}
              >
                <Icon name="my_location" className="text-base" />
                <span className="md:hidden">Use location (3)</span>
                <span className="hidden md:inline">Use my location (3 local plays)</span>
              </button>
              <button
                type="button"
                onClick={() => select(GLOBAL_PROPERTIES[0])}
                className={`${pillBase} ${!isLocal ? pillActive : pillIdle}`}
              >
                <Icon name="public" className="text-base" />
                <span className="md:hidden">Global list (12)</span>
                <span className="hidden md:inline">Or pick from 12 global spots</span>
              </button>
            </div>
            <span className="hidden md:block font-body text-body-sm text-light-on-surface-variant">
              Noise, access, things to do &amp; cuisine are baked into each spot.
            </span>
          </div>

          {/* Active starter BnB list: 3 local plays or 12 global spots */}
          <div
            aria-label={isLocal ? 'Local starter BnBs' : 'Global starter BnBs'}
            className={`flex flex-col gap-gutter-sm md:grid md:gap-gutter-lg md:items-stretch ${
              isLocal ? 'md:grid-cols-3' : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {shownProperties.map((p) => (
              <BnbCard
                key={p.key}
                property={p}
                selected={selectedKey === p.key}
                onSelect={() => select(p)}
              />
            ))}
          </div>
        </section>

        <footer className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md md:pt-gutter-md md:border-t md:border-light-outline-variant/40">
          <p className="hidden md:block font-body text-body-sm text-light-on-surface-variant">
            Every starter property can be upgraded to Lv. 5 (Cleanliness, Insulation &amp;
            Furniture).
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full md:w-auto md:shrink-0"
            onClick={() =>
              onChoose({
                group: selected.group,
                accommodation: selected.accommodation,
                location: selected.location,
                title: selected.name,
                img: selected.img,
              })
            }
          >
            <span className="font-body text-label-lg">
              {`Choose ${selected.name} (${selected.ctaName}) · $${selected.price}`}
            </span>
          </Button>
        </footer>
      </main>
    </Page>
  );
}
