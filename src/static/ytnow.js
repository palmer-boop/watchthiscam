// YouTube now and then starts a live stream at the far end of its twelve hours instead of at this moment: night in the picture while it is day there.
// The player tells us where it stands, so a live one that starts far behind is moved to now. Once a player has been at the live moment we leave it alone:
// anybody can still go back in time with its slider. The walls show players without a slider (controls=0), and those are kept at the live moment all the time.
(function () {
  var P = [];   // one entry per player: f its frame, w its window, live, ok = has been at the live moment, n = how often we moved it
  function say(w, o) { try { w.postMessage(JSON.stringify(o), '*'); } catch (e) {} }
  function entry(w) { for (var i = 0; i < P.length; i++) if (P[i].w === w) return P[i]; return null; }
  function greet() {   // a player only talks to pages that ask it to
    P = P.filter(function (p) { return document.contains(p.f); });
    [].forEach.call(document.getElementsByTagName('iframe'), function (f) {
      var u = f.src, w = f.contentWindow, p;
      if (!w || !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/.*enablejsapi=1/.test(u)) return;
      p = entry(w); if (!p) P.push(p = { f: f, w: w });
      if (p.u !== u) { p.u = u; p.slider = !/controls=0/.test(u); p.live = p.ok = p.heard = false; p.n = p.at = p.late = p.asked = 0; }   // new, or loaded again with sound
      if (!p.heard && p.asked < 15) { p.asked++; say(w, { event: 'listening', id: 'now', channel: 'widget' }); }
    });
  }
  window.addEventListener('message', function (e) {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin) || typeof e.data !== 'string') return;
    var p = entry(e.source), d, s, t = Date.now(); if (!p) return;
    try { d = JSON.parse(e.data).info; } catch (x) { return; }
    if (!d) return;
    p.heard = true;
    if (d.videoData) p.live = !!d.videoData.isLive;
    s = d.progressState; if (!s || !p.live || !(s.seekableEnd > 0)) return;
    if (!(s.seekableEnd - s.current > 120)) { p.ok = true; p.late = 0; return; }
    if (!p.late) p.late = t;
    if (t - p.late < 1200 || t - p.at < 8000 || p.n > (p.slider ? 2 : 30) || p.slider && p.ok) return;
    p.n++; p.at = t; say(p.w, { event: 'command', func: 'seekTo', args: [s.duration > s.seekableEnd ? s.duration : s.seekableEnd, true] });
  });
  greet(); setInterval(greet, 1500);
})();
