// The New Year guide: the next midnight and how long until then, with its cams first and the midnights that are over at the end. A midnight counts as "now" for a quarter of an hour.
// On this computer only, ?at=2026-12-31T12:58:00Z pretends it is another time, for testing.
(function () {
  var N = window.NYT, box = document.getElementById('nynext'), list = document.querySelector('.picklist'), skew = 0, was = -2; if (!N || !box || !list) return;
  var q = location.protocol === 'http:' && /[?&]at=([^&]+)/.exec(location.search), x = q && Date.parse(decodeURIComponent(q[1])); if (x) skew = x - Date.now();
  function now() { return Date.now() + skew; }
  function year(ms) { return new Date(ms + 864e5).getUTCFullYear(); }   // the year that begins at this midnight, wherever it is
  function clock(ms) { var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = function (v) { return ('0' + v).slice(-2); }; return d ? d + (d === 1 ? ' day ' : ' days ') + h + ' h' : h ? h + ':' + p(m) + ':' + p(s % 60) : m + ':' + p(s % 60); }
  function next() { for (var i = 0, t = now(); i < N.length; i++) { var end = N[i][0] + 900000, n = N[i + 1]; if (n && n[0] - 480000 < end) end = n[0] - 480000; if (t < end) return i; } return -1; }
  function order(i) {   // never while somebody is reading further down
    if (i === was || (was !== -2 && window.scrollY > 300)) return; was = i; if (i < 0) return;
    [].slice.call(list.children).filter(function (e) { return e.dataset.t && +e.dataset.t < N[i][0]; }).sort(function (a, b) { return b.dataset.t - a.dataset.t; }).forEach(function (e) { list.appendChild(e); });
  }
  function tick() {
    var i = next(), t = now(), b = box.querySelector('b'), s = box.querySelector('span'); order(i);
    if (i < 0) { b.textContent = '🎉 Happy New Year'; s.textContent = 'It is ' + year(N[N.length - 1][0]) + ' everywhere on this page.'; box.href = '/wall#mode=city&n=6'; }
    else { var d = N[i][0] - t; b.textContent = d > 0 ? '🎆 Next midnight' : '🎉 Happy New Year'; s.textContent = N[i][1] + (d > 0 ? ' in ' + clock(d) : '!'); box.href = '/cam/' + N[i][2]; }
    [].forEach.call(list.children, function (e) { var w = e.querySelector('.pwhen'); if (w && +e.dataset.t + 900000 < t && !w.dataset.over) { w.dataset.over = 1; w.textContent = 'Already ' + year(+e.dataset.t) + ' there, since ' + new Date(+e.dataset.t).toLocaleString([], { weekday: 'long', hour: 'numeric', minute: '2-digit' }) + ' your time'; } });
  }
  [].forEach.call(document.querySelectorAll('.nytimes time'), function (e) { var d = new Date(e.getAttribute('datetime')); if (!isNaN(d)) e.textContent = d.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); });
  tick(); setInterval(tick, 1000);
})();
