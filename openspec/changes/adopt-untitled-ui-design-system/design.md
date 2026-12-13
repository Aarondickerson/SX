# Design

## Context

The repo's `src/components/ui` (13 primitives + Logo/PoweredBy + Drawer/Modal + 7 state components) is hand-authored and consumed throughout `src/pages` and `src/components`. SX-07 §3 requires Untitled UI React + React Aria + Vitest + Playwright (conflict C1, ADR-R0-07 accepted). Theming is CSS-variable tokens (`tailwind.config.ts` + `index.css`, `.theme-wfd`/`.theme-sx`) consumed via `useBrand()`; white-label depends on no hardcoded colors. This change swaps the implementation behind a stable export surface, preserving pages and theming.

## Goals / Non-Goals

**Goals:**
- Reimplement `components/ui` on Untitled UI React + React Aria with the same public API.
- Bridge Untitled UI tokens → SX semantic CSS variables; keep both themes + white-label working, contrast-validated.
- Introduce Vitest + Playwright and `test`/`lint` scripts.
- Keep the build green through a component-by-component migration.

**Non-Goals:**
- No change to routes, data layer, domain logic, or page composition.
- No new product features; no backend (that is `inquiry-intake-transaction`).
- No purchase of a paid license without founder approval; no premium assets until licensed.
- No big-bang rewrite; no visual redesign beyond token-faithful parity.

## Decisions

- **Stable export surface first.** Keep `components/ui/*` exports identical; migrate internals one component at a time so pages never change and the build stays green (spec: "component-by-component migration stays green").
- **Token bridge, not token replacement.** Map Untitled UI primitive/semantic tokens onto existing SX `--token` variables rather than adopting Untitled UI's palette, so `sx-white-label-builder` guarantees hold (no hardcoded brand). Alternative (adopt Untitled UI tokens directly) rejected — would break white-labeling.
- **React Aria for behavior.** Use `react-aria-components` for focus/keyboard/ARIA on Button, Input, Segmented (as a RadioGroup/ToggleButtonGroup), Toggle, Modal, Drawer; audited with the owned `accessible-by-default` scored gate.
- **License tier is a prerequisite gate.** Verify OSS vs PRO and pin a version before any dependency is added; escalate a purchase to the founder (never auto-buy).
- **Migration order:** low-risk leaf primitives first (Badge, StatusDot, Avatar, Skeleton, Card), then inputs (Input, Textarea, Field, Button, IconButton), then composite (Segmented, Toggle, ConfidenceBar), then overlays (Drawer, Modal), then verify state components. Logo stays bespoke.

## Risks / Trade-offs

- **License/cost risk:** PRO tier may be required for some components — gate on founder approval; prefer OSS-tier components, keep bespoke ones (e.g. Logo, ConfidenceBar) where no OSS equivalent exists.
- **Theming regression:** a mis-mapped token could break a brand — mitigate with per-theme contrast checks and visual parity review per component.
- **Scope creep into redesign:** hold strictly to token-faithful parity; any visual change is a separate decision.
- **Churn vs. value:** migrating working components has cost; justified by SX-07 *Required* status, React Aria accessibility, and the needed Vitest/Playwright harness (shared with `inquiry-intake-transaction`).
- **Sequencing:** this change and `inquiry-intake-transaction` both add the test harness — whichever lands first owns it; the other reuses it.
