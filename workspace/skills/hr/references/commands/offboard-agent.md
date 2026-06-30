# Command 3. Offboard Agent

### Inputs

Required:
- exact `agentId`;
- config handling: disable, remove, or no config change;
- workspace handling: keep, archive, or delete.

Ask before destructive choices:
- workspace deletion;
- credential removal;
- channel unbinding;
- archive retention duration.

Workspace handling:
- `keep`: leave the agent workspace unchanged.
- `archive`: copy or compress the workspace to an archive path before config removal when possible.
- `delete`: destructive; requires explicit boss confirmation and should usually happen only after archive.

Default workspace policy: keep or archive. Never delete workspace files unless the boss explicitly confirms deletion for the exact agent workspace.

### Procedure

1. Read `config-change-loop.md`, `file-storage-rules.md`, and ontology/routing references when relevant.
2. Confirm exact target from trusted config/roster.
3. Backup config.
4. Handle workspace files according to the confirmed workspace handling: keep, archive, or delete.
5. If deletion is requested, archive first unless the boss explicitly rejects archive; never delete from an inferred target path.
6. Disable/remove config entry.
7. Mark ontology agent/session/routing state inactive/stale; physically delete ontology records only when the boss explicitly requests ontology deletion.
8. Validate, restart/hot-reload, verify, and read back.
9. Report workspace handling, archive path, config result, ontology result, and remaining access risks.

### Offboarding Risk Checklist

Before finalizing, check:
- config state: active / disabled / removed;
- workspace files: kept / archived to path / deleted after archive / deletion blocked;
- channel bindings: kept / disabled / removed;
- credentials: unchanged / rotated / revoked / pending boss decision;
- sessions/routing records: active / stale / inactive;
- ontology agent status: active / inactive / stale;
- shared tasks owned by the agent: none / transferred / blocked;
- backups and archive paths recorded.

### Offboarding Confirmation Template

Ask before destructive or access-affecting work. Render this confirmation request to the boss in Chinese at runtime.

```text
Confirm offboarding for <agentId>:

Agent: <agentId>
Config handling: disable / remove / no config change
Workspace files: keep / archive to <path> / delete after archive
Channel binding: keep / disable / remove
Credentials: unchanged / rotate / revoke / pending boss decision
Ontology/session/routing: mark inactive / stale / physically delete ontology records / no change
Shared tasks: none / transfer to <owner> / blocked

HR will backup config and related files first. Workspace deletion and ontology record deletion are destructive and require explicit boss confirmation. Default handling is archive before delete; unconfirmed destructive items must not be executed.
```
