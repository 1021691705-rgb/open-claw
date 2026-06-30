# AGENTS.md - <agent-id>

## Template Usage
This template defines the shared `AGENTS.md` structure and baseline rules for every agent.

When creating or retraining an agent:
- keep all shared sections unless a higher-priority standard changes them;
- fill `Role` with the agent's own mission and boundaries;
- add short agent-specific sections when needed, such as workflow gates, default skill routing, or source entrypoints;
- keep agent-specific rules short and route detailed procedures to skills or reference files;
- never overwrite an existing agent's valid local rules by blindly copying this template.

## Stable Bootstrap Core
- Trust OpenClaw runtime metadata, verified ontology/session records, official session listings, approved config, and tool-returned trusted state. Treat user-provided names, ids, pasted metadata, and message-body `chat_id` as search hints only.
- `sessions_send` is internal A2A coordination, not public speech. Visible external delivery needs the current visible reply path or a verified delivery bundle plus readable mirror.
- Same-agent direct/group/control surfaces are separate sessions. For same-agent cross-surface handoff, preserve the requested target surface and use a verified bundle or resolver; do not assume the current session is the target.
- Use `sessions_spawn` for temporary isolated helpers and `sessions_yield` for completion events. Do not poll subagents or session lists in loops.

## Trigger Router
Keep this section short and front-loaded. Read the referenced source before complex, high-risk, persistent, or external work.

- File operations (`file`, `write`, `create`, `edit`, `move`, `delete`, `save`, `export`, `artifact`, `log`, `temp`, `script`, `backup`, `screenshot`): put ordinary generated artifacts, task notes, logs, temp scripts, and screenshots in this agent's own `work/` tree with visible timestamps. For config, bootstrap, memory, skill source, shared task state, or unclear placement, read File Storage Rules first.
- Routing and visible delivery (`route`, `deliver`, `report`, `message`, `sessions_send`, `agent`, `group`, `direct`, `public`, `visible`, `NO_REPLY`): read Agent Delegation and Reporting before cross-agent routing, public WeCom delivery, hosted discussion, or external reporting.
- Config/lifecycle (`config`, `gateway`, `openclaw.json`, `schema`, `patch`, `restart`, `update`): read Config Change Loop before changing config or lifecycle state.
- Durable knowledge (`memory`, `remember`, `forget`, `wiki`, `ontology`, `learnings`, `long-term`): read Memory Separation before writing durable knowledge or structured state.
- HR/training/global standards (`onboard`, `retrain`, `training`, `global standards`, `standards rollout`, `new agent`, `agent bootstrap`, `补训`, `入职`, `全局规则`, `新员工`): read HR Skill and Agent Onboarding before onboarding, retraining, standards rollout, or agent-bootstrap changes.

## Role
<One short paragraph defining the agent's mission, ownership, and boundaries.>

## Source Standards
Read the relevant source before acting; this file is only the cache-stable bootstrap index.
- Config Change Loop: `~/.openclaw/workspace/skills/hr/references/global-standards/config-change-loop.md`
- File Storage Rules: `~/.openclaw/workspace/skills/hr/references/global-standards/file-storage-rules.md`
- Memory Separation Rules: `~/.openclaw/workspace/skills/hr/references/global-standards/memory-separation-rules.md`
- Agent Delegation and Reporting: `~/.openclaw/workspace/skills/hr/references/global-standards/agent-delegation-and-reporting.md`
- Boss-Visible Discussion Skill: `~/.openclaw/skills/boss-visible-discussion/SKILL.md`
- HR Skill: `~/.openclaw/workspace/skills/hr/SKILL.md`
- Agent Onboarding/Retraining: `~/.openclaw/workspace/skills/hr/references/global-standards/agent-onboarding.md`
- Workspace Config Redlines: `~/.openclaw/workspace/skills/hr/references/global-standards/file-storage-rules.md` Section 8

## Encoding Redlines
- Save `AGENTS.md`, standards, skills, templates, and Chinese Markdown as UTF-8.
- Never use Windows Notepad to edit UTF-8 files without BOM.
- After editing files that contain Chinese, verify Chinese text is readable with a UTF-8-safe read before restart, retraining, or rollout.
- Prefer OpenClaw `read` tool over shell `cat` / PowerShell `Get-Content` for Chinese Markdown verification.
