// Last-resort error boundary: a crash in any screen blanks the whole React
// tree by default, which looks like a broken game. Instead, show the error on
// screen (so it can be reported) with a way out that keeps the save intact.

import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-[100dvh] bg-light-surface flex items-center justify-center px-gutter-md py-gutter-xl">
        <div className="w-full max-w-md rounded-2xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-10 h-10 rounded-full bg-light-secondary-container text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined" aria-hidden="true">
                report
              </span>
            </span>
            <div>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Something broke
              </h1>
              <p className="font-body text-label-sm text-light-secondary">
                The screen hit an error — your game is saved.
              </p>
            </div>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            {this.state.error.message}
          </p>
          <pre className="font-mono text-mono-sm text-light-on-surface-variant/80 bg-light-surface-container-low rounded-lg p-gutter-sm overflow-x-auto max-h-48 overflow-y-auto">
            {this.state.error.stack}
          </pre>
          <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/40">
            <button
              type="button"
              onClick={() => location.reload()}
              className="w-full px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-body text-label-lg shadow-sm hover:bg-light-primary-container transition-colors"
            >
              Reload the game
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                location.reload();
              }}
              className="w-full px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface-variant font-body text-label-lg hover:bg-light-surface-container-high transition-colors"
            >
              Start over (clears the saved game)
            </button>
          </div>
        </div>
      </div>
    );
  }
}
