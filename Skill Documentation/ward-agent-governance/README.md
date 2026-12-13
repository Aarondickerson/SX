# The Ward | Agent governance package

**Version:** 1.0 draft · **Date:** 2026-12-12 · **Owner:** Founder (proposed) · **Status:** Pending approval and implementation

## Purpose
Establish a repeatable process for acquiring, reviewing, approving, operating and retiring AI agents, skills, plugins and MCP servers across The Ward, SX and client projects. SX is white-label by default; tenant data and customer-facing identity must remain isolated. These files are policy proposals, not evidence of deployed controls.

## Reading order
1. [Agent trust policy](AGENT_TRUST_POLICY.md) — mandatory rules and decision authority.
2. [Operating procedure](AGENT_OPERATING_PROCEDURE.md) — lifecycle, handoffs and release gates.
3. [Initial security audit](INITIAL_SKILL_SECURITY_AUDIT.md) — seven-skill baseline and evidence limitations.
4. [Skill register](TRUSTED_SKILL_REGISTER.md) — inventory and approval status.
5. [Permission matrix](AGENT_PERMISSION_MATRIX.md) — proposed default capability ceilings.
6. [Remediation backlog](SECURITY_REMEDIATION_BACKLOG.md) — work needed to enforce the policy.
7. [Templates](AGENT_GOVERNANCE_TEMPLATES.md) — reusable intake, audit, task, exception and incident records.

## Adoption
Founder approves the policy and assigns owners. Orchestration must consult the register before dispatching any skill. DevOps implements actual identity, sandbox, network and deployment restrictions; Security and QA verify them. Until those controls exist, use synthetic or sanitized data only in manually supervised sessions. A Markdown rule is not a technical enforcement mechanism.

Store under a proposed repository path `docs/governance/agents/`. Do not copy licensed third-party skill source into these documents. Retain authorized evidence references and immutable digests separately. No repository has been modified by creation of this package.
