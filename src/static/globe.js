// Homepage spinning globe of every placed cam (globe.gl, MIT; NASA Blue Marble texture, public domain).
// Loads nothing heavy until the globe section is near the screen. No WebGL, or the library fails to load:
// the box turns into a link to the flat world map (/map.html), which needs no WebGL.
(function () {
  var box = document.getElementById('globebox'), sec = document.getElementById('globesec');
  if (!box || !sec) return;
  var LIB = 'https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var small = Math.min(screen.width, screen.height) < 700;
  var started = false, G = null, onScreen = true;

  function fallback(why) {
    box.classList.add('globe-off');
    box.innerHTML = '<div class="globe-fallback"><p>' + (why || 'Your browser can’t show the 3D globe.') +
      '</p><a class="btn big" href="/map.html">🗺️ Open the world map</a></div>';
  }
  function hasWebGL() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); }
    catch (e) { return false; }
  }
  if (/[?&]noglobe=1/.test(location.search)) { fallback('The 3D globe is switched off here.'); return; }
  function load(src, ok, bad) { var s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = bad; document.head.appendChild(s); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function thumbUrl(t) { return t || ''; }

  function start() {
    if (started) return; started = true;
    if (!hasWebGL()) { fallback(); return; }
    box.classList.add('globe-loading');
    var fail = function () { fallback('The globe didn’t load this time.'); };
    load(LIB, build, fail);
  }

  function build() {
    if (!window.Globe || !window.CAMMETA) { fallback(); return; }
    var el = document.getElementById('globe'), card = document.getElementById('globecard');
    // Reuse the homepage's meta.js. Only cams placed on the camera itself or its city (country-centre guesses pile up as blocks).
    // Point: [lat, lon, video?1:0, id, name, country, kind, thumb]
    var pts = window.CAMMETA.filter(function (m) { return m.x === 1 || m.x === 2; }).map(function (m) { return [m.la, m.ln, m.snap ? 0 : 1, m.i, m.n, m.co, m.catL, m.t]; });
    try {
      G = Globe({ animateIn: false, rendererConfig: { antialias: !small, powerPreference: 'low-power' } })(el)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl(small ? '/globe/earth-1k.jpg' : '/globe/earth-2k.jpg')
        .showAtmosphere(true).atmosphereColor('#8ec5ff').atmosphereAltitude(0.18)
        .pointsData(pts).pointLat(function (d) { return d[0]; }).pointLng(function (d) { return d[1]; })
        .pointColor(function (d) { return d[2] ? '#ff3355' : '#ffc21a'; })
        .pointAltitude(0.012).pointRadius(small ? 0.38 : 0.34).pointResolution(4).pointsMerge(true)
        .width(el.clientWidth).height(el.clientHeight);
    } catch (e) { fallback(); return; }
    G.renderer().setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
    G.pointOfView({ lat: 28, lng: -15, altitude: small ? 2.6 : 2.2 }, 0);
    var ctl = G.controls();
    ctl.autoRotate = !reduced; ctl.autoRotateSpeed = 0.55; ctl.enablePan = false;
    ctl.minDistance = 130; ctl.maxDistance = 600;
    box.classList.remove('globe-loading'); box.classList.add('globe-ready');
    window.WTC_GLOBE = G; // handle for testing in the browser console

    // Phones: the page keeps scrolling over the globe until you tap "Spin it yourself".
    var tapBtn = document.getElementById('globetap');
    if (touch) {
      el.style.pointerEvents = 'none';
      if (tapBtn) { tapBtn.hidden = false; tapBtn.onclick = function () { el.style.pointerEvents = 'auto'; tapBtn.hidden = true; ctl.autoRotate = false; }; }
    }
    ctl.addEventListener('start', function () { ctl.autoRotate = false; });

    // Tap or click near a dot: show the nearest cam.
    G.onGlobeClick(function (p) {
      var alt = G.pointOfView().altitude, lim = Math.max(0.6, Math.min(6, alt * 2.2)), best = null, bd = 1e9;
      var cl = Math.cos(p.lat * Math.PI / 180);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], dy = a[0] - p.lat, dx = (a[1] - p.lng) * cl;
        if (dx > 180) dx -= 360; if (dx < -180) dx += 360;
        var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a; }
      }
      if (!best || Math.sqrt(bd) > lim) { card.hidden = true; return; }
      ctl.autoRotate = false;
      card.innerHTML = '<button class="globe-x" aria-label="Close">×</button>' +
        '<a href="/cam/' + esc(best[3]) + '"><img src="' + esc(thumbUrl(best[7])) + '" alt="" onerror="this.style.display=\'none\'"></a>' +
        '<b>' + esc(best[4]) + '</b><span>' + esc(best[5] || '') + (best[6] ? ' · ' + esc(best[6]) : '') + '</span>' +
        '<a class="btn" href="/cam/' + esc(best[3]) + '">' + (best[2] ? '▶ Watch live' : '📷 See it now') + '</a>';
      card.hidden = false;
      card.querySelector('.globe-x').onclick = function () { card.hidden = true; };
    });

    // Pause the render loop when the globe is off screen or the tab is hidden (saves phone batteries).
    function sync() { if (!G) return; if (onScreen && !document.hidden) G.resumeAnimation(); else G.pauseAnimation(); }
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(box);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { G.width(el.clientWidth).height(el.clientHeight); }, 150); });
  }

  if (/[?&]globe=now/.test(location.search) || !('IntersectionObserver' in window)) start();
  else new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: '0px' }).observe(sec);
})();
