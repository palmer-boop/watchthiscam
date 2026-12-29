// Where is the newest picture? Some public services give every picture a name of its own, with the time in it, so there is no fixed address
// to show. Their own page always names the newest one. We read that page, and functions/pic/[id].js sends the visitor's browser straight
// to the owner's picture. No picture is copied or kept here, and an address is only used if it looks exactly like that owner's pictures.
//
// Pictures are asked for as /pic/<source>-<key>, for example /pic/jma-30601. Times are in seconds:
//   ask = how long we trust the last answer before we look at the owner's page again
//   old = a picture taken longer ago than this is not shown any more: the camera has stopped
const at = (s, zone) => { const m = /(\d{4})(\d\d)(\d\d)_?(\d\d)(\d\d)(\d\d)?/.exec(s); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], m[4] - zone, +m[5], +(m[6] || 0)) : 0; };
const sgCam = (t, k) => { try { return JSON.parse(t).items[0].cameras.find(c => c.camera_id === k) || {}; } catch (e) { return {}; } };
export const SOURCES = {
  // Japan Meteorological Agency, volcano cameras: a new picture every two minutes
  jma: { key: /^\d{5}$/, page: k => 'https://www.data.jma.go.jp/vois/data/obs/volcam/volcam.php?VC=' + k, ask: 240, old: 6 * 3600,
    find: t => (/file_array\[0\]\s*=\s*"\.\.\/(camera\/\w+\/\d{14}\.jpg)"/.exec(t) || [])[1], base: 'https://www.data.jma.go.jp/vois/data/obs/',
    ok: /^https:\/\/www\.data\.jma\.go\.jp\/vois\/data\/obs\/camera\/\w+\/\d{14}\.jpg$/, time: u => at(u.split('/').pop(), 9) },
  // Ministry of the Environment of Japan, nature cameras: a new picture every hour
  moe: { key: /^\d{2,3}$/, page: k => 'https://www.sizenken.biodic.go.jp/view_new.php?no=' + k, ask: 900, old: 26 * 3600,
    find: (t, k) => (new RegExp('<img src="\\./(camera_img/' + k + '_c/image/\\d{4}/\\d\\d/\\d\\d/NCS\\d{15,17}\\.jpg)"').exec(t) || [])[1], base: 'https://www.sizenken.biodic.go.jp/',
    ok: /^https:\/\/www\.sizenken\.biodic\.go\.jp\/camera_img\/\d+_c\/image\/\d{4}\/\d\d\/\d\d\/NCS\d{15,17}\.jpg$/, time: u => at(u.split('/NCS').pop(), 9) },
  // Ministry of Environment, Taiwan, air quality stations: a new picture every ten minutes, one page for all of them
  tw: { key: /^\d{3}$/, page: () => 'https://airtw.moenv.gov.tw/ajax.aspx?Target=SitePhoto', ask: 300, old: 6 * 3600,
    find: (t, k) => (new RegExp('(AirSitePic/\\d{8}/' + k + '-\\d{12}\\.jpg)').exec(t) || [])[1], base: 'https://airtw.moenv.gov.tw/',
    ok: /^https:\/\/airtw\.moenv\.gov\.tw\/AirSitePic\/\d{8}\/\d{3}-\d{12}\.jpg$/, time: u => at(u.split('-').pop(), 8) },
  // Icelandic Meteorological Office: every ten minutes, Surtsey every hour by day. The newest picture stands last.
  imo: { key: /^(reykjavik|manarbakki|surtsey)$/, page: k => 'https://en.vedur.is/weather/observations/webcams/' + k + '/', ask: 600, old: 26 * 3600,
    find: (t, k) => (t.match(new RegExp('photos/' + { reykjavik: 'cam1_rvk', manarbakki: 'camManarbakki', surtsey: 'camN_surt' }[k] + '/\\d{8}_\\d{4}\\.jpg', 'g')) || []).sort().pop(), base: 'https://en.vedur.is/',
    ok: /^https:\/\/en\.vedur\.is\/photos\/cam\w+\/\d{8}_\d{4}\.jpg$/, time: u => at(u.split('/').pop(), 0) },
  // Land Transport Authority, Singapore: about every five minutes. One open list (data.gov.sg) for all its cameras, with the time of each picture.
  // On some days a list names only some of them, and the next list others. The service keeps its older lists, so a camera that is missing now is looked up a little further back.
  sg: { key: /^\d{4}$/, page: () => 'https://api.data.gov.sg/v1/transport/traffic-images', ask: 120, old: 3 * 3600,
    back: now => [5, 10, 15, 25, 40, 60, 90].map(min => 'https://api.data.gov.sg/v1/transport/traffic-images?date_time=' + encodeURIComponent(new Date(now - min * 6e4 + 8 * 36e5).toISOString().slice(0, 19))),
    find: (t, k) => sgCam(t, k).image, base: 'https://images.data.gov.sg/',
    ok: /^https:\/\/images\.data\.gov\.sg\/api\/traffic-images\/\d{4}\/\d\d\/[\w-]{30,40}\.jpg$/, time: (u, t, k) => Date.parse(sgCam(t, k).timestamp) || 0 },
  // Ministry of Land, Infrastructure, Transport and Tourism of Japan, two river offices. A new picture every ten minutes, and a small file that names it.
  // Shinjo office: the crater lake of Mount Zao. The names of the last three days, the newest first.
  zao: { key: /^okama$/, page: () => 'https://www2.thr.mlit.go.jp/shinjyou/zaou_live/video/okama.xml', ask: 600, old: 6 * 3600,
    find: t => (/<PictureFilenameHistorical>(\d{12}\.jpg)</.exec(t) || [])[1], base: 'https://www2.thr.mlit.go.jp/shinjyou/zaou_live/video/okama/',
    ok: /^https:\/\/www2\.thr\.mlit\.go\.jp\/shinjyou\/zaou_live\/video\/okama\/\d{12}\.jpg$/, time: u => at(u.split('/').pop(), 9) },
  // Yamagata office: rivers and mountain valleys, one file for each camera
  yama: { key: /^\d{8}$/, page: k => 'https://www2.thr.mlit.go.jp/yamagata/river_dp2014/Data/Popover/' + k + '.xml', ask: 600, old: 6 * 3600,
    find: t => { const c = /<CameraCode>(\d{5})</.exec(t), f = /<PictureFilename>(\d{12}\.jpg)</.exec(t); return c && f ? c[1] + '/' + f[1] : ''; }, base: 'https://www2.thr.mlit.go.jp/yamagata/river_dp2014/images/camera/',
    ok: /^https:\/\/www2\.thr\.mlit\.go\.jp\/yamagata\/river_dp2014\/images\/camera\/\d{5}\/\d{12}\.jpg$/, time: u => at(u.split('/').pop(), 9) },
  // Upper Tenryu river office: every ten minutes, in a folder named after the time in Japan. No page names the newest one: their own page
  // tries the last full ten minutes and then the ten before, and so do we.
  ten: { key: /^(\d{4}|206_216)$/, ask: 600, old: 3 * 3600,
    guess: (k, now) => [0, 1, 2].map(n => 'https://www.cbr.mlit.go.jp/tenjyo/cctv/data/image1/' + new Date((Math.floor(now / 6e5) - n) * 6e5 + 9 * 36e5).toISOString().replace(/\D/g, '').slice(0, 12) + '/' + k.replace('_', '-') + '.jpg'),
    ok: /^https:\/\/www\.cbr\.mlit\.go\.jp\/tenjyo\/cctv\/data\/image1\/\d{12}\/[\d-]+\.jpg$/, time: u => at(u.split('/image1/').pop(), 9) },
  // INGV, the Etna observatory in Catania: every three minutes. One page for the cameras on Etna, one for Stromboli and Vulcano.
  // A name like Ecv/20261224/0600/Ecv0121.jpg is the 121st picture of that day: 121 times three minutes after midnight (UTC).
  ingv: { key: /^[esv][a-z]{2,3}$/, page: k => 'https://www.ct.ingv.it/sezioniesterne/webcam/Webcam' + (k[0] === 'e' ? 'Etna' : 'Eolie') + '.php', ask: 240, old: 6 * 3600,
    find: (t, k) => { const K = k[0].toUpperCase() + k.slice(1); return (new RegExp('dati/webcams/' + K + '/\\d{8}/\\d{4}/' + K + '\\d{4}\\.jpg').exec(t) || [])[0]; }, base: 'https://www.ct.ingv.it/',
    ok: /^https:\/\/www\.ct\.ingv\.it\/dati\/webcams\/[A-Z][a-z]{2,3}\/\d{8}\/\d{4}\/[A-Z][a-z]{2,3}\d{4}\.jpg$/, time: u => { const m = /(\d{4})(\d\d)(\d\d)\/\d{4}\/\w+?(\d{4})\.jpg$/.exec(u); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) + m[4] * 180e3 : 0; } },
  // Greater Wellington Regional Council: the mouth of Wellington Harbour, about every five minutes. The number in the name is the time (seconds since 1970).
  wlg: { key: /^c4$/, page: () => 'https://www.gw.govt.nz/environment/harbours-and-coasts/wellington-harbour-entrance-webcams-and-radio/', ask: 300, old: 6 * 3600, keep: 1,   // their picture files are gone after a few minutes, so an address from before is never handed out while we look
    find: (t, k) => (new RegExp('assets/_webcam-captures-60/\\d{10}/snap_' + k + '-\\d{10}\\.jpg').exec(t) || [])[0], base: 'https://www.gw.govt.nz/',
    ok: /^https:\/\/www\.gw\.govt\.nz\/assets\/_webcam-captures-60\/\d{10}\/snap_c4-\d{10}\.jpg$/, time: u => +/(\d{10})\.jpg$/.exec(u)[1] * 1000 },
  // US Geological Survey, cameras in the canyon country of Utah: every half hour. Public domain. Their server has no working secure address, and a browser does not
  // load an insecure picture into a secure page. So for these our own server asks for the picture and hands it on as it is (hand() below).
  dsrt: { key: /^(Isky|RpeakUT|BaldMesa)$/, hand: k => 'http://eldesierto.org/' + k + '.jpg', ask: 600, old: 12 * 3600 },
};
export const split = id => { const m = /^([a-z]+)-(\w+)$/.exec(id || ''), s = m && Object.hasOwn(SOURCES, m[1]) && SOURCES[m[1]]; return s && s.key.test(m[2]) ? { src: m[1], s, k: m[2] } : null; };

