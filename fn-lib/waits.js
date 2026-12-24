// How long is the wait at the border? Both countries publish it themselves, for everyone to use:
//   us  into the USA     US Customs and Border Protection, https://bwt.cbp.gov (a work of the US government, public domain), about once an hour
//   ca  into Canada      Canada Border Services Agency, "Current Border Wait Times" (Open Government Licence - Canada), a few times an hour
// functions/api/border.js passes on the figures of the crossings in src/borders.js. What is not known is left out, never guessed.
// Minutes: 0 = no wait, -1 = these lanes are closed, -2 = this crossing has no such lanes, null = no figure. t = when the agency wrote it down, in seconds.
const ZONE = { AST: -4, ADT: -3, EST: -5, EDT: -4, CST: -6, CDT: -5, MST: -7, MDT: -6, PST: -8, PDT: -7 };

// "At 7:00 pm PST", "At Noon EST": there is no date with it, so it is the last time that clock showed it. (Some offices are an hour ahead of themselves: those count as "now".)
export function usTime(s, now) {
  const m = /\b(?:(\d{1,2}):(\d\d) ?([ap])m|(noon)|(midnight)) ([A-Z]{3})\b/i.exec(s || ''), z = m && ZONE[m[6].toUpperCase()]; if (z == null) return 0;
  const h = m[4] ? 12 : m[5] ? 0 : +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0), day = new Date(now + z * 36e5); let t = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h - z, +(m[2] || 0));
  if (t > now + 75 * 6e4) t -= 864e5; if (t < now - 864e5) t += 864e5;
  return Math.round(Math.min(t, now) / 1000);
}
const inside = (s, tag) => (new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>').exec(s) || [])[1] || '';
export function readUS(xml, want, now = Date.now()) {
  const out = {};
  for (const p of String(xml).split('<port>').slice(1)) {
    const id = inside(p, 'port_number').trim(); if (!want.includes(id)) continue;
    const cars = inside(p, 'passenger_vehicle_lanes'), shut = /closed/i.test(inside(p, 'port_status')), times = [];
    const lane = tag => { const l = inside(cars, tag), st = inside(l, 'operational_status'), min = inside(l, 'delay_minutes').trim(), t = usTime(inside(l, 'update_time'), now);
      if (shut || /closed/i.test(st)) return -1; if (/^\s*N\/A\s*$/i.test(st)) return -2; if (!/delay/i.test(st) || !t) return null; const n = /^\d{1,3}$/.test(min) ? +min : /no delay/i.test(st) ? 0 : null; if (n != null) times.push(t); return n; };
    const v = [lane('standard_lanes'), lane('ready_lanes'), lane('NEXUS_SENTRI_lanes')];
    if (v.some(x => x > -2 && x != null)) out[id] = [...v, times.length ? Math.max(...times) : 0];
  }
  return out;
}
export function readCA(csv, want, now = Date.now()) {
  const out = {};
  for (const line of String(csv).split(/\r?\n/)) {
    const f = line.replace(/^\uFEFF/, '').split(';;').map(x => x.trim()); if (!want.includes(f[0])) continue;
    const d = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d) ([A-Z]{3})$/.exec(f[2] || ''), z = d && ZONE[d[6]]; if (z == null) continue;
    const t = Math.round(Date.UTC(+d[1], d[2] - 1, +d[3], +d[4] - z, +d[5]) / 1000), s = f[5] || '', h = /(\d+)\s*hour/i.exec(s), m = /(\d+)\s*min/i.exec(s);
    const n = /no delay/i.test(s) ? 0 : /closed/i.test(s) ? -1 : h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : null;
    if (n != null && t < now / 1000 + 3600) out[f[0]] = [n, Math.min(t, Math.round(now / 1000))];
  }
  return out;
}

const SRC = {
  us: { url: 'https://bwt.cbp.gov/xml/bwt.xml', read: readUS },
  ca: { url: 'https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv', read: readCA },
};
const ASK = 300e3, KEEP = 6 * 36e5;   // each list is asked for once in five minutes; when it does not answer, the last figures stay for up to six hours, with their own time beside them
const mem = new Map(), asked = new Map();
async function one(k, want, { now, box, later, get }) {
  const s = SRC[k], age = x => x ? now - x.at : 9e15, good = x => x && age(x) < KEEP ? x.d : {};
  let last = mem.get(k); if (box && age(last) > ASK) { const b = await box.get(k).catch(() => null); if (b && b.at > (last ? last.at : 0)) mem.set(k, last = b); }
  if (last && now - (last.try || last.at) < ASK) return good(last);
  const halt = mem.get('stop-' + k) || (box && await box.get('stop-' + k).catch(() => null)); if (halt && now - halt.at < halt.for * 1000) return good(last);   // turned away: not again for that long
  if (now - (asked.get(k) || 0) < 10e3) return good(last);   // someone is asking right now
  asked.set(k, now);
  const job = (async () => {
    let d = null;
    try {
      const r = await get(s.url, { headers: { 'User-Agent': 'border-wait-reader/1.0', Accept: '*/*' }, signal: AbortSignal.timeout(9000) });
      if (r.status === 403 || r.status === 429) { const x = { at: now, for: r.status === 429 ? 300 : 3600 }; mem.set('stop-' + k, x); if (box) await box.put('stop-' + k, x, x.for).catch(() => {}); return good(last); }
      if (r.ok) d = s.read((await r.text()).slice(0, 2e6), want, now);
    } catch (e) {}
    const x = d && Object.keys(d).length ? { at: now, d } : { at: last ? last.at : 0, d: last ? last.d : {}, try: now - ASK + 120e3 };   // no luck: the last figures stay, and we ask again in two minutes
    mem.set(k, x); if (box) await box.put(k, x, Object.keys(x.d).length ? KEEP / 1000 : 600).catch(() => {});
    return good(x);
  })();
  if (last && age(last) < 6 * ASK && later && Object.keys(last.d).length) { later(job); return last.d; }   // not long ago: these at once, the new ones for the next visitor
  return job;
}
// want = { us: ['300402', …], ca: ['Douglas', …] }. `box` is a store shared by the visitors of one place, `later` keeps the worker alive for a job after the answer.
export async function waits(want, { now = Date.now(), box = null, later = null, get = fetch } = {}) {
  const [us, ca] = await Promise.all([one('us', want.us, { now, box, later, get }), one('ca', want.ca, { now, box, later, get })]);
  return { now: Math.round(now / 1000), us, ca };
}
