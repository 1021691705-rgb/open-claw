# Dry-Run Output Template

Use this when the boss asks to test, simulate, review, or plan without writing files.

```markdown
## Dry Run
Command: <command>
Scope: <files/config/agents/ontology in scope>
Would read: <source standards and target files>
Would change: <files/entities/config fields, or none>
Would backup: <exact files, or none>
Authorization needed: <yes/no + why>
Risk level: doc-only / important / critical / destructive
Rollout: none / notify / affected retraining / fleet retraining
Verification if executed: <validation/read-back/training/ontology checks>
Out of scope and untouched: cron, session reuse, task scheduling, routing config, OpenClaw config, agent bootstrap, agent memory unless explicitly listed
Blockers: <missing inputs or none>
```
