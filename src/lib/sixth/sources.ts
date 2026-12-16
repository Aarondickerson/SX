import type { ModuleKey } from '../types';

/**
 * Sixth evidence / provenance seam (U14).
 *
 * Response-first answers hide provenance by default; an authorized user can
 * reveal it on demand via "View sources". Authorization is enforced HERE, in the
 * data layer — at retrieval and again each time the panel is opened — so it stays
 * independent of presentation and of the VITE_DATA_BACKEND feature flag.
 *
 * The grounding/evidence storage contract (source IDs, freshness, access scope,
 * uncertainty) is an engineering dependency assumed to exist internally; this
 * seam models the authorization boundary and the on-demand retrieval shape. In
 * supabase mode the candidate records are already tenant/role/location-scoped by
 * RLS upstream; the module gate below mirrors the server-side module check. A
 * denial never discloses the protected records or their existence.
 */

export type SixthSourceKind =
  | 'appointment'
  | 'task'
  | 'record'
  | 'activity'
  | 'note';

export interface SixthSource {
  id: string;
  /** Human-readable reference, e.g. "Unconfirmed visit — Jordan Rivera, 2:00 PM". */
  label: string;
  kind: SixthSourceKind;
  /** Freshness note kept internal until sources are opened, e.g. "synced 5m ago". */
  freshness?: string;
  /** True when this piece of evidence is itself uncertain/incomplete. */
  uncertain?: boolean;
}

export interface SourcesRequest {
  /** Module the evidence belongs to; authorization is checked against it. */
  module: ModuleKey;
  /**
   * Candidate evidence the answer was grounded in. In supabase mode these come
   * from authorization-scoped reads (RLS); the caller never widens its own scope.
   */
  candidates: SixthSource[];
}

export type SourcesOutcome =
  | { status: 'ok'; sources: SixthSource[] }
  /** Authorized, but nothing to show. */
  | { status: 'empty' }
  /** Not authorized. Carries no protected records — not even their count. */
  | { status: 'denied' };

/** The authorization capability the seam consults (role → module access). */
export interface SourcesGate {
  canAccess: (module: ModuleKey) => boolean;
}

/**
 * Authorization-enforced evidence retrieval. Returns a promise so the supabase
 * path can perform an async authorization-checked read; the local path resolves
 * synchronously. Enforcement is unconditional — it does not depend on any
 * presentation state or feature flag.
 */
export async function loadSources(
  req: SourcesRequest,
  gate: SourcesGate,
): Promise<SourcesOutcome> {
  if (!gate.canAccess(req.module)) {
    return { status: 'denied' };
  }
  if (req.candidates.length === 0) {
    return { status: 'empty' };
  }
  return { status: 'ok', sources: req.candidates };
}
