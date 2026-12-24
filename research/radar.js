// What is happening in the world right now that our cams can see?
// Reads free official feeds and counts our cams near each event, so we know when a news page is worth writing.
//   node radar.js            (asks build.js for the cams with their places, a second or two; also writes them to research/radar-cams.json for picking cams)
// Sources: USGS earthquakes, NOAA NHC storms, NASA EONET (storms, wildfires, volcanoes worldwide),
//          US National Weather Service alerts, USGS volcano alert levels (HANS).
const fs = require('fs'), path = require('path');
const UA = 'news-event-reader/1.0';
const get = async (u, json = true) => { try { const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: json ? 'application/geo+json, application/json' : '*/*' }, signal: AbortSignal.timeout(40000) }); if (!r.ok) return null; return json ? await r.json() : await r.text(); } catch (e) { return null; } };
const km = (a, b, c, d) => { const R = 6371, t = Math.PI / 180, x = (c - a) * t, y = (d - b) * t, h = Math.sin(x / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
// Every cam that works, with its place: i id, n name, co country, st US state, cat kind, la/ln, x (1 = its own spot, 2 = its town, 0 = only the country is known), snap (1 = a still picture).
const LIST = path.join(__dirname, 'radar-cams.json');
const meta = (() => {
  const tmp = path.join(require('os').tmpdir(), 'radar-places.json');
  require('child_process').execFileSync(process.execPath, ['build.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, WTC_DUMP: tmp }, stdio: 'ignore' });
  const still = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'all-cams.json'))).filter(c => !c.videoId && !c.embedUrl && !c.direct).map(c => c.id)), rest = JSON.parse(fs.readFileSync(path.join(__dirname, 'resting.json')));
  const l = JSON.parse(fs.readFileSync(tmp, 'utf8')).filter(c => !rest[c.id]).map(c => ({ i: c.id, n: c.name, co: c.label || c.country, st: c.state || undefined, cat: c.cat, la: c.lat, ln: c.lon, x: c.loc === 'exact' ? 1 : c.loc === 'city' ? 2 : 0, snap: still.has(c.id) ? 1 : undefined }));
  fs.writeFileSync(LIST, '[\n' + l.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
  return l;
})();
const located = meta.filter(m => m.x);            // 1 = the camera's own position, 2 = its city
const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'all-cams.json')));
const near = (la, ln, r) => located.map(m => ({ m, d: km(la, ln, m.la, m.ln) })).filter(x => x.d <= r).sort((a, b) => a.d - b.d);
const show = (title, la, ln, r, extra) => { const n = near(la, ln, r); return { title, la, ln, r, n: n.length, live: n.filter(x => !x.m.snap).length, top: n.slice(0, 5).map(x => `${x.m.n.slice(0, 34)} (${Math.round(x.d)} km)`), extra }; };
const out = [];
(async () => {
  // Earthquakes: magnitude 5.5+ in the past week
  const q = await get('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson');
  for (const f of (q && q.features) || []) { const p = f.properties, c = f.geometry.coordinates; if (p.mag >= 5.5) out.push({ kind: 'quake', when: new Date(p.time).toISOString().slice(0, 10), ...show(`M${p.mag.toFixed(1)} ${p.place}`, c[1], c[0], 300) }); }
  // Atlantic / East Pacific storms
  const nhc = await get('https://www.nhc.noaa.gov/CurrentStorms.json');
  for (const s of (nhc && nhc.activeStorms) || []) out.push({ kind: 'storm', when: 'now', ...show(`${s.classification || ''} ${s.name} (NHC, ${s.intensity || '?'} kt)`, +s.latitudeNumeric, +s.longitudeNumeric, 600) });
  // Worldwide open events from NASA EONET (last position of each)
  const eo = await get('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=8');
  for (const e of (eo && eo.events) || []) { const g = e.geometry[e.geometry.length - 1]; if (!g || g.type !== 'Point') continue; const cat = (e.categories[0] || {}).id;
    out.push({ kind: cat, when: String(g.date).slice(0, 10), ...show(e.title, g.coordinates[1], g.coordinates[0], cat === 'severeStorms' ? 600 : cat === 'volcanoes' ? 150 : 120) }); }
  // US weather warnings, grouped by kind and state, against our cams per state
  // cams per US state: the state written on the cam, or (road and park cams) the one worked out from its position in geo.json
  let geo = {}; try { geo = JSON.parse(fs.readFileSync(path.join(__dirname, 'geo.json'))); } catch (e) {}
  const stateCams = {}; for (const c of all) { const st = c.state || (c.imageUrl && geo[c.imageUrl] && geo[c.imageUrl].st); if (st) stateCams[st] = (stateCams[st] || 0) + 1; }
  const ABBR = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
  const BIG = /blizzard|winter storm warning|ice storm|hurricane|tropical storm|tornado warning|storm surge|extreme (cold|heat)|red flag|tsunami|volcano|avalanche warning|flash flood emergency|high surf warning|lake effect snow warning/i;
  const nws = await get('https://api.weather.gov/alerts/active?status=actual&message_type=alert,update'), groups = {};
  // a warning that was called off (CAN, EXP) or replaced (UPG) stays in the list for a while: not counted
  for (const f of (nws && nws.features) || []) { const p = f.properties, vt = (p.parameters || {}).VTEC || []; if (!BIG.test(p.event || '') || (vt.length && vt.every(x => /^\/\w\.(CAN|UPG|EXP)\./.test(x)))) continue; for (const u of ((p.geocode || {}).UGC || [])) { const st = ABBR[u.slice(0, 2)]; if (!st) continue; ((groups[p.event] = groups[p.event] || {})[st] = (groups[p.event][st] || 0) + 1); } }
  const usAlerts = Object.entries(groups).map(([ev, sts]) => ({ ev, states: Object.keys(sts).sort((a, b) => (stateCams[b] || 0) - (stateCams[a] || 0)).map(s => `${s} (${stateCams[s] || 0} cams)`), cams: Object.keys(sts).reduce((a, s) => a + (stateCams[s] || 0), 0) })).sort((a, b) => b.cams - a.cams);
  // US volcanoes above normal (USGS)
  const hans = await get('https://volcanoes.usgs.gov/hans-public/api/volcano/getElevatedVolcanoes');
  const volc = (Array.isArray(hans) ? hans : []).map(v => `${v.volcano_name}: ${v.alert_level} / ${v.color_code}${v.sent_utc ? ' (' + String(v.sent_utc).slice(0, 10) + ')' : ''}`);

  out.sort((a, b) => b.n - a.n);
  console.log('All ' + meta.length + ' working cams with their places, for picking: research/radar-cams.json (dist/meta.js is no longer made)\n');
  console.log('=== EVENTS WITH CAMS NEARBY (located cams: ' + located.length + ') ===');
  for (const e of out.filter(e => e.n > 0).slice(0, 25)) console.log(`[${e.kind}] ${e.title} | ${e.when} | ${e.n} cams within ${e.r} km (${e.live} video) | ${e.top.join('; ')}`);
  console.log('\n=== EVENTS WITH NO CAMS NEARBY: ' + out.filter(e => !e.n).length + ' ===');
  console.log(out.filter(e => !e.n).slice(0, 12).map(e => `[${e.kind}] ${e.title.slice(0, 60)} (${e.when})`).join('\n'));
  console.log('\n=== US WEATHER WARNINGS (big ones only) ===');
  console.log(usAlerts.slice(0, 12).map(a => `${a.ev}: ${a.states.slice(0, 8).join(', ')}`).join('\n') || 'none');
  console.log('\n=== US VOLCANOES ABOVE NORMAL (USGS) ===');
  console.log(volc.join('\n') || 'none / feed did not answer');
  console.log('\nfeeds answered:', JSON.stringify({ usgs: !!q, nhc: !!nhc, eonet: !!eo, nws: !!nws, hans: !!hans }));
})();
