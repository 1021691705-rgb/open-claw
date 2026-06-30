# OpenClaw Config Change Loop

> Scope: all agents, current and future.
> Policy: `policy_config_change_loop`.
> Compliance: read this document before any OpenClaw configuration change. Do not execute from memory or cached summaries.

This standard covers config edits, validation, lifecycle reload/restart decisions, and verification. Host-specific restart bugs or local package patches belong in host-local notes such as `TOOLS.md`, not as general fleet rules.

## 0. Quick Checklist

- backup created
- intended fields edited only
- validation passed
- correct hot-reload/restart surface used only when required
- deferred/draining output handled as incomplete
- health OK when lifecycle state changed
- status running when lifecycle state changed
- changed field read back and confirmed

## Required Closed Loop

A config change is complete only after all of these steps finish successfully:
1. Backup the current config.
2. Edit only the intended fields.
3. Validate the config.
4. Restart or hot-reload using the correct surface when required.
5. Verify Gateway health and status after restart.
6. Read back the effective changed value.

If any step fails, the change is incomplete.

## Step 1. Backup

Source config:
- `~/.openclaw/openclaw.json`

Backup target:
- `~/.openclaw/work/config-backups/global/`

Naming:
- `YYYYMMDD-HHmm_openclaw.json.bak`

Example:
```powershell
$ts = Get-Date -Format 'yyyyMMdd-HHmm'
$dest = "$env:USERPROFILE\.openclaw\work\config-backups\global\${ts}_openclaw.json.bak"
Copy-Item "$env:USERPROFILE\.openclaw\openclaw.json" $dest -Force
```

## Step 2. Edit

Edit only the intended fields. Avoid unrelated cleanup in the same change unless the boss explicitly asks for it.

For live OpenClaw config writes, prefer the first-class Gateway config tool when available. Before editing config schema fields, look up the exact schema path.

## Step 3. Validate

```powershell
npx openclaw config validate
```

Expected result:
```text
Config valid: ~/.openclaw/openclaw.json
```

If validation fails, do not restart. Fix the config or restore from backup first.

## Step 4. Restart Or Hot-Reload

Before escalation, inspect current state:
```powershell
openclaw gateway status
```

Use this decision table:

| Situation | Preferred Action |
|-----------|------------------|
| Live OpenClaw conversation | Use the first-class Gateway restart tool with a continuation message; after resume, verify health and status |
| Manual/local shell operation | `openclaw gateway restart --safe` |
| Restart is deferred by active work, pending replies, embedded runs, queued operations, task runs, or draining | Wait and re-check status/logs; treat the restart as incomplete |
| Deferred work must be interrupted and boss accepts the risk | `openclaw gateway restart --safe --skip-deferral` |
| Immediate override is explicitly required | `openclaw gateway restart --force` |
| Official path fails or emergency recovery is needed | Stop and report the blocker; use host-local notes or explicit boss instructions for emergency recovery |

Do not chain safe restart, skip-deferral, and force in one live turn unless the boss explicitly accepts interruption risk.

Do not use direct `gateway stop` followed by `gateway start` as the live-conversation default.

## Step 5. Verify Health

```powershell
npx openclaw gateway health
```

Expected result includes:
```text
Gateway Health
OK (...)
```

## Step 6. Verify Status

```powershell
npx openclaw gateway status
```

Expected result includes listener/runtime/RPC status such as:
```text
Runtime: running (pid ...)
RPC probe: ok
```

## Step 7. Read Back

```powershell
npx openclaw config get <modified.field.path>
```

Do not claim success until the effective value matches the intended value.

## Prohibited

- Do not modify config without a backup.
- Do not restart after failed validation.
- Do not treat `restart deferred`, active work, pending reply delivery, embedded runs, task runs, or draining output as success.
- Do not escalate to `--skip-deferral` or `--force` without making interruption risk explicit.
- Do not use emergency fallback unless the official path fails or the boss explicitly requests it.
- Do not leave root-level `.bak` or `.clobbered` files in `~/.openclaw`; archive backups under `~/.openclaw/work/config-backups/global/`.
- Do not claim completion without health, status, and read-back verification.

