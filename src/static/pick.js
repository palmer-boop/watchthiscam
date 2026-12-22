// "Surprise me" and Auto surf: picks a cam without loading the whole list. Every awake cam is in one of eight small files
// (/pool/0.json to /pool/7.json, rows of [id, live video 1 / photo 0, latitude, longitude]); one file is taken at random.
// WTCPick({ day: true, video: false, seen: [ids] }, function (id) { ... })   id is '' when the list could not be fetched
// WTCPick.warm()   fetches the next file ahead of time, so the button answers at once
(function () {
  var N = 8, next = Math.floor(Math.random() * N), files = {};
  // Is the sun up there now? Good to about a degree, which is plenty.
  function sunUp(la, ln) {
    if (la == null) return true;
    var r = Math.PI / 180, d = Date.now() / 86400000 - 10957.5, g = (357.529 + 0.98560028 * d) * r, q = 280.459 + 0.98564736 * d;
    var L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r;
    var dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    var h = (280.46062 + 360.98564737 * d + ln) * r - ra;
    return Math.sin(la * r) * Math.sin(dec) + Math.cos(la * r) * Math.cos(dec) * Math.cos(h) > 0.02;
  }
  function get(n, done) {
    if (files[n]) { done(files[n]); return; }
    fetch('/pool/' + n + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (rows) { files[n] = rows; done(rows); }).catch(function () { done(null); });
  }
  window.WTCPick = function (o, done) {
    var n = next; next = (next + 1 + Math.floor(Math.random() * (N - 1))) % N;
    get(n, function (rows) {
      if (!rows || !rows.length) { done(''); return; }
      function keep(list, ok) { var l = list.filter(ok); return l.length > 3 ? l : list; }
      // Lead with live video: the "Video only" button forces it, otherwise about 6 in 10 picks are video.
      var pool = o.video || Math.random() < 0.6 ? keep(rows, function (r) { return r[1]; }) : rows;
      if (o.day) pool = keep(pool, function (r) { return sunUp(r[2], r[3]); });
      if (o.seen && o.seen.length) pool = keep(pool, function (r) { return o.seen.indexOf(r[0]) < 0; });
      done(pool[Math.floor(Math.random() * pool.length)][0]);
    });
  };
  window.WTCPick.warm = function () { get(next, function () {}); };
})();
