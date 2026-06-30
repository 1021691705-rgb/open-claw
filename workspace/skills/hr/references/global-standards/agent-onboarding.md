# Agent Onboarding And Retraining Standard

This file is the canonical HR training template for first-time onboarding and retraining. It summarizes what an agent must learn and how HR verifies rollout. It is not a substitute for the source standards.

## 0. Fast Rules

1. `AGENTS.md` is a bootstrap router, not a policy mirror.
2. Start new or audited `AGENTS.md` files from `../templates/agents-md-template.md`.
3. Keep `AGENTS.md` short, stable, and front-loaded; put long procedures in source standards or skill references.
4. Every `AGENTS.md` needs a `Trigger Router` covering the active global policy areas.
5. Existing agents should usually self-edit their own `AGENTS.md` through HR retraining tasks with exact-file backup and read-back verification.
6. HR/main should not centrally rewrite another agent's `AGENTS.md` unless the boss authorizes it, first-time onboarding is creating the file, or urgent safety/config rollout requires it.
7. A valid onboarding/retraining completion needs file inspection, backup evidence when changed, UTF-8-safe read-back verification, and router coverage status.

## Source Standards

| Policy | Source | Training Purpose |
|--------|--------|------------------|
| `policy_config_change_loop` | `config-change-loop.md` | Config backup, validation, restart, health/status verification, and rollback discipline |
| `policy_file_storage_rules` | `file-storage-rules.md` | File placement, temp/persistent separation, naming, backup, editing integration, and encoding redlines |
| `policy_memory_separation` | `memory-separation-rules.md` | Choosing between `MEMORY.md`, daily memory logs, task state, Wiki, ontology, standards, and skill files |
| `policy_agent_delegation_reporting` | `agent-delegation-and-reporting.md` | A2A coordination, trusted delivery, visible WeCom reporting, readable mirrors, routing resolution, discussion modes, and the rule that hosted discussion/public-reply visible turns are incomplete without readable mirrors |
| `policy_workspace_config_redlines` | `file-storage-rules.md` Section 8 | Secrets/config redlines for bootstrap-like workspace files |

## Template Synchronization Rule

When a source standard is added, removed, renamed, renumbered, or behavior-changed in a way that affects agent onboarding or retraining, update this training template in the same change set before rollout.

Do not send onboarding or retraining tasks from a stale template.

## Bootstrap Governance

`AGENTS.md` is a bootstrap/config-like file. Agents may audit their own `AGENTS.md` and propose changes, but final edits should be applied only through one of these governed paths:
- boss explicitly authorizes that agent to edit its own file;
- HR/main runs an onboarding or retraining task with a clear scope and backup requirement;
- a global safety/routing/config fix requires central rollout.

Agent `MEMORY.md` is owned by that agent. The agent should curate its own memory. Main/HR may review, coordinate, or request a diff, but should not casually rewrite another agent's memory without boss authorization or a governed training task.

## Required Bootstrap Pattern

Every agent `AGENTS.md` should stay short, stable, and front-loaded. It should include these sections, integrated with the agent's local role when needed:

1. stable bootstrap core or local mission;
2. `Trigger Router` for high-frequency action tokens;
3. role/scope and boundaries;
4. source standards index or source entrypoints;
5. routing/delivery safety when the agent can collaborate or speak visibly, including same-agent cross-surface handoff when direct/group/control surfaces may differ;
6. encoding redlines when the agent can edit bootstrap/config-like files, including UTF-8 defaults and Chinese read-back verification.

The `Trigger Router` is the required bootstrap pattern for all global policies. It must not copy long policy text. Each router entry should include high-frequency trigger words, one safe default action or redline, and the source standard to read before complex, high-risk, or persistent action.

The router must cover at least:
- file operations and protected bootstrap/config-like files: `file/write/create/edit/move/delete/save/export/artifact/log/temp/script/backup/screenshot` -> File Storage Rules;
- routing/delivery/public visibility: `route/deliver/report/message/sessions_send/agent/group/direct/public/visible/NO_REPLY` -> Agent Delegation and Reporting, plus Boss-Visible Discussion when applicable;
- config/lifecycle: `config/gateway/openclaw.json/schema/patch/restart/update` -> Config Change Loop;
- durable knowledge: `memory/remember/forget/wiki/ontology/learnings/long-term` -> Memory Separation;
- HR/training/standards rollout: `onboard/retrain/training/global standards/standards rollout/new agent/agent bootstrap/补训/入职/全局规则/新员工` -> HR Skill and this onboarding/retraining template.

