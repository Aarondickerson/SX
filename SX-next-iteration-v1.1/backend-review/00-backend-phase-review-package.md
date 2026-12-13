# SX — Backend Phase Engineering & Security Review Package

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · **Baseline:** `main` @ `017c674` (local `4b0b13a` branch).
**Scope:** read-only architecture + security review of the *proposed* backend for the smallest sufficient next phase (inquiry-intake slice + tenancy spine). **No live Supabase API was contacted; no migrations applied; no secrets stored.**
**Classification of every statement:** `[VERIFIED]` from repo/code, `[PROPOSED]` design not yet built, `[ASSUMED]` unconfirmed, `[UNVERIFIED]` needs human/dashboard confirmation.

> **GATE STATUS: BLOCKED.** Backend implementation must not begin until (1) the exposed secret key is rotated, (2) critical findings S1–S4 are addressed in the design, and (3) a **qualified human engineer** reviews and approves. This document is the review package for that human. It does not authorize implementation.

---

## 0. Security preamble — credential exposure (ACTION REQUIRED)

- **[VERIFIED] A Supabase secret key (`sb_secret_…`) was pasted into the agent chat.** It is now in the conversation transcript and must be considered compromised.
  - **Remediation (owner, immediately): rotate the secret/service key** in the Supabase dashboard (Settings → API). Finding **S1 (Critical)**.
  - The publishable/anon key and the project URL are not secret (the anon key is designed for the browser and is protected only by RLS).
- **[VERIFIED] No key values are written in this repo.** `.gitignore` already ignores `.env` / `.env.*` (except `.env.example`). Added `.env.example` with variable **names only**.
- **[PROPOSED] Secret handling rule:** the secret key is server-side only (edge functions / CI secret store). It must never be `VITE_`-prefixed, because Vite inlines `VITE_*` into the client bundle. Finding **S2 (Critical)** if ever violated.

---

## 1. Backend Readiness Assessment  *(Deliverable 1)*

| Dimension | State | Evidence |
|---|---|---|
| Backend code | **None exists** | `[VERIFIED]` entire data layer is `src/lib/store.ts` (localStorage); no server, no SQL, no migrations in repo |
| Data model | Proposed only | `[PROPOSED]` SX-07 §5 relational model; ADR-R0-06 |
| AuthZ today | Client-side only | `[VERIFIED]` `session.tsx` (`canAccess`), `selectors.ts` (`scopedContacts`) — advisory, trivially bypassable |
| AuthN today | Mock | `[VERIFIED]` `login`/`switchUser` set a localStorage session; `mfaVerified` is a client boolean with no server check |
| Tests | Harness present | `[VERIFIED]` Vitest 14/14 on `main`; Playwright config present, **NOT RUN** (no browsers); 0 backend/RLS tests |
| Target platform | Supabase | `[UNVERIFIED]` project ref `qlfntqktscmnywtjifkg` from the URL; mapping to the "sx-development" **non-production** project must be confirmed in the dashboard by a human (not via the exposed secret) |
| Idempotency/transactions | Absent | `[VERIFIED]` store writes are independent, synchronous, non-atomic, no idempotency |

**Readiness verdict: NOT READY to implement.** Ready to *design-review*. The front end is a sound, swappable seam; the server of record, tenancy spine, RLS, and transactional intake are entirely unbuilt and must be designed + human-reviewed first.

---

## 2. Multi-Tenant Architecture Review  *(Deliverable 2)*

- **[PROPOSED] Tenancy spine (SX-07 §5):** `workspaces` (= tenant) → `locations`, `workspace_memberships`, `roles`. Every tenant-scoped row carries `workspace_id` (tenant) and, where applicable, `location_id`.
- **[PROPOSED] Model (ADR-R0-02):** three-level scoping — **tenant → location → role/module**. Enforced in Postgres via RLS keyed off the authenticated user's memberships, never off client-supplied ids.
- **[VERIFIED] Current gap:** today a "tenant" does not exist; `config.ts` hardcodes one workspace (`wfd`) and the user list. `scopedContacts` filters by `locationId` only, client-side.
- **[PROPOSED] White-label-first preserved:** branding is per-`workspace` (`workspace_branding`), already mirrored client-side by `brand.tsx` tokens. Tenancy must not leak SX identity into customer workspaces — no SX-global tables joined into customer reads. Finding **S5 (Medium)** tracks the risk of shared lookup tables bleeding cross-tenant rows.
- **[PROPOSED] Second/third tenant:** the `tenant-authorization` spec requires ≥2 isolated synthetic tenants; the review test strategy (§7) uses **three** fictional tenants to prove isolation beyond a pair.

**Risks:** R2 (owned RLS skills assume Next.js, not Vite/React — treat as reference), R3 (no proven multi-tenant engineer — **this review is the mitigation**).

---

## 3. Database Schema Review  *(Deliverable 3)*

Scope = smallest sufficient next phase. Proposed DDL (review-only): **`proposed-schema.sql`** in this folder — marked DO NOT APPLY.

