// Join / invite screen (design: join_mobile + join_desktop).
// Mobile: centered invite header, join card, continue card, footer note.
// Desktop: welcome header with the SuCasa mark, a storybook panel (origin
// story + co-host chat) beside the three entry options (join, continue,
// start a group).

import { useState } from 'react';
import { Button, Icon } from '../ui/bits';

// The origin-story resort illustration from the join_desktop export (same
// hosted-image pattern as the global starter properties in src/properties.ts).
const RESORT_IMG =
  'https://lh3.googleusercontent.com/aida/ALJJyrARDaTD5BbSBd4aslNQzZ_hySrrroo6xZsLnj6aUXf1Wf-Uq3eI_DBKLt4gLRKTrClr05q_8FDya1K0XIMKo3cDjHEXbTJI_sSvOfFRtAaiMI3kTxIQhxqJHuVicxV440ivfUmWn8tcXaiLpS_wJun58ft6qa4iSqtzySf-DbkI5d5P69T-987aUvHxLatGaQdQPqsrIH6lbBTa9XbXF2mziEgbuXdgGaCHteiV53tULA0xGZZ08ATAGd2vdeaoOVw9';

const STORY_CHAT = [
  {
    initials: 'My',
    avatar: 'bg-light-secondary text-light-on-secondary',
    name: 'Maya',
    nameClass: 'text-light-secondary',
    bubble: 'bg-light-surface-container-low border border-light-outline-variant/40',
    text: 'We split the savings pot so everyone gets a starter cut to open their own BnB!',
  },
  {
    initials: 'Mt',
    avatar: 'bg-light-tertiary text-light-on-tertiary',
    name: 'Mateo',
    nameClass: 'text-light-tertiary',
    bubble: 'bg-light-surface-container-low border border-light-outline-variant/40',
    text: 'Every $ we earn goes right back into the shared pot at the end.',
  },
  {
    initials: 'My',
    avatar: 'bg-light-primary text-light-on-primary',
    name: 'Maya',
    nameClass: 'text-light-primary',
    bubble: 'bg-light-secondary-container/60 border border-light-primary/20',
    text: 'Make enough together and we build our private resort and retire!',
  },
];

