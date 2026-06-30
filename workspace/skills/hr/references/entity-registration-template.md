# Entity Registration Template

Use this template when collecting ontology/session/routing facts for a new or existing agent. Fill it with deployment-local values, then ask HR/main to verify evidence and register the facts.

Do not commit real user ids, group ids, bot secrets, access tokens, or private session keys to reusable skill/template files. Use placeholders in examples.

---

## Basic Information

| Field | Value |
|------|------|
| Agent display name | |
| Agent ID, lowercase with no spaces | |
| Role / responsibility | |

---

## Channel Information: WeCom

| Field | Value |
|------|------|
| Account ID, usually aligned with Agent ID, e.g. `<agent-id>` | |
| Bot ID or credential reference | |
| Bot Secret | Do not paste into reusable templates; use a configured secret reference when possible |

---

## Direct Surfaces

Add one row per direct surface.

| # | trusted userId | exact sessionKey | evidence level | note |
|---|---------------|------------------|----------------|------|
| 1 | `<trusted-user-id>` | `agent:<agent-id>:direct:<user-or-scope>` | `verified|active|candidate|stale` | |
| 2 | | | | |

Generated delivery tuple:
```json
{
  "channel": "wecom",
  "accountId": "<agent-account-id>",
  "target": "wecom:<trusted-user-id>"
}
```

---

## Group Surfaces

Add one row per group surface.

| # | trusted groupId | optional verified displayName | exact sessionKey | evidence level | note |
|---|-----------------|-------------------------------|------------------|----------------|------|
| 1 | `<trusted-group-id>` | `<group-display-name>` | `agent:<agent-id>:wecom:group:<trusted-group-id-or-suffix>` | `verified|active|candidate|stale` | |
| 2 | | | | | |

Generated delivery tuple:
```json
{
  "channel": "wecom",
  "accountId": "<agent-account-id>",
  "target": "wecom:<trusted-group-id>"
}
```

---

## Existing Sessions

| # | sessionKey | type: direct/group/main | related userId/groupId | evidence level |
|---|------------|-------------------------|------------------------|----------------|
| 1 | `agent:<agent-id>:direct:<user-or-scope>` | direct | `<trusted-user-id>` | verified |
| 2 | `agent:<agent-id>:wecom:group:<trusted-group-id-or-suffix>` | group | `<trusted-group-id>` | verified |

---

## Placeholder Example

```text
Agent display name: <Agent Display Name>
Agent ID: example-agent
Role: <short role description>

WeCom Account ID: example-agent
Bot ID: <configured-secret-ref-or-bot-id>

Direct:
- userId: <trusted-user-id>
- sessionKey: agent:example-agent:direct:<user-or-scope>
- evidence: verified

Group:
- groupId: <trusted-group-id>
- displayName: <verified-group-display-name>
- sessionKey: agent:example-agent:wecom:group:<trusted-group-id-or-suffix>
- evidence: verified
```

---

## Expected Ontology Records

Entities:
- `agent_<agent-id>`: agent entity
- `wca_<accountId>`: WeCom account entity
- `wcd_<trusted-user-id>`: direct target entity
- `wcg_<trusted-group-id>`: group target entity
- `sess_<agent-id>_<scope-or-suffix>`: session entity
- `policy_<policy-name>`: governance policy entity

Relations:
- `agent_<id> uses_account wca_<accountId>`
- `agent_<id> communicates_with wcd_<trusted-user-id>`
- `agent_<id> communicates_with wcg_<trusted-group-id>`
- `agent_<id> has_session sess_<...>`
- `wcd_<trusted-user-id> targets_direct sess_<...>`
- `wcg_<trusted-group-id> targets_group sess_<...>`
- `agent_<id> governed_by policy_<policy-name>`

Do not reverse `targets_direct` or `targets_group`: direct/group entities target sessions, not the other way around.

---

Template version: 2026-06-20
