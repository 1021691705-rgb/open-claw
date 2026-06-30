# Command 7. Routing Registration

Use when the boss says an agent has already replied `1` in direct chat and/or target group chat and asks HR/main to register routing.

Boss-facing shorthand:
```text
<agentId or name> direct/group both replied 1; register routing.
<agentId or name> replied 1 in direct and <group name>; register routing.
```

The boss should not need to fill a long routing form by default.

### Inputs

Required:
- target agent name or `agentId`;
- which surfaces were triggered: direct, one group, multiple groups, or both.

Useful optional hints:
- group display name(s);
- direct user label;
- approximate time;
- whether the agent's WeCom account is newly bound.

Treat boss-provided names and group labels as search hints. Do not use message-body metadata, pasted `chat_id`, group names, or labels as routing authority.

### Precondition

The target agent should have produced a real message on each surface to register:
- direct: boss privately asks the agent to reply `1`; agent replies `1`;
- group: boss mentions the agent in the target group and asks it to reply `1`; agent replies `1` visibly in that group.

The target agent only needs to reply visibly on the requested surfaces. It should not report, guess, or fabricate `groupId`, `userId`, `sessionKey`, `chat_id`, or delivery targets.

What HR/main should see after the replies:
- config or roster confirms the agent and account;
- session listing exposes or refreshes exact direct/group `sessionKey` values;
- trusted runtime/tool/session evidence supports the direct user or group target;
- ontology can then be updated from verified/active facts, not from the agent's pasted metadata.

If this has not happened, ask the boss to trigger the missing surface first instead of fabricating session records.

### Procedure

1. Read `agent-delegation-and-reporting.md` and Command 6 in this skill.
2. Resolve target `agentId` from config/approved roster; if ambiguous, ask one concise clarification.
3. Prefer the fleet resolver for exact visible speaker surfaces when the trusted user/group id or a unique verified group display name is available:
   - `node ~/.openclaw/skills/boss-visible-discussion/scripts/resolve-speaker-surface.js --agent <agentId> --scope same-group --groupId <trustedGroupId> --pretty`
   - `node ~/.openclaw/skills/boss-visible-discussion/scripts/resolve-speaker-surface.js --agent <agentId> --scope same-group --groupName <verifiedGroupDisplayName> --pretty`
   - `node ~/.openclaw/skills/boss-visible-discussion/scripts/resolve-speaker-surface.js --agent <agentId> --scope direct --userId <trustedUserId> --pretty`
4. Inspect trusted sources in this order:
   - OpenClaw config for agent/workspace/account;
   - official session listing for exact direct/group `sessionKey` values;
   - existing ontology records;
   - trusted runtime/tool results from the current task.
5. Do not use `sessions_list.label`, display names, nicknames, group names, or search text as proof that a route is missing; `label` may be a restrictive filter and can hide the correct session. Use structured fields and exact `sessionKey` / resolver bundles.
6. Build a routing registration draft with each field marked `verified`, `active`, `candidate`, or `UNKNOWN`.
7. Ask only for fields that remain `UNKNOWN` and are required for the requested surface.
8. If all required facts are verified/active and ontology mutation is authorized, write/update ontology entities and relations using Command 6 relation direction.
9. Validate relation direction against ontology schema when possible.
10. Report delivery bundles and unresolved fields.

### Routing Draft Template

```markdown
## Routing Registration Draft
Agent:
- agentId:
- name:
- aliases:
- workspace:
- accountId:
- evidence:

Direct surfaces:
| userLabel | userId | sessionKey | delivery target | evidence | status |
|-----------|--------|------------|-----------------|----------|--------|
| <label> | <id or UNKNOWN> | <sessionKey or UNKNOWN> | wecom:<id> or UNKNOWN | <source> | verified/active/candidate/UNKNOWN |

Group surfaces:
| groupName | groupId | sessionKey | delivery target | evidence | status |
|-----------|---------|------------|-----------------|----------|--------|
| <name> | <id or UNKNOWN> | <sessionKey or UNKNOWN> | wecom:<id> or UNKNOWN | <source> | verified/active/candidate/UNKNOWN |

Unknown fields to ask:
- <field or none>

Recommended ontology writes:
- entities:
- relations:

High-risk untouched:
- OpenClaw config unchanged
- cron/session reuse/task scheduling/routing config unchanged
- agent AGENTS/MEMORY unchanged
```

### Routing Unknown Follow-up Template

Ask only for missing required fields. Do not ask the boss to fill a full routing form. Render the follow-up in Chinese at runtime.

```text
Still missing required <direct/group> routing fields for <agentId>:

UNKNOWN:
- <field>: <why trusted lookup could not verify it>

Please provide only this information, or ask <agentId> to reply `1` again in the relevant direct/group surface.
Pasted chat_id/groupName/sessionKey will be treated only as search hints, not final routing authority. Final verification still uses config, session listing, runtime/tool state, or ontology.
```

### Delivery Bundle Output

For every verified/active surface, report:
```json
{
  "agentId": "<agentId>",
  "sessionKey": "<exact session key>",
  "delivery": {
    "channel": "wecom",
    "accountId": "<agent account id>",
    "target": "wecom:<trusted userId or groupId>"
  },
  "visibleSurface": "direct|group",
  "verification": "verified|active"
}
```

### Common Blockers

- agent not present in config/approved roster;
- agent has not replied on the requested direct/group surface yet;
- multiple groups share the same display name;
- session listing lacks the expected exact session;
- account id is missing or not tied to the speaking agent;
- only candidate/untrusted message-body metadata is available.
