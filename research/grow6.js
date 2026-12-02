// Grow v6 (2 Dec 2026): the "spice". Indoor and odd cams that the OWNER streams themselves: their own house, a parish
// church, a bar, a barn, a workshop, a hamster cage. The site needs some spice.
// NEVER unsecured/private/Shodan/Insecam feeds, and never channels that restream other people's cameras.
// This script only GATHERS. It writes grow6-candidates.json for a hand review; nothing goes on the site from here.
//   node grow6.js            (safe to re-run; resumes from grow6-candidates.json)
const fs = require('fs');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const H = { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = s => { console.log(s); fs.appendFileSync('grow6-log.txt', s + '\n'); };
const OUT = 'grow6-candidates.json';

const QUERIES = [
  // churches, chapels, temples (the owner streams the inside all day)
  'church live cam 24/7', 'cathedral live cam', 'parish webcam live', 'parish church camera live', 'chapel live cam 24/7', 'adoration chapel live',
  'perpetual adoration live', 'monastery live cam', 'irish church webcam live', 'church ireland live camera', 'shrine live cam 24/7', 'temple live darshan 24/7',
  // people who stream their own home
  'inside my house live cam', 'my living room live cam 24/7', 'my house live cam 24/7', 'live cam my kitchen 24/7', 'my garage live cam 24/7', 'my workshop live cam',
  'my office live cam 24/7', 'my desk live cam 24/7', 'my window live cam 24/7', 'my garden shed live cam',
  // pets and small animals indoors
  'cat room live cam', 'kitten cam live 24/7', 'cat shelter live cam', 'cat cafe live cam', 'hamster cage live cam', 'rabbit live cam 24/7', 'guinea pig live cam',
  'parrot live cam 24/7', 'reptile room live cam', 'snake live cam 24/7', 'tarantula live cam', 'gecko live cam', 'tortoise live cam', 'rat cage live cam', 'ferret live cam',
  'chicken coop live cam', 'duck house live cam', 'ant colony live cam', 'fish tank live cam 24/7', 'reef tank live cam', 'dog daycare live cam', 'puppy room live cam',
  'hedgehog house live cam', 'mouse house live cam', 'nest box inside live cam', 'owl box live cam', 'bat box live cam', 'beehive inside live cam', 'egg incubator live cam',
  // barns
  'foaling cam live', 'horse barn live cam', 'lambing live cam', 'calving cam live', 'goat barn live cam', 'cow barn live cam', 'pig barn live cam', 'alpaca live cam', 'donkey sanctuary live cam',
  // bars, shops, studios, workshops
  'bar live cam', 'pub live cam', 'irish pub live cam', 'live cam bar stage', 'tavern live cam', 'tattoo shop live cam', 'barber shop live cam', 'record store live cam',
  'bakery live cam', 'restaurant kitchen live cam', 'coffee shop live cam', 'brewery live cam', 'distillery live cam', 'blacksmith forge live cam', 'glassblowing live cam',
  'pottery studio live cam', 'woodshop live cam', '3d printer live cam', 'print farm live cam', 'factory live cam', 'laundromat live cam', 'arcade live cam',
  'bowling alley live cam', 'pool hall live stream table', 'curling club live stream', 'ice rink live cam', 'climbing gym live cam', 'indoor skatepark live cam',
  'wedding chapel live cam', 'server room live cam', 'model railway live cam', 'model railroad layout live cam', 'pet shop live cam', 'aquarium shop live cam',
  'museum live cam', 'library live cam', 'art studio live cam 24/7', 'recording studio live cam',
  // plain odd
  'ghost cam live 24/7', 'haunted house live cam', 'paranormal live cam 24/7', 'cheese live cam', 'paint drying live stream', 'grass growing live cam', 'plant growing live cam',
  'mushroom growing live cam', 'worm farm live cam', 'vending machine live cam', 'claw machine live cam', 'clock live cam', 'weird live cam 24/7', 'boring live cam 24/7',
];

// Loose on purpose: only obvious non-cameras go. The hand review does the real filtering.
const JUNK = /(lofi|lo-fi|music mix|playlist|gameplay|\bgame\b|podcast|\bnews\b|walking tour|\bdrive\b|driving|replay|highlights|asmr|meditation|study with me|fortnite|minecraft|\bgta\b|roblox|dashcam|bodycam|\birl\b|football|soccer|\bnfl\b|\bnba\b|election|trump|biden|crypto|bitcoin|stocks?\b|tarot|horoscope|simulat|ai generated|sleep sounds|rain sounds|relaxing|fireplace|countdown|reaction|giveaway|unboxing|karaoke|dj set|bingo|slots?\b|casino|poker|trading)/i;
// Never for this site, whoever publishes it: children, bedrooms, bathrooms, care and medical settings, and the look of a restreamed security camera.
const NEVER = /(school|nursery|kindergarten|daycare(?! live cam)|playground|classroom|child|kids?\b|baby|toddler|bedroom|bathroom|shower|toilet|hospital|clinic|care home|nursing home|swimming pool|\bpool cam|changing|locker room|cctv|ip ?cam\b|security cam|surveillance|hacked|insecam)/i;

function walk(o, out) { if (!o || typeof o !== 'object') return; if (o.videoRenderer) out.push(o.videoRenderer); for (const k in o) walk(o[k], out); }
const text = t => t ? (t.simpleText || (t.runs || []).map(r => r.text).join('')) : '';
const un = t => { try { return JSON.parse('"' + t + '"'); } catch (e) { return t; } };
const get = async u => { try { return await (await fetch(u, { headers: H, signal: AbortSignal.timeout(25000) })).text(); } catch (e) { return ''; } };

async function search(q) {
  const html = await get('https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=EgJAAQ%253D%253D');
  const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s), out = [];
  if (!m) return null;                                  // no answer (throttled): the caller waits and tries again
  try { walk(JSON.parse(m[1]), out); } catch (e) { return null; }
  return out;
}
async function verify(c) {
  const html = await get('https://www.youtube.com/watch?v=' + c.videoId);
  if (!html.includes('ytInitialPlayerResponse')) return 'throttle';
  if (!/"isLiveNow":true/.test(html)) return 'not live';
  if (!/"playableInEmbed":true/.test(html)) return 'embed blocked';
  if (/"isFamilySafe":false/.test(html)) return 'not family safe';
  const d = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/); c.description = d ? un(d[1]).slice(0, 400) : '';
  const s = html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]*)"/); c.subscribers = s ? s[1] : '';
  c.channelId = (html.match(/"channelId":"(UC[\w-]{22})"/) || [])[1] || '';
  const st = (html.match(/"startTimestamp":"([^"]+)"/) || [])[1]; c.started = st || ''; c.days = st ? +((Date.now() - new Date(st)) / 864e5).toFixed(1) : null;
  const w = html.match(/"viewCount":\{"runs":\[\{"text":"([\d,]+)"/); if (w) c.watching = w[1] + ' watching';
  c.embeddable = true; c.liveNow = true; c.playableInEmbed = true; c.familySafe = true;
  return 'ok';
}
const chanLive = {};
async function liveOn(ch) {
  if (!ch) return [];
  if (chanLive[ch]) return chanLive[ch];
  const h = await get('https://www.youtube.com/channel/' + ch + '/streams'), out = [];
  for (const part of h.split('"videoRenderer":{').slice(1)) {
    const chunk = part.slice(0, 6000), id = (chunk.match(/"videoId":"([\w-]{11})"/) || [])[1], t = (chunk.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/) || [])[1];
    if (id && t && /"style":"LIVE"|"iconType":"LIVE"|BADGE_STYLE_TYPE_LIVE_NOW/.test(chunk)) out.push(un(t));
  }
  for (const chunk of h.split('"lockupViewModel":{').slice(1)) {
    const id = (chunk.match(/"contentId":"([\w-]{11})"/) || [])[1], t = (chunk.match(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/) || [])[1];
    if (id && t && /"text":"LIVE"|BADGE_STYLE_LIVE|"animatedText":"LIVE"/.test(chunk)) out.push(un(t));
  }
  return chanLive[ch] = out;
}

(async () => {
  const have = new Set(JSON.parse(fs.readFileSync('verified.json')).map(c => c.videoId));
  let BLOCK = { videoIds: [] }; try { BLOCK = JSON.parse(fs.readFileSync('blocklist.json')); } catch (e) {}
  const blocked = new Set(BLOCK.videoIds || []);
  let state = { searched: [], found: {}, checked: {} }; try { state = JSON.parse(fs.readFileSync(OUT)); } catch (e) {}
  const save = () => fs.writeFileSync(OUT, JSON.stringify(state, null, 1));
  let answered = 0, empty = 0;
  log(`grow6 start: ${QUERIES.length} queries, ${state.searched.length} already searched, ${Object.keys(state.found).length} found so far`);
  for (let i = 0; i < QUERIES.length; i++) {
    const q = QUERIES[i]; if (state.searched.includes(q)) continue;
    let vids = await search(q);
    for (let t = 0; vids === null && t < 3; t++) { log('no answer for "' + q + '", waiting'); await sleep(25000); vids = await search(q); }
    if (vids === null) continue;                          // still nothing: leave it for the next run
    answered++; if (!vids.length) empty++;
    for (const v of vids) {
      if (!v.videoId || have.has(v.videoId) || blocked.has(v.videoId)) continue;
      const title = text(v.title), ch = text(v.ownerText);
      if (JUNK.test(title) || NEVER.test(title + ' ' + ch)) continue;
      if (state.found[v.videoId]) { state.found[v.videoId].queries.push(q); continue; }
      state.found[v.videoId] = { videoId: v.videoId, title, channel: ch, watching: text(v.viewCountText), cat: 'other', queries: [q] };
    }
    state.searched.push(q);
    if ((i + 1) % 20 === 0) { log(`searched ${i + 1}/${QUERIES.length}, candidates ${Object.keys(state.found).length}`); save(); }
    await sleep(2600);
  }
  save(); log(`searches answered this run: ${answered} (${empty} with no videos)`);
  const cand = Object.values(state.found).filter(c => !state.checked[c.videoId]);
  log(`to check: ${cand.length}`);
  let ok = 0, throttled = 0;
  for (let i = 0; i < cand.length; i++) {
    const c = cand[i], r = await verify(c);
    if (r === 'throttle') { if (++throttled > 25) { log('too many throttles, stopping; re-run later'); break; } await sleep(15000); i--; continue; }
    state.checked[c.videoId] = r;
    if (r === 'ok') {
      if (NEVER.test(c.description || '')) state.checked[c.videoId] = 'never (description)';
      else if (c.days !== null && c.days < 2) state.checked[c.videoId] = 'started under 2 days ago';
      else { c.chanLive = (await liveOn(c.channelId)).slice(0, 12); ok++; await sleep(700); }
    }
    if ((i + 1) % 30 === 0) { log(`checked ${i + 1}/${cand.length}, kept ${ok}`); save(); }
    await sleep(1300);
  }
  save();
  const by = {}; Object.values(state.checked).forEach(r => by[r] = (by[r] || 0) + 1);
  log(`GROW6 FINISHED: ${JSON.stringify(by)}`);
})();
