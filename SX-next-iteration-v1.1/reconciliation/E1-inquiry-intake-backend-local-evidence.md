# E1 Apply Evidence — `inquiry-intake-transaction` BACKEND (LOCAL)

**Date:** 2026-12-13 · **Branch:** `apply/inquiry-intake-backend-local` (off main `3ffdebd`) · **Author:** builder agent.
**Authorization:** engineer approved the backend-review package; secret rotated (S1 cleared). This pass implements the **server of record LOCAL-ONLY** (synthetic). **No remote/production migrations. No live Supabase contacted. No secret used/stored.**

## What was implemented
Promoted the engineer-approved `backend-review/proposed-*.sql` into runnable migrations:
- `supabase/migrations/0001_schema.sql` — tenancy spine (workspaces/locations/roles/memberships) + inquiry-intake domain (contacts, opportunities, pipelines, pipeline_stages, pipeline_entries, tasks, activities), `idempotency_keys`, `audit_logs`; tenant-consistent composite FKs; ≥1-contact-method + enum checks.
- `supabase/migrations/0002_rls.sql` — RLS on all tenant tables; scope helpers `auth_workspace()`/`auth_can_location()`/`auth_has_module()` derive from `auth.uid()`/memberships **only** (S3); service role bypasses RLS by design (S4); reference tables tenant-scoped (S5); `activities`/`audit_logs` append-only.
- `supabase/migrations/0003_intake_rpc.sql` — `intake_inquiry` (atomic + idempotent, server-validated) and `move_stage` (append-only history, never infers outcome), both `security definer` scoping via `auth_workspace()`.
- `supabase/seed.sql` — **3 synthetic tenants** (2 dental + 1 non-dental), 5 users across roles (workspace_admin/front_office/marketing), 4 locations, pipelines+stages, cross-tenant rows.
- `supabase/config.toml`, `supabase/README.md` — local-only; remote push explicitly disallowed.

## How it was verified WITHOUT Docker
Docker is unavailable here, so the **real** `supabase/migrations/*` + `seed.sql` are loaded into an in-process Postgres (**pglite**) with a test-only `auth.uid()` shim and a non-superuser role so RLS is actually enforced (`tests/db/harness.ts`). This proves the SQL/RLS/RPC logic; it does **not** exercise Supabase Auth/JWT or Realtime (see NOT COVERED).

## Test evidence (this environment)
| Check | Command | Result |
|---|---|---|
| DB suite (RLS + intake) | `npx vitest run tests/db` | **PASS — 19/19** |
| Full suite (app + db) | `npm test` | **PASS — 29/29** |
| Typecheck | `npm run typecheck` | **PASS** |
| App build (unchanged) | `npm run build` | **PASS** (backend not in client bundle) |

**RLS negative tests (all DENY, 10/10):** cross-tenant read; forged `workspace_id` insert; cross-location read; role-without-module; 2nd+3rd-tenant isolation; append-only `activities` (update/delete affect 0 rows); **C1** `roles` write denied (no escalation); **H1** cross-tenant `workspace_branding` read + non-settings write denied; **M1** forged `activities.actor_id` rejected.
**Intake (9/9):** atomic create (contact+opportunity+pipeline_entry+activity); idempotent same-key→one record; partial-failure rollback; invalid-input rejected; unknown consent stored unknown + inquiry≠patient; `move_stage` append-only + no outcome inference; **H2** module-denied intake; **H2** out-of-grant-location intake denied; **H3** module-denied `move_stage`.

## Security remediation — independent review findings (2026-12-13)
An independent security review flagged one Critical + three High + one Medium. All addressed on this branch and re-validated (pglite **and** real Postgres):
| ID | Finding | Fix |
|---|---|---|
| **C1** (Critical) | `roles` RLS disabled → global privilege escalation via Data API | `enable row level security` + read-only `to authenticated` select policy, **no write policy** (migration/service-role writes only) |
| **H1** (High) | `workspace_branding` RLS disabled → cross-tenant read/deface | `enable row level security` + tenant-scoped select + settings-gated write |
| **H2** (High) | `intake_inquiry` (definer) skipped module/location gates | added `auth_has_module('patients')` + `auth_can_location()` checks |
| **H3** (High) | `move_stage` (definer) skipped module/location gates | added the same checks after entry lookup |
| **M1** (Medium) | `activities` insert allowed forged actor/location | with-check now requires `actor_id = auth.uid()` + allowed location |
Verified-good items from the review (no client-trusted `workspace_id`, pinned `search_path`, append-only logs, atomic+idempotent intake, clean no-remote CI) were retained.

## Real local Supabase validation (Docker) — 2026-12-13
Docker Desktop 29.10.1 verified. Ran the real stack (Postgres **17.12**) LOCAL-only (no remote link):
- `supabase start` → migrations `0001/0002/0003` **applied cleanly** + seed loaded.
- `supabase db reset` → **re-applied from scratch cleanly** (the exact CI command).
- Structural (real PG): **14 tables, 18 policies, 3 workspaces, 2 contacts, 14 stages**.
- **RLS enforcement on real Postgres** via the `authenticated` role + JWT claims (how PostgREST runs):
  - Tenant A admin: sees 1 contact; sees tenant B by id = **0**.
  - Tenant B front: sees 1 contact; sees tenant A by id = **0**.
  - Marketing (no `patients` module): sees **0**.
  - **C1** non-privileged `roles` update → **0 rows** (write denied). **H1** tenant B reads tenant A branding → **0**.
  - **H2/H3** RPCs as marketing/out-of-grant-location raise **`module_denied`/`location_denied`** on real PG.
- Validates the real `auth.uid()`/claims path (not just the pglite shim). Local demo keys printed by the CLI are Supabase's public per-install defaults — not real secrets, not stored.

## Reusable CI job
`.github/workflows/backend-validation.yml` (push / PR / dispatch / `workflow_call`):
- **unit** job (no Docker): `typecheck` + `npm test` (pglite DB suite) + `build`.
- **migrations** job: `supabase start` → `supabase db reset` → asserts RLS tenant isolation **+ C1 `roles`-write-denied + H2/H3 RPC `module_denied`** on Postgres → `supabase stop`. LOCAL/synthetic only; never links or pushes to a remote project.

## NOT DONE / NOT COVERED (honest)
- **Remote migrations — NOT APPLIED** (gated; needs founder authorization + human migration plan).
- **Realtime RLS** — not asserted (needs a Realtime-level channel test).
- **Supabase Auth end-to-end** — RLS validated via `authenticated` + JWT claims; full GoTrue sign-in/session flow not yet wired.
- **Data-access adapter + async UI rewiring** (`store.ts` → backend) — DEFERRED to the next slice to preserve the working demo (task 1.4).
- **§4 duplicate-detection/merge flow** — not built.
- **Playwright E2E of the full slice** — NOT RUN (needs the wired UI).

## Recommended next step
Authorize the data-access adapter + async UI rewiring (task 1.4) as a separate reviewed slice. Still no remote push without an explicit migration plan + founder go.
