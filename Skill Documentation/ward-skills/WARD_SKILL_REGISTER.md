# Ward / SX proprietary skill register

**Version:** 0.1 draft · **Date:** 2026-12-13 · **Owner:** Orchestration / Security
**Scope:** First-party (Ward HQ / SX authored) proprietary skills in `ward-skills/`.
Distinct from `../ward-agent-governance/TRUSTED_SKILL_REGISTER.md` (S001–S007 cover
third-party Agensi skills).

> **No entry is production-authorized.** First-party authorship means we trust the
> *provenance*, not that the skill is verified for runtime. Per WARD-SOP-001, every
> skill stays **REVIEW** until it clears G2 approval, G3 sandbox, and G6 independent
> QA, with explicit human release at G7. These three skills were authored in-house to
> close the 🏗 "must build" gaps in WARD-GAP-001; they are drafts awaiting review.

| ID | Skill | Prio | Scope | Owner role | Acceptance (backlog) | Static verdict | Runtime auth |
|---|---|---|---|---|---|---|---|
| WARD-SKILL-DENTAL-001 | wfd-dental-workflows | P0 | industry | Architect + Risk | Pending booking never labeled confirmed; no duplicate clinical patient | REVIEW | Not granted |
| WARD-SKILL-WL-001 | sx-white-label-builder | P0 | technology | Builder + Architect | Two synthetic tenants with distinct brand and no crossover | REVIEW | Not granted |
| WARD-SKILL-BRANDGOV-001 | ward-brand-governance | P1 | global | Experience | No SX attribution on customer UI except required disclosures | REVIEW | Not granted |

## Intake / approval record (shared — per AGENT_GOVERNANCE_TEMPLATES)
- **Publisher identity / source:** The Ward HQ (first-party). Source: this repo,
  `Skill Documentation/ward-skills/<name>/SKILL.md`.
- **Version / digest / dependency pins:** v0.1.0 each; **digest not yet pinned**
  (WARD-SEC-003 open — pin on first approval).
- **Requested capabilities:** per each skill's Permission ceiling table. All default
  to read/reason + task-branch writes; no network/secrets/production/deploy.
- **Project / tenant / environment scope:** WFD Connect repo, non-production,
  synthetic data only.
- **Static verdict & rationale:** REVIEW — authored, not yet independently reviewed
  or sandbox-tested. Static review limitation: does not cover runtime tool-response
  injection; "no finding" is not proof of safety.
- **Independent reviewer / approval date / expiry:** pending.
- **Sandbox tests & results:** pending (G3). Required negative tests:
  - DENTAL-001: assert no path labels a pending booking "confirmed"; assert no flow
    creates/merges a clinical patient without logged authorized review.
  - WL-001: two-tenant side-by-side render with zero brand crossover; grep gate for
    hardcoded hex / product names in components.
  - BRANDGOV-001: assert no SX/Ward attribution on a customer surface; assert required
    disclosures retained.
- **Runtime authorization:** NOT GRANTED for all three.
- **Approved permission ceiling:** as declared, pending approver sign-off.

## Next governance actions
1. G2: independent review + Founder/Risk approval (healthcare specialist required for
   DENTAL-001).
2. G3: build the sandbox negative tests above (candidate: `ward-qa-debugging` /
   Playwright) on synthetic data.
3. Pin version/digest on first approval; set quarterly re-review.
