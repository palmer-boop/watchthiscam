// YouTube now and then starts a live stream at the far end of its twelve hours instead of at this moment: night in the picture while it is day there.
// The player tells us where it stands, so a live one that starts far behind is moved to now. Once a player has been at the live moment we leave it alone:
// anybody can still go back in time with its slider. The walls show players without a slider (controls=0), and those are kept at the live moment all the time.
//
// It also tells us when a stream has stopped: then it shows an error or plays an old recording. Often the owner has simply started a new one under a new address.
// Where the channel shows only this one stream (data-one), YouTube's own address for "what this channel is showing live" finds that one and we change to it.
// If there is nothing to change to, the page gets the word "camgone" (detail: old = an old recording plays, error = nothing plays): the cam page says so, and a wall takes another cam.
// Should it turn out to be live after all, the page gets "camback".
(function () {
  var P = [];   // one entry per player: f its frame, w its window, live, ok = has been at the live moment, n = how often we moved it
  function say(w, o) { try { w.postMessage(JSON.stringify(o), '*'); } catch (e) {} }
  function entry(w) { for (var i = 0; i < P.length; i++) if (P[i].w === w) return P[i]; return null; }
  function fresh(p, u) { p.wait = !!p.u; p.u = u; p.slider = !/controls=0/.test(u); p.live = p.ok = p.heard = p.told = p.gone = false; p.n = p.at = p.late = p.asked = p.rec = p.dur = 0; p.st = null; p.again = false; p.bad = 0; p.v = (/\/embed\/(?!live_stream)([\w-]{11})\?/.exec(u) || [0, ''])[1]; }   // new, or loaded again with sound: then wait until the new one speaks, for the old one may still be talking
  function tell(p, word, why) { var e; try { e = new CustomEvent(word, { bubbles: true, detail: why }); } catch (x) { return; } p.f.dispatchEvent(e); }
  function gone(p, why) {
    var f = p.f, ch = f.getAttribute('data-ch'), u = f.src, old = /\/embed\/[\w-]+\?/, neu = '/embed/live_stream?channel=' + ch + '&', b;
    if (p.gone) return;
    if (ch && f.hasAttribute('data-one') && u.indexOf('/live_stream?') < 0) {
      f.src = u = u.replace(old, neu); fresh(p, u);
      if ((b = document.getElementById('sound')) && f.id === 'ytframe') ['data-mute', 'data-unmute'].forEach(function (k) { b.setAttribute(k, (b.getAttribute(k) || '').replace(old, neu)); });
      return;
    }
    p.gone = true; tell(p, 'camgone', why);
  }
  function greet() {   // a player only talks to pages that ask it to
    P = P.filter(function (p) { return document.contains(p.f); });
    [].forEach.call(document.getElementsByTagName('iframe'), function (f) {
      var u = f.src, w = f.contentWindow, p;
      if (!w || !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/.*enablejsapi=1/.test(u)) return;
      p = entry(w); if (!p) { P.push(p = { f: f, w: w }); f.addEventListener('load', function () { var q = entry(f.contentWindow); if (q) { q.heard = false; q.asked = 0; greet(); } }); }
      if (p.u !== u) fresh(p, u);
      if (p.bad && Date.now() - p.bad > 1200) { p.bad = 0; gone(p, 'error'); }
      if (!p.heard && p.asked < 15) { p.asked++; say(w, { event: 'listening', id: 'now', channel: 'widget' }); }
    });
  }
  window.addEventListener('message', function (e) {
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin) || typeof e.data !== 'string') return;
    var p = entry(e.source), m, d, s, t = Date.now(); if (!p) return;
    try { m = JSON.parse(e.data); } catch (x) { return; }
    if (p.wait) { if (!m || !/^(initialDelivery|onReady|onError)$/.test(m.event)) return; p.wait = false; }
    d = m && m.info;
    if (m && m.event === 'onError') { if (d === 100 || d === 101 || d === 150) gone(p, 'error'); return; }
    if (!d) return;
    p.heard = true;
    if (d.videoData) {
      var v = d.videoData.video_id;   // the wall on a TV keeps its players and only changes their video: then everything begins again
      if (v && v !== p.v) { if (p.v) { if (p.gone) tell(p, 'camback'); p.live = p.ok = p.gone = false; p.n = p.at = p.late = p.rec = p.dur = 0; p.again = true; } p.v = v; }
      p.live = !!d.videoData.isLive; p.told = true;
      p.bad = p.again && d.videoData.errorCode ? p.bad || t : 0;   // for a second video the player does not send an error, it only writes one down here, and then says nothing more
    }
    if (typeof d.playerState === 'number') p.st = d.playerState;
    // It plays, but not live: an old recording. A live stream also begins without the word "live" for a moment, so this has to last. Recordings of a cam are hours long, an advert is not.
    s = d.progressState; if (s) p.dur = s.duration;
    if (p.told && !p.live && p.st === 1 && p.dur > 600) { if (!p.rec) p.rec = t; else if (t - p.rec > 2500) return gone(p, 'old'); } else p.rec = 0;
    if (p.gone && p.live && p.st === 1) { p.gone = false; tell(p, 'camback'); }
    if (!s || !p.live || !(s.seekableEnd > 0)) return;
    if (!(s.seekableEnd - s.current > 120)) { p.ok = true; p.late = 0; return; }
    if (!p.late) p.late = t;
    if (t - p.late < 1200 || t - p.at < 8000 || p.n > (p.slider ? 2 : 30) || p.slider && p.ok) return;
    p.n++; p.at = t; say(p.w, { event: 'command', func: 'seekTo', args: [s.duration > s.seekableEnd ? s.duration : s.seekableEnd, true] });
  });
  greet(); setInterval(greet, 1500);
})();
