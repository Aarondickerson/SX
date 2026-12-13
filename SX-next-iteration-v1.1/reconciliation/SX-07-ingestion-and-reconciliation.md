# SX-07 — Ingestion & Reconciliation Record

**Resolves:** ADR-R0-05 · **Iteration:** SX-14-ITER-002 (Gate R0) · **Date:** 2026-12-13 · Repo HEAD `b478779`
**Document ingested:** `SX-attio-react-functional-architecture-v1.md` (SX-07 — Core CRM Functional Architecture, V1.0) → added to the SX requirements documentation directory (repo root).
**Registration:** companion specification to **SX Master PRD V1.1**. **No application code changed** (documentation ingestion only).

## 1. What SX-07 is
The recovered CRM functional architecture: Attio as a *functional reference* (not a runtime dependency), Untitled UI as visual foundation, React/TS/Vite as the app, Supabase/Postgres as proposed backend, WFD Connect as the reference implementation. It expands master-sequence stages 4–6 and defines FR-01…FR-07, a conceptual DB schema, white-label model, industry-template architecture, and V0.1 acceptance gates. It is explicitly **proposed, not implemented or production-validated**, and several items are open approvals (§16).

## 2. Validation of the current repo against SX-07
Legend: CONFORMS · PARTIAL · DIVERGES.

| SX-07 area | Repo evidence | Verdict |
|---|---|---|
| **React stack** (§3) — React, TS, Vite, Tailwind, Router, TanStack Query+Table, Zod, dnd-kit, Recharts | `package.json`; all present | **CONFORMS** |
| **Required tooling** — Untitled UI React, React Aria, Vitest, Playwright | none present (hand-authored `components/ui/primitives.tsx`; 0 tests) | **DIVERGES** → C1 |
| **White-label** (§7) — token-based, no hardcoded brand, module flags, no mandatory SX branding | `brand.tsx`, `tailwind.config.ts` CSS-vars, `config.AVAILABLE_MODULES`, `Logo.tsx` PoweredBy=null | **CONFORMS (mechanism)**; terminology-config + 2nd tenant PARTIAL → C3 |
| **CRM functionality** (FR-04/05/06) — records CRUD, search/filter/sort/pagination, detail 360, pipelines, saved views | Patients/Record/Pipeline present; search+sort yes; pagination/filter-builder/column-settings/bulk/saved-views/table-pipeline-view NO; detail tabs partial | **PARTIAL** |
| **Database** (§5) — relational schema, tenant boundaries, RLS, transactions, JSONB custom fields | localStorage flat model (`store.ts`); no DB, no RLS, no transactions | **DIVERGES (expected pre-backend)** → C2 |
| **Reusable components** — table receives metadata/records/actions, no patient-specific logic | `Patients.tsx` is generic over `Contact`; decomposition partly matches FR-04/05 trees | **CONFORMS (principle)** |
| **WFD extensions** (§10) — Eaglesoft authoritative; SX owns inquiries/pipeline/tasks; pending≠confirmed; inquiry≠patient; no auto-merge | repo rules + `config.yaml` + in-house `wfd-dental-workflows` skill | **CONFORMS (strong)** |
| **App flow** (§6) — validate→authorize→transaction→cache-invalidation→durable jobs | not yet (client-only), but is exactly the proposed next slice | **PARTIAL (planned)** |

## 3. Architectural conflicts reconciled (no auto-overwrite)

