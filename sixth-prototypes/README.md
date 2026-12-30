# sixth-prototypes (PX-01)

Local experience prototypes for **Sixth Business** and **Sixth Personal**. They are for founder review only. They are not the product, and they are not deployed.

- **Synthetic data only.** Every person, practice, number and email here is invented: `555` numbers and `example.test` addresses.
- **Nothing real happens.** There is no backend, Supabase, credentials, network calls, payments or messages. The practice system (PMS), the schedule imports, Sixth's intelligence and every price are simulated, and each one is labelled in the UI.
- **Isolated from the root app.** The folder has its own `package.json` and lockfile, and the root build, typecheck, tests, CI and Vercel do not read it. The root `tsconfig` includes only `src`, root Vitest reads `src/**` and `tests/**`, root Playwright reads `./e2e`, root Tailwind scans `./src/**`, and no Vercel config is added here.

## Run it (founder review)

The review build is the `px-01/review` branch. It combines the shared foundation with the Business and Personal builds. You need Git and Node 20 or newer.

```bash
git fetch origin px-01/review
git checkout px-01/review
cd sixth-prototypes
npm install
npm run dev
```

`npm run dev` starts both apps. Open:

- **Sixth Business:** http://localhost:5181. It opens on Today as the office manager of the fictional Woodlands Family Dental. Use "Viewing as" in the top bar to switch roles. **Admin → Prototype data** (http://localhost:5181/admin/data) has the theme, the simulated outage and practice-system switches, and the reset.
- **Sixth Personal:** http://localhost:5182. A first visit starts at account creation (http://localhost:5182/welcome). To skip onboarding, choose **Explore the demo household**. **Settings** (http://localhost:5182/settings) has "Start over from onboarding", "Load the demo household" and the simulation switches.

To run one app at a time, use `npm run dev:business` or `npm run dev:personal`. The ports are fixed (`--strictPort`): if 5181 or 5182 is busy, the server stops instead of moving to another port. Data is kept in this browser only. Resetting one app never touches the other.

To pick up later fixes, run `git pull origin px-01/review`, then `npm install` again.

### Sixth Design Lab (dev only)

The Design Lab is a third, internal app for reviewing the design system (SX-DS-01). It is not part of either product. Until it is merged into `px-01/review` it lives on `px-01/design-system`:

```bash
git fetch origin px-01/design-system
git checkout px-01/design-system
cd sixth-prototypes
npm install
npm run dev:lab
```

Open http://localhost:5183. It covers tokens, type and spacing in light and dark; components with their variants and states; the three density modes; personalization themes with contrast checks; responsive shells at 390 and 1440 px with the Sixth panel open and closed; and Sixth-composed Hubs, including a composition the validator rejects. Port 5183 is fixed like the others.

## Check it

```bash
npm run typecheck      # whole workspace, strict TS
npm test               # Vitest unit and integration tests (jsdom)
npm run build          # production builds of both apps and the Design Lab
npm run test:e2e       # Playwright functional suites; starts the dev servers or reuses running ones
npm run test:layout    # SX-DS-01 layout matrix: both apps at 390/768/1024/1440/1920, Sixth panel closed/open
npm run test:lab       # Design Lab: alignment rules, governance, layout checks, visual snapshots
npm run check:spacing  # lists arbitrary and off-scale spacing per file (reports, never fails)
```

`test:layout` reports real violations in the current apps and is expected to fail until both apps adopt the foundation. `node scripts/layout-report.mjs` turns its results into `layout-report/summary.md`. To project the effect of adopting density, run `PX_LAYOUT_DENSITY=comfortable npm run test:layout`, then `node scripts/layout-report.mjs comfortable`. Lab snapshots live in `tests/lab/__snapshots__`; refresh them with `npx playwright test --project=lab --update-snapshots` after an intended visual change.

Playwright uses its bundled Chromium (`npx playwright install chromium`). To drive an installed Google Chrome instead, run `PX_PW_CHANNEL=chrome npm run test:e2e`.

## Layout

```
apps/
  business/              Sixth Business (white-label workspace; WFD dental slice)  :5181
  personal/              Sixth Personal (consumer product; working name)          :5182
  design-lab/            Sixth Design Lab (dev only, not a product)               :5183
packages/
  design-system/         tokens (light + dark, spacing, type, density), Geist, Tailwind preset,
                         primitives, layout (Page, PageHeader, Section, Toolbar, Grid,
                         CollapsibleNav, Card, DensityProvider), shared components (Tabs,
                         FilterChips, DataTable, Board, NotificationsButton, ViewSwitcher,
                         AccentScope), Hub composition schema + HubRenderer, overlays,
                         states, shell pieces, planning views, search box, brand
  shared-capabilities/   typed capability contracts, permission checks, search, notifications
  prototype-data/        namespaced localStorage store, collections, idempotency, seed reset, fault injection
  intelligence-adapter/  deterministic Sixth adapter, proposal → confirm → commit, failure UI
tests/e2e/               business.*.spec.ts and personal.*.spec.ts
tests/layout/            SX-DS-01 layout matrix for both apps
tests/lab/               Design Lab checks and visual snapshots
scripts/                 dev-all, check-spacing, layout-report
```

