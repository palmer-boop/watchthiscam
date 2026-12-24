// Waves at the surf cams, for /kind/surf and the surf cam pages: /api/surf?coast=hawaii. One small answer per coast, kept for 30 minutes.
// US spots: National Weather Service forecast grid (public domain). North-west Europe: MET Norway ocean forecast (CC BY 4.0).
// The spots come from research/surf-spots.json through build.js. A spot with no figure is left out, never guessed.
import SPOTS from '../../fn-data/surf.js';

// MET Norway wants every caller to say who it is (their terms of service); for the American service any program name will do.
const who = url => url.startsWith('https://api.met.no/') ? 'watchthiscam.com surf page (https://www.watchthiscam.com/about)' : 'wave-forecast-reader/1.0';
const get = async url => { const r = await fetch(url, { headers: { 'User-Agent': who(url), Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); };
const num = (x, d) => x == null ? null : +(+x).toFixed(d);

function at(prop, t) {
  for (const v of (prop && prop.values) || []) {
    const [from, len] = v.validTime.split('/'), m = /P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(len) || [];
    const a = Date.parse(from), b = a + ((+m[1] || 0) * 24 + (+m[2] || 0)) * 3600e3;
    if (t >= a && t < b) return v.value;
  }
  return null;
}
async function nws(sq, now) {
  const p = (await get('https://api.weather.gov/gridpoints/' + sq)).properties;
  // Squares or hours with no wave forecast hold 0, so 0 means "not known".
  const h = at(p.waveHeight, now) || null;
  return h && { h: num(h, 1), next: num(at(p.waveHeight, now + 864e5) || null, 1), per: at(p.wavePeriod, now) || null, dir: at(p.primarySwellDirection, now) || null, by: 'nws' };
}
async function met(la, ln, now) {
  const ts = (await get('https://api.met.no/weatherapi/oceanforecast/2.0/complete?lat=' + la + '&lon=' + ln)).properties.timeseries;
  const near = t => { const x = ts.reduce((a, b) => Math.abs(Date.parse(b.time) - t) < Math.abs(Date.parse(a.time) - t) ? b : a); return Math.abs(Date.parse(x.time) - t) < 2 * 3600e3 ? x.data.instant.details : {}; };
  const d = near(now), n = near(now + 864e5);
  return d.sea_surface_wave_height == null ? null : { h: num(d.sea_surface_wave_height, 1), next: num(n.sea_surface_wave_height, 1), dir: num(d.sea_surface_wave_from_direction, 0), sea: num(d.sea_water_temperature, 0), by: 'met' };
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export async function waves(coast, now = Date.now()) {
  const seen = {}, out = {};
  await Promise.all(Object.entries(SPOTS).filter(([, v]) => !coast || slug(v[4]) === coast).map(async ([id, [, la, ln, sq]]) => {
    if (sq === null) return;
    const k = sq || la + ',' + ln;
    try { const w = await (seen[k] = seen[k] || (sq ? nws(sq, now) : met(la, ln, now))); if (w) out[id] = w; } catch (e) {}
  }));
  return { at: new Date(now).toISOString(), waves: out };
}
export async function onRequestGet({ request, waitUntil }) {
  const coast = slug(new URL(request.url).searchParams.get('coast') || '');
  if (!coast || !Object.values(SPOTS).some(v => slug(v[4]) === coast)) return new Response('{"error":"Add a coast, for example ?coast=hawaii"}', { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
  const key = new Request(new URL('/api/surf?coast=' + coast, request.url).href), cache = typeof caches !== 'undefined' && caches.default;
  const hit = cache && await cache.match(key); if (hit) return hit;
  const body = await waves(coast), n = Object.keys(body.waves).length;
  const res = new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=' + (n ? 1800 : 60), 'X-Robots-Tag': 'noindex' } });
  if (cache && n) waitUntil(cache.put(key, res.clone()));
  return res;
}
