# Tasks

> **Backend/data slice — MERGED to `main`** (PR #3). Engineer-approved design (`SX-next-iteration-v1.1/backend-review/`) implemented **LOCAL-ONLY** (synthetic), verified with pglite **and real local Postgres** (`supabase db reset`); DB suite 19/19 after the independent-security-review remediation (C1/H1/H2/H3/M1). Evidence: `reconciliation/E1-inquiry-intake-backend-local-evidence.md`.
> **Front-end slice (§5 UI) — this branch `apply/inquiry-intake-keyboard-pipeline`** (PR #2). Keyboard-operable pipeline + accessibility + empty state. Evidence: `reconciliation/E1-inquiry-intake-partial-apply-evidence.md`.
> **STILL GATED:** remote/production migrations, Supabase **Auth** integration, Realtime RLS, the async **UI rewiring** of `store.ts` → backend adapter (Task 1.4 — plan scoped on `feat/inquiry-intake-adapter-async-ui`), and §4 duplicate-merge. No self-approved release; no remote push.

## 1. Backend foundation (ADR-R0-01) — schema/migrations DONE (local); adapter/Auth GATED
- [~] 1.1 Supabase local config + 3 synthetic tenants seeded (`supabase/`). Live project + Supabase **Auth** wiring GATED (local-only here).
- [x] 1.2 Schema for contacts, opportunities, pipeline(_stages/_entries), tasks, activities with `workspace_id`+`location_id` and an `idempotency_keys` table (`0001_schema.sql`).
- [x] 1.3 Migrations authored (first `.sql` in repo) + synthetic seed for 3 tenants. **Not applied remotely.**
- [ ] 1.4 Typed data-access module implementing the `store.ts` surface against Supabase + async UI rewiring — SCOPED (plan on `feat/inquiry-intake-adapter-async-ui`); implementation DEFERRED (preserves working demo).

## 2. Tenant / location / role authorization (ADR-R0-02 · tenant-authorization spec) — DONE (local, tested)
- [x] 2.1 RLS policies enforce tenant + location + role on every table; scope from `auth.uid()`/memberships only (`0002_rls.sql`). Security-review fixes: RLS also on `roles` (read-only) + `workspace_branding` (C1/H1).
- [~] 2.2 Server scope helpers `auth_workspace()`/`auth_can_location()`/`auth_has_module()` implemented; making client `canAccess`/`scopedContacts` convenience-only lands with 1.4 (UI rewiring).
- [x] 2.3 Negative tests PASS (pglite + real PG): cross-tenant read, forged workspace_id insert, cross-location, role-without-module, 2nd+3rd-tenant isolation, append-only activities, `roles`-write-denied, cross-tenant branding, forged actor (`tests/db/rls.test.ts`, 10/10).

## 3. Idempotent atomic intake (ADR-R0-03 · inquiry-intake spec) — DONE (local, tested)
- [x] 3.1 `intake_inquiry` RPC = one transaction (contact + opportunity + pipeline_entry + optional task + activity) keyed by client idempotency key (`0003_intake_rpc.sql`); now also re-checks module + location (H2).
- [x] 3.2 Server-authoritative validation (name, ≥1 contact method, consent enum); unknown consent never opt-in; unknown source → unknown provenance (tested).
- [x] 3.3 Tests PASS: duplicate same-key → one record, partial-failure rollback, invalid input rejected, module/location-denied (`tests/db/intake.test.ts`, 9/9).

## 4. Duplicate review / merge (inquiry-intake spec · wfd-dental-workflows) — GATED
- [ ] 4.1 Server duplicate match with confidence; expose candidates to the UI
- [ ] 4.2 Permissioned merge decision (confirm match / create new / not a match); preserve provenance + history; log activity
- [~] 4.3 Inquiry is never a confirmed clinical patient (DB `type` check + tested); no booked/attended inference on `move_stage` (tested). Full no-auto-merge flow still to build.
- [ ] 4.4 Tests: potential-duplicate flagged, merge requires permission, provenance preserved — GATED

## 5. Keyboard-operable pipeline (acquisition-pipeline spec · accessible-by-default) — UI DONE
- [x] 5.1 Added `@dnd-kit` `KeyboardSensor` + DndContext `accessibility` announcements (pick up / over / drop / cancel) + screen-reader instructions.
- [x] 5.2 Visible focus ring on pipeline cards; drag attributes provide `role`/`tabIndex`/`aria-roledescription`; no reliance on drag/hover/color alone.
- [x] 5.3 Stage history (from/to/actor/time) via `move_stage` RPC (append-only activity); booked/attended never inferred from a move (tested).
- [~] 5.4 Keyboard operability verified by build + behavior; formal `accessible-by-default` scored-gate audit folded into independent review (8.1). Bugbot flagged keyboard drag-granularity (`coordinateGetter`) as a non-blocking polish follow-up.

## 6. State coverage (UX principles)
- [~] 6.1 Pipeline empty state added; permission-denied handled by the route `Guard`. loading / validation / **conflict / partial-failure / success** states land with the async UI rewiring (Task 1.4).

## 7. Test harness & evidence (G4 / R1)
- [x] 7.1 Vitest + `test`/`lint` scripts — delivered by `adopt-untitled-ui-design-system` (on `main`); reused here. Added `src/lib/actions.test.ts` (4 tests) + `tests/db/*` (19).
- [ ] 7.2 Playwright E2E for the full slice (stale-session, duplicate-submission, concurrent-edit) — GATED (needs the wired UI, Task 1.4).
- [x] 7.3 Evidence captured for both increments (baseline SHA, commands, results, NOT RUN list). See evidence docs.

## 8. Independent review & handoff (no self-approval)
- [x] 8.1 Independent security review (backend) + Bugbot (frontend) run in separate context; Critical/High fixed (C1/H1/H2/H3/M1) and re-validated. CI (`backend-validation.yml`) green on PR #3.
- [ ] 8.2 Update specs/ADRs/continuity record; founder go/no-go for merging PR #2 + starting Task 1.4 implementation.
- [ ] 8.3 Archive this OpenSpec change only after approval and verified conformance (NOT before the remaining GATED tasks — 1.4, §4 — are done).
