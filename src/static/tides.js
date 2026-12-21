// Tides from tides.watch (api.tides.watch, no key) on beach, harbour and surf cam pages, and the surf report on /kind/surf.
// Boxes are .tidebox (cam page) and .surfline (surf page), each with data-la and data-ln. If there is no answer the plain link stays.
(function () {
  var boxes = [].slice.call(document.querySelectorAll('.tidebox,.surfline')); if (!boxes.length || !window.fetch) return;
  var US = /^en-US/i.test(navigator.language || ''), W = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ht(m) { var ft = m * 3.28084; return US ? ft.toFixed(1) + ' ft' : m.toFixed(1) + ' m'; }
  function wave(m) { var f = Math.round(m * 3.28084); return US ? f + ' ft (' + m.toFixed(1) + ' m)' : m.toFixed(1) + ' m (' + f + ' ft)'; }
  function from(d) { return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8]; }
  function day(u, tz) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(u)); } catch (e) { return ''; } }
  function when(x, tz) { var t = Date.now(), d = day(x.unix * 1000, tz); return x.local.replace(/^(\d+):(\d+)$/, function (s, h, m) { return (h % 12 || 12) + ':' + m + (h < 12 ? 'am' : 'pm'); }) + (d === day(t, tz) ? '' : d === day(t + 864e5, tz) ? ' tomorrow' : ''); }
  function tides(b) {
    return fetch('https://api.tides.watch/widget/v1?units=m&lat=' + b.dataset.la + '&lon=' + b.dataset.ln).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.next && j.next.length && j.now ? j : null; }).catch(function () { return null; });
  }
  function first(j, k) { return j.next.filter(function (x) { return x.type === k; })[0]; }
  function waves(coast) { return W[coast] || (W[coast] = fetch('/api/surf?coast=' + coast).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.waves || null; }).catch(function () { return null; })); }
  function waveText(w) {
    var a = 'Waves ' + wave(w.h) + (w.per ? ', ' + w.per + ' seconds apart' : '') + (w.dir != null ? ', from the ' + from(w.dir) : ''), n = w.next;
    if (n != null) a += n - w.h >= 0.3 ? '. Building to ' + wave(n) + ' this time tomorrow' : w.h - n >= 0.3 ? '. Dropping to ' + wave(n) + ' this time tomorrow' : '. Much the same tomorrow';
    return a + '.';
  }
  var where = function (j) { return j.link && j.link.indexOf('/spots/') > 0 ? j.link : 'https://tides.watch/'; };
  function camBox(b) {
    tides(b).then(function (j) {
      if (!j) return;
      var hi = first(j, 'high'), lo = first(j, 'low'), h = '<div class="nowstrip tides">';
      h += '<div><span>Tide now</span><b>' + (j.now.state === 'rising' ? '↑ Rising' : j.now.state === 'falling' ? '↓ Falling' : esc(j.now.state)) + '</b><i>' + ht(j.now.height) + '</i></div>';
      if (hi) h += '<div><span>Next high tide</span><b>' + esc(when(hi, j.timezone)) + '</b><i>' + ht(hi.height) + '</i></div>';
      if (lo) h += '<div><span>Next low tide</span><b>' + esc(when(lo, j.timezone)) + '</b><i>' + ht(lo.height) + '</i></div>';
      h += '</div><p class="nowcredit">Tides for ' + esc(j.name || 'the coast nearby') + ', in local time' + (j.station && j.station.model ? ', from a tide model' : '') + '. ' + esc(j.attribution || '') + ' An estimate, not for navigation.</p>';
      b.querySelector('.tidein').innerHTML = h;
      var a = b.querySelector('a'); if (where(j).indexOf('/spots/') > 0) { a.href = where(j); a.textContent = 'All tide times for ' + j.name + ' on tides.watch →'; }
    });
    if (b.dataset.surf) waves(b.dataset.coast).then(function (all) { var w = all && all[b.dataset.surf]; if (w) { var p = b.querySelector('.wavein'); p.textContent = waveText(w) + (w.sea != null ? ' Sea ' + w.sea + '°C.' : '') + ' Forecast: ' + (w.by === 'met' ? 'MET Norway.' : 'US National Weather Service.'); p.hidden = false; }
      if (all) [].forEach.call(b.querySelectorAll('[data-other]'), function (o) { var x = all[o.dataset.other]; if (x) o.textContent = wave(x.h); });
    });
  }
  function line(b) {
    var p = b.querySelectorAll('p');
    tides(b).then(function (j) {
      if (!j) return;
      var n = j.next[0], l = j.light, t = Date.now() / 1000, dark = l && l.first_light && l.last_light && (t < l.first_light.unix || t > l.last_light.unix);
      p[1].innerHTML = 'Tide ' + esc(j.now.state) + ', ' + esc(n.type) + ' at ' + esc(when(n, j.timezone)) + ' local time. <a href="' + esc(where(j)) + '">Tide times</a>' + (dark ? '<br>Dark there at the moment.' : '');
      var c = document.getElementById('tidecredit'); if (c && j.attribution && c.textContent.indexOf(j.attribution) < 0) c.textContent += ' ' + j.attribution;
    });
  }
  boxes.filter(function (b) { return b.className === 'tidebox'; }).forEach(camBox);
  var lines = boxes.filter(function (b) { return b.className === 'surfline'; });
  if (lines.length) {
    var top = null, coasts = [];
    lines.forEach(function (b) { if (coasts.indexOf(b.dataset.coast) < 0) coasts.push(b.dataset.coast); });
    var paint = function (coast, all) {
      if (!all) return;
      var here = null, got = lines.filter(function (b) { return b.dataset.coast === coast; });
      got.forEach(function (b) { var w = all[b.dataset.surf], p = b.querySelector('p'); p.textContent = w ? waveText(w) : ''; if (w && (!here || w.h > here.h)) here = { h: w.h, b: b }; });
      if (here && (!top || here.h > top.h)) top = here;
      var ct = document.getElementById('top-' + coast); if (ct && here && got.length > 1) ct.textContent = 'Biggest waves here now: ' + here.b.dataset.spot + ', ' + wave(here.h) + '.';
      var el = document.getElementById('surftop'); if (el && top) el.innerHTML = 'Biggest waves at our surf cams right now: <a href="/cam/' + top.b.dataset.surf + '">' + esc(top.b.dataset.spot) + '</a>, ' + wave(top.h) + '.';
    };
    // One coast after the other, so the page never asks for everything at once.
    (function step() { var c = coasts.shift(); if (!c) return; waves(c).then(function (all) { paint(c, all); step(); }); })();
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); line(e.target); } }); }, { rootMargin: '300px' }); lines.forEach(function (b) { io.observe(b); }); }
    else lines.forEach(line);
  }
})();