- **[PROPOSED] Slice tables:** `workspaces`, `locations`, `workspace_memberships`, `roles`, `contacts`, `opportunities`, `pipelines`, `pipeline_stages`, `pipeline_entries`, `tasks`, `activities`, `idempotency_keys`, `audit_logs`.
- **[PROPOSED] Relational (not flat) per ADR-R0-06 / conflict C2:** `contacts` ← `opportunities` ← `pipeline_entries` (current stage via FK). Removes the client's flat `Contact.stage`, enabling multiple inquiries/opportunities per person.
- **[PROPOSED] Integrity rules:** every tenant-scoped table has `workspace_id uuid not null`; FKs must be **tenant-consistent** (a child's `workspace_id` must equal its parent's — enforced by composite FKs or triggers, Finding **S6**). `activities` is append-only (no UPDATE/DELETE grant to ordinary roles) to satisfy the acquisition-pipeline "append-only stage history" requirement.
- **[PROPOSED] Consent + provenance as typed columns** (`contacts.consent`, `contacts.source_provenance`) — unknown consent is a first-class value, never defaulted to opt-in (matches `[VERIFIED]` client `createInquiry`).
- **[PROPOSED] Clinical boundary:** `contacts.type` enum (`inquiry` | …); no "confirmed patient" is created at intake; booked/attended live on `appointments` reconciled from Eaglesoft, never inferred — matches the acquisition-pipeline spec and the in-house `wfd-dental-workflows` skill.

---

## 4. RLS & Authorization Policy Matrix  *(Deliverable 4)*

Proposed policies (review-only): **`proposed-rls-policies.sql`** — DO NOT APPLY. Summary matrix (all `[PROPOSED]`):

| Table | SELECT | INSERT | UPDATE | DELETE | Scope predicate |
|---|---|---|---|---|---|
| contacts | member of workspace + location in membership + role has `patients` | same | same + field rules | **deny** (archive flag only) | `workspace_id = auth_workspace()` AND `location_id = any(auth_locations())` |
| opportunities | as contacts | as contacts | as contacts | deny | via parent contact's workspace/location |
| pipeline_entries | as contacts | role can move stage | role can move stage | deny | tenant+location via opportunity |
| tasks | member + location | member + location | assignee/manager | deny | `workspace_id` + `location_id` |
| activities | member + location | member (system writes) | **deny (append-only)** | **deny** | `workspace_id` + `location_id` |
| idempotency_keys | owner only | owner | deny | TTL job (service role) | `workspace_id` + `created_by` |
| audit_logs | admin role only | service role only | **deny** | **deny** | `workspace_id` |
| workspaces / workspace_branding | members read; admin write | service/admin | admin | deny | `id = auth_workspace()` |
| workspace_memberships | self + admins | admin | admin | admin | `workspace_id` |

- **[PROPOSED] Helper functions** `auth_workspace()`, `auth_locations()`, `auth_has_module(text)` derive scope from the JWT/`workspace_memberships` — **never** from request payload (defeats forged-tenant-id, spec scenario). Finding **S3 (Critical)** if any policy reads a client-supplied `workspace_id`.
- **[PROPOSED] Module→role mapping** mirrors `config.ts ROLES` server-side so `canAccess` becomes convenience only.
- **[PROPOSED] Service-role usage** (secret key) is confined to server jobs (idempotency GC, Eaglesoft sync) and **bypasses RLS** — every service-role path needs an explicit manual tenant filter + review. Finding **S4 (Critical)**.

---

## 5. Transaction & Concurrency Design  *(Deliverable 5)*

- **[PROPOSED] Atomic intake:** one Postgres transaction (or a `security definer` RPC) creates contact + opportunity + pipeline_entry + optional task + creation activity, or rolls back entirely (spec: partial-failure rollback).
- **[PROPOSED] Idempotency:** client supplies a UUID idempotency key; `idempotency_keys (workspace_id, key)` has a **unique** constraint; the RPC inserts-or-returns the prior result. Reuses the owned Webhook Replay & Idempotency *patterns* (process-once) — note S008's bundled script is **unreviewed and must not be executed** (WARD-POL-001, risk R7).
- **[PROPOSED] Concurrency:** stage moves use optimistic concurrency (`updated_at`/row version) or `select … for update`; concurrent moves serialize and the stage history stays consistent. Duplicate-merge is a separate, permissioned, logged transaction — no auto-merge.
- **[PROPOSED] Durable jobs** (Eaglesoft sync, messaging) run server-side with bounded retries + backoff + failed-job review (SX-07 §4) — out of scope for this slice but must not double-write.

---

## 6. Security Findings & Risk Register  *(Deliverable 6)*

