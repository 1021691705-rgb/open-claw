---
name: self-improvement
description: Capture corrections, failures, missing capabilities, and proven better workflows so they can be reviewed and promoted into durable guidance. Use when a command fails, a user corrects the agent, a tool or API behaves unexpectedly, a feature is requested, or a recurring best practice should be recorded.
---

# Self-Improvement

Use this skill to keep durable learning logs without mixing them into MEMORY.md.

## Canonical log locations in OpenClaw

- Main agent: `~/.openclaw/workspace/.learnings/`
- Other agents: `~/.openclaw/workspace-<id>/.learnings/`

Create only missing files:
- `LEARNINGS.md`
- `ERRORS.md`
- `FEATURE_REQUESTS.md`

Do not keep the active logs inside the skill directory. Skill-local `.learnings/` should only be treated as legacy data to migrate or archive.

## What to log

| Situation | File |
|---|---|
| User correction, wrong assumption, outdated knowledge | `.learnings/LEARNINGS.md` |
| Command, tool, or API failure | `.learnings/ERRORS.md` |
| Missing capability requested by the user | `.learnings/FEATURE_REQUESTS.md` |
| Better recurring approach discovered | `.learnings/LEARNINGS.md` |

## Promotion targets

Promote only proven patterns:

- behavior -> `SOUL.md`
- workflow -> `AGENTS.md`
- tool gotcha -> `TOOLS.md`
- shared policy or routing rule -> global standards or ontology when structured state is useful

## Bundled resources

- Hook definition: `hooks/openclaw/`
- Setup reference: `references/openclaw-integration.md`
- Templates: `assets/`

When cleaning up a legacy install, merge any non-empty old `.learnings/` entries into the agent workspace logs, then remove the legacy copies to avoid double-writing.
