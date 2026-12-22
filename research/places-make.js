// Where a cam is when its operator gives no position: worked out from its name with OpenStreetMap's place search and checked by a second pair of eyes (22 Dec 2026).
// Reads research/net/places/final*.json { id: { lat, lon, place, level: spot | town, full } } and writes research/places.json, which the build reads:
//   { id: [latitude, longitude, town, time zone, US state] }     node research/places-make.js   (only asks for time zones it does not have yet)
const fs = require('fs'), path = require('path'), R = __dirname, N = path.join(R, 'net');
const J = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const cams = J(path.join(R, 'all-cams.json')), byId = Object.fromEntries(cams.map(c => [c.id, c])), was = J(path.join(R, 'places.json'), {}), F = {};
// the hand-corrected ones come last, so they always win
for (const f of fs.readdirSync(path.join(N, 'places')).filter(f => /^final.*\.json$/.test(f)).sort((a, b) => (a === 'final-hand.json') - (b === 'final-hand.json') || (a < b ? -1 : 1))) Object.assign(F, J(path.join(N, 'places', f), {}));
const states = J(path.join(N, 'us-states.json')).features;
const inRing = (x, y, r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const inState = (la, ln) => { for (const f of states) { const g = f.geometry; if ((g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some(p => inRing(ln, la, p[0]))) return f.properties.name; } return ''; };
const NAMES = states.map(f => f.properties.name), ISLES = ['Jamaica', 'Aruba', 'Sint Maarten', 'Curacao', 'Bonaire', 'Cayman Islands', 'British Virgin Islands', 'United States Virgin Islands', 'Anguilla', 'Barbados', 'Turks and Caicos Islands'];
(async () => {
  const out = {}, tz = {}; for (const v of Object.values(was)) if (v[3]) tz[v[0].toFixed(2) + ',' + v[1].toFixed(2)] = v[3];
  for (const [id, v] of Object.entries(F)) {
    const c = byId[id]; if (!c || c.tour) continue; const parts = String(v.full || '').split(',').map(s => s.trim());
    const us = c.country === 'US' || /^United States$/.test(parts[parts.length - 1]) ? (NAMES.find(n => parts.slice(1).includes(n)) || inState(v.lat, v.lon)) : '';
    // The Caribbean is one page on the site, so there the island or country belongs in the town's name: "Negril, Jamaica".
    let town = v.place || ''; if (c.country === 'CB') { const isle = ISLES.find(n => parts.includes(n)); if (isle) town = town.split(',')[0] + ', ' + isle.replace('United States', 'US').replace('Curacao', 'Curaçao'); }
    out[id] = [+(+v.lat).toFixed(4), +(+v.lon).toFixed(4), town, '', us];
  }
  const key = v => v[0].toFixed(2) + ',' + v[1].toFixed(2), need = [...new Set(Object.values(out).map(key))].filter(k => !tz[k]); console.log('places', Object.keys(out).length, '| time zones to look up', need.length);
  for (let i = 0; i < need.length; i += 60) {
    const part = need.slice(i, i + 60), u = 'https://api.open-meteo.com/v1/forecast?latitude=' + part.map(k => k.split(',')[0]).join(',') + '&longitude=' + part.map(k => k.split(',')[1]).join(',') + '&current=temperature_2m&timezone=auto';
    for (let t = 0; t < 3; t++) { try { const j = await (await fetch(u, { signal: AbortSignal.timeout(30000) })).json(), a = Array.isArray(j) ? j : [j]; if (!a[0].timezone) throw 0; a.forEach((o, n) => { if (o && o.timezone) tz[part[n]] = o.timezone; }); break; } catch (e) { await new Promise(r => setTimeout(r, 4000)); } }
    await new Promise(r => setTimeout(r, 900));
  }
  let no = 0; for (const v of Object.values(out)) { v[3] = tz[key(v)] || ''; if (!v[3]) no++; }
  fs.writeFileSync(path.join(R, 'places.json'), '{\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
  console.log('written', Object.keys(out).length, '| no time zone', no, '| US state', Object.values(out).filter(v => v[4]).length);
  for (const [id, v] of Object.entries(out)) { const c = byId[id]; if (c.country === 'US' && c.state && v[4] && c.state !== v[4]) console.log('state differs:', id, '| ours', c.state, '| map', v[4], '|', c.name); }
})();