// One look at an owner's page: { u: address, t: when it was taken }, or { u: '' } when the page names no picture, or { stop: seconds } when the owner turns us away (an hour), or says that there were too many questions (five minutes).
const pages = new Map();   // several cameras can share one page: its text is kept for a minute
export async function look(id, now = Date.now(), get = fetch) {
  const w = split(id); if (!w) return { u: '' };
  const ask = { headers: { 'User-Agent': 'webcam-picture-finder/1.0' }, signal: AbortSignal.timeout(9000) }, stop = r => r.status === 429 ? { stop: 300 } : r.status === 403 ? { stop: 3600 } : null;
  if (w.s.hand) { const r = await get(w.s.hand(w.k), { ...ask, method: 'HEAD' }), t = Date.parse(r.headers.get('last-modified') || '') || 0; return stop(r) || (r.ok && t ? { u: w.s.hand(w.k), t } : { u: '' }); }   // one address for ever: only our own tools ask this way
  if (w.s.guess) {
    for (const u of w.s.guess(w.k, now)) { const r = await get(u, { ...ask, method: 'HEAD' }); if (stop(r)) return stop(r); if (r.ok && w.s.ok.test(u)) return { u, t: w.s.time(u) }; }
    return { u: '' };
  }
  const page = w.s.page(w.k), had = pages.get(page); let text = had && now - had.at < 60e3 ? had.text : null;
  if (text === null) {
    const r = await get(page, ask);
    if (stop(r)) return stop(r);
    if (!r.ok) throw new Error(page + ' ' + r.status);
    text = (await r.text()).slice(0, 4e5); pages.delete(page); pages.set(page, { at: now, text }); if (pages.size > 20) pages.delete(pages.keys().next().value);
  }
  let f = w.s.find(text, w.k);
  if (!f && w.s.back) for (const p of w.s.back(now)) { const r = await get(p, ask); if (stop(r)) return stop(r); if (!r.ok) break; const t = (await r.text()).slice(0, 4e5); if (f = w.s.find(t, w.k)) { text = t; break; } }
  const u = f ? new URL(f, w.s.base).href : '';
  if (!u || !w.s.ok.test(u)) return { u: '' };
  const t = w.s.time(u, text, w.k); return t && t < now + 36e5 ? { u, t } : { u: '' };
}

