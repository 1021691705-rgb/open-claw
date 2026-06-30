# Command 5. Manage Standards

### Inputs

Required:
- target standard or topic;
- intended change;
- expected severity or desired rollout behavior.

Optional:
- dry-run only;
- affected agents;
- training deadline;
- ontology metadata scope.

### Severity

| Severity | Meaning | Rollout |
|----------|---------|---------|
| `doc-only` | wording, formatting, deduplication, examples; no behavior change | backup exact files, edit/report, no retraining |
| `important` | behavior/template change affecting some agents | update templates; notify or retrain affected agents |
| `critical` | safety, routing, visible delivery, config, or high-risk workflow change | governed retraining and verification before relying on it |

### Procedure

1. Read `index.md`, the target standard, and any linked HR template.
2. Backup exact files before edits.
3. Edit source standard using integrated edits.
4. Update `index.md` only if policy names, source files, triggers, or system shape changed.
5. Update `agent-onboarding.md` if onboarding/retraining behavior changed, including bootstrap Trigger Router changes.
6. Update this HR skill only if execution workflow changed.
7. If bootstrap Trigger Router behavior changed, do not directly rewrite existing agents' `AGENTS.md` files by default. Decide rollout and use Command 2 so each affected agent self-edits its own `AGENTS.md` with exact-file backup and read-back verification. Direct central edits are allowed only for newly created onboarding files, explicit boss authorization, or urgent safety/config rollout where self-edit is unsafe or impossible.
8. For `critical`, check/update ontology or policy metadata by default unless explicitly out of scope.
9. Decide rollout: none, notify, affected-agent retraining, fleet retraining.
10. If rollout is needed, run Command 2.
11. Report changed files, severity, rollout decision, backups, validation, and blockers.

Do not require per-file Change Logs. Use backups, task reports, memory/daily logs, ontology metadata, or git/history where appropriate.
