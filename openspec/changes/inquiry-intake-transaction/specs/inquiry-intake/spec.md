# Spec Delta

## Purpose
Defines how a front-office user turns a prospective patient enquiry into a persisted canonical contact as a single validated, idempotent, server-authoritative transaction, including duplicate handling, without ever auto-creating a confirmed clinical patient.

## ADDED Requirements

### Requirement: Validated inquiry creation
The system SHALL accept an inquiry only when required fields (first name, last name, at least one contact method, source, location, consent status) pass server-side validation, and SHALL reject invalid input with field-level errors. Unknown consent SHALL NOT be treated as opt-in.

#### Scenario: Missing required field
- **WHEN** a user submits an inquiry without a contact method
- **THEN** the server rejects the submission and the UI shows a field-level validation error, and no contact, task, or activity is created

#### Scenario: Unknown consent is not opt-in
- **WHEN** an inquiry is created with consent status "unknown"
- **THEN** the stored contact records consent as unknown and is excluded from any contactable/opt-in audience

### Requirement: Idempotent atomic intake transaction
The system SHALL persist inquiry creation as one atomic transaction that creates the canonical contact, its initial pipeline entry, an optional follow-up task, and a creation activity together, keyed by a client-supplied idempotency key. A repeated submission with the same key SHALL return the original result without creating duplicates.

#### Scenario: Duplicate submission with same idempotency key
- **WHEN** the same inquiry submission is sent twice with the same idempotency key (e.g. double-click or retry)
- **THEN** exactly one contact, one pipeline entry, and one activity exist, and the second call returns the first result

#### Scenario: Partial failure rolls back
- **WHEN** the follow-up task write fails during intake
- **THEN** the whole transaction is rolled back, no partial records remain, and the UI shows a retryable error

### Requirement: Inquiry is not a confirmed clinical patient
The system SHALL record a new inquiry as a contact of type inquiry, and SHALL NOT mark it as a verified/confirmed clinical patient or create a clinical patient record.

#### Scenario: New inquiry type
- **WHEN** an inquiry is created
- **THEN** the contact type is "inquiry" and no clinical patient identity is created or implied

### Requirement: Duplicate detection with authorized merge review
The system SHALL surface potential duplicate contacts at intake with a confidence indicator, and SHALL require an explicit authorized review decision to merge; it SHALL NOT auto-merge. A merge SHALL preserve the provenance and history of both records and SHALL be logged as an activity.

#### Scenario: Potential duplicate flagged
- **WHEN** an inquiry matches an existing contact above the match threshold
- **THEN** the UI presents both candidates with a confidence indicator and the options to confirm match, create as new, or not a match

#### Scenario: No silent auto-merge
- **WHEN** a potential duplicate is detected
- **THEN** no records are merged until a user with merge permission explicitly confirms, and the merge is recorded in the activity history with preserved provenance
