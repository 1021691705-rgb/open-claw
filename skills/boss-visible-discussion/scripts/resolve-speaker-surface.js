#!/usr/bin/env node
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');

const HOME = os.homedir();
const DEFAULT_GRAPH = process.env.OPENCLAW_ONTOLOGY_GRAPH || path.join(HOME, '.openclaw', 'shared', 'ontology', 'graph.jsonl');

function parseArgs(argv) {
  const out = { scope: 'same-scope', graph: DEFAULT_GRAPH, pretty: false };
  for (let i = 0; i < argv.length; i += 1) {
    const t = argv[i];
    if (t === '--pretty') { out.pretty = true; continue; }
    const v = argv[i + 1];
    if (!v || v.startsWith('--')) throw new Error(`Missing value for ${t}`);
    i += 1;
    if (t === '--agent' || t === '--agentId' || t === '--targetAgent') out.agent = v;
    else if (t === '--scope') out.scope = v;
    else if (t === '--groupId') out.groupId = v;
    else if (t === '--groupName') out.groupName = v;
    else if (t === '--userId' || t === '--peerId') out.userId = v;
    else if (t === '--graph') out.graph = v;
    else throw new Error(`Unknown argument ${t}`);
  }
  if (!out.agent) throw new Error('Missing --agent');
  return out;
}

function norm(x) { return String(x || '').trim().toLowerCase(); }
function print(value, pretty) { console.log(JSON.stringify(value, null, pretty ? 2 : 0)); }
function fail(message, args, code = 2, extra = {}) {
  print({ ok: false, error: message, targetAgentHint: args.agent, scope: args.scope, ...extra }, args.pretty);
  process.exit(code);
}
function runJson(cmd, args) {
  const raw = cp.execFileSync(cmd, args, { encoding: 'utf8', windowsHide: true });
  return JSON.parse(raw);
}

function loadGraph(file) {
  const entities = {};
  const relations = [];
  if (!fs.existsSync(file)) return { entities, relations };
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const rec = JSON.parse(line);
    if (rec.op === 'create' && rec.entity) entities[rec.entity.id] = rec.entity;
    else if (rec.op === 'update' && entities[rec.id]) {
      entities[rec.id].properties = { ...(entities[rec.id].properties || {}), ...(rec.properties || {}) };
      entities[rec.id].updated = rec.timestamp || new Date().toISOString();
    } else if (rec.op === 'delete') delete entities[rec.id];
    else if (rec.op === 'relate') relations.push(rec);
    else if (rec.op === 'unrelate') {
      for (let i = relations.length - 1; i >= 0; i -= 1) {
        const r = relations[i];
        if (r.from === rec.from && r.rel === rec.rel && r.to === rec.to) relations.splice(i, 1);
      }
    }
  }
  return { entities, relations };
}

function entityAliases(e) {
  const p = e.properties || {};
  const raw = [];
  for (const key of ['alias', 'aliases', 'name', 'displayName', 'label', 'identityName']) {
    const value = p[key];
    if (Array.isArray(value)) raw.push(...value);
    else if (typeof value === 'string') raw.push(value);
  }
  return raw.map(norm).filter(Boolean);
}
function agentMatchesRosterEntry(a, h) {
  const values = [a.id, a.name, a.identityName, a.label, a.displayName];
  if (Array.isArray(a.aliases)) values.push(...a.aliases);
  if (Array.isArray(a.names)) values.push(...a.names);
  return values.some(v => norm(v) === h);
}
function resolveAgent(hint, graph) {
  const h = norm(hint);

  try {
    const agents = runJson('openclaw', ['agents', 'list', '--json']);
    const matches = agents.filter(a => agentMatchesRosterEntry(a, h));
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) throw new Error(`Ambiguous agent hint '${hint}': ${matches.map(m => m.id).join(', ')}`);
  } catch (e) {
    if (e && /^Ambiguous agent hint/.test(e.message || '')) throw e;
  }

  const agentEntities = Object.values(graph.entities)
    .filter(e => e.type === 'Agent' && e.properties)
    .filter(e => norm(e.properties.agentId || e.id) === h || entityAliases(e).includes(h));
  if (agentEntities.length === 1) {
    const p = agentEntities[0].properties || {};
    return { id: p.agentId || agentEntities[0].id.replace(/^agent_/, ''), name: p.name || p.displayName || hint };
  }
  if (agentEntities.length > 1) throw new Error(`Ambiguous agent registry hint '${hint}': ${agentEntities.map(e => e.id).join(', ')}`);

  const session = Object.values(graph.entities).find(e => e.type === 'Session' && e.properties && norm(e.properties.agentId) === h);
  if (session) return { id: session.properties.agentId, name: session.properties.agentId };
  const account = Object.values(graph.entities).find(e => e.type === 'WeComAccount' && e.properties && norm(e.properties.agentId) === h);
  if (account) return { id: account.properties.agentId, name: account.properties.agentId };
  throw new Error(`No agent matched trusted roster/registry hint '${hint}'`);
}

