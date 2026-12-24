// Core loop navigation (designs: overview, manage, reviews and welcome_back
// exports). Desktop: pill nav in the header between the title and the pot
// pill. Mobile: bottom bar pinned by the app shell on every screen that
// shows the menu.

import type { ReactNode } from 'react';
import { Icon } from '../ui/bits';

export type CoreNavItem = 'home' | 'manage' | 'cohosts' | 'reviews';

export interface CoreNavActions {
  onHome: () => void;
  onManage: () => void;
  onCoHosts: () => void;
  onReviews: () => void;
}

const ITEMS: { id: CoreNavItem; label: string; icon: string; action: keyof CoreNavActions }[] = [
  { id: 'home', label: 'Home', icon: 'home', action: 'onHome' },
  { id: 'manage', label: 'Manage', icon: 'tune', action: 'onManage' },
  { id: 'cohosts', label: 'Co-hosts', icon: 'public', action: 'onCoHosts' },
  { id: 'reviews', label: 'Reviews', icon: 'star', action: 'onReviews' },
];

/** The header pill nav. Add e.g. 'hidden md:inline-flex' via className. */
export function CoreNavPills({
  current,
  actions,
  className = '',
}: {
  current: CoreNavItem;
  actions: CoreNavActions;
  className?: string;
}): ReactNode {
  return (
    <nav
      aria-label="Core loop navigation"
      className={`inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/60 shadow-sm ${className}`}
    >
      {ITEMS.map((item) =>
        item.id === current ? (
          <span
            key={item.id}
            aria-current="page"
            className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-body text-label-sm"
          >
            <Icon name={item.icon} fill className="text-base" />
            <span>{item.label}</span>
          </span>
        ) : (
          <button
            key={item.id}
            type="button"
            onClick={actions[item.action]}
            className="inline-flex items-center gap-1.5 px-gutter-md py-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface font-body text-label-sm transition-colors"
          >
            <Icon name={item.icon} className="text-base" />
            <span>{item.label}</span>
          </button>
        )
      )}
    </nav>
  );
}

/**
 * Mobile bottom bar; hidden from md up where the header pill shows. Rendered
 * as the last child of the app shell (App), so it always sits at the bottom
 * of the screen without fixed/sticky positioning (both misbehave on iOS).
 */
export function CoreBottomNav({
  current,
  actions,
}: {
  current: CoreNavItem;
  actions: CoreNavActions;
}): ReactNode {
  return (
    <nav
      aria-label="Core loop navigation"
      className="md:hidden shrink-0 z-30 w-full max-w-md mx-auto bg-light-surface-container-lowest/95 backdrop-blur-md border-t border-light-outline-variant/60 px-gutter-sm py-gutter-xs"
    >
      <div className="grid grid-cols-4 gap-gutter-xs">
        {ITEMS.map((item) =>
          item.id === current ? (
            <span
              key={item.id}
              aria-current="page"
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl bg-light-secondary-container text-light-on-secondary-container"
            >
              <Icon name={item.icon} fill className="text-xl" />
              <span className="font-body text-label-sm">{item.label}</span>
            </span>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={actions[item.action]}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors"
            >
              <Icon name={item.icon} className="text-xl" />
              <span className="font-body text-label-sm">{item.label}</span>
            </button>
          )
        )}
      </div>
    </nav>
  );
}
