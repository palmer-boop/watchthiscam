// node research/pic-test.mjs   the picture finder (fn-lib/pic.js, functions/pic/[id].js) with a made-up clock and made-up pages: no request leaves this computer
let n = 0, bad = 0; const is = (what, a, b) => { n++; const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { bad++; console.log('WRONG', what, '\n  got   ', x, '\n  wanted', y); } };
const fresh = k => import('../fn-lib/pic.js?' + k);   // a new copy of the module = another Cloudflare worker with an empty memory
const T0 = Date.UTC(2026, 11, 24, 1, 0, 0), min = 60e3;
const jma = (hhmmss, dir = '306_820078B4') => `x file_array[0]="../camera/${dir}/20261224${hhmmss}.jpg"; file_array[1]="../camera/${dir}/20261224000000.jpg";`;
const pic = (hhmmss, dir = '306_820078B4') => `https://www.data.jma.go.jp/vois/data/obs/camera/${dir}/20261224${hhmmss}.jpg`;
const web = () => { const w = { text: '', status: 200, asked: [], fail: false }; w.get = async u => { w.asked.push(u); if (w.fail) throw new Error('no answer'); return { ok: w.status === 200, status: w.status, text: async () => w.text }; }; return w; };
const store = () => { const m = new Map(); return { m, get: async k => m.has(k) ? structuredClone(m.get(k)) : null, put: async (k, v) => { m.set(k, structuredClone(v)); } }; };

