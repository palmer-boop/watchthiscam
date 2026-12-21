// Watch This Cam find-a-cam as a plain web address, for tools that cannot use the MCP endpoint:
// GET https://www.watchthiscam.com/api/find?q=bondi+beach   (optional &limit=1..5, &near=<camera id>)
// Same search and the same limits as /mcp: a real word is needed, at most 5 cams, no paging, credit on every answer.
import { find, USE, allow, SITE, CREDIT } from '../../fn-lib/find.js';

const HEAD = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex' };
const json = (body, status) => new Response(JSON.stringify(body, null, 1), { status: status || 200, headers: HEAD });

export async function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...HEAD, 'Access-Control-Allow-Methods': 'GET, OPTIONS' } });
  if (request.method !== 'GET') return json({ error: 'Use GET with ?q=' }, 405);
  const u = new URL(request.url), q = u.searchParams.get('q') || u.searchParams.get('query') || '';
  const near = u.searchParams.get('near') || '';
  if (!q.trim() && !near.trim()) return json({ error: 'Add a question, for example ' + SITE + '/api/find?q=bondi+beach', guide: SITE + '/llms.txt' }, 400);
  if (!(await allow(request))) return json({ error: 'Too many questions from this address just now. Please wait a minute and try again.' }, 429);
  const res = find(q, { limit: u.searchParams.get('limit'), near: near.trim() });
  if (res.error) return json({ query: res.query, error: res.error }, 400);
  return json({ ...res, use: USE, credit: CREDIT, site: SITE });
}
