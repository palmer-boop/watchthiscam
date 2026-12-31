// Watch This Cam on a TV with Google Cast. This page (/tvcast, the "Custom Receiver" of our Cast app) is opened by the Chromecast or the TV itself, never by a visitor.
// It shows the wall full screen, twelve cams together (or 6, 24, or one at a time), and does what the phone says: another wall ("hash") or the next cams ("next"). The phone's side is in ontv.js.
(function () {
  var NS = 'urn:x-cast:com.watchthiscam.wall', w = document.getElementById('w'), was = '', loud = false;
  // Many TVs give this page a small screen (853 x 480, say) and the wall would then leave cams out. So it is laid out on a bigger sheet and shrunk to fit.
  function fit() {
    var n = +(/(?:^|&)n=(\d+)/.exec(was) || [0, 12])[1], W = innerWidth, H = innerHeight, k = Math.min(1, W / (n > 12 ? 1600 : 1280));
    w.style.width = Math.round(W / k) + 'px'; w.style.height = Math.round(H / k) + 'px'; w.style.transformOrigin = '0 0'; w.style.transform = k < 1 ? 'scale(' + k + ')' : 'none';
  }
  addEventListener('resize', fit);
  function show(h) {
    h = String(h || ''); if (!/^[\w=&,.-]{0,2000}$/.test(h)) return;
    if (!/(^|&)screen=1/.test(h)) h += (h ? '&' : '') + 'screen=1';
    if (h === was) return; was = h; fit();
    // The wall listens to its own address, so another wall needs no new page
    if (w.contentWindow && w.contentWindow.wtcWallNext) w.contentWindow.location.hash = h; else w.src = '/wall#' + h;
  }
  // Nobody can press anything on a cast TV: leave out the buttons
  w.addEventListener('load', function () { try { var s = w.contentDocument.createElement('style'); s.textContent = '.cw-acts{display:none!important}body{cursor:none}'; w.contentDocument.head.appendChild(s); } catch (e) {} });
  // The TV's own remote: arrows, OK and Back belong to the wall inside, but a TV may give them to this outer page. So the wall gets the focus, and any key that still lands here is passed on.
  function aim() { try { w.focus(); w.contentWindow.focus(); } catch (e) {} }
  w.addEventListener('load', aim); addEventListener('focus', aim);
  addEventListener('keydown', function (e) {
    var d = w.contentDocument, at = d && (d.activeElement || d.body); if (!at) return;
    var on = at.dispatchEvent(new w.contentWindow.KeyboardEvent('keydown', { key: e.key, code: e.code, keyCode: e.keyCode, which: e.keyCode, repeat: e.repeat, bubbles: true, cancelable: true }));
    if (on && (e.key === 'Enter' || e.keyCode === 13) && !e.repeat && /^(A|BUTTON)$/.test(at.tagName)) at.click();
    if (!on || e.key === 'Enter') e.preventDefault();
    aim();
  });
  function hum() { try { w.contentWindow.wtcWallSound(loud); } catch (e) {} }
  w.addEventListener('load', hum);
  function obey(d) {
    if (typeof d === 'string') try { d = JSON.parse(d); } catch (e) { return; }
    if (!d) return;
    if (d.hash != null) show(d.hash);
    if (d.sound != null) { loud = !!d.sound; hum(); }
    if (d.cmd === 'next') try { w.contentWindow.wtcWallNext(); } catch (e) {}
  }
  var c = window.cast && cast.framework && cast.framework.CastReceiverContext && cast.framework.CastReceiverContext.getInstance();
  if (c) {
    c.addCustomMessageListener(NS, function (e) { obey(e.data); });
    var o = new cast.framework.CastReceiverOptions(); o.disableIdleTimeout = true; o.skipPlayersLoad = true; c.start(o);
  }
  // If the phone says nothing within five seconds, show a mix from everywhere
  setTimeout(function () { if (!was) show('n=12&rotate=60&zoom=30'); }, 5000);
})();
