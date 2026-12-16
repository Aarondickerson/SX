import { useCallback, useState } from 'react';
import { useSession } from '../session';
import { loadSources, type SourcesOutcome, type SourcesRequest } from './sources';

export interface SixthSourcesState {
  open: boolean;
  loading: boolean;
  /** Retrieval threw (transport), distinct from an authorization denial. */
  errored: boolean;
  outcome: SourcesOutcome | null;
}

export interface SixthSourcesControl extends SixthSourcesState {
  toggle: () => void;
  close: () => void;
  /** Re-run the authorization-checked retrieval while staying open. */
  reload: () => void;
}

const CLOSED: SixthSourcesState = {
  open: false,
  loading: false,
  errored: false,
  outcome: null,
};

/**
 * Drives the on-demand "View sources" disclosure. Authorization is re-checked on
 * every open (not just at first render) by calling the data-layer seam, so a
 * revoked permission is honored immediately. The viewer's role → module access
 * comes from the session; a denial is returned as an outcome, never as the
 * protected records themselves.
 */
export function useSixthSources(request: SourcesRequest): SixthSourcesControl {
  const { canAccess } = useSession();
  const [state, setState] = useState<SixthSourcesState>(CLOSED);

  const close = useCallback(() => setState(CLOSED), []);

  // Re-run the authorization-checked retrieval (used on open and on retry).
  const run = useCallback(() => {
    setState({ open: true, loading: true, errored: false, outcome: null });
    void loadSources(request, { canAccess })
      .then((outcome) =>
        setState({ open: true, loading: false, errored: false, outcome }),
      )
      .catch(() =>
        setState({ open: true, loading: false, errored: true, outcome: null }),
      );
  }, [request, canAccess]);

  const toggle = useCallback(() => {
    if (state.open) {
      setState(CLOSED);
      return;
    }
    run();
  }, [state.open, run]);

  return { ...state, toggle, close, reload: run };
}
