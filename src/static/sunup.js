// The sunrise guide: where the sun comes up next and how long until then, with the cams in that order. It works on any day of the year.
// Up to New Year's morning a cam waits for its first sunrise of the new year (window.SUNUP carries that moment), after that for the next one.
// For three quarters of an hour after its sunrise a cam stays at the top, the newest first: that is when it looks its best.
// On this computer only, ?at=2026-12-31T21:40:00Z pretends it is another time, for testing.
(function () {
  var S = window.SUNUP, box = document.getElementById('nynext'), list = document.querySelector('.picklist'), R = Math.PI / 180, MIN = 60000, KEEP = 45 * MIN, was = '', C;
  if (!S || !box || !list) return;
  var q = location.protocol === 'http:' && /[?&]at=([^&]+)/.exec(location.search), x = q && Date.parse(decodeURIComponent(q[1])), skew = x ? x - Date.now() : 0;
  function now() { return Date.now() + skew; }
  // how high the sun stands at a moment, in degrees, and the first sunrise after a moment (the upper edge of the sun on a flat horizon)
  function up(t, la, ln) {
    var n = t / 864e5 - 10957.5, g = (357.528 + .9856003 * n) * R, l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = (23.439 - 4e-7 * n) * R, d = Math.asin(Math.sin(e) * Math.sin(l));
    var h = ((18.697374558 + 24.06570982441908 * n) % 24 * 15 + ln) * R - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
    return Math.asin(Math.sin(la * R) * Math.sin(d) + Math.cos(la * R) * Math.cos(d) * Math.cos(h)) / R >= -.833;
  }
  function rise(t, la, ln) {
    for (var i = 0, o = up(t, la, ln), u, a, b, m; i < 900; i++, o = u) {
      t += 4 * MIN; u = up(t, la, ln); if (!u || o) continue;
      for (a = t - 4 * MIN, b = t; b - a > 5000;) { m = (a + b) / 2; if (up(m, la, ln)) b = m; else a = m; }
      return b;
    }
    return t + 1e11;   // no sunrise for two days and a half: to the end of the list
  }
  function clock(ms) { var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = function (v) { return ('0' + v).slice(-2); }; return d ? d + (d === 1 ? ' day ' : ' days ') + h + ' h' : h ? h + ':' + p(m) + ':' + p(s % 60) : m + ':' + p(s % 60); }
  function say(t, o) { return new Date(Math.round(t / MIN) * MIN).toLocaleString([], o); }
  function there(c) { try { return say(c.t, { hour: 'numeric', minute: '2-digit', timeZone: c.z }); } catch (e) { return ''; } }
  C = [].slice.call(list.children).filter(function (e) { return S.c[e.getAttribute('data-id')]; }).map(function (e) {
    var id = e.getAttribute('data-id'), d = S.c[id]; return { id: id, e: e, la: d[0], ln: d[1], z: d[2], first: d[3], name: d[4], w: e.querySelector('.pwhen'), row: document.querySelector('.nytimes li[data-id="' + id + '"]') };
  });
  if (!C.length) return;
  function sort() {
    var n = now(), k;
    C.forEach(function (c) { if (!c.t || c.t < n - KEEP) c.t = c.first && n - KEEP < c.first ? c.first : rise(n - KEEP, c.la, c.ln); });
    C.sort(function (a, b) { var p = a.t <= n, r = b.t <= n; return p && r ? b.t - a.t : p ? -1 : r ? 1 : a.t - b.t; });
    C.forEach(function (c) {
      var t = there(c), ago = Math.round((n - c.t) / MIN);
      if (c.w) c.w.textContent = c.t <= n ? (ago < 3 ? 'The sun is coming up there now' : 'The sun came up there ' + ago + ' minutes ago') : (c.t === c.first ? 'First sunrise of ' + S.y + ': ' : 'Next sunrise: ') + t + ' there. Your time: ' + say(c.t, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
      if (c.row) c.row.querySelector('time').textContent = say(c.t, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    });
    k = C.map(function (c) { return c.id; }).join();
    if (k === was || (was && window.scrollY > 300)) return;   // never while somebody is reading further down
    was = k; C.forEach(function (c) { list.appendChild(c.e); if (c.row) c.row.parentNode.appendChild(c.row); });
  }
  function tick() {
    var n = now(), c = C.filter(function (c) { return c.t <= n && n - c.t < 6 * MIN; })[0], d = !c; if (d) c = C.filter(function (c) { return c.t > n; })[0]; if (!c) return;
    box.querySelector('b').textContent = d ? (c.t === c.first && C.every(function (o) { return !o.first || o.first >= c.t; }) && n < c.t ? '🌅 First sunrise of ' + S.y : '🌅 Next sunrise') : '🌅 The sun is coming up';
    box.querySelector('span').textContent = c.name + (d ? ' in ' + clock(c.t - n) : ''); box.href = '/cam/' + c.id;
  }
  sort(); tick(); setInterval(tick, 1000); setInterval(sort, 20000);
})();