{ // the usual course of a day
  const P = await fresh('a'), w = web(), box = store(), jobs = [], ask = (at, later = j => jobs.push(j)) => P.newest('jma-30601', { now: at, get: w.get, box, later });
  w.text = jma('095800');
  is('first look', (await ask(T0)).u, pic('095800')); is('one question', w.asked.length, 1); is('when taken', (await ask(T0)).t, Date.UTC(2026, 11, 24, 0, 58, 0));
  w.text = jma('100200'); is('a minute later: the same, not asked again', (await ask(T0 + min)).u, pic('095800')); is('still one question', w.asked.length, 1);
  is('five minutes later: the last one at once', (await ask(T0 + 5 * min)).u, pic('095800')); is('asked behind the scenes', jobs.length, 1); await Promise.all(jobs);
  is('the next visitor gets the new one', (await ask(T0 + 5 * min + 1000)).u, pic('100200')); is('two questions', w.asked.length, 2);
  w.text = jma('110000'); is('an hour later: waits for the new one', (await ask(T0 + 65 * min)).u, pic('110000')); is('three questions', w.asked.length, 3);
  w.fail = true; is('no answer: the last one stays', (await ask(T0 + 70 * min)).u, pic('110000')); await Promise.all(jobs); is('four', w.asked.length, 4);
  await ask(T0 + 71 * min); is('not asked again within two minutes', w.asked.length, 4); await ask(T0 + 73 * min); await Promise.all(jobs); is('then asked again', w.asked.length, 5);
  is('no answer for hours: nothing old is shown', await ask(T0 + 9 * 60 * min), null);
}
{ // the camera has stopped, or names no picture
  const P = await fresh('b'), w = web(); w.text = jma('020000'); is('a picture eight hours old is not shown', await P.newest('jma-30601', { now: T0, get: w.get }), null);
  const v = web(); v.text = 'nothing here'; is('no picture named', await P.newest('jma-10501', { now: T0, get: v.get }), null); await P.newest('jma-10501', { now: T0 + min, get: v.get }); is('asked once in two minutes', v.asked.length, 1); await P.newest('jma-10501', { now: T0 + 3 * min, get: v.get }); is('then again', v.asked.length, 2);
}
{ // turned away: the whole owner is left alone for an hour, also by another worker of the same place
  const P = await fresh('c'), Q = await fresh('d'), w = web(), box = store(); w.status = 403;
  is('turned away', await P.newest('jma-30601', { now: T0, get: w.get, box }), null); is('one question', w.asked.length, 1);
  w.status = 200; w.text = jma('100000'); is('another camera of theirs is not asked for', await P.newest('jma-50301', { now: T0 + min, get: w.get, box }), null); is('another worker neither', await Q.newest('jma-50301', { now: T0 + 2 * min, get: w.get, box }), null); is('still one question', w.asked.length, 1);
  is('after an hour it works again', (await Q.newest('jma-30601', { now: T0 + 62 * min, get: w.get, box })).u, pic('100000'));
}
{ // too many questions: five minutes, not an hour
  const P = await fresh('c2'), w = web(), box = store(); w.status = 429; await P.newest('jma-30601', { now: T0, get: w.get, box });
  w.status = 200; w.text = jma('095800'); is('too many: left alone', await P.newest('jma-50301', { now: T0 + 4 * min, get: w.get, box }), null); is('one question so far', w.asked.length, 1);
  is('after five minutes it works again', (await P.newest('jma-30601', { now: T0 + 6 * min, get: w.get, box })).u, pic('095800'));
}
{ // the memory is shared by the workers of one place
  const P = await fresh('e'), Q = await fresh('f'), w = web(), box = store(); w.text = jma('095800'); await P.newest('jma-30601', { now: T0, get: w.get, box }); is('the second worker knows it', (await Q.newest('jma-30601', { now: T0 + min, get: w.get, box })).u, pic('095800')); is('and did not ask', w.asked.length, 1);
}
{ // names and addresses that are not theirs
  const P = await fresh('g'), w = web(); for (const id of ['', 'jma', 'jma-1', 'jma-306011', 'jma-30601/../x', 'xx-30601', 'moe-1', 'imo-akureyri', 'tw-84', 'constructor-12', 'JMA-30601']) is('no such name ' + id, await P.newest(id, { now: T0, get: w.get }), null); is('nothing asked', w.asked.length, 0);
  for (const t of ['file_array[0]="https://evil.example/20261224095800.jpg"', 'file_array[0]="../camera/../../../evil/20261224095800.jpg"', 'file_array[0]="//evil.example/camera/a/20261224095800.jpg"', 'file_array[0]="../camera/306/20261224095800.jpg?x=https://evil.example"']) { const v = web(); v.text = t; const X = await fresh('h' + t.length + t.slice(-9)); is('refused: ' + t, await X.newest('jma-30601', { now: T0, get: v.get }), null); }
}
{ // Singapore: a list with the time of each picture beside its address
  const P = await fresh('j'), w = web(), a = 'https://images.data.gov.sg/api/traffic-images/2026/12/d3188dcb-568b-437e-990e-bf60f775fe98.jpg', cam = (id, image, h) => ({ timestamp: `2026-12-24T${h}+08:00`, image, camera_id: id });
  w.text = JSON.stringify({ items: [{ cameras: [cam('2701', a, '08:56:12'), cam('2702', a.replace('d3188dcb', 'deffbd26'), '02:00:00'), cam('4703', 'https://evil.example/x.jpg', '08:56:12')] }] }); const one = k => P.newest('sg-' + k, { now: T0, get: w.get });
  is('the Causeway', await one('2701'), { u: a, t: Date.UTC(2026, 11, 24, 0, 56, 12), at: T0 }); is('an old picture is not shown', await one('2702'), null); is('an address that is not theirs', await one('4703'), null); is('one question for all of them', w.asked.length, 1); is('in no list at all', await one('4712'), null); is('looked further back, seven lists and no more', w.asked.length, 8);
  is('a list of the time in Singapore, five minutes ago', w.asked[1], 'https://api.data.gov.sg/v1/transport/traffic-images?date_time=2026-12-24T08%3A55%3A00');
  const Q = await fresh('k'), v = web(); v.text = '<html>busy</html>'; is('no list at all', await Q.newest('sg-2701', { now: T0, get: v.get }), null);
  const list = (...c) => JSON.stringify({ items: [{ cameras: c }] }), back = (await fresh('k2')), q = [], old = async u => { q.push(u); const m = /T08%3A(\d\d)/.exec(u); return { ok: true, status: 200, text: async () => m && m[1] === '50' ? list(cam('4712', a, '08:46:12')) : list(cam('2701', a.replace('d3188dcb', 'deffbd26'), '08:56:12')) }; };
  is('missing in the newest list: found ten minutes back', await back.newest('sg-4712', { now: T0, get: old }), { u: a, t: Date.UTC(2026, 11, 24, 0, 46, 12), at: T0 }); is('three lists read for it', q.length, 3);
  const stop = await fresh('k3'); let m = 0; is('turned away while looking back', await stop.newest('sg-4712', { now: T0, get: async u => ++m === 1 ? { ok: true, status: 200, text: async () => list() } : { ok: false, status: 429, text: async () => '' } }), null); is('and not asked again', [await stop.newest('sg-4712', { now: T0 + 3 * min, get: async u => { m++; return { ok: true, status: 200, text: async () => list() }; } }), m], [null, 2]);
}
{ // the Tenryu river office: no page, the address is worked out from the clock and looked for
  const P = await fresh('m'), asked = [], there = new Set(['202612240950']), get = async (u, o) => { asked.push(o.method + ' ' + u.split('/image1/')[1]); const ok = there.has(u.split('/image1/')[1].split('/')[0]); return { ok, status: ok ? 200 : 404 }; };
  const T = T0 + 4 * min, is10 = 'https://www.cbr.mlit.go.jp/tenjyo/cctv/data/image1/202612240950/0018.jpg';
  is('Tenryu: ten minutes earlier', await P.newest('ten-0018', { now: T, get }), { u: is10, t: Date.UTC(2026, 11, 24, 0, 50, 0), at: T }); is('Tenryu: asked for the newest first', asked, ['HEAD 202612241000/0018.jpg', 'HEAD 202612240950/0018.jpg']);
  is('Tenryu: the lookout has a dash in its name', (await P.newest('ten-206_216', { now: T, get })).u, is10.replace('0018', '206-216')); is('Tenryu: no such key', await P.newest('ten-206', { now: T, get }), null);
  there.clear(); const Q = await fresh('n'); asked.length = 0; is('Tenryu: nothing in half an hour', await Q.newest('ten-0057', { now: T, get }), null); is('Tenryu: three tries at most', asked.length, 3);
  const R = await fresh('o'); let n403 = 0; is('Tenryu: turned away', await R.newest('ten-0057', { now: T, get: async () => { n403++; return { ok: false, status: 403 }; } }), null); is('Tenryu: and not asked again', n403, 1);
}
{ // the other owners' pages
  const P = await fresh('i'), one = async (id, text) => { const w = web(); w.text = text; return P.newest(id, { now: T0, get: w.get }); };
  is('nature cam', await one('moe-43', '<img src="./camera_img/42_c/image/2026/12/24/NCS20261224090003140.jpg"><img src="./camera_img/43_c/image/2026/12/24/NCS2026122409000000.jpg" alt="">'), { u: 'https://www.sizenken.biodic.go.jp/camera_img/43_c/image/2026/12/24/NCS2026122409000000.jpg', t: Date.UTC(2026, 11, 24, 0, 0, 0), at: T0 });
  is('Taiwan', await one('tw-084', "data-original='../../../AirSitePic/20261224/001-202612240830.jpg' data-original='../../../AirSitePic/20261224/084-202612240840.jpg'"), { u: 'https://airtw.moenv.gov.tw/AirSitePic/20261224/084-202612240840.jpg', t: Date.UTC(2026, 11, 24, 0, 40, 0), at: T0 });
  const names = l => l.map(x => `  <PictureFilenameHistorical>${x}</PictureFilenameHistorical>\n`).join('');
  is('Zao: the first name is the newest', await one('zao-okama', '<Camera>\n  <CameraCode />\n  <ObservationDate>2026/12/24-09:50</ObservationDate>\n' + names(['202612240950.jpg', '202612240940.jpg', '202612211000.jpg']) + '</Camera>'), { u: 'https://www2.thr.mlit.go.jp/shinjyou/zaou_live/video/okama/202612240950.jpg', t: Date.UTC(2026, 11, 24, 0, 50, 0), at: T0 });
  const river = (code, name) => `<Camera>\n  <CameraCode>${code}</CameraCode>\n  <Name>肘折</Name>\n  <ObservationDate>2026/12/24-09:50</ObservationDate>\n  <PictureFilename>${name}</PictureFilename>\n</Camera>`;
  is('Yamagata: a river camera', await one('yama-11211030', river('90048', '202612240950.jpg')), { u: 'https://www2.thr.mlit.go.jp/yamagata/river_dp2014/images/camera/90048/202612240950.jpg', t: Date.UTC(2026, 11, 24, 0, 50, 0), at: T0 });
  is('Yamagata: no picture named', await one('yama-11211020', '<Camera>\n  <CameraCode>90097</CameraCode>\n  <PictureFilename />\n</Camera>'), null); is('Yamagata: a name with a way out of the folder', await one('yama-11211040', river('90047', '../../../202612240950.jpg')), null);
  is('Yamagata: a picture of yesterday', await one('yama-12024010', river('90086', '202612230950.jpg')), null); is('no such Zao camera', await one('zao-okama2', names(['202612240950.jpg'])), null); is('no such river camera', await one('yama-1121103', river('90048', '202612240950.jpg')), null);
  const wall = l => l.map(x => " <div class = 'box'> <div class = 'image'>  <a href= 'Webcam.php?Vulcano=X'><img src = '" + x + "' width = '350' height = '260'></a></div></div>").join('');
  is('Etna: the 14th picture of the day', await one('ingv-ecv', wall(['Nowork.jpg', '../../dati/webcams/Ecv/20261224/0000/Ecv0014.jpg', '../../dati/webcams/Emv/20261224/0000/Emv0014.jpg'])), { u: 'https://www.ct.ingv.it/dati/webcams/Ecv/20261224/0000/Ecv0014.jpg', t: Date.UTC(2026, 11, 24, 0, 42, 0), at: T0 });
  is('Etna: a camera without a picture', await one('ingv-ebt', wall(['Nowork.jpg', '../../dati/webcams/Ecv/20261224/0000/Ecv0014.jpg'])), null); is('Etna: Emov is not Emo', await one('ingv-emo', wall(['../../dati/webcams/Emov/20261224/0000/Emov0014.jpg'])), null);
  is('Etna: stopped yesterday', await one('ingv-env', wall(['../../dati/webcams/Env/20261223/0700/Env0150.jpg'])), null); is('Etna: not a camera of theirs', await one('ingv-Ecv', wall(['../../dati/webcams/Ecv/20261224/0000/Ecv0014.jpg'])), null);
  is('Lipari has a page of its own', await (async () => { const P2 = await fresh('l'), w = web(); w.text = wall(['../../dati/webcams/Vlvh/20261224/0000/Vlvh0019.jpg']); await P2.newest('ingv-vlvh', { now: T0, get: w.get }); await P2.newest('ingv-scv', { now: T0, get: w.get }); await P2.newest('ingv-ecv', { now: T0, get: w.get }); return w.asked.map(u => u.split('/').pop()); })(), ['WebcamEolie.php', 'WebcamEtna.php']);
  is('Reykjavik: the newest of the northern camera', await one('imo-reykjavik', "'/photos/cam1_rvk/20261224_0040.jpg' '/photos/cam1_rvk/20261224_0050.jpg' '/photos/cam3_rvk/20261224_0050.jpg'"), { u: 'https://en.vedur.is/photos/cam1_rvk/20261224_0050.jpg', t: Date.UTC(2026, 11, 24, 0, 50, 0), at: T0 });
}
{ // Wellington: the number in the name is the time; and the owners without a secure address, whose pictures our server hands on
  const P = await fresh('w'), one = async text => { const w = web(); w.text = text; return P.newest('wlg-c4', { now: T0, get: w.get }); }, sec = (T0 - 3 * min) / 1000, W = 'https://www.gw.govt.nz/assets/_webcam-captures-60/';
  is('Wellington: the harbour camera, not the beach one', await one(`<img src="${W}${sec}/snap_c3-${sec}.jpg?"><img src="${W}${sec}/snap_c4-${sec}.jpg?">`), { u: `${W}${sec}/snap_c4-${sec}.jpg`, t: T0 - 3 * min, at: T0 });
  is('Wellington: stopped a day ago', await (await fresh('x')).newest('wlg-c4', { now: T0 + 24 * 60 * min, get: async () => ({ ok: true, status: 200, text: async () => `${W}${sec}/snap_c4-${sec}.jpg` }) }), null); is('Wellington: the beach camera is not one of ours', await P.newest('wlg-c3', { now: T0, get: web().get }), null);
  const H = (o = {}) => { const asked = []; return { asked, get: async (u, q) => { asked.push([u, (q || {}).method || 'GET']); const h = { 'content-type': o.type || 'image/jpeg', 'last-modified': new Date(o.t || T0 - 20 * min).toUTCString() }; return { ok: (o.status || 200) === 200, status: o.status || 200, headers: { get: k => h[k] || null }, arrayBuffer: async () => { const b = new Uint8Array(o.size || 90000); b[0] = o.first === undefined ? 0xff : o.first; b[1] = 0xd8; return b.buffer; } }; } }; };
  const g = H(), r = await P.hand('dsrt-Isky', T0, g.get); is('Utah: the picture itself', [r.body.byteLength, r.t, g.asked], [90000, T0 - 20 * min, [['http://eldesierto.org/Isky.jpg', 'GET']]]);
  for (const [what, o] of [['too old', { t: T0 - 13 * 60 * min }], ['a web page', { type: 'text/html' }], ['not a picture', { first: 0x3c }], ['almost empty', { size: 900 }], ['far too big', { size: 4e6 }], ['gone', { status: 404 }]]) is('Utah: ' + what, await P.hand('dsrt-Isky', T0, H(o).get), null);
  is('Utah: no other name of theirs', await P.hand('dsrt-BlueC1', T0, H().get), null); is('not for the owners with a page', await P.hand('jma-30601', T0, H().get), null);
  const l = H(); is('Utah: our own tools ask only when it was taken', await P.look('dsrt-BaldMesa', T0, l.get), { u: 'http://eldesierto.org/BaldMesa.jpg', t: T0 - 20 * min }); is('Utah: without loading it', l.asked, [['http://eldesierto.org/BaldMesa.jpg', 'HEAD']]);
}
console.log(n + ' checks, ' + (bad ? bad + ' WRONG' : 'all right')); process.exitCode = bad ? 1 : 0;
