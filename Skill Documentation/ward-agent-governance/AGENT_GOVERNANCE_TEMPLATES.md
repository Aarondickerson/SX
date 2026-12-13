# Agent governance templates

**Version:** 1.0 draft · **Owner:** Documentation / Security

## Intake and approval record
- Skill ID / name / owner:
- Business purpose and expected outputs:
- Publisher identity evidence / source URL / license:
- Version or commit / artifact digest / dependency pins:
- Host and configuration revision:
- Requested capabilities / destinations / paths / data classes:
- Project / tenant / environment scope:
- Files read in full / scanned only / inaccessible:
- External references and unresolved dependencies:
- Findings with evidence, severity and remediation:
- Static verdict (INSTALL / REVIEW / BLOCK) and rationale:
- Static limitation: runtime tool-response injection not covered; no finding is not proof of safety.
- Independent reviewer / approval date / expiry:
- Sandbox tests and actual results / evidence links:
- Runtime authorization (NOT GRANTED / ACTIVE / SUSPENDED / RETIRED):
- Approved permission ceiling / limitations / approver:

## Task contract and handoff
- Task ID / requestor / skill ID / approved digest:
- Objective / acceptance criteria / out-of-scope:
- Project / tenant / environment / allowed artifact paths:
- Data classification / approved input references:
- Allowed tools / network destinations / write boundaries:
- Time, token, spend and retry limits:
- Human approvals required / reviewer:
- Actual artifacts and diff / checks performed and results:
- Changes from plan / outstanding gaps / next action:
- Release approval and exact revision / rollback reference:

## Risk exception
- Exception ID / finding ID / requested scope:
- Reason / residual risk / compensating controls:
- Owner / independent reviewer / human approver:
- Effective date / expiry / revocation trigger:
- Evidence required to close:

## Incident record
- Incident ID / detection time / owner / severity:
- Skill ID, exact revision, task ID and environment:
- Observable symptoms / affected clients and tenants / known impact:
- Containment / access revoked / evidence preserved:
- Approved mitigation / approval reference / actual result:
- Recovery checks / customer or legal escalation decision:
- Root cause / follow-up actions / owner and due date:
- Reauthorization decision / reviewer / date:

## Change or retirement record
- Skill ID / previous digest / new digest (if applicable):
- Reason for change / affected workflows:
- Authorization suspended / access revoked / dependencies disabled:
- Evidence retained / data disposition approved:
- Re-review and sandbox results / new approval or retirement date:
