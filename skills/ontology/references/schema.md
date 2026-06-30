# Ontology Schema Reference

This skill uses the live schema at `~/.openclaw/shared/ontology/schema.yaml`.

## Core entity types

### Agent
Required: `name`, `scope`

Suggested properties:
- `id`
- `role`
- `workspace`
- `status`
- `scope`: `global` | `personal`

### Person
Required: `name`

### Organization
Required: `name`

### Project
Required: `name`, `status`

Status values:
- `planning`
- `active`
- `paused`
- `completed`
- `archived`

### Task
Required: `title`, `status`

Status values:
- `open`
- `in_progress`
- `blocked`
- `done`
- `cancelled`

### Event
Required: `title`, `start`

Rule: if `end` exists, it must be greater than or equal to `start`.

### Location
Required: `name`

### Document
Required: `title`

Suggested properties:
- `path`
- `url`
- `summary`
- `scope`: `global` | `agent`
- `status`: `draft` | `active` | `archived`

### Note
Required: `content`

### Policy
Required: `scope`, `rule`, `enforcement`

Enforcement values:
- `mandatory`
- `recommended`
- `optional`

### Action
Required: `type`, `target`, `timestamp`

### Account
Required: `service`, `username`

### WeComAccount
Required: `accountId`

Suggested properties:
- `botId`
- `enabled`
- `agentId`

### WeComDirect
Required: `userId`

Suggested properties:
- `displayName`
- `accountId`

### WeComGroup
Required: `groupId`

Suggested properties:
- `displayName`
- `accountId`

### Session
Required: `sessionKey`, `channel`, `kind`

Suggested properties:
- `agentId`
- `targetId`
- `chatType`
- `status`

### Device
Required: `name`, `type`

### Credential
Required: `service`, `secret_ref`

Forbidden properties:
- `password`
- `secret`
- `token`
- `api_key`
- `key`

## Core relations

- `governed_by`: Agent -> Policy
- `has_document`: Agent|Project -> Document
- `references`: Policy|Document|Note -> Document
- `owns_ontology`: Agent -> Project
- `can_read`: Agent -> Project|Document|Policy
- `can_write`: Agent -> Project|Document
- `has_task`: Project -> Task
- `assigned_to`: Task -> Agent|Person
- `uses_account`: Agent -> WeComAccount|Account
- `communicates_with`: Agent -> WeComDirect
- `targets_group`: Agent|Session -> WeComGroup
- `targets_direct`: Session -> WeComDirect
- `has_session`: Agent -> Session
- `blocks`: Task -> Task (acyclic)
- `part_of`: Task -> Project|Event

Keep this reference aligned with the live schema.
