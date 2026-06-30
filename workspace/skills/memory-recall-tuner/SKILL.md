---
name: memory-recall-tuner
description: "Tune OpenClaw active-memory recall intensity tiers for 记忆强度, 记忆调档, 记忆召回设置, and tier comparison table requests."
---

# Memory Recall Tuner

Tune automatic memory recall by changing the `active-memory` plugin configuration. Current mainline memory on this host is `memory-core` plus `active-memory`; do not use `memory-lancedb` settings in the default workflow.

## Scope

This skill manages:

- `plugins.entries.active-memory.config.enabled`
- `plugins.entries.active-memory.config.queryMode`
- `plugins.entries.active-memory.config.promptStyle`
- supporting active-memory tuning fields such as `timeoutMs`, recent turn limits, and summary length when a tier requires them

This skill does not manage:

- `memory-core` dreaming schedules or phase enablement
- `memory-wiki` content
- old `memory-lancedb.autoRecall` settings unless the live config explicitly uses `plugins.slots.memory = "memory-lancedb"`

## Mandatory Workflow

### 1. Read Current State

Run:

```powershell
openclaw config get plugins.slots.memory
openclaw config get plugins.entries.active-memory.config
openclaw config get plugins.entries.memory-core.config
```

If `plugins.slots.memory` is `memory-lancedb`, stop and explain that this is a legacy LanceDB memory setup. Read the current `memory-lancedb` config before proposing changes.

### 2. Always Show The Full Tier Table

The boss does not remember tier names. Every request to change memory strength must show all 8 tiers before applying anything.

Use the table from `references/tiers.md`. Report:

- current effective active-memory values
- closest matching tier
- all tier choices
- one-sentence trade-off for each tier

### 3. Wait For Selection

Do not change config until the boss explicitly selects a tier. Accept Chinese names, English aliases, or clear phrases such as "调到标准中档".

If the boss says "随便" or "你定", recommend `标准中档 (Balanced)` and ask for confirmation before changing config.

### 4. Apply With Config Change Loop

After explicit selection, follow the global Config Change Loop exactly:

1. Read `~/.openclaw/workspace/skills/hr/references/global-standards/config-change-loop.md`.
2. Back up `~/.openclaw/openclaw.json` to `~/.openclaw/work/config-backups/global/YYYYMMDD-HHmm_openclaw.json.bak`.
3. Patch only the intended `active-memory` fields with `openclaw config patch`.
4. Run `openclaw config validate`.
5. Restart correctly:
   - live conversation: use the first-class `gateway` restart tool with a continuation message
   - manual shell operation: `openclaw gateway restart --safe`
6. Verify `openclaw gateway health` and `openclaw gateway status`.
7. Read back changed values with `openclaw config get`.
8. Report backup path, exact changed fields, validation, restart/health/status result, and final effective values.

## Tier Mapping

Use these exact field values unless the boss asks for custom tuning:

| Tier | `enabled` | `queryMode` | `promptStyle` | Other defaults |
|---|---:|---|---|---|
| 关闭档 / Off | `false` | keep current | keep current | no automatic injection |
| 极弱档 / Minimal | `true` | `message` | `preference-only` | `timeoutMs: 5000`, `maxSummaryChars: 160` |
| 弱档 / Weak | `true` | `message` | `precision-heavy` | `timeoutMs: 5000`, `maxSummaryChars: 180` |
| 中等偏保守档 / Balanced-Conservative | `true` | `message` | `balanced` | `timeoutMs: 8000`, `maxSummaryChars: 220` |
| 标准中档 / Balanced | `true` | `recent` | `balanced` | `timeoutMs: 15000`, `maxSummaryChars: 220`, `recentUserTurns: 1`, `recentAssistantTurns: 1` |
| 中强档 / Strong | `true` | `recent` | `contextual` | `timeoutMs: 15000`, `maxSummaryChars: 280`, `recentUserTurns: 2`, `recentAssistantTurns: 1` |
| 强档 / Aggressive | `true` | `full` | `recall-heavy` | `timeoutMs: 20000`, `maxSummaryChars: 360` |
| 严格档 / Strict | `true` | `recent` | `strict` | `timeoutMs: 12000`, `maxSummaryChars: 180`, `recentUserTurns: 1`, `recentAssistantTurns: 0` |

Keep `allowedChatTypes`, `logging`, `thinking`, model settings, allow/deny lists, and memory tools unchanged unless the boss explicitly asks.

## References

- Tier details: `references/tiers.md`
- Config restart/verification: `references/restart-workaround.md`
- Official Active Memory docs: `~/AppData/Roaming/npm/node_modules/openclaw/docs/concepts/active-memory.md`
