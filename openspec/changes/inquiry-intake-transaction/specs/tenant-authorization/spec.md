# Spec Delta

## Purpose
Defines server-enforced access control so that every record read and write is scoped to the caller's tenant, permitted locations, and role, regardless of what the client sends, with cross-boundary access denied and tested.

## ADDED Requirements

### Requirement: Server-enforced tenant isolation
The system SHALL enforce tenant scoping on the server for every read and write, such that a caller authenticated for one tenant cannot read or modify another tenant's records, even via direct API calls or forged identifiers. Client-side scoping is convenience only and SHALL NOT be relied upon for authorization.

#### Scenario: Cross-tenant read denied
- **WHEN** a user authenticated for tenant A requests a record belonging to tenant B by its id via the API
- **THEN** the server denies the request and returns no tenant B data

#### Scenario: Forged tenant identifier ignored
- **WHEN** a request includes a tenant identifier in the payload that differs from the authenticated session's tenant
- **THEN** the server uses the session's tenant and denies access to the forged tenant's data

### Requirement: Location and role scoping
The system SHALL restrict record access to the caller's permitted locations and role modules on the server. Requests for records outside the caller's permitted locations or modules SHALL be denied.

#### Scenario: Cross-location access denied
- **WHEN** a user permitted only for location Creekside requests records scoped to West University directly via the API
- **THEN** the server denies the request and the records are not returned

#### Scenario: Role without module access denied
- **WHEN** a user whose role does not include a module calls that module's endpoint
- **THEN** the server denies the request with a permission-denied response and the UI shows a permission-denied state

### Requirement: Second-tenant isolation proof
The system SHALL support at least two synthetic tenants with fully separate data, and SHALL demonstrate via automated negative tests that neither tenant can access the other's records through API, query, or realtime channels.

#### Scenario: Two synthetic tenants remain isolated
- **WHEN** automated negative tests run cross-tenant read/write/realtime attempts between the two synthetic tenants
- **THEN** every cross-tenant attempt is denied and the tests pass
