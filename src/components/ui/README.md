# Design system (`components/ui`)

The shared, accessible, themeable UI foundation every page consumes. Built on
**Untitled UI React's open-source foundation — React Aria Components** (ADR-R0-07,
free OSS tier only; uncovered components are custom-built on SX tokens).

## Contract (do not break)

1. **Stable public API.** Export names, props, and observable behavior are stable
   across the library swap. Pages import from here and must not change when
   internals change. Migrate component-by-component; the build stays green.
2. **Token bridge, not token replacement.** Components are styled **only** with the
   SX semantic Tailwind tokens (`bg-surface`, `text-ink-*`, `bg-accent*` (`bg-plum*` is a
   temporary alias), `border-line`, `good/warn/bad` fills with `text-good-text` /
   `text-warn-text` / `text-bad-text` for status text, `shadow-drawer` / `shadow-pop`,
   `scrim`, …) defined as CSS variables in `src/index.css`
   (`.theme-wfd` / `.theme-sx`) and mapped in `tailwind.config.ts`. **No hardcoded
   hex/rgb brand colors** — this is what preserves white-labeling
   (`sx-white-label-builder`). `bg-white` is allowed only for a neutral control
   thumb, never as a brand surface.
3. **Accessibility by default.** Interactive components provide keyboard operability,
   visible focus (`focusRing`), correct roles/labels, and screen-reader support, and
   never rely on pointer/hover/color alone (`accessible-by-default`).

## Behavior source

| Component | Behavior foundation |
| --- | --- |
| `Modal`, `Drawer` | React Aria `ModalOverlay`/`Modal`/`Dialog` — focus trap, Escape, outside-click dismiss, return-focus, scroll lock, `aria-modal` |
| `Segmented` | React Aria `RadioGroup`/`Radio` — roving focus, arrow-key navigation |
| `Toggle` | React Aria `Switch` — `role="switch"`, Space/Enter, focus-visible ring |
| `Button`, `IconButton`, `Input`, `Textarea` | Native elements (already accessible) + shared `focusRing`; token-styled in the Untitled UI manner |
| `Badge`, `StatusDot`, `Avatar`, `Card`, `Skeleton`, `ConfidenceBar`, `Logo`, state components | Presentational, custom-built on SX tokens (no OSS equivalent needed) |

## Tests

- Unit/component: Vitest + Testing Library (`*.test.tsx` beside the component). Run `npm test`.
- E2E smoke: Playwright (`e2e/`). Run `npm run test:e2e` (requires `npx playwright install`).
- Return-focus-to-trigger is verified at the Playwright layer (unreliable under jsdom).
