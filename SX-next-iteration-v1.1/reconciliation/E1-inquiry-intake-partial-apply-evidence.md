# E1 Apply Evidence — `inquiry-intake-transaction` (PARTIAL)

**Date:** 2026-12-13 · **Branch:** `apply/inquiry-intake-keyboard-pipeline` (off main `017c674`) · **Author:** builder agent.
**Status:** front-end, no-backend slice implemented + self-tested green. **Backend/RLS/intake-transaction tasks remain GATED — not started.**

## Scope decision (why partial)
The change's own `tasks.md` requires founder + qualified-engineer approval of ADR-R0-01..04 before starting, and risk **R3** requires a qualified human for tenant-boundary / transaction / durable-state decisions before merge. Tasks §1–§2 (and the server half of §3–§4) require a **real Supabase project, Auth, RLS, SQL migrations, and secrets/credentials**, plus replacing the `store.ts` localStorage seam. Per the founder's constraints (no secret/credential exposure, no self-authorized release, qualified-engineer gate), these are **not auto-provisioned**. Implemented here only what is safe, ungated, needs no backend, and keeps the build green.

## What changed (implementation — `src/pages/Pipeline.tsx`)
- **Keyboard-operable pipeline (§5):** added `@dnd-kit` `KeyboardSensor`; cards can be picked up (Space/Enter), moved with arrow keys, dropped (Space/Enter), cancelled (Escape).
- **ARIA announcements + instructions:** `DndContext accessibility={{ announcements, screenReaderInstructions }}` — live-region narration for pick-up / over-stage / drop / cancel.
- **Visible focus:** focus-visible ring on pipeline cards (SX tokens); drag attributes already provide `role`/`tabIndex`/`aria-roledescription`.
- **Empty state (§6 partial):** real empty state on the pipeline (per filter) via the existing `EmptyState` component.
- **Stage history / no-inference (§5.3):** confirmed `moveStage` records from/to/actor/time and never sets `outcome` (booked/attended reconcile to Eaglesoft, never inferred).
- **Tests (§7):** `src/lib/actions.test.ts` (4) — stage history + actor, same-stage no-op, inquiry≠patient, unknown-consent-never-opt-in + unknown source provenance.

## Deliberately NOT changed
`store.ts` seam, `session.tsx`, `selectors.ts` — untouched. No backend, no secrets, no data-layer swap, no stack change.

## Test evidence (this environment)
| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | **PASS** (exit 0) |
| Production build | `npm run build` | **PASS** — JS 945.97 kB (gzip 271.13), CSS 25.09 kB |
| Unit/component | `npm test` | **PASS — 14/14** (3 files) |
| E2E full slice | `npm run test:e2e` | **NOT RUN** — gated (needs backend) + no browsers provisioned |
| RLS negative tests | — | **NOT RUN** — gated (no backend) |

## GATED / NOT DONE (honest)
- §1 Supabase project + schema + migrations + data-access module (infra + secrets).
- §2 RLS tenant/location/role + negative tests (R3).
- §3.1/§3.3 idempotent atomic server transaction + dedupe tests (server).
- §4.1/§4.2/§4.4 server duplicate match + permissioned merge flow + tests (server).
- §6 conflict / partial-failure / success / loading states (backend-dependent).
- §7.2 Playwright E2E of the full slice.
- §8 independent review + founder go/no-go + archive.

## To unblock the backend phase (founder action required)
1. Provision a **synthetic, non-production Supabase project**; provide credentials via env/secret manager (never committed).
2. Authorize a **qualified-engineer review** (R3) of RLS/tenant/transaction design.
3. Then a builder can implement §1–§4 behind the existing `store.ts` seam.