| ID | Sev | Finding | Status | Remediation |
|---|---|---|---|---|
| S1 | **Critical** | Supabase secret key exposed in chat transcript | **OPEN** | Rotate the secret key now; treat as compromised |
| S2 | Critical | Risk: secret key reaching the client via `VITE_` prefix | Preventive | Server-only; lint/CI check that no `VITE_*` holds a secret |
| S3 | Critical | RLS reading client-supplied `workspace_id` would defeat tenant isolation | Design rule | Scope only from `auth_workspace()`/memberships; negative test forged id |
| S4 | Critical | Service-role (secret) bypasses RLS | Design rule | Confine to reviewed server jobs; explicit tenant filters; audit every use |
| S5 | Medium | Shared/global lookup tables could leak cross-tenant rows | Design rule | Tenant-scope or make read-only reference data with no tenant rows |
| S6 | Medium | Cross-tenant FK inconsistency (child row pointing at another tenant's parent) | Design rule | Composite tenant-consistent FKs or validation triggers |
| S7 | Medium | AuthN is mock; `mfaVerified` is client-only | **OPEN** | Replace with Supabase Auth; enforce server-side; real session expiry/revocation |
| S8 | Low | 856→946 KB bundle; no code-splitting | Open (G8) | Route-level code-split before prod |
| S9 | Info | HIPAA: Supabase alone ≠ compliant; BAAs/isolation required | Noted (SX-07 §5) | Synthetic data only until a privacy specialist signs off |
| R2 | Risk | Owned RLS skills assume Next.js, not Vite/React | Mitigate | Treat as reference; hand-review policies |
| R3 | Risk | No proven multi-tenant/runtime engineer | **This review + §9 package** | Qualified human sign-off required before build |

---

## 7. Automated Database & Integration Test Plan  *(Deliverable 7)*

- **[PROPOSED] Fixtures:** 3 synthetic tenants (Woodlands Family Dental, a 2nd dental group, a non-dental workspace to prove industry-module separation), each with ≥2 locations, ≥3 users across distinct roles (front_office, office_manager, leadership/admin). **Synthetic only.**
- **Positive:** in-tenant CRUD within permitted location/module succeeds; valid intake creates exactly one of each linked row; stage move logs history with actor/time.
- **Negative (must DENY):** cross-tenant read/write by id; forged `workspace_id` in payload; cross-location read; role-without-module endpoint; realtime subscription to another tenant's channel; ordinary user UPDATE/DELETE on `activities`/`audit_logs`.
- **Transaction/idempotency/concurrency:** duplicate submit (same key → one record); partial-failure rollback (inject task-write failure); two concurrent stage moves; concurrent duplicate-merge attempts.
- **Harness:** Vitest (unit/RPC contract) + Playwright (E2E) already in repo; add pgTAP or RLS integration tests run against a **local/synthetic** Supabase, "fails before fix, passes after." Evidence must mark anything unexecuted **NOT RUN**.

---

## 8. Prioritized Remediation Recommendations  *(Deliverable 8)*

1. **Rotate the exposed secret key (S1)** — blocker, do first.
2. Lock the design rules S2/S3/S4 into the schema/RLS before any code.
3. Stand up **local/synthetic** Supabase; confirm project ref ↔ `sx-development` non-prod in the dashboard (human, not via secret).
4. Author `proposed-schema.sql` + `proposed-rls-policies.sql` as the first reviewed migrations; apply **locally only**.
5. Implement intake RPC (atomic + idempotent) + RLS; add the negative-test suite (§7); iterate to green.
6. Replace mock auth with Supabase Auth (S7) within this slice's login path.
7. Independent security review of the applied local design; then founder + qualified-engineer go/no-go.

---

## 9. Qualified Human Engineer Review Package  *(Deliverable 9)*

For the reviewing engineer, in this folder / repo:
- This document (readiness, architecture, schema, RLS matrix, transactions, findings, tests, remediation).
- `proposed-schema.sql`, `proposed-rls-policies.sql` — **PROPOSED, DO NOT APPLY**.
- Specs: `openspec/changes/inquiry-intake-transaction/specs/{inquiry-intake,tenant-authorization,acquisition-pipeline}/spec.md`.
- ADRs: `reconciliation/architecture-decisions.md` (R0-01..07).
- Companion spec: `SX-attio-react-functional-architecture-v1.md` (§4 flow, §5 schema, §10 ownership).
- Current authz code to replace: `src/lib/session.tsx`, `src/lib/selectors.ts`, `src/lib/store.ts`.
**Questions for the engineer:** (a) composite-FK vs trigger for tenant-consistency? (b) RPC `security definer` vs app-layer transaction? (c) realtime RLS channel strategy? (d) JWT claims vs membership-table lookup for `auth_locations()`? (e) idempotency key TTL + GC ownership?

---

## 10. Backend Phase Approval / Blocked Recommendation  *(Deliverable 10)*

**RECOMMENDATION: BLOCKED — do not begin backend implementation or remote migrations.**
Clear these first: **S1 (rotate secret)**; design rules **S2/S3/S4** locked into schema/RLS; project ref ↔ non-prod project **confirmed by a human**; and a **qualified human engineer approves** this package. On approval, the authorized next step is **local-only** implementation of the schema/RLS/intake RPC with the negative-test suite — still no remote/production migrations, still synthetic data only, still no self-approved release.

**Explicit authorization is required before proceeding beyond this review.**
