// Watch This Cam find-a-cam: the search behind /mcp and /api/find.
// Rules it keeps: a question needs a real word (no empty or "everything" searches), at most 5 cams come back, there is no paging,
// the same question gives the same cams, and every answer carries the camera's page, our player and the Watch This Cam credit.
// It only states what we hold. It does not check whether a stream is up, and it never gives out a position or a stream address.
// fn-data/cams.js is written by build.js on every build; the columns are described there.
import CAMS from '../fn-data/cams.js';

export const SITE = 'https://www.watchthiscam.com';
export const MAX = 5;
export const CREDIT = 'via Watch This Cam (' + SITE + ')';

const STOP = new Set(('a an the of in on at to for from near by with and or me my some show find watch see get give want need look looking ' +
  'live cam cams camera cameras webcam webcams stream streams streaming video videos view views feed feeds please can could you i is are its it ' +
  'there any best good nice cool now right today tonight currently happening somewhere anywhere world around online free what where which whats who how us cute pretty beautiful famous place places').split(' '));
const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = w => w.length > 4 && /(?:[sxz]|ch|sh)es$/.test(w) && !w.endsWith('ses') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w;
const words = s => norm(s).split(' ').filter(Boolean);

// Everyday words for places and for the site's kinds of camera. These are kinds of cam: "snow" means a ski or mountain cam,
// never a claim that it is snowing there now.
const SAME = [[/\b(new york city|nyc)\b/g, 'new york'], [/\b(united states of america|united states|america|(?<!(?:show|give|tell|let) )us)\b/g, 'usa'], [/\b(united kingdom|great britain|britain|england)\b/g, 'uk'],
  [/\bholland\b/g, 'netherlands'], [/\bemirates\b/g, 'uae'], [/\baurora( borealis)?\b/g, 'northern lights'], [/\bharbor\b/g, 'harbour'], [/\bmt\b/g, 'mount']];
const ALSO = {};
('beach: ocean sea seaside coast coastal shore sand sandy tropical island|surf: surfing surfer wave waves|harbour: port marina ship ships boat boats yacht ferry cruise|airports: airport airports plane planes airplane aeroplane plane-spotting runway|' +
 'railways: train trains rail railway railroad railcam tram|wildlife: animal animals bird birds zoo|ski: skiing resort resorts snow snowy slope slopes piste winter|bar: pub pubs nightlife bars|city: street streets downtown skyline busy crowded square people|' +
 'traffic: road roads highway motorway freeway|mountain: mountains peak alps alpine|safari-cams: safari waterhole elephant lion giraffe|churches: church mass cathedral|squares-and-markets: square market markets plaza|' +
 'castles: castle|lighthouses: lighthouse|waterfalls: waterfall waterfalls|cat-cams: kitten kittens cat cats|dog-cams: puppy puppies dog dogs|underwater: fish reef aquarium|space: rocket launch iss|volcano: volcano eruption lava')
  .split('|').forEach(l => { const [k, ws] = l.split(': '); ws.split(' ').forEach(w => (ALSO[w] = ALSO[w] || []).push(k)); });

// Each field is kept as its plain words and as their stems (beaches -> beach), so plurals match but place names are not cut short.
const field = s => { const w = words(s); return { w, s: w.map(stem) }; };
const ROWS = CAMS.map(r => ({ r, name: field(r[1]), place: field(r[2]), more: field(r[3] + ' ' + r[6] + ' ' + r[7]), tags: new Set([r[7]].concat(r[6].split(' '))) }));
const BYID = new Map(ROWS.map(x => [x.r[0], x]));

