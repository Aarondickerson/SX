# WFD Connect

A white-label, WFD-branded **front-office operating workspace**, powered internally by **SX Core**. This is the live, runnable implementation of the high-fidelity design in the Figma file *"The Ward SX"* and the engineering baseline in `WFD-Connect-critical-feature-requirements-v1.md` (WFD-PRD-001).

Dark-first Sixth design language (signature-blue accent), built as a **responsive web app** that mirrors the desktop site down to mobile (the sidebar collapses to a hamburger drawer). Shell breakpoints: desktop ≥1024 px (sidebar), tablet 768–1023.98 px (rail + expand-overlay), mobile <768 px (drawer) — defined in `src/lib/useMediaQuery.ts` and matching Tailwind `lg` / `md`.

> All data is **synthetic demo data**. No real PHI, no live outbound messaging, no production integrations (WFD-01.06 demo isolation).

## Stack

Per the PRD's prescribed architecture:

- **React 18 + TypeScript + Vite**
- **Tailwind CSS** (SX design tokens in `tailwind.config.ts`)
- **React Router** for navigation + route-level permission guards
- **TanStack Query** (server-state scaffold) & **TanStack Table** (directory)
- **Zod** (form validation)
- **dnd-kit** (acquisition pipeline Kanban)
- **Recharts** (Growth & Performance analytics)

The data layer (`src/lib/store.ts` → `src/lib/actions.ts`) is a localStorage-backed stand-in for the SX API + Postgres. It is isolated so the whole app can be re-pointed at a real backend (Supabase / REST) by swapping that module's read/write bodies — no UI changes.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Sign in with the pre-filled demo credentials (any password) → enter any 6-digit code for the 2-step prompt.

Other scripts:

```bash
npm run build      # typecheck + production build
npm run preview     # preview the production build
npm run typecheck   # tsc --noEmit
```

## What's implemented (P0 vertical slice — fully interactive)

| Module | Screen | Notes |
|---|---|---|
| **WFD-01** Identity & shell | Login + MFA, Location selector, app shell | Role + location context, responsive sidebar/drawer, permission-guarded routes |
| **WFD-02** Patients & inquiries | Directory, Record (drawer + full page), New inquiry, Pipeline, Tasks & activity | Create inquiry (Zod + live duplicate detection), drag stages (dnd-kit), complete tasks, notes, activity timeline — all persist |
| **WFD-04** Home | Daily work queue | KPIs, Sixth briefing, prioritized queue, exception alerts |
| **WFD-08** Growth | Marketing + paid ads | SMS/email blasts, Google/Meta spend, reconciled acquisition funnel |
| Performance | Reporting | Production, booked-vs-attended (Recharts) |
| Schedule | Eaglesoft mirror | Read-only, stale/offline banner, pending ≠ confirmed |

**Role demo:** switch role from the user menu (bottom-left) to see nav + permission gating change live.

**Scaffolded (roadmap):** Smile Studio (WFD-07), Usage & Billing / Support (WFD-10), Insurance & Payments (WFD-09, gated — in discovery).

## Design principles honored

- Work queues before dashboards; every metric links to an authorized action.
- Inquiry ≠ patient ≠ appointment; **no auto-create of a clinical patient, no auto-merge**.
- Source / freshness / confidence shown; **unknown ≠ zero**; external pending work is never shown as complete.
- Full state coverage: loading / empty / stale / error / permission-denied.
- AI (**Sixth**) is labeled, advisory, reviewable — no diagnosis, no invented availability.

## Project layout

```
src/
  lib/          types, config (roles/locations/nav/stages), seed, store, actions, selectors, session
  components/   icons, ui/ (design system), shell/ (AppShell, Sidebar, Topbar…), record/, AIBriefing, NewInquiryModal
  pages/        Login, LocationSelect, Home, Patients, Record, Pipeline, Tasks, Growth, Performance, Schedule, Settings, stubs
```

---

Eaglesoft remains the clinical and official appointment source of truth. WFD Connect replaces front-office functionality of Dental Intelligence, BiteBot and Mango — not clinical charting.
