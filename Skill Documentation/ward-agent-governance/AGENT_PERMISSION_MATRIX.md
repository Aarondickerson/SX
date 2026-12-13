# Proposed agent permission ceilings

**Version:** 1.0 draft · **Status:** Not applied · **Owner:** DevOps / Security

A = allowable only within approved task scope after runtime authorization; R = specific approval and enforced limits; D = denied. Current runtime authorization for every skill is not granted; this matrix is a target, not an active grant.

| Skill | Read | Write | Shell | Network | Secrets/env | Production | Deploy |
|---|---|---|---|---|---|---|---|
| Dev Agents | A | A | R | R | R | D | D |
| Build, Review, Deliver | A | A | R | R | D | D | D |
| Security Agent Skills | A | R | R | R | R | D | D |
| Technical Documentation | A | R | R | D | D | D | D |
| Incident Runbook Starter | R | D | D | D | D | D | D |
| Incident Runbook Builder | R | D | D | D | D | D | D |
| Agent Skill Security Scanner | A | D | D | R | D | D | D |

Read is limited to assigned workspace/artifacts. Write is limited to task paths and nonproduction branches. Runbook output may be saved by an authorized documentation workflow, not by giving the planner infrastructure access. Shell commands require an allowlisted runner and review of executable sources. Network is default-deny with approved destinations and payload classes. Environment access uses ephemeral scoped credentials via a secret manager; no wholesale environment dumps. Production and deployment are separate human-authorized release workflows, outside the skill's authority.

## Enforcement evidence
DevOps must demonstrate separate identities, isolated workspaces, read-only mounts where applicable, protected branches, egress policy, secret brokering, resource limits and audit logs. QA verifies denied operations with synthetic canaries; Security reviews results. Where a host cannot enforce a boundary, do not authorize that capability on that host.
