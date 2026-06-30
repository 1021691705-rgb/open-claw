# OpenClaw Integration

Use one `.learnings/` directory per agent workspace.

## Canonical locations

- main: `~/.openclaw/workspace/.learnings/`
- other agents: `~/.openclaw/workspace-<id>/.learnings/`

Required files:
- `LEARNINGS.md`
- `ERRORS.md`
- `FEATURE_REQUESTS.md`

## Skill installation

Current skill directory:
- `~/.openclaw/skills/self-improvement/`

Hook directory:
- `~/.openclaw/hooks/self-improvement/`

Enable the hook with:

```bash
openclaw hooks enable self-improvement
```

## Migration rule

If an old install kept logs under `~/.openclaw/skills/self-improvement/.learnings/`, treat those files as legacy. Merge any non-empty entries into the workspace `.learnings/` files, then archive or delete the legacy copies.

## Promotion rule

Promote stable patterns out of `.learnings/`:

- `SOUL.md` for behavior
- `AGENTS.md` for workflow
- `TOOLS.md` for tool gotchas
- shared standards or ontology for cross-agent structured policy/state
