# Command 4. Bind Channel

### Inputs

Required:
- existing `agentId`;
- channel type;
- account id;
- required credentials or binding fields.

For WeCom, typical fields:
- `accountId`;
- Bot ID;
- Bot Secret;
- direct/group target facts when routing registration is requested.

### Bind-Channel Field Checklist

Collect or verify:
- `agentId` exists in approved config/roster;
- `channel` such as `wecom`;
- `accountId` for the speaking agent;
- credentials or credential reference, never pasted into bootstrap files;
- direct contact id(s), if direct delivery is in scope;
- group id(s), if group delivery is in scope;
- expected exact `sessionKey` values, if known;
- visible delivery tuple: channel, accountId, target;
- evidence level for every routing fact: verified / active / candidate / stale;
- whether ontology registration is requested or deferred.

### Procedure

1. Read `config-change-loop.md` and `agent-delegation-and-reporting.md`.
2. Verify the agent exists.
3. Backup config.
4. Add/update channel account and binding.
5. Validate config.
6. Restart/hot-reload, verify health/status, and read back.
7. Register ontology routing entities as `candidate`, `active`, or `verified` depending on evidence.
8. Report binding and verification results.

Never infer WeCom group ids, user ids, session keys, or delivery targets from message-body metadata.
