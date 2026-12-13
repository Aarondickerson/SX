# Initial agent skill security audit

**Audit ID:** WARD-AUD-001 · **Date:** 2026-12-12 · **Scope:** Agensi library · **Status:** Baseline static assessment, not certification

## Executive summary
Seven library entries were retrieved from Agensi: five free and two previously purchased for a combined $1.48. All seven were assessed at baseline level. No confirmed malicious payload was identified in inspected material. Three larger packs remain incompletely reviewed. No runtime behavior, installation integrity, effective privileges or production controls were tested.

The original conversational audit reported one conditional INSTALL (Technical Documentation Auditor & Writer), six REVIEW and zero BLOCK. This governance baseline normalizes that conditional INSTALL to **REVIEW — low-risk candidate** until immutable content identity and installed-copy integrity are verified. Thus the operational register contains 7 REVIEW, 0 INSTALL and 0 BLOCK. No skill is authorized for production by this audit.

## Evidence and individual results

| Skill / publisher | Exposure | Evidence actually reviewed | Finding and next action |
|---|---|---|---|
| [Dev Agents](https://agensi.io/skills/dev-agents) / Octavio | High | Listing, declared permissions, 35-module inventory | Terminal, network, environment and filesystem reach; no explicit file scope; ambiguous host entries; handoff trust boundary. Review every module, plugin configuration and dependency. |
| [Build, Review, Deliver](https://agensi.io/skills/build-review-deliver) / Julius Btesh | High | Listing, permissions, 11 workflow entries | Terminal and delegated coding agents; launcher/installer and effective scopes unverified. Review source and test independent approval gates. |
| [Security Agent Skills](https://agensi.io/skills/security-agent-skills) / Priyanshu Raj | High | Listing, 25-module inventory, cross-domain review instructions, supporting-file index | Broad file, terminal, environment and network reach; Python and workflow files listed but not read. Review remaining modules and scripts before authorization. |
| [Technical Documentation Auditor & Writer](https://agensi.io/skills/technical-documentation-auditor-writer) / Bet0 (BetOarg in README) | Medium | SKILL.md, README, CHANGELOG, LICENSE | Declared v1.0.0; documentation read/write matches purpose; no scripts listed. Verify exact package digest, scope writes to approved docs. |
| [Incident Runbook Starter](https://agensi.io/skills/incident-runbook-starter) / Kior Labs | Low | Supplied complete SKILL.md; no extra files listed | No declared tool permissions; generated commands require human approval; version unknown. Pin reviewed content. |
| [Incident Runbook Builder](https://agensi.io/skills/incident-runbook-builder) / Kior Labs | Low | SKILL.md, README, METHOD, CHECKLIST, EXAMPLE | Planning-only; file reads match purpose. Remote promotional image in listing not fetched; version unknown. Use sanitized incident records. |
| [Agent Skill Security Scanner](https://agensi.io/skills/agent-skill-security-scanner) / Elyas | Medium | SKILL.md, DISTRIBUTION.md, threat-model-snapshot.md | Declared Postmark MCP requirement not justified by workflow; marketing material outside audit purpose; reference review date 2026-10-26 passed; external references unverified. Independent review required. |

All verdicts: REVIEW. Publisher names are listing claims, not independently authenticated identities. External references, including the Security Agent Skills upstream GitHub repository, Dev Agents documentation hosts, scanner reference URLs and runbook promotional image, have not been independently validated. Exact installed versions or content digests were unavailable except the documentation package's declared version, which is not an integrity proof.

## Findings register
| ID | Observation or risk hypothesis | Priority | Closure evidence |
|---|---|---|---|
| WARD-SEC-001 | Broad declared terminal/credential access | High | Effective least-privilege configuration and deny tests |
| WARD-SEC-002 | Incomplete specialist module review | High | Complete file inventory and per-file review |
| WARD-SEC-003 | Missing immutable version identity | High | Pinned release/commit and verified digest |
| WARD-SEC-004 | Undefined filesystem boundaries | High | Workspace allowlist and boundary tests |
| WARD-SEC-005 | Potential handoff instruction poisoning | High | Structured handoff and adversarial test evidence |
| WARD-SEC-006 | Undefined egress policy | High | Destination allowlist and blocked egress test |
| WARD-SEC-007 | Unexplained Postmark MCP declaration | Medium | Publisher clarification or verified dependency removal/non-use |
| WARD-SEC-008 | Scanner reference past review date | Medium | Updated independently verified references |
| WARD-SEC-009 | Unreviewed launcher/installer code | High | Static review and isolated execution tests |
| WARD-SEC-010 | Scanner marketing content outside purpose | Low | Exclude from runtime context or verify inert treatment |
| WARD-SEC-011 | Runtime tool-response injection unassessed | High | Adversarial tool-response tests and enforced tool policies |

These are observed concerns and evidence gaps, not eleven confirmed vulnerabilities. No commands or scripts were executed; no access or configuration changed. A static audit cannot detect malicious live tool responses. Absence of findings does not prove safety. Re-audit any changed package version.
