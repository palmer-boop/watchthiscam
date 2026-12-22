// The scores the editors gave to the YouTube finds (research/net/yt2/scores.json, by video) go into looks.json (by cam). Run it after merge.js.
const fs = require('fs'), path = require('path'), R = __dirname, read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { return d; } };
const S = read('net/yt2/scores.json', {}), L = read('looks.json', {}), all = read('all-cams.json', []); let n = 0, ids = new Set(all.map(c => c.id));
for (const c of all) if (c.videoId && S[c.videoId] && L[c.id] !== S[c.videoId]) { L[c.id] = S[c.videoId]; n++; }
fs.writeFileSync(path.join(R, 'looks.json'), JSON.stringify(L).replace(/,/g, ',\n') + '\n');
console.log('scores set', n, '| looks', Object.keys(L).length, '| without a cam', Object.keys(L).filter(id => !ids.has(id)).length);
