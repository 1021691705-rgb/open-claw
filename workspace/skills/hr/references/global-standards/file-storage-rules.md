# Global File Storage Rules

> Scope: all agents, current and future.
> Policies: `policy_file_storage_rules` and `policy_workspace_config_redlines`.
> Compliance: read this document before creating, moving, editing, or deleting persistent files.

This standard covers file placement, edit style, backups, protected bootstrap files, UTF-8 handling, and encoding redlines.

## 0. Action Checklist

Use this checklist before any file operation. It is the fast path; the detailed sections below remain authoritative.

1. Identify the file class: ordinary generated artifact, task state, log/temp/script/screenshot, config backup, bootstrap/memory, skill source, shared state, or ontology/learnings exception.
2. Default ordinary generated artifacts, task notes, logs, temp scripts, and screenshots to the current agent's own `work/` tree, not the workspace root.
3. Use visible timestamps (`YYYYMMDD-HHmm`) for temp, task, log, script, backup, and screenshot files.
4. Use shared locations only for shared/runtime truth: `~/.openclaw/work/` for shared task/config-backup infrastructure, and `~/.openclaw/shared/ontology/` for ontology live data.
5. Keep skill source inside the owning skill tree; put skill runtime artifacts in the owning task/project folder or agent `work/skills/<skill-name>/` only when no better project folder exists.
6. Before editing config, bootstrap, memory, skill source, shared task state, or unclear placements, read the relevant detailed section and preserve backups.
7. Save persistent Markdown, bootstrap, standards, skills, templates, and config-facing files that contain Chinese or other non-ASCII text as UTF-8, and verify readable Chinese after editing.
8. Never put loose temp/artifact files, root-level backups, secrets, or raw credentials in workspace roots or protected bootstrap files.

### Mini Placement Table

| Need | Default placement |
|---|---|
| Main ordinary output | `~/.openclaw/workspace/work/<type>/YYYYMMDD-HHmm_<brief>` |
| Other agent ordinary output | `~/.openclaw/workspace-<id>/work/<type>/YYYYMMDD-HHmm_<brief>` |
| Agent task state | `~/.openclaw/workspace-<id>/work/task/YYYYMMDD-HHmm_<task-slug>/` |
| Shared task state | `~/.openclaw/work/task/YYYYMMDD-HHmm_<task-slug>/` |
| Global config backup | `~/.openclaw/work/config-backups/global/YYYYMMDD-HHmm_openclaw.json.bak` |
| Skill source | owning `skills/<skill-name>/` tree |
| Active learnings | `~/.openclaw/workspace-<id>/.learnings/`, or `~/.openclaw/workspace/.learnings/` for main |
| Ontology live data | `~/.openclaw/shared/ontology/` |

## 1. Persistent Editing Principles

Before editing a persistent file, read enough of the target to understand its purpose and nearby structure.

Prefer integrated edits:
- revise the existing paragraph, table row, section, or workflow that owns the rule;
- avoid scattered append-only patch notes;
- add a new heading only when the existing structure cannot carry the change;
- report the placement decision when editing global standards or bootstrap/config-like files.

Agent-specific lessons do not automatically belong in global standards. Put them in the owning agent workspace, memory, Wiki, skill reference, or task state unless the lesson is clearly cross-agent policy.

## 2. Workspace Tiers

| Tier | Path | Purpose | Writer |
|------|------|---------|--------|
| Global work | `~/.openclaw/work/` | Cross-agent shared runtime files and infrastructure artifacts | Any agent, with append-only bias |
| Main workspace | `~/.openclaw/workspace/` | Main agent bootstrap, skills, references, and work files | Main/HR unless delegated |
| Agent workspace | `~/.openclaw/workspace-<id>/` | Agent-owned bootstrap, memory, skills, and private work | Owning agent unless governed rollout says otherwise |
| Shared ontology | `~/.openclaw/shared/ontology/` | Cross-agent structured ontology state | Ontology/HR workflows |

Do not put agent-private files in global work. Do not put shared operational truth in an agent-private workspace unless the task explicitly delegates ownership.

## 3. Global Work

