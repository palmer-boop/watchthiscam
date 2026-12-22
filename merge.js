// Merge YouTube cams (curated.json), other networks' live players (players.json) and raw image cams (raw-*.json)
// -> research/all-cams.json. Also keeps research/added.json (the day each cam first appeared on the site).
// node merge.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, 'research');
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(R, f))); } catch { return []; } };

let BLOCK = { imageUrls: [] }; try { BLOCK = JSON.parse(fs.readFileSync(path.join(R, 'blocklist.json'))); } catch (e) {}
const blockedUrl = new Set([...(BLOCK.imageUrls || []), ...(BLOCK.embedUrls || [])]);
// direct.json: cams added or changed by hand in their final form (21 Dec 2026). "replaces" = the old feed address they took over from.
// moved.json: the same camera twice, or a page that was not what it said (22 Dec 2026): old id -> [the page to go to, the feed it had]. build.js redirects the old address.
let MOVED = {}; try { MOVED = JSON.parse(fs.readFileSync(path.join(R, 'moved.json'))); } catch (e) {}
const movedVid = new Set(); for (const [, feed] of Object.values(MOVED)) /^[\w-]{11}$/.test(feed) ? movedVid.add(feed) : blockedUrl.add(feed);
const direct = read('direct.json').map(({ replaces, ...c }) => { (replaces || []).forEach(u => blockedUrl.add(u)); return c; }), directId = new Set(direct.map(c => c.id));
// open-cams.json rows can take over an existing page ("replaces" = that page's old feed address).
const OPEN = read('open-cams.json').map(({ replaces, ...c }) => { (replaces || []).forEach(u => blockedUrl.add(u)); return c; });
const yt = [...read('curated.json').map(c => ({ ...c, type: 'youtube' })).filter(c => !directId.has(c.id) && !movedVid.has(c.videoId)), ...direct.filter(c => c.type === 'youtube')];

// A cam keeps its id (and so its URL) for good: look up what it was called last time by its feed address.
const PREV = read('all-cams.json'), prevId = {};
for (const c of PREV) { const k = c.imageUrl || c.embedUrl; if (k) prevId[k] = c.id; }

// Prefer the re-verified file when present (dead URLs already dropped).
const pick = base => fs.existsSync(path.join(R, base + '.verified.json')) ? base + '.verified.json' : base + '.json';
const rawFiles = [pick('raw-gov'), pick('raw-tourism'), pick('more-raw'), pick('more-raw2'), pick('more-raw3'), pick('more-raw4'), pick('more-raw5'), pick('more-raw6'), pick('more-raw7'), pick('more-raw8'), pick('more-raw9'), pick('more-raw10'), pick('more-raw11'), pick('more-raw12'), pick('more-raw13'), pick('more-raw14')];
const slug = s => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cam').slice(0, 40);
const used = {};
yt.forEach(c => used[c.id] = 1);
direct.forEach(c => used[c.id] = 1);
Object.values(prevId).forEach(id => used[id] = used[id] || 2);   // 2 = reserved for its previous owner
function uid(name, key) {
  const old = prevId[key];
  if (old && used[old] === 2) { used[old] = 1; return old; }
  let s = slug(name), n = s, i = 2; while (used[n]) n = s + '-' + i++; used[n] = 1; return n;
}

