# Spec Delta

## Purpose
Defines the shared UI component foundation all pages consume — accessible primitives, overlays, and state components — so behavior and theming are consistent, keyboard- and screen-reader-operable, and white-label-safe regardless of the underlying library.

## ADDED Requirements

### Requirement: Stable component API across the library swap
The design system SHALL preserve the existing public component API (names, props, and observable behavior of the `components/ui` surface) when its internals are reimplemented, so that consuming pages require no changes.

#### Scenario: Pages unchanged after migration
- **WHEN** a primitive (e.g. Button, Input, Segmented) is reimplemented on the new library
- **THEN** its import path, props, and rendered behavior remain compatible and no page that uses it is edited to keep working, and the production build stays green

#### Scenario: Component-by-component migration stays green
- **WHEN** one component is migrated while others are not yet
- **THEN** the application still type-checks and builds, with migrated and not-yet-migrated components coexisting

### Requirement: White-label theming preserved through token bridge
The design system SHALL render using the SX semantic CSS-variable tokens, with the component library's own tokens mapped to them, so both themes (dark plum and Chalk+Carbon) and any customer brand continue to work without hardcoded colors.

#### Scenario: Both themes render correctly
- **WHEN** the active theme class switches between the two brands
- **THEN** every migrated component re-skins via the SX tokens with no hardcoded brand color, matching prior appearance intent

#### Scenario: Contrast validated per theme
- **WHEN** the token bridge is applied
- **THEN** text and interactive-boundary contrast meet the accessibility thresholds in each theme

### Requirement: Accessible interactions
The design system SHALL provide keyboard operability, visible focus, correct roles/labels, and screen-reader support for interactive components (buttons, inputs, selects/segmented, toggles, dialogs/drawers), and SHALL NOT rely on pointer, hover, or color alone.

#### Scenario: Dialog and drawer focus management
- **WHEN** a Modal or Drawer opens
- **THEN** focus moves into it, is trapped while open, Escape closes it, and focus returns to the trigger

#### Scenario: Keyboard operation of controls
- **WHEN** a user operates buttons, inputs, the Segmented control, and Toggle by keyboard only
- **THEN** each is reachable, operable, and announces its state, with a visible focus indicator
