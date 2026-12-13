# SX — Repository Baseline (Gate R0)

**Iteration:** SX-14-ITER-002 · **Date:** 2026-12-13 · **Primary agent:** Master Orchestrator
**Mode:** Read-only reconciliation. **No application code was changed.** Only supported read/typecheck/build commands were run, plus planning docs written under `SX-next-iteration-v1.1/reconciliation/`.

## 1. Repository identity
| Field | Value |
|---|---|
| Remote | `origin` → https://github.com/Aarondickerson/SX.git |
| Branch | `main` |
| HEAD SHA | `b478779b1907c5b38071772f3e243a2a8f5893cf` |
| Recent commits | `b478779` Ward skill governance + in-house skill drafts · `9333e13` OpenSpec setup · `35afd54` brand/theme layer · `0b6cbf6` WFD Connect P0 vertical slice |
| Working tree | Clean except untracked `SX-next-iteration-v1.1/` (this package). No uncommitted app-code edits. |

## 2. Stack (verified from `package.json` + lockfile)
- **Runtime/build:** Vite 5.4, TypeScript 5.6 (strict), React 18.3, React Router 6.27.
- **Deps:** `@tanstack/react-query` 5.59, `@tanstack/react-table` 8.20, `@dnd-kit/*`, `recharts` 2.13, `zod` 3.23, `date-fns` 4, `clsx`.
- **Styling:** Tailwind 3.4 + PostCSS/autoprefixer; CSS-variable design tokens.
- **Scripts:** `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `typecheck`. **No `test` or `lint` script exists.**
- Stack matches WFD-PRD-001's prescribed stack. **No stack change is proposed.**

## 3. Inventory (file evidence)
- **Size:** 4,942 LOC across `src/` (TS/TSX). 730 modules transformed at build.
- **Routes (`src/App.tsx`):** `/login`, `/select-location`, `/home`, `/patients`, `/patients/pipeline`, `/patients/:id`, `/pipeline`, `/schedule`, `/inbox`, `/smile`, `/growth`, `/performance`, `/insurance`, `/settings`, `/billing`, `/support`, `*`. Module routes wrapped in `<Guard module=…>` (client-side permission check).
- **Pages (14):** Login, LocationSelect, Home, Patients, Record, Pipeline, Tasks (`/inbox`), Growth, Performance, Schedule, Settings, ModuleStub, stubs (SmileStudio/Billing/Insurance/Support), NotFound.
- **Components (16):** shell (AppShell, Sidebar, Topbar, LocationSwitcher, UserMenu, BrandSwitcher), ui (primitives, states, overlay, Logo), record (RecordPanel), AIBriefing, NewInquiryModal, PageHeader, contact-bits, icons.
- **Domain/data (`src/lib/`):** types, config, seed, store, useStore, selectors, session, actions, brand, format, useThemeColors, cn.
- **Database migrations:** **none** (0 `.sql`, 0 migration files).
- **API / worker / adapter contracts:** **none** (no server, no fetch layer, no webhooks).
- **OpenSpec changes:** **none** (`openspec/changes/` holds only `archive/.gitkeep`); `openspec/specs/` empty; `openspec/config.yaml` present (schema: spec-driven, seeded context).
- **Tests:** **none** (0 unit/integration/E2E). Playwright not installed.
- **CI / deployment config:** none detected.

## 4. Data & authorization architecture (as built)
- **Persistence:** `src/lib/store.ts` — a single browser `localStorage` key (`wfd-connect:db:v1`), seeded from `seed.ts`. Explicitly documented as a **swappable stand-in for "the SX API + Postgres."** Mutations are synchronous in-memory array edits + `save()`; reactive via a listener set (`useSyncExternalStore`).
- **No server, no network, no transactions, no idempotency, no concurrency control.** `emit()` saves the whole DB each write.
- **Auth/session:** `src/lib/session.tsx` — `login()` sets `mfaVerified:false`; `completeMfa()` flips it true; `switchUser()` sets `mfaVerified:true` directly (dev convenience). **No real authentication, no revocation, no session expiry, no server validation.**
- **Authorization:** `canAccess()` checks the in-memory role→modules map; location scoping is client-side (`selectors.scopedContacts`). **All authorization is advisory/client-side only** — consistent with `openspec/config.yaml` ("real authorization is enforced server-side"), which is **not yet implemented.**
- **Tenant isolation:** single workspace (`config.WORKSPACE`), single data store. The two "brands" (`wfd`, `sx`) are theme skins, **not isolated tenants with separate data.**

## 5. Test & build evidence (run 2026-12-13, synthetic data only)
| Command | Result | Evidence |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | exit 0 |
| `npm run build` (`tsc --noEmit && vite build`) | **PASS** | exit 0; 730 modules; `dist/assets/index-*.js` **856.08 kB (gzip 242.30 kB)**, CSS 22.50 kB |
| `npm test` / lint | **NOT RUN** | no such script exists |
| Unit / integration / E2E / RLS negative tests | **NOT RUN** | none exist in repo |

> Build warns the JS chunk exceeds 500 kB (no code-splitting). Recorded as a risk, not a blocker.

## 6. Design system & white-label (verified)
- Tokens: `tailwind.config.ts` + `src/index.css` define colors as `rgb(var(--token)/<alpha>)`; `:root/.theme-wfd` (dark plum) and `.theme-sx` (Chalk+Carbon light) blocks. `index.html` has an anti-flash class setter.
- Brand switching: `src/lib/brand.tsx` (`BRANDS` {wfd, sx}, `useBrand`, class on `<html>`). Two themes render from one component tree — white-label mechanism is **real and working**.
- **Untitled UI:** no Untitled UI dependency or license evidence in repo; primitives are hand-authored (`components/ui/primitives.tsx`). Stage-03's "audit actual Untitled UI inventory/license" is therefore **N/A / unverified** — the system does not use it.
- Logo assets exist under `Logo/` and `illustrations/`; **presence of a logo is not approval evidence** (per dev-sequence note).

## 7. Source-material availability
Present: Master PRD V1.1, Development Sequence V1.1, Owned Skill Routing V1.1, Business Strategy, WFD Critical Feature Requirements, WFD User Journeys & Task Flows, Ward HQ Source of Truth, `sx-design-system-state.json`.
~~Missing: "SX Attio-Inspired React Functional Architecture".~~ **RESOLVED 2026-12-13:** recovered and ingested as `SX-attio-react-functional-architecture-v1.md` (SX-07), registered as companion spec to PRD V1.1. See `SX-07-ingestion-and-reconciliation.md`; ADR-R0-05 resolved; follow-on conflicts C1–C4 + ADR-R0-06 logged.

## 8. Reconciliation verdict
The repo is a **well-structured, type-safe, buildable front-end demo of the WFD-02 vertical slice** with a deliberately swappable mock data layer and a working white-label theme system. It is **not** a production system: there is **no backend, no persistence beyond the browser, no server-enforced authz/tenant isolation, no tests, and no integrations.** This is the correct and expected state for the stage — the next iteration's job is to make the smallest P0 slice *real*, not to rebuild the UI.

See `requirement-traceability.csv`, `gap-backlog.md`, `architecture-decisions.md`, and the proposed OpenSpec change `inquiry-intake-transaction`.
