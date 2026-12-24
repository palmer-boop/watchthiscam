// The home page: picks the cams worth looking at this minute. /home.json holds about 500 scenic cams whose card shows the real view,
// best first: [id, name, place, 0 YouTube / 1 other live video / 2 photo, card picture, latitude, longitude, kind of place, time zone,
// 1 = just added + 2 = one of the thrills + 4 = belongs to a road agency + 8 = a picture we like + 16 = one of the very best].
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
  function timeAt(z) { try { return z ? new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit' }).format(new Date()) : ''; } catch (e) { return ''; } }
  // The place, without the part the name already says: "Calpe, Alicante" + "Spain".
  function where(c) { var p = String(c[2] || '').split(', '); while (p.length && c[1].toLowerCase().indexOf(p[0].toLowerCase()) >= 0) p.shift(); return p.join(', '); }
  function pill(c) { return '<span class="pill' + (c[3] === 2 ? ' snap' : '') + '"><span class="dot"></span>' + (c[3] === 2 ? 'PHOTO' : 'LIVE') + '</span>'; }
  function card(c) {
    return '<a class="card" href="/cam/' + esc(c[0]) + '"><div class="thumb">' + pill(c) + '<img loading="lazy" alt="' + esc(c[1]) + '" src="' + esc(pic(c)) + '"></div><div class="meta"><b>' + esc(c[1]) + '</b><span>' + esc(c[2] || c[7]) + '</span></div></a>';
  }
  // At most `most` from one country, and never two from the same place, so a row never shows one operator's hillside eight times.
  function mixed(list, most) {
    var per = {}, at = {};
    return list.filter(function (c) { var p = String(c[2] || ''), co = p.split(', ').pop(); if (p && at[p]) return false; if (co && (per[co] || 0) >= most) return false; at[p] = 1; per[co] = (per[co] || 0) + 1; return true; });
  }
  // How much we like its picture: 0, 1 or 2.
  function liked(c) { return c[9] & 16 ? 2 : c[9] & 8 ? 1 : 0; }
  var used = {};
  function take(list, n) { var out = []; for (var i = 0; i < list.length && out.length < n; i++) if (!used[list[i][0]]) { used[list[i][0]] = 1; out.push(list[i]); } return out; }
  // The first n of the list make the row. The others wait: a cam whose picture does not come, or shows next to nothing, gives its place to the next one.
  function fill(el, list, n) { el.innerHTML = take(list, n).map(card).join(''); el.spare = list; }
  // Night without a light, thick fog, a black screen: YouTube's small picture of it is a very small file.
  function empty(im) { try { var e = /\/mqdefault\.jpg$/.test(im.src) && performance.getEntriesByName(im.src).pop(); return !!e && e.encodedBodySize > 0 && e.encodedBodySize < 3000; } catch (x) { return false; } }
  function swapOut(e) { var im = e.target, k = im && im.tagName === 'IMG' && im.closest('.card'), g = k && k.parentNode, off = e.type === 'error', c; if (!g || !off && !(g.spare && empty(im))) return; c = take(g.spare || [], 1)[0]; if (c) k.outerHTML = card(c); else if (off) k.remove(); }
  document.addEventListener('error', swapOut, true); document.addEventListener('load', swapOut, true);

  fetch('/home.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (all) {
    all.forEach(function (c) { c.alt = sun(c[5], c[6]); });
    var day = all.filter(function (c) { return c.alt > 7; });

    // The big picture: a slow slideshow of cams in daylight right now.
    var reel = day.filter(function (c) { return !(c[9] & 4); }).slice(0, 60), at = Math.floor(Math.random() * Math.max(1, reel.length)), link = $('heroLink'), img = $('heroImg'), cap = $('heroCap'), pl = $('heroPill'), hold = false;
    function show(c) {
      var n = new Image(), srcs = [big(c), pic(c)];
      n.onload = function () { if (n.naturalWidth < 200) { next(); return; } img.style.opacity = 0; setTimeout(function () { img.src = n.src; img.alt = c[1]; img.style.opacity = 1; var t = timeAt(c[8]); cap.innerHTML = '<b>' + esc(c[1]) + '</b> ' + esc(where(c)) + (t ? '<span class="hero-time">' + t + ' there</span>' : ''); link.href = '/cam/' + c[0]; link.title = c[1]; pl.className = 'pill' + (c[3] === 2 ? ' snap' : ''); pl.lastChild.textContent = c[3] === 2 ? 'PHOTO' : 'LIVE'; }, still ? 0 : 220); };
      n.onerror = function () { srcs.shift(); if (srcs[0]) n.src = srcs[0]; else next(); };
      n.src = srcs[0];
    }
    // Four more under it: what is on in other parts of the world.
    var row = document.querySelectorAll('#filmrow a'), more = mixed(reel.filter(function (c, i) { return i !== at; }).slice(at % 20), 1).slice(0, 4);
    if (row.length === 4 && more.length === 4) more.forEach(function (c, i) { var n = new Image(); n.onload = function () { if (n.naturalWidth < 200 || empty(n)) return; var a = row[i], im = a.querySelector('img'); used[c[0]] = 1; a.href = '/cam/' + c[0]; a.title = c[1]; im.src = n.src; im.alt = c[1]; }; used[c[0]] = 1; n.src = pic(c); });
    var tries = 0; function next() { if (tries++ > 6) return; at = (at + 1) % reel.length; show(reel[at]); }
    if (reel.length) {
      show(reel[at]);
      ['pointerenter', 'focus'].forEach(function (e) { link.addEventListener(e, function () { hold = true; }); });
      ['pointerleave', 'blur'].forEach(function (e) { link.addEventListener(e, function () { hold = false; }); });
      if (!still && reel.length > 1) setInterval(function () { if (!hold && !document.hidden) { tries = 0; at = (at + 1) % reel.length; show(reel[at]); } }, 7000);
    }

    // Good to watch now: the best ones in daylight, changing a little every hour.
    var h = Math.floor(Date.now() / 3600000), start = day.length > 24 ? (h * 5) % Math.min(48, day.length - 8) : 0;
    var good = mixed(day.slice(start).concat(day.slice(0, start)), 2); if (good.length >= 4) fill($('goodgrid'), good, 8);
    // Closer to home: the visitor's own time zone. By night only places that are lit up.
    (function () {
      var el = $('nearhead'), z = '', OLD = { 'Asia/Calcutta': 'Asia/Kolkata', 'Europe/Kiev': 'Europe/Kyiv', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'America/Godthab': 'America/Nuuk' };
      try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      z = OLD[z] || z; if (!el || !z || ('|' + el.getAttribute('data-zones') + '|').indexOf('|' + z + '|') < 0) return;
      fetch('/near/' + z.replace(/\//g, '-') + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (n) {
        var dark = function (c) { return sun(c[5], c[6]) <= -3; }, l = n.cams.filter(function (c) { return !used[c[0]] && (!dark(c) || /streets|Harbours|Landmarks|Bars/.test(c[7]) && (c[3] !== 2 || liked(c))); }), turn = Math.floor(Date.now() / 86400000) % 3;
        if (l.filter(dark).length > l.length / 2) l = l.map(function (c, i) { return [liked(c) * 2 + (c[3] === 2 ? 0 : 1) - i / 100, c]; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (x) { return x[1]; });   // most photo cams see little at night
        else if (l.length > 11) l = l.slice(turn).concat(l.slice(0, turn));
        if (l.length < 4) return;
        if (n.land) { $('nearsub').textContent = 'live from ' + n.land; $('nearlink').href = n.href; $('nearlink').textContent = 'See all →'; }
        el.hidden = false; fill($('neargrid'), l, l.length < 8 ? 4 : 8);
      }).catch(function () {});
    })();
    // Cam of the day: one of the best live videos, the same one for everybody unless it is dark there while you look.
    // On Christmas Eve and a few other days (data-dates, from build.js) it is one that suits the day, for as long as it is still that day there.
    (function () {
      var el = $('cotd'), vids = all.filter(function (c) { return c[3] !== 2 && !(c[9] & 4); }).slice(0, 240), n = vids.length, d0 = Math.floor(Date.now() / 864e5) * 37, line = [], own = [], days = {}; if (!el) return;
      function date(back, z) { try { return new Date(Date.now() - back).toLocaleDateString('sv-SE', z ? { timeZone: z } : {}).slice(5); } catch (e) { return ''; } }
      try { days = JSON.parse(el.getAttribute('data-dates') || '{}'); } catch (e) {}
      var today = date(0), special = days[today] || [''];
      own = special.slice(1).map(function (id) { return all.filter(function (c) { return c[0] === id; })[0]; }).filter(Boolean);
      line = own.filter(function (c) { return date(36e5, c[8]) === today && (today !== '01-01' || c.alt > 2); });
      line = line.concat(own.filter(function (c) { return line.indexOf(c) < 0; }));
      for (var i = 0; i < n; i++) { var v = vids[(d0 + i) % n]; if (v.alt > 5 && !used[v[0]] && own.indexOf(v) < 0) line.push(v); }
      // A picture that does not come means the camera is off just now: then it is the next one's turn.
      function put(k) {
        var c = line[k]; if (!c || k > 5) { el.hidden = true; return; }
        var tm = timeAt(c[8]), w = where(c); used[c[0]] = 1; el.href = '/cam/' + c[0];
        el.innerHTML = '<span class="cotd-pic">' + pill(c) + '<img alt=""></span><span class="cotd-text"><span class="cotd-badge">Cam of the day' + (own.indexOf(c) >= 0 ? ' · ' + esc(special[0]) : '') + '</span><b>' + esc(c[1]) + '</b><span>' + esc(w) + (tm ? (w ? '. ' : '') + 'It is ' + tm + ' there now.' : '') + '</span><em class="btn">Watch it</em></span>';
        var im = el.querySelector('img'), more = [pic(c)]; function no() { if (more.length) im.src = more.pop(); else put(k + 1); }
        im.onerror = no; im.onload = function () { if (im.naturalWidth < 200) no(); }; im.src = big(c); el.hidden = false;
      }
      put(0);
    })();
    // Golden hour: the sun is within a few degrees of the horizon. The cams whose picture we like come first; the others only fill up the line.
    function low(a, b, min) { return mixed(all.filter(function (c) { return !used[c[0]] && c.alt > a && c.alt < b && liked(c) >= min; }).sort(function (x, y) { return Math.abs(x.alt - 1) - Math.abs(y.alt - 1); }), 2); }
    var gold = low(-3, 5, 1); if (gold.length < 4) gold = low(-5, 8, 1); if (gold.length < 4) gold = low(-7, 10, 0);
    if (gold.length > 3) { $('goldenhead').hidden = false; fill($('goldengrid'), gold, gold.length < 8 ? 4 : 8); }
    // Newest cams and thrills: the rows made when the site was built hold the best ones. Show those where it is light now instead: two lines of them, or one when there are only a few.
    [['newgrid', 1], ['thrillgrid', 2]].forEach(function (g) {
      var el = $(g[0]), l = el ? mixed(day.filter(function (c) { return !used[c[0]] && c[9] & g[1]; }), 2) : [];
      if (l.length >= 4) fill(el, l, l.length < 8 ? 4 : 8);
    });
    // Night: towns, harbours and landmarks lit up in the dark.
    var night = mixed(all.filter(function (c) { return c.alt < -8 && !used[c[0]] && /streets|Harbours|Landmarks|Bars/.test(c[7]); }), 2); if (night.length) { $('nighthead').hidden = false; fill($('nightgrid'), night, 8); }
    // The picture tiles and the wall picture: cams of each kind that are in daylight now, if there is one. One that is in a row above already is still better than a dark tile.
    function swap(im, c) { if (!im || !c) return; var n = new Image(); n.onload = function () { if (n.naturalWidth > 200 && !empty(n)) im.src = n.src; }; n.src = pic(c); }
    [].forEach.call(document.querySelectorAll('.kindpic'), function (a) {
      var l = all.filter(function (c) { return c.alt > 0 && c[7] === a.getAttribute('data-kind') && !(c[9] & 4); }), up = l.filter(function (c) { return c.alt > 7; });
      swap(a.querySelector('img'), take(up, 1)[0] || up[0] || l[0]);
    });
    // The wall picture: six cams in daylight, from as many countries as there are. One whose picture does not come gives its place to the next.
    (function () {
      var fresh = day.filter(function (c) { return !used[c[0]] && !(c[9] & 4); }), l = mixed(fresh, 1).slice(0, 14), k = 0;
      if (l.length < 9) l = l.concat(mixed(fresh.filter(function (c) { return l.indexOf(c) < 0; }), 2)).slice(0, 14);
      function put(im) { var c = l[k++]; if (!c) return; var n = new Image(); n.onload = function () { if (n.naturalWidth > 200 && !empty(n)) im.src = n.src; else put(im); }; n.onerror = function () { put(im); }; n.src = pic(c); }
      [].forEach.call(document.querySelectorAll('#wallpics img'), put);
    })();
  }).catch(function () {});

  // Recently watched: the ids are kept on this device; each cam's name and picture come from /wc/<id>.json. A picture that may only be shown
  // with a link to its owner (o) is not used here: the drawing stands for it.
  (function () {
    var ids = []; try { ids = JSON.parse(localStorage.getItem('wtc_recent') || '[]'); } catch (e) {}
    if (!Array.isArray(ids) || !ids.length || !window.fetch) return;
    Promise.all(ids.filter(function (x) { return /^[a-z0-9-]+$/.test(x); }).slice(0, 8).map(function (id) {
      return fetch('/wc/' + id + '.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (w) { return w && [id, w.n, w.p, w.t === 'y' ? 0 : w.t === 'p' ? 1 : 2, w.o ? '/mountain.svg' : w.t === 'p' ? w.i || '/live.svg' : w.s]; }).catch(function () { return null; });
    })).then(function (l) { l = l.filter(Boolean); if (l.length) { $('recenthead').hidden = false; $('recentgrid').innerHTML = l.map(card).join(''); } });
  })();
  var ss = $('surfstart'); if (ss) ss.onclick = function () { try { sessionStorage.setItem('wtc_surf', '1'); } catch (e) {} location.href = '/random'; };
})();
