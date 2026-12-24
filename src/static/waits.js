// Official waiting times at the border, for the tables (.waitbox) that build.js puts on the pages of border cams. The figures come from /api/border:
// minutes, 0 = no wait, -1 = these lanes are closed, -2 = there are no such lanes. No figure, or one older than half a day: the table says so.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('.waitbox')); if (!boxes.length || !window.fetch) return;
  function say(n) { return n === 0 ? 'no wait' : n < -1 ? 'no lane' : n < 0 ? 'closed' : n < 60 ? n + ' min' : Math.floor(n / 60) + ' h' + (n % 60 ? ' ' + n % 60 + ' min' : ''); }
  function ago(sec) { var m = Math.round(sec / 60), h = Math.round(m / 60); return m < 3 ? 'just now' : m < 60 ? m + ' minutes ago' : h < 2 ? 'an hour ago' : h + ' hours ago'; }
  function cell(td, n, t, now) {
    var old = t ? now - t : 0, none = n == null || old > 43200;
    td.textContent = none ? 'no figure' : say(n); td.className = none || n < 0 ? 'none' : n >= 60 ? 'long' : '';
    if (!none && n >= 0 && old > 9000) { var i = document.createElement('i'); i.textContent = ago(old); td.appendChild(i); }
    return none || n < 0 ? 0 : t;
  }
  function paint(j) {
    boxes.forEach(function (b) {
      var newest = 0, got = 0;
      [].forEach.call(b.querySelectorAll('tr[data-us]'), function (r) {
        var us = j && j.us && j.us[r.dataset.us], ca = j && j.ca && j.ca[r.dataset.ca];
        [].forEach.call(r.querySelectorAll('td'), function (td) {
          var k = td.dataset.k, v = k === 'ca' ? ca && ca[0] : us && us[+k.slice(2)], t = cell(td, v, k === 'ca' ? ca && ca[1] : us && us[3], j ? j.now : 0);
          if (v != null) got++; if (t > newest) newest = t;
        });
      });
      b.classList.toggle('empty', !got);
      var w = b.querySelector('.when'); if (w) w.textContent = got ? newest ? 'Newest figure: ' + ago(j.now - newest) + '.' : '' : 'We have no figures at the moment. The websites below have them.';
    });
  }
  function ask() { fetch('/api/border').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(paint); }
  ask(); setInterval(function () { if (!document.hidden) ask(); }, 300000);
})();
