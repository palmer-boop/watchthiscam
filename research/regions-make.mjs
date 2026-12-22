// node research/regions-make.mjs        in which province each cam outside the USA lies -> research/regions.json { id: [province, group of provinces, part of the kingdom, latitude, longitude] }
// Only cams that are new or have moved are looked up, on Natural Earth's public domain map (read as a stream, one province at a time, nothing is saved). src/regions.js says which provinces have a page.
// Run it after new cams are placed (research/places-make.js), before the build. A cam a little off the coast goes to the nearest province.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'regions.json'), tmp = path.join(os.tmpdir(), 'wtc-cams-' + process.pid + '.json');
execFileSync(process.execPath, [path.join(HERE, '..', 'build.js')], { env: { ...process.env, WTC_DUMP: tmp }, stdio: ['ignore', 'ignore', 'inherit'] });
const cams = JSON.parse(fs.readFileSync(tmp)).filter(c => c.lat != null && c.country !== 'US' && c.loc !== 'tour'); fs.rmSync(tmp);
let old = {}; try { old = JSON.parse(fs.readFileSync(OUT)); } catch (e) { }
const r2 = n => Math.round(n * 100) / 100, got = {}, near = {}, todo = cams.filter(c => { const o = old[c.id]; if (o && o[3] === r2(c.lat) && o[4] === r2(c.lon)) { got[c.id] = o; return false; } return true; });
const inRing = (x, y, r) => { let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; return q; };
const segKm = (x, y, a, b) => { const k = Math.cos(y * Math.PI / 180), ax = (a[0] - x) * k, ay = a[1] - y, bx = (b[0] - x) * k, by = b[1] - y, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0; return Math.hypot(ax + t * dx, ay + t * dy) * 111.2; };
async function* provinces() {
  const r = await fetch('https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson'); if (!r.ok) throw new Error('map: ' + r.status);
  const dec = new TextDecoder(), CUT = '{"type":"Feature",'; let buf = '', on = false; const one = s => JSON.parse(CUT + s.replace(/,\s*$/, ''));
  for await (const ch of r.body) { buf += dec.decode(ch, { stream: true }); let i; while ((i = buf.indexOf(CUT)) >= 0) { const part = buf.slice(0, i); buf = buf.slice(i + CUT.length); if (on) yield one(part); on = true; } }
  if (on) yield JSON.parse(CUT + buf.replace(/\}\}\],"bbox":[\s\S]*$/, '}}').replace(/\]\s*\}\s*$/, ''));
}
let n = 0;
if (todo.length) for await (const f of provinces()) {
  n++; const p = f.properties, g = f.geometry; if (!g) continue; const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates, b = [181, 91, -181, -91];
  for (const q of polys) for (const [x, y] of q[0]) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  for (const c of todo) {
    if (got[c.id] || c.lon < b[0] - 0.4 || c.lon > b[2] + 0.4 || c.lat < b[1] - 0.25 || c.lat > b[3] + 0.25) continue;
    const tag = [p.name_en || p.name, p.region || '', p.geonunit || '', r2(c.lat), r2(c.lon)];
    if (polys.some(q => inRing(c.lon, c.lat, q[0]) && !q.slice(1).some(h => inRing(c.lon, c.lat, h)))) { got[c.id] = tag; continue; }
    let best = near[c.id] ? near[c.id].km : 25;
    for (const q of polys) for (let i = 1; i < q[0].length; i++) { const a = q[0][i - 1], e = q[0][i]; if (Math.min(a[1], e[1]) > c.lat + 0.25 || Math.max(a[1], e[1]) < c.lat - 0.25) continue; const d = segKm(c.lon, c.lat, a, e); if (d < best) { best = d; near[c.id] = { km: d, tag }; } }
  }
}
for (const id in near) if (!got[id]) got[id] = near[id].tag;
fs.writeFileSync(OUT, '{\n' + Object.keys(got).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(got[k])).join(',\n') + '\n}\n');
console.log(cams.length, 'cams outside the USA with a spot |', todo.length, 'looked up |', cams.filter(c => !got[c.id]).length, 'in no province');
