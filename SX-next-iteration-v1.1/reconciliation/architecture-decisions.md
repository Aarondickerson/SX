# SX — Architecture Decisions & Risk Register (Gate R0)

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · **Status:** Proposed — founder approval required before implementation.
These ADRs are **recommendations for the next slice**, not applied changes. No application code was modified in R0.

## Decisions requiring founder approval

> **SCOPE APPROVED — founder, 2026-12-13 (SX-14-ITER-002, Stage 06).** The founder approved the scope of the next iteration: ADR-R0-01, R0-02, R0-03, R0-04, R0-06 and R0-07, realized as the two validated OpenSpec changes `adopt-untitled-ui-design-system` and `inquiry-intake-transaction`. Untitled UI = free OSS tier only (no purchase). This satisfies Stage 06's "founder scope approval." **Remaining execution-time gates (not scope gates):** qualified-engineer review of tenant boundaries / durable state / transaction semantics (R3), independent security + production-readiness review (G6), and per-apply authorization. No application code has been changed.

### ADR-R0-01 — Introduce a server of record (Supabase/Postgres) behind the existing `store.ts` seam
- **Context:** `src/lib/store.ts` is a localStorage mock explicitly documented as a stand-in for "the SX API + Postgres." Every server-enforced acceptance criterion currently fails because there is no server.
- **Decision (proposed):** Introduce **Supabase (Postgres + Row-Level Security + Auth)** as the backend, consumed through a thin data-access module that replaces `store.ts`'s bodies. The UI and `actions.ts`/`selectors.ts` seams stay intact.
- **Why this, not a rewrite:** PRD already names Supabase/Postgres as the proposed backend, so this is a **backend addition, not a stack change** (constraint-compliant). Reuses 100% of the existing React UI.
- **Risks:** Owned Supabase RLS skills **assume Next.js**; we are Vite + React Router — adapt patterns, don't adopt the implied stack (see risk R2). Requires a qualified engineer to review tenant boundaries, durable state and auth (skill names alone don't prove this — per Owned Skill Routing "Remaining ownership gaps").
- **Status:** NEEDS FOUNDER + QUALIFIED-ENGINEER APPROVAL.

### ADR-R0-02 — Server-enforced tenant + location + role authorization
- **Decision (proposed):** Model `tenant` and `location` as first-class columns; enforce access with Postgres RLS + server-validated session claims, not the client `canAccess`/`scopedContacts` (which remain UI convenience only).
- **Acceptance:** cross-tenant and cross-location reads/writes are denied at the DB with negative tests (forged IDs, direct API). Introduce a **second synthetic tenant** to prove isolation (WFD-01.01/01.03).
- **Status:** NEEDS APPROVAL (depends on ADR-R0-01).

### ADR-R0-03 — Idempotent, atomic inquiry-intake write
- **Decision (proposed):** The inquiry→contact→pipeline→task→activity write is one atomic transaction keyed by a client-supplied idempotency key; duplicate submission returns the first result without double-writing. Aligns with the owned **Webhook Replay & Idempotency Contract Gate** patterns (reused for intake, not just webhooks).
- **Status:** NEEDS APPROVAL.

### ADR-R0-04 — Complete duplicate **merge decision** + **keyboard** pipeline, no auto-merge
- **Decision (proposed):** Add an authorized duplicate-review/merge decision step (no silent auto-merge; provenance preserved) and a `@dnd-kit` **KeyboardSensor** + ARIA for stage moves. Governed by the in-house `wfd-dental-workflows` (inquiry≠patient, no auto-merge) and `accessible-by-default` skills.
- **Status:** NEEDS APPROVAL.

### ADR-R0-05 — Resolve missing architecture source document — RESOLVED (2026-12-13)
- **Context:** The brief listed "SX Attio-Inspired React Functional Architecture" as a required source material; it was absent from the repo.
- **Resolution:** Document recovered (SX-07 V1.0) and ingested read-only at the repo docs root as `SX-attio-react-functional-architecture-v1.md`, registered as a companion specification to SX Master PRD V1.1, and verified against the repository. Full validation + conflict reconciliation in `SX-07-ingestion-and-reconciliation.md`.
- **Status:** **RESOLVED.** No code changed. Follow-on conflicts logged as C1–C4 (see that record) and ADR-R0-06 below.

### ADR-R0-06 — Adopt the SX-07 relational data model (contacts + opportunities + pipeline_entries) for the backend
- **Context (conflict C2):** SX-07 §5 + FR-06 (PIPE-012 "multiple inquiries per patient") separate `contacts`, `opportunities`, and `pipeline_entries`. The repo stores `stage` on `Contact`, which cannot represent multiple concurrent inquiries per person.
- **Decision (proposed):** When the backend lands (ADR-R0-01), model the schema per SX-07 — canonical `contacts` with related `opportunities`/`pipeline_entries`, `saved_views`, `activities`, `external_record_mappings` — rather than porting the flat localStorage shape. The existing UI adapts its reads; current demo behavior is preserved until cutover (no auto-overwrite).
- **Impact:** Refines the `inquiry-intake-transaction` OpenSpec change (its intake transaction creates an opportunity/pipeline_entry linked to a canonical contact).
- **Status:** NEEDS APPROVAL (depends on ADR-R0-01).