// Other networks' own live players (ipcamlive, angelcam, rtsp.me ...): live video that is not YouTube.
const players = [], seenEmbed = new Set();
for (const c of read(pick('players'))) {
  if (!c || !c.embedUrl || !/^https:\/\//i.test(c.embedUrl) || blockedUrl.has(c.embedUrl) || seenEmbed.has(c.embedUrl)) continue;
  seenEmbed.add(c.embedUrl);
  players.push({
    id: uid(c.name || 'cam', c.embedUrl),
    name: (c.name || 'Live cam').slice(0, 60),
    country: (c.country || 'XX').toUpperCase().slice(0, 2),
    ...(c.state ? { state: c.state } : {}),
    category: (c.category || 'other').toLowerCase(),
    type: 'player',
    embedUrl: c.embedUrl,
    ...(c.thumbUrl ? { thumbUrl: c.thumbUrl } : {}),
    channel: c.operator || c.network || 'operator',
    network: c.network || '',
    source: c.sourcePage || c.embedUrl,
    ...(c.lat != null && c.lon != null ? { lat: +c.lat, lon: +c.lon } : {}),
  });
}

const raw = [];
const seenUrl = new Set();
for (const f of rawFiles) {
  for (const c of read(f)) {
    if (!c || !c.imageUrl || !/^https?:\/\//i.test(c.imageUrl) || blockedUrl.has(c.imageUrl)) continue;
    if (seenUrl.has(c.imageUrl)) continue; seenUrl.add(c.imageUrl);   // de-dupe image cams by URL
    raw.push({
      id: uid(c.name || c.location || 'cam', c.imageUrl),
      name: (c.name || c.location || 'Live cam').slice(0, 60),
      country: (c.country || 'XX').toUpperCase().slice(0, 2),
      category: (c.category || 'other').toLowerCase(),
      type: 'image',
      imageUrl: c.imageUrl,
      isMjpeg: !!c.isMjpeg,
      // Where a list does not say how often a picture changes: what the same operator says elsewhere, and five minutes for the rest. (It said ten seconds once, which was not true and loaded the same picture again and again.)
      refreshSeconds: Number(c.refreshSeconds) || (/trafficnz|s3-eu-west-1/.test(c.imageUrl) ? 120 : /digitraffic|volcanoes\.usgs/.test(c.imageUrl) ? 600 : /ipcamlive/.test(c.imageUrl) ? 10 : 300),
      channel: c.operator || 'operator',
      source: c.sourcePage || c.imageUrl,
      terms: c.terms || '',
      ...(c.lat != null && c.lon != null ? { lat: +c.lat, lon: +c.lon } : {}),
      ...(c.countryName ? { countryName: c.countryName } : {}),
    });
  }
}

// open-cams.json: cams from open-licence and operator-approved networks (22 Dec 2026), in their final form with fixed ids; research/networks.json holds each network's credit line.
const open = OPEN.filter(c => !blockedUrl.has(c.imageUrl) && !blockedUrl.has(c.videoUrl));
{ const taken = new Set(open.map(c => c.id)); for (const c of [...yt, ...players, ...direct, ...raw]) if (taken.has(c.id)) throw new Error('open-cams id already used: ' + c.id); }
const all = [...yt, ...players, ...direct.filter(c => c.type === 'player'), ...open.filter(c => c.type === 'player'), ...raw, ...direct.filter(c => c.type === 'image'), ...open.filter(c => c.type === 'image')];
// fixes.json: corrections by hand or by eye (kind, name, country, state, town, position), id -> { field: value, or null to drop it }.
let FIXES = {}; try { FIXES = JSON.parse(fs.readFileSync(path.join(R, 'fixes.json'))); } catch (e) {}
for (const c of all) for (const [k, v] of Object.entries(FIXES[c.id] || {})) { if (v === null) delete c[k]; else c[k] = v; if (k === 'country' && !('countryName' in FIXES[c.id])) delete c.countryName; }
const ids = new Set(); for (const c of all) { if (ids.has(c.id)) throw new Error('duplicate id: ' + c.id); ids.add(c.id); }
const moved = PREV.filter(c => (c.imageUrl || c.embedUrl) && ids.has(c.id) === false).length;
fs.writeFileSync(path.join(R, 'all-cams.json'), JSON.stringify(all, null, 1));

// First-seen dates. Everything that was on the site before this file existed counts as "from the start".
const ADDED_FILE = path.join(R, 'added.json'), START = '2026-10-26', today = new Date().toISOString().slice(0, 10);
let added = null; try { added = JSON.parse(fs.readFileSync(ADDED_FILE)); } catch (e) {}
if (!added) { added = {}; for (const c of PREV) added[c.id] = START; }
let fresh = 0; for (const c of all) if (!added[c.id]) { added[c.id] = today; fresh++; }
for (const k of Object.keys(added)) if (!ids.has(k)) delete added[k];
fs.writeFileSync(ADDED_FILE, JSON.stringify(added));

// Remember the pages that leave the site (dead streams): build.js redirects their old addresses to the country page.
{ const GONE_FILE = path.join(R, 'gone.json'); let gone = {}; try { gone = JSON.parse(fs.readFileSync(GONE_FILE)); } catch (e) {}
  // only cams that were really on the site count: what the published version (origin/main) had, or already had down as gone
  const pub = f => { try { return JSON.parse(require('child_process').execFileSync('git', ['show', 'origin/main:research/' + f], { cwd: R, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); } catch (e) { return null; } };
  const liveCams = pub('all-cams.json'), live = liveCams && new Set([...liveCams.map(c => c.id), ...Object.keys(pub('gone.json') || {})]);
  for (const c of PREV) if (!ids.has(c.id) && !MOVED[c.id]) gone[c.id] = c.country || 'XX';
  for (const id of Object.keys(gone)) if (ids.has(id) || (live && !live.has(id))) delete gone[id];
  fs.writeFileSync(GONE_FILE, JSON.stringify(gone, null, 1) + '\n'); }

console.log(`merged: ${yt.length} youtube + ${players.length} player + ${raw.length} raw image + ${open.length} open network = ${all.length} total`);
console.log(`new today: ${fresh} | gone since last merge: ${PREV.length ? PREV.filter(c => !ids.has(c.id)).length : 0}`);
