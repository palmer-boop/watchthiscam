// The browse page: every cam, with filters that live in the address, so a filtered page can be shared and the Back button works.
//   /browse?q=harbour+ireland&kind=beach&country=ireland&show=video|photo&day=1&sort=new|az      (the old /browse#beach still works)
//   The list pages also lead here with ?theme=bridges in the place of a kind, and with ?region=bavaria or ?state=california in the place of a country.
// build.js puts 48 real cards in the page and sorts them by daylight, so there is something good to look at at once. This script takes over when
// /all.js is there: it filters, sorts and adds cards while you scroll. Words, finding and daylight come from find.js (window.WTCFind).
(function () {
  'use strict';
  const F = window.WTCFind, $ = id => document.getElementById(id), grid = $('br-grid');
  if (!grid) return;
  if (!F) return window.BR_BACK('Some of our cams');   // without the search there is only the page as it was built
  const PAGE = 48;          // cards added at a time
  const BY_ITSELF = 5;      // how many times more cards come by themselves; then the button asks, so that the bottom of the page can be reached
  const h1 = $('br-h'), resting = $('br-rest'), say = $('br-say'), title = document.title, clear = $('br-clear'), note = $('br-note'), more = $('br-more'), count = $('br-count'), end = $('br-end');
  const kinds = $('br-kinds'), country = $('br-country'), show = $('br-show'), sort = $('br-sort'), day = $('br-day');
  const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');   // the same as in build.js
  const KIND = {};          // kind of place -> its name on the chip
  kinds.querySelectorAll('[data-kind]').forEach(a => { if (a.dataset.kind) KIND[a.dataset.kind] = a.textContent; });
  // "417 beach cams": how each kind is said in the heading.
  const SAID = { harbour: 'harbour', wildlife: 'animal', ski: 'snow', transport: 'plane and train', traffic: 'road', other: 'other' };

  // ---- The filters and the address ----
  function read() {
    const p = new URLSearchParams(location.search);
    let hash = '';
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* a broken address */ }
    const s = { q: (p.get('q') || '').trim().slice(0, 120), kind: p.get('kind') || hash, country: slug(p.get('country') || ''), show: p.get('show') || '', day: p.get('day') === '1', sort: p.get('sort') || '' };
    if (!KIND[s.kind]) s.kind = '';
    if (s.country && !country.querySelector('option[value="' + s.country + '"]')) s.country = '';
    if (!/^(video|photo)$/.test(s.show)) s.show = '';
    if (!/^(new|az)$/.test(s.sort)) s.sort = '';
    s.theme = s.kind ? '' : slug(p.get('theme') || '');
    s.area = ['region', 'state'].filter(x => p.get(x)).map(x => x + '=' + slug(p.get(x)))[0] || '';   // 'region=bavaria', the same as in the address
    if (s.area) s.country = '';
    return s;
  }
  function address(s) {
    const p = new URLSearchParams();
    if (s.q) p.set('q', s.q); if (s.kind) p.set('kind', s.kind); if (s.country) p.set('country', s.country);
    if (s.theme) p.set('theme', s.theme); if (s.area) p.set(...s.area.split('='));
    if (s.show) p.set('show', s.show); if (s.day) p.set('day', '1'); if (s.sort) p.set('sort', s.sort);
    return '/browse' + (p.toString() ? '?' + p : '');
  }

  let S = read();           // the filters as they are now
  let A = null;             // window.WTC_ALL, when it is there
  // Coming back to this page: how many cards there were, how far down, and the moment that was "now" (daylight must sort the same way again).
  let kept = (history.state && history.state.br) || null;
  let now = window.BR_NOW || Date.now();
  let items = [];           // what the grid holds: { i: row, km } for a cam, { title } for a line of text between cams
  let drawn = 0, cards = 0, total = 0, asleep = 0, left = BY_ITSELF, missing = 0, busy = false;

  // ---- Themes, regions and US states ----
  const SETS = {};          // 'theme=bridges', 'region=bavaria', 'state=california' -> { name, said: 'bridge', at: 'in Bavaria', has: the ids of its cams }, null when there is no such thing
  const set = k => SETS[k] || {}, theme = () => set('theme=' + S.theme), area = () => set(S.area);
  // A theme is a small file of its own, which only comes when somebody asks for that theme.
  function getTheme(t) {
    const k = 'theme=' + t;
    return !t || k in SETS ? Promise.resolve() : fetch('/theme/' + t + '.json').then(r => (r.ok ? r.json() : r.status === 404 ? null : Promise.reject(new Error(r.status)))).then(x => { SETS[k] = x && { name: x.name, said: x.said, at: x.at, has: new Set(x.ids) }; });
  }
  // The regions are in the list of cams; the state is the last word but one of an address in the USA ("Malibu, California, USA"), or it is in the short list of exceptions.
  function getArea(k) {
    if (!k || k in SETS) return;
    const id = k.split('=')[1], g = /^region/.test(k) && (A.rgs || []).find(x => x[0] === id), stateOf = (r, i) => A.sts && i in A.sts ? A.sts[i] : (/([^,]+), USA$/.exec(A.pls[r[11]] || '') || ['', ''])[1].trim();
    const l = g ? g[2].map(i => A.cams[i]) : /^state/.test(k) ? A.cams.filter((r, i) => slug(stateOf(r, i)) === id) : [], name = g ? g[1] : l.length ? stateOf(l[0], A.cams.indexOf(l[0])) : '';
    SETS[k] = l.length ? { name, at: g && g[3] || 'in ' + name, has: new Set(l.map(r => r[0])) } : null;
  }
  // A theme, region or state that we do not have is left out, like any other filter with a wrong word in it.
  function known() { getArea(S.area); if (S.area && !SETS[S.area]) S.area = ''; if (S.theme && !SETS['theme=' + S.theme]) S.theme = ''; }

  // ---- What fits ----
  const landOf = r => (r[2] >= 0 ? lands[r[2]] : '');
  let lands = [];           // country number -> how it is written in the address
  const isKind = (r, k) => (r[3] >= 0 && A.cats[r[3]][0] === k) || (k === 'surf' && !!(r[10] & 16));   // a beach that is a surf spot is a surf cam too
  function passes(r, s, skip) {
    if ((s.theme && skip !== 'kind' && !SETS['theme=' + s.theme].has.has(r[0])) || (s.area && skip !== 'country' && !SETS[s.area].has.has(r[0]))) return false;
    return (skip === 'kind' || !s.kind || isKind(r, s.kind)) && (skip === 'country' || !s.country || landOf(r) === s.country)
      && (skip === 'show' || !s.show || (r[4] === 2) === (s.show === 'photo')) && (skip === 'day' || !s.day || (light(r) === true && !(r[10] & 1)));
  }
  let light = () => null;
  let abc = null;           // all rows by name, made once
  function ordered(rows, s) {
    if (s.sort === 'az') {
      // Signs in front of a name do not count, and names that start with a number come after the letters.
      if (!abc) { const c = new Intl.Collator('en', { numeric: true }), num = s => (/^\d/.test(s) ? 1 : 0); abc = new Map(A.cams.map((r, i) => [i, F.plain(r[1])]).sort((a, b) => num(a[1]) - num(b[1]) || c.compare(a[1], b[1])).map((x, n) => [x[0], n])); }
      return [[null, rows.slice().sort((a, b) => abc.get(a) - abc.get(b))]];
    }
    const awake = rows.filter(i => !(A.cams[i][10] & 1)), off = rows.filter(i => A.cams[i][10] & 1), rest = [off.some(i => A.cams[i][10] & 96) ? 'Not playing here: stopped for now, or only shown by their owner' : 'Resting: these cams have stopped for now', off];
    if (s.sort === 'new') return [['New in the last 30 days', awake.filter(i => A.cams[i][10] & 2)], ['Here for longer', awake.filter(i => !(A.cams[i][10] & 2))], rest];
    return [['In daylight now', awake.filter(i => light(A.cams[i]) === true)], ['Dark there now, or we cannot tell', awake.filter(i => light(A.cams[i]) !== true)], rest];
  }

  // Every cam that has to do with the question: all of them when nothing was asked, none when it is only signs or an emoji.
  const about = (s, found) => (found ? found.main : s.q ? [] : A.cams.map((r, i) => i));
  // A number of cams is the number that is awake. The resting ones come last in the list, and beside the heading they get a number of their own.
  const awake = rows => rows.filter(i => !(A.cams[i][10] & 1)).length;
  // The list for the filters s. Gives { n, up, near, also, items, found }: n = how many cams fit, up = how many of those are awake, near = the ones close to a town, also = how many may fit too.
  function work(s) {
    const found = s.q ? F.find(s.q) : null, out = [], fits = i => passes(A.cams[i], s);
    const main = about(s, found).filter(fits);
    // Santa Claus Village comes before every other Santa, and an eruption before all quiet volcanoes, also when it is dark there.
    const first = found && !s.sort ? main.filter(i => found.all.first.includes(i)) : [], others = first.length ? main.filter(i => !first.includes(i)) : main;
    const parts = [['', first]].concat(ordered(F.ordered(found, others), s)).filter(p => p[1].length), titled = parts.length > 1 && main.length > 16;
    // The first title would only repeat what the page already says, so it is left out unless it says something new.
    parts.forEach(([title, rows], k) => { if (titled && title && (k || s.sort === 'new')) out.push({ title }); rows.forEach(i => out.push({ i })); });
    const near = found ? found.near.filter(x => fits(x[0])).slice(0, 96) : [], close = near.filter(x => F.isClose(found, x)), also = found ? found.more.filter(fits) : [];
    const put = (title, rows) => { if (title && rows.length) out.push({ title }); rows.forEach(x => out.push({ i: x[0], km: x[1] })); };
    put(found && found.main.length ? F.closeTo(found) : '', close);   // for a town without cams of its own the heading of the page says it
    put(close.length ? 'Further away' : '', near.slice(close.length));
    if (also.length) { if (main.length || near.length) out.push({ title: 'These may fit too' }); ordered(F.ordered(found, also), s).forEach(p => p[1].forEach(i => out.push({ i }))); }
    return { n: main.length, up: awake(main), near, also: also.length, items: out, found };
  }

  // ---- Words ----
  const the = () => { const o = country.querySelector('option[value="' + S.country + '"]'); return o ? o.dataset.in || o.dataset.name : S.country; };
  function sentence(n, q) {
    const kind = S.kind ? (SAID[S.kind] || S.kind) + ' ' : S.theme && theme().said ? theme().said + ' ' : '', where = (S.theme && theme().at ? ' ' + theme().at : '') + (S.area ? ' ' + area().at : S.country ? ' in ' + the() : '');
    return (S.q || S.kind || S.theme || S.country || S.area || S.show || S.day ? '' : 'All ') + (n ? n.toLocaleString('en') : 'No') + ' ' + kind + (n === 1 ? 'cam' : 'cams') + where
      + (S.show === 'video' ? ' with live video' : S.show === 'photo' ? ' with photos that refresh' : '') + (S.day ? (where || S.show ? ',' : '') + ' in daylight now' : '') + (q ? ' for “' + q + '”' : '');
  }
  // Two pages can have one name (New York is a state and a city, Georgia a country and a state): then it says which is which.
  const pageLink = (p, i, all) => `<a class="br-link" href="${F.esc(p[1])}">${F.esc(F.tidy(p[0]))}${all.some(q => q !== p && q[0] === p[0]) ? ' (' + F.typeOf(p).replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase()) + ')' : ''}${p[2] ? ` <span>${F.many(p[2], 'cam')}</span>` : ''}</a>`;

  // Black pictures look like something broken. When it is night at all the places that were found, that is said above them, with a way to cams of that kind in daylight.
  function night(w) {
    const rows = w.items.filter(x => !x.title).slice(0, w.n || w.near.length).map(x => A.cams[x.i]).filter(r => !(r[10] & 1));
    if (!rows.length || rows.some(r => light(r) === true)) return '';
    const kind = Object.keys(KIND).find(k => rows.filter(r => r[3] >= 0 && A.cats[r[3]][0] === k).length * 2 > rows.length) || '', said = kind && (SAID[kind] || kind) + ' ';
    return `It is dark there now${rows.every(r => light(r) === false) ? '' : ', or we cannot tell'}. <a class="br-link" href="/browse?${kind && 'kind=' + kind + '&amp;'}day=1">See ${said}cams in daylight now</a>`;
  }

  // Heading, messages, filters and counts for the result w.
  function words(w) {
    const f = w.found, said = f && f.fixed || S.q, pg = S.q ? F.pages(said, 5) : [], any = w.items.length, lines = [], on = [S.q, S.kind, S.theme, S.country, S.area, S.show, S.day].filter(Boolean).length;
    const filtered = on > (S.q ? 1 : 0), town = f && f.town && (f.missing || w.near.length) ? F.nothingHere(said, f) : null, story = !!pg.fits && !w.n && !town && !filtered;   // story: no cam, but a page that is about this ("fireworks")
    if (f && f.only > 0) lines.push(`Only ${F.many(f.only, 'cam')} for “${F.esc(S.q)}”, so this is “${F.esc(said)}”.`); else
    if (f && f.fixed && !f.missing) lines.push(`Nothing for “${F.esc(S.q)}”, so this is “${F.esc(said)}”.`);
    if (f && f.missing) { h1.textContent = town[0]; lines.push(F.esc(filtered ? sentence(w.up || w.n, f.asked) + '.' : town[1])); }
    else if (w.n) h1.textContent = sentence(w.up || w.n, said);
    else if (filtered && f && f.main.length + f.near.length) {   // there are cams for this, but the filters leave them out
      h1.textContent = sentence(0, said);
      if (w.near.length && !f.main.length) lines.push('These are the closest ones that fit your filters.');
    } else if (town) { h1.textContent = town[0]; lines.push(F.esc(town[1])); }
    else {
      h1.textContent = story ? (pg.fits > 1 && pg.length > 1 ? 'These pages are' : 'This page is') + ' about “' + S.q + '”' : any ? 'Nothing is called “' + S.q + '”' : on > 1 ? 'Nothing fits all your filters' : 'Nothing found' + (S.q ? ' for “' + S.q + '”' : '');
      if (any) lines.push(story ? 'These cams may fit too.' : 'This may be what you are looking for.');
      else if (f && f.guess) lines.push(`Did you mean <button type="button" class="br-link" data-q="${F.esc(f.guess)}">${F.esc(f.guess)}</button>?`);
      else if (S.q && !pg.length && on === 1) lines.push('Check the spelling, or try a country, a town or a kind of place, like “beach” or “Norway”.');
    }
    const unsure = S.day && !w.n ? about(S, f).filter(i => passes(A.cams[i], S, 'day') && light(A.cams[i]) === null).length : 0;
    if (unsure) lines.push(`For ${F.many(unsure, 'cam')} we cannot tell if it is light there now.`);
    if (!S.day) lines.push(night(w));
    let html = lines.join('') ? '<p>' + lines.join(' ') + '</p>' : '';
    if (!w.n && filtered) html += without();
    if (pg.length) html += `<p class="br-links${story ? ' br-story' : ''}">${story ? '' : `<span>${any ? 'See also:' : 'Try:'}</span> `}${(story ? pg.slice(0, pg.fits) : pg).map(pageLink).join(' ')}</p>`;
    note.innerHTML = html;
    resting.textContent = !w.n || w.up === w.n || f && f.missing ? '' : w.up ? 'and ' + (w.n - w.up).toLocaleString('en') + ' not playing' : 'not playing for now';
    document.title = plainPage() ? title : h1.textContent + ' | Watch This Cam';
    clear.hidden = !on; clear.textContent = on > 1 ? 'Clear all filters' : S.q ? 'Clear the search' : 'Show all cams';

    // The filters show what is chosen, and how many cams each choice would give. Kinds that would give nothing are left out.
    const pool = about(S, f), byLand = new Map(), byKind = {};
    pool.forEach(i => { const r = A.cams[i], n = r[10] & 1 ? 0 : 1; if (passes(r, S, 'country')) { byLand.set(landOf(r), (byLand.get(landOf(r)) || 0) + n); if (S.area && passes(r, S)) byLand.set(S.area, (byLand.get(S.area) || 0) + n); } if (passes(r, S, 'kind')) for (const k in KIND) if (isKind(r, k)) byKind[k] = (byKind[k] || 0) + 1; });
    kinds.querySelectorAll('[data-kind]').forEach(a => {
      const k = a.dataset.kind;
      a.hidden = !!k && k !== S.kind && !byKind[k];
    });
    kinds.hidden = !S.kind && !S.theme && Object.keys(byKind).length < 2;
    extra();
    country.querySelectorAll('option').forEach(o => { if (o.value) { const n = byLand.get(o.value) || 0; o.textContent = o.dataset.name + (n ? ' (' + n.toLocaleString('en') + ')' : ''); o.disabled = !byLand.has(o.value) && o.value !== (S.area || S.country); } });
    chosen();
  }
  // A region or state gets a line of its own in the list of countries, and a theme its own word beside the kinds, but only while it is the filter.
  function extra() {
    const o = country.querySelector('[data-area]'), a = kinds.querySelector('[data-theme]');
    if (o) o.remove(); if (a) a.remove();
    if (S.area && area().name) { const n = new Option(area().name, S.area); n.dataset.area = ''; n.dataset.name = area().name; country.firstElementChild.after(n); }
    if (S.theme && theme().name) kinds.firstElementChild.insertAdjacentHTML('afterend', `<a class="chip" href="/theme/${S.theme}" data-theme="${S.theme}">${F.esc(theme().name)}</a>`);
  }
  // The filters show what the address asks for. Also while the list is still on its way.
  function chosen() {
    kinds.querySelectorAll('[data-kind], [data-theme]').forEach(a => { const on = a.dataset.theme ? a.dataset.theme === S.theme : a.dataset.kind === S.kind && !S.theme; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const chip = kinds.querySelector('.on');
    if (chip && kinds.scrollWidth > kinds.clientWidth) kinds.scrollLeft = chip.offsetLeft - (kinds.clientWidth - chip.offsetWidth) / 2;
    country.value = S.area && area().name ? S.area : S.country; show.value = S.show; sort.value = S.sort; day.setAttribute('aria-checked', String(S.day));
    [country, show, sort].forEach(snug);
  }
  // A closed list is as wide as its longest line. This makes it as wide as the line that is chosen.
  const pen = document.createElement('canvas').getContext('2d');
  function snug(e) {
    e.classList.toggle('on', !!e.value); e.style.width = '';
    if (!e.value) return;
    const c = getComputedStyle(e);
    pen.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
    e.style.width = Math.ceil(pen.measureText(e.options[e.selectedIndex].text).width + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + 6) + 'px';
  }
  if (document.fonts) document.fonts.ready.then(() => [country, show, sort].forEach(snug));
  // Nothing fits the question and the filters together. What would be there without one of them?
  function without() {
    const names = { kind: S.kind && '“' + KIND[S.kind] + '”', theme: S.theme && '“' + theme().name + '”', country: S.country && the(), area: S.area && area().name, show: S.show && (S.show === 'video' ? '“Live video”' : '“Photos”'), day: S.day && '“Daylight now”', q: S.q && '“' + S.q + '”' };
    const on = Object.keys(names).filter(k => names[k]);
    if (on.length < 2) return '';
    const list = on.map(k => { const s = Object.assign({}, S, { [k]: k === 'day' ? false : '' }), w = work(s); return [k, w.up || w.n || (k === 'q' ? 0 : w.near.length + w.also)]; }).filter(x => x[1]);
    return list.length ? '<p class="br-links">' + list.map(([k, n]) => `<button type="button" class="br-link" data-drop="${k}">Without ${F.esc(names[k])} <span>${F.many(n, 'cam')}</span></button>`).join(' ') + '</p>' : '';
  }

  // ---- Cards ----
  // The same card as in build.js (bcard), word for word. The cams close to a town also say how far away they are.
  const PILL = { live: '', photo: ' snap', rest: ' snap rest' };
  function card(it) {
    const r = A.cams[it.i], s = F.stateOf(r), own = F.ownPage(r);
    const pill = `<span class="pill${PILL[s[0]]}"><span class="dot"></span>${s[1]}</span>`, text = `<b>${F.esc(F.tidy(r[1]))}</b><span>${F.esc(F.placeOf(r) || F.kindOf(r))}</span>${it.km == null ? '' : `<span>${F.distance(it.km)}</span>`}`;
    if (own) return `<div class="card"><a class="thumb" href="${own.page}" target="_blank" rel="noopener" title="Opens this camera on ${own.name}"><img loading="lazy" src="${own.pic}" alt=""></a><a class="meta" href="/cam/${r[0]}">${text}<span class="outl">${s[0] === 'rest' ? 'Resting' : 'Photo'} on ${own.name} ↗</span></a></div>`;
    return `<a class="card" href="/cam/${r[0]}"><div class="thumb">${pill}<img loading="lazy" src="${F.esc(F.picture(r))}"${F.byDay(r)} alt=""></div><div class="meta">${text}</div></a>`;
  }
  // Adds n more cards (and the titles that come before them).
  function add(n) {
    let html = '';
    while (n > 0 && drawn < items.length) { const it = items[drawn++]; if (it.title) html += `<h2 class="br-t">${F.esc(it.title)}</h2>`; else { html += card(it); n--; cards++; } }
    grid.insertAdjacentHTML('beforeend', html);
    if (window.WTCDay) window.WTCDay(grid);
    foot();
  }
  function foot() {
    const rest = total - cards, up = total - asleep;
    more.hidden = !rest; count.hidden = !cards || total < PAGE;
    more.textContent = 'Show ' + Math.min(PAGE, rest) + ' more';
    count.textContent = cards < up ? cards.toLocaleString('en') + ' of ' + up.toLocaleString('en') + ' cams' : 'That is all ' + up.toLocaleString('en') + ' of them' + (asleep ? ', and ' + asleep.toLocaleString('en') + ' not playing' : '');
    if (io) { io.unobserve(end); io.observe(end); }   // look again: the end of the page may still be in sight
  }

  // Shows the list for the filters in S, n cards long. keep = leave the cards that are already there, and put the rest after them.
  function draw(n, keep) {
    known();
    const w = work(S);
    items = w.items; words(w);
    total = items.filter(it => !it.title).length; asleep = items.filter(it => !it.title && A.cams[it.i][10] & 1).length; drawn = cards = missing = 0; left = BY_ITSELF;
    if (keep) {
      const there = new Set(Array.from(grid.querySelectorAll('a.card, .card .meta[href]'), a => a.getAttribute('href').replace(/^.*\//, '').replace(/\.html$/, '')));
      items = items.filter(it => it.title || !there.has(A.cams[it.i][0])); cards = there.size; add(n - cards);
    } else {
      grid.textContent = ''; add(n);
      if (total === asleep && cards === total) good();
    }
  }
  // An empty page is no use to anybody, nor one with only resting cams: some that are good to watch now.
  function good() {
    const list = A.cams.map((r, i) => i).filter(i => !(A.cams[i][10] & 1) && light(A.cams[i]) === true).slice(0, 8);
    grid.insertAdjacentHTML('beforeend', '<h2 class="br-t">Good to watch now</h2>' + list.map(i => card({ i })).join(''));
  }

  // ---- Changing the filters ----
  function change(to, over) {
    const same = address(Object.assign({}, S, to)) === address(S);   // asking the same thing again is no new step for the Back button
    S = Object.assign({}, S, to);
    keepPlace(); kept = null;
    history[over || same ? 'replaceState' : 'pushState']({}, '', address(S));
    field(); chosen();
    if (!A || busy) { if (busy) waiting(); else begin(); return; }   // it is drawn with these filters when the list comes
    if (Date.now() - now > 18e5) { now = Date.now(); light = F.daylight(now); }   // the page has been open for more than half an hour: the sun has moved
    draw(PAGE); say.textContent = h1.textContent;
    const top = h1.getBoundingClientRect().top + window.scrollY - 90;
    if (window.scrollY > top) window.scrollTo(0, Math.max(0, top));
  }
  const field = () => F.fill(document.querySelector('.top input[name="q"]'), S.q);
  // Remember where we are in the history entry we are leaving.
  function keepPlace() { try { history.replaceState(Object.assign({}, history.state, { br: { n: cards, y: Math.round(window.scrollY), now } }), ''); } catch (e) { /* too many changes in a row: Safari stops after 100 */ } }

  // Pressing the chip that is on already changes nothing. The one of a theme is always on: there is only one when a theme is chosen.
  kinds.addEventListener('click', e => { const a = e.target.closest('[data-kind], [data-theme]'); if (!a || !A || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); if (!a.dataset.theme && (a.dataset.kind !== S.kind || S.theme)) change({ kind: a.dataset.kind, theme: '' }); });
  country.addEventListener('change', () => { if (country.value !== S.area) change({ country: country.value, area: '' }); });
  show.addEventListener('change', () => change({ show: show.value }));
  sort.addEventListener('change', () => change({ sort: sort.value }));
  day.addEventListener('click', () => change({ day: !S.day }));
  clear.addEventListener('click', () => { change({ q: '', kind: '', theme: '', country: '', area: '', show: '', day: false }); h1.focus({ preventScroll: true }); });
  note.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) change({ q: b.dataset.q });   // "Did you mean docks?"
    else if (b.dataset.drop) change({ [b.dataset.drop]: b.dataset.drop === 'day' ? false : '' }); else begin();   // "Without Norway", or "Try again"
    h1.focus({ preventScroll: true });
  });
  // Enter in the search field of the header: answer here, without loading a page.
  document.addEventListener('wtc:search', e => {
    if (!A) return;
    e.preventDefault();
    const to = { q: e.detail.q, kind: '', theme: '', country: '', area: '', show: '', day: false, sort: '' };   // a new question is about all the cams
    // The search on phones is a step in the history. With the same question again we go back to the page under it, instead of having that page twice.
    if (e.detail.over && address(to) === address(S)) history.back(); else change(to, e.detail.over);
    h1.focus({ preventScroll: true });
  });
  document.addEventListener('wtc:searching', e => { if (e.detail) keepPlace(); });   // the search on phones is a step in the history of its own, so remember our place before it opens
  more.addEventListener('click', () => {
    const at = cards; left = BY_ITSELF; add(PAGE);
    const next = grid.querySelectorAll('.card')[at]; if (next) next.focus({ preventScroll: true });   // the keyboard goes on from the first new card
  });
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(e => { if (e[e.length - 1].isIntersecting && A && left > 0 && cards < total) { left--; add(PAGE); } }, { rootMargin: '900px' }) : null;
  // A picture that does not come usually means that the cam is gone, so its card goes too. Not in the answer to a question (somebody may be looking for that very cam),
  // and not when many pictures stay away: then it is the connection, not the cams.
  F.pictures(grid, img => { const c = img.closest('.card'); if (c && !S.q && ++missing < 12) c.style.display = 'none'; else img.style.visibility = 'hidden'; });

  // ---- Start, and coming back ----
  const plainPage = () => !S.q && !S.kind && !S.theme && !S.country && !S.area && !S.show && !S.day && !S.sort;
  // While we wait for the list, the 48 cards in the page are not what was asked for, so they are empty boxes. (The small script in the page, which also makes BR_BACK, does this first.)
  function waiting() {
    if (plainPage()) return;
    grid.setAttribute('aria-busy', 'true'); grid.classList.add('br-wait');
    h1.textContent = S.q ? 'Looking for “' + S.q + '”' : 'Finding the cams'; resting.textContent = '';
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function begin() {
    field(); chosen(); waiting(); busy = true;
    const slow = setTimeout(() => { if (!plainPage()) note.innerHTML = '<p>Getting the list of cams. This takes a little longer on a slow connection.</p>'; }, 1200);
    // The two small lists make the answer to a question better, but we do not wait long for them.
    const small = Promise.all(['places', 'towns'].map(x => F.load(x).catch(() => {})));
    Promise.all([F.load('all'), getTheme(S.theme)]).then(([all]) => (S.q ? Promise.race([small, wait(1500)]).then(() => all) : all)).then(all => {
      clearTimeout(slow); busy = false;
      if (S.theme && !('theme=' + S.theme in SETS)) return begin();   // Back was pressed while we waited, to another theme
      A = all; lands = A.cos.map(slug); light = F.daylight(now);
      const back = kept && kept.n, fresh = plainPage() && !back, dark = fresh && grid.querySelector('.card[data-dark]');
      // The cards in the page that are in daylight are the first ones of the list, so they stay as they are. The others make room for more daylight,
      // unless somebody is looking at them already: then they stay too, and the rest of the list comes after them.
      if (dark && !(window.scrollY > 0 && dark.getBoundingClientRect().top < window.innerHeight)) grid.querySelectorAll('.card[data-dark]').forEach(c => c.remove());
      draw(back ? Math.max(PAGE, kept.n) : PAGE, fresh);
      window.BR_BACK();
      if (back) { history.scrollRestoration = 'manual'; window.scrollTo(0, kept.y); setTimeout(() => { history.scrollRestoration = 'auto'; }, 500); }
    }, () => {
      clearTimeout(slow); busy = false;
      window.BR_BACK(plainPage() ? '' : 'The list of cams did not arrive');
      note.innerHTML = '<p>' + (plainPage() ? 'The full list of cams did not arrive, so these are only a few of them. ' : 'Here are some good cams instead. ') + '<button type="button" class="br-link">Try again</button></p>';
      more.hidden = count.hidden = true;
    });
  }
  window.addEventListener('popstate', () => {
    const s = read(), same = address(s) === address(S), st = history.state && history.state.br;
    if (same) return;   // only the search on the phone was closed
    S = s; field(); chosen();
    if (!A || (S.theme && !('theme=' + S.theme in SETS))) { kept = st; if (busy) waiting(); else begin(); return; }
    draw(st ? Math.max(PAGE, st.n) : PAGE); say.textContent = h1.textContent;
    if (st) requestAnimationFrame(() => window.scrollTo(0, st.y));
  });
  window.addEventListener('hashchange', () => { const s = read(); if (A && s.kind !== S.kind) { S = s; field(); draw(PAGE); } });
  grid.addEventListener('click', keepPlace); window.addEventListener('pagehide', keepPlace);
  begin();
})();
