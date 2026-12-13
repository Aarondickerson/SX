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
| DB suite (RLS + intake) | `npx vitest run tests/db` | **PASS — 13/13** |
| Full suite (app + db) | `npm test` | **PASS — 23/23** |
| Typecheck | `npm run typecheck` | **PASS** |
| App build (unchanged) | `npm run build` | **PASS** — JS 944.82 kB (backend not in client bundle) |

**RLS negative tests (all DENY, 7/7):** cross-tenant read; forged `workspace_id` insert; cross-location read; role-without-module; 2nd+3rd-tenant isolation; append-only `activities` (update/delete affect 0 rows).
**Intake (6/6):** atomic create (contact+opportunity+pipeline_entry+activity); idempotent same-key→one record; partial-failure rollback; invalid-input rejected; unknown consent stored unknown + inquiry≠patient; `move_stage` append-only + no outcome inference.

## NOT DONE / NOT COVERED (honest)
- **Remote migrations — NOT APPLIED** (gated; needs founder authorization + human migration plan).
- **Supabase Auth integration** — pglite uses an `auth.uid()` shim; real JWT/Auth path NOT exercised.
- **Realtime RLS** — NOT covered by pglite (needs a running Supabase).
- **Data-access adapter + async UI rewiring** (`store.ts` → backend) — DEFERRED to the next slice to preserve the working demo (task 1.4).
- **§4 duplicate-detection/merge flow** — not built.
- **Playwright E2E of the full slice** — NOT RUN (no browsers; needs the wired UI).
- **Full local `supabase start` / `db reset`** — NOT RUN here (no Docker); commands documented in `supabase/README.md` for a Docker-capable machine.

## Recommended next step
A qualified engineer runs `supabase start && supabase db reset` locally to confirm the migrations apply on real Postgres + Supabase Auth, then authorize the data-access adapter + async UI rewiring (task 1.4) as a separate reviewed slice. Still no remote push without an explicit migration plan + founder go.
