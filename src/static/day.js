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
