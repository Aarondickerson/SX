# Task 1.4 — Backend Adapter & Async UI Wiring — IMPLEMENTATION PLAN (scoping only)

**Branch:** `feat/inquiry-intake-adapter-async-ui` (based on `apply/inquiry-intake-backend-local`).
**Status:** SCOPE ONLY — no implementation in this commit. Implementation requires explicit founder authorization.
**Gate check:** local backend validation ✅ (real PG `supabase db reset` + RLS proven) · qualified-engineer RLS/tenant/transaction review ✅ (approved). Both preconditions met; this doc is the plan to execute next on approval.
**Guiding constraints:** preserve the `store.ts` public interface and the current frontend experience wherever practical; preserve SX white-label-first architecture and existing design standards; no new design system; synthetic data only; no remote/production migrations in this task.

---

## 0. Strategy: swap internals behind the existing seam
`store.ts` is already "a stand-in for the SX API + Postgres." We keep `actions.ts` / `selectors.ts` / component imports stable and replace only the read/write bodies with an async backend adapter. The app is migrated **module-by-module behind a feature flag**, starting with the inquiry-intake + pipeline slice, so the demo keeps working the whole way (build stays green).

## 1. Server-authoritative data management
- The backend (Supabase Postgres + RLS + the `intake_inquiry`/`move_stage` RPCs) is the source of truth; the client holds only cached, server-returned data.
- Writes go through RPCs/PostgREST with RLS enforced server-side. Client validation (Zod) stays advisory; the server re-validates.
- Reads are tenant/location/role-scoped by RLS — the client cannot widen its own scope.

## 2. Backend adapter architecture
- New `src/lib/backend/` module exposing the **same surface** the current `storeApi` offers, re-expressed as async:
  - `client.ts` — Supabase client from `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (anon). **No secret key in the client, ever.**
  - `contacts.ts` / `pipeline.ts` / `tasks.ts` / `activities.ts` — typed reads (PostgREST) + RPC writes (`intake_inquiry`, `move_stage`).
  - `types.ts` — DB row types mapped to the existing domain `types.ts` (keep UI types stable; add a mapping layer rather than changing components).
- A **flag** (`VITE_DATA_BACKEND = 'local' | 'supabase'`) selects the localStorage mock vs the adapter, so rollout is reversible and the demo mode survives.
- Data fetching via **TanStack Query** (already a dependency): query keys per entity+scope; mutations call RPCs and invalidate.

## 3. Authentication & session management
- Replace the mock `session.tsx` login path with **Supabase Auth** (email+password or magic link for synthetic users); session from `supabase.auth.getSession()` + `onAuthStateChange`.
- Map the authenticated user → `workspace_memberships` (tenant, locations, role). `canAccess`/`scopedContacts` become **convenience only**; server RLS is authoritative.
- Real session expiry/refresh + sign-out/revocation (replaces the client-only `mfaVerified` boolean). MFA remains a product decision; wire Supabase MFA if required.
- Keep the existing login/MFA UI shells; swap their backing calls.

## 4. Tenant-aware authorization
- No `workspace_id` ever sent from the client for scoping; the server derives it from the session (RLS helpers `auth_workspace()`/`auth_can_location()`/`auth_has_module()`).
- The adapter never constructs cross-tenant queries; RLS is the backstop. Negative integration tests assert cross-tenant/location/module denial through the adapter (not just raw SQL).

## 5. Loading / success / error / empty states
- Use the existing state components (`LoadingRows`, `EmptyState`, `ErrorState`, `PermissionDenied`, `StaleBanner`) — now driven by real TanStack Query states.
- Map backend failures: permission-denied (RLS/403) → `PermissionDenied`; validation (422) → field errors; conflict (409) → conflict UI; network/5xx → `ErrorState` with retry + cached fallback (`StaleBanner`).

## 6. Duplicate submission prevention
- Client generates an **idempotency key (UUID)** per intake attempt (stable across double-click/retry); passed to `intake_inquiry`.
- Disable-submit-while-pending + optimistic lock; the RPC's `idempotency_keys` unique constraint guarantees process-once server-side even if the client retries.

## 7. Transaction outcome handling
- `intake_inquiry` is atomic: UI treats it as all-or-nothing. On success → show created contact + invalidate pipeline/queries. On partial failure → server rolls back; UI shows a retryable error and **no** partial local state is committed.
- `move_stage` returns the new stage; optimistic UI update with rollback on error; stage history is server-recorded (append-only).

## 8. Data synchronization & persistence
- Server is canonical; TanStack Query cache + `staleTime`/`refetch` for freshness; optional Supabase **Realtime** subscription (tenant-scoped) for live pipeline updates (behind the flag; RLS-checked channels — separate review item).
- Offline/degraded: read-through cache with `StaleBanner`; writes queued/blocked with clear messaging (no silent data loss).

## 9. Automated regression & integration tests
- **Keep** all existing unit tests green (regression gate).
- Adapter **integration tests** against the local stack (the CI `migrations` job): intake happy-path, duplicate-key→one record, partial-failure rollback, RLS denial via the adapter (cross-tenant/location/module), stage-move history.
- Playwright E2E of the wired slice: login → new inquiry → duplicate review → pipeline move (keyboard + pointer) → task, under two tenants.
- Extend `.github/workflows/backend-validation.yml` with an adapter-integration job.

## 10. White-label-first & design standards
- No visual redesign; reuse existing tokens/components. Branding stays per-`workspace` (`workspace_branding` → `brand.tsx` tokens); the adapter loads branding per tenant so customer identity is preserved and SX stays behind the scenes.
- Governed by `sx-white-label-builder` (no hardcoded brand) and `accessible-by-default`.

## Rollout order (reversible, demo-safe)
1. Adapter + client + Auth behind `VITE_DATA_BACKEND` flag (default `local`).
2. Wire **reads** for the patients/pipeline slice (TanStack Query) — demo still default.
3. Wire **writes** (intake RPC + idempotency, move_stage).
4. State mapping + duplicate-review UI.
5. Integration + E2E tests; flip flag to `supabase` for a synthetic end-to-end run.
6. Independent review → founder go.

## Risks / dependencies
- Depends on PR #3 (backend) landing first (schema/RLS/RPCs).
- Async rewiring touches many pages → stage behind the flag; keep each page’s change small and green.
- Realtime RLS authorization needs its own security review before enabling.
- Still **no remote/production migrations**; synthetic Supabase only.

## Explicit approvals needed before implementation
1. Founder authorization to begin Task 1.4 implementation.
2. Confirmation that PR #3 (backend) is the merge dependency (merge or stack on it).
3. Decision on Realtime (in-scope now vs later).
