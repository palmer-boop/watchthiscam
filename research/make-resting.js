// Resting cams: still on the site at the same address, but nobody is sent to them (walls, Surprise me, search, globe, surf page)
// and their page says so. Nothing is deleted. Reads the last look (net/find21/sweep2.json) and writes resting.json.
//   node research/make-resting.js        A cam that has come back since simply drops off the list on the next run.
const fs = require('fs'), path = require('path'), R = __dirname, DAY = 864e5;
const S = JSON.parse(fs.readFileSync(path.join(R, 'net/find21/sweep2.json'))), at = fs.statSync(path.join(R, 'net/find21/sweep2.json')).mtimeMs;
const cams = JSON.parse(fs.readFileSync(path.join(R, 'all-cams.json'))), out = {}, iso = t => new Date(t).toISOString().slice(0, 10);
for (const c of cams) {
  const r = S[c.id]; if (!r || (r.v && r.v !== c.videoId)) continue;   // moved to a new stream since: not resting
  if (r.k === 'img' && r.s === 'stale' && r.h > 168) out[c.id] = { last: iso(at - r.h * 36e5) };
  else if (r.k === 'img' && (r.s === 'gone' || r.s === 'stale' && r.h == null || r.c === 404)) out[c.id] = {};
  else if (r.k === 'yt' && ['ended', 'gone', 'noembed'].includes(r.s)) out[c.id] = r.s === 'noembed' && r.ps === 'OK' ? { yt: true } : {};   // yt = still live, only on YouTube
}
fs.writeFileSync(path.join(R, 'resting.json'), JSON.stringify(out, null, 1) + '\n'); console.log('resting:', Object.keys(out).length, 'of', cams.length);