Packages are consumed as TypeScript source (`"main": "./src/index.ts"`) and have no build step.

## Foundation rules

- **Tokens.** The Figma library is the visual authority, and these values match it and the repo's `src/index.css`. Light: bg `#F6F6F2`, ink `#101013`, accent `#1D4ED8`. Dark: bg `#121214`, ink `#F2F2EE`, accent `#6FA8FF` (solid `#2563EB`). Use the Tailwind names (`bg-surface`, `text-muted`, `bg-accent-solid` and so on), never raw hex. The `--sixth-dot` colour on the mark and wordmark is fixed and never takes a tenant or brand-kit accent. Use `checkAccent()` before applying any custom accent.
- **Spacing and layout (SX-DS-01).** Spacing is a 4 px base on an 8 px rhythm: 4 8 12 16 20 24 32 40 48 64 80 96 (`--space-*`), nothing in between. Use the role tokens rather than numbers: `gap-micro` 8, `gap-component` 16, `p-card` 24, `gap-section` 32, `structural` 40 (page header and tabs to content), `px-page`, `h-control`, `h-row`. Those values are for comfortable density, and `DensityProvider` switches them to compact or spacious. Pages use `Page` / `PageHeader` / `Section` / `Toolbar` so that header, tabs and content share one left edge. Grids use `Grid` / `GridItem` (4 / 8 / 12 columns from the grid's own width). Cards use the shared `Card`: a 1 px border, no shadow, one title style. Without a provider, today's 44 / 36 px controls are unchanged.
- **Sixth-composed Hubs.** Sixth composes a Hub as data, and `validateComposition()` accepts only registered components, capabilities, views, accent tokens and densities. It rejects any key that would redefine accessibility, navigation, responsive behaviour, interaction, security or raw styling. `HubRenderer` renders only a validated composition.
- **Navigation.** An active item shows a fill, its icon, a 3 px indicator and `aria-current`. Role gating *hides* items instead of dimming them. Targets are at least 44 px. Breakpoints are desktop ≥1024, tablet 768–1023 and mobile <768 (`useBreakpoint`).
- **Sixth.** Sixth output is always attributed ("Sixth" + dot). It sits in a right panel on desktop, a bottom sheet below that, and a floating button when closed. It is never a nav item. Sixth proposes, and nothing changes until the user applies; consequential actions need an explicit confirm. Success shows only after the store write returns.
- **Data.** Each app owns one store under `sixth.px.<app>.v<version>.*` (`state`, `meta`, `idempotency`): currently `sixth.px.business.v2.*` and `sixth.px.personal.v1.*`. Reset clears only that prefix, so resetting Business never touches Personal and the reverse. Corrupt stored data falls back to the seed and records `meta.recoveredAt`. Pass an `idempotencyKey` to `collection.create` for anything a retry could double.
- **Capabilities.** One contract serves both the direct control and Sixth. `checkPermission(contract, actor, surface)` returns a reason (`deferred`, `surface`, `context` or `permission`) that the UI shows. Risk levels are read, draft, reversible and consequential (L0–L3).
- **Failure paths.** The adapter produces `ambiguous`, `invalid`, `unauthorized`, `processing_failure` and `source_unavailable`, plus a simulated outage. Every failure offers a manual route. Both apps' Settings or Prototype data pages have switches for the outage and for each simulated source.
- **Honesty labels.** Use `SimulatedTag` for faked systems, `DeferredNote` for planned-but-not-built features, and `IllustrativePrice` for every price ("Illustrative — not a final price"). Never ship a button that does nothing.

## Two builders in parallel

| Area | Business builder (PX-01C) | Personal builder (PX-01D) |
|---|---|---|
| `apps/business/**` | owns | — |
| `apps/personal/**` | — | owns |
| `tests/e2e/business.*` / `personal.*` | owns | owns |
| `packages/*` | additive changes only | additive changes only |

Shared packages change **additively**. New exports and new optional props are fine. A rename, a removal or a change to a default or a token value needs agreement from both builders, since the other app depends on it. Put product-specific code in the app, not the package. Each app has its own capability registry, scenarios, seed and store namespace, so the two never share records.

## Where things stand

Each build has its own branch: the foundation is on `px-01/local-prototypes`, Business (PX-01C) on `px-01/business`, and Personal (PX-01D/E) on `px-01/personal`. `px-01/review` merges all three for review. The SX-DS-01 design-system foundation and the Design Lab are on `px-01/design-system`, branched from `px-01/review`; the builders adopt it in their apps next. Fixes land on the builder branches first and are then merged into `px-01/review` again. Anything not built yet is labelled in the UI.
