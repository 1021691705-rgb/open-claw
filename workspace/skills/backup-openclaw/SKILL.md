---
name: backup-openclaw
description: |
  Run the official OpenClaw hot-backup command when asked.
  Triggers: "备份openclaw", "一键备份", "打包openclaw", "snapshot openclaw".
---

# Backup OpenClaw

## Script Location

`skills/backup-openclaw/scripts/backup-openclaw.ps1`

This skill performs a hot backup using the official OpenClaw CLI:

```powershell
openclaw backup create --output "$env:USERPROFILE\OneDrive" --verify
```

The backup is written as an official `.tar.gz` archive under OneDrive by default.

## What the Official Backup Covers

According to `openclaw backup create --help`, the official command backs up OpenClaw config, credentials, sessions, and workspaces.

Useful variants:

```powershell
openclaw backup create --output "$env:USERPROFILE\OneDrive" --verify
openclaw backup create --output "$env:USERPROFILE\OneDrive" --no-include-workspace --verify
openclaw backup create --output "$env:USERPROFILE\OneDrive" --only-config --verify
openclaw backup create --dry-run --json
```

## Hot-Backup Behavior

The official backup command can run while Gateway is up. It is not a strict transactional filesystem snapshot, but it is designed for live OpenClaw state:

- It skips volatile live files such as live sessions, cron logs, queues, sockets, pid/tmp files.
- It retries tar creation when it hits a live-write race.
- `--verify` validates the archive and manifest after writing.

For an exact point-in-time restore image, use a quiet/offline maintenance window instead.

## Execution Strategy

The backup can take time. Use background execution so the chat/session is not killed by timeout.

Correct approach:

```
exec(command="& ...backup-openclaw.ps1", background=true)
```

Then poll for completion:

```
process(action="poll", sessionId=<session_id>, timeout=30000)
```

Repeat polling until the process exits with code 0 or reports failure.

## What NOT to do

- Do NOT use `exec(timeout: 60)` for full backups.
- Do NOT use blocking `exec` for large backups.
- Do NOT manually copy the entire `~/.openclaw` tree unless the official backup command fails and the user accepts a fallback plan.
- Do NOT write the backup output inside `~/.openclaw`; the official command refuses source-overlapping output paths.

## What to Report

After the background process completes:

- **备份完成**
- Full archive path
- Approximate file size
- Whether verification passed

Example:

> 备份完成：`{{BACKUP_TARGET_DIR}}\2026-05-25T15-26-51.162Z-openclaw-backup.tar.gz`，验证通过。

## Restore (if user asks)

Restoring is destructive. Ask for confirmation and take a fresh safety copy before changing the live `.openclaw` folder.

Use the official backup archive layout and manifest as the source of truth. If a full offline restore is required:

1. Confirm the selected `.tar.gz` path with the user
2. Stop or safely restart/exit the Gateway process as appropriate for the restore window
3. Rename current `~/.openclaw` to `.openclaw.old-<timestamp>`
4. Extract the archive payload so the backed-up `.openclaw` folder lands at `~/.openclaw`
5. Restart Gateway with the current official restart path
6. Wait 45s, check `openclaw gateway health` and `openclaw gateway status`

