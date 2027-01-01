// The two eclipse guides: how long until the shadow gets to the first cam, where it is now, and every time in the visitor's own time.
// window.ECL = { d: day of the month, on: 'Ring of fire', now: 'Ring of fire now', over: [text, line, address], c: [[cam id, place, from, to], ...] }, the moments in milliseconds, in the order of their start.
// On this computer only, ?at=2027-02-06T15:20:00Z pretends it is another time, for testing.
(function () {
  var E = window.ECL, box = document.getElementById('nynext'); if (!E || !box) return;
  var q = location.protocol === 'http:' && /[?&]at=([^&]+)/.exec(location.search), x = q && Date.parse(decodeURIComponent(q[1])), skew = x ? x - Date.now() : 0;
  function clock(ms) { var s = Math.ceil(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, p = function (v) { return ('0' + v).slice(-2); }; return d ? d + (d === 1 ? ' day ' : ' days ') + h + ' h' : h ? h + ':' + p(m) + ':' + p(s % 60) : m + ':' + p(s % 60); }
  function own(t) { var d = new Date(t), o = { hour: 'numeric', minute: '2-digit' }; if (d.getDate() !== E.d) o.weekday = 'long'; return d.toLocaleString([], o); }   // with the day where it is already tomorrow
  var C = E.c.map(function (c) { return { id: c[0], name: c[1], a: c[2], z: c[3], e: document.querySelector('.pick[data-id="' + c[0] + '"] .pwhen [data-t]') }; }), b = box.querySelector('b'), s = box.querySelector('span'), em = box.querySelector('em');
  [].forEach.call(document.querySelectorAll('.pwhen [data-t]'), function (e) { var t = Date.parse(e.getAttribute('data-t')); if (!isNaN(t)) e.textContent = 'Your time: ' + own(t); });
  function tick() {
    var t = Date.now() + skew, on = C.filter(function (c) { return c.a <= t && t < c.z; }).pop(), to = C.filter(function (c) { return c.a > t; })[0], c = on || to;
    C.forEach(function (c) { var k = t < c.a ? 0 : t < c.z ? 1 : 2; if (k === (c.k || 0)) return; c.k = k; if (c.e) { c.e.textContent = k === 1 ? 'It is there right now' : 'It is over there'; c.e.parentNode.classList.toggle('on', k === 1); } });
    b.textContent = on ? E.now : to ? E.on : E.over[0]; s.textContent = on ? on.name + ', for another ' + clock(on.z - t) : to ? to.name + ' in ' + clock(to.a - t) : E.over[1]; em.textContent = c ? 'Watch →' : 'Look →';
    box.href = c ? '/cam/' + c.id : E.over[2];
  }
  tick(); setInterval(tick, 1000);
})();
