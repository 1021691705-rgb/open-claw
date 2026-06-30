# Restart And Verification

This file intentionally replaces the old Windows stop/start workaround.

Do not use the historical `gateway stop` then `gateway start` flow for this skill. Memory recall tuning changes OpenClaw config, so it must follow the global Config Change Loop:

```text
~/.openclaw/workspace/skills/hr/references/global-standards/config-change-loop.md
```

## Manual Shell Flow

Use only after creating the required config backup and applying the intended config patch:

```powershell
openclaw config validate
openclaw gateway restart --safe
openclaw gateway health
openclaw gateway status
openclaw config get plugins.entries.active-memory.config
```

## Live Conversation Flow

When the current agent still owes the boss a reply in a live chat, prefer the first-class `gateway` restart tool with a continuation message. After the session resumes, verify:

```powershell
openclaw gateway health
openclaw gateway status
openclaw config get plugins.entries.active-memory.config
```

## Failure Rule

If validation fails, do not restart. Restore the backup or fix the config first.

If restart is deferred, draining, or interrupted by active work, do not report the tuning complete until health, status, and read-back all pass.
