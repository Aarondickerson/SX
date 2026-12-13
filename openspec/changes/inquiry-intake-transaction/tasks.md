# Tasks

> **Partial apply — 2026-12-13, branch `apply/inquiry-intake-keyboard-pipeline`.** Only the no-backend, ungated front-end slice (§5, part of §6/§7) was implemented. Evidence: `SX-next-iteration-v1.1/reconciliation/E1-inquiry-intake-partial-apply-evidence.md`.
>
> **GATED — NOT STARTED (§1, §2, §3-server, §4-server):** require a synthetic Supabase project + Auth + **secrets/credentials** and a **qualified-engineer review (risk R3)** of tenant boundaries / transaction / durable-state before implementation. Per the founder's own constraints these are **not auto-provisioned**; they stay blocked on founder infra provisioning + qualified-engineer approval of ADR-R0-01..04.

## 1. Backend foundation (ADR-R0-01) — GATED (infra + secrets + R3)
- [ ] 1.1 Stand up Supabase project (synthetic, non-production); configure Auth and two synthetic tenants
- [ ] 1.2 Define schema for contacts, pipeline entries, tasks, activities with `tenant_id` + `location_id` columns and an `idempotency_keys` table
- [ ] 1.3 Author migrations (first `.sql` in repo); seed synthetic data for both tenants
- [ ] 1.4 Add a typed data-access module that implements the current `store.ts` surface against Supabase

## 2. Tenant / location / role authorization (ADR-R0-02 · tenant-authorization spec) — GATED (R3)
- [ ] 2.1 Write RLS policies enforcing tenant + location + role on every table
- [ ] 2.2 Map the server session claims to tenant/locations/role; make client `canAccess`/`scopedContacts` convenience-only
- [ ] 2.3 Add negative tests: cross-tenant read/write, forged tenant id, cross-location, role-without-module (must deny)

## 3. Idempotent atomic intake (ADR-R0-03 · inquiry-intake spec) — server parts GATED (R3)
- [ ] 3.1 Implement intake as one transaction (contact + pipeline entry + optional task + activity) keyed by client idempotency key — GATED (needs server)
- [~] 3.2 Consent/validation: `createInquiry` already never opts in on unknown consent and marks unknown source provenance (unit-tested). Server-authoritative check still GATED.
- [ ] 3.3 Tests: duplicate submission (same key → one record), partial-failure rollback, invalid input rejected — GATED (needs server)

## 4. Duplicate review / merge (inquiry-intake spec · wfd-dental-workflows) — GATED (R3)
- [ ] 4.1 Server duplicate match with confidence; expose candidates to the UI
- [ ] 4.2 Permissioned merge decision (confirm match / create new / not a match); preserve provenance + history; log activity
- [~] 4.3 "Inquiry is never a confirmed clinical patient" + "no booked/attended inference from a move" hold today (unit-tested). Full no-auto-merge decision flow GATED (needs server duplicate match).
- [ ] 4.4 Tests: potential-duplicate flagged, merge requires permission, provenance preserved — GATED

## 5. Keyboard-operable pipeline (acquisition-pipeline spec · accessible-by-default) — DONE
- [x] 5.1 Added `@dnd-kit` `KeyboardSensor` + DndContext `accessibility` announcements (pick up / over / drop / cancel) + screen-reader instructions.
- [x] 5.2 Visible focus ring on pipeline cards; drag attributes provide `role`/`tabIndex`/`aria-roledescription`; no reliance on drag/hover/color alone.
- [x] 5.3 Stage history (from/to/actor/time) recorded in `moveStage`; booked/attended never inferred from a move (unit-tested).
- [~] 5.4 Keyboard operability verified by build + behavior; formal `accessible-by-default` scored-gate audit folded into independent review (8.1).

## 6. State coverage (UX principles)
- [~] 6.1 Pipeline empty state added; permission-denied handled by the route `Guard`. loading / validation / **conflict / partial-failure / success** states are backend-dependent → GATED with §1-§4.

## 7. Test harness & evidence (G4 / R1)
- [x] 7.1 Vitest + `test`/`lint` scripts — delivered by `adopt-untitled-ui-design-system` (now on `main`); reused here. Added `src/lib/actions.test.ts` (4 tests).
- [ ] 7.2 Playwright E2E for the full slice (stale-session, duplicate-submission, concurrent-edit) — GATED (needs the backend slice).
- [x] 7.3 Evidence captured for this increment (baseline SHA, commands, results, NOT RUN list). See evidence doc.

## 8. Independent review & handoff (no self-approval)
- [ ] 8.1 Independent security + production-readiness review (separate context); fix critical/high
- [ ] 8.2 Update specs/ADRs/continuity record; founder go/no-go for merge
- [ ] 8.3 Archive this OpenSpec change only after approval and verified conformance (NOT before the GATED backend tasks are done)