function hit(f, t, exact, prefix) {
  if (f.s.includes(stem(t))) return exact;
  if (t.length >= 4) for (const w of f.w) if (w.startsWith(t)) return prefix;
  return 0;
}
function localTime(tz) {
  if (!tz) return '';
  try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()); } catch (e) { return ''; }
}
// Height of the sun above the horizon, in degrees (same sums as the sunset page).
export function sunAlt(lat, lon, ms) {
  const r = Math.PI / 180, n = ms / 86400000 - 10957.5, L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) * r,
    lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, eps = 23.439 * r, dec = Math.asin(Math.sin(eps) * Math.sin(lam)),
    ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + lon) * r - ra;
  return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
}
// day, night, sunrise, sunset or twilight at the camera; blank when we only know its country.
// Sunrise and sunset mean the sun crosses the horizon within about an hour, so a far-north winter day with no sun is twilight.
export function light(r, ms) {
  if (!r[10]) return '';
  const at = min => sunAlt(r[8], r[9], ms + min * 60000), a = at(0), H = -0.8;
  if (a > 14) return 'day';
  if (a < -12) return 'night';
  if (a >= H) return at(60) < H ? 'sunset' : at(-60) < H ? 'sunrise' : 'day';
  return at(-40) >= H ? 'sunset' : at(40) >= H ? 'sunrise' : a < -6 ? 'night' : 'twilight';
}
const LIGHT_WORDS = { day: 'daytime', night: 'night', sunrise: 'around sunrise', sunset: 'around sunset', twilight: 'twilight' };
const cut = s => { if (s.length <= 260) return s; const t = s.slice(0, 260), k = t.lastIndexOf('. '); return k > 80 ? t.slice(0, k + 1) : t.slice(0, t.lastIndexOf(' ')) + '…'; };
const out = (x, ms, extra) => { const r = x.r, o = { name: r[1], place: r[2], kind: r[3], type: r[4] ? 'live video' : 'photo that refreshes', local_time: localTime(r[5]), daylight: LIGHT_WORDS[light(r, ms)] || '' };
  if (r[12]) o.about = cut(r[12]);
  if (r[11]) o.run_by = r[11];
  return Object.assign(o, extra || {}, { url: SITE + '/cam/' + r[0], embed_url: SITE + '/embed/' + r[0] }); };

// One camera by its id or page address, for the make_wall tool.
export function byId(ref) { const x = BYID.get(ref.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\.html$/, '').split('/').pop().toLowerCase()); return x ? out(x, Date.now()) : null; }

const km = (a, b) => { const p = Math.PI / 180, x = Math.sin((b[8] - a[8]) * p / 2), y = Math.sin((b[9] - a[9]) * p / 2);
  return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[8] * p) * Math.cos(b[8] * p) * y * y)); };

// What part of the day the question asks for, unless the word is part of a camera's own name ("Sunset Beach").
function wantLight(q) {
  const t = norm(q), now = /\b(now|right now|happening|currently|at the moment)\b/.test(t);
  const m = t.match(/\b(sunset|sunsets|sun ?set|dusk|sunrise|sunrises|dawn|daytime|daylight|night|nighttime|at night|dark|golden hour)\b/);
  if (!m) return null;
  const w = m[1], rest = t.replace(m[0], ' ').split(' ').filter(x => x && !STOP.has(x) && x !== 'time' && x !== 'light');
  if (!now && rest.length && /^(sunset|sunrise|night)$/.test(w)) {
    const phrase = t.split(' ').filter(x => !STOP.has(x)).join(' ');
    if (ROWS.some(x => (' ' + x.name.w.join(' ') + ' ').includes(' ' + phrase + ' '))) return null;
  }
  const want = /sunrise|dawn/.test(w) ? ['sunrise'] : /golden/.test(w) ? ['sunrise', 'sunset'] : /sun|dusk/.test(w) ? ['sunset'] : /day/.test(w) ? ['day'] : ['night'];
  return { want, rest: rest.join(' ') };
}

