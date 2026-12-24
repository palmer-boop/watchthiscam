// /wc/<cam id>.json: name, place, kind and address of one cam, for walls on other sites, for the row of cams you watched last, and for tides.watch
// (which only wants to know whether a cam is still there: 404 = gone). Until December 2026 every cam had a file of its own; the answers are the same.
// The table is a text that is read once, when the first question comes (fn-data/wc.js, written by build.js). It is not public: one question, one cam.
import TEXT from '../../fn-data/wc.js';

let ALL = null;
const HEAD = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=600', 'X-Robots-Tag': 'noindex' };
export function onRequest({ request, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Only GET', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const m = /^([a-z0-9-]{1,90})\.json$/.exec(String(params.id || '')); ALL = ALL || JSON.parse(TEXT);
  const x = m && Object.hasOwn(ALL, m[1]) ? ALL[m[1]] : null;
  return new Response(request.method === 'HEAD' ? null : JSON.stringify(x), { status: x ? 200 : 404, headers: HEAD });
}
