# SX — Development Sequence & Next Iteration

**ID:** SX-14-ITER-002
**Version:** 1.2 — reconciliation update (incorporates Aaron's six approved reconciliation decisions)
**Date:** 2026-12-16 (America/Chicago)
**Status:** Proposed. Opened under branch protection on `main`; not self-merged — awaits Aaron's merge.
**Supersedes:** sequencing and reconciliation assumptions of `SX-next-iteration-v1.1/SX-development-sequence-v1.1.md` only. Gate R0, the six planning stages (01–06), the execution/operations gates (E1–E5), the next-iteration windows, the 90-day program, the agent-execution contract and the definition of done from v1.1 **remain in force** and are not restated here.

GitHub: https://github.com/Aarondickerson/SX

---

## 1. Objective and relationship to v1.1

Continue the existing SX repository. This update layers the **six approved reconciliation decisions** (see PRD v1.2 §18, `SX-master-product-requirements-v1.2.md`) onto the v1.1 sequence and makes their sequencing consequences explicit. It **expands no product scope**: each item is a reconciliation of code/Figma/spec divergence or a clarification of already-planned work, tracked against the U01–U17 work packages (PRD v1.2 §20) and Appendix A source IDs (`requirement-traceability.md`).

v1.1's Gate R0 (repository reconciliation), stages 01–06, E1–E5, the recommended 10-day window, the 90-day program, the agent-execution contract and the reporting definition of done all stand unchanged. Read this document alongside v1.1.

---

## 2. Reconciliation decisions — sequencing consequences

| Decision | Work-package(s) | Sequencing consequence | Gate / exit evidence |
|---|---|---|---|
| **R-D1** Six primary domains, two-level icon-only + tooltips + text secondary nav | U01 (CORE-07) | Re-group the existing shell navigation into six domains; no new visual language. Additive to the shell already built. | Nav renders six icon-only primary domains with tooltips + text secondary nav; role/module gating preserved; keyboard + contrast verified (D-20). |
| **R-D2** "Sixth" official name; contextual intelligence cross-cutting, never a tab | U14; cross-cuts U02/U05/U06/U07/U08/U10/U12/U16 | Confirm (do not regress) the `Sixth` default already in code; sweep remaining spec/design references from "SX Intelligence" → "Sixth", preserving approved white-label exceptions. | `src/lib/brand.tsx`, `Topbar.tsx` and openspec `context` already read "Sixth" (confirmed); brand/naming tests green; no "SX Intelligence" string reintroduced outside approved tenant-relabel exceptions. |
| **R-D3** Retire standalone Pipeline; preserve capabilities in Patients Directory | U02 (CORE-06, BB-02, WFD-02) | Reconciliation (engineering) task: retire `src/pages/Pipeline.tsx` + routes `/pipeline`, `/patients/pipeline`; relocate stage filter, board view, stage transitions, history and keyboard affordance into the directory/record. | Standalone page/routes removed; stage filter + board view + transitions + append-only history + keyboard move all operate inside Patients Directory; no pipeline capability lost; matches Figma SoT. |
| **R-D4** `/tasks` for Tasks & Activity; `/inbox` reserved for future comms Inbox; interim redirect temporary | U02 (CORE-05) owns `/tasks`; U05/U06 own `/inbox` | Move the "Tasks & activity" nav target off `/inbox` to `/tasks`; add a **temporary** `/inbox` → `/tasks` redirect tracked under U05/U06 until the real Inbox ships; remove redirect when U05/U06 land. | `/tasks` serves Tasks & Activity; `/inbox` redirect flagged temporary in code + backlog under U05/U06; redirect removal is an explicit U05/U06 exit item. |
| **R-D5** New `tasks` + `services` module keys; "Service requests" label; provider-neutral delivery, Ward initial partner | `tasks` → U02 (CORE-05); `services` → U10 (CORE-08, SD-*, HQ-*) | Add `tasks` and `services` to `src/lib/types.ts` / `config.ts` when wired (purely additive). Model service delivery against a partner abstraction; configure The Ward as the first partner. | Module keys added without breaking existing gating; customer-facing "Service requests" label present; services catalog/entitlement/request/work-order/approval model partner-neutral with Ward configured first. |
| **R-D6** Four application surface boundaries | U01/U10/U11/U14/U15/U16 | Keep the four surfaces (W/C/H/P) as separate apps with separate permissions, reusing shared capabilities + design system. Control (C) and Ward HQ (H) are the two net-new internal surfaces (design D-06/D-07). | Surface boundaries documented; no cross-surface metadata/mark leakage; shared primitives reused; per-surface server-side permission boundaries defined. |

**Order of operations (reconciliation track, no scope expansion):** R-D2 confirmation (lowest risk, already in code) → R-D1 nav re-grouping and R-D3 pipeline relocation (customer-workspace, synthetic data, no provider access) → R-D4 route split + interim redirect → R-D5 additive module keys → R-D6 surface boundaries carried into D-06/D-07 design work. None of these require provider access; all proceed on synthetic data under the existing gates.

---

## 3. Traceability and guardrails

- Every reconciliation item above is traceable to U01–U17 and Appendix A / stable source IDs via `requirement-traceability.md`. No U-package is added, removed or re-scoped.
- The v1.1 non-negotiables hold: Eaglesoft remains the clinical/appointment source of truth; no auto-create/auto-merge of records; "unknown != zero"; permissions enforced server-side; synthetic data only; no live outbound messaging or production integrations.
- The reconciliation track runs under the existing R0/stage/E-gate governance and the agent-execution contract (v1.1 §8): separate builder and reviewer contexts, human approval for protected merges, **no agent self-approval or self-merge**. This change set is opened as a PR under `main` branch protection and held for Aaron's merge.

---

**End of SX-14-ITER-002 v1.2 reconciliation update** — read with the v1.1 development sequence, which remains in force.
