// Takes the checked finds of the camera hunts (one final.json per source) into research/open-cams.json, which merge.js adds to the site.
// node research/gen-open.js <folder with <source>/final.json> [source source ...]
// A cam keeps its id for ever: one we already have (same picture, video or player address) keeps its row's id. Every cam needs a network with a credit
// line in research/networks.json, found by the host of its picture; an unknown host stops the run, so nothing goes in without its licence line.
// --exact also takes out what a second check has rejected: cams of the networks in the named sources that no final.json has any more.
const fs = require('fs'), path = require('path');
const R = __dirname, read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { return d; } };
const exact = process.argv.includes('--exact'), args = process.argv.slice(2).filter(a => a !== '--exact'), dir = args[0], only = args.slice(1);
const NETS = read('networks.json', {}), old = read('open-cams.json', []), all = read('all-cams.json', []), gone = read('gone.json', {}), looks = read('looks.json', {});
const ownPlayer = u => !!u && Object.values(NETS).some(n => [].concat(n.page || []).some(p => u.startsWith(p.split('*')[0])));   // a network that shows its cams in its own player or behind its own link
const key = c => ownPlayer(c.playerUrl) ? c.playerUrl : c.videoUrl || c.imageUrl || c.playerUrl;
const host = u => { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return ''; } };
const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/ð/gi, 'd').replace(/þ/gi, 'th').replace(/æ/gi, 'ae').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cut = s => { if (s.length <= 56) return s; const t = s.slice(0, 57); return t.slice(0, t.lastIndexOf('-')); };
// The hunters write plain letters; research/accents.json gives each country's place names their own letters back (whole words only).
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ð/g, 'd').replace(/Ð/g, 'D').replace(/þ/g, 'th').replace(/Þ/g, 'Th').replace(/æ/g, 'ae').replace(/Æ/g, 'Ae').replace(/ø/g, 'o').replace(/Ø/g, 'O');
const ACC = {}; for (const [cc, l] of Object.entries(read('accents.json', {}))) ACC[cc] = l.split(' ').map(w => { const [good, was] = w.replace(/_/g, ' ').split('='); return [new RegExp('(?<![\\p{L}])' + (was || plain(good)) + '(?![\\p{L}])', 'gu'), good]; });
const own = (s, cc) => (ACC[cc] || []).reduce((t, [re, w]) => t.replace(re, w), s);
const tidy = s => String(s || '').replace(/\s+[–—]\s+/g, ', ').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
const mine = new Map(old.map(c => [key(c), c])), openIds = new Set(old.map(c => c.id));
const taken = new Set([...all.filter(c => !openIds.has(c.id)).map(c => c.id), ...Object.keys(gone), ...old.map(c => c.id)]);
const haveUrl = new Set(all.filter(c => !openIds.has(c.id)).flatMap(c => [c.imageUrl, c.videoUrl, c.embedUrl]).filter(Boolean));
const out = new Map(old.map(c => [key(c), c])); let added = 0, kept = 0; const bad = [], hosts = {}, touched = new Set(), wanted = new Set();
for (const src of fs.readdirSync(dir)) {
  const f = path.join(dir, src, 'final.json'); if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, 'utf8')), rows = Array.isArray(j) ? j : j.picks || j.cams || j.final || [];
  rows.forEach(p => wanted.add(key(p))); if (only.length && !only.includes(src)) continue;
  for (const p of rows) {
    const k = key(p), hs = [p.imageUrl, p.videoUrl, p.playerUrl].filter(Boolean).map(host);
    const net = Object.keys(NETS).find(n => [].concat(NETS[n].host).some(h => hs.some(x => x === h.replace(/^www\./, '') || x.endsWith('.' + h.replace(/^www\./, '')))) && (!NETS[n].match || new RegExp(NETS[n].match, 'i').test((p.operator || '') + ' ' + k)));
    if (!net) { hosts[hs[0]] = (hosts[hs[0]] || 0) + 1; continue; }
    if (NETS[net].skip) { bad.push('waits, ' + NETS[net].skip + ': ' + p.name); continue; }
    if (haveUrl.has(p.imageUrl) || haveUrl.has(p.videoUrl)) { bad.push('already on the site: ' + p.name); continue; }
    if (!p.name || !p.category || p.lat == null || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || !/^https:/.test(k)) { bad.push('row not complete: ' + p.name + ' ' + k); continue; }
    const was = mine.get(k); let id = was && was.id;
    if (!id) { const base = cut(slug(p.name)); id = base; for (let n = 2; taken.has(id); n++) id = p.area && n === 2 && !base.includes(slug(p.area)) ? cut(base + '-' + slug(p.area)) : base.slice(0, 52) + '-' + n; taken.add(id); added++; } else kept++;
    const O = s => own(tidy(s), p.country);
    const c = { id, name: O(p.name), country: p.country || 'XX', category: p.category, type: p.videoUrl || (p.playerUrl && !NETS[net].page) ? 'player' : 'image', net };
    if (p.rough) c.rough = 1; if (p.countryName) c.countryName = p.countryName; if (p.state) c.state = p.state; if (p.area) c.area = O(p.area);
    if (c.type === 'image') { c.imageUrl = p.imageUrl; c.refreshSeconds = p.refreshSeconds || 600; if (p.isMjpeg) c.isMjpeg = true; if (p.playerUrl) c.playerUrl = p.playerUrl; }
    else if (p.videoUrl) { c.direct = true; c.videoUrl = p.videoUrl; c.network = p.operator; if (p.moving) c.moving = 1; c.embedUrl = (p.moving ? '/moving?v=' : '/play?v=') + encodeURIComponent(p.videoUrl) + (p.imageUrl ? '&s=' + encodeURIComponent(p.imageUrl) : ''); }
    else { c.embedUrl = c.playerUrl = p.playerUrl; c.network = p.network || NETS[net].name; }
    const th = p.thumbUrl || (c.type === 'player' ? p.imageUrl : ''); if (th && th !== c.imageUrl) c.thumbUrl = th;
    if (p.replayUrl) c.replayUrl = p.replayUrl; if (p.strip) c.strip = p.strip; if (p.bars) c.bars = 1;
    Object.assign(c, { channel: O(p.operator || NETS[net].name), source: p.sourcePage, lat: +(+p.lat).toFixed(5), lon: +(+p.lon).toFixed(5) });
    if (p.tags && p.tags.length) c.tags = p.tags; if (p.why) c.why = O(p.why); if (NETS[net].ownTerms && p.terms) c.credit = O(p.terms).replace(/[.,;]?\s*(licen[cs]e:? )?CC BY(-SA)? 4\.0\.?$/i, '').replace(/\.$/, '');
    out.set(k, c); touched.add(net); if (p.score) looks[id] = p.score;
  }
}
const dropped = []; if (exact) for (const [k, c] of out) if (touched.has(c.net) && !wanted.has(k) && !c.id.startsWith('fw-')) { dropped.push(c.id); out.delete(k); delete looks[c.id]; }
if (Object.keys(hosts).length) { console.log('NO CREDIT LINE for these hosts (add them to research/networks.json first):', JSON.stringify(hosts)); process.exitCode = 1; }
else { for (const c of out.values()) for (const k of ['name', 'area', 'why', 'channel', 'credit']) if (c[k]) c[k] = own(c[k], c.country);
  fs.writeFileSync(path.join(R, 'open-cams.json'), '[\n' + [...out.values()].map(c => JSON.stringify(c)).join(',\n') + '\n]\n'); fs.writeFileSync(path.join(R, 'looks.json'), JSON.stringify(looks).replace(/,/g, ',\n') + '\n'); }
console.log('new', added, '| kept', kept, '| all open cams', out.size, '| left out', bad.length, '| taken out again', dropped.length); if (dropped.length) console.log(dropped.join('\n')); if (bad.length) console.log(bad.slice(0, 20).join('\n'));
