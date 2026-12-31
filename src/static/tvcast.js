// Watch This Cam on a TV with Google Cast. This page (/tvcast, the "Custom Receiver" of our Cast app) is opened by the Chromecast or the TV itself, never by a visitor.
// It shows the wall full screen, twelve cams together (or 6, 24, or one at a time), and does what the phone says: another wall ("hash") or the next cams ("next"). The phone's side is in ontv.js.
(function () {
  var NS = 'urn:x-cast:com.watchthiscam.wall', w = document.getElementById('w'), was = '';
  function show(h) {
    h = String(h || ''); if (!/^[\w=&,.-]{0,2000}$/.test(h)) return;
    if (!/(^|&)screen=1/.test(h)) h += (h ? '&' : '') + 'screen=1';
    if (h === was) return; was = h;
    // The wall listens to its own address, so another wall needs no new page
    if (w.contentWindow && w.contentWindow.wtcWallNext) w.contentWindow.location.hash = h; else w.src = '/wall#' + h;
  }
  // Nobody can press anything on a cast TV: leave out the buttons
  w.addEventListener('load', function () { try { var s = w.contentDocument.createElement('style'); s.textContent = '.cw-acts{display:none!important}body{cursor:none}'; w.contentDocument.head.appendChild(s); } catch (e) {} });
  function obey(d) {
    if (typeof d === 'string') try { d = JSON.parse(d); } catch (e) { return; }
    if (!d) return;
    if (d.hash != null) show(d.hash);
    if (d.cmd === 'next') try { w.contentWindow.wtcWallNext(); } catch (e) {}
  }
  var c = window.cast && cast.framework && cast.framework.CastReceiverContext && cast.framework.CastReceiverContext.getInstance();
  if (c) {
    c.addCustomMessageListener(NS, function (e) { obey(e.data); });
    var o = new cast.framework.CastReceiverOptions(); o.disableIdleTimeout = true; o.skipPlayersLoad = true; c.start(o);
  }
  // If the phone says nothing within five seconds, show a mix from everywhere
  setTimeout(function () { if (!was) show('n=12&rotate=60'); }, 5000);
})();
