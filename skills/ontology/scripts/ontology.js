#!/usr/bin/env node

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const OPENCLAW_HOME = path.join(os.homedir(), '.openclaw');
const DEFAULT_DATA_DIR = process.env.OPENCLAW_ONTOLOGY_DIR || path.join(OPENCLAW_HOME, 'shared', 'ontology');
const DEFAULT_GRAPH_PATH = process.env.OPENCLAW_ONTOLOGY_GRAPH || path.join(DEFAULT_DATA_DIR, 'graph.jsonl');
const DEFAULT_SCHEMA_PATH = process.env.OPENCLAW_ONTOLOGY_SCHEMA || path.join(DEFAULT_DATA_DIR, 'schema.yaml');

function nowIso() {
  return new Date().toISOString();
}

function resolvePath(input, { mustExist = false, label = 'path' } = {}) {
  if (!input || !String(input).trim()) {
    throw new Error(`Invalid ${label}: empty path`);
  }
  const expanded = String(input).replace(/^~(?=$|[\\/])/, os.homedir());
  const full = path.isAbsolute(expanded) ? path.resolve(expanded) : path.resolve(process.cwd(), expanded);
  if (mustExist && !fs.existsSync(full)) {
    throw new Error(`Invalid ${label}: file not found '${full}'`);
  }
  return full;
}

