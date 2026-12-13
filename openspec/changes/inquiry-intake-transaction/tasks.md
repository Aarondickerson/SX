# Tasks

> **Backend/data slice — this branch `apply/inquiry-intake-backend-local`.** Engineer-approved design (`SX-next-iteration-v1.1/backend-review/`) implemented **LOCAL-ONLY** (synthetic), verified with pglite (DB suite 13/13). Evidence: `reconciliation/E1-inquiry-intake-backend-local-evidence.md`.
> **Front-end slice (§5 UI)** lives on sibling branch `apply/inquiry-intake-keyboard-pipeline`.
> **STILL GATED:** remote/production migrations, Supabase **Auth** integration, Realtime RLS, the async **UI rewiring** of `store.ts` → backend adapter, and §4 duplicate-merge. No self-approved release; no remote push.

## 1. Backend foundation (ADR-R0-01) — schema/migrations DONE (local); adapter/Auth GATED
- [~] 1.1 Supabase local config + 3 synthetic tenants seeded (`supabase/`). Live project + Supabase **Auth** wiring GATED (local-only here).
- [x] 1.2 Schema for contacts, opportunities, pipeline(_stages/_entries), tasks, activities with `workspace_id`+`location_id` and an `idempotency_keys` table (`0001_schema.sql`).
- [x] 1.3 Migrations authored (first `.sql` in repo) + synthetic seed for 3 tenants. **Not applied remotely.**
- [ ] 1.4 Typed data-access module implementing the `store.ts` surface against Supabase + async UI rewiring — DEFERRED (next slice; preserves working demo).

## 2. Tenant / location / role authorization (ADR-R0-02 · tenant-authorization spec) — DONE (local, tested)
- [x] 2.1 RLS policies enforce tenant + location + role on every table; scope from `auth.uid()`/memberships only (`0002_rls.sql`).
- [~] 2.2 Server scope helpers `auth_workspace()`/`auth_can_location()`/`auth_has_module()` implemented; making client `canAccess`/`scopedContacts` convenience-only lands with 1.4 (UI rewiring).
- [x] 2.3 Negative tests PASS (pglite): cross-tenant read, forged workspace_id insert, cross-location, role-without-module, 2nd+3rd-tenant isolation, append-only activities (`tests/db/rls.test.ts`, 7/7).

## 3. Idempotent atomic intake (ADR-R0-03 · inquiry-intake spec) — DONE (local, tested)
- [x] 3.1 `intake_inquiry` RPC = one transaction (contact + opportunity + pipeline_entry + optional task + activity) keyed by client idempotency key (`0003_intake_rpc.sql`).
- [x] 3.2 Server-authoritative validation (name, ≥1 contact method, consent enum); unknown consent never opt-in; unknown source → unknown provenance (tested).
- [x] 3.3 Tests PASS: duplicate same-key → one record, partial-failure rollback, invalid input rejected (`tests/db/intake.test.ts`).

## 4. Duplicate review / merge (inquiry-intake spec · wfd-dental-workflows) — GATED
- [ ] 4.1 Server duplicate match with confidence; expose candidates to the UI
- [ ] 4.2 Permissioned merge decision (confirm match / create new / not a match); preserve provenance + history; log activity
- [~] 4.3 Inquiry is never a confirmed clinical patient (DB `type` check + tested); no booked/attended inference on `move_stage` (tested). Full no-auto-merge flow still to build.
- [ ] 4.4 Tests: potential-duplicate flagged, merge requires permission, provenance preserved — GATED

## 5. Keyboard-operable pipeline (acquisition-pipeline spec · accessible-by-default)
> UI parts (5.1/5.2) implemented on sibling branch `apply/inquiry-intake-keyboard-pipeline`. Server-side move + history done here.
- [~] 5.1 `@dnd-kit` KeyboardSensor + ARIA announcements — on sibling branch.
- [~] 5.2 Visible focus; no reliance on drag/hover/color alone — on sibling branch.
- [x] 5.3 Stage history (from/to/actor/time) via `move_stage` RPC (append-only activity); booked/attended not inferred (tested).
- [ ] 5.4 Run the accessible-by-default scored gate; fix any line scoring 0

## 6. State coverage (UX principles)
- [ ] 6.1 Implement loading / empty / permission-denied / validation / conflict / partial-failure / success states on the intake and pipeline surfaces

## 7. Test harness & evidence (G4 / R1)
- [ ] 7.1 Add Vitest for unit/integration; add `test` and `lint` scripts
- [ ] 7.2 Add Playwright E2E for the full slice (owned skill); include the stale-session, duplicate-submission, concurrent-edit cases
- [ ] 7.3 Capture evidence: baseline + result SHA, commands + results, screenshots (synthetic), RLS negative output; mark any unexecuted check NOT RUN

## 8. Independent review & handoff (no self-approval)
- [ ] 8.1 Independent security + production-readiness review (separate context); fix critical/high
- [ ] 8.2 Update specs/ADRs/continuity record; founder go/no-go for merge
- [ ] 8.3 Archive this OpenSpec change only after approval and verified conformance