### ADR-R0-07 — Adopt Untitled UI React + React Aria as the component foundation (resolves conflict C1) — ACCEPTED (founder, 2026-12-13)
- **Context:** SX-07 §3 marks **Untitled UI React** and **React Aria** as *Required*. The repo currently uses hand-authored primitives (`components/ui/primitives.tsx`) with no React Aria and no tests. Founder selected **adopt** (Option A) over ratifying the hand-authored system.
- **Decision:** Migrate the design system to **Untitled UI React** components with **React Aria** behaviors, mapping Untitled UI tokens to the existing SX semantic CSS-variable tokens so **white-label theming (ADR-R0-02 / `sx-white-label-builder`) is preserved**. Add **Vitest + Playwright** (also required by §3). This **supersedes K4**.
- **License — DECIDED (founder, 2026-12-13): use the FREE open-source tier only.** No paid Untitled UI PRO license; **no purchase**. Any component the OSS tier does not cover is **custom-built** for now (keep/extend the existing hand-authored primitive). Pin the exact OSS version at implementation time.
- **Remaining implementation steps (not scope blockers):**
  1. **Token mapping** — map Untitled UI OSS primitive/semantic tokens to SX `--token` CSS variables for both themes (dark plum / Chalk+Carbon) with contrast validation.
  2. **No big-bang rewrite** — migrate component-by-component behind the existing `components/ui` export surface so pages don't change; keep the app building green throughout.
  3. **Custom-fill gaps** — for primitives with no OSS equivalent (e.g. ConfidenceBar, Logo, SyncChip/StaleBanner), retain the custom implementation on the shared tokens.
- **Impact:** `components/ui/*` reimplemented on Untitled UI (OSS) + React Aria where covered, custom elsewhere; `tailwind.config.ts`/`index.css` token bridge; new deps (untitled-ui OSS, react-aria-components, vitest, playwright — all free).
- **Status:** **APPROVED for implementation (founder scope approval 2026-12-13).** License cleared (OSS). Execution gated on apply authorization + independent review (G6); no app code changed yet.

## Decisions already evidenced in the repo (keep / do not rebuild)
- **K1 — Keep the Vite+React+TS+Tailwind stack.** Builds clean; matches PRD. No competing framework.
- **K2 — Keep CSS-variable token theming + `brand.tsx`.** White-label mechanism works; do not introduce a second design-system library (UI Library Router must respect this canonical system).
- **K3 — Keep the `store.ts` → `actions.ts` → `selectors.ts` seam.** It is the clean swap point for ADR-R0-01; do not scatter data access into components.
- **K4 — ~~Keep hand-authored `components/ui` primitives; Untitled UI is not used; no license to reconcile.~~ SUPERSEDED (2026-12-13) by conflict C1:** SX-07 §3 names **Untitled UI React** and **React Aria** as *Required*, so "nothing to reconcile" is no longer accurate. Recommended reconciliation: add Vitest+Playwright now; use React Aria for the new keyboard pipeline; **defer** the Untitled UI adopt-vs-ratify decision to a dedicated design-system ADR with license verification; do **not** remove working primitives. See `SX-07-ingestion-and-reconciliation.md` §3 (C1).

## Risk register
| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| R1 | No tests at all; regressions invisible | HIGH | Add Vitest (unit) + Playwright (E2E, skill owned) with the next slice; "fails before, passes after" gate (G4). |
| R2 | Owned Supabase/RLS skills assume Next.js; stack mismatch | MED | Treat as reference; qualified-engineer review of RLS for Vite/React (ADR-R0-01/02). |
| R3 | No qualified multi-tenant/runtime engineer proven by skills alone | MED-HIGH | Human review required before tenant/durable-state/queue decisions (per Owned Skill Routing). |
| R4 | 856 kB un-split bundle | MED | Route-level code-split + lazy Recharts before pilot (G8). |
| R5 | Client-side "audit"/authz could be mistaken for real controls | HIGH | Label demo clearly; server authz (ADR-R0-02) is prerequisite for any real-data pilot. No PHI until then. |
| R6 | Healthcare/PHI, telephony, dental-integration specialists absent | HIGH | Keep synthetic-only; defer regulated modules (WFD-03/05/07/09) to approved discovery; qualified humans gate. |
| R7 | Skills owned ≠ installed/validated/licensed for use | MED | Load only scoped, inspected versions; S008 webhook script not executed until static review (WARD-POL-001). |

## Dependencies (verified `package.json`)
Runtime: react/react-dom 18.3, react-router-dom 6.27, @tanstack/react-query 5.59, @tanstack/react-table 8.20, @dnd-kit/{core,sortable,utilities}, recharts 2.13, zod 3.23, date-fns 4, clsx. Build: vite 5.4, typescript 5.6, tailwindcss 3.4, postcss, autoprefixer, @vitejs/plugin-react. **No backend, auth, test or ORM dependency yet** — all introduced under ADR-R0-01 pending approval.
