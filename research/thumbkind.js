// Which YouTube cams show a real, fresh frame on their card, and which show a cover picture their owner uploaded (often an advert with big
// writing)? YouTube keeps a live frame for 5 minutes (max-age=300) and an uploaded cover for 2 hours (max-age=7200), so one small header
// request per cam tells them apart. Checked by eye on 16 cams, 22 Dec 2026. A cover can also be kept for only 5 minutes: then the number of
// the picture (ETag) gives it away. A cover's number is the second it was uploaded (1797876346), a live frame's is a small count (24 Dec 2026).
// node research/thumbkind.js [all]    writes research/thumbkind.json  { videoId: 1 live frame | 0 cover }; without "all" it only asks about new ones
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, 'thumbkind.json');
let K = {}; try { K = JSON.parse(fs.readFileSync(F, 'utf8')); } catch (e) {}
const ids = JSON.parse(fs.readFileSync(path.join(__dirname, 'all-cams.json'))).filter(c => c.type === 'youtube').map(c => c.videoId);
const todo = process.argv[2] === 'all' ? ids : ids.filter(v => K[v] == null);
const have = new Set(ids); for (const v of Object.keys(K)) if (!have.has(v)) delete K[v];
let n = 0, odd = 0, i = 0; const TAGS = {};
async function lane() {
  while (i < todo.length) {
    const v = todo[i++];
    try {
      const r = await fetch(`https://i.ytimg.com/vi/${v}/mqdefault.jpg`, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
      const age = +((r.headers.get('cache-control') || '').match(/max-age=(\d+)/) || [])[1], tag = +((r.headers.get('etag') || '').match(/\d+/) || [0])[0];
      if (process.env.TAGS) TAGS[v] = [age, tag];
      if (r.status === 200 && age === 300) K[v] = tag > 1e9 ? 0 : 1; else if (r.status === 200 && age >= 3600) K[v] = 0; else odd++;
    } catch (e) { odd++; }
    if (++n % 300 === 0) console.log(n, 'of', todo.length);
    await new Promise(r => setTimeout(r, 120));
  }
}
Promise.all([1, 2, 3, 4].map(lane)).then(() => {
  if (process.env.TAGS) fs.writeFileSync(process.env.TAGS, JSON.stringify(TAGS));
  fs.writeFileSync(F, JSON.stringify(K).replace(/,/g, ',\n') + '\n');
  const v = Object.values(K); console.log('live frame:', v.filter(x => x === 1).length, '| cover:', v.filter(x => x === 0).length, '| no answer:', odd);
});
