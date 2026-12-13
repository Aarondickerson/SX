# Security remediation backlog

**Version:** 1.0 draft · **Owner:** Founder / Security · **Status:** Open; no dates committed

| Task | Priority | Owner role | Acceptance evidence | Findings |
|---|---|---|---|---|
| B01 Approve trust policy and role assignments | P0 | Founder | Signed/versioned policy; owner and reviewer assigned | 001–011 |
| B02 Complete package inventories and immutable pins | P0 | Security | File manifests, revisions and verified hashes for all seven | 002,003 |
| B03 Review 35 Dev Agents modules and supporting files | P0 | Security | Per-file review and dependency evidence | 001,002,009 |
| B04 Review 11 Build, Review, Deliver entries and launchers | P0 | Security | Per-file review and launcher/installer assessment | 002,009 |
| B05 Review 25 Security Agent Skills modules and scripts | P0 | Independent reviewer | Complete review including Python/workflow files | 001,002,009 |
| B06 Resolve scanner dependency and refresh references | P1 | Independent reviewer | Dependency justification or non-use evidence; verified references; marketing excluded | 007,008,010 |
| B07 Configure task identities, scope and outbound allowlists | P0 | DevOps | Enforced controls and configuration evidence | 001,004,006 |
| B08 Test handoffs and runtime injection resistance | P0 | QA / Security | Synthetic negative tests with no unauthorized actions | 005,011 |
| B09 Test tenant separation and secret isolation | P0 | QA / Security | Cross-tenant denial and credential isolation evidence | 001,004,011 |
| B10 Implement deny-by-default dispatcher and approval checks | P0 | Orchestration / DevOps | Gate tests for REVIEW, expired, modified, unauthorized requests | 003,004,006 |
| B11 Establish incident/rollback and audit trail | P1 | Incident Response | Tabletop results, revocation and recovery evidence | 009,011 |
| B12 Establish review cadence and revocation process | P1 | Security | Register review schedule; changed-version denial test | 003,008 |

P0 blocks production authorization for the affected capability; P1 must be resolved before affected production use or explicitly accepted with a bounded exception under policy. All tasks open. Order: governance and inventory → full source review → enforcement and sandbox tests → approvals and controlled release. Owners are proposed roles, not assigned individuals.
