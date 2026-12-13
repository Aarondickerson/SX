# SX — Gap Backlog (Gate R0)

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · Derived from `requirement-traceability.csv` + `repo-baseline.md`.
Status legend: VERIFIED_COMPLETE · PARTIAL · ABSENT (confirmed by inspection) · BLOCKED · UNKNOWN.

## Summary counts (WFD-PRD V1 requirements)
- **Verified complete:** 5 (WFD-01.04, 01.06, 02.03, 02.05, 04.02)
- **Partial:** 13
- **Absent:** ~16 (whole modules 05/06/07/09 + most of 03, 10)
- **Unknown/feasibility:** WFD-03.01 and the voice/insurance discovery tracks
- **Overall:** WFD-02 (directory/inquiry/tasks) is the only substantially built module; everything else is demo-shell, stub, or absent.

## The six planning stages (01–06) — verification
| Stage | Verdict | Evidence / gap |
|---|---|---|
| 01 Brand identity | PARTIAL-VERIFIED | SX mark + two brand skins exist; founder brand *approval* evidence not in repo. |
| 02 Visual language | PARTIAL-VERIFIED | Token palette/type/motion present; contrast pairs **not** audited. |
| 03 Core design system | PARTIAL | Hand-authored primitives + 2 themes + state components. **Untitled UI not used** (no dep/license) — stage assumption N/A. Keyboard/contrast tests **not** done. |
| 04 Application experience | VERIFIED (demo) | WFD shell/home/patients/pipeline/schedule present; mobile behavior validated; screen/state inventory largely exists. |
| 05 Product requirements | PARTIAL | This reconciliation produces the traceability; P0/P1 contracts + data-ownership decisions still need founder sign-off. |
| 06 Engineering handoff | COMPLETE (2026-12-13) | Spec pinned (2 validated OpenSpec changes), ADRs accepted, migration/API contracts + runtime + test plan recorded, founder scope approval granted. See `stage-06-engineering-handoff.md`. E1 ready on apply. |

## Prioritized gaps (smallest-first within P0)

### G1 — No server-authoritative backend (foundational, blocks E1) — P0
The whole app is a browser mock. Authorization, tenant/location isolation, persistence, idempotency and transactions are **all client-side or absent**. Until a server of record exists, WFD-01.02/01.03, 02.x persistence, and every "server-enforced" acceptance criterion cannot pass. **This is the root dependency for the next slice.**

### G2 — Inquiry-intake transaction is not real — P0 (smallest valuable slice)
The inquiry → duplicate-review → pipeline → task → activity flow *exists in UI* but:
- **Duplicate review/merge decision UI is missing** (WFD-02.07) — only create-time detection exists.
- **Pipeline stage moves are not keyboard-operable** (WFD-02.04) — `@dnd-kit` PointerSensor only.
- **No server validation / idempotency / conflict + partial-failure states** (WFD-02.02/02.04).
→ **Chosen as the next OpenSpec change** (see §"Recommended next slice").

### G3 — Tenant/location authorization is advisory only — P0
`canAccess`/`scopedContacts` are client-side. Needs server-enforced tenant + location + role checks with negative tests (forged IDs, direct API, cross-location). Enabled by G1.

### G4 — No tests of any kind — P0 for handoff (Stage 06)
0 unit/integration/E2E/RLS tests; no `test`/`lint` script. The "regression fails before fix, passes after" and "denied cross-tenant" bars cannot be met. Add Vitest + Playwright (Playwright skill already owned).

### G5 — Accessibility unverified — P0 (recurring acceptance criterion)
No keyboard/contrast/screen-reader audit (WFD-01.05). Owned skill: **Accessible by Default**. Run against the inquiry slice as part of G2.

### G6 — List scale features missing — P1
Pagination, server-side filtering, saved views/presets (WFD-02.01/02.06).

### G7 — Whole modules absent — P1/P2 (expected, sequence-gated)
Eaglesoft (WFD-03), Voice (05), Inbox/comms (06), Smile Studio (07), Insurance/payment (09), Admin/usage/audit/migration (10). All gated behind discovery/provider/privacy approvals — **not** to be started this iteration.

### G8 — Build not code-split — P1
Single 856 kB JS chunk. Code-split Recharts/route chunks before pilot.

### G9 — Missing architecture source doc — P1 (documentation)
"SX Attio-Inspired React Functional Architecture" is referenced but absent (ADR-R0-05).

## Recommended next slice (smallest missing P0 functional workflow)
**Make the inquiry-intake transaction real**: persist the inquiry → duplicate-review → pipeline-entry → assigned-task → activity flow through a **server of record with tenant/location/role authorization, input validation, and idempotent atomic writes**, and complete the two missing UI pieces (duplicate **merge decision**, **keyboard-operable** stage moves) with full loading/empty/denied/validation/conflict/partial-failure/success states.

This is the smallest increment that converts the demo into a genuine E1 foundation and unblocks G1/G3/G4/G5 at once, reusing the existing UI and the deliberately-swappable `store.ts` seam. Detailed in OpenSpec change **`inquiry-intake-transaction`** and **ADR-R0-01..04**. **Requires founder approval before any app code changes** (introduces a backend — see ADRs).
