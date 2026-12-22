// The home page: picks the cams worth looking at this minute. /home.json holds about 500 scenic cams whose card shows the real view,
// best first: [id, name, place, 0 YouTube / 1 other live video / 2 photo, card picture, latitude, longitude, kind of place].
(function () {
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // How high the sun is there now, in degrees.
  function sun(la, ln) {
    var r = Math.PI / 180, d = Date.now() / 86400000 - 10957.5, g = (357.529 + 0.98560028 * d) * r, q = 280.459 + 0.98564736 * d;
    var L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    var dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), h = (280.46062 + 360.98564737 * d + ln) * r - ra;
    return Math.asin(Math.sin(la * r) * Math.sin(dec) + Math.cos(la * r) * Math.cos(dec) * Math.cos(h)) / r;
  }
  function pic(c) { return c[3] === 0 ? 'https://i.ytimg.com/vi/' + c[4] + '/mqdefault.jpg' : c[4]; }
  // A bigger picture for the top of the page. YouTube keeps a 640 wide copy of the live frame; foto-webcam.eu a 720 wide one.
  function big(c) { return c[3] === 0 ? 'https://i.ytimg.com/vi/' + c[4] + '/sddefault_live.jpg' : c[4].replace(/(foto-webcam\.eu\/webcam\/[^/]+\/current)\/400\.jpg/, '$1/720.jpg'); }
  function pill(c) { return '<span class="pill' + (c[3] === 2 ? ' snap' : '') + '"><span class="dot"></span>' + (c[3] === 2 ? 'PHOTO' : 'LIVE') + '</span>'; }
  function card(c) {
    return '<a class="card" href="/cam/' + esc(c[0]) + '"><div class="thumb">' + pill(c) + '<img loading="lazy" alt="' + esc(c[1]) + '" src="' + esc(pic(c)) + '"></div><div class="meta"><b>' + esc(c[1]) + '</b><span>' + esc(c[2] || c[7]) + '</span></div></a>';
  }
  // A cam whose picture does not come is taken out, not left as a hole.
  document.addEventListener('error', function (e) { var k = e.target && e.target.tagName === 'IMG' && e.target.closest('.card'); if (k) k.remove(); }, true);
  function fill(grid, list, head) { if (!list.length) return; if (head) $(head).hidden = false; $(grid).innerHTML = list.map(card).join(''); }

  fetch('/home.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (all) {
    all.forEach(function (c) { c.alt = sun(c[5], c[6]); });
    var used = {}, day = all.filter(function (c) { return c.alt > 7; });
    function take(list, n) { var out = []; for (var i = 0; i < list.length && out.length < n; i++) if (!used[list[i][0]]) { used[list[i][0]] = 1; out.push(list[i]); } return out; }

    // The big picture: a slow slideshow of cams in daylight right now.
    var reel = day.slice(0, 60), at = Math.floor(Math.random() * Math.max(1, reel.length)), link = $('heroLink'), img = $('heroImg'), cap = $('heroCap'), pl = $('heroPill'), hold = false;
    function show(c) {
      var n = new Image(), srcs = [big(c), pic(c)];
      n.onload = function () { if (n.naturalWidth < 200) { next(); return; } img.style.opacity = 0; setTimeout(function () { img.src = n.src; img.alt = c[1]; img.style.opacity = 1; cap.innerHTML = '<b>' + esc(c[1]) + '</b> ' + esc(c[2]); link.href = '/cam/' + c[0]; link.title = c[1]; pl.className = 'pill' + (c[3] === 2 ? ' snap' : ''); pl.lastChild.textContent = c[3] === 2 ? 'PHOTO' : 'LIVE'; }, still ? 0 : 220); };
      n.onerror = function () { srcs.shift(); if (srcs[0]) n.src = srcs[0]; else next(); };
      n.src = srcs[0];
    }
    var tries = 0; function next() { if (tries++ > 6) return; at = (at + 1) % reel.length; show(reel[at]); }
    if (reel.length) {
      show(reel[at]);
      ['pointerenter', 'focus'].forEach(function (e) { link.addEventListener(e, function () { hold = true; }); });
      ['pointerleave', 'blur'].forEach(function (e) { link.addEventListener(e, function () { hold = false; }); });
      if (!still && reel.length > 1) setInterval(function () { if (!hold && !document.hidden) { tries = 0; at = (at + 1) % reel.length; show(reel[at]); } }, 7000);
    }

    // Good to watch now: the best ones in daylight, changing a little every hour.
    var h = Math.floor(Date.now() / 3600000), start = day.length > 24 ? (h * 5) % Math.min(48, day.length - 8) : 0;
    var good = take(day.slice(start).concat(day.slice(0, start)), 8); if (good.length >= 4) $('goodgrid').innerHTML = good.map(card).join('');
    // Cam of the day: the same one for everybody, unless it is dark there while you look.
    if (all.length) {
      var d0 = Math.floor(Date.now() / 86400000) * 37 % all.length, pick = null;
      for (var i = 0; i < all.length && !pick; i++) { var c = all[(d0 + i) % all.length]; if (c.alt > 5 && !used[c[0]]) pick = c; }
      if (pick) { used[pick[0]] = 1; var el = $('cotd'); el.href = '/cam/' + pick[0]; el.innerHTML = '<img alt="" src="' + esc(big(pick)) + '" onerror="this.onerror=null;this.src=\'' + esc(pic(pick)) + '\'"><div class="cotd-text"><span class="cotd-badge">Cam of the day</span><b>' + esc(pick[1]) + '</b><span>' + esc(pick[2]) + '</span></div>'; el.hidden = false; }
    }
    // Golden hour: the sun is within a few degrees of the horizon.
    fill('goldengrid', take(all.filter(function (c) { return c.alt > -3 && c.alt < 5; }).sort(function (a, b) { return Math.abs(a.alt - 1) - Math.abs(b.alt - 1); }), 8), 'goldenhead');
    // Night: towns, harbours and landmarks lit up in the dark.
    fill('nightgrid', take(all.filter(function (c) { return c.alt < -8 && /streets|Harbours|Landmarks|Bars/.test(c[7]); }), 8), 'nighthead');
  }).catch(function () {});

  // Recently watched: the ids are kept on this device; each cam's name and picture come from its own small file.
  (function () {
    var ids = []; try { ids = JSON.parse(localStorage.getItem('wtc_recent') || '[]'); } catch (e) {}
    if (!Array.isArray(ids) || !ids.length || !window.fetch) return;
    Promise.all(ids.filter(function (x) { return /^[a-z0-9-]+$/.test(x); }).slice(0, 8).map(function (id) {
      return fetch('/wc/' + id + '.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (w) { return w && [id, w.n, w.p, w.t === 'y' ? 0 : w.t === 'p' ? 1 : 2, w.t === 'p' ? w.i || '/live.svg' : w.s]; }).catch(function () { return null; });
    })).then(function (l) { fill('recentgrid', l.filter(Boolean), 'recenthead'); });
  })();
  var ss = $('surfstart'); if (ss) ss.onclick = function () { try { sessionStorage.setItem('wtc_surf', '1'); } catch (e) {} location.href = '/random'; };
})();
