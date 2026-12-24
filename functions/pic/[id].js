// /pic/<source>-<key>: the newest picture of a camera whose pictures each have an address of their own (fn-lib/pic.js has the owners).
// The answer sends the browser on to the owner's picture; nothing is copied. Only cameras that are on the site are looked up.
// No picture: a plain 404 that is soon asked again, so the cam page can say so itself or show our own small dated picture.
import PICS from '../../fn-data/pics.js';
import { newest } from '../../fn-lib/pic.js';

const HAVE = new Set(PICS), none = (why, sec) => new Response(why + '\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=' + sec, 'X-Robots-Tag': 'noindex' } });
export async function onRequest({ request, params, waitUntil }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Only GET', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const id = String(params.id || ''); if (!HAVE.has(id)) return none('No such camera', 3600);
  // The memory the visitors of one place share. The time that the pages put behind the address (?_t=) is no part of it.
  const cache = typeof caches !== 'undefined' && caches.default, key = n => new Request(new URL('/pic/last/' + n, request.url).href);
  const box = cache && {
    get: async n => { const r = await cache.match(key(n)); return r ? r.json() : null; },
    put: (n, v, sec) => cache.put(key(n), new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + sec } })),
  };
  let x = null; try { x = await newest(id, { box, later: waitUntil }); } catch (e) {}
  return x ? new Response(null, { status: 302, headers: { Location: x.u, 'Cache-Control': 'public, max-age=60', 'X-Robots-Tag': 'noindex' } }) : none('No picture right now', 60);
}
