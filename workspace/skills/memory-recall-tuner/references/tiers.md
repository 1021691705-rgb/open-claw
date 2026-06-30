# Memory Recall Tier Details

These tiers tune automatic recall from the `active-memory` plugin. They assume the current mainline memory slot is `memory-core`, where Active Memory calls `memory_search` and `memory_get`.

Do not use old `memory-lancedb.autoRecall` as the default model. Only discuss LanceDB when the live config says `plugins.slots.memory = "memory-lancedb"`.

## Quick Comparison

| 档位 | English | enabled | queryMode | promptStyle | 适合场景 | 风险 |
|---|---|---:|---|---|---|---|
| 关闭档 | Off | false | - | - | 调试、追求最干净 prompt | 完全没有自动记忆上下文 |
| 极弱档 | Minimal | true | message | preference-only | 只想记住偏好、习惯、口味 | 项目背景和历史决策很少自动出现 |
| 弱档 | Weak | true | message | precision-heavy | 怕噪声、怕旧记忆干扰 | 可能漏掉有用记忆 |
| 中等偏保守档 | Balanced-Conservative | true | message | balanced | 低延迟、只看当前消息 | 对追问和上下文连续性较弱 |
| 标准中档 | Balanced | true | recent | balanced | 日常推荐档 | 偶尔带出边缘相关记忆 |
| 中强档 | Strong | true | recent | contextual | 长期协作、连续任务 | 更可能带出宽泛相关内容 |
| 强档 | Aggressive | true | full | recall-heavy | 尽量保留上下文和历史 | 最容易噪声、变慢、带出旧内容 |
| 严格档 | Strict | true | recent | strict | 有记忆但要强约束 | 可能显得保守、不够主动 |

## Tier Definitions

### 关闭档 / Off

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: { enabled: false }
      }
    }
  }
}
```

Behavior: Active Memory stays globally installed but does not inject automatic recall context.

Use when: debugging prompt pollution, reproducing deterministic behavior, or temporarily disabling personalization.

### 极弱档 / Minimal

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "message",
          promptStyle: "preference-only",
          timeoutMs: 5000,
          maxSummaryChars: 160
        }
      }
    }
  }
}
```

Behavior: Only the latest user message is sent to the recall sub-agent, and it should mostly surface stable preferences, habits, and recurring personal facts.

Use when: you want personalization without project-history recall.

### 弱档 / Weak

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "message",
          promptStyle: "precision-heavy",
          timeoutMs: 5000,
          maxSummaryChars: 180
        }
      }
    }
  }
}
```

Behavior: Active Memory strongly prefers returning nothing unless the match is obvious.

Use when: memory noise is more harmful than missing context.

### 中等偏保守档 / Balanced-Conservative

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "message",
          promptStyle: "balanced",
          timeoutMs: 8000,
          maxSummaryChars: 220
        }
      }
    }
  }
}
```

Behavior: Balanced scoring, but only the latest user message is used as recall query context.

Use when: you want the current low-latency style with ordinary recall.

Current host note: this is closest to the current config (`queryMode: message`, `promptStyle: balanced`, `timeoutMs: 8000`, `maxSummaryChars: 220`).

### 标准中档 / Balanced

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "recent",
          promptStyle: "balanced",
          timeoutMs: 15000,
          maxSummaryChars: 220,
          recentUserTurns: 1,
          recentAssistantTurns: 1
        }
      }
    }
  }
}
```

Behavior: Active Memory sees the latest message plus a small recent conversation tail.

Use when: you want the normal recommended balance for daily use.

### 中强档 / Strong

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "recent",
          promptStyle: "contextual",
          timeoutMs: 15000,
          maxSummaryChars: 280,
          recentUserTurns: 2,
          recentAssistantTurns: 1
        }
      }
    }
  }
}
```

Behavior: Recall is more continuity-friendly and can use a slightly wider recent context.

Use when: multi-turn work benefits from memory of preferences, previous decisions, and current project context.

### 强档 / Aggressive

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "full",
          promptStyle: "recall-heavy",
          timeoutMs: 20000,
          maxSummaryChars: 360
        }
      }
    }
  }
}
```

Behavior: Active Memory sees the full conversation and is more willing to surface soft matches.

Use when: maximum continuity matters more than latency and noise control.

Trade-off: this is the noisiest and slowest tier.

### 严格档 / Strict

Patch:

```json5
{
  plugins: {
    entries: {
      "active-memory": {
        config: {
          enabled: true,
          queryMode: "recent",
          promptStyle: "strict",
          timeoutMs: 12000,
          maxSummaryChars: 180,
          recentUserTurns: 1,
          recentAssistantTurns: 0
        }
      }
    }
  }
}
```

Behavior: Active Memory may use recent context, but applies stricter relevance criteria.

Use when: you want memory available with strong guardrails against irrelevant insertion.

## Selection Guide

| Situation | Recommended tier |
|---|---|
| Boss says "我记不住档位，给我看表" | Show the full table; do not change config |
| First-time unsure | 标准中档 / Balanced |
| Current low-latency behavior | 中等偏保守档 / Balanced-Conservative |
| Memory noise complaint | 弱档 / Weak or 严格档 / Strict |
| Only user preferences should surface | 极弱档 / Minimal |
| Long-running project continuity | 中强档 / Strong |
| Maximum context preservation | 强档 / Aggressive |
| Clean debugging | 关闭档 / Off |

## Fields To Leave Alone

Unless explicitly requested, preserve:

- `allowedChatTypes`
- `allowedChatIds`
- `deniedChatIds`
- `agents`
- `model` and `modelFallback`
- `toolsAllow`
- `thinking`
- `logging`
- `persistTranscripts`
- `promptAppend` and `promptOverride`

