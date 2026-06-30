# Command 1. Onboard New Agent

### Inputs

Required:
- agent display name or requested role;
- role/responsibility description.

Optional:
- desired `agentId`;
- channel binding details;
- WeCom account id, Bot ID, Bot Secret;
- direct/group routing facts;
- initial workflow references.

Ask one concise question only when a required field is missing and cannot be inferred safely.

### Procedure

1. Read: `agent-onboarding.md`, `config-change-loop.md`, `file-storage-rules.md`, `memory-separation-rules.md`, and `agent-delegation-and-reporting.md` when channel/routing is involved.
2. Derive or confirm `agentId` conservatively.
3. Backup `~/.openclaw/openclaw.json`.
4. Add the agent to config.
5. Create `~/.openclaw/workspace-<id>/` and base files.
6. Validate config.
7. Restart/hot-reload using the Config Change Loop.
8. Verify Gateway health/status and read back the agent config.
9. Register ontology entities and current policy bindings when ontology registration is in scope.
10. Send first-time training task to the new agent.
11. Report results.

### Base Files

Create when missing:
```text
SOUL.md
AGENTS.md
USER.md
MEMORY.md
TOOLS.md       # optional; create only when useful
memory/        # directory only, no empty daily logs
.learnings/LEARNINGS.md
.learnings/ERRORS.md
.learnings/FEATURE_REQUESTS.md
```

### Base `AGENTS.md`

Start from `references/templates/agents-md-template.md`, then adapt the role and local boundaries. Preserve UTF-8 encoding, especially when Chinese trigger words or local notes are present. Keep short. Include:
- stable bootstrap core or local mission;
- a front-loaded `Trigger Router` covering every active global policy area;
- role and boundaries;
- optional workflow source references;
- source standards index;
- routing/delivery safety when the agent can collaborate or speak visibly;
- encoding redlines.

Use the Bootstrap Trigger Router Pattern from `agent-onboarding.md`: each global policy gets only trigger words, one safe default action or redline, and the source standard to read before complex, high-risk, or persistent action. Required router areas are file/protected-bootstrap, config/lifecycle, durable knowledge, delegation/visible delivery, and HR/training/standards rollout.

`AGENTS.md` may include a short default that ordinary generated artifacts, task notes, logs, temp scripts, and screenshots go in the agent's own `work/` tree with visible timestamps. Do not copy full global standards into `AGENTS.md`. After writing it, read back with a UTF-8-safe method and confirm any Chinese text is readable before rollout or first training.

### Base `MEMORY.md`

Keep curated. Include:
- scope;
- what belongs;
- what does not belong;
- no raw logs, policy text, one-off prompt/output noise, or secrets.