Use `~/.openclaw/work/` only for shared or infrastructure-level files.

| Directory | Purpose | Naming |
|-----------|---------|--------|
| `config-backups/global/` | `openclaw.json` backups | `YYYYMMDD-HHmm_openclaw.json.bak` |
| `backups/` | Historical archives and migration backups | `YYYYMMDD-HHmm_descriptor/` |
| `task/` | Shared task state read by multiple agents | `YYYYMMDD-HHmm_<task-slug>/` |

Shared task folders may include:
```text
task-meta.json
status.md
handoff.md
artifacts.md
shared-payload.json
```

Standalone shared JSON payloads use:
- sequential relay chain: `YYYYMMDD-HHmm_任务链_<brief>.json`
- parallel multi-agent task: `YYYYMMDD-HHmm_并发任务_<brief>.json`

## 4. Agent Work

Agent-private work files belong under:
```text
~/.openclaw/workspace-<id>/work/
```

For main:
```text
~/.openclaw/workspace/work/
```

Recommended subdirectories:

| Directory | Purpose | Naming |
|-----------|---------|--------|
| `task/` | Complex task folders or standalone task JSON | `YYYYMMDD-HHmm_<task-slug>/` or `YYYYMMDD-HHmm_brief.json` |
| `scripts/` | Temporary scripts | `YYYYMMDD-HHmm_brief.ps1` |
| `screenshots/` | Screenshots/captures | `YYYYMMDD-HHmm_<agent-id>_brief.png` |
| `temp/` | Scratch files | `YYYYMMDD-HHmm_<agent-id>_brief.ext` |
| `logs/` | Logs | `YYYYMMDD-HHmm_<agent-id>_brief.log` |
| `config-backups/` | Agent-specific config backups | `YYYYMMDD-HHmm_descriptor.bak` |

Create missing work subdirectories when needed. Temp, script, screenshot, task, log, and backup filenames should include a visible `YYYYMMDD-HHmm` timestamp.

## 5. Task State

Complex tasks should use a task folder rather than loose files.

Agent-private task folder:
```text
~/.openclaw/workspace-<id>/work/task/YYYYMMDD-HHmm_<task-slug>/
```

Recommended files:
```text
task-meta.json
status.md
log.md
recovery-summary.md
artifacts.md
handoff.md
source-map.md
debug-notes.md
```

Rules:
- business skills with canonical project folders may keep task state with that project instead of duplicating it under `work/task/`;
- `task-meta.json` is metadata, not a log;
- do not put secrets, raw transcripts, full prompts, large tool JSON, or large artifacts into `task-meta.json`;
- if cleanup classification matters, include `task-meta.json`; without it, cleanup tools must treat the folder as unknown and avoid destructive cleanup by default.

## 6. Skill Files

| Type | Location |
|------|----------|
| Global reusable skill | `~/.openclaw/skills/<skill-name>/` |
| Workspace-managed shared skill | `~/.openclaw/workspace/skills/<skill-name>/` |
| Agent-private skill | `~/.openclaw/workspace-<id>/skills/<skill-name>/` |
| Skill runtime artifacts | owning task/project folder, or `workspace-<id>/work/skills/<skill-name>/` when no better project folder exists |

Skill source should stay inside the skill tree:
```text
scripts/
references/
assets/
data/
hooks/
logs/
temp/
```

Canonical exceptions outside the skill tree:
- shared ontology live store: `~/.openclaw/shared/ontology/`
- active self-improvement logs: `~/.openclaw/workspace-<id>/.learnings/`, or `~/.openclaw/workspace/.learnings/` for main

Do not dump skill files to Desktop, Downloads, arbitrary temp folders, or workspace root.

## 7. Config Backups

`~/.openclaw/openclaw.json` is fixed. Never move or rename it.

Before editing it, create a timestamped backup under:
```text
~/.openclaw/work/config-backups/global/
```

Do not leave `.bak` or `.clobbered` files in `~/.openclaw` root. Archive them under the proper backup directory.

## 8. Protected Bootstrap Files

