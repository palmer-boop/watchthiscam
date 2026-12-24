// /api/border: the official waiting times for cars at the border crossings we have cams of (src/borders.js), for the table on their pages.
// fn-lib/waits.js says where the figures come from and what they mean.
import WANT from '../../fn-data/borders.js';
import { waits } from '../../fn-lib/waits.js';

export async function onRequestGet({ request, waitUntil }) {
  // The memory the visitors of one place share.
  const cache = typeof caches !== 'undefined' && caches.default, key = n => new Request(new URL('/api/border/last/' + n, request.url).href);
  const box = cache && {
    get: async n => { const r = await cache.match(key(n)); return r ? r.json() : null; },
    put: (n, v, sec) => cache.put(key(n), new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=' + sec } })),
  };
  let x = { us: {}, ca: {} }; try { x = await waits(WANT, { box, later: waitUntil }); } catch (e) {}
  const n = Object.keys(x.us).length + Object.keys(x.ca).length;
  return new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=' + (n ? 120 : 30), 'X-Robots-Tag': 'noindex' } });
}
