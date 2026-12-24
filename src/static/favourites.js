// The favourites page: the cams this visitor saved, in the order they were saved. The list lives on the device (localStorage wtc_favs, an array of cam ids);
// names and pictures come from /all.js through find.js (window.WTCFind).
(function () {
  'use strict';
  const F = window.WTCFind, $ = id => document.getElementById(id), grid = $('fv-grid'), say = $('fv-say'), wall = $('fv-wall');
  if (!F || !grid) return;
  const read = () => { try { const a = JSON.parse(localStorage.getItem('wtc_favs') || '[]'); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; } catch (e) { return []; } };
  const write = a => { try { localStorage.setItem('wtc_favs', JSON.stringify(a)); } catch (e) { /* no storage */ } };
  let saved = [];
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S4.2 15.7 2.9 10.9C1.9 7.3 4.2 4.5 7.3 4.5c2 0 3.7 1.1 4.7 2.8 1-1.7 2.7-2.8 4.7-2.8 3.1 0 5.4 2.8 4.4 6.4C19.8 15.7 12 20.3 12 20.3Z"/></svg>';

  const nothing = () => { $('fv-none').hidden = false; $('fv-more').hidden = say.hidden = wall.hidden = true; grid.textContent = ''; };
  function card(r) {
    const s = F.stateOf(r), name = F.esc(F.tidy(r[1]));
    const own = F.ownPage(r), pill = `<span class="pill${{ live: '', photo: ' snap', rest: ' snap rest' }[s[0]]}"><span class="dot"></span>${s[1]}</span>`, text = `<b>${name}</b><span>${F.esc(F.placeOf(r) || F.kindOf(r))}</span>${s[0] === 'rest' ? `<span class="fv-rest">${r[10] & 32 ? 'This one only plays on YouTube.' : r[10] & 64 ? 'This one is only on its owner’s website.' : 'This cam has stopped for now.'}</span>` : ''}`;
    return `<div class="fv">${own ? `<div class="card"><a class="thumb" href="${own.page}" target="_blank" rel="noopener" title="Opens this camera on ${own.name}"><img loading="lazy" src="${own.pic}" alt=""></a><a class="meta" href="/cam/${r[0]}">${text}<span class="outl">${s[0] === 'rest' ? 'Resting' : 'Photo'} on ${own.name} ↗</span></a></div>`
      : `<a class="card" href="/cam/${r[0]}"><div class="thumb">${pill}<img loading="lazy" src="${F.esc(F.picture(r))}"${F.byDay(r)} alt=""></div><div class="meta">${text}</div></a>`}<button type="button" class="fv-heart" data-id="${r[0]}" aria-pressed="true" aria-label="Saved: ${name}">${HEART}</button></div>`;
  }
  // The line under the heading, and the way to see them all together.
  function words() {
    const ids = Array.from(grid.querySelectorAll('.fv-heart[aria-pressed="true"]'), b => b.dataset.id), byId = rows();
    say.textContent = ids.length ? F.many(ids.length, 'cam') + ' saved on this device. Press the heart to take one off the list.' : 'Nothing is saved any more. Press a heart to put a cam back.';
    // The wall shows up to 24 cams at once, in a grid of 4, 6, 9, 12, 16 or 24. Cams that must open on their owner's page never stand there.
    const up = ids.filter(id => { const r = byId.get(id); return !(r[10] & 1) && !F.ownPage(r); }).slice(0, 24), n = [4, 6, 9, 12, 16, 24].find(x => x >= up.length);
    wall.hidden = up.length < 2; wall.href = '/wall#cams=' + up.join(',') + '&n=' + n;
    wall.textContent = up.length < ids.length ? 'Watch ' + up.length + ' of them together on the wall' : 'Watch them together on the wall';
  }
  let map = null;
  const rows = () => map || (map = new Map(window.WTC_ALL.cams.map(r => [r[0], r])));

  function begin() {
    saved = read();
    if (!saved.length) return nothing();
    $('fv-none').hidden = true; say.hidden = false; say.textContent = 'Getting your cams.';
    grid.innerHTML = '<div class="card br-empty"><div class="thumb"></div></div>'.repeat(Math.min(saved.length, 8));
    F.load('all').then(() => {
      const list = saved.map(id => rows().get(id)).filter(Boolean), gone = saved.filter(id => !rows().has(id));   // cams that are gone are left out without a word
      // They stay in wtc_favs (a cam can come back), but the number next to the heart in the header must not count them.
      try { if (gone.length) localStorage.setItem('wtc_gone', JSON.stringify(gone)); else localStorage.removeItem('wtc_gone'); } catch (e) { /* no storage */ }
      window.dispatchEvent(new Event('storage'));
      if (!list.length) return nothing();
      grid.innerHTML = list.map(card).join(''); if (window.WTCDay) window.WTCDay(grid); $('fv-more').hidden = false; words();
    }, () => {
      grid.textContent = '';
      say.innerHTML = (saved.length === 1 ? 'Your saved cam is' : 'Your ' + saved.length + ' saved cams are') + ' safe on this device, but the list of cams did not arrive. <button type="button" class="br-link">Try again</button>';
      say.querySelector('button').onclick = begin;
    });
  }
  // The heart takes a cam off the list. The card stays, a bit lighter, so that a second press puts it back where it was.
  grid.addEventListener('click', e => {
    const b = e.target.closest('.fv-heart'); if (!b) return;
    const id = b.dataset.id, on = b.getAttribute('aria-pressed') !== 'true', a = read(), i = a.indexOf(id);
    if (on && i < 0) { const before = saved.slice(0, saved.indexOf(id)); a.splice(a.reduce((at, x, k) => (before.includes(x) ? k + 1 : at), 0), 0, id); } else if (!on && i >= 0) a.splice(i, 1);
    write(a); b.setAttribute('aria-pressed', String(on)); b.parentElement.classList.toggle('off', !on); words();
  });
  F.pictures(grid, img => { img.style.visibility = 'hidden'; });   // a saved cam stays in the list, also when its picture does not come
  // Back from a cam page, where Save may have been pressed: browsers can show this page again as it was, so make the list anew.
  window.addEventListener('pageshow', e => { if (e.persisted) begin(); });
  begin();
})();
