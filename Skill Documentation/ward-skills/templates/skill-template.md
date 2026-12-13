---
# Ward / SX proprietary skill template. Copy this file to
# ward-skills/<skill-name>/SKILL.md and fill every field. Keep frontmatter
# machine-readable; put human guidance in the body.
name: <skill-name>
description: >-
  One or two sentences. What the skill does and the exact triggers for when an
  agent should load it. Written so routing (ward-orchestrator) can match a task
  to this skill without guessing.
allowed-tools: []          # Least-privilege tool allowlist. Empty = read/reason only.
license: Proprietary — The Ward HQ / SX. Internal use only.
compatibility: <stack / files / preconditions this skill assumes>
metadata:
  skill-id: <WARD-SKILL-xxx>
  author: The Ward HQ
  version: "0.1.0"
  provenance: first-party            # first-party | third-party
  priority: <P0 | P1 | P2>
  scope: <global | technology | industry>
  owner-role: <governance role accountable for this skill>
  status: REVIEW                     # REVIEW until G3 sandbox + G6 QA + G7 human release
  runtime-authorization: not-granted # not-granted | active | suspended | retired
  references: []
---

# <Skill name>

## Purpose
What correct output this skill produces and the business reason it exists.

## When to use
- Trigger conditions (be specific).

## When NOT to use
- Out-of-scope cases and the skill to defer to instead.

## Non-negotiable rules
Hard constraints. These are gates, not suggestions. Violating one is a stop condition.

## Inputs required
What the agent must have before acting (scope, tenant, data class, references).

## Procedure
1. Numbered, deterministic steps.

## Outputs / deliverables
Exactly what the skill hands back, and in what shape.

## Acceptance self-check
Testable pass/fail checks mirroring the backlog acceptance criteria. If any fail, stop.

## Permission ceiling
`A` = allowed within approved task scope after runtime authorization · `R` = specific approval + enforced limits · `D` = denied.

| Read | Write | Shell | Network | Secrets/env | Production | Deploy |
|---|---|---|---|---|---|---|
| D | D | D | D | D | D | D |

## Provenance & governance
- Status, approved digest, reviewer, expiry. First-party authorship is not runtime authorization: G3 sandbox + G6 independent QA + G7 human release still required (WARD-SOP-001).

## References
- Source-of-truth sections, PRD sections, code paths.