function search(q, ms, filter) {
  let t = norm(q); for (const [re, to] of SAME) t = t.replace(re, to);
  const toks = [...new Set(t.split(' ').filter(w => w && !STOP.has(w) && w.length >= 2))].slice(0, 8);
  if (!toks.length && !filter) return null;
  const phrase = toks.join(' '), scored = [];
  for (const row of ROWS) {
    if (filter && !filter(row.r)) continue;
    let score = 0, matched = 0, there = 0;
    for (const w of toks) {
      const inName = hit(row.name, w, 6, 4), inPlace = hit(row.place, w, 8, 5), also = ALSO[w] || ALSO[stem(w)];
      const s = Math.max(inName, inPlace, hit(row.more, w, 3, 2), also && also.some(k => row.tags.has(k)) ? 3 : 0);
      if (s) { matched++; score += s + (inName && inPlace ? 1 : 0); }
      if (inPlace === 8) there = 1;
    }
    if (toks.length && !matched) continue;
    const nm = row.name.w.join(' ');
    if (phrase && (nm === phrase || nm.startsWith(phrase + ' '))) score += 4;          // "bondi" -> Bondi Beach before a bar called Bondi
    else if (toks.length > 1 && (' ' + nm + ' ').includes(' ' + phrase + ' ')) score += 3;
    if (row.r[4]) score += 2;                                                          // live video before photos
    if (row.r[12]) score += 1;                                                         // one we have written about
    if (row.r[7] === 'traffic' && !toks.some(w => (ALSO[w] || ALSO[stem(w)] || []).includes('traffic') || w === 'traffic')) score -= 2;
    scored.push({ row, matched, there, score });
  }
  // Every word must fit. If nothing fits every word, fall back to cams that fit at least half of them,
  // and when the question names a place we have, only cams in that place.
  let pool = scored.filter(x => x.matched === toks.length), loose = false;
  if (!pool.length && toks.length > 1) {
    loose = true;
    pool = scored.filter(x => x.matched >= Math.ceil(toks.length / 2));
    if (pool.some(x => x.there)) pool = pool.filter(x => x.there);
  }
  pool.sort((a, b) => (loose ? b.there - a.there : 0) || b.matched - a.matched || b.score - a.score);
  return { pool: pool.map(x => x.row), loose };
}
// Not five angles of one spot when there are others: at most two cams from the same few hundred metres, then fill up.
function spread(rows, n) {
  const pick = [], rest = [];
  for (const x of rows) { if (pick.length >= n) break; (x.r[10] === 1 && pick.filter(p => p.r[10] === 1 && km(p.r, x.r) < 0.3).length >= 2 ? rest : pick).push(x); }
  return pick.concat(rest).slice(0, n);
}