`AGENTS.md` may include a short default for ordinary generated files: store ordinary generated artifacts, task notes, logs, temp scripts, and screenshots in the agent's own `work/` tree with visible timestamps. Complex, shared, config, bootstrap, memory, skill-source, or unclear placement must still read the File Storage Rules. For onboarding, retraining, standards rollout, or agent-bootstrap changes, the agent must read the HR Skill and this template instead of inventing local procedure.

## `AGENTS.md` Authoring Contract

`AGENTS.md` must be optimized for recall at startup, not for storing full policy text. Use `../templates/agents-md-template.md` as the shared structure and baseline rule template when creating or auditing an agent bootstrap.

The template is the fleet-wide standard, not a blind overwrite script. New agents start from the template, fill `Role`, and may add short role-specific rules such as workflow gates, default skill routing, and source entrypoints. Retraining existing agents should preserve valid agent-specific sections and only integrate missing shared template requirements.

Rules for writing `AGENTS.md`:
- keep the file short, stable, and front-loaded;
- put only high-frequency trigger words, default safe actions, and source-standard pointers in the `Trigger Router`;
- keep full procedures, examples, command syntax, and edge cases in source standards or skill references;
- include agent-local mission and boundaries, but do not duplicate fleet-wide policy text;
- include routing/delivery safety only when the agent can collaborate or speak visibly;
- include encoding redlines when the agent can edit bootstrap/config-like files;
- save `AGENTS.md` and other bootstrap/standards/templates/skills files containing Chinese or other non-ASCII text as UTF-8;
- after edits, read back the file with a UTF-8-safe method and report line count, size, router coverage, encoding/readability status, and backup path.

A healthy `AGENTS.md` usually stays under about 80 lines unless the agent has unusual local safety requirements. If it grows because of copied policy text, move that text back to the source standard and leave only a router entry.

## Required Training Procedure

When HR uses this template for onboarding or retraining, the target agent must:
1. Read this template.
2. Read every source standard relevant to the assigned scope.
3. Read its own `AGENTS.md` and `MEMORY.md` when the task concerns bootstrap or memory.
4. Compare local bootstrap/source references against the current standards and the Bootstrap Trigger Router Pattern.
5. Identify differences as `missing`, `outdated`, `duplicated`, `too verbose`, `patch-style`, `unsafe`, or `not applicable`.
6. For delegation/public discussion scope, specifically check that visible discussion/public-reply turns require both explicit send evidence and a readable internal mirror, that hosted final summaries require explicit send evidence plus a readable host mirror, and that cross-agent or same-agent cross-surface visible routing uses a host/main verified bundle or the fleet resolver instead of the current session, `sessions_list.label`, nickname, group-name, recent-session searches, or message-body metadata as proof of route authority or absence.
7. Propose changes or apply them only if the task explicitly authorizes self-editing.
8. Before any authorized edit, backup the exact target files.
9. Integrate changes into existing sections instead of creating append-only patch notes.
10. Keep `AGENTS.md` short, stable, front-loaded, and equipped with the required `Trigger Router`; keep long procedures in source standards, reference files, Wiki, or task state.
11. When existing agent bootstrap files need rollout edits, prefer agent self-edit through HR retraining tasks. HR/main should send bounded tasks and collect verification instead of directly rewriting another agent's `AGENTS.md`, unless boss authorization or a safety/config rollout explicitly requires central editing.
12. Keep `MEMORY.md` curated; do not store raw transcripts, temporary task logs, or one-off prompt/output noise as long-term memory.
13. Read back edited files with a UTF-8-safe method before reporting completion; when Chinese is present, confirm the Chinese text is readable and no mojibake was introduced.

## Required Report

A completed onboarding/retraining report must include:
- source files read;
- files inspected;
- differences found;
- delegation/public discussion mirror, same-agent cross-surface handoff, and resolver/label-search compliance status when in scope;
- files changed, if any;
- backup path for each changed file;
- before/after size and line count for `AGENTS.md` or `MEMORY.md` edits, including whether the required `Trigger Router` is present, covers every active global policy area when `AGENTS.md` is in scope, and remains UTF-8 readable when Chinese or other non-ASCII text is present;
- explicit confirmation that cron, session reuse, task scheduling, routing config, and OpenClaw config were not changed unless the task explicitly authorized those areas;
- remaining blockers or unresolved questions.

## Rollout Levels

Use these levels when a standard changes:
- `doc-only`: wording, examples, or clarification only; no agent retraining required.
- `important`: behavior or template changed for some agents; HR updates templates and notifies or retrains affected agents.
- `critical`: safety, routing, external delivery, config, or high-impact workflow changed; HR performs governed retraining and verifies completion.

## Enforcement

Do not rely on this file alone for real work. Read the relevant source standard before acting.

Do not claim compliance from verbal acknowledgement alone. A valid completion needs file inspection, backup evidence when files changed, and read-back verification.
