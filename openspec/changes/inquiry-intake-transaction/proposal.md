# Proposal

## Why

The inquiry → duplicate-review → pipeline → task → activity flow exists only as a browser demo: it persists to `localStorage`, enforces authorization client-side, performs no server validation, and has no idempotency, no transactional integrity, and no duplicate **merge** or keyboard-operable stage moves. Gate R0 reconciliation (SX-14-ITER-002, HEAD `b478779`) identified this as the smallest P0 slice that converts the demo into a real E1 foundation. Making this one workflow server-authoritative unblocks tenant isolation, persistence, idempotency, and accessibility at once, reusing the existing UI and the deliberately swappable `src/lib/store.ts` seam.

## What Changes

- Introduce a **server of record** (Supabase/Postgres + RLS + Auth) behind the existing `store.ts`/`actions.ts` data seam; the React UI and selectors stay intact. **BREAKING** for the data layer only (localStorage mock replaced by a backend adapter), not for UI contracts.
- Create a **server-enforced tenant + location + role authorization** boundary; the client `canAccess`/`scopedContacts` become convenience only. Add a second synthetic tenant to prove isolation.
- Make the inquiry-intake write a **single idempotent, atomic transaction** (inquiry → contact → pipeline entry → follow-up task → activity) keyed by a client idempotency key; duplicate submission returns the first result without double-writing.
- Add an **authorized duplicate-review / merge decision** step (no silent auto-merge; provenance preserved; inquiry ≠ clinical patient).
- Make **pipeline stage moves keyboard-operable** (`@dnd-kit` KeyboardSensor + ARIA) in addition to drag, with stage history recording actor + time.
- Add **full state coverage** (loading / empty / permission-denied / validation / conflict / partial-failure / success) and the first **automated tests** (unit + E2E + RLS negative tests).

## Capabilities

### New Capabilities
- `inquiry-intake`: creating an inquiry as an idempotent, validated, atomic server transaction, including duplicate detection and authorized merge review (no auto-merge; inquiry is never a confirmed clinical patient).
- `tenant-authorization`: server-enforced tenant, location, and role access control for all record reads and writes, with cross-tenant/location/role denial.
- `acquisition-pipeline`: moving a contact between acquisition stages by keyboard or drag, with an append-only stage history.

### Modified Capabilities
<!-- None: openspec/specs/ is currently empty; this change introduces the first specs. -->

## Impact

- **Code:** new backend/data-access module replacing `src/lib/store.ts` internals; `src/lib/actions.ts`, `session.tsx`, `selectors.ts`, `NewInquiryModal.tsx`, `Pipeline.tsx` adapted to async authorized calls. UI components reused.
- **Dependencies (new, pending ADR approval):** Supabase client + Auth, a test runner (Vitest), Playwright (owned skill). See `SX-next-iteration-v1.1/reconciliation/architecture-decisions.md` ADR-R0-01..04.
- **Governance:** governed by in-house `wfd-dental-workflows` (inquiry≠patient, no auto-merge) and `accessible-by-default`; idempotency patterns from the owned Webhook Replay & Idempotency gate. No PHI — synthetic data only. Requires founder + qualified-engineer approval before implementation.
