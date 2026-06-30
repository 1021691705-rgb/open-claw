# Global Standards Index

This directory is the source of truth for OpenClaw fleet-wide operating standards. It contains five official policies plus one onboarding/retraining template. Do not execute from this index alone; read the referenced source document before acting.

## 0. Fast Rules

1. Use this index to route to the right source standard; do not execute from the index alone.
2. Keep `AGENTS.md` short: trigger words, safe defaults, and source pointers only.
3. Put full rules, examples, checklists, and edge cases in `global-standards/*.md`, not in agent bootstrap files.
4. When a standard changes, update the source standard first, then sync onboarding/retraining templates if behavior changed.
5. Use HR retraining for existing agents' `AGENTS.md` updates by default; do not centrally rewrite another agent's bootstrap unless explicitly authorized or required for urgent safety/config rollout.
6. Report the system as five official policies plus one onboarding/retraining template.

## Official Policies

| # | Policy | Source | When It Applies |
|---|--------|--------|-----------------|
| 1 | `policy_config_change_loop` | `config-change-loop.md` | Before changing OpenClaw config, restart behavior, or gateway lifecycle instructions |
| 2 | `policy_file_storage_rules` | `file-storage-rules.md` | Before creating, moving, editing, or deleting workspace files |
| 3 | `policy_memory_separation` | `memory-separation-rules.md` | Before deciding where durable knowledge, logs, task state, or rules belong |
| 4 | `policy_agent_delegation_reporting` | `agent-delegation-and-reporting.md` | Before delegating between agents, resolving sessions, reporting results, or speaking visibly in WeCom |
| 5 | `policy_workspace_config_redlines` | `file-storage-rules.md` Section 8 | Before editing bootstrap/config-like workspace files such as `AGENTS.md`, `SOUL.md`, `TOOLS.md`, `USER.md`, `IDENTITY.md`, `HEARTBEAT.md`, `BOOTSTRAP.md`, or `MEMORY.md` |

## Supporting Source Files

`agent-onboarding.md` is not a separate policy. It is the training and bootstrap template that HR uses to apply the official policies to new or retrained agents. When reporting the system shape, say "five official policies plus one onboarding/retraining template" rather than "seven policies".

## HR Linkage

Global standards define what is required. The HR skill defines how those requirements are rolled out through onboarding, retraining, standards updates, ontology registration, and agent lifecycle work.

When a standard changes, update in this order:
1. Edit the source standard.
2. Update this index only if policy names, source files, or triggers changed.
3. Update HR onboarding/retraining templates if agent behavior or bootstrap content changed.
4. Decide rollout level: `doc-only`, `important`, or `critical`.
5. Train or notify affected agents only when the rollout level requires it.

## Global Standards Architecture

Use this split consistently:
- `AGENTS.md` is the short bootstrap router and safety fuse. It contains trigger words, default safe actions, and source pointers.
- `global-standards/*.md` are the policy source of truth. They contain full rules, checklists, decision tables, and examples.
- `agent-onboarding.md` is the training and verification contract for new agents and retraining.
- HR skill command references execute lifecycle work and collect evidence.

Do not optimize by copying long policy text into every agent bootstrap. Optimize by improving the source standard, updating the onboarding template, then retraining affected agents when needed.

## Bootstrap Trigger Router Pattern

Agent `AGENTS.md` files should remain short, stable, and front-loaded. They are bootstrap routers, not policy mirrors. Each active global policy should appear in `AGENTS.md` as a short trigger-router entry with:
- high-frequency trigger words;
- one safe default action or redline;
- the source standard to read before complex, high-risk, or persistent action.

Do not copy long standard text into `AGENTS.md`. Detailed rules belong in source standards, HR training templates, skills, Wiki, task state, or workflow references.

The standard fleet router coverage is:

| Router Area | Required Source |
|-------------|-----------------|
| File operations and protected bootstrap/config-like files | `file-storage-rules.md` |
| Config, gateway, restart, update, and OpenClaw lifecycle | `config-change-loop.md` |
| Durable knowledge, memory, Wiki, ontology, and learnings | `memory-separation-rules.md` |
| Delegation, routing, reports, visible delivery, public discussion, and mirrors | `agent-delegation-and-reporting.md` plus `~/.openclaw/skills/boss-visible-discussion/SKILL.md` when hosted visible discussion applies |
| Onboarding, retraining, standards rollout, and agent-bootstrap changes | HR Skill plus `agent-onboarding.md` |

Agent `MEMORY.md` files are owned by the relevant agent. Main/HR may review or coordinate memory curation, but should not casually rewrite another agent's memory unless the boss explicitly authorizes it or a governed onboarding/retraining task requires it.

## Enforcement

Never execute from cached summaries of these standards. Read the source file relevant to the action.