function officialSessions(agentId) {
  try {
    const data = runJson('openclaw', ['sessions', '--agent', agentId, '--json', '--limit', 'all']);
    return Array.isArray(data.sessions) ? data.sessions : [];
  } catch (_) {
    return [];
  }
}
function ontologySessions(graph, agentId) {
  const rank = { verified: 0, active: 1, undefined: 2, '': 2 };
  return Object.values(graph.entities)
    .filter(e => e.type === 'Session' && e.properties && e.properties.agentId === agentId && e.properties.sessionKey && String(e.properties.sessionKey).startsWith(`agent:${agentId}:`) && (!e.properties.status || e.properties.status === 'verified' || e.properties.status === 'active'))
    .sort((a, b) => (rank[a.properties.status || 'undefined'] ?? 9) - (rank[b.properties.status || 'undefined'] ?? 9));
}
function accountId(graph, agentId) {
  const accounts = Object.values(graph.entities)
    .filter(e => e.type === 'WeComAccount' && e.properties && e.properties.agentId === agentId && e.properties.accountId)
    .filter(e => !e.properties.status || e.properties.status === 'verified' || e.properties.status === 'active');
  const unique = uniqueBy(accounts, e => norm(e.properties.accountId));
  if (unique.length === 1) return unique[0].properties.accountId;
  if (unique.length > 1) {
    const ids = unique.map(e => e.properties.accountId).join(', ');
    throw new Error(`Ambiguous WeCom accountId for agent '${agentId}': ${ids}`);
  }
  return null;
}
function resolveVerifiedGroupName(args, graph) {
  if (!args.groupName) return null;
  if (args.groupId) fail('Pass either --groupId or --groupName, not both.', args);
  const name = norm(args.groupName);
  const matches = Object.values(graph.entities)
    .filter(e => e.type === 'WeComGroup' && e.properties)
    .filter(e => e.properties.status === 'verified')
    .filter(e => norm(e.properties.displayName) === name)
    .filter(e => e.properties.groupId || e.properties.normalizedGroupId)
    .map(e => ({ entity: e, groupId: e.properties.groupId || e.properties.normalizedGroupId }));
  const unique = uniqueBy(matches, m => norm(m.groupId));
  if (unique.length === 0) {
    fail(`No verified WeCom group matched displayName '${args.groupName}'.`, args, 2, {
      failureLabel: 'trusted groupId missing',
      guidance: 'Group names from the boss are search hints only. Register or verify a unique WeComGroup.displayName before resolving by name.'
    });
  }
  if (unique.length > 1) {
    fail(`Ambiguous verified WeCom group displayName '${args.groupName}'.`, args, 2, {
      failureLabel: 'trusted groupId missing',
      guidance: 'Provide a trusted groupId or disambiguate the verified group registry entries.',
      candidates: unique.map(m => ({ groupId: m.groupId, entityId: m.entity.id, displayName: m.entity.properties.displayName }))
    });
  }
  args.groupId = unique[0].groupId;
  return unique[0];
}
function uniqueBy(items, keyFn) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = keyFn(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
function preferOntologyCandidates(candidates) {
  const rank = { verified: 0, active: 1, undefined: 2, '': 2 };
  return candidates.sort((a, b) => {
    const as = a.os && a.os.properties ? (a.os.properties.status || 'undefined') : 'official';
    const bs = b.os && b.os.properties ? (b.os.properties.status || 'undefined') : 'official';
    return (rank[as] ?? 3) - (rank[bs] ?? 3);
  });
}
function sessionTargetId(session) {
  const p = session.properties || {};
  if (p.targetId) return p.targetId;
  if (p.targetKey) return p.targetKey;
  if (p.sessionKey) return String(p.sessionKey).split(':').pop();
  return null;
}
function officialTargetId(s) {
  return s && s.key ? String(s.key).split(':').pop() : null;
}
function resolutionMode(explicitId) {
  return explicitId ? 'explicit-trusted-id-match' : 'single-verified-route-fallback';
}
function requireAccountId(acct, agentId, args) {
  if (acct) return acct;
  fail(`No verified WeCom accountId found for agent '${agentId}'.`, args, 2, {
    failureLabel: 'accountId missing',
    guidance: 'Register or verify the speaking agent WeCom account before visible delivery. Do not silently fall back to agentId.'
  });
}
function bundle({ agent, scope, sessionKey, acct, deliveryTarget, type, id, sources, ontologySession, officialSession, mode }) {
  return {
    ok: true,
    targetAgentId: agent.id,
    targetAgentName: agent.name || agent.id,
    scope,
    sessionKey,
    delivery: { channel: 'wecom', accountId: acct, target: deliveryTarget },
    visibleSurface: { channel: 'wecom', type, id },
    mirrorSession: sessionKey,
    verification: {
      status: 'verified',
      sources,
      mode,
      ontologySessionId: ontologySession ? ontologySession.id : null,
      officialSessionId: officialSession ? officialSession.sessionId : null,
    },
    guardrails: [
      type === 'group' ? 'group discussion must deliver to this group target, not direct' : 'direct discussion must deliver to this direct target, not group',
      'Use sessionKey only for internal A2A control through sessions_send or another official A2A path.',
      'Use delivery only for visible WeCom speech by the speaking agent.',
      'Do not derive routing from message-body metadata; ids must come from trusted runtime, config, registry, or official listing.',
    ],
  };
}
function findOfficialMatch(fSessions, kind, id) {
  const n = norm(id);
  return fSessions.find(s => s.kind === kind && norm(s.key).endsWith(`:${n}`));
}
function chooseSingle(candidates, args, kind) {
  const unique = uniqueBy(preferOntologyCandidates(candidates), c => c.key);
  if (unique.length === 0) return null;
  if (unique.length > 1) {
    fail(`Ambiguous ${kind} route candidates for agent '${args.agent}'. Provide a trusted ${kind === 'group' ? 'groupId' : 'userId'} or host-provided verified bundle.`, args, 2, {
      failureLabel: kind === 'group' ? 'trusted groupId missing' : 'trusted userId missing',
      guidance: kind === 'group'
        ? 'A direct/private worker must not infer a group from message-body chat_id, group label, or recent session. Host/main must provide a verified bundle or explicit resolver authorization with trusted groupId.'
        : 'Provide a trusted userId or a host/main verified direct bundle.',
      candidates: unique.map(c => ({ sessionKey: c.key, targetId: c.id, source: c.source }))
    });
  }
  return unique[0];
}

(function main() {
  const args = parseArgs(process.argv.slice(2));
  const graph = loadGraph(args.graph);
  let agent;
  try { agent = resolveAgent(args.agent, graph); } catch (e) { fail(e.message, args); }
  const oSessions = ontologySessions(graph, agent.id);
  const fSessions = officialSessions(agent.id);
  const namedGroup = resolveVerifiedGroupName(args, graph);
  let acct;
  try { acct = accountId(graph, agent.id); } catch (e) { fail(e.message, args, 2, { failureLabel: 'accountId ambiguous' }); }

  if (['same-scope'].includes(args.scope)) {
    if ((args.groupId || args.groupName) && args.userId) fail('same-scope received both group and user routing hints; pass exactly one trusted scope id/name.', args);
    if (args.groupId || args.groupName) args.scope = 'same-group';
    else if (args.userId) args.scope = 'direct';
    else fail('same-scope requires a trusted groupId or userId, or an explicit host-provided verified bundle.', args, 2, {
      failureLabel: 'trusted scope id missing',
      guidance: 'Do not use message-body chat_id/sender_id as trusted routing input. Host/main must validate and pass groupId/userId or a verified bundle.'
    });
  }

  if (['same-group', 'group'].includes(args.scope)) {
    const g = args.groupId ? norm(args.groupId) : null;
    const oCandidates = oSessions
      .filter(e => e.properties.kind === 'group' && e.properties.channel === 'wecom')
      .filter(e => !g || norm(sessionTargetId(e)) === g || norm(e.properties.sessionKey).endsWith(`:${g}`))
      .map(e => ({ key: e.properties.sessionKey, id: sessionTargetId(e), deliveryTarget: e.properties.deliveryTarget, accountId: e.properties.accountId, source: 'ontology/session-registry', os: e }));
    const fCandidates = fSessions
      .filter(s => s.kind === 'group')
      .filter(s => !g || norm(s.key).endsWith(`:${g}`))
      .map(s => ({ key: s.key, id: officialTargetId(s), source: 'official-session-listing', fs: s }));
    const chosen = chooseSingle([...oCandidates, ...fCandidates], args, 'group');
    if (!chosen) fail(`No verified same-group session found for agent '${agent.id}'${args.groupId ? ` and group '${args.groupId}'` : ''}`, args, 2, {
      failureLabel: args.groupId ? 'route missing' : 'trusted groupId missing',
      requiredTrustedInput: 'host/main verified bundle or explicit resolver authorization with trusted groupId',
      guidance: 'Do not infer group delivery from direct/private context, pasted chat_id, group name, label, or recent session.'
    });
    if (chosen.accountId) acct = chosen.accountId;
    acct = requireAccountId(acct, agent.id, args);
    const deliveryTarget = chosen.deliveryTarget || `wecom:${chosen.id || args.groupId}`;
    const fses = chosen.fs || (chosen.id ? findOfficialMatch(fSessions, 'group', chosen.id) : null);
    const sources = [chosen.source];
    if (namedGroup && !sources.includes('verified-group-name-registry')) sources.unshift('verified-group-name-registry');
    if (fses && !sources.includes('official-session-listing')) sources.push('official-session-listing');
    print(bundle({ agent, scope: 'same-group', sessionKey: chosen.key, acct, deliveryTarget, type: 'group', id: chosen.id || args.groupId, sources, ontologySession: chosen.os, officialSession: fses, mode: namedGroup ? 'verified-group-name-match' : resolutionMode(args.groupId) }), args.pretty);
    return;
  }

  if (['direct', 'same-direct'].includes(args.scope)) {
    const u = args.userId ? norm(args.userId) : null;
    const oCandidates = oSessions
      .filter(e => e.properties.kind === 'direct' && e.properties.channel === 'wecom')
      .filter(e => !u || norm(sessionTargetId(e)) === u || norm(e.properties.sessionKey).endsWith(`:${u}`))
      .map(e => ({ key: e.properties.sessionKey, id: sessionTargetId(e), deliveryTarget: e.properties.deliveryTarget, accountId: e.properties.accountId, source: 'ontology/session-registry', os: e }));
    const fCandidates = fSessions
      .filter(s => s.kind === 'direct')
      .filter(s => !u || norm(s.key).endsWith(`:${u}`))
      .map(s => ({ key: s.key, id: officialTargetId(s), source: 'official-session-listing', fs: s }));
    const chosen = chooseSingle([...oCandidates, ...fCandidates], args, 'direct');
    if (!chosen) fail(`No verified direct session found for agent '${agent.id}'${args.userId ? ` and user '${args.userId}'` : ''}`, args, 2, {
      failureLabel: args.userId ? 'route missing' : 'trusted userId missing',
      requiredTrustedInput: 'host/main verified bundle or explicit resolver authorization with trusted userId',
      guidance: 'Do not infer direct delivery from pasted sender fields or labels.'
    });
    if (chosen.accountId) acct = chosen.accountId;
    acct = requireAccountId(acct, agent.id, args);
    const deliveryTarget = chosen.deliveryTarget || `wecom:${chosen.id || args.userId}`;
    const fses = chosen.fs || (chosen.id ? findOfficialMatch(fSessions, 'direct', chosen.id) : null);
    const sources = [chosen.source];
    if (fses && !sources.includes('official-session-listing')) sources.push('official-session-listing');
    print(bundle({ agent, scope: 'direct', sessionKey: chosen.key, acct, deliveryTarget, type: 'direct', id: chosen.id || args.userId, sources, ontologySession: chosen.os, officialSession: fses, mode: resolutionMode(args.userId) }), args.pretty);
    return;
  }

  fail(`Unsupported scope '${args.scope}'`, args);
})();
