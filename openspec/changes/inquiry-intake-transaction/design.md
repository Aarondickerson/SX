# Design

## Context

The app (HEAD `b478779`) is a Vite + React + TS front end whose entire data layer is `src/lib/store.ts` — a `localStorage` mock explicitly built as a swappable stand-in for "the SX API + Postgres." Mutations flow UI → `actions.ts` → `store.ts`; reads flow `selectors.ts` → components. Authorization (`session.canAccess`, `selectors.scopedContacts`) is client-side only. There are no tests, no backend, no migrations. This design keeps that seam and makes the inquiry-intake slice server-authoritative behind it. Constraints are set by the project source-of-truth rules (Eaglesoft authority, inquiry≠patient, no auto-merge, unknown≠zero) and the R0 ADRs (`SX-next-iteration-v1.1/reconciliation/architecture-decisions.md`).

## Goals / Non-Goals

**Goals:**
- Replace the `store.ts` internals for the inquiry-intake slice with a Supabase/Postgres backend (RLS + Auth) without changing UI component contracts.
- Enforce tenant + location + role authorization on the server; prove isolation with a second synthetic tenant and negative tests.
- Make intake one idempotent, atomic transaction; add duplicate merge-review and keyboard-operable stage moves; full state coverage.
- Introduce the first automated tests (unit, E2E, RLS negative) with a "fails before fix, passes after" gate.

**Non-Goals:**
- No Eaglesoft, voice, inbox, Smile Studio, insurance, or admin/usage modules (WFD-03/05/06/07/09/10) — sequence-gated, out of scope.
- No real PHI, no live outbound messaging, no production integrations — synthetic data only.
- No production deployment; no self-approved merge/release.
- No UI redesign or second design-system library; reuse existing primitives and tokens.

## Decisions

- **Backend = Supabase (Postgres + RLS + Auth).** Rationale: named as the proposed backend in the PRD, so it is an addition not a stack change; RLS gives DB-enforced tenant/location isolation. Alternative (custom REST + ORM) rejected as more work for the same guarantees this slice needs. Owned Supabase RLS skills assume Next.js — adapt patterns to Vite/React; qualified-engineer review required (ADR-R0-01/02, risk R2/R3).
- **Keep the `store.ts` → `actions.ts` → `selectors.ts` seam.** Swap read/write bodies for async authorized calls; components change only to await async results and render new conflict/partial-failure states.
- **Idempotency via client-supplied key + server dedupe.** Reuse the patterns from the owned Webhook Replay & Idempotency gate (constant-time, process-once) for the intake write; one Postgres transaction per intake.
- **No auto-merge; merge is a permissioned, logged decision.** Governed by in-house `wfd-dental-workflows`.
- **Keyboard moves via `@dnd-kit` KeyboardSensor + ARIA live region.** Audited with the owned `accessible-by-default` scored gate.
- **Companion spec SX-07 (recovered 2026-12-13) adopted:** follow SX-07 §5/§6 — model `contacts` + `opportunities` + `pipeline_entries` (not the flat `Contact.stage`; ADR-R0-06 / conflict C2, supports "multiple inquiries per patient"), and add **Vitest + Playwright** + **React Aria** for the keyboard pipeline per SX-07 §3 *Required* tooling (conflict C1). The Untitled UI React adoption decision is deferred to a separate design-system ADR and is **out of scope** for this slice (keep existing primitives).

## Risks / Trade-offs

- **R2 — RLS skill/stack mismatch (Next.js vs Vite/React):** treat owned skills as reference; hand-review RLS policies.
- **R3 — No proven multi-tenant/runtime engineer:** tenant boundary, transaction, and durable-state decisions require a qualified human before merge.
- **R1/G4 — No test harness yet:** adding Vitest + Playwright is in-scope and is the gating evidence; slice is not "done" without negative tests passing.
- **S008 webhook script is unreviewed:** use its *patterns* only; do not execute the bundled script until WARD-POL-001 static review (risk R7).
- **Trade-off:** introducing a backend is heavier than finishing UI-only gaps, but UI-only work cannot satisfy any server-enforced acceptance criterion — this is the minimum that makes the slice real.
