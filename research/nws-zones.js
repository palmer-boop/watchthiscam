// The forecast zone and the county of the US National Weather Service for every US cam (Puerto Rico and the US Virgin Islands too), for the page /live/storms.
// research/nws-zones.json: { "39.64,-106.37": ["COZ010", "COC037"] }, the spot rounded to three decimals first and then to two, exactly as build.js does it (rounded once, 150 cams were missed). Only new spots are asked for, one a second.
// A cam out on a pier or a beach can stand in a zone of the sea, and the warnings for the coast are for the land: then we look for the nearest land, and that spot is written down too: ["FLZ173", "FLC086", 25.79, -80.14].
//   node research/nws-zones.js <the cam list that build.js writes with WTC_DUMP, default %TEMP%/x9.json>
const fs = require('fs'), path = require('path'), F = path.join(__dirname, 'nws-zones.json'), L = JSON.parse(fs.readFileSync(process.argv[2] || process.env.TEMP + '/x9.json', 'utf8'));
let Z = {}; try { Z = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {}
const inUS = c => c.country === 'US' || (c.lat > 17.6 && c.lat < 18.6 && c.lon > -67.4 && c.lon < -64.5), r2 = v => (+(+v).toFixed(3)).toFixed(2), key = c => r2(c.mla ?? c.lat) + ',' + r2(c.mln ?? c.lon), wait = ms => new Promise(r => setTimeout(r, ms));
const save = () => fs.writeFileSync(F, '{\n' + Object.keys(Z).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(Z[k])).join(',\n') + '\n}\n');
(async () => {
  const todo = [...new Set(L.filter(c => c.lat != null && inUS(c)).map(key))].filter(k => !Z[k]); console.log(todo.length, 'spots to ask for,', Object.keys(Z).length, 'known'); let n = 0, bad = 0;
  for (const k of todo) {
    try {
      const r = await fetch('https://api.weather.gov/points/' + k.split(',').map(Number).join(','), { headers: { 'User-Agent': 'news-event-reader/1.0', Accept: 'application/geo+json' } });
      if (r.status === 403 || r.status === 429) { console.log('refused:', r.status, '- stopped'); break; }
      if (r.ok) { const p = (await r.json()).properties, last = u => (u || '').split('/').pop(); Z[k] = [last(p.forecastZone), last(p.county)]; n++; } else { bad++; console.log(k, r.status); if (r.status === 404) Z[k] = ['', '']; }
    } catch (e) { bad++; console.log(k, e.message); if (bad > 25) break; }
    if (n % 50 === 0) save(); await wait(900);
  }
  save(); console.log('done:', n, 'new,', bad, 'without an answer,', Object.keys(Z).length, 'spots in the file');
  // the spots in the sea (or just over a border)
  const sea = z => !z || /^(AM|AN|GM|LC|LE|LH|LM|LO|LS|PH|PK|PM|PS|PZ|SL)Z/.test(z), dry = Object.keys(Z).filter(k => !sea(Z[k][0])).map(k => k.split(',').map(Number)), wet = Object.keys(Z).filter(k => sea(Z[k][0])); let found = 0, asked = 0, stop = false; console.log(wet.length, 'spots in the sea');
  for (const k of wet) {
    const [la, lo] = k.split(',').map(Number), s = Math.cos(la * Math.PI / 180), to = dry.map(d => [d[0] - la, (d[1] - lo) * s]).sort((x, y) => Math.hypot(...x) - Math.hypot(...y))[0], r = Math.hypot(...to) || 1, steps = [];
    if (r < 1.5) for (const d of [.012, .025, .05]) steps.push([to[0] / r * d, to[1] / r * d]);
    for (const d of [.015, .03, .06, .12]) for (let a = 0; a < 8; a++) steps.push([Math.sin(a * Math.PI / 4) * d, Math.cos(a * Math.PI / 4) * d]);
    for (const [y, x] of steps) {
      const a = +(la + y).toFixed(3), b = +(lo + x / s).toFixed(3); asked++; await wait(900);
      try {
        const q = await fetch('https://api.weather.gov/points/' + a + ',' + b, { headers: { 'User-Agent': 'news-event-reader/1.0', Accept: 'application/geo+json' } });
        if (q.status === 403 || q.status === 429) { console.log('refused:', q.status, '- stopped'); stop = true; break; }
        if (!q.ok) continue; const p = (await q.json()).properties, last = u => (u || '').split('/').pop(); if (!sea(last(p.forecastZone))) { Z[k] = [last(p.forecastZone), last(p.county), a, b]; found++; break; }
      } catch (e) { console.log(k, e.message); }
    }
    if (stop) break; if (sea(Z[k][0])) console.log(k, 'no land near it'); if (found % 20 === 0) save();
  }
  save(); console.log('land found for', found, 'of', wet.length, 'with', asked, 'questions'); console.log('all done');
})();
