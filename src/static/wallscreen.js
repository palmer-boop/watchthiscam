// Watch This Cam: the cam wall (/wall).
// Grids of 1 to 24 cams, a full-screen mode for TVs and tablets, build-your-own walls with a shareable link,
// a mode that swaps cams in and out, and a sunrise/sunset mode. The wall's state lives in the address after the #,
// for example /wall#cams=a,b,c&n=4&rotate=60&screen=1
// zoom=30 is the slideshow: the wall opens one cam full size for 30 seconds, goes back to all of them, then opens the next.
// On a TV the arrow keys move between cams, OK opens one, and Back or OK goes back to the wall.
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
  var S = { mode: 'mix', n: 6, rot: 0, zoom: 0, cams: [], screen: false };
  var order = [], ptr = 0, shown = [], rotTimer = null, ri = 0, sunReady = false, dead = 0, linkScreen = false, wl = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return (s + '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---- state in the address ----
  function clean(o) {
    var r = {};
    if (!o) return null;
    if (o.cams && o.cams.length) r.cams = o.cams.filter(function (x) { return /^[a-z0-9-]{1,80}$/.test(x); }).slice(0, MAXMINE);
    if (/^(mix|sun|mine)$/.test(o.mode) || (o.mode === 'newyear' && NY.length) || (typeof o.mode === 'string' && SETS.hasOwnProperty(o.mode))) r.mode = o.mode;
    if (NS.indexOf(+o.n) >= 0) r.n = +o.n;
    if (o.rot != null && +o.rot >= 0) { r.rot = Math.min(3600, +o.rot | 0); if (r.rot && r.rot < 10) r.rot = 10; }
    if (o.zoom != null && +o.zoom >= 0) { r.zoom = Math.min(600, +o.zoom | 0); if (r.zoom && r.zoom < 10) r.zoom = 10; }
    if (o.screen) r.screen = true;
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
  }
  function save() {
    try { localStorage.setItem('wtc_wall', JSON.stringify({ mode: S.mode, n: S.n, rot: S.rot, zoom: S.zoom, cams: S.cams })); } catch (e) {}
    var h = enc(linkScreen && S.screen);
    try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) {}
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
      var d = Math.abs(sunAlt(p[4], p[5], now) - 1), x = { c: c, d: d, ph: c.type === 'image' ? 1 : 0 };
      if (d <= 7) near.push(x); else if (!x.ph) far.push(x);
    });
    near.sort(function (a, b) { return a.ph - b.ph || a.d - b.d; });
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
  // On this computer only, ?at=2026-12-31T12:58:00Z pretends it is another time, for testing.
  var skew = 0, nyShown = -1, nyOpened = -1, party = false, AFTER = 900000, OPEN_FROM = 60000, OPEN_TO = 300000;
  if (SITE === location.origin && /^http:/.test(SITE)) { var tm = Date.parse((/[?&]at=([^&]+)/.exec(location.search) || [])[1]); if (tm) skew = tm - Date.now(); }
  function nyNow() { return Date.now() + skew; }
  function nyAt() { for (var i = 0, t = nyNow(); i < NY.length; i++) if (t < NY[i][0] + AFTER) return i; return -1; }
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
      var n = Math.min(shown.length, cams(NY[i]).length), k = -1;
      for (var j = 0; j < n && k < 0; j++) if (good(j)) k = j;
      if (k >= 0 && to < -OPEN_FROM) { if (big !== k) sharp(k, true); }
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

  // ---- tiles ----
  function listen(f) { try { f.contentWindow.postMessage('{"event":"listening","id":"cw","channel":"widget"}', '*'); } catch (e) {} }
  function tile(c) {
    var d = document.createElement('div'); d.className = 'cw-t'; d.setAttribute('data-id', c.id);
    var p = document.createElement('div'); p.className = 'cw-p';
    if (c.type === 'image') {
      var im = new Image(); im.alt = c.n; im.setAttribute('data-u', c.src);
      im.onerror = function () { im.onerror = null; swapEl(d); };
      im.src = c.src; p.appendChild(im);
    } else {
      var f = document.createElement('iframe');
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.title = c.n; f.tabIndex = -1;
      if (c.type === 'youtube') {
        f.onload = function () { listen(f); setTimeout(function () { listen(f); }, 2500); };
        f.src = c.src + '&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      } else f.src = c.src;
      p.appendChild(f);
    }
    var a = document.createElement('a'); a.className = 'cw-c'; a.href = '/cam/' + c.id + '.html';
    a.innerHTML = '<b>' + esc(c.n) + '</b>' + (c.co ? '<span>' + esc(c.co) + '</span>' : '');
    d.appendChild(p); d.appendChild(a);
    return d;
  }
  function swapAt(i, c) {
    var old = wall.children[i], t;
    if (!c || !old || i >= shown.length || i === big) return;
    var had = old.contains(document.activeElement);
    t = tile(c); t.style.gridRow = old.style.gridRow; t.style.gridColumn = old.style.gridColumn;
    wall.replaceChild(t, old); shown[i] = c;
    if (had) t.querySelector('.cw-c').focus({ preventScroll: true });
  }
  // A cam that will not play gives its place to the next one.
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
    var fs = wall.getElementsByTagName('iframe');
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) {
      if (d.event === 'onError') swapEl(fs[i].parentNode.parentNode);
      else if (d.info && d.info.playbackQuality) fs[i].parentNode.setAttribute('data-q', d.info.playbackQuality);
      if (d.info && typeof d.info.playerState === 'number') fs[i]._st = d.info.playerState;
      break;
    }
  });
  // Photo cams: fetch a fresh picture every 15 seconds, and only show it once it has loaded.
  setInterval(function () {
    if (document.hidden) return;
    [].forEach.call(wall.querySelectorAll('img[data-u]'), function (im) {
      var u = im.getAttribute('data-u'), t = new Image();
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
    if (r && order.length > shown.length && S.mode !== 'newyear') rotTimer = setInterval(function () {
      if (document.hidden || !shown.length || big >= 0) return;
      var c = next(); if (!c) return;
      swapAt(ri % shown.length, c); ri++;
    }, r * 1000);
  }
  function render() {
    big = -1; party = false; document.body.classList.remove('cw-zoomed');
    buildOrder();
    document.body.classList.toggle('cw-ny', S.mode === 'newyear' && nyShown >= 0);   // the countdown gets its own line in the strip
    var k = Math.min(S.n, order.length);
    if (S.screen) k = fitCount(k);
    shown = order.slice(0, k); ptr = k; ri = 0;
    wall.innerHTML = '';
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
    var to = place(d); if (!d.animate || !to.width || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    d.animate([{ transformOrigin: '0 0', transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + from.width / to.width + ',' + from.height / to.height + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }
  function grow(i, auto) {
    if (!S.screen || i < 0 || i >= shown.length || big === i) return;
    var had = big >= 0, old = big; if (had) wall.children[big].classList.remove('cw-big');
    var d = wall.children[i], from = place(d);
    if (had) hush(old);
    big = i; hear(); d.classList.remove('cw-next'); d.classList.add('cw-big'); document.body.classList.add('cw-zoomed'); if (had) sharp(old, false); sharp(i, true);
    if (!had) glide(d, from);
    if (!auto) { party = false; phase = 'hand'; d.querySelector('.cw-c').focus({ preventScroll: true }); }
    // The remote's Back button then means "back to the wall".
    if (!auto && !(history.state && history.state.cwbig)) try { history.pushState({ cwbig: 1 }, '', location.href); } catch (e) {}
    note();
  }
  function shrink() {
    if (big < 0) return;
    var d = wall.children[big], from = place(d);
    party = false; hush(big); d.classList.remove('cw-big'); document.body.classList.remove('cw-zoomed'); sharp(big, false); big = -1;
    glide(d, from); d.style.zIndex = 2; setTimeout(function () { d.style.zIndex = ''; }, 700);
    if (S.zoom) startWall(); else { phase = ''; note(); }
  }
  // Sound: only ever from the cam that is open full size, and only after someone has asked for it with the Sound button.
  function yt(i) { return shown[i] && shown[i].type === 'youtube' && wall.children[i] ? wall.children[i].querySelector('iframe') : null; }
  function hush(i) { var f = yt(i); if (f && f._loud) { f._loud = false; say(f, 'mute'); } }
  function hear() {
    var f = yt(big); if (!sound || !f) return;
    f._loud = true; say(f, 'unMute');
    // Some browsers stop a player that starts to make sound by itself. Then carry on without the sound.
    setTimeout(function () { if (f._loud && f._st === 2) { hush([].indexOf.call(wall.children, f.parentNode.parentNode)); say(f, 'playVideo'); } }, 1800);
  }
  function back() { if (history.state && history.state.cwbig) history.back(); else shrink(); }
  window.addEventListener('popstate', function () { if (big >= 0 && !(history.state && history.state.cwbig)) shrink(); });
  // YouTube sends a picture that suits the size of its player, so a cam that was small looks blocky when it opens. This lays the player
  // out at 1920 wide and scales it to fit, which makes YouTube send the sharp picture. The slideshow does it before a cam's turn comes.
  function sharp(i, on) {
    var fr = yt(i), p = fr && fr.parentNode; if (!fr) return;
    var w = p.offsetWidth, h = p.offsetHeight, k = 1920 / w, s = fr.style;
    if (!on || k <= 1.05) { s.width = s.height = s.transform = s.transformOrigin = s.right = s.bottom = ''; return; }
    s.right = s.bottom = 'auto'; s.width = '1920px'; s.height = Math.round(h * k) + 'px'; s.transformOrigin = '0 0'; s.transform = 'scale(' + 1 / k + ')';
  }
  // Can this cam be shown full size: a photo that has loaded, or a player that is not known to be stopped.
  function good(i) {
    var d = wall.children[i], im = d && d.querySelector('img[data-u]'), f = d && d.querySelector('iframe');
    return im ? im.naturalWidth > 0 : !!f && f._st === 1;
  }
  function startWall() { warm = -1; phase = 'wall'; left = Math.max(12, Math.min(60, S.zoom)); note(); }
  function pickTurn() {
    for (var t = 0; t < shown.length; t++) { var i = (turn + t) % shown.length; if (good(i)) return i; }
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
        if (left <= 12 && i >= 0 && i !== warm) { if (warm >= 0) sharp(warm, false); sharp(warm = i, true); }
        [].forEach.call(wall.children, function (d, j) { d.classList.toggle('cw-next', left <= 5 && j === i); });
        if (left <= 0) {
          if (i < 0) left = 3;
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
  function toggleSound() { sound = !sound; if (sound) hear(); else hush(big); note(); }
  // ---- remote control and keyboard ----
  function stops() { return [].slice.call(wall.querySelectorAll('.cw-c')).concat([].slice.call(document.querySelectorAll('#cwbrand button')).filter(function (b) { return !b.hidden && b.offsetWidth; })); }
  function move(k) {
    var L = stops(), n = shown.length, at = L.indexOf(document.activeElement), to;
    if (at < 0) to = 0;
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
    if (!S.screen || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (/^Arrow/.test(e.key)) {
      e.preventDefault(); keysOn();
      if (big >= 0 && document.activeElement && document.activeElement.id === 'cwsnd' && e.key !== 'ArrowUp') return;
      if (big >= 0 && e.key === 'ArrowDown') { if ($('cwsnd')) $('cwsnd').focus({ preventScroll: true }); }
      else if (big >= 0 && e.key === 'ArrowUp') wall.children[big].querySelector('.cw-c').focus({ preventScroll: true });
      else if (big >= 0) { var n = shown.length, i = (big + (/Left/.test(e.key) ? n - 1 : 1)) % n; if (n > 1) grow(i, false); }
      else move(e.key);
    } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack' || e.key === 'BrowserBack') {
      if (big >= 0) { e.preventDefault(); e.stopImmediatePropagation(); back(); }
    } else if (e.key === 'm' || e.key === 'M') toggleSound();
    else if (e.key === 'Enter') keysOn();
  }, true);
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
    S.screen = false; sound = false; clearInterval(tick); phase = ''; linkScreen = false; document.body.classList.remove('cw-on');
    exitFs(); if (wl) { try { wl.release(); } catch (e) {} wl = null; }
    render(); save();
  }
  function onFs() {
    if (!fsEl() && S.screen && !linkScreen) leave();
    fsBtn(); setTimeout(layout, 150);
  }
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  document.addEventListener('visibilitychange', wake);
  document.addEventListener('keydown', function (e) {
    if (!S.screen || e.target.tagName === 'INPUT') return;
    if (e.key === 'f' || e.key === 'F') { if (fsEl()) exitFs(); else goFull(); }
    else if (e.key === 'Escape' && !fsEl()) leave();
  });

  // ---- controls ----
  function setUI() {
    [].forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.classList.toggle('on', b.getAttribute('data-m') === S.mode); });
    [].forEach.call(document.querySelectorAll('[data-n]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-n') === S.n); });
    [].forEach.call(document.querySelectorAll('[data-z]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-z') === S.zoom); });
    [].forEach.call(document.querySelectorAll('[data-r]'), function (b) { b.classList.toggle('on', +b.getAttribute('data-r') === S.rot); });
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
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    var a;
    if ((a = b.getAttribute('data-m'))) {
      S.mode = a;
      if (a === 'sun' && !sunReady) return loadSun(change);
      change();
    } else if ((a = b.getAttribute('data-n'))) { S.n = +a; change(); }
    else if ((a = b.getAttribute('data-r')) != null) { S.rot = +a; change(); }
    else if ((a = b.getAttribute('data-z')) != null) { S.zoom = +a; setUI(); save(); show(); }
    else if (b.id === 'cwsnd') toggleSound();
    else if (b.id === 'cwlong') { S.zoom = ZOOMS[(ZOOMS.indexOf(S.zoom) + 1) % ZOOMS.length]; if (phase === 'one') left = S.zoom; else if (phase === 'wall') startWall(); setUI(); save(); note(); }
    else if (b.id === 'cwshow') { S.zoom = S.zoom ? 0 : 60; if (big >= 0) back(); setUI(); save(); show(); }
    else if ((a = b.getAttribute('data-add'))) {
      if (S.cams.indexOf(a) < 0 && S.cams.length < MAXMINE) S.cams.push(a);
      S.mode = 'mine'; change(); search();
    } else if ((a = b.getAttribute('data-del'))) {
      S.cams = S.cams.filter(function (x) { return x !== a; }); change(); search();
    } else if (b.id === 'cwkeep') { S.cams = shown.map(function (c) { return c.id; }); S.mode = 'mine'; change(); }
    else if (b.id === 'cwshuffle' || b.id === 'cwshuf2') { if (S.mode === 'mine' && S.cams.length) shuffle(S.cams); render(); save(); }
    else if (b.id === 'cwgo') enter(true);
    else if (b.id === 'cwfs') { if (fsEl()) exitFs(); else goFull(); }
    else if (b.id === 'cwedit') leave();
    else if (b.id === 'cwlink') copyLink();
    else if (b.id === 'cwembed') copyEmbed();
  });
  function copyLink() {
    var u = SITE + '/wall#' + enc(true), box = $('cwlinkbox'), inp = $('cwlinkurl'), msg = $('cwlinkmsg');
    box.hidden = false; inp.value = u; inp.focus(); inp.select();
    var extra = S.mode === 'mix' ? ' It shows a fresh mix of cams each time.' : '';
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
    var code = '<iframe src="https://www.watchthiscam.com/embed/wall#' + a.join('&') + '" width="100%" height="640" style="width:100%;height:80vh;min-height:420px;max-height:760px;border:0" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="Live webcam wall"></iframe>\n<p style="font-size:13px">Live cams via <a href="https://www.watchthiscam.com/wall">Watch This Cam</a></p>';
    box.hidden = false; ta.value = code; ta.focus(); ta.select();
    var note = ' Paste it into your own page. It shows up to 9 cams at once, and fewer on a small screen.';
    function done(ok) { if (msg) msg.textContent = (ok ? 'Embed code copied.' : 'Copy this code.') + note; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { done(true); }, function () { done(false); });
    else { var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} done(ok); }
  }
  var q = $('cwq'), res = $('cwres');
  function search() {
    if (!q || !res) return;
    var t = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (t.join('').length < 2) { res.innerHTML = ''; return; }
    var out = [];
    for (var i = 0; i < W.length && out.length < 60; i++) {
      var c = W[i], h = (c.n + ' ' + (c.co || '')).toLowerCase(), ok = S.cams.indexOf(c.id) < 0;
      for (var j = 0; ok && j < t.length; j++) if (h.indexOf(t[j]) < 0) ok = false;
      if (ok) out.push(c);
    }
    out.sort(function (a, b) { return (a.type === 'image') - (b.type === 'image'); });
    res.innerHTML = out.length
      ? out.slice(0, 10).map(function (c) { return '<button type="button" class="chip" data-add="' + c.id + '">＋ ' + esc(c.n) + (c.co ? ' · ' + esc(c.co) : '') + (c.type === 'image' ? ' (photo)' : '') + '</button>'; }).join('')
      : '<span class="cw-note">No cams match that. Try a place, like Bondi or Tokyo.</span>';
  }
  if (q) q.addEventListener('input', search);

  // ---- start ----
  var fromLink = parse(location.hash), stored = null;
  if (!fromLink) { try { stored = clean(JSON.parse(localStorage.getItem('wtc_wall') || 'null')); } catch (e) {} }
  apply(fromLink || stored);
  linkScreen = !!(fromLink && fromLink.screen);
  function go() { setUI(); if (linkScreen) enter(false); else render(); }
  if (S.mode === 'sun') loadSun(go); else go();
  window.addEventListener('hashchange', function () {
    var o = parse(location.hash); if (!o) return;
    S.rot = 0; S.zoom = 0; S.cams = []; S.mode = 'mix'; apply(o);
    var scr = !!o.screen;
    function re() { setUI(); if (scr && !S.screen) { linkScreen = true; enter(false); } else render(); }
    if (S.mode === 'sun' && !sunReady) loadSun(re); else re();
  });
})();
