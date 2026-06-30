# OpenClaw company snapshot

This repository stores a sanitized OpenClaw/company-agent knowledge snapshot.

## Important

- Runtime secrets, tokens, API keys, raw sessions, delivery queues, logs, backups, and temporary caches are intentionally excluded.
- `openclaw.redacted.json` is for review/reference only; it is not a ready-to-run config because secrets are redacted.
- Future uploads should only happen when explicitly requested by the owner.
- Each upload should use a version branch, e.g. `version/YYYYMMDD-HHmmss`.

## Included

- Agent/workspace bootstrap files and standards
- Shared skills and ontology/wiki source files when safe
- Company process/playbook artifacts that are not private runtime state

## Excluded

- `openclaw.json` with live credentials
- `agents/*/sessions/`
- `agents/*/agent/models.json`
- logs, backups, queues, media, cron runtime, task runtime