### C1 — Component foundation, accessibility library, test tooling — OPEN DECISION
SX-07 marks **Untitled UI React**, **React Aria**, **Vitest**, **Playwright** as *Required*. The repo uses **hand-authored primitives**, **no React Aria**, and **no tests**. SX-07 itself says "exact component and token mapping remains to be inspected and approved" (§3, §16), so Untitled UI is **not yet locked**.
- **Supersedes ADR K4** ("Untitled UI not used; nothing to reconcile") — K4 is no longer accurate now that the companion spec names Untitled UI as the foundation.
- **Reconciliation (recommended, pending founder approval):**
  1. **Add Vitest + Playwright now** — non-negotiable (matches SX-07 *Required* and gap G4/risk R1). Scheduled in the `inquiry-intake-transaction` tasks.
  2. **Adopt React Aria patterns for the new keyboard pipeline** (aligns the a11y work to spec).
  3. ~~Defer the Untitled UI adoption decision.~~ **DECIDED 2026-12-13 (founder): adopt Untitled UI React (Option A)** — see ADR-R0-07. Migrate component-by-component behind the existing `components/ui` export surface, map Untitled UI tokens to SX CSS variables (preserve white-label), add Vitest+Playwright. Prerequisites before code: license-tier verification (OSS vs PRO; no purchase without approval), version pin, token mapping. Planned in OpenSpec change `adopt-untitled-ui-design-system`. Working primitives are not removed until each replacement lands green.

### C2 — Data model: contact-centric stage vs. canonical-contact + opportunities + pipeline_entries — ADR-R0-06
SX-07 §5 + FR-06 (PIPE-012 "multiple inquiries per patient") model **contacts**, **opportunities**, and **pipeline_entries** as separate entities. The repo stores `stage` directly on `Contact`, which **cannot represent multiple concurrent inquiries per person**.
- **Reconciliation:** the backend introduced by the `inquiry-intake-transaction` change SHOULD adopt the SX-07 relational model (contacts + opportunities/pipeline_entries + saved_views + activities), **not** port the flat localStorage shape. This refines the planned backend; the existing UI adapts its reads. Logged as **ADR-R0-06** (see `architecture-decisions.md`). Not an overwrite of current functionality — the demo keeps working until the backend lands.

### C3 — White-label gaps (minor) — no conflict, future scope
Per-workspace **terminology configuration** (WS-009) and a truly **isolated second tenant** (WS-001/011) are not yet implemented; repo has two brand *skins*, not two data-isolated tenants. Illustrative SX-07 WFD color `#18383F` (teal) differs from the repo's WFD dark-plum — SX-07 says "Example configuration only," and final WFD brand colors remain an open approval (stage 01/02, §16). **No action beyond tracking.**

### C4 — Absent subsystems — no conflict, sequence-gated
Saved views (FR-06), SX Automate workflow engine (FR-07), object/attribute metadata (FR-02/03), `audit_logs`, `external_record_mappings`, import/export (REC-016) are absent — consistent with the gap backlog; deferred by the development sequence. No conflict.

## 4. Alignment wins (SX-07 validates prior R0 work)
- The OpenSpec change **`inquiry-intake-transaction`** matches SX-07 §6 (app flow), §5 (RLS + transactions), §10 (data ownership) and the §12 V0.1 acceptance gates — the recovered spec **confirms the chosen smallest-P0 slice** (with the C2 data-model refinement).
- In-house skills **`wfd-dental-workflows`** and **`ward-brand-governance`** are validated by §10 and §7 respectively.
- The deliberately swappable `store.ts` seam matches SX-07 §6's UI/persistence separation.

## 5. Traceability update
`requirement-traceability.csv` extended with an SX-07 FR section (WS-/OBJ-/REC-/DET-/PIPE- IDs) mapped to current repo status. WFD-xx rows unchanged except where SX-07 adds evidence (white-label, data ownership).

## 6. ADR-R0-05 resolution
**RESOLVED.** The missing "SX Attio-Inspired React Functional Architecture" source document has been recovered, ingested read-only at the repo docs root as `SX-attio-react-functional-architecture-v1.md`, registered as a companion specification to SX Master PRD V1.1, and verified against the repository. Architectural conflicts are logged as C1–C4 with C2 escalated to ADR-R0-06; all remain **open decisions for founder/qualified-engineer approval**. No application code was changed.
