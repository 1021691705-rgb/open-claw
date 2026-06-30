# Global Memory Separation Rules

> Scope: all agents, current and future.
> Policy: `policy_memory_separation`.
> Compliance: read this document before deciding where memory, rules, status, or skill knowledge should be stored.

This standard prevents policy text, raw logs, structured state, and curated memory from being mixed into one dumping ground.

## 0. Fast Placement Decision

| If the information is... | Put it in... |
|---|---|
| A fleet-wide rule, procedure, checklist, or command sequence | `global-standards/*.md` |
| A short trigger or safety pointer needed at startup | `AGENTS.md` |
| A durable user preference, decision, or high-value fact | owning agent `MEMORY.md` |
| Raw notes from today's work | `memory/YYYY-MM-DD.md` |
| Structured relationships, policy status, routing/session facts, or training compliance | ontology |
| A correction, failure, feature request, or proven better workflow for one agent | `.learnings/*.md` |
| Skill-specific trigger/workflow behavior | that skill's `SKILL.md` or references |
| Resumable task state, artifacts, or handoff data | task/project folder under `work/` |

When two homes seem possible, choose the narrowest authoritative home and link to it instead of duplicating the content.

## Core Principle

Store each kind of information in its proper home:
- rules and procedures go to source standards;
- curated long-term facts go to `MEMORY.md`;
- raw daily notes go to `memory/YYYY-MM-DD.md`;
- queryable structured state goes to ontology;
- per-agent corrections and failures go to `.learnings/`;
- skill behavior goes to the relevant `SKILL.md`.

## Canonical Storage Map

| Information | Location | Purpose |
|-------------|----------|---------|
| Curated long-term memory | `~/.openclaw/workspace-<id>/MEMORY.md` (`main`: `~/.openclaw/workspace/MEMORY.md`) | Durable facts, preferences, decisions, and lessons worth keeping |
| Daily raw log | `~/.openclaw/workspace-<id>/memory/YYYY-MM-DD.md` | Today's events, temporary context, rough notes, and later curation candidates |
| Structured policy/status/relations | `~/.openclaw/shared/ontology/graph.jsonl` | Queryable agent, policy, training, routing, and dependency state |
| Self-improvement | `~/.openclaw/workspace-<id>/.learnings/*.md` | Corrections, command/tool failures, feature requests, and proven better practices |
| Global standards | `~/.openclaw/workspace/skills/hr/references/global-standards/*.md` | Fleet-wide policy source text and procedures |
| Skill instructions | `skills/<skill>/SKILL.md` | Trigger conditions and execution workflow for one skill |
| Local environment notes | `TOOLS.md` | Host/device/setup-specific execution notes |
| Bootstrap/persona/user context | `AGENTS.md`, `SOUL.md`, `USER.md`, `IDENTITY.md`, `HEARTBEAT.md` | Stable local instructions and identity/context |
| Task state | `work/task/YYYYMMDD-HHmm_<task-slug>/` or project-owned task folder | Resumable work status, artifacts, logs, handoff, and recovery summaries |

## `MEMORY.md`

Use `MEMORY.md` for curated long-term memory:
- important user preferences;
- durable project outcomes;
- significant decisions;
- stable workflow lessons;
- high-value facts that should survive reset.

Do not put these in `MEMORY.md`:
- full policy text;
- file placement rules or config procedures;
- raw transcripts or raw daily logs;
- skill manuals;
- rapidly changing training/compliance state;
- one-off prompt/output noise;
- secrets or credentials.

Ownership rule:
- each agent owns its own `MEMORY.md`;
- main/HR may review, request diffs, or coordinate cleanup;
- main/HR should not rewrite another agent's memory unless the boss explicitly authorizes it or a governed onboarding/retraining task requires it.

## Daily Logs

Use `memory/YYYY-MM-DD.md` for today's raw notes, events, and temporary context. Daily logs may be rough. Long-term memory should be curated.

Daily logs are useful for:
- preserving a work trail during busy days;
- capturing context before deciding what deserves long-term memory;
- recording task outcomes or decisions that may later be distilled.

Do not pre-create empty daily logs. Create or append only when actual events exist.

## Ontology

Use ontology for structured, queryable state:
- policy entities and versions;
- document entities;
- agent-to-policy bindings;
- training/compliance state;
- routing/session registry facts;
- dependency relationships;
- verified cross-agent state.

Do not use ontology as the place for full manuals unless the boss explicitly wants duplicated rule text.

## Learnings

Use the current agent workspace `.learnings/` for:
- user corrections;
- command/tool failures;
- feature requests;
- durable better practices that may later be promoted.

Active learnings live in the agent workspace, not inside a skill's `.learnings/` migration folder.

## Global Standards

Use `~/.openclaw/workspace/skills/hr/references/global-standards/*.md` for cross-agent rules, process steps, examples, paths, and command sequences.

If a rule changes, update the source standard first, then update HR templates or rollout instructions when needed.

## Skills

Use `skills/<skill>/SKILL.md` for one skill's trigger and workflow instructions. A skill may reference global standards, but should not be the only authoritative home for fleet-wide standards.

## Decision Flow

Before storing information, ask:
1. Is this a cross-agent rule or procedure? Use global standards.
2. Is this structured state or a relationship that should be queried? Use ontology.
3. Is this a durable memory worth keeping long-term? Use the owning agent's `MEMORY.md`.
4. Is this raw context from today? Use `memory/YYYY-MM-DD.md`.
5. Is this a correction, failure, or feature request for one agent? Use that agent's `.learnings/`.
6. Is this skill-specific behavior? Use that skill's `SKILL.md` or references.
7. Is this resumable task state? Use the owning task/project folder.

If none fit, choose deliberately and explain the placement in the task report.

## Prohibited Mixing

- Do not put global standards into `MEMORY.md`.
- Do not put raw logs into ontology.
- Do not put structured training/compliance state only in prose when it needs querying.
- Do not use daily logs as a substitute for curated memory.
- Do not use a skill file as the only source of a global standard.
- Do not store secrets in memory, daily logs, ontology, or bootstrap files.

## Examples

| Example | Correct Location |
|---------|------------------|
| Boss prefers concise Chinese replies | Owning agent `MEMORY.md` |
| Today's restart debugging notes | `memory/YYYY-MM-DD.md`, then distill later if durable |
| `policy_config_change_loop` status/version | Ontology |
| Failed command lesson for one agent | That agent's `.learnings/ERRORS.md` |
| File naming conventions | `file-storage-rules.md` |
| HR retraining trigger flow | `skills/hr/SKILL.md` |
| Long-running project status | Task/project folder |
