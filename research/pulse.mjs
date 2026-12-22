// Is each YouTube stream still running? YouTube makes a small picture of a running stream every few minutes (mqdefault_live.jpg). Look twice, half an hour or more apart:
// the ones whose picture has not changed have most likely stopped, and only those need a full look at the watch page (which YouTube limits to a few hundred an hour).
// Only for streams with a real picture of the moment (research/thumbkind.json = 1): where the owner uploaded a cover, YouTube always sends that cover, so nothing can be said from it (use slowyt.mjs).
//   node research/pulse.mjs look      about 2 minutes, 30 MB      node research/pulse.mjs report     prints the still ones, writes research/net/fresh/pulse-still.json
import fs from 'node:fs'; import crypto from 'node:crypto';
const F = 'research/net/fresh/pulse.json', J = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } }; fs.mkdirSync('research/net/fresh', { recursive: true });
const S = J(F, {}), rest = J('research/resting.json', {}), K = J('research/thumbkind.json', {}), all = J('research/all-cams.json').filter(c => c.videoId && K[c.videoId] === 1);
if (process.argv[2] === 'look') {
  let i = 0, slow = 0; const n = {}, t0 = Date.now();
  await Promise.all(Array.from({ length: 12 }, async () => { while (i < all.length && slow < 8) { const c = all[i++]; let h = 0; for (let k = 0; k < 3; k++) { try { const r = await fetch(`https://i.ytimg.com/vi/${c.videoId}/mqdefault_live.jpg`, { signal: AbortSignal.timeout(15000) }); if (r.status === 429) { slow++; await new Promise(z => setTimeout(z, 20000)); continue; } const b = Buffer.from(await r.arrayBuffer()); n[r.status] = (n[r.status] || 0) + 1; h = r.ok ? crypto.createHash('sha1').update(b).digest('hex').slice(0, 10) : 0; break; } catch (e) {} } (S[c.videoId] = (S[c.videoId] || []).slice(-5)).push([Date.now(), h]); } }));
  fs.writeFileSync(F, JSON.stringify(S)); console.log(all.length, JSON.stringify(n), Math.round((Date.now() - t0) / 1000) + ' s', slow >= 8 ? 'STOPPED, too fast' : '');
} else {
  const still = []; for (const c of all) { const o = S[c.videoId] || []; if (!o.length) continue; const last = o[o.length - 1]; let since = last[0]; for (let k = o.length - 1; k >= 0 && o[k][1] === last[1]; k--) since = o[k][0]; const min = Math.round((last[0] - since) / 6e4); if (!last[1] || min >= 25) still.push({ id: c.id, v: c.videoId, name: c.name, ch: c.channel, min: last[1] ? min : null, resting: !!rest[c.id] }); }
  fs.writeFileSync('research/net/fresh/pulse-still.json', JSON.stringify(still, null, 1)); console.log('still:', still.length, '| of these already resting', still.filter(x => x.resting).length); for (const x of still.filter(x => !x.resting)) console.log(x.min == null ? 'no picture' : x.min + ' min', '|', x.id, '|', x.name.slice(0, 60), '|', (x.ch || '').slice(0, 30));
}
