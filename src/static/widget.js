// The "put a cam on your site" page: find a cam, copy a piece of HTML. /widget#<cam id> opens with that cam chosen (the cam pages link here like that).
// Finding cams is done by find.js (window.WTCFind); resting cams are left out, because there is nothing to show.
(function () {
  'use strict';
  const F = window.WTCFind, $ = id => document.getElementById(id), q = $('wg-q'), list = $('wg-list');
  if (!F || !q) return;
  const out = $('wg-out'), code = $('wg-code'), copy = $('wg-copy'), say = $('wg-say'), x = $('wg-x');
  const SITE = 'https://www.watchthiscam.com', first = list.innerHTML;   // the examples that build.js put in the page
  let looking = false;   // somebody is typing: the list below the field follows

  const row = r => { const s = F.stateOf(r); return `<button type="button" class="fd-row fd-cam" data-id="${r[0]}"><span class="fd-pic"><img src="${F.esc(F.picture(r))}" alt="" width="96" height="54"></span><span class="fd-txt"><b>${F.esc(F.tidy(r[1]))}</b><i><em class="${s[0]}">${s[1]}</em> ${F.esc(F.placeOf(r) || F.kindOf(r))}</i></span><span class="wg-use">Use this</span></button>`; };
  const cam = id => window.WTC_ALL.cams.find(r => r[0] === id);

  function pick(r, quiet) {
    const name = F.esc(F.tidy(r[1])), url = SITE + '/cam/' + r[0];
    code.value = `<iframe src="${SITE}/embed/${r[0]}" style="width:100%;aspect-ratio:16/9.7;border:0" loading="lazy" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="${name}"></iframe>
<p style="font-size:16px"><a href="${url}">${name}</a> on <a href="${SITE}/">Watch This Cam</a></p>`;
    $('wg-name').textContent = F.tidy(r[1]); $('wg-rest').hidden = !(r[10] & 1);
    $('wg-prev').innerHTML = `<iframe src="/embed/${r[0]}" title="${name}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    out.hidden = false; list.innerHTML = ''; q.value = F.tidy(r[1]); x.hidden = false; say.textContent = ''; looking = false;
    history.replaceState(history.state, '', '#' + r[0]);
    if (!quiet) { const h = $('wg-two'); h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  }
  function search() {
    const text = q.value.trim();
    x.hidden = !q.value; looking = !!text;
    if (!text) { list.innerHTML = first; say.textContent = ''; return; }
    if (!window.WTC_ALL) return wait(search);
    const f = F.find(text, true), use = i => !(window.WTC_ALL.cams[i][10] & 1);
    const best = f ? F.top(f, 24).filter(use).slice(0, 8) : [], close = f && best.length < 8 ? f.near.map(x => x[0]).filter(use).slice(0, 8 - best.length) : [];
    const lines = [];
    if (f && f.fixed && !f.missing) lines.push(`Nothing for “${text}”. Showing “${f.fixed}”.`);
    if (f && (f.missing || !best.length) && best.length + close.length) lines.push(F.nothingHere(f.fixed || text, f).join('. '));
    say.textContent = best.length + close.length ? lines.join(' ') : 'No cam fits that. Try a place, or a kind of cam like “beach”.';
    list.innerHTML = best.concat(close).map(i => row(window.WTC_ALL.cams[i])).join('');
  }
  // Gets the lists the first time they are needed, and says so when that takes long or fails.
  let asked = 0;
  function wait(then) {
    const me = ++asked, slow = setTimeout(() => { if (me === asked) say.textContent = 'Getting the list of cams.'; }, 900);
    F.loadAll().then(() => { clearTimeout(slow); if (me === asked) then(); }, () => {
      clearTimeout(slow); if (me !== asked) return;
      say.innerHTML = 'The list of cams did not arrive. <button type="button" class="br-link">Try again</button>'; say.querySelector('button').onclick = () => { say.textContent = ''; wait(then); };
    });
  }
  // The two small lists (pages and towns) make the answers better, so look again when one of them comes in.
  q.addEventListener('focus', () => { F.loadAll().catch(() => {}); ['places', 'towns'].forEach(w => F.load(w).then(() => { if (looking && window.WTC_ALL) search(); }, () => {})); }, { once: true });
  q.addEventListener('focus', () => q.select());
  q.addEventListener('input', search);
  x.addEventListener('click', () => { q.value = ''; search(); q.focus(); });
  list.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; const go = () => { const r = cam(b.dataset.id); if (r) pick(r); }; if (window.WTC_ALL) go(); else wait(go); });
  F.pictures(list, img => { img.style.visibility = 'hidden'; });
  copy.addEventListener('click', () => {
    const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy the code'; }, 2000); };
    const old = () => { code.focus(); code.select(); if (document.execCommand('copy')) done(); };   // for browsers that do not let a page use the clipboard
    if (navigator.clipboard) navigator.clipboard.writeText(code.value).then(done, old); else old();
  });
  code.addEventListener('focus', () => code.select());
  function fromAddress() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* a broken address */ }
    if (!/^[\w-]+$/.test(id)) return;
    const go = () => { const r = cam(id); if (r) pick(r, true); };
    if (window.WTC_ALL) go(); else wait(go);
  }
  window.addEventListener('hashchange', fromAddress);
  fromAddress();
})();
