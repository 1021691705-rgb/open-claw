# Command 2. Retrain Agents

### Inputs

Required:
- target: one agent, agent group, or fleet;
- training reason;
- source standard(s) or behavior being retrained;
- whether self-editing is allowed.

Optional:
- severity: `doc-only`, `important`, or `critical`;
- deadline or retry limit;
- exact files in scope.

### Procedure

1. Read `agent-onboarding.md` and specified source standards.
2. Enumerate targets from config/approved roster.
3. For each target, send a bounded Chinese training task.
4. State clearly: `self-edit allowed` or `propose diff only`.
5. If self-editing is allowed, require exact-file backup and UTF-8-safe read-back verification, including Chinese readability when Chinese text is present.
6. Collect reports.
7. Retry once on timeout or correctable failure.
8. Summarize completion, failures, and next actions.

### Training Message Requirements

The runtime Chinese message should instruct the target agent to:
- read `agent-onboarding.md`, the Standards Index, and specified standards;
- read its own `AGENTS.md` / `MEMORY.md` when in scope;
- classify issues as missing, outdated, duplicated, too verbose, patch-style, unsafe, or not applicable;
- verify that `AGENTS.md` uses the Bootstrap Trigger Router Pattern and covers every active global policy area with short trigger entries rather than copied long rules;
- compare `AGENTS.md` against `references/templates/agents-md-template.md` for shape, while preserving valid local mission/boundary differences;
- for delegation/public discussion scope, verify the bootstrap tells the agent to use host/main verified bundles or the fleet resolver for visible cross-agent routing and same-agent cross-surface handoff, and not to treat the current session, `sessions_list.label`, nicknames, group names, recent sessions, message-body metadata, or search text as route authority or negative proof that a route is missing;
- backup exact files before any authorized edit;
- edit only the named files inside the target agent's own workspace when self-edit is authorized;
- preserve UTF-8 encoding for `AGENTS.md`, bootstrap files, standards, templates, skills, and any Chinese Markdown; after edits, verify Chinese text with a UTF-8-safe read method rather than relying only on terminal display;
- do not modify other agents' workspaces, HR standards, global standards, config, cron, session reuse, task scheduling, or routing config unless explicitly listed in the task;
- avoid copying long standards into `AGENTS.md`;
- keep `MEMORY.md` curated;
- confirm no high-risk out-of-scope changes;
- report files read, findings, changes, backups, before/after KB and line counts, router coverage status, and blockers.

### Retraining Task Prompt Template

Use this as a short runtime prompt template. Fill the bracketed fields. The actual message sent to agents should be Chinese, but keep this durable template in English.

```text
Training task: <reason>

Read:
- <source standard paths>
- your own <AGENTS.md / MEMORY.md / other named files>

Permission: <self-edit allowed / propose diff only>
Scope: only handle <exact files / behaviors>.
Forbidden: do not modify other agent workspaces, HR/global standards, OpenClaw config, cron, session reuse, task scheduling, or routing config unless this task explicitly names them.

Check:
- missing / outdated / duplicated / too verbose / patch-style / unsafe / not applicable
- whether the required `Trigger Router` is present in `AGENTS.md` when bootstrap is in scope
- whether the router covers all active global policy areas: file/protected-bootstrap, config/lifecycle, durable knowledge, delegation/visible delivery, and HR/training/standards rollout
- whether same-agent direct/group/control surfaces are treated as separate sessions and same-agent cross-surface handoff preserves the requested target surface through a verified bundle or resolver
- whether long standard text was copied into bootstrap files
- whether exact-file backup is needed

If self-edit is allowed: backup exact file first, edit, then read back with a UTF-8-safe method and verify Chinese text remains readable when present.
If self-edit is not allowed: submit suggestions or a diff only.

Report:
- files read
- findings
- changes or proposed diff
- backup path
- before/after KB and line count
- UTF-8/Chinese readability verification when relevant
- high-risk untouched confirmation
- blockers
```

### Retraining Summary Template

```markdown
## Retraining Summary
Scope: <agent/fleet/group>
Reason: <standard or behavior>
Self-edit policy: allowed / diff-only

| Agent | Status | Files changed | Backup | Before/After | High-risk untouched | Blocker |
|-------|--------|---------------|--------|--------------|---------------------|---------|
| <id> | done/failed/timeout/skipped | <files or none> | <path or n/a> | <KB/lines or n/a> | yes/no | <summary> |

Read standards: <list>
Retry used: <yes/no>
Unresolved: <agents or none>
Next action: <none/follow-up/retry/escalate>
```
