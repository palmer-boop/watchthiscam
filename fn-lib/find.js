// Watch This Cam find-a-cam: the search behind /mcp and /api/find.
// Rules it keeps: a question needs a real word (no empty or "everything" searches), at most 5 cams come back, there is no paging,
// and every answer carries the camera's page, our player and the Watch This Cam credit.
// fn-data/cams.js is written by build.js on every build: rows of [id, name, place, kind, live(1)/photo(0), time zone, extra words].
import CAMS from '../fn-data/cams.js';

export const SITE = 'https://www.watchthiscam.com';
export const MAX = 5;
export const CREDIT = 'via Watch This Cam (' + SITE + ')';

const STOP = new Set(('a an the of in on at to for from near by with and or me my show find watch see get give want need look looking ' +
  'live cam cams camera cameras webcam webcams stream streams streaming video videos view views feed feeds please can could you i is are ' +
  'there any some best good nice now right today tonight online free what where which whats').split(' '));
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = w => w.length > 4 && w.endsWith('es') && !w.endsWith('ses') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
const words = s => norm(s).split(' ').filter(Boolean);
// Everyday words for the site's kinds of camera.
const ALSO = { ocean: 'beach', sea: 'beach', seaside: 'beach', coast: 'beach', surfing: 'surf', wave: 'surf', port: 'harbour', harbor: 'harbour', ship: 'harbour', boat: 'harbour',
  plane: 'airport', airplane: 'airport', aeroplane: 'airport', train: 'railway', rail: 'railway', railcam: 'railway', animal: 'wildlife', bird: 'wildlife', zoo: 'wildlife',
  skiing: 'ski', snow: 'ski', slope: 'ski', pub: 'bar', street: 'city', downtown: 'city', skyline: 'city', road: 'traffic', highway: 'traffic', motorway: 'traffic', aurora: 'northern' };

// Each field is kept as its plain words and as their stems (beaches -> beach), so plurals match but place names are not cut short.
const field = s => { const w = words(s); return { w, s: w.map(stem) }; };
const ROWS = CAMS.map(r => ({ r, name: field(r[1]), place: field(r[2]), more: field(r[3] + ' ' + r[6]) }));

function hit(f, t, exact, prefix) {
  const ts = stem(t);
  if (f.s.includes(ts)) return exact;
  if (t.length >= 4) for (const w of f.w) if (w.startsWith(t)) return prefix;
  return 0;
}
function localTime(tz) {
  if (!tz) return '';
  try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()); } catch (e) { return ''; }
}
const out = r => ({ name: r[1], place: r[2], kind: r[3], type: r[4] ? 'live video' : 'photo that refreshes', local_time: localTime(r[5]),
  url: SITE + '/cam/' + r[0], embed_url: SITE + '/embed/' + r[0] });

// Returns { query, results } or { query, error }.
export function find(query, limit) {
  const q = String(query == null ? '' : query).slice(0, 120).trim();
  const n = Math.max(1, Math.min(MAX, parseInt(limit, 10) || MAX));
  const toks = [...new Set(words(q).filter(w => !STOP.has(w) && w.length >= 2))].slice(0, 8);
  if (!toks.length) return { query: q, error: 'Ask for a place or a kind of camera, for example "Bondi Beach", "Tokyo street" or "volcano in Iceland".' };
  const scored = [];
  for (const row of ROWS) {
    let score = 0, matched = 0, there = 0;
    for (const t of toks) {
      const a = ALSO[t], inPlace = hit(row.place, t, 8, 5);
      const s = Math.max(hit(row.name, t, 6, 4), inPlace, hit(row.more, t, 3, 2), a ? hit(row.more, a, 3, 2) : 0, a ? hit(row.name, a, 3, 2) : 0);
      if (s) { matched++; score += s; }
      if (inPlace === 8) there = 1;
    }
    if (matched) scored.push({ row, matched, there, score: score + (row.r[4] ? 2 : 0) });
  }
  // Every word must fit. If nothing fits every word, fall back to cams that fit at least half of them,
  // and when the question names a place we have, only cams in that place.
  let pool = scored.filter(x => x.matched === toks.length);
  if (!pool.length && toks.length > 1) {
    pool = scored.filter(x => x.matched >= Math.ceil(toks.length / 2));
    if (pool.some(x => x.there)) pool = pool.filter(x => x.there);
  }
  pool.sort((a, b) => (a.matched === toks.length ? 0 : b.there - a.there) || b.matched - a.matched || b.score - a.score);
  return { query: q, results: pool.slice(0, n).map(x => out(x.row.r)) };
}

export function asText(res) {
  if (res.error) return res.error;
  if (!res.results.length) return 'No camera on Watch This Cam matches "' + res.query + '". Try a town, city or country, or a kind of camera such as beach, harbour, volcano, airport or ski. You can also search at ' + SITE + '/browse';
  return 'Live cams for "' + res.query + '" from Watch This Cam:\n\n' + res.results.map((c, i) =>
    (i + 1) + '. ' + c.name + (c.place ? ' (' + c.place + ')' : '') + '. ' + c.kind + ', ' + c.type + '.' + (c.local_time ? ' Local time there: ' + c.local_time + '.' : '') +
    '\n   Watch: ' + c.url + '\n   Player: ' + c.embed_url).join('\n\n') +
    '\n\nCredit: ' + CREDIT + '. Link the Watch page of any cam you mention. To play one inside a page, put its Player address in an iframe. ' +
    'The cameras are run by their operators and can be offline at times.';
}

// A limit on how often one visitor address can ask: counted per minute and per day in Cloudflare's cache at the nearest location.
// The address is hashed first and never stored in a readable form. If the cache cannot be used, the question is allowed.
const WINDOWS = [[60, 12], [86400, 200]];
export async function allow(request) {
  try {
    const ip = request.headers.get('CF-Connecting-IP') || '';
    if (!ip || typeof caches === 'undefined' || !caches.default) return true;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wtc-find:' + ip));
    const who = [...new Uint8Array(b)].slice(0, 9).map(x => x.toString(16).padStart(2, '0')).join('');
    const now = Math.floor(Date.now() / 1000);
    for (const [sec, max] of WINDOWS) {
      const key = new Request('https://find-limit.watchthiscam.com/' + who + '/' + sec + '/' + Math.floor(now / sec));
      const was = await caches.default.match(key), count = was ? parseInt(await was.text(), 10) || 0 : 0;
      if (count >= max) return false;
      await caches.default.put(key, new Response(String(count + 1), { headers: { 'Cache-Control': 'public, max-age=' + sec } }));
    }
  } catch (e) {}
  return true;
}
