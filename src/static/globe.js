// Homepage spinning globe of every placed cam (globe.gl, MIT).
// Earth imagery: NASA Blue Marble (shaded relief + bathymetry), Black Marble city lights and the MODIS land/water mask,
// all fetched once from NASA GIBS (public domain) and served from /globe/.
// First paint uses the 1K (phones) or 2K (desktop) image. The sharp 4K/8K image loads only when you zoom in,
// or on desktop once the globe has sat idle for a moment, so phones and first load stay light.
// Day/night: the globe is lit by the real sun right now (city lights on the night side, sun glint on the oceans).
// No WebGL, or the library fails to load: the box turns into a link to the flat world map (/map.html).
// Test params: ?globe=now (load straight away), ?gpov=lat,lng,alt (start at that view, no spin),
// ?gtime=2026-12-16T12:00Z (sun as at that time), ?noglobe=1.
(function () {
  var box = document.getElementById('globebox'), sec = document.getElementById('globesec');
  if (!box || !sec) return;
  var LIB = 'https://cdn.jsdelivr.net/npm/globe.gl@2.46.2/dist/globe.gl.min.js';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  // Some embedded browsers report a 0x0 screen; fall back to the window size then.
  var small = Math.min(screen.width || innerWidth, screen.height || innerHeight) < 700;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var started = false, G = null, onScreen = true;
  var gtime = (location.search.match(/[?&]gtime=([^&]+)/) || [])[1]; // test: light the globe as at this UTC time
  var gpov = (location.search.match(/[?&]gpov=(-?[\d.]+),(-?[\d.]+),([\d.]+)/) || []).slice(1).map(Number);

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
  function loadImg(url, ok) {
    var img = new Image(); img.decoding = 'async';
    img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).then(function () { ok(img); }, function () { ok(img); }); };
    img.src = url;
  }

  // Where the sun is overhead right now (NOAA approximation, good to a fraction of a degree).
  function subsolar(d) {
    var y0 = Date.UTC(d.getUTCFullYear(), 0, 1), day = (d - y0) / 864e5;
    var g = 2 * Math.PI / 365 * day;
    var decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) +
      0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var mins = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
    var lng = -(mins + eqt - 720) / 4; lng = ((lng + 540) % 360) - 180;
    return { lat: decl * 180 / Math.PI, lng: lng };
  }

  function start() {
    if (started) return; started = true;
    if (!hasWebGL()) { fallback(); return; }
    box.classList.add('globe-loading');
    load(LIB, build, function () { fallback('The globe didn’t load this time.'); });
  }

  function build() {
    if (!window.Globe) { fallback(); return; }
    if (!window.WTC_ALL) { load('/all.js', function () { if (window.WTC_ALL) build(); else fallback(); }, function () { fallback('The globe didn’t load this time.'); }); return; }
    var el = document.getElementById('globe'), card = document.getElementById('globecard');
    // /all.js is fetched here, when the globe is about to show, not with the page. Only cams whose spot is known (to the camera or its town).
    // Point: [lat, lon, video?1:0, id, name, country, kind, thumb]
    var A = window.WTC_ALL, pts = A.cams.filter(function (c) { return c[8] && !(c[10] & 1); }).map(function (c) {
      return [c[6], c[7], c[4] === 2 ? 0 : 1, c[0], c[1], A.pls[c[11]] || A.cos[c[2]] || '', A.cats[c[3]] ? A.cats[c[3]][1] : '', c[4] === 0 ? 'https://i.ytimg.com/vi/' + c[5] + '/mqdefault.jpg' : c[5]]; });
    var vids = pts.filter(function (p) { return p[2]; });
    var baseR = small ? 0.38 : 0.34, dotStep = -1;
    try {
      G = Globe({ animateIn: false, rendererConfig: { antialias: !small, powerPreference: small ? 'low-power' : 'default' } })(el)
        .backgroundColor('rgba(0,0,0,0)')
        .globeImageUrl(small ? '/globe/earth-1k.jpg' : '/globe/earth-2k.jpg')
        .showAtmosphere(true).atmosphereColor('#7fb8ff').atmosphereAltitude(0.22)
        .pointsData(pts).pointLat(function (d) { return d[0]; }).pointLng(function (d) { return d[1]; })
        .pointColor(function (d) { return d[2] ? '#ff3355' : '#ffc21a'; })
        .pointAltitude(0.01).pointRadius(baseR).pointResolution(small ? 6 : 8).pointsMerge(true).pointsTransitionDuration(0)
        .ringLat(function (d) { return d[0]; }).ringLng(function (d) { return d[1]; })
        .ringColor(function () { return function (t) { return 'rgba(255,70,100,' + (0.85 * (1 - t)).toFixed(3) + ')'; }; })
        .ringResolution(48).ringAltitude(0.004).ringPropagationSpeed(1.6).ringRepeatPeriod(1400)
        .width(el.clientWidth).height(el.clientHeight);
    } catch (e) { fallback(); return; }
    var R = G.renderer();
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
    var maxTex = (R.capabilities && R.capabilities.maxTextureSize) || 4096;
    var maxAniso = (R.capabilities && R.capabilities.getMaxAnisotropy) ? R.capabilities.getMaxAnisotropy() : 1;
    G.pointOfView(gpov.length === 3 ? { lat: gpov[0], lng: gpov[1], altitude: gpov[2] } : { lat: 28, lng: -15, altitude: small ? 2.6 : 2.2 }, 0);
    var ctl = G.controls();
    ctl.enablePan = false; ctl.minDistance = 130; ctl.maxDistance = 600;
    ctl.autoRotate = !reduced; ctl.autoRotateSpeed = 0;
    box.classList.remove('globe-loading'); box.classList.add('globe-ready');
    window.WTC_GLOBE = G; // handle for testing in the browser console

    // ---- Day/night, city lights and ocean glint, added to the globe's own material (no second three.js). ----
    var mat = G.globeMaterial(), sunView = null, sunWorld = null, shaderU = null, globeMesh = null;
    var dn = { night: { value: null }, water: { value: null }, sun: { value: null }, on: { value: 0 }, floor: { value: 0.16 }, city: { value: 1.7 } };
    function texFrom(img, srgb) {
      var T = mat.map.constructor, t = new T(img);
      if (srgb) t.colorSpace = mat.map.colorSpace;
      t.anisotropy = Math.min(8, maxAniso); t.needsUpdate = true; return t;
    }
    function setupDayNight() {
      if (!mat || mat.type !== 'MeshPhongMaterial' || !mat.map) return;
      G.scene().traverse(function (o) { if (!globeMesh && o.material === mat) globeMesh = o; });
      if (!globeMesh) return;
      var V = G.camera().position.constructor;
      sunView = new V(); sunWorld = new V(); dn.sun.value = sunView;
      function updSun() { var s = subsolar(gtime ? new Date(decodeURIComponent(gtime)) : new Date()), c = G.getCoords(s.lat, s.lng, 0); sunWorld.set(c.x, c.y, c.z).normalize(); }
      updSun(); setInterval(updSun, 60000);
      // Each frame: the sun direction in camera space, which is what the shader's normals use.
      globeMesh.onBeforeRender = function (r, s, cam) { sunView.copy(sunWorld).transformDirection(cam.matrixWorldInverse); };
      mat.onBeforeCompile = function (sh) {
        sh.uniforms.uNight = dn.night; sh.uniforms.uWater = dn.water; sh.uniforms.uSun = dn.sun; sh.uniforms.uOn = dn.on; sh.uniforms.uFloor = dn.floor; sh.uniforms.uCity = dn.city;
        sh.fragmentShader = 'uniform sampler2D uNight;\nuniform sampler2D uWater;\nuniform vec3 uSun;\nuniform float uOn;\nuniform float uFloor;\nuniform float uCity;\n' +
          sh.fragmentShader.replace('#include <aomap_fragment>', [
            '#include <aomap_fragment>',
            '#ifdef USE_MAP',
            'if (uOn > 0.5) {',
            '  vec3 nrm = normalize(normal);',
            '  float sd = dot(nrm, uSun);',
            '  float day = smoothstep(-0.10, 0.22, sd);',
            '  float shade = mix(uFloor, 1.0, day);',
            '  reflectedLight.directDiffuse *= shade; reflectedLight.indirectDiffuse *= shade;',
            '  reflectedLight.directSpecular *= day;',
            '  vec3 city = texture2D(uNight, vMapUv).rgb;',
            '  totalEmissiveRadiance += city * (1.0 - day) * uCity;',
            '  float wet = texture2D(uWater, vMapUv).r;',
            '  vec3 h = normalize(uSun + normalize(vViewPosition));',
            '  float glint = pow(max(dot(nrm, h), 0.0), 70.0) * 0.55 + pow(max(dot(nrm, h), 0.0), 8.0) * 0.06;',
            '  totalEmissiveRadiance += vec3(1.0, 0.94, 0.82) * glint * wet * day;',
            '}',
            '#endif'
          ].join('\n'));
      };
      mat.customProgramCacheKey = function () { return 'wtc-daynight'; };
      mat.needsUpdate = true;
      var got = 0;
      function both() { if (++got === 2) dn.on.value = 1; }
      loadImg('/globe/earth-night-2k.jpg', function (img) { dn.night.value = texFrom(img, true); both(); });
      loadImg('/globe/earth-water-2k.png', function (img) { dn.water.value = texFrom(img, false); both(); });
    }

    // ---- Sharp Earth when zoomed in. ----
    var hiUrl = null, hiState = 0; // 0 not asked, 1 loading, 2 done
    if (!saveData) {
      if (!touch && !small && maxTex >= 8192) hiUrl = '/globe/earth-8k.jpg';
      else if (maxTex >= 4096) hiUrl = '/globe/earth-4k.jpg';
    }
    function goSharp() {
      if (!hiUrl || hiState || !mat.map) return; hiState = 1;
      loadImg(hiUrl, function (img) {
        var old = mat.map; mat.map = texFrom(img, true); old && old.dispose(); hiState = 2;
        box.setAttribute('data-hd', hiUrl.replace(/.*\//, ''));
      });
    }

    // Dots shrink as you zoom in, so a city's cams don't merge into one big block.
    function sizeDots(alt) {
      var step = alt > 1.3 ? 0 : alt > 0.8 ? 1 : alt > 0.5 ? 2 : 3;
      if (step === dotStep) return; dotStep = step;
      G.pointRadius(baseR * [1, 0.62, 0.42, 0.28][step]).pointAltitude([0.01, 0.007, 0.005, 0.004][step]);
      G.ringMaxRadius([2.6, 1.6, 1.0, 0.6][step]);
      pointsMesh = null; setTimeout(function () { clickThrough(); }, 0);
    }
    var zt;
    function onZoom(pov) {
      var alt = pov.altitude;
      // Zoomed in, the night side lifts a little and the city glow fades, so you can still see the place.
      var z = Math.max(0, Math.min(1, (1.3 - alt) / 0.9));
      dn.floor.value = 0.16 + 0.36 * z; dn.city.value = 1.6 * (1 - 0.9 * z);
      if (alt < (touch ? 1.15 : 1.5)) goSharp();
      clearTimeout(zt); zt = setTimeout(function () { sizeDots(alt); }, 120);
    }
    G.onZoom(onZoom);
    sizeDots(G.pointOfView().altitude);

    G.onGlobeReady(function () {
      setupDayNight();
      if (gpov.length === 3) onZoom(G.pointOfView());
      // Desktop: fetch the sharp image once things are quiet, so it's ready before anyone zooms.
      if (!touch && !small) setTimeout(function () { (window.requestIdleCallback || setTimeout)(goSharp); }, 2500);
    });

    // ---- A few live-video cams near the front of the globe send out a soft ring now and then. ----
    function pickRings() {
      if (reduced || !onScreen || document.hidden) return;
      var pov = G.pointOfView(), la = pov.lat * Math.PI / 180, lo = pov.lng * Math.PI / 180, near = [];
      for (var i = 0; i < vids.length; i++) {
        var p = vids[i], pla = p[0] * Math.PI / 180, plo = p[1] * Math.PI / 180;
        var cosd = Math.sin(la) * Math.sin(pla) + Math.cos(la) * Math.cos(pla) * Math.cos(plo - lo);
        if (cosd > (pov.altitude < 1 ? 0.97 : 0.55)) near.push(p);
      }
      for (var j = near.length - 1; j > 0; j--) { var k = Math.floor(Math.random() * (j + 1)), tmp = near[j]; near[j] = near[k]; near[k] = tmp; }
      G.ringsData(near.slice(0, small ? 6 : 12));
      setTimeout(clickThrough, 0);
    }
    if (!reduced) { pickRings(); setInterval(pickRings, 4200); }

    // ---- Smooth auto-rotate: eases to a stop when you grab it, eases back 8 s after you let go. ----
    var held = false, lastTouch = -1e9, spin = (reduced || gpov.length === 3) ? 0 : 0.55, pointsMesh = null, t0 = performance.now();
    function cardOpen() { return !card.hidden; }
    ctl.addEventListener('start', function () { held = true; lastTouch = performance.now(); });
    ctl.addEventListener('end', function () { held = false; lastTouch = performance.now(); });
    if (gpov.length === 3) lastTouch = Infinity; // test views stay still
    var raf = 0;
    // Taps go through the dots and rings to the globe, so onGlobeClick below always finds the nearest cam
    // (merged dots have no click handler of their own, so a tap right on a dot used to do nothing).
    function noop() {}
    function clickThrough() {
      G.scene().traverse(function (o) {
        var t = o.__globeObjType;
        if (t === 'points' || t === 'ring') { o.raycast = noop; o.traverse(function (c) { c.raycast = noop; }); if (t === 'points') pointsMesh = o; }
      });
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!pointsMesh || !pointsMesh.parent) clickThrough();
      if (!reduced) {
        var alt = G.pointOfView().altitude;
        var want = (held || cardOpen() || now - lastTouch < 8000) ? 0 : 0.55 * Math.max(0.15, Math.min(1, alt / 2.2));
        spin += (want - spin) * 0.05; if (Math.abs(spin) < 1e-3 && want === 0) spin = 0;
        ctl.autoRotateSpeed = spin;
        // Gentle glow pulse on every dot.
        if (pointsMesh && pointsMesh.material && pointsMesh.material.emissive) {
          var k = 0.5 + 0.5 * Math.sin((now - t0) / 650);
          pointsMesh.material.emissive.setRGB(0.22 * k, 0.12 * k, 0.08 * k);
        }
      }
    }
    function loopOn(on) { if (on && !raf) raf = requestAnimationFrame(tick); else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } }

    // Phones: the page keeps scrolling over the globe until you tap "Spin it yourself".
    var tapBtn = document.getElementById('globetap');
    if (touch) {
      el.style.pointerEvents = 'none';
      if (tapBtn) { tapBtn.hidden = false; tapBtn.onclick = function () { el.style.pointerEvents = 'auto'; tapBtn.hidden = true; lastTouch = performance.now(); }; }
    }

    // Tap or click near a dot: show the nearest cam.
    G.onGlobeClick(function (p) {
      var alt = G.pointOfView().altitude, lim = Math.max(0.15, Math.min(6, alt * 2.2)), best = null, bd = 1e9;
      var cl = Math.cos(p.lat * Math.PI / 180);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i], dy = a[0] - p.lat, dx = (a[1] - p.lng);
        if (dx > 180) dx -= 360; if (dx < -180) dx += 360; dx *= cl;
        var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = a; }
      }
      if (!best || Math.sqrt(bd) > lim) { card.hidden = true; return; }
      card.innerHTML = '<button class="globe-x" aria-label="Close">×</button>' +
        '<a href="/cam/' + esc(best[3]) + '"><img src="' + esc(best[7] || '') + '" alt="" onerror="this.style.display=\'none\'"></a>' +
        '<b>' + esc(best[4]) + '</b><span>' + esc(best[5] || '') + (best[6] ? ' · ' + esc(best[6]) : '') + '</span>' +
        '<a class="btn" href="/cam/' + esc(best[3]) + '">' + (best[2] ? '▶ Watch live' : '📷 See it now') + '</a>';
      card.hidden = false;
      card.querySelector('.globe-x').onclick = function () { card.hidden = true; lastTouch = performance.now(); };
    });

    // Pause everything when the globe is off screen or the tab is hidden (saves phone batteries).
    function sync() {
      if (!G) return; var on = onScreen && !document.hidden;
      if (on) G.resumeAnimation(); else G.pauseAnimation();
      loopOn(on);
    }
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; sync(); }).observe(box);
    else loopOn(true);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { G.width(el.clientWidth).height(el.clientHeight); }, 150); });
  }

  if (/[?&]globe=now/.test(location.search) || !('IntersectionObserver' in window)) start();
  else new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: '0px' }).observe(sec);
})();
