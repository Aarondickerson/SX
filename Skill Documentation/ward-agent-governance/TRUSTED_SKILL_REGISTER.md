# Skill register — baseline

**Version:** 1.0 draft · **Date:** 2026-12-12 · **Owner:** Orchestration / Security

No entries are production-authorized. REVIEW is the default until the exact artifact and all required checks are verified. The original documentation skill conditional INSTALL is deliberately normalized to REVIEW pending integrity verification.

| ID | Agensi slug | Proposed use | Version evidence | Static verdict | Runtime authorization |
|---|---|---|---|---|---|
| S001 | dev-agents | Feature engineering | Unknown | REVIEW | Not granted |
| S002 | build-review-deliver | Delivery coordination | Unknown | REVIEW | Not granted |
| S003 | security-agent-skills | Defensive security | Unknown | REVIEW | Not granted |
| S004 | technical-documentation-auditor-writer | Documentation | Declared 1.0.0; digest missing | REVIEW | Not granted |
| S005 | incident-runbook-starter | Single-incident runbook | Unknown | REVIEW | Not granted |
| S006 | incident-runbook-builder | Multi-incident runbook planning | Unknown | REVIEW | Not granted |
| S007 | agent-skill-security-scanner | Skill security assessment | Unknown | REVIEW | Not granted |
| S008 | webhook-replay-idempotency-contract-gate | Integration/webhook P0 gap: HMAC/replay/idempotency audit gate (bundles a 51KB Python script — declares terminal/file_write/network) | Bought 2026-12-13; digest missing | REVIEW | Not granted |
| S009 | hallucination-guard-design-ai-systems | AI-eval P0 gap: evidence checks, uncertainty labels, action verification, eval gates (instruction-only; no tools) | Bought 2026-12-13; digest missing | REVIEW | Not granted |
| S010 | accessible-by-default-aria-keyboard-and-contrast | Accessibility P1 gap: 3-pass audit + scored gate (instruction-only; no tools) | Bought 2026-12-13; digest missing | REVIEW | Not granted |

> **Note (2026-12-13):** S008–S010 purchased to close WARD-GAP-001 P0 gaps. S008 ships an unreviewed bundled Python script; per WARD-POL-001 do not execute it until G1 static review reads the script in full. S009/S010 are instruction-only (lower risk). All three remain REVIEW / not runtime-authorized. ~20 other owned skills are still undocumented here (G1 open).

For each approved entry add publisher verification, source URL, exact release/commit, artifact digest, complete evidence inventory, reviewed dependencies, host/configuration digest, approved project/tenant/data scope, permission ceiling, sandbox test results, responsible owner, independent reviewer, approver, decision date, expiry, and incident/revocation history. Do not put credentials in the register. Use the intake and approval template for each entry.
