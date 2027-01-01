// Tell Bing / Yandex (IndexNow) about the pages that CHANGED, and only those.
// Bing Webmaster flagged the old habit (the whole sitemap, several times a day) as "IndexNow batch mode".
//   node indexnow.js          send the pages whose <lastmod> in the live sitemap is newer than what was last sent
//   node indexnow.js --look   only say what would be sent
//   node indexnow.js --all    send everything (only after a change that really touched every page)
// What was sent is remembered in indexnow-sent.json (kept on this computer, not in the repository). If that file is
// missing, this run only records the live sitemap and sends nothing, so a fresh checkout can never re-send the lot.
const fs = require('fs'), path = require('path');
const HOST = 'www.watchthiscam.com', KEY = 'f8abc081b4c199219daf3bae5f931fac', SENT = path.join(__dirname, 'indexnow-sent.json');
(async () => {
  let live; try { live = await require('./sitemap-read.js').fromWeb(`https://${HOST}`, { headers: { 'Cache-Control': 'no-cache' } }); }
  catch (e) { console.log(`the live sitemap could not be read in full (${e.message}): nothing sent, nothing recorded`); return; }
  let sent = null; try { sent = JSON.parse(fs.readFileSync(SENT, 'utf8')); } catch (e) {}
  const look = process.argv.includes('--look'), save = o => fs.writeFileSync(SENT, JSON.stringify(o, null, 0).replace(/",/g, '",\n') + '\n');
  if (!sent && !look && !process.argv.includes('--all')) { save(Object.fromEntries(live)); console.log('first run here: recorded', live.length, 'addresses, sent none'); return; }
  sent = sent || {};
  const urls = process.argv.includes('--all') ? live.map(l => l[0]) : live.filter(([u, day]) => !(u in sent) || (day && sent[u] !== day)).map(l => l[0]);
  console.log('addresses in the live sitemap:', live.length, '| changed since last sent:', urls.length);
  if (look) console.log(urls.slice(0, 20).join('\n'));
  if (!urls.length || look) return;
  let ok = true;
  for (let i = 0; i < urls.length; i += 5000) {
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(i, i + 5000) }) });
    console.log('sent', Math.min(urls.length, i + 5000) - i, '->', r.status, r.statusText);
    if (r.status >= 300) ok = false;
  }
  if (ok) { const day = Object.fromEntries(live); for (const u of urls) sent[u] = day[u]; for (const u of Object.keys(sent)) if (!(u in day)) delete sent[u]; save(sent); }
  else console.log('not recorded as sent, so the next run tries again');
})();
