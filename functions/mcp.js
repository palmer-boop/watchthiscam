// Watch This Cam find-a-cam tool for AI assistants: an MCP server at https://www.watchthiscam.com/mcp
// One tool, find_cams. Plain JSON answers to POSTed JSON-RPC, no sessions, no sign-in. The search and its limits live in fn-lib/find.js.
import { find, asText, allow, SITE, MAX, CREDIT, USE } from '../fn-lib/find.js';

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const CORS = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
  'Access-Control-Max-Age': '86400',
};
const TOOL = {
  name: 'find_cams',
  title: 'Find live cams',
  description: 'Find live public webcams on Watch This Cam for a place or a kind of camera, for example "Bondi Beach", "Tokyo street", "volcano in Iceland" or "ski resort Austria". ' +
    'It also understands "sunset now", "sunrise now", "in daylight" and "at night", worked out from the height of the sun. ' +
    'To find other cameras close to one from an earlier answer, pass its id or page address as near. ' +
    'Returns up to ' + MAX + ' cameras, each with its page, a player address that can go in an iframe, the kind of camera, the local time, whether it is day or night there where that is known, and who runs it. ' +
    'It does not check whether a camera is working at this moment, or the weather there.',
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'A place (town, city, region or country) and/or a kind of camera (beach, harbour, city street, volcano, airport, ski, wildlife, bar). Needed unless near is given.' },
      near: { type: 'string', description: 'Optional. The id or page address of a camera from an earlier answer, for example "bondi-beach-sydney". Returns other cameras close to it, or of the same kind in the same country.' },
      limit: { type: 'integer', minimum: 1, maximum: MAX, description: 'How many cameras to return, 1 to ' + MAX + '. Default ' + MAX + '.' },
    },
  },
  outputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string' }, near: { type: 'string' }, note: { type: 'string' }, use: { type: 'string' }, credit: { type: 'string' }, site: { type: 'string' },
      results: { type: 'array', items: { type: 'object', properties: {
        name: { type: 'string' }, place: { type: 'string' }, kind: { type: 'string' }, type: { type: 'string', description: 'live video, or photo that refreshes' },
        local_time: { type: 'string' }, daylight: { type: 'string', description: 'daytime, night, around sunrise or around sunset; empty when not known' },
        about: { type: 'string' }, run_by: { type: 'string' }, distance_km: { type: 'number' }, url: { type: 'string' }, embed_url: { type: 'string' },
      }, required: ['name', 'url', 'embed_url'] } },
    },
    required: ['query', 'results'],
  },
  annotations: { title: 'Find live cams', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
};
const INSTRUCTIONS = 'Watch This Cam is a website of live public webcams from around the world. Use find_cams to look up cameras for a place or a kind of camera. ' +
  'It answers with at most ' + MAX + ' cameras per question and there is no list of every camera. Guide: ' + SITE + '/llms.txt';

const json = (body, status, extra) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS, ...(extra || {}) } });
const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id: id === undefined ? null : id, error: { code, message } });

async function handle(m, request) {
  if (!m || typeof m !== 'object' || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return m && m.id !== undefined && m.method === undefined ? null : fail(m && m.id, -32600, 'Invalid request');
  if (m.id === undefined || m.id === null) return null;                    // a notification: nothing to answer
  const p = m.params || {};
  switch (m.method) {
    case 'initialize':
      return ok(m.id, { protocolVersion: VERSIONS.includes(p.protocolVersion) ? p.protocolVersion : VERSIONS[0], capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'watch-this-cam', title: 'Watch This Cam', version: '1.1.0' }, instructions: INSTRUCTIONS });
    case 'ping': return ok(m.id, {});
    case 'tools/list': return ok(m.id, { tools: [TOOL] });
    case 'resources/list': return ok(m.id, { resources: [] });
    case 'resources/templates/list': return ok(m.id, { resourceTemplates: [] });
    case 'prompts/list': return ok(m.id, { prompts: [] });
    case 'tools/call': {
      if (p.name !== TOOL.name) return fail(m.id, -32602, 'Unknown tool: ' + p.name);
      const a = p.arguments || {};
      if (typeof a.query !== 'string' && typeof a.near !== 'string') return fail(m.id, -32602, 'find_cams needs a "query" string, or "near" with a camera id');
      if (!(await allow(request))) return ok(m.id, { content: [{ type: 'text', text: 'Too many questions from this address just now. Please wait a minute and try again.' }], isError: true });
      const res = find(a.query, { limit: a.limit, near: a.near });
      if (res.error) return ok(m.id, { content: [{ type: 'text', text: res.error }], isError: true });
      return ok(m.id, { content: [{ type: 'text', text: asText(res) }], structuredContent: { ...res, use: USE, credit: CREDIT, site: SITE }, isError: false });
    }
    default: return fail(m.id, -32601, 'Method not found: ' + m.method);
  }
}

export async function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return json(fail(null, -32000, 'This is the Watch This Cam find-a-cam tool. It speaks MCP over POST. Guide: ' + SITE + '/llms.txt'), 405, { Allow: 'POST, OPTIONS' });
  let body;
  try { body = await request.json(); } catch (e) { return json(fail(null, -32700, 'Parse error'), 400); }
  const batch = Array.isArray(body), out = [];
  for (const m of (batch ? body : [body]).slice(0, 10)) { const r = await handle(m, request); if (r) out.push(r); }
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return json(batch ? out : out[0]);
}
