import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

/**
 * Top-level recovery boundary (demo-mode safety net). A render error used to
 * blank the entire app with no way back; this catches it and offers a recovery
 * action that clears the local demo state and reloads. Server-authoritative
 * behavior is unaffected — this only guards the client shell.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep a console trail for diagnostics; no external reporting in the demo.
    // eslint-disable-next-line no-console
    console.error('App error boundary caught:', error, info.componentStack);
  }

  private resetDemo = () => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('wfd-connect:')) localStorage.removeItem(key);
      }
    } catch {
      /* ignore */
    }
    window.location.assign('/home');
  };

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
        <div className="card w-full max-w-[460px] p-6">
          <h1 className="mb-2 font-display text-xl font-bold text-ink-pri">Something went wrong</h1>
          <p className="mb-5 text-sm text-ink-sec">
            The workspace hit an unexpected error. This demo stores synthetic data locally in your
            browser; resetting it clears that local state and reloads a fresh demo.
          </p>
          <div className="flex justify-center gap-2.5">
            <button
              onClick={() => window.location.reload()}
              className="h-10 rounded-[11px] border border-line px-4 text-sm font-medium text-ink-pri transition-colors hover:bg-elev"
            >
              Reload
            </button>
            <button
              onClick={this.resetDemo}
              className="h-10 rounded-[11px] bg-accent-solid px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Reset demo data &amp; reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
