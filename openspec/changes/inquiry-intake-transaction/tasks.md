# Tasks

> Planning only. Do not start until founder + qualified-engineer approval of ADR-R0-01..04. Builder and independent-reviewer contexts stay separate; no self-approved merge.

## 1. Backend foundation (ADR-R0-01)
- [ ] 1.1 Stand up Supabase project (synthetic, non-production); configure Auth and two synthetic tenants
- [ ] 1.2 Define schema for contacts, pipeline entries, tasks, activities with `tenant_id` + `location_id` columns and an `idempotency_keys` table
- [ ] 1.3 Author migrations (first `.sql` in repo); seed synthetic data for both tenants
- [ ] 1.4 Add a typed data-access module that implements the current `store.ts` surface against Supabase

## 2. Tenant / location / role authorization (ADR-R0-02 · tenant-authorization spec)
- [ ] 2.1 Write RLS policies enforcing tenant + location + role on every table
- [ ] 2.2 Map the server session claims to tenant/locations/role; make client `canAccess`/`scopedContacts` convenience-only
- [ ] 2.3 Add negative tests: cross-tenant read/write, forged tenant id, cross-location, role-without-module (must deny)

## 3. Idempotent atomic intake (ADR-R0-03 · inquiry-intake spec)
- [ ] 3.1 Implement intake as one transaction (contact + pipeline entry + optional task + activity) keyed by client idempotency key
- [ ] 3.2 Validate required fields + consent server-side (Zod on client, authoritative check on server); unknown consent never opt-in
- [ ] 3.3 Tests: duplicate submission (same key → one record), partial-failure rollback, invalid input rejected

## 4. Duplicate review / merge (inquiry-intake spec · wfd-dental-workflows)
- [ ] 4.1 Server duplicate match with confidence; expose candidates to the UI
- [ ] 4.2 Permissioned merge decision (confirm match / create new / not a match); preserve provenance + history; log activity
- [ ] 4.3 Assert no auto-merge and inquiry is never a confirmed clinical patient
- [ ] 4.4 Tests: potential-duplicate flagged, merge requires permission, provenance preserved

## 5. Keyboard-operable pipeline (acquisition-pipeline spec · accessible-by-default)
- [ ] 5.1 Add `@dnd-kit` KeyboardSensor + ARIA live-region announcements for stage moves
- [ ] 5.2 Ensure visible focus throughout; no reliance on drag/hover/color alone
- [ ] 5.3 Record stage history (from/to/actor/time); booked/attended not inferred from a move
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