function ensureParent(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function readJsonFile(filePath, fallback = {}) {
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  const text = fs.readFileSync(filePath, 'utf8').trim();
  if (!text) {
    return fallback;
  }
  return JSON.parse(text);
}

function writeJsonFile(filePath, value) {
  ensureParent(filePath);
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function generateId(typeName) {
  const prefix = (typeName || 'ent').toLowerCase().slice(0, 4) || 'ent';
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function loadGraph(graphPath) {
  const entities = {};
  let relations = [];

  if (!fs.existsSync(graphPath)) {
    return { entities, relations };
  }

  const lines = fs.readFileSync(graphPath, 'utf8').split(/\r?\n/).filter(Boolean);
  for (const line of lines) {
    const record = JSON.parse(line);
    const op = record.op;

    if (op === 'create' && record.entity) {
      entities[record.entity.id] = record.entity;
    } else if (op === 'update' && entities[record.id]) {
      entities[record.id].properties = {
        ...(entities[record.id].properties || {}),
        ...(record.properties || {}),
      };
      entities[record.id].updated = record.timestamp || nowIso();
    } else if (op === 'delete') {
      delete entities[record.id];
    } else if (op === 'relate') {
      relations.push({
        from: record.from,
        rel: record.rel,
        to: record.to,
        properties: record.properties || {},
      });
    } else if (op === 'unrelate') {
      relations = relations.filter((relation) => !(
        relation.from === record.from &&
        relation.rel === record.rel &&
        relation.to === record.to
      ));
    }
  }

  return { entities, relations };
}

function appendOp(graphPath, record) {
  ensureParent(graphPath);
  fs.appendFileSync(graphPath, `${JSON.stringify(record)}\n`, 'utf8');
}

function loadSchema(schemaPath) {
  return readJsonFile(schemaPath, {});
}

function mergeSchema(base, incoming) {
  const output = Array.isArray(base) ? [...base] : { ...base };
  for (const [key, value] of Object.entries(incoming || {})) {
    if (Array.isArray(output[key]) && Array.isArray(value)) {
      output[key] = [...output[key], ...value.filter((item) => !output[key].includes(item))];
    } else if (isPlainObject(output[key]) && isPlainObject(value)) {
      output[key] = mergeSchema(output[key], value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function createEntity(typeName, properties, graphPath, entityId) {
  const timestamp = nowIso();
  const entity = {
    id: entityId || generateId(typeName),
    type: typeName,
    properties,
    created: timestamp,
    updated: timestamp,
  };
  appendOp(graphPath, { op: 'create', entity, timestamp });
  return entity;
}

function getEntity(entityId, graphPath) {
  const { entities } = loadGraph(graphPath);
  return entities[entityId] || null;
}

function queryEntities(typeName, where, graphPath) {
  const { entities } = loadGraph(graphPath);
  return Object.values(entities).filter((entity) => {
    if (typeName && entity.type !== typeName) {
      return false;
    }
    const props = entity.properties || {};
    return Object.entries(where).every(([key, value]) => props[key] === value);
  });
}

function listEntities(typeName, graphPath) {
  const { entities } = loadGraph(graphPath);
  return Object.values(entities).filter((entity) => !typeName || entity.type === typeName);
}

function updateEntity(entityId, properties, graphPath) {
  const { entities } = loadGraph(graphPath);
  if (!entities[entityId]) {
    return null;
  }
  const timestamp = nowIso();
  appendOp(graphPath, { op: 'update', id: entityId, properties, timestamp });
  return {
    ...entities[entityId],
    properties: {
      ...(entities[entityId].properties || {}),
      ...properties,
    },
    updated: timestamp,
  };
}

function deleteEntity(entityId, graphPath) {
  const { entities } = loadGraph(graphPath);
  if (!entities[entityId]) {
    return false;
  }
  appendOp(graphPath, { op: 'delete', id: entityId, timestamp: nowIso() });
  return true;
}

function createRelation(fromId, relType, toId, properties, graphPath) {
  const record = {
    op: 'relate',
    from: fromId,
    rel: relType,
    to: toId,
    properties,
    timestamp: nowIso(),
  };
  appendOp(graphPath, record);
  return record;
}

function getRelated(entityId, relType, graphPath, direction = 'outgoing') {
  const { entities, relations } = loadGraph(graphPath);
  const results = [];

  for (const relation of relations) {
    if (direction === 'outgoing' && relation.from === entityId) {
      if (!relType || relation.rel === relType) {
        const entity = entities[relation.to];
        if (entity) {
          results.push({ relation: relation.rel, entity });
        }
      }
    } else if (direction === 'incoming' && relation.to === entityId) {
      if (!relType || relation.rel === relType) {
        const entity = entities[relation.from];
        if (entity) {
          results.push({ relation: relation.rel, entity });
        }
      }
    } else if (direction === 'both' && (relation.from === entityId || relation.to === entityId)) {
      if (!relType || relation.rel === relType) {
        const otherId = relation.from === entityId ? relation.to : relation.from;
        const entity = entities[otherId];
        if (entity) {
          results.push({
            relation: relation.rel,
            direction: relation.from === entityId ? 'outgoing' : 'incoming',
            entity,
          });
        }
      }
    }
  }

  return results;
}

function validateGraph(graphPath, schemaPath) {
  const { entities, relations } = loadGraph(graphPath);
  const schema = loadSchema(schemaPath);
  const errors = [];

  const typeSchemas = schema.types || {};
  const relationSchemas = schema.relations || {};

  for (const [entityId, entity] of Object.entries(entities)) {
    const typeName = entity.type;
    const typeSchema = typeSchemas[typeName];
    if (!typeSchema) {
      errors.push(`${entityId}: unknown entity type '${typeName}'`);
      continue;
    }

    const props = entity.properties || {};

    for (const required of typeSchema.required || []) {
      if (!(required in props)) {
        errors.push(`${entityId}: missing required property '${required}'`);
      }
    }

    for (const forbidden of typeSchema.forbidden_properties || []) {
      if (forbidden in props) {
        errors.push(`${entityId}: contains forbidden property '${forbidden}'`);
      }
    }

    for (const [key, allowed] of Object.entries(typeSchema)) {
      if (!key.endsWith('_enum')) {
        continue;
      }
      const field = key.slice(0, -5);
      const value = props[field];
      if (value !== undefined && !allowed.includes(value)) {
        errors.push(`${entityId}: '${field}' must be one of ${JSON.stringify(allowed)}, got '${value}'`);
      }
    }

    for (const [field, rules] of Object.entries(typeSchema.properties || {})) {
      if (!(field in props) || !isPlainObject(rules)) {
        continue;
      }
      const value = props[field];
      if (Array.isArray(rules.enum) && !rules.enum.includes(value)) {
        errors.push(`${entityId}: '${field}' must be one of ${JSON.stringify(rules.enum)}, got '${value}'`);
      }
      if (rules.pattern && typeof value === 'string') {
        const regex = new RegExp(rules.pattern);
        if (!regex.test(value)) {
          errors.push(`${entityId}: '${field}' does not match pattern ${rules.pattern}`);
        }
      }
    }

    if (typeName === 'Event' && props.start && props.end) {
      const start = Date.parse(props.start);
      const end = Date.parse(props.end);
      if (Number.isNaN(start) || Number.isNaN(end)) {
        errors.push(`${entityId}: invalid datetime format in start/end`);
      } else if (end < start) {
        errors.push(`${entityId}: end must be greater than or equal to start`);
      }
    }
  }

  const relationIndex = {};
  for (const relation of relations) {
    if (!relationSchemas[relation.rel]) {
      errors.push(`${relation.rel}: relation type is not defined in schema`);
    }
    relationIndex[relation.rel] = relationIndex[relation.rel] || [];
    relationIndex[relation.rel].push(relation);
  }

  for (const [relType, relSchema] of Object.entries(relationSchemas)) {
    const rels = relationIndex[relType] || [];
    const fromCounts = {};
    const toCounts = {};
    const graph = {};

    for (const relation of rels) {
      const fromEntity = entities[relation.from];
      const toEntity = entities[relation.to];
      if (!fromEntity || !toEntity) {
        errors.push(`${relType}: relation references missing entity (${relation.from} -> ${relation.to})`);
        continue;
      }
      if (Array.isArray(relSchema.from_types) && relSchema.from_types.length && !relSchema.from_types.includes(fromEntity.type)) {
        errors.push(`${relType}: from entity ${relation.from} type ${fromEntity.type} not in ${JSON.stringify(relSchema.from_types)}`);
      }
      if (Array.isArray(relSchema.to_types) && relSchema.to_types.length && !relSchema.to_types.includes(toEntity.type)) {
        errors.push(`${relType}: to entity ${relation.to} type ${toEntity.type} not in ${JSON.stringify(relSchema.to_types)}`);
      }

      fromCounts[relation.from] = (fromCounts[relation.from] || 0) + 1;
      toCounts[relation.to] = (toCounts[relation.to] || 0) + 1;
      graph[relation.from] = graph[relation.from] || [];
      graph[relation.from].push(relation.to);
    }

    if (relSchema.cardinality === 'one_to_one' || relSchema.cardinality === 'many_to_one') {
      for (const [fromId, count] of Object.entries(fromCounts)) {
        if (count > 1) {
          errors.push(`${relType}: from entity ${fromId} violates cardinality ${relSchema.cardinality}`);
        }
      }
    }
    if (relSchema.cardinality === 'one_to_one' || relSchema.cardinality === 'one_to_many') {
      for (const [toId, count] of Object.entries(toCounts)) {
        if (count > 1) {
          errors.push(`${relType}: to entity ${toId} violates cardinality ${relSchema.cardinality}`);
        }
      }
    }

    if (relSchema.acyclic) {
      const visited = new Set();
      const stack = new Set();

      const hasCycle = (node) => {
        visited.add(node);
        stack.add(node);
        for (const next of graph[node] || []) {
          if (stack.has(next)) {
            return true;
          }
          if (!visited.has(next) && hasCycle(next)) {
            return true;
          }
        }
        stack.delete(node);
        return false;
      };

      for (const node of Object.keys(graph)) {
        if (!visited.has(node) && hasCycle(node)) {
          errors.push(`${relType}: cyclic dependency detected`);
          break;
        }
      }
    }
  }

  return [...new Set(errors)].sort();
}

function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (!command) {
    throw new Error('Missing command');
  }
  const options = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith('-')) {
      throw new Error(`Unexpected argument '${token}'`);
    }
    const next = rest[i + 1];
    if (!next || next.startsWith('-')) {
      throw new Error(`Missing value for '${token}'`);
    }
    options[token] = next;
    i += 1;
  }
  return { command, options };
}

function pick(options, ...names) {
  for (const name of names) {
    if (name in options) {
      return options[name];
    }
  }
  return undefined;
}

function parseJson(text, label) {
  try {
    return JSON.parse(text || '{}');
  } catch (error) {
    throw new Error(`Invalid ${label} JSON: ${error.message}`);
  }
}

function main() {
  const { command, options } = parseArgs(process.argv.slice(2));
  const graphPath = resolvePath(pick(options, '--graph', '-g') || DEFAULT_GRAPH_PATH, { label: 'graph path' });
  const schemaPath = resolvePath(pick(options, '--schema', '-s') || DEFAULT_SCHEMA_PATH, { label: 'schema path' });

  if (command === 'create') {
    const entity = createEntity(
      pick(options, '--type', '-t'),
      parseJson(pick(options, '--props', '-p') || '{}', 'props'),
      graphPath,
      pick(options, '--id')
    );
    console.log(JSON.stringify(entity, null, 2));
    return;
  }

  if (command === 'get') {
    const entity = getEntity(pick(options, '--id'), graphPath);
    console.log(entity ? JSON.stringify(entity, null, 2) : `Entity not found: ${pick(options, '--id')}`);
    return;
  }

  if (command === 'query') {
    const results = queryEntities(
      pick(options, '--type', '-t'),
      parseJson(pick(options, '--where', '-w') || '{}', 'where'),
      graphPath
    );
    console.log(JSON.stringify(results, null, 2));
    return;
  }

  if (command === 'list') {
    console.log(JSON.stringify(listEntities(pick(options, '--type', '-t'), graphPath), null, 2));
    return;
  }

  if (command === 'get') {
    const id = pick(options, '--id');
    const graph = loadGraph(graphPath);
    const entity = graph.entities[id] || null;
    if (!entity) {
      console.log(`Entity not found: ${id}`);
      process.exit(1);
    }
    console.log(JSON.stringify(entity, null, 2));
    return;
  }

  if (command === 'update') {
    const entity = updateEntity(
      pick(options, '--id'),
      parseJson(pick(options, '--props', '-p') || '{}', 'props'),
      graphPath
    );
    console.log(entity ? JSON.stringify(entity, null, 2) : `Entity not found: ${pick(options, '--id')}`);
    return;
  }

  if (command === 'delete') {
    const entityId = pick(options, '--id');
    console.log(deleteEntity(entityId, graphPath) ? `Deleted: ${entityId}` : `Entity not found: ${entityId}`);
    return;
  }

  if (command === 'relate') {
    const relation = createRelation(
      pick(options, '--from'),
      pick(options, '--rel', '-r'),
      pick(options, '--to'),
      parseJson(pick(options, '--props', '-p') || '{}', 'props'),
      graphPath
    );
    console.log(JSON.stringify(relation, null, 2));
    return;
  }

  if (command === 'related') {
    const results = getRelated(
      pick(options, '--id'),
      pick(options, '--rel', '-r'),
      graphPath,
      pick(options, '--dir', '-d') || 'outgoing'
    );
    console.log(JSON.stringify(results, null, 2));
    return;
  }

  if (command === 'validate') {
    const errors = validateGraph(graphPath, schemaPath);
    if (errors.length) {
      console.log('Validation errors:');
      for (const error of errors) {
        console.log(`  - ${error}`);
      }
    } else {
      console.log('Graph is valid.');
    }
    return;
  }

  if (command === 'schema-append') {
    const data = pick(options, '--data', '-d');
    const file = pick(options, '--file', '-f');
    if (!data && !file) {
      throw new Error('schema-append requires --data or --file');
    }
    const incoming = data
      ? parseJson(data, 'schema fragment')
      : readJsonFile(resolvePath(file, { mustExist: true, label: 'schema file' }), {});
    const merged = mergeSchema(loadSchema(schemaPath), incoming);
    writeJsonFile(schemaPath, merged);
    console.log(JSON.stringify(merged, null, 2));
    return;
  }

  throw new Error(`Unknown command '${command}'`);
}

try {
  main();
} catch (error) {
  console.error(error.message || String(error));
  process.exit(1);
}
