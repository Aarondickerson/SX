# Spec Delta

## Purpose
Defines how a contact moves between acquisition pipeline stages using either keyboard or pointer, with an append-only stage history, so the workflow is operable without a mouse and auditable.

## ADDED Requirements

### Requirement: Keyboard-operable stage moves
The system SHALL allow a user to move a contact between pipeline stages using the keyboard alone, with a visible focus indicator and screen-reader announcements of the move, in addition to drag-and-drop. The workflow SHALL NOT rely on drag, hover, or color alone.

#### Scenario: Move a card by keyboard
- **WHEN** a keyboard user focuses a pipeline card, activates move mode, selects a target stage, and confirms
- **THEN** the contact's stage is updated, focus and an announcement reflect the new stage, and no pointer interaction was required

#### Scenario: Focus is always visible
- **WHEN** a user navigates pipeline cards and stages with the keyboard
- **THEN** the currently focused element shows a visible focus indicator at each step

### Requirement: Append-only stage history
The system SHALL record each stage change as an activity entry capturing the source stage, target stage, actor, and timestamp, and SHALL NOT allow ordinary users to alter or delete prior stage-history entries.

#### Scenario: Stage change is logged
- **WHEN** a contact is moved from one stage to another by any method
- **THEN** an activity entry records the from-stage, to-stage, actor, and time

#### Scenario: Booked/attended stages are not inferred
- **WHEN** a contact is moved into a stage that implies a booked or attended appointment
- **THEN** the system does not treat the contact as having a confirmed Eaglesoft appointment; booked/attended status reconciles to Eaglesoft, never inferred from a stage move or note
