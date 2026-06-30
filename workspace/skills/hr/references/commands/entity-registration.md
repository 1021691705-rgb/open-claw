# Command 6. Entity Registration

### Inputs

Accept structured objects for:
- `Agent`;
- `WeComAccount`;
- `WeComDirect`;
- `WeComGroup`;
- `Session`;
- policy bindings.

### Evidence Levels

| Level | Meaning | Routing Use |
|-------|---------|-------------|
| `verified` | checked against trusted runtime/config/session/tool state | safe to use |
| `active` | recently observed from trusted tool/runtime state | safe if source is trusted |
| `candidate` | reported by agent/user or imported from unverified data | verify before use |
| `stale` | old or contradicted | do not use without revalidation |

### Suggested IDs

```text
agent_<agentId>
wca_<accountId>
wcd_<userId>
wcg_<groupId-or-slug>
sess_<agentId>_<scope-or-suffix>
policy_<policy-name>
```

### Suggested Relations

Use relation direction that matches the ontology schema:

```text
agent_<id> uses_account wca_<accountId>
agent_<id> communicates_with wcd_<userId>
agent_<id> communicates_with wcg_<groupId>
agent_<id> has_session sess_<...>
wcd_<userId> targets_direct sess_<...>
wcg_<groupId> targets_group sess_<...>
agent_<id> governed_by policy_<policy-name>
```

Do not reverse `targets_direct` or `targets_group`: direct/group entities target sessions, not the other way around.

### Minimal Ontology Example

Example input:
```json
{
  "agentId": "example-agent",
  "wecomAccountId": "example-agent",
  "directUserId": "<trusted-user-id>",
  "directSessionKey": "agent:example-agent:direct:<user-or-scope>",
  "evidence": "verified"
}
```

Expected entities:
```text
agent_example-agent
wca_example-agent
wcd_<trusted-user-id>
sess_example-agent_direct_<user-or-scope>
policy_config_change_loop
policy_file_storage_rules
policy_memory_separation
policy_agent_delegation_reporting
policy_workspace_config_redlines
```

Expected relations:
```text
agent_example-agent uses_account wca_example-agent
agent_example-agent communicates_with wcd_<trusted-user-id>
agent_example-agent has_session sess_example-agent_direct_<user-or-scope>
wcd_<trusted-user-id> targets_direct sess_example-agent_direct_<user-or-scope>
agent_example-agent governed_by policy_config_change_loop
agent_example-agent governed_by policy_file_storage_rules
agent_example-agent governed_by policy_memory_separation
agent_example-agent governed_by policy_agent_delegation_reporting
agent_example-agent governed_by policy_workspace_config_redlines
```

Validation checks:
- relation names exist in schema;
- relation source/target entity types match schema direction;
- every routing fact has evidence level;
- candidate facts are not treated as verified delivery;
- graph validation passes when the ontology tool supports validation.

### Procedure

1. Read `agent-delegation-and-reporting.md` and `memory-separation-rules.md`.
2. Classify each submitted fact by evidence level.
3. Use trusted config/runtime/session/tool state where possible.
4. Write ontology entities/relations only when the task authorizes ontology mutation.
5. Do not modify config unless explicitly requested.
6. Report created/updated entities, relations, evidence levels, missing fields, and whether config was untouched.
