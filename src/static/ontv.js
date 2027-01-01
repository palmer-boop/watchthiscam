// Watch This Cam: the button "Put it on your TV" and its box, on the wall, on the guides that open the wall, and on the cam pages (cam.js fetches this file at the first press).
// The box shows the steps for the phone or computer in your hand. A web page cannot press "Screen Mirroring" on a phone for you; only Chrome and Edge on a computer let a page do the
// casting itself (Presentation API), so the real "Cast" button shows only there, and only when the browser has found a TV.
(function () {
  if (window.wtcOnTv) return;
  // Our app at Google Cast (cast.google.com/publish). Set it to '' and visitors get the way without it back (Chrome and Edge on a computer).
  var APP = window.wtcCastApp != null ? window.wtcCastApp : '86A9CFFC', NS = 'urn:x-cast:com.watchthiscam.wall', ctx = null, asked = false, now = '', many = 12, waited = false, loud = false, cams = [], early = false, mini;
  var CHANNELS = [['mix', 'A mix'], ['newyear', 'New Year'], ['sun', 'Sunrise and sunset'], ['beach', 'Beaches'], ['animals', 'Animals'], ['ski', 'Snow'], ['surf', 'Surf'], ['city', 'Cities']].filter(function (x) { var d = new Date(); return x[0] !== 'newyear' || d.getMonth() === 11 && d.getDate() > 14 || d.getMonth() === 0 && d.getDate() === 1; });
  var ua = navigator.userAgent, TV = /\bTV\b|SmartTV|Web0S|Tizen|BRAVIA|\bAFT/i.test(ua);
  var MINE = /iPhone|iPod|iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
  var NAMES = { ios: 'iPhone', android: 'Android', pc: 'Laptop' }, box, cast, opt = {}, chosen = MINE;
  // What to do once the picture of the phone or laptop is on the TV
  function last() {
    var go = chosen === 'pc' ? '' : ' Then turn your phone sideways.';
    if (!opt.cast) return 'Come back to this page, turn your phone sideways and make the video full screen.';
    return opt.wall ? '<a class="btn" href="' + opt.wall + '">Open the live wall</a><br>Press <b>Full screen</b> there.' + go : 'Come back to this page and press <b>Full screen</b>.' + go;
  }
  function steps() {
    var L = chosen === 'ios' ? ['Check that your phone and your TV are on the <b>same Wi-Fi</b>.', 'Swipe down from the <b>top right corner</b> of the screen. On an older iPhone with a round button, swipe up from the bottom.', 'Tap <b>Screen Mirroring</b> (two overlapping screens) and pick your TV. If the TV shows a code, type it in.', last()]
      : chosen === 'android' ? ['Check that your phone and your TV are on the <b>same Wi-Fi</b>.', 'Swipe down <b>twice</b> from the top of the screen, to see all the quick buttons.', 'Tap <b>Smart View</b> on a Samsung, or <b>Cast</b> or <b>Screen Cast</b> on other phones, and pick your TV.', last()]
      : ['Check that your laptop and your TV are on the <b>same Wi-Fi</b>.', opt.wall ? '<a class="btn" href="' + opt.wall + '">Open the live wall</a>' : 'Stay on this page.', 'In <b>Chrome</b>, press the three dots at the top right, then <b>Cast, save and share</b>, then <b>Cast</b>, and pick your TV.', 'Press <b>Full screen</b> on the page.'];
    var no = chosen === 'ios' ? 'Your TV is not in the list? This way needs an Apple TV, or a TV with AirPlay.' : chosen === 'android' ? 'Your TV is not in the list? This way needs a TV that can show a phone screen, or a Chromecast.' : 'Your TV is not in the list? This way needs a Chromecast, or a TV with Google Cast. A plain HDMI cable from the laptop to the TV works too.';
    box.querySelector('ol').innerHTML = L.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    box.querySelector('.ot-no').textContent = no;
    [].forEach.call(box.querySelectorAll('[data-d]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.d === chosen)); });
  }
  function make() {
    var css = document.createElement('style');
    css.textContent = '.ot.ot-on{width:min(980px,100vw);max-width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0}.ot-on .ot-c{margin-top:6px}.ot-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:12px 0 4px}.ot-g button{font:inherit;font-size:16px;line-height:1.3;font-weight:600;text-align:left;border:3px solid transparent;border-radius:14px;padding:0 0 8px;background:var(--panel-2,#f1f5fb);color:inherit;overflow:hidden;cursor:pointer}.ot-g img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0b0f17;margin-bottom:6px}.ot-g span{display:block;padding:0 10px}.ot-g [aria-pressed=true]{border-color:var(--blue-2,#1666c9)}.ot-on .ot-in{padding-bottom:0}.ot-b{position:sticky;bottom:0;margin:16px 0 0;padding:12px 0 14px;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px));background:var(--panel,#fff);border-top:1px solid var(--line,#e2e7ef)}.ot-l{font-weight:700;margin:18px 0 0!important}.ot-m{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:900;font:700 18px/1.2 inherit;font-family:inherit;border:0;border-radius:999px;padding:14px 22px;background:var(--blue-2,#1666c9);color:#fff;box-shadow:0 8px 28px rgba(0,0,0,.35);cursor:pointer}.ot-m[hidden]{display:none}.ot-on .ot-a,.ot-on .ot-or,.ot-on .ot-c~*{display:none}.ot{border:0;border-radius:18px;padding:0;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow:auto;color:var(--ink,#18212f);background:var(--panel,#fff);box-shadow:0 20px 60px rgba(0,0,0,.35);font-size:18px;line-height:1.5}.ot::backdrop{background:rgba(12,18,28,.6)}.ot-in{padding:20px 22px 24px}.ot h2{margin:0;font-size:25px;line-height:1.25}.ot-top{display:flex;gap:12px;align-items:center;justify-content:space-between}.ot-x{border:0;background:var(--panel-2,#f1f5fb);color:inherit;width:46px;height:46px;border-radius:50%;font-size:22px;cursor:pointer;flex:none}.ot-d{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}.ot-d[hidden],.ot-d [hidden]{display:none}.ot-d button{font:inherit;font-weight:700;border:1px solid var(--line,#e2e7ef);background:var(--panel-2,#f1f5fb);color:inherit;border-radius:999px;padding:9px 16px;cursor:pointer}.ot-d [aria-pressed=true]{background:var(--blue-2,#1666c9);border-color:var(--blue-2,#1666c9);color:#fff}.ot ol{margin:14px 0 10px;padding-left:26px}.ot li b{white-space:nowrap}.ot li{margin:0 0 12px;padding-left:4px}.ot-no{color:var(--muted,#5d6879);margin:0}@media(max-width:480px){.ot-in{padding:16px 18px 18px}.ot-d button{padding:8px 14px}.ot-a{padding:12px 14px}}.ot-or{font-weight:700;margin:16px 0 0}.ot-a{margin-top:14px;background:var(--panel-2,#f1f5fb);border-radius:14px;padding:14px 16px}.ot-a p{margin:0}.ot-a b.ot-u{display:block;font-size:clamp(18px,5.1vw,26px);line-height:1.3;margin-top:4px;overflow-wrap:anywhere}.ot-c{margin:14px 0 0}.ot-c p{margin:8px 0 0}.ot-w{margin:14px 0 0}.ot-w[hidden]{display:none}';
    document.head.appendChild(css);
    box = document.createElement('dialog'); box.className = 'ot'; box.setAttribute('aria-labelledby', 'ot-h');
    box.innerHTML = '<div class="ot-in"><div class="ot-top"><h2 id="ot-h">Put it on your TV</h2><button type="button" class="ot-x" aria-label="Close">✕</button></div>'
      + '<div class="ot-a"><p>Does your TV have an internet browser? Open it and type:<b class="ot-u"></b></p></div><p class="ot-or">Or send it from here:</p>'
      + '<div class="ot-c" hidden><button type="button" class="btn big">📺 Cast to your TV</button><p role="status"></p><div class="ot-r" hidden><div class="ot-d"><button type="button" data-c="this" hidden>📺 Put this page on the TV</button></div><p class="ot-t">Tap a cam to see it big on the TV. Tap it again to go back to all of them.</p><div class="ot-g"></div><p class="ot-l">How many cams</p><div class="ot-d" role="group" aria-label="How many cams on the TV"><button type="button" data-tv="1">One cam</button><button type="button" data-tv="6">6 cams</button><button type="button" data-tv="12">12 cams</button><button type="button" data-tv="24">24 cams</button></div><p class="ot-l">What to show</p><div class="ot-d">' + CHANNELS.map(function (x) { return '<button type="button" data-c="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div class="ot-d ot-b"><button type="button" data-c="next"></button><button type="button" data-c="sound"></button><button type="button" data-c="stop">■ Stop</button></div></div></div>'
      + '<p class="ot-w" role="status" hidden></p><div class="ot-d" role="group" aria-label="What are you holding?">' + Object.keys(NAMES).map(function (k) { return '<button type="button" data-d="' + k + '">' + NAMES[k] + '</button>'; }).join('') + '</div><ol></ol><p class="ot-no"></p></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button,a');
      if (e.target === box || b && b.className === 'ot-x') return shut();
      if (b && b.tagName === 'A') { shut(); return; }
      if (b && (b.dataset.c || b.dataset.tv)) {
        var k = b.dataset.c; box.querySelector('.ot-c p').textContent = '';
        if (k === 'this') { now = single(opt.hash) ? opt.hash : view(opt.hash); paint(); tell({ hash: now }).catch(function () {}); return; }
        if (k === 'stop') return ctx.endCurrentSession(true);
        if (k === 'sound') { loud = !loud; paint(); tell({ sound: loud }).catch(function () {}); box.querySelector('.ot-c p').textContent = !loud ? '' : many === 1 || single(now || opt.hash || '') ? 'Sound is on, if this cam has any.' : 'Sound is on. Open a cam with OK on the TV remote to hear it, if it has any.'; return; }
        if (b.dataset.tv) { many = +b.dataset.tv; now = view(now || opt.hash); } else if (k !== 'next') now = view(k === 'mix' ? '' : 'mode=' + k);
        paint(); tell(k === 'next' ? { cmd: 'next' } : { hash: now }).catch(function () { box.querySelector('.ot-c p').textContent = 'The TV did not answer. Press Cast again.'; });
        return;
      }
      if (b && b.dataset.o) { tell({ open: b.dataset.o }).catch(function () { box.querySelector('.ot-c p').textContent = 'The TV did not answer. Press Cast again.'; }); return; }
      if (b && b.dataset.d) { chosen = b.dataset.d; steps(); }
      else if (b && b.closest('.ot-c')) start();
    });
    // The page behind must not act on keys pressed in the box
    box.addEventListener('keydown', function (e) { e.stopPropagation(); });
    // Closed while the TV plays: a button stays on the page, to get the remote back. The phone's own wall sleeps on.
    box.addEventListener('close', function () { var on = casting(); if (window.wtcWallRest && !(on && MINE !== 'pc')) window.wtcWallRest(false); if (mini) mini.hidden = !on; });
    mini = document.createElement('button'); mini.type = 'button'; mini.className = 'ot-m'; mini.hidden = true; mini.textContent = '📺 TV remote'; document.body.appendChild(mini);
    mini.addEventListener('click', function () { window.wtcOnTv(opt.hash ? opt : window.wtcWallNow ? window.wtcWallNow() : { hash: 'n=12&rotate=60' }); });
  }
  function casting() { return !!ctx && ctx.getCastState() === 'CONNECTED'; }
  // What the TV says is on it now
  function got(ns, m) {
    try { if (typeof m === 'string') m = JSON.parse(m); } catch (e) { return; }
    if (!m || !Array.isArray(m.cams)) return;
    cams = m.cams; loud = !!m.sound; if (typeof m.hash === 'string' && m.hash) { now = m.hash; if (!single(now)) many = +(/(?:^|&)n=(\d+)/.exec(now) || [0, many])[1]; }
    paint();
  }
  function grid() {
    var g = box.querySelector('.ot-g'), key = cams.map(function (c) { return c.id; }).join();
    if (g._key !== key) {
      g._key = key; g.textContent = '';
      if (cams.length > 1) cams.forEach(function (c) {
        var b = document.createElement('button'), i = new Image(), t = document.createElement('span'), v = /\/vi\/([\w-]{11})\//.exec(c.s || '');
        b.type = 'button'; b.dataset.o = c.id; i.alt = ''; t.textContent = c.n;
        i.onload = i.onerror = function () { if (v && (!i.naturalWidth || i.naturalWidth === 120)) { i.onload = i.onerror = null; i.src = 'https://i.ytimg.com/vi/' + v[1] + '/mqdefault.jpg'; } };
        if (/^(https:\/\/|\/(?!\/))/.test(c.s || '')) i.src = c.s;
        b.appendChild(i); b.appendChild(t); g.appendChild(b);
      });
    }
    cams.forEach(function (c, n) { if (g.children[n]) g.children[n].setAttribute('aria-pressed', String(!!c.o)); });
    box.querySelector('.ot-t').hidden = cams.length < 2;
  }
  function shut() { if (box.close) box.close(); else box.removeAttribute('open'); }
  // Chrome and Edge on a computer: the browser opens the wall by itself and sends it to the TV
  function ready() {
    var c = box.querySelector('.ot-c'); c.hidden = true; cast = null; c.querySelector('p').textContent = '';
    if (APP) return google();
    if (!opt.cast || MINE !== 'pc' || !window.PresentationRequest) return;
    try {
      var r = new PresentationRequest([opt.cast]);
      r.getAvailability().then(function (a) { function show() { if (r === cast) c.hidden = !a.value; } a.onchange = show; show(); }).catch(function () {});
      cast = r;
    } catch (e) {}
  }
  // Google Cast: Chrome on Android phones and on computers. Google's file is fetched only when somebody opens this box.
  function google() {
    if (!/Chrome\//.test(ua) || MINE === 'ios') return;
    if (ctx) return paint();
    if (asked) return; asked = true;
    window.__onGCastApiAvailable = function (ok) {
      if (!ok || !window.cast) return;
      ctx = window.cast.framework.CastContext.getInstance();
      ctx.setOptions({ receiverApplicationId: APP, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
      ctx.addEventListener(window.cast.framework.CastContextEventType.SESSION_STATE_CHANGED, function (e) {
        var on = /^SESSION_(STARTED|RESUMED)$/.test(e.sessionState);
        if (on) { e.session.addMessageListener(NS, got); tell({ ask: 1 }).catch(function () {}); } else if (e.sessionState === 'SESSION_ENDED') { cams = []; now = ''; if (!box.open && window.wtcWallRest) window.wtcWallRest(false); }
        try { if (on) localStorage.setItem('wtc_cast', Date.now()); else if (e.sessionState === 'SESSION_ENDED') localStorage.removeItem('wtc_cast'); } catch (x) {}
        paint();
      });
      ctx.addEventListener(window.cast.framework.CastContextEventType.CAST_STATE_CHANGED, paint); paint();
    };
    var j = document.createElement('script'); j.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1'; document.head.appendChild(j);
  }
  // No Cast button: say why, once the browser has had a moment to look for a TV
  function why() {
    var w = box.querySelector('.ot-w'), t = '';
    if (APP && waited && opt.hash && box.querySelector('.ot-c').hidden) t = MINE === 'ios' ? 'The Cast button does not work on an iPhone or iPad. The steps below do.'
      : !/Chrome\//.test(ua) || /SamsungBrowser|; wv\)|FBAN|FBAV|Instagram|Firefox/.test(ua) ? 'Open this page in Chrome to get a Cast button.'
      : 'Your browser has not found a TV with Google Cast yet. Is this ' + (MINE === 'android' ? 'phone' : 'computer') + ' on the same Wi-Fi as the TV?';
    w.textContent = t; w.hidden = !t;
  }
  function paint() {
    var s = ctx.getCastState(), on = s === 'CONNECTED', c = box.querySelector('.ot-c');
    c.hidden = !on && (s === 'NO_DEVICES_AVAILABLE' || !opt.hash); c.querySelector('.btn.big').hidden = on; c.querySelector('.ot-r').hidden = !on; box.classList.toggle('ot-on', on); mini.hidden = !on || box.open; grid();
    var se = on && ctx.getCurrentSession(), dev = se && se.getCastDevice && se.getCastDevice(); box.querySelector('#ot-h').textContent = !on ? 'Put it on your TV' : 'TV remote' + (dev && dev.friendlyName ? ': ' + dev.friendlyName : '');
    c.querySelector('[data-c=this]').hidden = !on || !opt.hash || !now || (single(opt.hash) ? opt.hash : view(opt.hash)) === now;
    c.querySelector('[data-c=next]').textContent = many === 1 ? '⏭ Next cam' : '⏭ Other cams';
    c.querySelector('[data-c=sound]').textContent = loud ? '🔊 Sound on' : '🔇 Sound off'; c.querySelector('[data-c=sound]').setAttribute('aria-pressed', String(loud));
    [].forEach.call(c.querySelectorAll('[data-tv]'), function (b) { b.setAttribute('aria-pressed', String(+b.dataset.tv === many)); });
    why(); c.querySelector('[data-tv]').parentNode.hidden = c.querySelector('[data-c=next]').hidden = single(now || opt.hash || '');
  }
  // The same cams, as many together as was chosen. A cam page sends one cam: there is nothing to put beside it.
  // On a TV the wall opens one cam full size for 30 seconds, goes back to all of them, then opens the next (or keeps the time that was chosen on the wall).
  function view(h) { var z = (/(?:^|&)zoom=([1-9]\d*)/.exec(h) || [0, 30])[1]; h = h.replace(/(^|&)(n|rotate|zoom)=\d+/g, '').replace(/^&/, ''); return (h ? h + '&' : '') + 'n=' + many + '&rotate=60' + (many > 1 ? '&zoom=' + z : ''); }
  function single(h) { return /^cams=[^,&]+(&|$)/.test(h); }
  // The page on the TV may still be opening: try again for a few seconds
  function first(n) { return tell({ hash: now }).catch(function (e) { if (n < 2 || ctx.getCastState() !== 'CONNECTED') throw e; return new Promise(function (r) { setTimeout(r, 900); }).then(function () { return first(n - 1); }); }); }
  function tell(m) { var s = ctx && ctx.getCurrentSession(); return s ? s.sendMessage(NS, m) : Promise.reject(); }
  function start() {
    if (APP) {
      var q = box.querySelector('.ot-c p'); q.textContent = '';
      return ctx.requestSession().then(function () { now = opt.hash; loud = false; many = single(now) ? 12 : +(/(?:^|&)n=(\d+)/.exec(now) || [0, 12])[1]; if (!single(now)) now = view(now); return first(8); }).then(function () { q.textContent = 'It is on your TV. You can use your phone for other things now.'; paint(); }, function (e) { if (e !== 'cancel') q.textContent = ctx.getCastState() === 'CONNECTED' ? 'The TV did not answer. Press one of the buttons below.' : 'That did not work. Try once more, or use the steps below.'; });
    }
    var p = box.querySelector('.ot-c p');
    p.textContent = 'Pick your TV in the list your browser shows.';
    try { cast.start().then(function () { p.textContent = 'It is on its way to your TV. Keep this computer on.'; }, function (e) { p.textContent = e && e.name === 'NotAllowedError' ? '' : 'That did not work. Try the steps below.'; }); } catch (e) { p.textContent = 'That did not work. Try the steps below.'; }
  }
  // o: wall = address of the wall to open first, cast = full address to send to the TV, type = the short address to type on the TV
  window.wtcOnTv = function (o) {
    if (!box) make();
    opt = o || {}; chosen = MINE; steps(); ready(); why(); if (APP && !waited) setTimeout(function () { waited = true; why(); }, 5000);
    var a = box.querySelector('.ot-a'); a.hidden = box.querySelector('.ot-or').hidden = !opt.type; a.querySelector('.ot-u').textContent = opt.type || '';
    if (window.wtcWallRest) window.wtcWallRest(true);
    if (mini) mini.hidden = true; if (casting()) tell({ ask: 1 }).catch(function () {});
    if (box.showModal) { if (!box.open) box.showModal(); } else box.setAttribute('open', '');
    box.scrollTop = 0;
  };
  // Look for TVs as soon as the page has settled, so that the Cast button is there when the box opens. On other pages only while something of ours is on a TV.
  function soon() { if (early) return; early = true; if (!APP || TV || MINE === 'ios' || !/Chrome\//.test(ua) || /SamsungBrowser|; wv\)/.test(ua)) return; if (!box) make(); opt = opt || {}; google(); }
  var was = 0; try { was = +localStorage.getItem('wtc_cast') || 0; } catch (e) {}
  if (document.querySelector('[data-ontv]') || Date.now() - was < 432e5) { if (document.readyState === 'complete') setTimeout(soon, 1200); else window.addEventListener('load', function () { setTimeout(soon, 1200); }); }
  [].forEach.call(document.querySelectorAll('[data-ontv]'), function (b) {
    if (TV) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      if (window.wtcWallNow) return window.wtcOnTv(window.wtcWallNow());
      var w = b.getAttribute('data-ontv'); window.wtcOnTv({ wall: w, cast: location.origin + w + '&screen=1', hash: /mode=\w+/.exec(w)[0] + '&n=12&rotate=60', type: b.getAttribute('data-type') });
    });
  });
})();
