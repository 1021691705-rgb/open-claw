# Policy Map

Use this file to map a changed source document to the corresponding ontology policy and rollout behavior.

## Formal Standards

| Source document | Policy id | Default severity if behavior changes | Rollout target |
|---|---|---:|---|
| `~/.openclaw/workspace/skills/hr/references/global-standards/config-change-loop.md` | `policy_config_change_loop` | critical | all active agents |
| `~/.openclaw/workspace/skills/hr/references/global-standards/file-storage-rules.md` | `policy_file_storage_rules` | important | all active agents |
| `~/.openclaw/workspace/skills/hr/references/global-standards/file-storage-rules.md` Section 8 | `policy_workspace_config_redlines` | critical | all agents before editing bootstrap/config-like workspace files |
| `~/.openclaw/workspace/skills/hr/references/global-standards/memory-separation-rules.md` | `policy_memory_separation` | important | main + any agent that writes memory, ontology, standards, or skill knowledge |
| `~/.openclaw/workspace/skills/hr/references/global-standards/agent-delegation-and-reporting.md` | `policy_agent_delegation_reporting` | important | all agents that delegate work or report results |
| `~/.openclaw/workspace/skills/hr/references/global-standards/agent-onboarding.md` | training template, not a policy by itself | important | HR skill + all newly onboarded agents; all active agents when bootstrap Trigger Router behavior changes |

## Interpretation Rules

### Source document first
If a source document changes, use the document as the source of truth. Ontology should store only structured metadata about the change and rollout.

### Training template is downstream
If `agent-onboarding.md` changes only because it needs to match existing source docs, do not treat that alone as a new policy change. It is usually a synchronization edit.

### Default template sync rule
If a formal standard in the Global Standards Index is added, removed, renumbered, or changed in a way that affects onboarding/retraining content, default to synchronizing `agent-onboarding.md` in the same change set.

### Bootstrap Trigger Router Changes
If `AGENTS.md` high-hit trigger routing changes, treat it as an onboarding/retraining behavior change. Update `agent-onboarding.md`, the HR skill workflow text when needed, and existing active agents' `AGENTS.md` files through governed rollout with backups and read-back verification.

### Workspace Config Redlines shares a source document
`policy_workspace_config_redlines` is a separate security policy even though its source is `file-storage-rules.md` Section 8. If Section 8 changes, evaluate rollout separately from ordinary file placement changes because it affects secret-handling behavior and bootstrap-file edits.

