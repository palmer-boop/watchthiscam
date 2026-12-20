// Watch This Cam: the cam wall (/wall).
// Grids of 1 to 24 cams, a full-screen mode for TVs and tablets, build-your-own walls with a shareable link,
// a mode that swaps cams in and out, and a sunrise/sunset mode. The wall's state lives in the address after the #,
// for example /wall#cams=a,b,c&n=4&rotate=60&screen=1
(function () {
  var W = window.WALL || [], wall = document.getElementById('cw');
  if (!wall || !W.length) return;
  var SITE = /^(localhost|127\.)/.test(location.hostname) ? location.origin : 'https://www.watchthiscam.com';
  var NS = [1, 4, 6, 9, 12, 16, 24], ROTS = [0, 30, 60, 300, 900], MAXMINE = 24;
  var byId = {}, i;
  for (i = 0; i < W.length; i++) byId[W[i].id] = W[i];
  var VID = W.filter(function (c) { return c.type !== 'image'; });
  var S = { mode: 'mix', n: 9, rot: 0, cams: [], screen: false };
  var order = [], ptr = 0, shown = [], rotTimer = null, ri = 0, sunReady = false, dead = 0, linkScreen = false, wl = null;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return (s + '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---- state in the address ----
  function clean(o) {
    var r = {};
    if (!o) return null;
    if (o.cams && o.cams.length) r.cams = o.cams.filter(function (x) { return /^[a-z0-9-]{1,80}$/.test(x); }).slice(0, MAXMINE);
    if (/^(mix|sun|mine)$/.test(o.mode)) r.mode = o.mode;
    if (NS.indexOf(+o.n) >= 0) r.n = +o.n;
    if (o.rot != null && +o.rot >= 0) { r.rot = Math.min(3600, +o.rot | 0); if (r.rot && r.rot < 10) r.rot = 10; }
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
      else if (k === 'mode') { o.mode = v; any = true; }
      else if (k === 'screen') { o.screen = v === '1'; any = true; }
    });
    return any ? clean(o) : null;
  }
  function enc(scr) {
    var a = [];
    if (S.mode === 'mine' && S.cams.length) a.push('cams=' + S.cams.join(','));
    else if (S.mode !== 'mix') a.push('mode=' + S.mode);
    if (S.n !== 9 || a.length || S.rot || scr) a.push('n=' + S.n);
    if (S.rot) a.push('rotate=' + S.rot);
    if (scr) a.push('screen=1');
    return a.join('&');
  }
  function apply(o) {
    if (!o) return;
    if (o.cams && o.cams.length) { S.cams = o.cams; S.mode = o.mode || 'mine'; }
    else if (o.mode) S.mode = o.mode;
    if (o.n) S.n = o.n;
    if (o.rot != null) S.rot = o.rot;
  }
  function save() {
    try { localStorage.setItem('wtc_wall', JSON.stringify({ mode: S.mode, n: S.n, rot: S.rot, cams: S.cams })); } catch (e) {}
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
  function buildOrder() {
    var m = mine();
    if (S.mode === 'mine' && m.length) order = m;
    else if (S.mode === 'sun' && sunReady) order = sunOrder();
    else order = shuffle((VID.length >= 24 ? VID : W).slice());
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
      f.title = c.n;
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
    var old = wall.children[i];
    if (!c || !old || i >= shown.length) return;
    wall.replaceChild(tile(c), old); shown[i] = c;
  }
  // A cam that will not play gives its place to the next one.
  function swapEl(el) {
    var i = [].indexOf.call(wall.children, el);
    if (i < 0 || i >= shown.length || ++dead > 40) return;
    var c = next(); if (c) swapAt(i, c);
  }
  window.addEventListener('message', function (e) {
    if (!/youtube/.test(e.origin) || typeof e.data !== 'string') return;
    var d; try { d = JSON.parse(e.data); } catch (x) { return; }
    if (!d || d.event !== 'onError') return;
    var fs = wall.getElementsByTagName('iframe');
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) { swapEl(fs[i].parentNode.parentNode); break; }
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
    var bar = $('cwbrand'), cap = wall.querySelector('.cw-c');
    return { W: window.innerWidth, H: window.innerHeight - (bar ? bar.offsetHeight : 0), cap: cap ? cap.offsetHeight : 36 };
  }
  // The grid whose tiles come closest to the shape of a video (16:9) on this screen.
  function best(k, D) {
    var b = null;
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
    for (; k > 1; k--) { var b = best(k, D); if (b && b.tw >= 220 && b.th >= 140) return k; }
    return 1;
  }
  function layout() {
    var k = shown.length, old = wall.querySelector('.cw-b');
    if (old) wall.removeChild(old);
    if (!k) return;
    if (S.screen) {
      var b = best(k, dims()) || { c: 1, r: k };
      wall.style.gridTemplateColumns = 'repeat(' + b.c + ',1fr)';
      wall.style.gridTemplateRows = 'repeat(' + b.r + ',1fr)';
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
    }
  }
  function sched() {
    clearInterval(rotTimer);
    var r = S.rot || (S.screen && order.length > shown.length && S.mode === 'mine' ? 30 : 0);
    if (r && order.length > shown.length) rotTimer = setInterval(function () {
      if (document.hidden || !shown.length) return;
      var c = next(); if (!c) return;
      swapAt(ri % shown.length, c); ri++;
    }, r * 1000);
  }
  function render() {
    buildOrder();
    var k = Math.min(S.n, order.length);
    if (S.screen) k = fitCount(k);
    shown = order.slice(0, k); ptr = k; ri = 0;
    wall.innerHTML = '';
    shown.forEach(function (c) { wall.appendChild(tile(c)); });
    layout(); sched();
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
      if (S.screen && fitCount(Math.min(S.n, order.length)) !== shown.length) render(); else layout();
    }, 200);
  }
  window.addEventListener('resize', onSize);
  window.addEventListener('orientationchange', onSize);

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
    render(); fsBtn(); wake();
    if (real) goFull();
  }
  function leave() {
    S.screen = false; linkScreen = false; document.body.classList.remove('cw-on');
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
    if (S.mode === 'mine' && S.cams.length) a.push('cams=' + S.cams.join(',')); else a.push('mode=' + (S.mode === 'sun' ? 'sun' : 'mix'));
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
    S.cams = []; S.mode = 'mix'; apply(o);
    var scr = !!o.screen;
    function re() { setUI(); if (scr && !S.screen) { linkScreen = true; enter(false); } else render(); }
    if (S.mode === 'sun' && !sunReady) loadSun(re); else re();
  });
})();
