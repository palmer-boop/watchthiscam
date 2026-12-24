// Watch This Cam: photo cams that are in the dark right now.
// windy.com keeps each camera's last picture by daylight. Where the sun is well down, a card shows that one instead of a black square, and says so.
// Cards and pictures that can do this carry data-day="latitude,longitude"; data-src is a daylight picture of our own, for cams under a free licence.
(function () {
  var R = Math.PI / 180, NIGHT = -4;   // degrees above the horizon: at 4 below, a picture has hardly any colour left
  function high(la, lo) {
    var d = Date.now() / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * R, L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.438 * R;
    var ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), h = ((18.697374558 + 24.06570982441908 * d) % 24 * 15 + lo) * R - ra;
    return Math.asin(Math.sin(la * R) * Math.sin(dec) + Math.cos(la * R) * Math.cos(dec) * Math.cos(h)) / R;
  }
  function dark(s) { var p = String(s).split(','); return p.length === 2 && high(+p[0], +p[1]) < NIGHT; }
  function swap(root) {
    [].forEach.call((root || document).querySelectorAll('img[data-day]'), function (i) {
      var now = i.getAttribute('src') || '', at = i.dataset.day; i.removeAttribute('data-day');
      var own = i.dataset.src; if ((now.indexOf('/plain/current/') < 0 && !own) || !dark(at)) return;
      var box = i.closest('.thumb'), tag = document.createElement('span'), was = i.onerror; tag.className = 'pill byday'; tag.textContent = 'By day'; tag.title = 'It is dark there now, so this is a picture by daylight';
      i.onerror = function () { i.onerror = was; i.src = now; tag.remove(); };
      i.dataset.k = 1; i.src = own || now.replace('/plain/current/', '/plain/daylight/'); if (box) box.appendChild(tag);
    });
    [].forEach.call((root || document).querySelectorAll('figure[data-day]'), function (f) {
      var at = f.dataset.day, i = f.querySelector('img'); f.removeAttribute('data-day'); if (!i || !dark(at)) return;
      i.onload = function () { f.hidden = false; }; i.src = i.dataset.src;
    });
  }
  window.WTCDay = swap; swap();
})();

// The list a cam is opened from (a town, a kind of cam, a search, a guide, the favourites) is kept for this tab, so that Prev and Next on the cam page walk through it (cam.js).
// There it says "3 of 38 in Tokyo". Where a page shows only some of the cams of a place, the words speak of the page: "3 of 101 on our Japan page".
(function () {
  var at = location.pathname, page = (/^\/(place|region|state|city|kind|theme|guide|news|live|new|thrills|browse|favourites)\b/.exec(at) || [])[1]; if (!page) return;
  function all(s) { return [].slice.call(document.querySelectorAll('main ' + s)); }
  function text(s) { var e = all(s)[0]; return e ? e.textContent.trim() : ''; }
  function cam(a) { return a.getAttribute('href').split('/cam/').pop().replace(/(\.html)?([?#].*)?$/, ''); }
  function num(s) { return +s.replace(/,/g, ''); }
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('main a[href^="/cam/"], #pickone'), ids = [], had = Object.create(null), cut = false; if (!link) return;
    // No buttons and no resting cams.
    all('a[href^="/cam/"]:not(.btn)').forEach(function (a) { var id = cam(a), card = a.closest('.card'); if (had[id] || card && card.querySelector('.pill.rest')) return; had[id] = 1; ids.push(id); });
    var h = text('h1'), n = ids.length, say = 'on our ' + (text('.crumbs').split(' \u203a ').pop() || h.replace(/^[^A-Za-z]+/, '')) + ' page', m;
    if (page === 'browse') {
      // The heading says how many fit: "170 beach cams in the USA". Those come first, and more of them while you scroll, so the list can be cut off (cut).
      // The cams close by that follow after the last one are only in the list when it was one of them.
      // Without a number nothing was found, and the cams are the ones that are good to watch now.
      m = /^(?:All )?([\d,]+) (.+)/.exec(h); say = m ? 'in this search' : 'in this list';
      if (m && ids.indexOf(cam(link)) < num(m[1])) { ids = ids.slice(0, num(m[1])); cut = ids.length < num(m[1]); n = num(m[1]); say = m[2]; }
    } else if (/favourites|guide|live|news/.test(page)) say = page === 'favourites' ? 'in your favourites' : page === 'guide' ? 'in this guide' : 'in this list';
    else if ((m = /^Live webcams? ((?:in|on|at|near|around) .+)/.exec(h)) && all('.hubhead p').some(function (p) { var x = /^([\d,]+) live camera/.exec(p.textContent); return x && num(x[1]) === n; })) say = m[1];
    try { sessionStorage.setItem('wtc_list', JSON.stringify({ at: at + location.search, of: n.toLocaleString('en') + ' ' + say, cut: cut, ids: ids })); } catch (x) { /* no storage: Prev and Next stay as they are */ }
  }, true);
})();
