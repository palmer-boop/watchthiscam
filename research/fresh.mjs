// Which photo cams still change? Looks at every photo cam's picture and remembers a fingerprint; run it again hours later and it knows which ones stand still.
// node research/fresh.mjs look     fetch all pictures once (about 2 minutes), add a line per cam to research/net/fresh/seen.json: { url: [[time, fingerprint, bytes], ...] } (the last 6 looks)
// node research/fresh.mjs report   cams whose picture was the same in two looks 20 hours apart or more -> research/net/fresh/frozen.json
import fs from 'fs'; import crypto from 'crypto';
const F = 'research/net/fresh/seen.json'; fs.mkdirSync('research/net/fresh', { recursive: true }); let S = {}; try { S = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {}
const NO_ROBOTS = new Set(Object.entries(JSON.parse(fs.readFileSync('research/networks.json', 'utf8'))).filter(([, n]) => n.noRobots).map(([k]) => k));   // PhenoCam: pictures are for people's browsers, not for our scripts
const all = JSON.parse(fs.readFileSync('research/all-cams.json', 'utf8')).filter(c => c.type === 'image' && c.imageUrl && !c.strip && !c.isMjpeg && !NO_ROBOTS.has(c.net));
if (process.argv[2] === 'look') {
  const by = {}; for (const c of all) { let h = '?'; try { h = new URL(c.imageUrl).host; } catch (e) {} (by[h] = by[h] || []).push(c); }
  const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', t0 = Date.now(); let ok = 0, bad = 0, skip = 0;
  // at most 3 at a time per host, 14 in all
  let run = 0; const wait = []; const slot = async () => { if (run >= 14) await new Promise(r => wait.push(r)); run++; }, free = () => { run--; const w = wait.shift(); if (w) w(); };
  await Promise.all(Object.values(by).flatMap(list => { let i = 0; return Array.from({ length: Math.min(3, list.length) }, async () => { while (i < list.length) { const c = list[i++], u = c.thumbUrl && /foto-webcam|usgs/.test(c.net || '') ? c.thumbUrl : c.imageUrl, o = S[c.imageUrl] || []; if (o.length && Date.now() - o[o.length - 1][0] < 18e5) { skip++; continue; }
    await slot(); try { const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); if (!r.ok || !/image/.test(r.headers.get('content-type') || '')) { r.body?.cancel(); throw 'http ' + r.status; } const b = Buffer.from(await r.arrayBuffer()); o.push([Date.now(), crypto.createHash('sha1').update(b).digest('hex').slice(0, 12), b.length]); ok++; } catch (e) { o.push([Date.now(), 0, String(e).slice(0, 40)]); bad++; } free(); S[c.imageUrl] = o.slice(-6); } }); }));
  fs.writeFileSync(F, JSON.stringify(S)); console.log('looked at', ok, 'no picture', bad, 'looked at just now', skip, Math.round((Date.now() - t0) / 1000) + ' s');
} else {
  const out = []; for (const c of all) { const o = (S[c.imageUrl] || []).filter(x => x[1]); if (o.length < 2) continue; const last = o[o.length - 1]; let since = last[0]; for (let k = o.length - 1; k >= 0 && o[k][1] === last[1]; k--) since = o[k][0]; const h = (last[0] - since) / 36e5; if (h >= 1) out.push({ id: c.id, name: c.name, h: +h.toFixed(1), url: c.imageUrl }); }
  out.sort((a, b) => b.h - a.h); fs.writeFileSync('research/net/fresh/frozen.json', JSON.stringify(out, null, 1)); console.log('stand still for 20 hours or more:', out.filter(x => x.h >= 20).length, '| for an hour or more:', out.length); console.log(out.slice(0, 60).map(x => x.h + ' h ' + x.id).join('\n'));
}
