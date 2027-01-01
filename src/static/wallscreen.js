// Watch This Cam: the cam wall (/wall).
// Grids of 1 to 24 cams, a full-screen mode for TVs and tablets, build-your-own walls with a shareable link,
// a mode that swaps cams in and out, and a sunrise/sunset mode. The wall's state lives in the address after the #,
// for example /wall#cams=a,b,c&n=4&rotate=60&screen=1
// zoom=30 is the slideshow: the wall opens one cam full size for 30 seconds, goes back to all of them, then opens the next.
// On a TV the arrow keys move between cams, OK opens one, and Back or OK goes back to the wall. On the set-up page they move between the buttons.
// Old TV browsers read this file too, so it is written in old JavaScript.
(function () {
  var W = window.WALL || [], wall = document.getElementById('cw');
  if (!wall || !W.length) return;
  var SITE = /^(localhost|127\.)/.test(location.hostname) ? location.origin : 'https://www.watchthiscam.com';
  var NS = [1, 4, 6, 9, 12, 16, 24], MAXMINE = 24, SETS = window.WALLSETS || {}, NY = window.WALLNY || [];
  var byId = {}, i;
  for (i = 0; i < W.length; i++) byId[W[i].id] = W[i];
  // The mix uses YouTube cams: on many TVs the other networks' players wait for a tap before they start.
  var VID = W.filter(function (c) { return c.type === 'youtube'; });
  // b = one of the good-looking ones (the build marks them): the mix is made of those.
  var BEST = VID.filter(function (c) { return c.b; });
  var S = { mode: 'mix', n: 6, rot: 0, zoom: 0, cams: [], name: '', screen: false, up: false };   // up: on the sun wall, places where it is rising come before places where it is setting (the button on the sunrise guide)
  var order = [], ptr = 0, shown = [], rotTimer = null, ri = 0, sunReady = false, dead = 0, linkScreen = false, wl = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return (s + '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // A wall somebody made can have a name ("Granny’s favourites"). It comes from the address, so nothing that looks like a link or code gets through.
  function tidy(s) { return String(s || '').replace(/[<>"\/\\.:;@#%?=&()\[\]{}|\x00-\x1f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').slice(0, 30); }
  // ---- state in the address ----
  function clean(o) {
    var r = {};
    if (!o) return null;
    if (o.cams && o.cams.length) r.cams = o.cams.filter(function (x) { return /^[a-z0-9-]{1,80}$/.test(x); }).slice(0, MAXMINE);
    if (/^(mix|sun|mine)$/.test(o.mode) || (o.mode === 'newyear' && NY.length) || (typeof o.mode === 'string' && SETS.hasOwnProperty(o.mode))) r.mode = o.mode;
    // 7 or 8 cams ask for the wall of 9: the next size up, so none of the cams in the link is left out.
    if (+o.n >= 1) r.n = NS.filter(function (x) { return x >= +o.n; })[0] || NS[NS.length - 1];
    if (o.rot != null && +o.rot >= 0) { r.rot = Math.min(3600, +o.rot | 0); if (r.rot && r.rot < 10) r.rot = 10; }
    if (o.zoom != null && +o.zoom >= 0) { r.zoom = Math.min(600, +o.zoom | 0); if (r.zoom && r.zoom < 10) r.zoom = 10; }
    if (o.screen) r.screen = true;
    if (o.up && r.mode === 'sun') r.up = true;
    if (o.name && r.cams) r.name = tidy(o.name).trim();
    return r;
  }
  function parse(h) {
    var o = {}, any = false;
    (h || '').replace(/^#/, '').split('&').forEach(function (kv) {
      var p = kv.split('='), k = p[0], v = '';
      try { v = decodeURIComponent(p[1] || ''); } catch (e) {}
      if (k === 'cams') { o.cams = v.split(','); any = true; }
      else if (k === 'n') { o.n = v; any = true; }
      else if (k === 'rotate') { o.rot = v; any = true; }
      else if (k === 'zoom') { o.zoom = v; any = true; }
      else if (k === 'mode') { o.mode = v; any = true; }
      else if (k === 'screen') { o.screen = v === '1'; any = true; }
      else if (k === 'up') o.up = v === '1';
      else if (k === 'name') o.name = v;
    });
    return any ? clean(o) : null;
  }
  function enc(scr) {
    var a = [];
    if (S.mode === 'mine' && S.cams.length) a.push('cams=' + S.cams.join(','));
    else if (S.mode !== 'mix') a.push('mode=' + S.mode);
    if (S.n !== 6 || a.length || S.rot || S.zoom || scr) a.push('n=' + S.n);
    if (S.rot) a.push('rotate=' + S.rot);
    if (S.zoom) a.push('zoom=' + S.zoom);
    if (S.mode === 'mine' && S.cams.length && S.name.trim()) a.push('name=' + encodeURIComponent(S.name.trim()));
    if (S.up && S.mode === 'sun') a.push('up=1');
    if (scr) a.push('screen=1');
    return a.join('&');
  }
  function apply(o) {
    if (!o) return;
    if (o.cams && o.cams.length) { S.cams = o.cams; S.mode = o.mode || 'mine'; }
    else if (o.mode) S.mode = o.mode;
    if (o.n) S.n = o.n;
    if (o.rot != null) S.rot = o.rot;
    if (o.zoom != null) S.zoom = o.zoom;
    S.up = !!o.up; S.name = o.name || '';
  }
  function save() {
    try { localStorage.setItem('wtc_wall', JSON.stringify({ mode: S.mode, n: S.n, rot: S.rot, zoom: S.zoom, cams: S.cams, name: S.name })); } catch (e) {}
    var h = enc(linkScreen && S.screen);
    try { history.replaceState(history.state, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) {}
  }

  // ---- which cams, in what order ----
  function mine() { return S.cams.map(function (id) { return byId[id]; }).filter(Boolean); }
  // Height of the sun above the horizon, in degrees (same sums as the sunset page).
  function sunAlt(lat, lon, ms) {
    var r = Math.PI / 180, n = ms / 86400000 - 10957.5, L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) * r,
      lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, eps = 23.439 * r, dec = Math.asin(Math.sin(eps) * Math.sin(lam)),
      ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + lon) * r - ra;
    return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
  }
  // Cams where the sun is close to the horizon right now: live video first, then photo cams, nearest to the horizon first.
  function sunOrder() {
    var now = Date.now(), near = [], far = [];
    (window.SUNPTS || []).forEach(function (p) {
      var c = byId[p[0]]; if (!c) return;
      var h = sunAlt(p[4], p[5], now), d = Math.abs(h - 1), x = { c: c, d: d, ph: c.type === 'image' ? 1 : 0, set: S.up && sunAlt(p[4], p[5], now + 300000) < h ? 1 : 0 };
      if (d <= 7) near.push(x); else if (!x.ph) far.push(x);
    });
    near.sort(function (a, b) { return a.set - b.set || a.ph - b.ph || a.d - b.d; });
    far.sort(function (a, b) { return a.d - b.d; });
    var need = Math.max(S.n * 3, 12), out = near.slice(0, need);
    if (out.length < S.n) out = out.concat(far.slice(0, S.n - out.length));
    return out.map(function (x) { return x.c; });
  }
  function loadSun(cb) {
    if (window.SUNPTS) { sunReady = true; return cb(); }
    var s = document.createElement('script'); s.src = '/sunpts.js';
    s.onload = function () { sunReady = true; cb(); };
    s.onerror = function () { S.mode = 'mix'; cb(); };
    document.head.appendChild(s);
  }
  // Cams in daylight first, then the rest, so a mixed wall is not half black. Each cam's rough position comes with the list;
  // it is only good to a few degrees, so cams near dusk count as dark.
  function dayFirst(a) {
    var now = Date.now(), day = [], dark = [];
    a.forEach(function (c) { (c.g && sunAlt(c.g[0], c.g[1], now) > 8 ? day : dark).push(c); });
    return day.concat(dark);
  }
  // Christmas squares are at their best lit up, so that wall is not sorted by daylight.
  function dayFirstIf(k, a) { return k === 'christmas' ? a : dayFirst(a); }
  // ---- follow midnight on New Year's Eve ----
  // Each entry of NY is one midnight: [when, places, cam ids]. A midnight keeps the wall until 15 minutes after it, then the next one gets it.
  // Where the next one is closer than that (India is a quarter of an hour after Nepal), it gets the wall 8 minutes before its own.
  // On this computer only, ?at=2026-12-31T12:58:00Z pretends it is another time, for testing.
  var skew = 0, nyShown = -1, nyOpened = -1, party = false, AFTER = 900000, OPEN_FROM = 60000, OPEN_TO = 300000;
  if (SITE === location.origin && /^http:/.test(SITE)) { var tm = Date.parse((/[?&]at=([^&]+)/.exec(location.search) || [])[1]); if (tm) skew = tm - Date.now(); }
  function nyNow() { return Date.now() + skew; }
  function nyEnd(i) { var e = NY[i][0] + AFTER, n = NY[i + 1]; return n && n[0] - 480000 < e ? n[0] - 480000 : e; }
  function nyAt() { for (var i = 0, t = nyNow(); i < NY.length; i++) if (t < nyEnd(i)) return i; return -1; }
  function cams(g) { return g[2].map(function (id) { return byId[id]; }).filter(Boolean); }
  // This midnight's cams, then the ones still to come, then the ones that have been, the latest first.
  function nyOrder(i) {
    var a = [], j;
    for (j = i; j < NY.length; j++) a = a.concat(cams(NY[j]));
    for (j = i - 1; j >= 0; j--) a = a.concat(cams(NY[j]));
    return a;
  }
  function nyClock(ms) {
    var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = function (x) { return ('0' + x).slice(-2); };
    return d ? d + (d === 1 ? ' day ' : ' days ') + h + ' h' : h ? h + ':' + p(m) + ':' + p(s % 60) : m + ':' + p(s % 60);
  }
  function nyText() {
    var i = nyAt(); if (S.mode !== 'newyear' || i < 0) return '';
    var g = NY[i], d = g[0] - nyNow();
    return d > 0 ? 'Midnight in ' + g[1] + ' in ' + nyClock(d) : '🎉 Happy New Year, ' + g[1] + '!';
  }
  // The time where each cam is, worked out from when midnight gets there.
  function nyTimes() {
    var when = {}, t = nyNow();
    NY.forEach(function (g) { g[2].forEach(function (id) { when[id] = g[0]; }); });
    shown.forEach(function (c, i) {
      var d = wall.children[i], s = d && d.querySelector('.cw-c span'); if (!s || !when[c.id]) return;
      var x = new Date(t - when[c.id] + 864e5 * 400), v = ('0' + x.getUTCHours()).slice(-2) + ':' + ('0' + x.getUTCMinutes()).slice(-2) + ' there';
      if (s.textContent !== v) s.textContent = v;
    });
  }
  setInterval(function () {
    var el = $('cwny'), i;
    if (S.mode !== 'newyear') { if (el) el.hidden = true; return; }
    i = nyAt();
    if (el) {
      el.hidden = i < 0;
      if (i >= 0) el.textContent = nyText() + (NY[i][0] > nyNow() ? ' (' + new Date(NY[i][0]).toLocaleString([], { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) + ' your time)' : '');
    }
    if (document.hidden) return;
    // Do not pull a cam away from someone who opened it by hand; the wall moves on when they go back.
    if (i !== nyShown && phase !== 'hand') { if (i < 0) { S.mode = 'mix'; setUI(); } render(); save(); if (i < 0) return; }
    nyTimes();
    if (!S.screen || i < 0) return;
    var to = nyNow() - NY[i][0];
    if (party && to > OPEN_TO) { party = false; if (big >= 0 && phase !== 'hand') { done = -1; shrink(); } }
    if (to >= -OPEN_FROM - 15000 && to < OPEN_TO && nyOpened !== i && phase !== 'hand') {
      var own = cams(NY[i]), k = -1;   // by the cam, not by its place: a cam of a later midnight may have taken the place of one that stopped
      for (var j = 0; j < shown.length && k < 0; j++) if (own.indexOf(shown[j]) >= 0 && good(j)) k = j;
      if (k >= 0 && to < -OPEN_FROM) { if (big !== k) sharp(k, true); if (big < 0) load(k, true); }
      else if (k >= 0) { nyOpened = i; party = true; phase = 'one'; warm = -1; [].forEach.call(wall.children, function (d) { d.classList.remove('cw-next'); }); grow(k, true); }
    }
    note();
  }, 1000);
  function buildOrder() {
    var m = mine();
    nyShown = -1;
    if (S.mode === 'newyear' && nyAt() >= 0) { nyShown = nyAt(); order = nyOrder(nyShown); }
    else if (S.mode === 'mine' && m.length) order = m;
    else if (SETS[S.mode]) order = dayFirstIf(S.mode, shuffle(SETS[S.mode].map(function (id) { return byId[id]; }).filter(Boolean)));
    else if (S.mode === 'sun' && sunReady) order = sunOrder();
    else order = dayFirst(shuffle((BEST.length >= 150 ? BEST : VID.length >= 24 ? VID : W).slice()));
    if (!order.length) order = shuffle(W.slice());
    ptr = 0;
  }
  function next() {
    for (var t = 0; t < order.length; t++) { var c = order[ptr % order.length]; ptr++; if (shown.indexOf(c) < 0) return c; }
    return null;
  }
  // ---- on a cast TV, and while the phone is the remote ----
  // A TV box cannot play twelve videos together: they all stay black or it freezes. So on a TV (tvcast.js) every cam starts as a still picture, at most three of them play, and they start one
  // after the other. One more player, the stage, stands ready for the cam that opens full size: it only ever changes its video. A new player takes a TV three to four seconds.
  var CAST = (function () { try { return parent !== window && !!parent.wtcCastTv; } catch (e) { return false; } })(), most = 3, resting = false;
  function still(c, im) {
    var v = /\/embed\/([\w-]{11})/.exec(c.src), s = /[?&]s=([^&]+)/.exec(c.src), u = '/live.svg';
    if (c.type === 'image') u = c.src;
    else if (c.type === 'youtube' && v) u = 'https://i.ytimg.com/vi/' + v[1] + '/hqdefault_live.jpg';
    else if (s) try { s = decodeURIComponent(s[1]); if (/^(https:\/\/|\/)/.test(s)) u = s; } catch (e) {}
    if (im) {
      im._c = 0;
      var other = function () { if (!im._c) { im._c = 1; im.src = v && c.type === 'youtube' ? 'https://i.ytimg.com/vi/' + v[1] + '/hqdefault.jpg' : '/live.svg'; } };
      im.onload = function () { if (im.naturalWidth === 120 && v) other(); }; im.onerror = other; im.src = u;
    }
    return u;
  }
  function frames() { return [].slice.call(wall.getElementsByTagName('iframe')); }
  function calm(i) { var d = wall.children[i]; return !!d && i < shown.length && shown[i].type !== 'image' && !d.querySelector('iframe'); }
  function unrest(i) { if (calm(i)) { var d = wall.children[i]; d.classList.remove('cw-calm'); player(d.querySelector('.cw-p'), shown[i]); } }
  function rest(d) {
    var f = d.querySelector('iframe'), p = d.querySelector('.cw-p'); if (!f) return;
    if (!p.querySelector('img')) { var im = new Image(); im.alt = ''; still(shown[[].indexOf.call(wall.children, d)], im); p.insertBefore(im, f); }
    p.removeChild(f); d.classList.add('cw-calm');
  }
  function live(i) {
    if (!CAST || !calm(i)) return;
    var L = frames().filter(function (f) { var d = f.parentNode.parentNode; return d !== wall.children[big]; }).sort(function (a, b) { return a._t0 - b._t0; });
    while (L.length && frames().length >= most) rest(L.shift().parentNode.parentNode);
    unrest(i);
  }
  var stage = null;
  function vid(i) { var c = shown[i], v = c && c.type === 'youtube' && /\/embed\/([\w-]{11})/.exec(c.src); return v ? v[1] : ''; }
  function order1(fn, args) { try { stage.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: args || [] }), '*'); } catch (e) {} }
  function ready(i) { return !!stage && !!stage._v && stage._v === vid(i) && !!stage._ok; }
  function load(i, keep) {   // keep: this cam is about to open, so leave it playing behind the wall
    var v = vid(i), c = shown[i]; if (!CAST || !v) return;
    if (!stage) {
      stage = document.createElement('iframe'); stage.id = 'cwstage'; stage.tabIndex = -1; stage.title = 'The cam that is open';
      stage.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture'); stage.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      stage.onload = function () { listen(stage); setTimeout(function () { listen(stage); }, 2500); };
      stage._v = v; stage._t = Date.now(); stage.src = c.src + '&enablejsapi=1&origin=' + encodeURIComponent(location.origin); document.body.appendChild(stage);
    } else if (stage._v !== v || stage._bad === v && !keep || stage._off && Date.now() - stage._off > 20000) {
      stage._wait = stage._bad === v ? 6000 : 20000;   // one that was off air a moment ago gets a short second chance
      stage._v = v; stage._bad = ''; stage._ok = stage._gap = stage._loud = false; stage._t = Date.now(); order1('mute'); order1('loadVideoById', [v]);
    } else if (stage._st !== 1) order1('playVideo');
    if (!keep) stage._at = Date.now();   // from now on it has 20 seconds to start playing
    stage._off = 0; stage._keep = keep ? Date.now() + 20000 : 0; curtain();
  }
  function unload() { if (stage) { curtain(); stage._loud = false; order1('mute'); order1('pauseVideo'); stage._off = Date.now(); } }
  // The cam on the stage has stopped, or only an old recording of it plays: another cam gets its place, like everywhere else on the wall.
  function lost(sure) {
    var v = stage._v, i, eve = party; if (stage._bad === v || !sure && stage._now && stage._now !== v) return;
    stage._bad = v; stage._ok = false; curtain(); warm = -1;
    if (big >= 0 && vid(big) === v) i = big; else for (i = shown.length - 1; i >= 0 && vid(i) !== v; i--);
    if (i < 0) return;
    if (i === big) {
      window.wtcWallGone = shown[i].id + ' ' + Date.now();   // so that the phone can say why the cam went away
      shrink(); if (eve) nyOpened = -1;   // another cam of this midnight may open
    }
    swapEl(wall.children[i]);
  }
  // The stage lies exactly over the cam that is open, and shows itself once the right video plays. Until then the still picture of that cam is there.
  function curtain() {
    if (!stage) return; var on = big >= 0 && ready(big), s = stage.style, r = on && wall.children[big].querySelector('.cw-p').getBoundingClientRect();
    if (on) { s.left = r.left + 'px'; s.top = r.top + 'px'; s.width = r.width + 'px'; s.height = r.height + 'px'; }
    s.opacity = on ? 1 : 0; document.body.classList.toggle('cw-plays', on);
  }
  function onStage(d) {
    if (d.event === 'onError') { lost(); return; }
    var f = d.info || {}, st = f.playerState;
    if (f.videoData && f.videoData.video_id) stage._now = f.videoData.video_id;
    if (typeof st === 'number') { if (st !== 1) stage._gap = true; stage._st = st; }
    if (stage._now && stage._now !== stage._v && Date.now() - stage._t > 1500) { stage._t = Date.now(); order1('loadVideoById', [stage._v]); }
    if (stage._st !== 1 || stage._ok || (stage._now ? stage._now !== stage._v : !stage._gap)) return;
    stage._ok = true; curtain();
    if (big >= 0) hear(); else if (!(stage._keep > Date.now())) unload();
  }
  if (CAST) setInterval(function () {
    if (document.hidden) return;
    if (!stage && shown.length > 1 && frames().length >= Math.min(most, shown.length)) { for (var q = 0; q < shown.length; q++) if (vid(q) && calm(q)) { load(q); break; } }
    if (stage && big >= 0 && !stage._ok && vid(big) === stage._v && Date.now() - stage._at > (stage._wait || 20000)) lost(true);   // only a turning wheel
    var L = frames(), n = Date.now(), ok = L.filter(function (f) { return f._ever || f._in; }).length;
    if (L.length < most) { for (var i = 0; i < shown.length; i++) if (calm(i)) { unrest(i); return; } }
    // Half of them or more never start: this TV can do fewer. Take one away and leave it at that.
    if (L.length > 1 && ok * 2 <= L.length) for (var k = L.length - 1; k >= 0; k--) if (!L[k]._ever && !L[k]._in && n - L[k]._t0 > 20000 && L[k].parentNode.parentNode !== wall.children[big]) { most = Math.max(1, L.length - 1); rest(L[k].parentNode.parentNode); return; }
  }, 900);
  // The phone's own wall has a rest while its box "Put it on your TV" is open: that makes the box quick
  window.wtcWallRest = function (on) {
    if (CAST || !!on === resting) return; resting = !!on;
    if (on) [].slice.call(wall.children, 0, shown.length).forEach(rest);
    else shown.forEach(function (c, i) { setTimeout(function () { if (!resting) unrest(i); }, i * 250); });
  };
  window.wtcWallList = function () {
    return shown.map(function (c, i) { var f = wall.children[i] && wall.children[i].querySelector('iframe'); return { id: c.id, n: c.n, co: c.co || '', s: still(c), o: i === big ? 1 : 0, x: wall.children[i] && wall.children[i].contains(document.activeElement) && document.body.classList.contains('cw-keys') ? 1 : 0, p: c.type === 'image' ? 1 : CAST && i === big && vid(i) ? (ready(i) ? 1 : 3) : !f ? -9 : f._in ? 1 : f._st == null ? -5 : f._st }; });
  };
  // No id, or the cam that is open already: back to all of them
  window.wtcWallOpen = function (id) {
    for (var i = 0; i < shown.length; i++) if (shown[i].id === id && i !== big) { grow(i, false); return; }
    // The phone still had a cam in its list that has just left the wall: bring it back
    for (var k = shown.length - 1, c = id && byId[id]; c && k >= 0 && !(big >= 0 && shown[big].id === id); k--) if (k !== big && calm(k)) { swapAt(k, c); grow(k, false); return; }
    if (big >= 0) back();
  };
  // For the phone as a remote control (tvcast.js)
  window.wtcWallNext = function () { if (big >= 0) { back(); return; } for (var i = 0, c; i < shown.length && (c = next()); i++) swapAt(i, c); };

  // ---- tiles ----
  function listen(f) { try { f.contentWindow.postMessage('{"event":"listening","id":"cw","channel":"widget"}', '*'); } catch (e) {} }
  function tile(c) {
    var d = document.createElement('div'); d.className = 'cw-t'; d.setAttribute('data-id', c.id);
    var p = document.createElement('div'); p.className = 'cw-p';
    if (c.type === 'image') {
      var im = new Image(); im.alt = c.n; im.setAttribute('data-u', c.src); im._r = (c.r || 15) * 1000; im._at = Date.now();
      im.onerror = function () { im.onerror = null; swapEl(d); };
      im.src = c.src; p.appendChild(im);
    } else if (CAST || resting) {
      var pic = new Image(); pic.alt = ''; still(c, pic); p.appendChild(pic); d.className += ' cw-calm';
    } else player(p, c);
    var a = document.createElement('a'); a.className = 'cw-c'; a.href = '/cam/' + c.id + '.html';
    a.innerHTML = caption(c);
    d.appendChild(p); d.appendChild(a);
    return d;
  }
  function caption(c) { return '<b>' + esc(c.n) + '</b>' + (c.co ? '<span>' + esc(c.co) + '</span>' : ''); }
  function player(p, c) {
      var f = document.createElement('iframe'); f._t0 = Date.now();
      // On a TV the still picture stays until the video really plays (eight seconds at most), so nothing goes black in between
      if (CAST) { f.style.opacity = 0; setTimeout(function () { f.style.opacity = ''; }, 8000); }
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.title = c.n; f.tabIndex = -1;
      if (c.type === 'youtube') {
        f.onload = function () { listen(f); setTimeout(function () { listen(f); }, 2500); };
        f._at = Date.now(); f.src = c.src + '&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      } else { f.onload = function () { f._in = true; }; f.src = c.src; }
      p.appendChild(f);
  }
  function swapAt(i, c) {
    var old = wall.children[i], t;
    if (!c || !old || i >= shown.length || i === big) return;
    var had = old.contains(document.activeElement), f = CAST && old.querySelector('iframe'), v = c.type === 'youtube' && /\/embed\/([\w-]{11})/.exec(c.src);
    if (f && v && f._ever && shown[i].type === 'youtube') {   // on a TV the player stays and only changes its video
      shown[i] = c; old.setAttribute('data-id', c.id); still(c, old.querySelector('.cw-p img')); f.title = c.n; f.style.opacity = 0; f._st = null; f._at = Date.now();
      old.querySelector('.cw-c').href = '/cam/' + c.id + '.html'; old.querySelector('.cw-c').innerHTML = caption(c);
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'loadVideoById', args: [v[1]] }), '*'); } catch (e) {}
      setTimeout(function () { f.style.opacity = ''; }, 8000);
      return;
    }
    t = tile(c); t.style.gridRow = old.style.gridRow; t.style.gridColumn = old.style.gridColumn;
    wall.replaceChild(t, old); shown[i] = c;
    if (had) t.querySelector('.cw-c').focus({ preventScroll: true });
  }
  // A cam that will not play gives its place to the next one, forty times an hour at most.
  setInterval(function () { dead = 0; }, 36e5);
  function swapEl(el) {
    var i = [].indexOf.call(wall.children, el);
    if (i < 0 || i >= shown.length || ++dead > 40) return;
    if (i === big) shrink();
    var c = next(); if (c) swapAt(i, c);
  }
  window.addEventListener('message', function (e) {
    if (!/youtube/.test(e.origin) || typeof e.data !== 'string') return;
    var d; try { d = JSON.parse(e.data); } catch (x) { return; }
    if (!d) return;
    if (stage && e.source === stage.contentWindow) { onStage(d); return; }
    var fs = wall.getElementsByTagName('iframe');
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) {
      if (d.event === 'onError') swapEl(fs[i].parentNode.parentNode);
      else if (d.info && d.info.playbackQuality) fs[i].parentNode.setAttribute('data-q', d.info.playbackQuality);
      if (d.info && typeof d.info.playerState === 'number') { if (fs[i]._st !== d.info.playerState) { fs[i]._at = Date.now(); if (d.info.playerState === 1) { fs[i].style.opacity = ''; fs[i]._ever = true; } if (d.info.playerState === 1 && big >= 0 && fs[i] === yt(big)) setTimeout(hear, 300); } fs[i]._st = d.info.playerState; }
      break;
    }
  });
  document.addEventListener('camgone', function (e) { if (stage && e.target === stage) lost(); });
  wall.addEventListener('camgone', function (e) { var t = e.target.parentNode && e.target.parentNode.parentNode; if (t) swapEl(t); });   // ytnow.js: this one only plays an old recording
  // A stream whose owner's computer has stopped is often still called live by YouTube and only shows a turning wheel. After half a minute it gives its place to the next cam:
  // one at a time, at most twice an hour in the same place, and only while most of the others play. A browser that will not start players by itself is not sent round in circles.
  var hid = 0, moved = [];
  setInterval(function () {
    var n = Date.now(), fs = [].filter.call(wall.getElementsByTagName('iframe'), function (f) { return f._at; });
    if (document.hidden) { hid = n; return; }
    if (n - hid < 40000 || fs.filter(function (f) { return f._st === 1; }).length * 2 <= fs.length) return;
    for (var k = 0; k < fs.length; k++) {
      var el = fs[k].parentNode.parentNode, i = [].indexOf.call(wall.children, el);
      if (fs[k]._st !== 3 && fs[k]._st !== -1 || n - fs[k]._at < 32000) continue;
      moved[i] = (moved[i] || []).filter(function (t) { return n - t < 36e5; });
      if (moved[i].length < 2) { moved[i].push(n); swapEl(el); return; }
    }
  }, 5000);
  // Photo cams: fetch a fresh picture as often as the camera makes one (never more than every 15 seconds), and only show it once it has loaded.
  setInterval(function () {
    if (document.hidden) return;
    [].forEach.call(wall.querySelectorAll('img[data-u]'), function (im) {
      if (Date.now() - im._at < im._r - 1000) return;
      var u = im.getAttribute('data-u'), t = new Image(); im._at = Date.now();
      t.onload = function () { im.src = t.src; };
      t.src = u + (u.indexOf('?') < 0 ? '?' : '&') + '_t=' + Date.now();
    });
  }, 15000);

  // ---- layout ----
  function dims() {
    var bar = $('cwbrand'), cap = wall.querySelector('.cw-c'), t = null, h;
    // Before the first cam is on the wall, measure a stand-in caption, so the count and the layout work from the same height.
    if (!cap) { t = document.createElement('div'); t.className = 'cw-c'; t.innerHTML = '<b>x</b>'; t.style.visibility = 'hidden'; wall.appendChild(t); cap = t; }
    h = cap.offsetHeight; if (t) wall.removeChild(t);
    return { W: window.innerWidth, H: window.innerHeight - (bar ? bar.offsetHeight : 0), cap: h || 30 };
  }
  // The grid whose tiles come closest to the shape of a video (16:9) on this screen.
  var GAP = 8;
  function best(k, D) {
    var b = null;
    if (S.screen) {
      // Biggest 16:9 picture that fits, with the same gap between all the cams and round the edge.
      for (var q = 1; q <= k; q++) {
        var rr = Math.ceil(k / q), h = Math.min((D.H - GAP * (rr + 1)) / rr - D.cap, (D.W - GAP * (q + 1)) / q * 9 / 16);
        if (h > 0 && (!b || h - (q * rr - k) * 2 > b.s)) b = { c: q, r: rr, tw: Math.floor(h * 16 / 9), th: Math.floor(h), s: h - (q * rr - k) * 2 };
      }
      return b;
    }
    for (var c = 1; c <= k; c++) {
      var r = Math.ceil(k / c), tw = D.W / c, th = D.H / r - D.cap;
      if (th <= 0) continue;
      var s = Math.abs(Math.log(tw / th / (16 / 9))) + (c * r - k) * 0.2;
      if (!b || s < b.s) b = { c: c, r: r, tw: tw, th: th, s: s };
    }
    return b;
  }
  // On a small screen, show fewer cams at a time so every tile stays big enough to watch.
  function fitCount(k) {
    var D = dims();
    for (; k > 1; k--) { var b = best(k, D); if (b && b.tw >= 220 && b.th >= 124) return k; }
    return 1;
  }
  function layout() {
    var k = shown.length, old = wall.querySelector('.cw-b');
    if (old) wall.removeChild(old);
    if (!k) return;
    if (S.screen) {
      var D = dims(), b = best(k, D) || { c: 1, r: k, tw: D.W, th: D.H / k - D.cap };
      wall.style.gridTemplateColumns = 'repeat(' + b.c + ',' + b.tw + 'px)';
      wall.style.gridTemplateRows = 'repeat(' + b.r + ',' + (b.th + D.cap) + 'px)';
      cols = b.c;
      // A fixed place for every cam, so opening one does not make the others move up.
      for (var i = 0; i < k; i++) { wall.children[i].style.gridColumn = i % b.c + 1; wall.children[i].style.gridRow = Math.floor(i / b.c) + 1; }
      wall.style.maxWidth = '';
      var spare = b.c * b.r - k;
      if (spare > 0) {
        var d = document.createElement('div'); d.className = 'cw-t cw-b'; d.style.gridColumn = 'span ' + spare;
        d.innerHTML = '<b>Watch This Cam</b><span>watchthiscam.com</span>';
        wall.appendChild(d);
      }
    } else {
      var pref = { 1: 1, 4: 2, 6: 3, 9: 3, 12: 4, 16: 4, 24: 4 }[S.n] || 3, w = wall.parentNode.clientWidth;
      var c = w < 560 ? 1 : w < 900 ? Math.min(pref, 2) : pref;
      wall.style.gridTemplateColumns = 'repeat(' + Math.max(1, Math.min(c, k)) + ',1fr)';
      wall.style.gridTemplateRows = '';
      wall.style.maxWidth = k === 1 ? '960px' : '';
      for (var j = 0; j < k; j++) wall.children[j].style.gridColumn = wall.children[j].style.gridRow = '';
    }
  }
  function sched() {
    clearInterval(rotTimer);
    var r = S.rot || (S.screen && order.length > shown.length && S.mode === 'mine' ? 30 : 0);
    if (CAST && S.zoom) r = 0;   // the slideshow brings new cams already
    if (r && order.length > shown.length && (S.mode !== 'newyear' || S.n === 1)) rotTimer = setInterval(function () {
      if (document.hidden || !shown.length || big >= 0) return;
      // One cam at a time on New Year's Eve: go round the cams of the midnight that is coming
      var g = S.mode === 'newyear' && nyShown >= 0 ? cams(NY[nyShown]) : [], c = g.length > 1 ? g[(g.indexOf(shown[0]) + 1) % g.length] : next(); if (!c) return;
      swapAt(ri % shown.length, c); ri++;
    }, r * 1000);
  }
  function render() {
    big = -1; party = false; if (phase === 'hand') phase = ''; most = 3; document.body.classList.remove('cw-zoomed');
    buildOrder();
    document.body.classList.toggle('cw-ny', S.mode === 'newyear' && nyShown >= 0);   // the countdown gets its own line in the strip
    var k = Math.min(S.n, order.length);
    if (S.screen) k = fitCount(k);
    shown = order.slice(0, k); ptr = k; ri = 0;
    wall.innerHTML = ''; unload();
    shown.forEach(function (c) { wall.appendChild(tile(c)); });
    layout(); sched(); show();
  }
  // Sunrise and sunset move round the world, so check every five minutes and replace cams the sun has left.
  setInterval(function () {
    if (S.mode !== 'sun' || !sunReady || document.hidden) return;
    order = sunOrder(); ptr = 0;
    for (var i = 0; i < shown.length; i++) if (order.indexOf(shown[i]) < 0) { var c = next(); if (c) swapAt(i, c); }
  }, 300000);
  var rz;
  function onSize() {
    clearTimeout(rz);
    rz = setTimeout(function () {
      if (big >= 0) return; if (S.screen && fitCount(Math.min(S.n, order.length)) !== shown.length) render(); else layout();
    }, 200);
  }
  window.addEventListener('resize', onSize);
  window.addEventListener('orientationchange', onSize);

  // ---- one cam full size, by hand or as a slideshow ----
  var big = -1, cols = 1, phase = '', left = 0, turn = 0, done = -1, warm = -1, sound = false, tick = null, keyTimer = null;
  function place(d) { return d.getBoundingClientRect(); }
  // Grow or shrink from where the cam is, so the eye can follow it.
  function glide(d, from) {
    if (CAST) return;   // a TV box is too slow for it
    var to = place(d); if (!d.animate || !to.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    d.animate([{ transformOrigin: '0 0', transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + from.width / to.width + ',' + from.height / to.height + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }
  function grow(i, auto) {
    if (!S.screen || i < 0 || i >= shown.length || big === i) return;
    var had = big >= 0, old = big; if (had) wall.children[big].classList.remove('cw-big');
    if (!vid(i)) live(i);
    var d = wall.children[i], from = place(d);
    if (had) hush(old);
    big = i; d.classList.remove('cw-next'); d.classList.add('cw-big'); document.body.classList.add('cw-zoomed'); if (CAST) { load(i); curtain(); } hear(); if (had) sharp(old, false); sharp(i, true);
    if (!had) glide(d, from);
    if (!auto) { party = false; phase = 'hand'; }
    // The slideshow was started with a button of the bar and the frame is still there, where nobody sees it: OK would stop the show now.
    if (!auto || $('cwbrand').contains(document.activeElement)) aim(i);
    step(); note();
  }
  function shrink() {
    if (big < 0) return;
    var d = wall.children[big], from = place(d);
    party = false; hush(big); d.classList.remove('cw-big'); document.body.classList.remove('cw-zoomed'); sharp(big, false); big = -1; unload();
    glide(d, from); d.style.zIndex = 2; setTimeout(function () { d.style.zIndex = ''; }, 700);
    if (S.zoom) startWall(); else { phase = ''; note(); }
  }
  // Sound: only ever from the cam that is open full size, and only after someone has asked for it with the Sound button.
  function yt(i) { if (CAST && stage && i >= 0 && i === big && vid(i)) return stage; return shown[i] && shown[i].type === 'youtube' && wall.children[i] ? wall.children[i].querySelector('iframe') : null; }
  function hush(i) { var f = yt(i); if (f && f._loud) { f._loud = false; say(f, 'mute'); } }
  function hear() {
    var f = yt(big); if (!sound || !f) return;
    f._loud = true; say(f, 'unMute');
    // Some browsers stop a player that starts to make sound by itself. Then carry on without the sound.
    setTimeout(function () { if (f._loud && f._st === 2) { f._loud = false; say(f, 'mute'); say(f, 'playVideo'); } }, 1800);
  }
  function aim(i) { var a = wall.children[i] && wall.children[i].querySelector('.cw-c'); if (a) a.focus({ preventScroll: true }); }
  function back() { var i = big; shrink(); if (i >= 0) aim(i); }
  // On many TVs the Back button of the remote belongs to the browser and never gets here as a key. So there is one step more in the history as soon as a cam
  // opens: Back takes that step away, which means "all cams". When a cam goes back by itself the step stays for the next one, and when somebody presses Back
  // while no cam is open, we go one further, so that nobody has to press twice to leave. (Chrome skips a step that was made before anybody pressed a key or
  // touched the page. From the first key on it counts.)
  var stepped = !!(history.state && history.state.cwbig);
  function step() {
    if (stepped) return;
    try { var s = history.state || {}; s.cwall = 1; history.replaceState(s, '', location.href); history.pushState({ cwbig: 1 }, '', location.href); stepped = true; } catch (e) {}
  }
  window.addEventListener('popstate', function () {
    var s = history.state || {}, was = stepped;
    stepped = !!s.cwbig;
    if (!was || !s.cwall) return;
    save();   // the address of this step is from before; the wall may have been changed since
    if (big >= 0) back(); else history.back();
  });
  // YouTube sends a picture that suits the size of its player, so a cam that was small looks blocky when it opens. This lays the player
  // out at 1920 wide and scales it to fit, which makes YouTube send the sharp picture. The slideshow does it before a cam's turn comes.
  function sharp(i, on) {
    if (CAST) return;   // there the stage does this
    var fr = yt(i), p = fr && fr.parentNode; if (!fr) return;
    var w = p.offsetWidth, h = p.offsetHeight, W = CAST ? 1280 : 1920, k = W / w, s = fr.style;
    if (!on || k <= 1.05) { s.width = s.height = s.transform = s.transformOrigin = s.right = s.bottom = ''; return; }
    s.right = s.bottom = 'auto'; s.width = W + 'px'; s.height = Math.round(h * k) + 'px'; s.transformOrigin = '0 0'; s.transform = 'scale(' + 1 / k + ')';
  }
  // Can this cam be shown full size: a photo that has loaded, a YouTube player that says it is playing, or a player of somebody else that has loaded (those never say anything).
  function good(i) {
    var d = wall.children[i], im = d && d.querySelector('img[data-u]'), f = d && d.querySelector('iframe');
    return im ? im.naturalWidth > 0 : !!f && (f._st === 1 || !!f._in);
  }
  function startWall() { warm = -1; phase = 'wall'; left = Math.max(12, Math.min(60, S.zoom)); note(); }
  function pickTurn() {
    for (var t = 0; t < shown.length; t++) { var i = (turn + t) % shown.length; if (CAST && vid(i) ? left > 4 || ready(i) : good(i) || CAST && left > 4 && calm(i)) return i; }
    return -1;
  }
  var ZOOMS = [30, 60, 120, 300];
  function clock(s) { return s < 60 ? s + ' s' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function note() {
    var el = $('cwtimer'), bar = $('cwbar'), t = '', full = phase === 'one' ? S.zoom : Math.max(12, Math.min(60, S.zoom));
    if (S.screen && S.zoom && phase === 'wall') { var i = pickTurn(); if (i >= 0) t = 'Next in ' + clock(left) + ': ' + shown[i].n; }
    else if (S.screen && S.zoom && phase === 'one') t = 'All cams in ' + clock(left);
    else if (phase === 'hand' && big >= 0) t = 'Press OK or Back for all cams';
    if (phase !== 'hand') t = nyText() || t;
    if (el) el.textContent = t;
    if (bar) { bar.hidden = !(!party && S.screen && S.zoom && (phase === 'wall' || phase === 'one')); bar.style.width = Math.max(0, Math.min(100, 100 * left / (full || 1))) + '%'; }
    var nb = $('cwsnd'); if (nb) { nb.textContent = sound ? '🔊 Sound on' : '🔇 Sound off'; nb.setAttribute('aria-pressed', sound); }
    if (sound && big < 0 && !S.zoom && S.mode !== 'newyear') t = 'Open a cam to hear it'; if (el && t) el.textContent = t;
    document.body.classList.toggle('cw-timer', S.screen && !!t);
    var lb = $('cwlong'); if (lb) { lb.hidden = !S.zoom; lb.textContent = '⏱ ' + (S.zoom < 60 ? S.zoom + ' sec' : S.zoom % 60 ? clock(S.zoom) : S.zoom / 60 + ' min'); }
    var sb = $('cwshow'); if (sb) sb.textContent = S.zoom ? 'Stop' : 'Slideshow';
  }
  function show() {
    clearInterval(tick);
    if (!S.screen || !S.zoom) { if (phase !== 'hand') phase = ''; note(); return; }
    turn = 0; startWall();
    tick = setInterval(function () {
      if (document.hidden || phase === 'hand' || party || !shown.length) return;
      left--;
      if (phase === 'wall') {
        var i = pickTurn();
        if (left <= 12 && i >= 0 && i !== warm) { if (warm >= 0) sharp(warm, false); if (vid(i)) load(i, true); else live(i); sharp(warm = i, true); }
        [].forEach.call(wall.children, function (d, j) { d.classList.toggle('cw-next', left <= 5 && j === i); });
        if (left <= 0) {
          if (i < 0) { if (CAST) { turn++; warm = -1; left = 12; } else left = 3; }
          else {
            turn = i + 1; phase = 'one'; left = S.zoom; grow(i, true);
            // The cam that had the turn before makes room for a new one. It comes in now, behind the big one, so that YouTube's
            // title and symbol have gone again when the wall comes back.
            if (order.length > shown.length && done >= 0 && done !== i && S.mode !== 'newyear') { var c = next(); if (c) swapAt(done, c); }
            done = warm = -1;
          }
        }
      } else if (left <= 0) {
        done = big; shrink();
      }
      note();
    }, 1000);
  }
  // From the phone (tvcast.js). A wall of one cam has nothing to open: there the cam itself is heard, each new one as soon as it plays.
  window.wtcWallSound = function (on) { if (!!on !== sound) toggleSound(); if (!sound && shown.length === 1) hush(0); };
  setInterval(function () { var f = sound && S.screen && big < 0 && shown.length === 1 && yt(0); if (f && f._st === 1 && !f._loud) { f._loud = true; say(f, 'unMute'); } }, 1500);
  function toggleSound() { sound = !sound; if (sound) hear(); else hush(big); note(); }
  // ---- remote control and keyboard ----
  function stops() { return [].slice.call(wall.querySelectorAll('.cw-c')).concat([].slice.call(document.querySelectorAll('#cwbrand button')).filter(function (b) { return !b.hidden && b.offsetWidth; })); }
  // The key, also for old TV browsers that only give its number. 461 and 10009 are Back on the remotes of LG and Samsung.
  var KEYS = { 8: 'Backspace', 13: 'Enter', 27: 'Escape', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 461: 'GoBack', 10009: 'GoBack' };
  function keyOf(e) { return KEYS[e.keyCode] || e.key || ''; }
  function typing(e) { return /^(INPUT|TEXTAREA)$/.test(e.target.tagName); }
  function move(k, seen) {
    var L = stops(), n = shown.length, at = L.indexOf(document.activeElement), to;
    if (at < 0) to = 0;
    else if (!seen) return;   // the frame had faded: the first press only shows where it is
    else if (at < n) {
      if (k === 'ArrowLeft') to = at - 1; else if (k === 'ArrowRight') to = at + 1;
      else if (k === 'ArrowUp') to = at - cols; else to = at + cols < n ? at + cols : Math.floor(at / cols) < Math.floor((n - 1) / cols) ? n - 1 : n;
    } else to = k === 'ArrowUp' ? n - 1 : k === 'ArrowLeft' ? at - 1 : k === 'ArrowRight' ? at + 1 : at;
    if (L[to]) L[to].focus({ preventScroll: true });
  }
  // The frame round the chosen cam shows while the remote is in use and fades a few seconds later.
  function keysOn() {
    document.body.classList.add('cw-keys'); clearTimeout(keyTimer);
    keyTimer = setTimeout(function () { document.body.classList.remove('cw-keys'); }, 8000);
  }
  document.addEventListener('keydown', function (e) {
    if (!S.screen || typing(e)) return;
    var k = keyOf(e), seen = document.body.classList.contains('cw-keys');
    if (S.zoom) step();
    if (/^Arrow/.test(k)) {
      e.preventDefault(); keysOn();
      if (big >= 0 && document.activeElement && document.activeElement.id === 'cwsnd' && k !== 'ArrowUp') return;
      if (big >= 0 && k === 'ArrowDown') { if ($('cwsnd')) $('cwsnd').focus({ preventScroll: true }); }
      else if (big >= 0 && k === 'ArrowUp') aim(big);
      else if (big >= 0) { var n = shown.length, i = (big + (/Left/.test(k) ? n - 1 : 1)) % n; if (n > 1) grow(i, false); }
      else move(k, seen);
    } else if (/^(Escape|Backspace|GoBack|BrowserBack|XF86Back)$/.test(k)) {
      if (big >= 0) { e.preventDefault(); e.stopImmediatePropagation(); keysOn(); back(); }
    } else if (k === 'm' || k === 'M') toggleSound();
    else if (k === 'Enter') {
      keysOn();
      if (e.repeat) e.preventDefault();   // OK is still held down
      // A cam is open: OK goes back to all of them, whoever opened it, unless the arrows have put the frame on the Sound button.
      else if (big >= 0) { if (!$('cwbrand').contains(document.activeElement)) { e.preventDefault(); back(); } }
      else if (stops().indexOf(document.activeElement) < 0) { e.preventDefault(); move(k); }
    }
  }, true);
  // ---- the arrows on the set-up page ----
  // A remote has no Tab key. The first arrow puts the frame on "Full screen", left and right go to the button beside it, up and down to the nearest one in the
  // next line. Where there is none, or when it is far away, the page scrolls as it always does.
  function walk(k) {
    var main = wall.parentNode, at = document.activeElement, H = window.innerHeight, go = $('cwgo'), to = null, r = at.getBoundingClientRect(), up = k === 'ArrowUp', line = 1e9, far = 1e9;
    var L = [].filter.call(main.querySelectorAll('button, a[href], input, textarea, summary'), function (b) { var d = b.closest && b.closest('details'); return b.offsetWidth && (!d || d.open || b.tagName === 'SUMMARY'); }), i = L.indexOf(at);
    if (i < 0) { r = go.getBoundingClientRect(); to = r.top >= 0 && r.bottom <= H ? go : null; }
    else if (up ? r.bottom < 0 : k === 'ArrowDown' && r.top > H) return false;   // the frame is out of sight on that side: scroll there first
    else if (!up && k !== 'ArrowDown') to = L[k === 'ArrowLeft' ? i - 1 : i + 1] || at;
    else L.forEach(function (b) {
      var q = b.getBoundingClientRect(), gap = up ? r.top - q.bottom : q.top - r.bottom, side = Math.abs((q.left + q.right - r.left - r.right) / 2);
      if (gap < -4 || q.bottom < -H / 2 || q.top > H * 1.5) return;
      if (gap < line - 20 || (gap < line + 20 && side < far)) { line = Math.min(line, gap); far = side; to = b; }
    });
    if (!to) return false;
    clearTimeout(keyTimer); document.body.classList.add('cw-keys'); to.focus();
    return true;
  }
  document.addEventListener('keydown', function (e) {
    var k = keyOf(e), t = e.target;
    if (S.screen || e.defaultPrevented || !/^Arrow/.test(k) || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    if (t !== document.body && t !== document.documentElement && !wall.parentNode.contains(t)) return;   // the search and the menu of the header have arrows of their own
    if (typing(e) && (t.tagName === 'TEXTAREA' || !/Up|Down/.test(k))) return;   // there the arrows move the cursor
    if (walk(k)) e.preventDefault();
  });
  document.addEventListener('mousedown', function () { document.body.classList.remove('cw-keys'); });
  // In screen mode the name under a cam opens it full size; on the normal page it still leads to the cam's own page.
  wall.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.cw-c') : null; if (!a || !S.screen) return;
    e.preventDefault();
    var i = [].indexOf.call(wall.children, a.parentNode);
    if (big >= 0) back(); else grow(i, false);
  });
  // Many TV browsers move a pointer with the remote, and OK is a click. A click on the picture lands inside the player, where this page
  // cannot see it, but the player takes the focus, and that is the sign. The click also pauses the player, so ask it to carry on.
  function say(f, cmd) { try { f.contentWindow.postMessage('{"event":"command","func":"' + cmd + '","args":""}', '*'); } catch (e) {} }
  var lastPick = 0;
  function picked() {
    var f = document.activeElement;
    if (!S.screen || !f || f.tagName !== 'IFRAME' || !wall.contains(f)) return;
    var i = [].indexOf.call(wall.children, f.parentNode.parentNode), n = Date.now();
    f.blur(); try { window.focus(); } catch (e) {}
    if (n - lastPick > 700) { lastPick = n; if (big >= 0) back(); else grow(i, false); }
    if (shown[i] && shown[i].type === 'youtube') [250, 900, 2000].forEach(function (t) { setTimeout(function () { say(f, 'playVideo'); }, t); });
  }
  window.addEventListener('blur', function () { setTimeout(picked, 30); });
  wall.addEventListener('click', function (e) { if (S.screen && e.target.tagName === 'IMG') { var i = [].indexOf.call(wall.children, e.target.closest('.cw-t')); if (big >= 0) back(); else grow(i, false); } });

  // ---- full-screen mode ----
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function canFs() { var e = document.documentElement; return !!(e.requestFullscreen || e.webkitRequestFullscreen); }
  function goFull() {
    var e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen;
    if (!f) return;
    try { var p = f.call(e); if (p && p.catch) p.catch(function () {}); } catch (x) {}
  }
  function exitFs() { var f = document.exitFullscreen || document.webkitExitFullscreen; if (f && fsEl()) try { f.call(document); } catch (x) {} }
  function wake() {
    if (!S.screen || !navigator.wakeLock || document.hidden) return;
    try { navigator.wakeLock.request('screen').then(function (l) { wl = l; }).catch(function () {}); } catch (e) {}
  }
  function fsBtn() {
    var b = $('cwfs'); if (!b) return;
    b.hidden = !canFs();
    b.textContent = fsEl() ? 'Exit full screen' : 'Full screen';
  }
  // The screen layout never depends on the browser agreeing to go full screen: it fills the window either way.
  function enter(real) {
    S.screen = true; document.body.classList.add('cw-on'); window.scrollTo(0, 0);
    render(); fsBtn(); wake(); try { window.focus(); } catch (e) {}
    if (real) goFull();
  }
  function leave() {
    guest(false);
    S.screen = false; sound = false; clearInterval(tick); phase = ''; linkScreen = false; document.body.classList.remove('cw-on');
    exitFs(); if (wl) { try { wl.release(); } catch (e) {} wl = null; }
    render(); save();
    clearTimeout(keyTimer); $('cwgo').focus({ preventScroll: true });   // the button that was pressed is gone, and a remote has to go on from somewhere
  }
  function onFs() {
    if (!fsEl() && S.screen && !linkScreen) leave();
    fsBtn(); setTimeout(layout, 150);
  }
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('keydown', function (e) {
    if (!S.screen || typing(e)) return;
    var k = keyOf(e);
    if (k === 'f' || k === 'F') { if (fsEl()) exitFs(); else goFull(); }
    else if (k === 'Escape' && !fsEl()) leave();
  });

  // ---- controls ----
  function setUI() {
    [].forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.classList.toggle('on', b.getAttribute('data-m') === S.mode); });
    // on a phone the channels stand in one row that slides: bring the chosen one into sight
    var row = document.querySelector('.cw-chs'), at = row && row.querySelector('.on'), a = at && at.getBoundingClientRect(), b = a && row.getBoundingClientRect(); if (a && (a.left < b.left || a.right > b.right)) row.scrollLeft += a.left - b.left - 60;
    [].forEach.call(document.querySelectorAll('[data-n]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-n') === S.n); });
    [].forEach.call(document.querySelectorAll('[data-z]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-z') === S.zoom); });
    [].forEach.call(document.querySelectorAll('[data-r]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-r') === S.rot); });
    [].forEach.call(document.querySelectorAll('[data-one]'), function (b) { b.classList.toggle('on', S.n === 1); });
    var zs = $('cwzooms'); if (zs) zs.hidden = S.n === 1;   // one cam is full size already
    var sm = $('cwsum'); if (sm) sm.textContent = (S.n === 1 ? 'one cam at a time' : S.n + ' cams') + (S.rot ? ', a new one every ' + (S.rot < 60 ? S.rot + ' seconds' : S.rot < 120 ? 'minute' : Math.round(S.rot / 60) + ' minutes') : '') + (S.zoom && S.n > 1 ? ', slideshow on' : '');
    title();
    var bld = $('cwbuild'); if (bld) bld.hidden = S.mode !== 'mine';
    var lb = $('cwlinkbox'); if (lb) lb.hidden = true;
    var eb = $('cwembedbox'); if (eb) eb.hidden = true;
    var m = $('cwmine');
    if (m) {
      var list = mine();
      m.innerHTML = list.length
        ? list.map(function (c) { return '<button type="button" class="chip on" data-del="' + c.id + '" title="Take off the wall">' + esc(c.n) + ' ✕</button>'; }).join('')
        : '<span class="cw-note">Nothing picked yet. Search above, or keep the cams that are on the wall now.</span>';
    }
    var kp = $('cwkeep'); if (kp) kp.hidden = mine().length > 0;
  }
  function change() { setUI(); render(); save(); }
  function named() { return S.mode === 'mine' && S.cams.length ? S.name.trim() : ''; }
  function title() {
    var h = $('cwname'), t = named(), nm = $('cwnm'), by = document.querySelector('#cwbrand > span');
    if (h) h.textContent = t ? '⭐ ' + t : '📺 Cam wall';
    if (nm && nm !== document.activeElement) nm.value = S.name;
    if (by) { var o = by.querySelector('.cw-nm'); if (!o) { o = document.createElement('b'); o.className = 'cw-nm'; by.insertBefore(o, by.firstChild); } o.textContent = t ? t + '  ·  ' : ''; }
  }
  // The link somebody gets opens this page with the wall on it, so "Put it on your TV" is there for them too.
  function share() {
    var h = enc(false), u = SITE + '/wall' + (h ? '#' + h : ''), t = named() || { mix: 'Live cams from all over the world', newyear: 'Follow midnight around the world, live', christmas: 'Christmas squares, live', sun: 'Where the sun is rising and setting right now', beach: 'Beaches, live', surf: 'Surf, live', ski: 'Snow, live', animals: 'Animals, live', city: 'City streets, live', trains: 'Trains, live', ships: 'Ships and harbours, live', planes: 'Airports, live', volcanoes: 'Volcanoes, live', ireland: 'Ireland, live', mine: 'My wall of live cams' }[S.mode];
    if (navigator.share) { navigator.share({ title: t, text: t, url: u }).catch(function () {}); return; }
    var box = $('cwlinkbox'), inp = $('cwlinkurl'), msg = $('cwlinkmsg'), ok = false;
    box.hidden = false; inp.value = u; inp.focus(); inp.select();
    function done(ok) { msg.textContent = ok ? 'Link copied. Paste it in a message.' : 'Copy this link and paste it in a message.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { done(true); }, function () { done(false); });
    else { try { ok = document.execCommand('copy'); } catch (e) {} done(ok); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    var a;
    if ((a = b.getAttribute('data-m'))) {
      S.mode = a; S.up = false;
      if (a === 'sun' && !sunReady) return loadSun(change);
      change();
    } else if (b.hasAttribute('data-one')) { S.n = 1; S.zoom = 0; if (!S.rot) S.rot = 60; change(); }
    else if ((a = b.getAttribute('data-n'))) { if (S.n === 1) S.rot = 0; S.n = +a; change(); }
    else if ((a = b.getAttribute('data-r')) != null) { S.rot = +a; change(); }
    else if ((a = b.getAttribute('data-z')) != null) { S.zoom = +a; setUI(); save(); show(); }
    else if (b.id === 'cwsnd') toggleSound();
    else if (b.id === 'cwlong') { S.zoom = ZOOMS[(ZOOMS.indexOf(S.zoom) + 1) % ZOOMS.length]; if (phase === 'one') left = S.zoom; else if (phase === 'wall') startWall(); setUI(); save(); note(); }
    else if (b.id === 'cwshow') { S.zoom = S.zoom ? 0 : 60; if (big >= 0) shrink(); setUI(); save(); show(); }
    else if ((a = b.getAttribute('data-add'))) {
      if (S.cams.indexOf(a) < 0 && S.cams.length < MAXMINE) S.cams.push(a);
      S.mode = 'mine'; change(); again(a);
    } else if ((a = b.getAttribute('data-del'))) {
      var at = [].indexOf.call($('cwmine').children, b), left;
      S.cams = S.cams.filter(function (x) { return x !== a; }); change(); again(a);
      // Without a mouse the next cam in the row gets the frame, because the one that had it is gone.
      if (at >= 0 && !e.detail) { left = $('cwmine').querySelectorAll('button'); (left[Math.min(at, left.length - 1)] || q).focus({ preventScroll: true }); }
    } else if (b.id === 'cwnext') { at = most; most += MOST; search(true); left = res.querySelectorAll('.fd-row')[at]; if (left) left.focus({ preventScroll: true }); }
    else if (b.hasAttribute('data-ask')) { q.value = b.getAttribute('data-ask'); search(); q.focus(); }
    else if (b.id === 'cwkeep') { S.cams = shown.map(function (c) { return c.id; }); S.mode = 'mine'; change(); }
    else if (b.id === 'cwshuffle' || b.id === 'cwshuf2') { if (S.mode === 'mine' && S.cams.length) shuffle(S.cams); render(); save(); }
    else if (b.id === 'cwgo') enter(true);
    else if (b.id === 'cwfs') { if (fsEl()) exitFs(); else goFull(); }
    else if (b.id === 'cwedit') leave();
    else if (b.id === 'cwshare') share();
    else if (b.id === 'cwown') { guest(false); var own = null; try { own = clean(JSON.parse(localStorage.getItem('wtc_wall') || 'null')); } catch (x) {} S.cams = own && own.cams || []; S.name = own && own.name || ''; S.mode = 'mine'; change(); $('cwq').focus(); }
    else if (b.id === 'cwlink') copyLink();
    else if (b.id === 'cwembed') copyEmbed();
  });
  // the short addresses (TV_WALLS in build.js)
  function shortTv() { return { mix: 'tv', beach: 'tv/beach', animals: 'tv/animals', ski: 'tv/snow', surf: 'tv/surf', city: 'tv/city', trains: 'tv/trains', ships: 'tv/ships', planes: 'tv/planes', volcanoes: 'tv/volcanoes', ireland: 'tv/ireland', sun: 'tv/sun', christmas: 'tv/christmas', newyear: 'midnight' }[S.mode]; }
  // For the box "Put it on your TV" (ontv.js)
  window.wtcWallNow = function () { var one = S.mode === 'mine' && S.cams.length ? 'cams=' + S.cams.join(',') + '&' : S.mode === 'mix' || S.mode === 'mine' ? '' : 'mode=' + S.mode + '&'; return { hash: one + 'n=' + (S.n === 1 ? 1 : Math.max(12, S.n)) + '&rotate=60', cast: location.origin + '/wall#' + enc(true), type: 'watchthiscam.com/' + (shortTv() || 'tv') }; };
  function copyLink() {
    var u = SITE + '/wall#' + enc(true), box = $('cwlinkbox'), inp = $('cwlinkurl'), msg = $('cwlinkmsg');
    box.hidden = false; inp.value = u; inp.focus(); inp.select();
    var extra = S.mode === 'mix' ? ' It shows a fresh mix of cams each time.' : '';
    var tv = shortTv();
    if (tv) extra += ' Easier to type on a TV: watchthiscam.com/' + tv + ' (6 cams and the slideshow).';
    function done(ok) { msg.textContent = (ok ? 'Link copied. Open it on your TV or tablet and it goes straight to this wall.' : 'Copy this link and open it on your TV or tablet.') + extra; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { done(true); }, function () { done(false); });
    else { var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} done(ok); }
  }
  // The same wall as a piece of code to paste into another website. The embed shows 9 cams at most.
  function copyEmbed() {
    var a = [], box = $('cwembedbox'), ta = $('cwembedcode'), msg = $('cwembedmsg');
    if (!box || !ta) return;
    if (S.mode === 'mine' && S.cams.length) a.push('cams=' + S.cams.join(',')); else if (S.mode === 'newyear') a.push('cams=' + nyOrder(0).map(function (c) { return c.id; }).slice(0, MAXMINE).join(',')); else if (SETS[S.mode]) a.push('cams=' + shuffle(SETS[S.mode].slice()).slice(0, MAXMINE).join(',')); else a.push('mode=' + (S.mode === 'sun' ? 'sun' : 'mix'));
    a.push('n=' + Math.min(S.n, 9));
    if (S.rot) a.push('rotate=' + S.rot);
    var code = '<iframe src="https://www.watchthiscam.com/embed/wall#' + a.join('&') + '" width="100%" height="640" style="width:100%;height:80vh;min-height:420px;max-height:760px;border:0" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="Live webcam wall"></iframe>\n<p style="font-size:16px">Live cams via <a href="https://www.watchthiscam.com/wall">Watch This Cam</a></p>';
    box.hidden = false; ta.value = code; ta.focus(); ta.select();
    var note = ' Paste it into your own page. It shows up to 9 cams at once, and fewer on a small screen.';
    function done(ok) { if (msg) msg.textContent = (ok ? 'Embed code copied.' : 'Copy this code.') + note; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { done(true); }, function () { done(false); });
    else { var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} done(ok); }
  }
  // ---- "Add a cam" ----
  // It finds cams the way the search in the header does. That is find.js, and its lists only come when somebody goes to this field. A browser that cannot read
  // find.js (an old TV), or does not get the lists, looks for the words in the names of the cams on this page.
  var q = $('cwq'), res = $('cwres'), F = null, MOST = 10, most = MOST, simple = true;
  function lists() {
    var draw = function () { search(true); };
    F = window.WTCFind; simple = !F;   // only now: this file runs before find.js
    if (!F || window.WTC_ALL) return;
    F.loadAll().then(draw, function () { simple = true; draw(); });
    ['places', 'towns'].forEach(function (x) { F.load(x).then(draw, function () {}); });
  }
  // The cams that fit, as [id, how it looks in the list], and what to say about them.
  function hits(text) {
    var out = [], have = {}, say = '', f, A;
    if (simple) {
      var t = text.toLowerCase().split(/\s+/);
      W.forEach(function (c) {
        var h = (c.n + ' ' + (c.co || '')).toLowerCase();
        if (t.every(function (x) { return h.indexOf(x) >= 0; })) out.push([c.id, '<span class="fd-txt"><b>' + esc(c.n) + '</b><i>' + esc((c.co || '') + (c.type === 'image' ? ' (photo)' : '')) + '</i></span>', c.type === 'image']);
      });
      out.sort(function (a, b) { return a[2] - b[2]; });
      return { out: out, say: '' };
    }
    f = F.find(text, true); A = window.WTC_ALL.cams;
    function take(i, km) { var id = A[i][0]; if (byId[id] && !have[id]) { have[id] = 1; out.push([id, F.camText(A[i], km)]); } }
    if (f) {
      F.top(f, 300).forEach(function (i) { take(i); });
      f.near.forEach(function (x) { take(x[0], x[1]); });
      if (f.missing || (!f.main.length && f.near.length)) say = esc(F.nothingHere(f.asked || f.fixed || text, f).join('. '));
      else if (f.fixed && f.only < 0) say = 'Nothing for “' + esc(text) + '”. Showing “' + esc(f.fixed) + '”.';
      if (!out.length && f.main.length) say = 'We have cams for that, but they can only be seen on their own pages.';
      else if (!out.length && f.guess) say = 'No cams match that. Did you mean <button type="button" class="chip" data-ask="' + esc(f.guess) + '">' + esc(f.guess) + '</button>?';
    }
    return { out: out, say: say };
  }
  function search(keep) {
    if (!q || !res) return;
    var text = q.value.trim(), h, html = '';
    if (keep !== true) most = MOST;
    if (text.length < 2) { res.innerHTML = ''; return; }
    if (!simple && !window.WTC_ALL) { res.innerHTML = '<span class="cw-note">Getting the list of cams.</span>'; return; }
    h = hits(text);
    if (S.cams.length >= MAXMINE) h.say = 'Your wall is full: it can have ' + MAXMINE + ' cams. Take one off to add another.';
    if (!h.out.length) h.say = h.say || 'No cams match that. Try a place, like Bondi or Tokyo.';
    if (h.say) html = '<span class="cw-note">' + h.say + '</span>';
    if (h.out.length) html += '<div class="fd-list">' + h.out.slice(0, most).map(function (x) {
      var on = S.cams.indexOf(x[0]) >= 0;
      return '<button type="button" class="fd-row fd-cam" data-' + (on ? 'del' : 'add') + '="' + x[0] + '"' + (on ? ' title="Take off the wall"' : '') + '>' + x[1] + '<span class="cw-add">' + (on ? '✓ On your wall' : '＋ Add') + '</span></button>';
    }).join('') + '</div>';
    if (h.out.length > most) html += '<button type="button" class="chip" id="cwnext">Show more (' + most + ' of ' + h.out.length + ')</button>';
    res.innerHTML = html;
    if (window.WTCDay) window.WTCDay(res);
  }
  // A cam was added or taken off: the list says so, and the frame of the remote stays where it is.
  function again(id) {
    var had = res && res.contains(document.activeElement), b;
    search(true);
    b = had && res.querySelector('[data-add="' + id + '"], [data-del="' + id + '"]'); if (b) b.focus({ preventScroll: true });
  }
  if ($('cwnm')) $('cwnm').addEventListener('input', function () { S.name = tidy(this.value); title(); save(); });
  if (q) { q.addEventListener('input', search); q.addEventListener('focus', lists); }

  // ---- start ----
  var fromLink = parse(location.hash), stored = null;
  if (!fromLink) { try { stored = clean(JSON.parse(localStorage.getItem('wtc_wall') || 'null')); } catch (e) {} }
  apply(fromLink || stored);
  linkScreen = !!(fromLink && fromLink.screen);
  // Somebody else's wall: only the wall, and a button to make one yourself. Your own wall (this browser has it saved) keeps all its buttons.
  function guest(on) { document.body.classList.toggle('cw-guest', on); }
  function theirs(o) { if (!o || !o.cams || !o.cams.length) return false; try { var m = JSON.parse(localStorage.getItem('wtc_wall') || '{}'); return (m.cams || []).join() !== o.cams.join(); } catch (e) { return true; } }
  guest(theirs(fromLink));
  function go() { setUI(); if (linkScreen) enter(false); else render(); }
  if (S.mode === 'sun') loadSun(go); else go();
  window.addEventListener('hashchange', function () {
    if (location.hash === '#' + enc(linkScreen && S.screen)) return;   // Back, and nothing else has changed
    var o = parse(location.hash); if (!o) return;
    guest(theirs(o));
    S.rot = 0; S.zoom = 0; S.cams = []; S.name = ''; S.mode = 'mix'; apply(o);
    var scr = !!o.screen;
    function re() { setUI(); if (scr && !S.screen) { linkScreen = true; enter(false); } else render(); }
    if (S.mode === 'sun' && !sunReady) loadSun(re); else re();
  });
})();
