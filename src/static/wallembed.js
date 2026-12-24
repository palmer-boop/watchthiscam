// Watch This Cam: the cam wall as an embed (/embed/wall), made to sit in an iframe on someone else's page.
// Settings come from the address only:  /embed/wall#cams=a,b,c&n=4&rotate=60   #mode=sun&n=4   #mode=mix&n=6
// It never loads the site's full cam list. Chosen cams come from one small file each (/wc/<id>.json);
// the sunrise/sunset and mix walls come from one small pool of outdoor live cams (/wallpool.json).
// Nothing is stored on the visitor's device, players only start once the wall is on screen, and they stop again
// when it has been scrolled away for a while.
(function () {
  var wall = document.getElementById('ew');
  if (!wall) return;
  var SITE = 'https://www.watchthiscam.com';
  // YouTube asks for players of at least 200 by 200, so on a small box the wall shows fewer cams, never smaller ones.
  var MAXN = 9, MAXMINE = 24, MINW = 220, MINH = 200, CAP = 30;
  var S = { mode: 'mix', n: 4, rot: 0, cams: [] };
  var order = [], ptr = 0, shown = [], pool = null, rotTimer = null, ri = 0, dead = 0, live = false, hideTimer = null, gen = 0, lastFit = 0;
  // Can players start by themselves here? Not when the page that embeds the wall left the "allow autoplay" part off its iframe.
  var AUTO = true;
  try { var fp = document.featurePolicy || document.permissionsPolicy; if (fp && fp.allowsFeature && !fp.allowsFeature('autoplay')) AUTO = false; } catch (e) {}
  function yt(id) {
    return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&controls=0&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
  }
  // The camera's picture with a play sign on it, linked to the camera's own page. Used where players cannot start by themselves,
  // so the visitor sees the view and something to tap instead of a black box.
  function still(c, p) {
    poster(c, p);
    var a = document.createElement('a'); a.className = 'ew-go'; a.href = SITE + '/cam/' + c.id; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'Watch ' + c.n + ' live'); a.innerHTML = '<i></i><span>Watch live</span>';
    p.appendChild(a);
  }
  // A player that has answered but is not playing after a good while (buffering gets longer) makes way for the still picture.
  function stillIfStuck(f, c, tries) {
    var p = f.parentNode;
    if (!p || f._played || !f._heard || document.hidden) return;
    if ((f._st === 3 || tries < 1) && tries < 3) { setTimeout(function () { stillIfStuck(f, c, tries + 1); }, 6000); return; }
    still(c, p);
  }
  function esc(s) { return (s + '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ---- settings from the address ----
  function read() {
    var o = { mode: 'mix', n: 4, rot: 0, cams: [] };
    var raw = (location.hash || '').replace(/^#/, '') || (location.search || '').replace(/^\?/, '');
    raw.split('&').forEach(function (kv) {
      var p = kv.split('='), k = p[0], v = '';
      try { v = decodeURIComponent(p[1] || ''); } catch (e) {}
      if (k === 'cams') o.cams = v.split(',').filter(function (x) { return /^[a-z0-9-]{1,80}$/.test(x); }).slice(0, MAXMINE);
      else if (k === 'n' && +v >= 1) o.n = Math.min(MAXN, +v | 0);
      else if (k === 'rotate' && +v >= 0) { o.rot = Math.min(3600, +v | 0); if (o.rot && o.rot < 10) o.rot = 10; }
      else if (k === 'mode' && /^(mix|sun)$/.test(v)) o.mode = v;
    });
    if (o.cams.length) o.mode = 'mine';
    return o;
  }

  // ---- the cams ----
  function getJSON(u, cb) {
    var x = new XMLHttpRequest();
    x.open('GET', u);
    x.onload = function () { var j = null; try { if (x.status === 200) j = JSON.parse(x.responseText); } catch (e) {} cb(j); };
    x.onerror = function () { cb(null); };
    x.send();
  }
  function loadPool(cb) {
    if (pool) return cb();
    getJSON('/wallpool.json', function (j) {
      pool = (j || []).map(function (r) { return { id: r[0], n: r[1], p: r[2], la: r[3], lo: r[4], t: 'y', s: r[5] }; });
      cb();
    });
  }
  function loadMine(ids, cb) {
    var out = [], left = ids.length;
    if (!left) return cb([]);
    ids.forEach(function (id, i) {
      getJSON('/wc/' + id + '.json', function (j) {
        if (j && j.s && !j.o && !j.a) out[i] = { id: id, n: j.n, p: j.p, t: j.t, s: j.s, r: j.r };
        if (!--left) cb(out.filter(Boolean));
      });
    });
  }
  // Height of the sun above the horizon, in degrees (same sums as the wall and the sunset page).
  function sunAlt(lat, lon, ms) {
    var r = Math.PI / 180, n = ms / 86400000 - 10957.5, L = (280.46 + 0.9856474 * n) % 360, g = (357.528 + 0.9856003 * n) * r,
      lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, eps = 23.439 * r, dec = Math.asin(Math.sin(eps) * Math.sin(lam)),
      ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = (gmst * 15 + lon) * r - ra;
    return Math.asin(Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(ha)) / r;
  }
  // Cams where the sun is close to the horizon right now, nearest first. If too few are, the nearest ones fill the wall.
  function sunOrder() {
    var now = Date.now(), a = pool.map(function (c) { return { c: c, d: Math.abs(sunAlt(c.la, c.lo, now) - 1) }; });
    a.sort(function (x, y) { return x.d - y.d; });
    var near = a.filter(function (x) { return x.d <= 7; }).slice(0, Math.max(S.n * 3, 12));
    if (near.length < S.n) near = a.slice(0, S.n);
    return near.map(function (x) { return x.c; });
  }
  function next() {
    for (var t = 0; t < order.length; t++) { var c = order[ptr % order.length]; ptr++; if (shown.indexOf(c) < 0) return c; }
    return null;
  }

  // ---- tiles: a still picture until the wall is on screen, then the live player ----
  function listen(f) { try { f.contentWindow.postMessage('{"event":"listening","id":"ew","channel":"widget"}', '*'); } catch (e) {} }
  function poster(c, p) {
    p.innerHTML = '';
    if (c.t === 'p') return;
    var im = new Image(); im.alt = ''; im.src = c.t === 'i' ? c.s : 'https://i.ytimg.com/vi/' + c.s + '/hqdefault_live.jpg'; p.appendChild(im);
  }
  function media(c, p) {
    if (c.t === 'y' && !AUTO) return still(c, p);
    p.innerHTML = '';
    if (c.t === 'i') {
      var im = new Image(); im.alt = c.n; im.setAttribute('data-u', c.s); im._r = (c.r || 15) * 1000; im._at = Date.now();
      im.onerror = function () { im.onerror = null; swapEl(p.parentNode); };
      im.src = c.s; p.appendChild(im);
      return;
    }
    var f = document.createElement('iframe');
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    f.title = c.n;
    if (c.t === 'y') {
      f.onload = function () { listen(f); setTimeout(function () { listen(f); }, 2500); };
      f.src = yt(c.s);
      setTimeout(function () { stillIfStuck(f, c, 0); }, 14000);
    } else f.src = c.s;
    p.appendChild(f);
  }
  function tile(c, on) {
    var d = document.createElement('div'); d.className = 'ew-t';
    var p = document.createElement('div'); p.className = 'ew-p';
    if (on) media(c, p); else poster(c, p);
    var a = document.createElement('a'); a.className = 'ew-c'; a.href = SITE + '/cam/' + c.id; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<b>' + esc(c.n) + '</b>' + (c.p ? '<span>' + esc(c.p) + '</span>' : '');
    d.appendChild(p); d.appendChild(a);
    return d;
  }
  function swapAt(i, c) {
    var old = wall.children[i];
    if (!c || !old || i >= shown.length) return;
    wall.replaceChild(tile(c, live), old); shown[i] = c;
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
    if (!d) return;
    var fs = wall.getElementsByTagName('iframe'), f = null;
    for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) { f = fs[i]; break; }
    if (!f) return;
    f._heard = true;
    if (d.event === 'onError') swapEl(f.parentNode.parentNode);
    else if (d.info && typeof d.info.playerState === 'number') { f._st = d.info.playerState; if (f._st === 1) f._played = true; }
  });
  wall.addEventListener('camgone', function (e) { var t = e.target.parentNode && e.target.parentNode.parentNode; if (t) swapEl(t); });   // ytnow.js: this one only plays an old recording
  // Photo cams: a fresh picture as often as the camera makes one (never more than every 15 seconds), shown once it has loaded.
  setInterval(function () {
    if (!live || document.hidden) return;
    [].forEach.call(wall.querySelectorAll('img[data-u]'), function (im) {
      if (Date.now() - im._at < im._r - 1000) return;
      var u = im.getAttribute('data-u'), t = new Image(); im._at = Date.now();
      t.onload = function () { im.src = t.src; };
      t.src = u + (u.indexOf('?') < 0 ? '?' : '&') + '_t=' + Date.now();
    });
  }, 15000);

  // ---- layout ----
  function dims() {
    var bar = document.getElementById('ewb');
    return { W: window.innerWidth, H: window.innerHeight - (bar ? bar.offsetHeight : 0) };
  }
  // The grid for k cams whose tiles come closest to the shape of a video. With strict on, only grids whose players are big enough
  // and at least as wide as they are tall count; if none does, the wall shows fewer cams.
  function grid(k, D, strict) {
    var b = null;
    for (var c = 1; c <= k; c++) {
      var r = Math.ceil(k / c), tw = D.W / c, th = D.H / r - CAP;
      if (th <= 0 || (strict && (tw < MINW || th < MINH || tw / th < 0.95))) continue;
      var s = Math.abs(Math.log(tw / th / (16 / 9))) + (c * r - k) * 0.2;
      if (!b || s < b.s) b = { c: c, r: r, s: s };
    }
    return b;
  }
  function fitCount(k) {
    var D = dims();
    for (; k > 1; k--) if (grid(k, D, true)) return k;
    return 1;
  }
  function layout() {
    var k = shown.length, old = wall.querySelector('.ew-b');
    if (old) wall.removeChild(old);
    if (!k) return;
    var D = dims(), b = grid(k, D, true) || grid(k, D, false) || { c: 1, r: k };
    wall.style.gridTemplateColumns = 'repeat(' + b.c + ',1fr)';
    wall.style.gridTemplateRows = 'repeat(' + b.r + ',1fr)';
    var spare = b.c * b.r - k;
    if (spare > 0) {
      var a = document.createElement('a'); a.className = 'ew-t ew-b'; a.href = SITE + '/wall'; a.target = '_blank'; a.rel = 'noopener';
      a.style.gridColumn = 'span ' + spare;
      a.innerHTML = '<b>Watch This Cam</b><span>watchthiscam.com</span>';
      wall.appendChild(a);
    }
  }
  function sched() {
    clearInterval(rotTimer);
    var r = S.rot || (S.mode === 'mine' && order.length > shown.length ? 30 : 0);
    if (r && order.length > shown.length) rotTimer = setInterval(function () {
      if (!live || document.hidden || !shown.length) return;
      var c = next(); if (!c) return;
      swapAt(ri % shown.length, c); ri++;
    }, r * 1000);
  }
  // Players go in one after another, so the page around the wall does not stall.
  function fill() {
    shown.forEach(function (c, i) {
      setTimeout(function () {
        var el = wall.children[i];
        if (live && shown[i] === c && el && !el.querySelector('iframe,img[data-u],.ew-go')) media(c, el.firstChild);
      }, i * 350);
    });
  }
  function render() {
    var k = fitCount(Math.min(S.n, order.length));
    lastFit = k; shown = order.slice(0, k); ptr = k; ri = 0;
    wall.innerHTML = '';
    shown.forEach(function (c) { wall.appendChild(tile(c, false)); });
    layout(); sched();
    if (live) fill();
  }
  function fail() {
    wall.style.gridTemplateColumns = wall.style.gridTemplateRows = '';
    wall.innerHTML = '<a class="ew-t ew-b" href="' + SITE + '/wall" target="_blank" rel="noopener"><b>This cam wall could not load</b><span>Open it on Watch This Cam</span></a>';
  }
  function start() {
    S = read();
    var g = ++gen;
    function go(list) { if (g !== gen) return; if (!list.length) return fail(); order = list; ptr = 0; dead = 0; render(); }
    function fromPool() { loadPool(function () { go(S.mode === 'sun' ? sunOrder() : shuffle(pool.slice())); }); }
    if (S.mode === 'mine') loadMine(S.cams, function (m) { if (m.length) go(m); else { S.mode = 'mix'; fromPool(); } });
    else fromPool();
  }

  // ---- only work while the wall is on screen ----
  function setLive(on) {
    if (on === live) return;
    live = on;
    if (on) fill();
    else shown.forEach(function (c, i) { var el = wall.children[i]; if (el) poster(c, el.firstChild); });
  }
  var told = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var vis = es[es.length - 1].isIntersecting;
      told = true;
      clearTimeout(hideTimer);
      if (vis) setLive(true); else hideTimer = setTimeout(function () { setLive(false); }, 20000);
    }).observe(wall);
    setTimeout(function () { if (!told && !document.hidden) setLive(true); }, 4000);
  } else setLive(true);

  // Sunrise and sunset move round the world: check every five minutes and replace cams the sun has left.
  setInterval(function () {
    if (S.mode !== 'sun' || !pool || !live || document.hidden) return;
    order = sunOrder(); ptr = 0;
    for (var i = 0; i < shown.length; i++) if (order.indexOf(shown[i]) < 0) { var c = next(); if (c) swapAt(i, c); }
  }, 300000);
  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () {
      if (!order.length) return;
      if (fitCount(Math.min(S.n, order.length)) !== lastFit) render(); else layout();
    }, 200);
  });
  window.addEventListener('hashchange', start);
  start();
})();