// The newest picture of a camera, with a memory. `box` is a store shared by the visitors of one place: { get(name), put(name, value, seconds) }.
// Only plain values are remembered between visitors, never a running question: a Cloudflare worker must not wait for another visitor's request.
const mem = new Map(), asked = new Map();
export async function newest(id, { now = Date.now(), box = null, later = null, get = fetch } = {}) {
  const w = split(id); if (!w) return null;
  const good = x => x && x.u && now - x.t < w.s.old * 1000 ? x : null, age = x => x ? now - x.at : 9e15;
  let last = mem.get(id); if (box && age(last) > w.s.ask * 1000) { const b = await box.get(id).catch(() => null); if (b && age(b) < age(last)) mem.set(id, last = b); }
  const wait = last ? (last.u ? w.s.ask : 120) * 1000 : 0;   // no picture named, or no answer: asked again after two minutes
  if (last && age(last) < wait) return good(last);
  const halt = mem.get('stop-' + w.src) || (box && await box.get('stop-' + w.src).catch(() => null)); if (halt && now - halt.at < (halt.for || 3600) * 1000) return good(last);   // turned away: not again for that long
  if (good(last) && now - (asked.get(id) || 0) < 10e3) return last;   // someone is asking right now
  asked.set(id, now); if (asked.size > 500) asked.delete(asked.keys().next().value);
  const job = look(id, now, get).catch(() => ({ u: '' })).then(async r => {
      if (r.stop) { const x = { at: now, for: r.stop }; mem.set('stop-' + w.src, x); if (box) await box.put('stop-' + w.src, x, r.stop).catch(() => {}); return last || null; }
      const x = r.u ? { u: r.u, t: r.t, at: now } : last && last.u ? { ...last, at: now - w.s.ask * 1000 + 120e3 } : { u: '', at: now };   // no luck: the last one stays, and we look again in two minutes
      mem.set(id, x); if (mem.size > 500) mem.delete(mem.keys().next().value);
      if (box) await box.put(id, x, 86400).catch(() => {});
      return x;
  });
  if (good(last) && later && age(last) < (w.s.keep || 6 * w.s.ask) * 1000) { later(job); return last; }   // not long ago: that one at once, the new one for the next visitor
  return good(await job);
}

// For an owner without a secure address: the picture itself, { body, t }, or null when there is none, when it is old, or when it is not a picture of a sensible size.
export async function hand(id, now = Date.now(), get = fetch) {
  const w = split(id); if (!w || !w.s.hand) return null;
  const r = await get(w.s.hand(w.k), { headers: { 'User-Agent': 'webcam-picture-finder/1.0' }, signal: AbortSignal.timeout(9000) });
  const t = Date.parse(r.headers.get('last-modified') || '') || 0; if (!r.ok || !/^image\/jpeg/.test(r.headers.get('content-type') || '') || now - t > w.s.old * 1000) return null;
  const body = await r.arrayBuffer(), b = new Uint8Array(body.slice(0, 3)); return body.byteLength > 5000 && body.byteLength < 3e6 && b[0] === 0xff && b[1] === 0xd8 ? { body, t } : null;
}