const NAME_INPUT =
  'w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary';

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
  const [code, setCode] = useState('PORCH-482');

  const join = () => onJoin(name.trim() || 'Sam');

  return (
    <div className="min-h-screen w-full max-w-md md:max-w-5xl mx-auto bg-light-surface flex flex-col justify-between md:justify-center gap-gutter-xl px-page-margin md:px-gutter-xl py-gutter-xl md:py-section">
      {/* Header: centered invite blurb on mobile, welcome bar with the SuCasa mark on desktop */}
      <header className="flex flex-col items-center text-center gap-gutter-sm pt-gutter-md md:flex md:flex-row md:items-center md:text-left md:gap-gutter-lg md:pt-0 md:pb-gutter-lg md:border-b md:border-light-outline-variant/50">
        <div className="w-16 h-16 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center shadow-md md:hidden">
          <Icon name="cottage" className="text-display-lg-mobile" />
        </div>
        <img
          src="/images/join-sucasa-mark.jpg"
          alt="SuCasa"
          className="hidden md:block w-20 h-20 rounded-full object-cover shrink-0 shadow-sm"
        />
        <div className="flex flex-col gap-gutter-sm md:gap-gutter-xs max-w-3xl">
          <span className="font-body text-label-sm text-light-primary">
            SuCasa<span className="hidden md:inline"> · Co-op Guesthouse</span>
          </span>
          <h1 className="font-headline text-display-lg-mobile md:hidden text-light-on-surface text-balance">
            You're invited to Porchlight Collective
          </h1>
          <h1 className="hidden md:block font-headline text-display-lg text-light-on-surface text-balance">
            Welcome to <span className="text-light-secondary">SuCasa</span>. We hope you enjoy
            your stay.
          </h1>
          <p className="md:hidden font-body text-body-md text-light-on-surface-variant text-pretty">
            Maya and Mateo are already hosting. Pull up a chair—two minutes a day, no pressure.
          </p>
        </div>
      </header>

      {/* Story panel (desktop) beside the entry options */}
      <div className="w-full flex flex-col gap-gutter-lg md:grid md:grid-cols-2 md:gap-gutter-xl md:items-stretch">
        {/* Desktop: storybook visual + prominent group chat story */}
        <section className="hidden md:flex flex-col rounded-2xl bg-light-surface-container-lowest shadow-md border-2 border-light-secondary/30 overflow-hidden">
          <div className="relative h-44 shrink-0">
            <img
              src={RESORT_IMG}
              alt="Realistic Mario 3D style private tropical island resort with twin infinity pools and wooden jetties"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-gutter-md py-1 rounded-full bg-light-secondary text-light-on-secondary shadow-sm">
              <Icon name="auto_stories" className="text-base" />
              <span className="font-body text-label-sm font-bold">Origin story</span>
            </div>
          </div>

          <article className="flex-1 p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                The story so far
              </h2>
              <p className="font-body text-body-md text-light-on-surface bg-light-secondary-container/55 border-l-4 border-light-primary px-gutter-md py-gutter-xs rounded-r-lg text-pretty">
                Three friends emptied their savings into one jar to launch a group of quirky
                BnBs—and retire together on a private resort.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              {STORY_CHAT.map((line) => (
                <div key={line.text} className="flex items-start gap-gutter-xs">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-body text-label-sm font-bold shrink-0 mt-0.5 ${line.avatar}`}
                  >
                    {line.initials}
                  </span>
                  <div
                    className={`rounded-xl rounded-tl-sm px-gutter-md py-gutter-xs ${line.bubble}`}
                  >
                    <p className="font-body text-body-sm text-light-on-surface text-pretty">
                      <strong className={line.nameClass}>{`${line.name}:`}</strong> {`“${line.text}”`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>

        <main className="flex flex-col gap-gutter-lg md:justify-between md:gap-gutter-md">
          {/* Option 1: join a current group (with code) */}
          <article className="rounded-xl bg-light-surface-container-lowest p-gutter-lg shadow-md border border-light-outline-variant/40 flex flex-col gap-gutter-md">
            {/* Mobile: stacked fields, group code read-only */}
            <div className="flex flex-col gap-gutter-md md:hidden">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="player-name"
                  className="font-body text-label-lg text-light-on-surface"
                >
                  Your name
                </label>
                <input
                  id="player-name"
                  type="text"
                  value={name}
                  placeholder="How your friends know you"
                  onChange={(e) => setName(e.target.value)}
                  className={NAME_INPUT}
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="group-code"
                  className="font-body text-label-lg text-light-on-surface"
                >
                  Group code
                </label>
                <input
                  id="group-code"
                  type="text"
                  value={code}
                  readOnly
                  className="w-full rounded-lg border border-light-outline-variant/60 bg-light-surface-container px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface-variant"
                />
              </div>
            </div>

            {/* Desktop: two-column fields, editable group code */}
            <div className="hidden md:grid md:grid-cols-2 md:gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="player-name-d"
                  className="font-body text-label-lg text-light-on-surface"
                >
                  Your name
                </label>
                <input
                  id="player-name-d"
                  type="text"
                  value={name}
                  placeholder="How your friends know you"
                  onChange={(e) => setName(e.target.value)}
                  className={NAME_INPUT}
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="group-code-d"
                  className="font-body text-label-lg text-light-on-surface"
                >
                  Group code
                </label>
                <input
                  id="group-code-d"
                  type="text"
                  value={code}
                  placeholder="e.g. PORCH-482"
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
              </div>
            </div>

            <Button variant="primary" size="lg" className="w-full" onClick={join}>
              <Icon name="door_open" className="text-title-lg" />
              <span className="font-body text-label-lg">
                <span className="md:hidden">Join the group</span>
                <span className="hidden md:inline">Join a current group</span>
              </span>
            </Button>

            <p className="font-body text-body-sm text-light-on-surface-variant text-center text-pretty">
              No account or password needed. Your personal link is your key, so save it.
            </p>
          </article>

          {/* Option 2: continue a saved game */}
          {hasSave && (
            <article className="rounded-xl bg-light-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm md:flex-row md:items-center md:justify-between md:gap-gutter-md md:border md:border-light-outline-variant/40">
              <div className="flex flex-col gap-gutter-sm md:gap-0.5">
                <span className="hidden md:block font-body text-title-md text-light-on-surface">
                  Returning co-host?
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  <span className="md:hidden">
                    Been here before? Open your saved link to pick up right where you left off.
                  </span>
                  <span className="hidden md:inline">Pick up right where you left off.</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onContinue}
                className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant transition-colors duration-state-change"
              >
                <span className="font-body text-label-lg">{`Continue as ${savedName ?? 'Sam'}`}</span>
              </button>
            </article>
          )}

          {/* Option 3: start a group (desktop) */}
          <article className="hidden md:flex items-center justify-between gap-gutter-md rounded-xl bg-light-surface-container-lowest p-gutter-lg border-2 border-light-secondary/35 shadow-sm">
            <div className="flex flex-col gap-0.5">
              <span className="font-body text-title-md text-light-on-surface">
                Starting fresh with friends?
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                Create a new shared pot and invite co-hosts.
              </p>
            </div>
            <button
              type="button"
              onClick={join}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-gutter-lg py-gutter-sm rounded-full bg-light-secondary text-light-on-secondary shadow-sm hover:opacity-90 transition-opacity duration-state-change"
            >
              <Icon name="group_add" className="text-lg" />
              <span className="font-body text-label-lg">Start a group</span>
            </button>
          </article>
        </main>
      </div>

      {/* Mobile-only footnote */}
      <footer className="text-center md:hidden">
        <span className="font-body text-label-sm text-light-on-surface-variant">
          Playable solo or with 2–6 friends
        </span>
      </footer>
    </div>
  );
}
