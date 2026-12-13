# SX — Stage 06 Engineering Handoff

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · **Status:** COMPLETE — founder scope approved.
**Exit evidence for development-sequence Stage 06** ("Pin spec, ADRs, migration/API contracts, tests, worktree and approved runtime; independent review and founder scope approval").
**No application code has been changed.** This is the pinned planning/handoff package that authorizes the next implementation iteration (E1) to begin on apply.

## 1. Pinned baseline
- Repo: `github.com/Aarondickerson/SX.git`, branch `main`, HEAD **`b478779b1907c5b38071772f3e243a2a8f5893cf`**.
- Build/types green (`tsc --noEmit` + `vite build`, exit 0). Evidence: `test-evidence.md`.
- Stack confirmed (no change): React 18 + TS + Vite + Tailwind + React Router + TanStack Query/Table + Zod + dnd-kit + Recharts.

## 2. Pinned specs (OpenSpec — both validate `--strict`)
| Change | Scope | Capabilities |
|---|---|---|
| `adopt-untitled-ui-design-system` | Stage-03 design system: migrate `components/ui` to Untitled UI (free OSS) + React Aria behind the stable export surface; token bridge; add Vitest+Playwright | `design-system` |
| `inquiry-intake-transaction` | E1 vertical slice: server-authoritative, tenant/location-scoped, idempotent inquiry → duplicate-review/merge → pipeline → task → activity | `inquiry-intake`, `tenant-authorization`, `acquisition-pipeline` |

## 3. Accepted ADRs (founder scope approval 2026-12-13)
- **ADR-R0-01** Supabase/Postgres + RLS backend behind the `store.ts` seam.
- **ADR-R0-02** Server-enforced tenant + location + role authorization; second synthetic tenant.
- **ADR-R0-03** Idempotent atomic intake transaction.
- **ADR-R0-04** Authorized duplicate merge (no auto-merge) + keyboard-operable pipeline.
- **ADR-R0-05** RESOLVED — SX-07 companion spec ingested.
- **ADR-R0-06** Adopt SX-07 relational model (contacts + opportunities + pipeline_entries).
- **ADR-R0-07** Adopt Untitled UI React — **free OSS tier only; custom-build uncovered components; no purchase.**
(Full text + risk register: `architecture-decisions.md`.)

## 4. Migration / API contracts
- Data model: SX-07 §5 relational schema (ADR-R0-06). First `.sql` migrations created under the `inquiry-intake-transaction` change on apply.
- App flow contract: SX-07 §6 (client validate → server authorize → DB transaction → cache invalidation → durable jobs).
- Data ownership: SX-07 §10 (Eaglesoft authoritative; SX owns inquiries/pipeline/tasks; pending ≠ confirmed).

## 5. Tests & approved runtime
- Test harness (Vitest unit + Playwright E2E) is in-scope and **required before "done"** (gap G4 / risk R1); whichever change applies first owns it.
- Runtime: local + synthetic data only this iteration. No production, no PHI, no live integrations. Supabase project is synthetic/non-production.

## 6. Worktree & sequencing
- Recommended apply order: **1) `adopt-untitled-ui-design-system`** (lower risk, no behavior change, stands up the design system + test harness) → **2) `inquiry-intake-transaction`** (E1 slice).
- Builder and independent-reviewer contexts kept separate; no self-approved merge/deploy.
- Agent assignments: `recommended-agent-assignments.md`.

## 7. Remaining execution-time gates (not scope gates)
- Qualified-engineer review of tenant boundaries / durable state / transaction & queue semantics (risk R3) before those decisions are finalized in code.
- Independent security + production-readiness review (G6) before any merge.
- Per-apply authorization from the founder; archive each OpenSpec change only after verified conformance.
- Healthcare/privacy specialist sign-off remains required before any real-data or regulated-module work (kept synthetic now).

## 8. Stage status after this handoff
| Stage | Status |
|---|---|
| R0 reconciliation | COMPLETE |
| 01 Brand / 02 Visual | Verified (approvals of final brand colors still open, §16 SX-07) |
| 03 Core design system | Direction set (Untitled UI OSS); realized by `adopt-untitled-ui-design-system` |
| 04 Application experience | Verified (demo) |
| 05 Product requirements | COMPLETE (traceability + scope approved) |
| **06 Engineering handoff** | **COMPLETE (this document)** |
| E1 Core implementation | READY — begins on `apply` authorization |

**Next action:** on your go, `apply adopt-untitled-ui-design-system` to start E1.
