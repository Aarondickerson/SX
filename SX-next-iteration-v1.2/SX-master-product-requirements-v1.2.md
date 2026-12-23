# SX — Master Product Requirements Document (PRD)

**Product:** SX (Sales Experience)
**Document ID:** SX-PRD-001
**Version:** 1.2 — reconciliation update (incorporates Aaron's six approved reconciliation decisions)
**Date:** December 16, 2026 (America/Chicago)
**Owner:** SX Product / Founder (Aaron)
**Status:** Draft for alignment incorporating approved reconciliation decisions. Not an approved production specification or customer quote. Opened under branch protection on `main`; not self-merged — awaits Aaron's merge.
**Reference implementation:** WFD Connect (SX Dental)
**Supersedes:** sequencing, IA and reconciliation assumptions only. The product intent, six design-to-handoff stages, white-label rules, WFD scope and conditional 90-day gates of v1.0 and v1.1 remain intact and in force.

---

## 17. V1.2 reconciliation update — purpose and relationship to prior versions

This document is an **additive amendment** on top of `SX-master-product-requirements-v1.md` (v1.0, repo root) and `SX-next-iteration-v1.1/SX-master-product-requirements-v1.1.md` (v1.1). Sections **1–16 of v1.1 remain in force verbatim**; this update does not restate or weaken them. The original files are preserved; nothing is overwritten. Existing WFD and CRM companion specifications (`WFD-Connect-*-v1.md`, `SX-attio-react-functional-architecture-v1.md` = SX-07) remain authoritative where this amendment is silent.

What v1.2 adds:

1. The **four application surface** model as a first-class product boundary (§19).
2. The six **approved reconciliation decisions** (§18), each carried to U01–U17 work packages and Appendix A source IDs.
3. The authoritative **U01–U17 work-package catalog** (§20) that the v1.2 planning package already references (IA reconciliation SX-DESIGN-IA-001, gap analysis SX-DESIGN-GAP-001, `requirement-traceability.md`, `gap-backlog.md`).

**No product scope is expanded.** Every item below either reconciles an existing divergence between code, Figma and the written specs, or names an already-planned capability. New capabilities are not introduced here.

**Decision provenance:** the six decisions in §18 were approved by Aaron for SX v1.2 and are recorded here as the reconciliation baseline. Changes to them require explicit owner approval (v1.1 §1.1 "Required" convention).

---

## 18. Approved reconciliation decisions (R-D1 … R-D6)

Each decision states the approved outcome, the traceability (U-packages and source IDs it governs), and its code/design/doc impact. These are **reconciliations and clarifications**, not new scope.

### R-D1 — Six primary domains, two-level navigation (customer workspace)
**Approved:** The customer-workspace navigation uses **six primary domains** — **Work · Operations · Growth & Marketing · Analytics · Services · Admin**. Navigation is **two-level**: six **icon-only** primary domains with **tooltips** at level 1, and **text secondary navigation** at level 2.
**Traceability:** U01 (role-aware nav, CORE-07), U02/U04/U05/U06/U09 (Work/Operations nodes), U08/U12/U16 (Growth & Marketing, Analytics), U10/U15 (Services), U01/U13 (Admin).
**Impact:** Reorganizes and labels existing structure; preserves the approved design system, `enabledModules` + role gating, and white-label strategy. **No redesign, no new visual language.** Detailed node-by-node map lives in `docs/sx-ia-navigation-reconciliation-v1.2.md` (SX-DESIGN-IA-001). Supersedes the earlier flat-list and the interim "seven domains" framing.

### R-D2 — Contextual intelligence is cross-cutting and named "Sixth"
**Approved:** Contextual intelligence is **cross-cutting** — surfaced as global search ("Search or ask Sixth"), inline assist panels, and the contextual-AI launcher — and is **never a standalone navigation tab**. **"Sixth" is the official intelligence name across all SX products.** Brand/requirements/design references are updated from "SX Intelligence" to "Sixth", **preserving explicitly approved white-label naming exceptions** (e.g. a tenant relabel such as "WFD Intelligence" remains valid only as an approved exception, never auto-derived per tenant).
**Traceability:** U14 (Sixth foundations & workspace, AI-01…AI-24, INT-01/02, BB-09/10); cross-cuts U02/U05/U06/U07/U08/U10/U12/U16.
**Impact:** "Sixth" is **product naming only** — it does not rename DB tables, API identifiers, the intelligence architecture or routes. **Code already defaults to "Sixth"** for both brands (`src/lib/brand.tsx` `ai: 'Sixth'`; `src/components/shell/Topbar.tsx` "Search or ask Sixth…"; openspec `context` block). This decision **confirms** that default and forbids regression to "SX Intelligence". Contextual-AI patterns are specified in `docs/sx-contextual-ai-patterns-u14-v1.2.md`.

### R-D3 — Standalone Pipeline page retired; capabilities preserved in Patients Directory
**Approved:** The standalone Pipeline page is **retired**. The acquisition pipeline persists as the stage field + append-only history and is surfaced **inside the Patients Directory**: **stage filter, board view, stage transitions, stage history, and keyboard accessibility are all preserved** within the directory/record.
**Traceability:** U02 (CORE-06 pipelines & saved filters, BB-02 stage history/aging/owners, WFD-02).
**Impact:** Engineering reconciliation (handled under the reconciliation track, not by this doc): retire `src/pages/Pipeline.tsx` and routes `/pipeline`, `/patients/pipeline`; relocate the keyboard-operable stage-move affordance (`@dnd-kit` KeyboardSensor + ARIA announcements, merged PR #2) into the directory/record stage control. No pipeline capability is lost; only the standalone top-level page is removed, matching the Figma source of truth.

### R-D4 — Tasks & Activity (`/tasks`) separated from the future communications Inbox (`/inbox`)
**Approved:** **Tasks & Activity** lives at **`/tasks`**. The future communications **Inbox** (messages + calls) is a separate capability at **`/inbox`**. An **interim `/inbox` → `/tasks` redirect is temporary** and is tracked under **U05/U06** until the real Inbox ships.
**Traceability:** U02 (CORE-05 tasks/queues/activity → `/tasks`), U05 (Inbox messages, WFD-05/06, BB-03) and U06 (telephony, WFD-05, BB-11) own the real `/inbox`.
**Impact:** Resolves the route/label collision where the "Tasks & activity" nav item currently points at `/inbox` (`src/lib/config.ts`). The interim redirect must be documented as temporary and removed when U05/U06 deliver the conversation inbox. Docs-level decision; the route split is tracked as a reconciliation/engineering task.

### R-D5 — New `tasks` and `services` module keys; "Service requests" customer label; provider-neutral delivery
**Approved:** Add new **module keys `tasks` and `services`**. The customer-facing label for the services module is **"Service requests"**. Service delivery is **provider-neutral**, with **The Ward as the initial partner** (not a hardcoded sole provider).
**Traceability:** `tasks` → U02 (CORE-05); `services` → U10 (CORE-08 support/service request, SD-01…SD-05/07/18, HQ-03/05/06/10/23, MKT-07/20).
**Impact:** Purely additive module keys to add to `src/lib/types.ts` / `src/lib/config.ts` when engineering wires them. Provider-neutrality means the services catalog, entitlements, requests, work orders and approvals model a partner abstraction; The Ward is the first configured partner, consistent with v1.1 §2.1 (SX = product; The Ward = founding managed-services partner) and the SX-vs-Ward separation.

### R-D6 — Four application surface boundaries
**Approved:** SX has **four application surfaces**, each with **separate permissions/access boundaries** while **reusing shared platform capabilities and design-system foundations**:
- **(W) Customer workspace** — white-label tenant app (WFD Connect and every future tenant).
- **(C) SX Control** — SX-branded internal product administration.
- **(H) Ward HQ** — Ward-branded internal agency management.
- **(P) Public / white-label** — unauthenticated tenant-themed routes (public Smile Studio, booking, lead capture).

**Traceability:** U01 (surfaces W/C/P), U10/U11 (C/H), U14 (all four), U15 (all four), U16 (P).
**Impact:** Detailed in §19. Confirms the boundary rule so nothing leaks between surfaces; Control/HQ operational metadata never renders in the tenant workspace, and no SX or Ward marks appear in (W) or (P).

---

## 19. Application surface model (four surfaces)

The four surfaces are **separate applications / entry points**, not tabs of one navigation. Each has its own audience, branding and permission boundary; all four reuse the shared primitives, tokens and platform services.

| Surface | App | Branding | Audience | Access boundary | Status |
|---|---|---|---|---|---|
| **(W) Customer workspace** | `apps/workspace` | White-label (tenant) | Tenant staff | Tenant + location + role; server RLS authoritative | Full IA reconciled (SX-DESIGN-IA-001) |
| **(C) SX Control** | `apps/sx-control` | SX-branded | SX internal | SX-internal roles; non-sensitive operational metadata only; no PHI | IA placed; detailed design D-06 |
| **(H) Ward HQ** | `apps/ward-hq` | Ward-branded | Agency internal | Agency roles; no standing patient access | Placed; design D-07 (next major increment) |
| **(P) Public / white-label** | tenant public routes | Tenant, unauthenticated | Patients / prospects | Unauthenticated, tenant-scoped; separate quotas; no private-library access | Placed; per U07/U16 |

**Hard boundary rules (preserve):**
- No SX or Ward marks appear in (W) or (P).
- SX Control / Ward HQ operational metadata never renders in the tenant workspace.
- Each surface reuses the same design-system foundation and shared platform capabilities (Core, Connect, Sixth, Automate, Insights, Meter) — the surfaces differ in audience, branding and permissions, **not** in their underlying primitives.
- Permissions are enforced **server-side per surface**; navigation visibility is convenience only.

---

## 20. Work-package catalog (U01–U17) — authoritative v1.2 mapping

The v1.2 planning package tracks delivery by the **U01–U17 work packages**. This catalog is the authoritative index; the per-requirement evidence and the Appendix A crosswalk (DI / BB / SD / MKT / HQ / AI, plus CORE / CON / AUTO / INT / INS / MTR / WFD) live in `requirement-traceability.md`. Surfaces use the §19 codes (W/C/H/P).

| U-pkg | Title | Surfaces | Band | Reconciliation touchpoints (this update) |
|---|---|---|---|---|
| **U01** | Tenant / design / Control | W, C, P | P0 R1 | R-D1 (role-aware nav), R-D6 (surfaces W/C/P), R-D2 (per-tenant Sixth relabel exception) |
| **U02** | CRM & daily work | W | P0 R1 | R-D3 (pipeline → Patients Directory), R-D4 (`tasks` at `/tasks`), R-D5 (`tasks` module key) |
| **U03** | Integration runtime | W, C | P0 R1 | R-D6 (integration registry on C surface) |
| **U04** | Dental scheduling / PMS | W | P0 feas / P1 R2 (discovery) | R-D1 (Operations domain) |
| **U05** | Inbox, SLA, automation | W | P1 R1/R2 | R-D4 (owns real `/inbox`; interim redirect tracked here) |
| **U06** | Telephony | W | P0 feas / P1 R2 (discovery) | R-D4 (Inbox → Calls at `/inbox`) |
| **U07** | Smile Studio | W, P | P1 cond R2 (discovery) | R-D6 (staff on W, public on P) |
| **U08** | Metrics / dashboards / attribution | W, H | P0 reg / P1 R1-R2 | R-D1 (Analytics domain) |
| **U09** | Revenue cycle (insurance/payments) | W | P0 disc / P2 (discovery) | R-D1 (Operations domain, gated) |
| **U10** | Shared services / agency access | W, C, H | P0 R1 | R-D5 (`services` key, "Service requests", provider-neutral, Ward initial partner), R-D6 |
| **U11** | Ward HQ | H | P0/P1 R1 | R-D6 (Ward HQ surface) |
| **U12** | Marketing engine | W, H | P0 contr / P1 | R-D1 (Growth & Marketing domain) |
| **U13** | Metering & commercial | W, C | P0 found / P1 | R-D1 (Admin: Usage & Billing), R-D6 (C surface) |
| **U14** | Sixth — contextual intelligence foundations & workspace | W, C, H, P | P0/P1 R1 | R-D2 ("Sixth" official name; cross-cutting, never a tab) |
| **U15** | Security, QA, operations | W, C, H, P | P0 throughout | R-D6 (per-surface access boundaries); R-D2/R-D3/R-D4 reconciliations verified under QA |
| **U16** | Capture & owned campaigns | W, P | P1 R2 | R-D1 (Growth & Marketing), R-D6 (public capture on P) |
| **U17** | Future expansion | — | P2 R3+ | Intentionally out of scope; no reconciliation applied |

**Traceability rule (v1.2):** every change introduced by this update maps to one or more U-packages and the Appendix A / stable source IDs above. No requirement is added, removed or re-scoped by this amendment; it reconciles presentation, naming, routing, module keys and surface boundaries only.

---

**End of SX-PRD-001 v1.2 reconciliation update** — read with v1.1 (sections 1–16) and v1.0, which remain in force.
