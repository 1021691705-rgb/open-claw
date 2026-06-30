---
name: ontology
description: Maintain a shared typed knowledge graph for agents, people, projects, tasks, policies, and documents. Use when creating or querying entities, linking related objects, checking dependencies, or registering durable structured state that should outlive one chat.
---

# Ontology

Use the shared ontology store, not per-skill local state.

## Canonical data location

- Graph: `~/.openclaw/shared/ontology/graph.jsonl`
- Schema: `~/.openclaw/shared/ontology/schema.yaml`

The skill directory contains instructions, scripts, and references only.

## Operating rules

- Append operations to `graph.jsonl`; do not rewrite history unless doing a deliberate reset or migration.
- Keep the live schema and the references aligned.
- Never store raw secrets in ontology. Store references or ids only.
- For a clean reinstall, back up old graph data first, then start with an empty shared graph and re-register entities intentionally.

## CLI

Run:

```bash
node scripts/ontology.js <command>
```

Available commands:
- `create`
- `get`
- `query`
- `list`
- `update`
- `delete`
- `relate`
- `related`
- `validate`
- `schema-append`

See `references/schema.md` for the live type conventions and `references/queries.md` for query patterns.
