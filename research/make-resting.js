// Resting cams: still on the site at the same address, but nobody is sent to them (walls, Surprise me, search, globe, surf page)
// and their page says so. Nothing is deleted. Reads the last look (net/find21/sweep2.json) and writes resting.json.
//   node research/make-resting.js        A cam that has come back since simply drops off the list on the next run.
const fs = require('fs'), path = require('path'), R = __dirname, DAY = 864e5;
const S = JSON.parse(fs.readFileSync(path.join(R, 'net/find21/sweep2.json'))), at = fs.statSync(path.join(R, 'net/find21/sweep2.json')).mtimeMs;
const cams = JSON.parse(fs.readFileSync(path.join(R, 'all-cams.json'))), out = {}, iso = t => new Date(t).toISOString().slice(0, 10);
let CH = {}; try { CH = JSON.parse(fs.readFileSync(path.join(R, 'channel-live.json'))); } catch (e) {}   // cams played through their channel: their video id changes all the time, so an old look at it says nothing
for (const c of cams) {
  const r = S[c.id]; if (!r || (r.v && r.v !== c.videoId) || CH[c.id]) continue;   // moved to a new stream since: not resting
  if (r.k === 'img' && r.s === 'stale' && r.h > 168) out[c.id] = { last: iso(at - r.h * 36e5) };
  else if (r.k === 'img' && (r.s === 'gone' || r.s === 'stale' && r.h == null || r.c === 404)) out[c.id] = {};
  else if (r.k === 'yt' && ['ended', 'gone', 'noembed'].includes(r.s)) out[c.id] = r.s === 'noembed' && r.ps === 'OK' ? { yt: true } : {};   // yt = still live, only on YouTube
}
// A newer look at the age of the pictures alone (net/ny28/picage.mjs) wins over the sweep, both ways. A picture that is more than three days old is no view of now.
// Pictures from our own /pic/ addresses count only when they are old: a new one is not known to the live site yet. And a picture that is the same, byte for byte, for three days
// (fresh.mjs look, then report) stands still, whatever date its server gives.
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(R, f))); } catch (e) { return {}; } }, P = read('net/fresh/pic-age.json'), Z = read('net/fresh/frozen.json'), still = new Map((Array.isArray(Z) ? Z : []).filter(z => z.h >= 72).map(z => [z.id, z.url]));
for (const c of cams) { if (c.type !== 'image') continue; const p = P[c.id], froz = still.get(c.id) === c.imageUrl;
  if (p && p.at > at && p.u === c.imageUrl) { if (p.s === 'stale') out[c.id] = { last: iso(p.at - p.h * 36e5) }; else if (p.s === 'gone' && !/watchthiscam\.com\/pic\//.test(p.u)) out[c.id] = {}; else if (p.s === 'ok' && !froz) delete out[c.id]; }
  if (froz && !out[c.id]) out[c.id] = {}; }
// The calm look at the YouTube pages (slowyt.mjs) is newer than the sweep above, so it wins, both ways.
let Y = {}; try { Y = JSON.parse(fs.readFileSync(path.join(R, 'net/fresh/yt-slow.json'))); } catch (e) {}
for (const c of cams) { const y = c.videoId && Y[c.videoId]; if (!y || y.at < at || CH[c.id]) continue; if (y.s === 'live') delete out[c.id]; else if (y.s === 'noembed') out[c.id] = { yt: true }; else if (y.s === 'ended' || y.s === 'gone') out[c.id] = {}; }
// Put to rest by hand, because somebody looked: a frozen picture, a "temporarily unavailable" card. { id: { last: date of the last real picture, if known, seen: date we looked, why } }
const H = JSON.parse(fs.readFileSync(path.join(R, 'resting-hand.json'))), ids = new Set(cams.map(c => c.id));
// own = the owner's page: its terms do not let other sites show the picture, so our page only links there. With turn: no ban, but a new stream under a new address every few hours (turn: 1) or as often as turn says ("every morning").
// yt = its owner has switched off showing it on other websites: our page says so and links to YouTube.
// until = the day it may come back by itself (polar night); note = the reason in plain words, shown on its page.
for (const [id, h] of Object.entries(H)) if (ids.has(id) && (!out[id] || h.own || h.note || h.yt) && !(h.until && h.until <= iso(Date.now()))) out[id] = h.own ? { own: h.own, ...(h.turn ? { turn: h.turn } : {}) } : h.yt ? { yt: true } : h.note ? { note: h.note, ...(h.noplay ? { noplay: 1 } : {}) } : h.last ? { last: h.last } : {};
// Pictures that are only a card, "Temporarily unavailable" and the like: research/cards.json has the pattern of each card, net/twins/look.py takes the pattern of every cam.
const CARDS = JSON.parse(fs.readFileSync(path.join(R, 'cards.json'))); let L = {}; try { L = JSON.parse(fs.readFileSync(path.join(R, 'net/twins/looks.json'))); } catch (e) {}
const off = (p, q) => { let n = BigInt('0x' + p) ^ BigInt('0x' + q), k = 0; while (n) { k += Number(n & 1n); n >>= 1n; } return k; };
for (const c of cams) { const l = (L[c.id] || []).slice(-1)[0]; if (l && !out[c.id] && CARDS.some(k => Math.abs(k.light - l[2]) < 9 && off(k.pattern, l[1]) <= 8)) out[c.id] = {}; }
// since = the day we first put it to rest. After three weeks its page is kept but no longer offered to Google (build.js).
let was = {}; try { was = JSON.parse(fs.readFileSync(path.join(R, 'resting.json'))); } catch (e) {} for (const id in out) out[id].since = (was[id] || {}).since || iso(Date.now());
fs.writeFileSync(path.join(R, 'resting.json'), JSON.stringify(out, null, 1) + '\n'); console.log('resting:', Object.keys(out).length, 'of', cams.length);
