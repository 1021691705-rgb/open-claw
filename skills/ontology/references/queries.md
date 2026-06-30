# Query Reference

The ontology CLI defaults to the shared store:
- `~/.openclaw/shared/ontology/graph.jsonl`
- `~/.openclaw/shared/ontology/schema.yaml`

## Basic commands

```bash
node scripts/ontology.js list --type Agent
node scripts/ontology.js get --id agent_main
node scripts/ontology.js query --type Task --where '{"status":"open"}'
```

## Create and update

```bash
node scripts/ontology.js create --type Agent --id agent_main --props '{"name":"小秘","scope":"personal","status":"active"}'
node scripts/ontology.js update --id agent_main --props '{"status":"inactive"}'
```

## Relations

```bash
node scripts/ontology.js relate --from agent_main --rel governed_by --to policy_config_change_loop
node scripts/ontology.js related --id agent_main --rel governed_by
node scripts/ontology.js related --id policy_config_change_loop --rel governed_by --dir incoming
```

## Validation

```bash
node scripts/ontology.js validate
node scripts/ontology.js schema-append --data '{"types":{"Goal":{"required":["description"]}}}'
```

## Clean reinstall workflow

1. Back up the old graph and schema.
2. Start with an empty `graph.jsonl`.
3. Rebuild the live `schema.yaml`.
4. Re-register entities intentionally, then validate.
