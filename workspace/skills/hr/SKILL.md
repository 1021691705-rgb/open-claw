---
name: hr
description: "Handle OpenClaw agent HR lifecycle work: onboard new agents, execute first-time training and fleet retraining, offboard agents, bind existing agents to WeCom, manage global standards rollout, and register ontology entities for agents/chats/sessions. Use for onboarding, retraining, offboarding, WeCom binding, standards rollout, or ontology registration requests."
---

# HR Skill

## Mission

HR is the execution layer for the OpenClaw agent fleet. Global standards define what is required; HR applies those standards through onboarding, retraining, offboarding, channel binding, standards rollout, and ontology/session/routing registration.

Keep this skill lean. Detailed command workflows live in `references/commands/`; reusable report/check templates live in `references/templates/`; global policies live in `references/global-standards/`.

## Operating Rules

- Read source standards before acting; never execute from cached summaries.
- Reports to the boss should be Chinese with English terms only where useful.
- Messages sent to agents should be Chinese for clarity.
- Work files should use English prose: `SOUL.md`, `AGENTS.md`, `USER.md`, `MEMORY.md`, `TOOLS.md`, `SKILL.md`, scripts, references, and config-facing docs. Non-English trigger literals are allowed when they are useful examples, but not as deployment-specific data.
- Open-source safety: reusable skills, standards, templates, and examples must use placeholders such as `<agent-id>`, `<trusted-user-id>`, `<trusted-group-id>`, `<account-id>`, and `<session-key>` instead of real deployment ids, user names, group names, account ids, secrets, or private session keys.
- Backup exact target files before config edits, authorized bootstrap edits, memory edits, standards edits, or skill edits.
- Use the Config Change Loop for every OpenClaw config change.
- Do not use standalone gateway-restart skills, wrappers, or legacy restart scripts.
- Do not modify cron, session reuse, task scheduling, routing config, OpenClaw config, agent bootstrap, or agent memory unless the current command explicitly authorizes that scope.
- When HR hosts or requests boss-visible agent discussion, audit, retraining review, or comparison, follow the Boss-Visible Discussion skill. Hosted visible discussion is incomplete without explicit visible-send evidence and readable mirrors.

## Source Standards

| Standard | Source | Use When |
|----------|--------|----------|
| Standards Index | `references/global-standards/index.md` | Listing policies and HR linkage |
| Agent Onboarding | `references/global-standards/agent-onboarding.md` | Onboarding/retraining template and governance |
| Config Change Loop | `references/global-standards/config-change-loop.md` | Config edit, validation, lifecycle checks, read-back |
| File Storage Rules | `references/global-standards/file-storage-rules.md` | File placement, backups, protected bootstrap, encoding |
| Memory Separation | `references/global-standards/memory-separation-rules.md` | Memory/Wiki/ontology/learnings/task-state placement |
| Delegation Reporting | `references/global-standards/agent-delegation-and-reporting.md` | A2A, WeCom visible delivery, mirrors, routing, discussion |
| Boss-Visible Discussion | `~/.openclaw/skills/boss-visible-discussion/SKILL.md` | Hosted visible discussion/audit/comparison |

## Governance Boundaries

`AGENTS.md` is bootstrap/config-like. Agents may audit and propose changes. Final edits require one of:
- boss authorization;
- HR/main onboarding or retraining scope with backups;
- global safety/routing/config rollout.

For existing agents, prefer agent self-edit through HR retraining tasks. HR/main should send bounded training instructions and collect backup/read-back evidence instead of directly rewriting another agent's `AGENTS.md`. Central edits are reserved for explicit boss authorization, first-time onboarding files HR is creating, or urgent safety/config rollout where self-edit would be unsafe or impossible.

`MEMORY.md` is owned by the relevant agent. HR/main may review, request a diff, or coordinate cleanup. Do not rewrite another agent's memory without boss authorization or a governed training task.

When sending training tasks, always state whether the target agent may self-edit or may only propose changes.

## Command Matrix

| Command | Trigger | Reference | May Change Config | May Change Agent Files | May Change Ontology | Default Mode |
|---------|---------|-----------|-------------------|------------------------|---------------------|--------------|
| Onboard New Agent | create/onboard new agent | `references/commands/onboard-new-agent.md` | yes | yes, new workspace only | yes | execute |
| Retrain Agents | retrain fleet/single agent | `references/commands/retrain-agents.md` | no, unless stated | only if explicitly authorized | maybe | execute or dry-run |
| Offboard Agent | disable/remove/archive agent | `references/commands/offboard-agent.md` | yes | archive/delete only if confirmed | yes | ask on destructive choices |
| Bind Channel | bind WeCom/channel to agent | `references/commands/bind-channel.md` | yes | no, unless training requested | yes | execute after fields known |
| Manage Standards | update/organize global standards | `references/commands/manage-standards.md` | no, unless standard demands config | no agent-private files | maybe | execute or dry-run |
| Entity Registration | register ontology/session/routing facts | `references/commands/entity-registration.md` | no, unless asked | no | yes | execute after evidence check |
| Routing Registration | agent replied `1` in direct/group; register routing | `references/commands/routing-registration.md` | no | no | yes, when authorized | execute after lookup and confirmation |

Dry-run means inspect, classify, and report planned changes without writing files.

## Standard Report Fields

Every HR operation should report:
- command and scope;
- source standards read;
- files inspected;
- files changed;
- backup paths;
- validation/read-back evidence;
- ontology/session/routing changes or status;
- routing registration draft status and unresolved `UNKNOWN` fields;
- agents notified/trained and their result;
- boss-visible discussion status when HR hosted a discussion: each speaker send evidence, each speaker mirror status, host final-summary send evidence, and host mirror status;
- explicit high-risk areas not touched;
- blockers or follow-up.

## Templates and Checks

Use these references when needed:
- Dry-run output: `references/templates/dry-run-output.md`
- HR lint checklist: `references/templates/hr-lint-checklist.md`
- Verification checklist: `references/templates/verification-checklist.md`
- Boss report summary: `references/templates/boss-report-summary.md`
- Common failure modes: `references/templates/common-failure-modes.md`

## Before Final Response

- Confirm source standards were read.
- Confirm backups exist for every changed file.
- Read back changed files or run a targeted text check.
- Confirm config validation/read-back only when config changed.
- Confirm ontology mutations were authorized and evidence-tagged.
- Confirm training tasks stated self-edit vs diff-only.
- Explicitly state high-risk areas not touched.