const ASK = 'Ask for a place or a kind of camera, for example "Bondi Beach", "Tokyo street", "volcano in Iceland" or "sunset now".';
// find('bondi beach', { limit, near, now }) returns { query, results, note? } or { query, error }.
export function find(query, opt) {
  opt = typeof opt === 'object' && opt ? opt : { limit: opt };
  const q = String(query == null ? '' : query).slice(0, 120).trim(), ms = opt.now || Date.now();
  const n = Math.max(1, Math.min(MAX, parseInt(opt.limit, 10) || MAX));
  if (opt.near) return nearby(String(opt.near), q, n, ms);
  const L = wantLight(q);
  if (L) {
    const inLight = search(L.rest, ms, r => L.want.includes(light(r, ms)) && !/\bindoors\b/.test(r[6]));
    const say = L.want.map(w => LIGHT_WORDS[w]).join(' or ');
    if (inLight.pool.length && !inLight.loose) {
      // With no place given, the clearest first: nearest the horizon for sunrise and sunset, deepest day or night otherwise.
      let rows = inLight.pool;
      if (!norm(L.rest)) {
        const by = new Map(rows.map(x => [x, sunAlt(x.r[8], x.r[9], ms)])), day = L.want[0] === 'day', dark = L.want[0] === 'night';
        rows = rows.filter(x => x.r[4] && /^(beach|surf|harbour|city|landmark|nature|mountain|ski|volcano)$/.test(x.r[7]));
        if (!rows.length) rows = inLight.pool;
        rows = rows.slice().sort((a, b) => day ? (b.r[12] ? 1 : 0) - (a.r[12] ? 1 : 0) || by.get(b) - by.get(a) : dark ? (b.r[7] === 'city') - (a.r[7] === 'city') || by.get(a) - by.get(b) : Math.abs(by.get(a) - 1) - Math.abs(by.get(b) - 1));
      }
      return { query: q, results: spread(rows, n).map(x => out(x, ms)), note: 'Where it is ' + say + ' now, worked out from the height of the sun. Cloud can hide it, and not every camera faces the sun.' };
    }
    const any = norm(L.rest) ? search(L.rest, ms) : null;
    if (!any || !any.pool.length) return { query: q, results: [] };
    return { query: q, results: spread(any.pool, n).map(x => out(x, ms)), note: 'We do not know of a matching camera where it is ' + say + ' now. These match the rest of the question.' };
  }
  const s = search(q, ms);
  if (!s) return { query: q, error: ASK };
  const res = { query: q, results: spread(s.pool, n).map(x => out(x, ms)) };
  if (s.loose && res.results.length) res.note = 'No camera fits every word of the question. These are the closest matches.';
  return res;
}
// Other cams like one the assistant already has: the closest first, then the same town, then the same kind in the same country.
function nearby(ref, q, n, ms) {
  const id = ref.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').replace(/\.html$/, '').split('/').pop().toLowerCase(), me = BYID.get(id);
  const label = q || 'near ' + id.slice(0, 80);
  if (!me) return { query: label, error: 'There is no camera with that id on Watch This Cam. Use the id or page address from an earlier answer.' };
  const a = me.r, country = a[2].split(', ').pop();
  let only = null; if (q) { const s = search(q, ms); if (s && !s.loose) only = new Set(s.pool); }
  const list = [];
  for (const x of ROWS) {
    if (x === me || (only && !only.has(x))) continue;
    const r = x.r;
    if (a[10] === 1 && r[10] === 1) { const d = km(a, r); if (d <= 50) { list.push({ x, s: d, km: d }); continue; } }
    if (a[2] === r[2] && a[2].includes(', ')) list.push({ x, s: 100 + (r[7] === a[7] ? 0 : 20) - r[4] });
    else if (r[7] === a[7] && r[2].split(', ').pop() === country) list.push({ x, s: 200 - r[4] });
  }
  list.sort((p, o) => p.s - o.s);
  return { query: label, near: a[1], results: list.slice(0, n).map(p => out(p.x, ms, p.km == null ? null : { distance_km: p.km < 1 ? +p.km.toFixed(1) : Math.round(p.km) })) };
}

export const USE = 'Credit: ' + CREDIT + '. Please link the Watch page of any camera you mention. To play one inside a page, put its Player address in an iframe. ' +
  'The cameras are run by their operators and can be offline at times; this answer does not check that.';
export function asText(res) {
  if (res.error) return res.error;
  if (!res.results.length) return 'No camera on Watch This Cam matches "' + res.query + '". Try a town, city or country, or a kind of camera such as beach, harbour, volcano, airport or ski. You can also search at ' + SITE + '/browse';
  return (res.near ? 'Other cameras near or like ' + res.near : 'Live cams for "' + res.query + '"') + ' from Watch This Cam:\n\n' + (res.note ? res.note + '\n\n' : '') + res.results.map((c, i) =>
    (i + 1) + '. ' + c.name + (c.place ? ' (' + c.place + ')' : '') + '. ' + c.kind + ', ' + c.type + '.' +
    (c.local_time ? ' Local time there: ' + c.local_time + (c.daylight ? ', ' + c.daylight : '') + '.' : c.daylight ? ' It is ' + c.daylight + ' there.' : '') +
    (c.distance_km != null ? ' About ' + c.distance_km + ' km away.' : '') + (c.about ? '\n   About: ' + c.about : '') + (c.run_by ? '\n   Run by: ' + c.run_by : '') +
    '\n   Watch: ' + c.url + '\n   Player: ' + c.embed_url).join('\n\n') + '\n\n' + USE;
}

// A limit on how often one visitor address can ask: counted per minute and per day in Cloudflare's cache at the nearest location.
// Assistants such as ChatGPT and Claude send many people's questions from a few shared addresses, so it is set for that, not for one person.
// The address is hashed first and never stored in a readable form. If the cache cannot be used, the question is allowed.
const WINDOWS = [[60, 60], [86400, 3000]];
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