These files must never contain secrets, API keys, tokens, passwords, raw credentials, or private key material:
```text
AGENTS.md
SOUL.md
TOOLS.md
IDENTITY.md
USER.md
HEARTBEAT.md
BOOTSTRAP.md
MEMORY.md
```

Allowed content:
- stable identity, role, preferences, workflow pointers, safe environment notes, and curated memory.

Forbidden content:
- secrets, raw credentials, full token values, passwords, private keys, and unredacted sensitive config.

Secrets belong in the approved runtime location for that integration, such as environment variables, keychain/password manager, or the appropriate OpenClaw config field.

If a secret is found in a protected file:
1. redact it immediately;
2. move the secret to the correct location;
3. rotate or revoke the exposed credential when exposure risk exists;
4. inspect backups or copied files that may still contain it.

## 9. Agent Bootstrap And Memory Governance

`AGENTS.md` is a governed bootstrap/config-like file. Agents may propose changes. Final edits should happen through boss authorization, HR/onboarding/retraining scope, or global safety/routing/config rollout.

`MEMORY.md` is owned by the relevant agent. Main/HR should not casually rewrite another agent's memory. Main/HR may request review, diff, or cleanup, and may coordinate governed retraining when authorized.

## 10. UTF-8 And Encoding Redlines

Chinese or other non-ASCII text can be corrupted by opening UTF-8 files with the wrong Windows encoding, saving through legacy editors, or verifying through terminal commands that decode text with the wrong code page.

Default encoding rule:
- persistent Markdown, bootstrap, standards, skills, templates, and config-facing files must be saved as UTF-8 when they contain Chinese or other non-ASCII text;
- this includes `AGENTS.md`, `SKILL.md`, global standards, HR templates, command references, `SOUL.md`, `USER.md`, `TOOLS.md`, and curated memory files;
- do not introduce mixed encodings inside one file.

Editing rules:
- never use Windows Notepad to edit UTF-8 files without BOM;
- avoid shell redirects, ad-hoc scripts, or terminal copy/paste flows that may emit legacy encodings unless the command explicitly preserves UTF-8;
- after editing config, bootstrap, standards, templates, skills, or memory files containing Chinese, verify the Chinese text is readable before restart, rollout, or retraining;
- if mojibake is found, stop, restore from backup if possible, and fix the source before restarting or notifying other agents.

Preferred editors/tools:
- OpenClaw `read` tool for post-edit verification of Chinese Markdown;
- VS Code with UTF-8 settings;
- Notepad++ configured for UTF-8;
- shell tools that explicitly preserve UTF-8.

Verification note:
- PowerShell `Get-Content`, shell `cat`, and terminal logs may display mojibake even when the file bytes are valid UTF-8. Treat them as weak display checks for Chinese text. Use OpenClaw `read` or another UTF-8-safe read-back method before declaring a Chinese-containing file healthy.

## 11. Common Mistakes

Avoid:
- mixing private and shared files;
- putting temp files in workspace roots;
- omitting timestamps on temp/task/log/backup files;
- leaving root-level backups;
- scattering skill files outside skill directories;
- copying long standard text into agent bootstrap files;
- appending disconnected patch notes instead of integrating the owning section;
- rewriting another agent's `AGENTS.md` or `MEMORY.md` outside a governed task.

## 12. Quick Placement Guide

| Need | Location |
|------|----------|
| Global standards | `~/.openclaw/workspace/skills/hr/references/global-standards/` |
| Global config backups | `~/.openclaw/work/config-backups/global/` |
| Shared task state | `~/.openclaw/work/task/YYYYMMDD-HHmm_<task-slug>/` |
| Agent task state | `~/.openclaw/workspace-<id>/work/task/YYYYMMDD-HHmm_<task-slug>/` |
| Agent temp/script/log/screenshot | `~/.openclaw/workspace-<id>/work/<type>/YYYYMMDD-HHmm_<brief>` |
| Agent curated memory | `~/.openclaw/workspace-<id>/MEMORY.md` |
| Daily/raw memory logs | `~/.openclaw/workspace-<id>/memory/YYYY-MM-DD.md` only when actual events exist |
| Active learnings | `~/.openclaw/workspace-<id>/.learnings/` |
