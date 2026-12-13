# Proposal

## Why

SX-07 §3 names **Untitled UI React** and **React Aria** as *Required* for the component foundation and accessible interactions; the repo currently ships hand-authored primitives with no React Aria and no tests (reconciliation conflict C1). The founder accepted adoption (ADR-R0-07). Migrating the design system to Untitled UI React + React Aria aligns the implementation to the companion spec, brings battle-tested accessibility, and closes the required-tooling gap — while preserving the working white-label token theming.

## What Changes

- Reimplement the `src/components/ui` primitives on **Untitled UI React** + **React Aria**, keeping the **existing export surface** so pages/components don't change (Button, IconButton, Field, Input, Textarea, Badge, StatusDot, Avatar, ConfidenceBar, Segmented, Card, Skeleton, Toggle, Drawer, Modal, and state components).
- Add a **token bridge** mapping Untitled UI primitive/semantic tokens to the existing SX CSS variables so both themes (dark plum, Chalk+Carbon) and white-labeling (`sx-white-label-builder`) are preserved; validate contrast.
- Add **Vitest** (unit/component) and **Playwright** (E2E) plus `test`/`lint` scripts (also SX-07 §3 *Required*).
- **BREAKING (internal only):** component internals change; public props/behavior kept backward-compatible so no page edits are required. No change to routes, data layer, or domain logic.
- **Migrate component-by-component**, keeping the build green at each step; the hand-authored implementation of a component is removed only once its Untitled UI replacement passes.

## Capabilities

### New Capabilities
- `design-system`: the shared, accessible, themeable UI component foundation (primitives, overlays, and state components) that all pages consume, built on Untitled UI React + React Aria with SX semantic tokens.

### Modified Capabilities
<!-- None: no existing spec in openspec/specs/. -->

## Impact

- **Code:** `src/components/ui/*` reimplemented; `tailwind.config.ts` + `src/index.css` token bridge. Pages unchanged (same imports).
- **Dependencies (all free):** `untitled-ui` **free OSS tier** (founder-decided 2026-12-13; no PRO purchase), `react-aria-components`, `vitest` + testing-library, `@playwright/test`. Components not covered by the OSS tier are **custom-built** on the shared SX tokens.
- **Prerequisites (ADR-R0-07):** license decided (OSS only) ✓; remaining before code: (1) confirm OSS coverage per component + list custom-build gaps; (2) exact version pin; (3) Untitled UI→SX token map with contrast validation.
- **Governance:** governed by `sx-white-label-builder` (no hardcoded brand; tokens only) and `accessible-by-default`. Independent review before merge; no self-approved release. No app behavior/PHI change — synthetic demo preserved.
