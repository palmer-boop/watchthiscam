// The world map page (/map): every cam whose spot we know, as a dot you can press.
//
// How it fits together
//   build.js writes map.html: the bar with the search box and the filters, the empty map box, and below it a list of countries, which is also
//     the plan B when the map cannot open.
//   /all.js is the list of every cam (window.WTC_ALL; build.js explains its rows). /places.js lists the countries, states and towns with a page.
//   MapLibre GL JS draws the map. The map itself is OpenFreeMap's "positron" style in our own colours (see ourLook).
//
// The address always says what you are looking at, so a copied link shows the same thing and the Back button works:
//   /map#5.2/51.4/-1.2&show=video&day=1&kind=beach&night=1&cam=<id>     zoom/latitude/longitude, the filters, the open card
//   /map#country=portugal    /map#state=california    /map#region=bavaria    /map#city=lisbon   opens there, with the list of its cams
//   /map#cam=<id>                                                        opens at that cam
(() => {
  'use strict';

  const LIB = ['https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/', 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/']; // the second is asked when the first fails
  const JS_HASH = 'sha384-SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj'; // both places hand out the very same files
  const CSS_HASH = 'sha384-MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V';
  const STYLE = 'https://tiles.openfreemap.org/styles/positron';
  const TILES = 'openmaptiles'; // what that style calls its map tiles
  const MAX_ZOOM = 17;

  const RED = '#e8344a', AMBER = '#f5b301', INK = '#18212f'; // live video, photo cam, text: the site's own colours

  const $ = id => document.getElementById(id);
  const box = $('mv-box'), panel = $('mv-panel'), noteBox = $('mv-note'), field = $('mv-q'), sug = $('mv-sug');
  if (!box) return;

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const num = n => n.toLocaleString('en');
  const camsWord = n => num(n) + (n === 1 ? ' cam' : ' cams');

  const phone = matchMedia('(max-width: 719px)'); // the same width as in 30-map.css
  const flat = matchMedia('(max-height: 560px), (min-width: 720px) and (max-width: 1023px) and (max-height: 900px)'); // a phone on its side or a small window; also as in 30-map.css
  const low = matchMedia('(max-height: 740px)'); // most laptops: a card that stands up would not fit above its dot, so it lies down
  const hovers = matchMedia('(hover: hover) and (pointer: fine)').matches;

  let map = null, dots = null; // the MapLibre map, and its source with our cams in it
  const regionNames = {}; // region address to its name
  let cams = [], towns = []; // every awake cam, best first as in the file, and the places that hold several cams on one point
  let resting = []; // cams that have stopped for now: they keep their page, but are not on the map
  let failed = false; // the list of cams did not come
  const bareTowns = JSON.parse($('mv-app').dataset.towns || '[]').map(([name, lat, lon]) => ({ name, lat, lon })); // well-known towns with no cam on the map yet
  let shown = []; // the cams on the map right now, after the filters
  let list = null, card = null; // the open list and the cam of the open card, or null
  const state = { video: false, day: false, kind: '', night: false }; // the filters and the night shade

  // --------------------------------------------------------------------------------------------------------------------------------- the sun

  // Where the sun is straight overhead (NOAA's short formula, good to a fraction of a degree; the globe on the home page uses the same one).
  function overhead(d) {
    const day = (d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5, g = 2 * Math.PI / 365 * day;
    const tilt = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
      - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const late = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    return { tilt, lon: -(d.getUTCHours() * 60 + d.getUTCMinutes() + late - 720) / 4 };
  }
  // How high the sun stands at a spot, in degrees.
  function sunHeight(c, sun) {
    const a = c.lat * Math.PI / 180, h = (c.lon - sun.lon) * Math.PI / 180;
    return Math.asin(Math.sin(a) * Math.sin(sun.tilt) + Math.cos(a) * Math.cos(sun.tilt) * Math.cos(h)) * 180 / Math.PI;
  }
  const RISE = -0.83; // the air bends the light: the top of the sun still shows when it stands this far below the horizon

  // The clock and the light at a cam, in plain words: "8:42pm there, night".
  function timeThere(c) {
    const now = new Date(), high = sunHeight(c, overhead(now)), soon = sunHeight(c, overhead(new Date(+now + 6e5)));
    const light = high > 6 ? 'daylight' : high < -6 ? 'night' : soon > high ? 'the sun is coming up' : 'the sun is going down';
    let clock = '';
    if (c.tz) {
      try {
        clock = now.toLocaleTimeString('en-GB', { timeZone: c.tz, hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?([ap])m/i, (m, x) => x.toLowerCase() + 'm');
      } catch (e) { /* a time zone this browser does not know: then we only say day or night */ }
    }
    return { dark: high < -6, text: clock ? clock + ' there, ' + light : light[0].toUpperCase() + light.slice(1) + ' there now' };
  }

  // ----------------------------------------------------------------------------------------------------------------------- distances and boxes

  function km(a, b) {
    const r = Math.PI / 180, h = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2;
    return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const away = d => (d < 1 ? 'less than 1' : d < 10 ? d.toFixed(1).replace('.0', '') : num(Math.round(d))) + ' km away';
  // From a point to a cam, in words. Where we only know the town of one of the two, we say no more than that.
  function howFar(from, c) {
    const d = km(from, c), town = c.spot === 2 && c.place.includes(', ') ? towns[c.town].name : '';
    if (c.spot === 1 && from.spot === 1) return away(d);
    return town && d < 2 ? town : (town ? town + ', about ' : 'About ') + num(Math.max(1, Math.round(d))) + ' km away';
  }
  const nearCopy = (lon, to) => lon + 360 * Math.round((to - lon) / 360); // the map repeats sideways: the copy of a spot that is closest to "to"
  const middle = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

  // The box that holds all these spots: [[west, south], [east, north]]. It may cross the line where the date changes (Fiji, New Zealand).
  function boxOf(spots) {
    const around = middle(spots.map(s => s.lon)), lons = spots.map(s => nearCopy(s.lon, around)), lats = spots.map(s => s.lat);
    return [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]];
  }

  // A country's cams without the small groups far from the rest (Hawaii when you ask for the USA). Cams in neighbouring squares of 4 degrees make
  // a group. We start with the biggest one and keep adding the group that needs the least extra room for each of its cams, until nine in ten are in.
  function mainPart(spots) {
    const around = middle(spots.map(s => s.lon)), squares = new Map(), groups = [], seen = new Set();
    for (const s of spots) {
      const key = Math.floor(s.lat / 4) + '/' + Math.floor(nearCopy(s.lon, around) / 4);
      if (squares.has(key)) squares.get(key).push(s); else squares.set(key, [s]);
    }
    for (const first of squares.keys()) {
      if (seen.has(first)) continue;
      const group = [], todo = [first];
      seen.add(first);
      while (todo.length) {
        const key = todo.pop(), [y, x] = key.split('/').map(Number);
        group.push(...squares.get(key));
        for (let up = -1; up < 2; up++) for (let side = -1; side < 2; side++) {
          const next = (y + up) + '/' + (x + side);
          if (squares.has(next) && !seen.has(next)) { seen.add(next); todo.push(next); }
        }
      }
      groups.push(group);
    }
    const size = some => { const b = boxOf(some); return b[1][0] - b[0][0] + 1.5 * (b[1][1] - b[0][1]); };
    groups.sort((a, b) => b.length - a.length);
    let kept = groups.shift();
    while (kept.length < spots.length * 0.9) {
      const now = size(kept), cost = g => (size(kept.concat(g)) - now) / g.length;
      groups.sort((a, b) => cost(a) - cost(b));
      kept = kept.concat(groups.shift());
    }
    return kept;
  }

  // ------------------------------------------------------------------------------------------------------------------- the cams, from /all.js

  const slug = s => String(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // the rule build.js uses to turn names into addresses

  function script(src) {
    return new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => { s.remove(); bad(new Error(src)); };
      document.head.appendChild(s);
    });
  }

  // Answers true when the cams are there, false when the list did not come.
  async function loadCams() {
    try { if (!window.WTC_ALL) await script('/all.js'); } catch (e) { return false; }
    const all = window.WTC_ALL;
    if (!all || !all.cams || !all.cams.length) return false;
    // Many cams share a place, so take each place apart once. "Portland, Maine, USA" is in the state maine, and its town page may be called
    // portland or portland-maine.
    const nowhere = { name: '', slug: '', state: '', towns: [] }, countries = all.cos.map(name => ({ name, slug: slug(name) }));
    const places = all.pls.map(name => {
      const p = name.split(', '), usa = p.length > 1 && p[p.length - 1] === 'USA';
      return { name, state: usa ? slug(p[p.length - 2]) : '', towns: p.map((part, n) => slug(p.slice(0, n + 1).join(' '))) };
    });
    (all.rgs || []).forEach(([key, name, rows]) => { regionNames[key] = name; for (const n of rows) if (all.cams[n]) (all.cams[n].in = all.cams[n].in || []).push(key); });
    const cam = (r, i) => {
      const place = places[r[11]] || nowhere, country = countries[r[2]] || nowhere, kind = all.cats[r[3]] || ['', ''];
      return {
        i, id: r[0], name: r[1], place: place.name || country.name, townSlugs: place.towns, state: place.state, country: country.slug, kind: kind[0], kindName: kind[1],
        video: r[4] !== 2, youtube: r[4] === 0, pic: r[5], lat: r[6], lon: r[7], spot: r[8], town: -1, tz: all.tzs[r[9]] || '', ownDay: r[10] & 8, away: r[10] & 96, out: all.own && all.own.c[r[0]] ? all.own.n[all.own.c[r[0]][0]][0] : '', regions: r.in || [], // spot: 1 the camera's own, 2 only its town or area, 0 unknown
      };
    };
    cams = all.cams.filter(r => !(r[10] & 1)).map((r, i) => Object.assign(cam(r, i), { surf: !!(r[10] & 16) })); // surf: a beach or another kind that is a surf spot too, as on the page of the surf cams
    resting = all.cams.filter(r => r[10] & 1).map(cam);
    // Where we only know the town, the build scatters its cams a little. Put them back on one point: they then open together as one list
    // instead of pretending to be street corners.
    const byPlace = new Map();
    for (const c of cams) if (c.spot === 2) {
      const near = byPlace.get(c.place) || [], town = near.find(t => km(t.cams[0], c) < 12);
      if (town) town.cams.push(c); else near.push({ name: c.place.split(', ')[0], cams: [c] });
      byPlace.set(c.place, near);
    }
    towns = [].concat(...byPlace.values());
    towns.forEach((t, n) => {
      const mean = what => t.cams.reduce((sum, c) => sum + c[what], 0) / t.cams.length;
      t.lat = mean('lat'); t.lon = mean('lon');
      for (const c of t.cams) { c.town = n; c.lat = t.lat; c.lon = t.lon; }
    });
    return true;
  }

  // The cams of a country, a state or a town, by the name in its page address ("portugal", "california", "lisbon").
  function camsOf(type, name, from = cams) {
    if (type === 'region') return from.filter(c => c.regions.includes(name));
    if (type !== 'city') return from.filter(c => c[type] === name);
    // The build knows at least the town of every cam on a town page. A cam without any spot is from somewhere else: "New York" is also a whole state.
    const some = from.filter(c => c.spot && c.townSlugs.includes(name)), centre = some.find(c => c.spot === 2);
    return centre ? some.filter(c => km(centre, c) < 60) : some;
  }

  // ---------------------------------------------------------------------------------------------------------------------------- the filters

  function applyFilters() {
    const sun = overhead(new Date()), count = { all: 0, video: 0, day: 0 }, kinds = {};
    shown = [];
    for (const c of cams) {
      if (!c.spot) continue;
      const day = sunHeight(c, sun) > RISE, kindOk = !state.kind || c.kind === state.kind || (state.kind === 'surf' && c.surf), videoOk = !state.video || c.video, dayOk = !state.day || day;
      if (kindOk) count.all++;
      if (kindOk && dayOk && c.video) count.video++;
      if (kindOk && videoOk && day) count.day++;
      if (videoOk && dayOk) for (const k of c.surf ? [c.kind, 'surf'] : [c.kind]) kinds[k] = (kinds[k] || 0) + 1;
      if (videoOk && dayOk && kindOk) shown.push(c);
    }
    showFilters(count, kinds);
    if (dots) dots.setData(points(shown));
    if (cams.length && !shown.length) note('No cams match right now.', 'Show all cams', () => { setDay(false); change({ video: false, kind: '' }); }, 'filters');
    else if (noteAbout === 'filters') note('');
    countView();
    if (list) showList();
  }

  // Every button and every kind says how many cams you see when you choose it.
  function showFilters(count, kinds) {
    const button = (id, on, n) => {
      $(id).classList.toggle('on', on); $(id).setAttribute('aria-pressed', String(on));
      const el = $(id).querySelector('.n');
      el.textContent = cams.length ? num(n) : '';
      el.style.minWidth = el.offsetWidth + 'px'; // it never gets narrower than it was, so that no button moves away from under the pointer
    };
    button('mv-all', !state.video && !state.day, count.all);
    button('mv-video', state.video, count.video);
    button('mv-day', state.day, count.day);
    for (const o of $('mv-kind').options) {
      if (!o.value || !cams.length) continue;
      if (!o.dataset.name) o.dataset.name = o.textContent;
      o.textContent = o.dataset.name + ' (' + num(kinds[o.value] || 0) + ')';
    }
    $('mv-kind').value = state.kind; $('mv-kind').classList.toggle('on', !!state.kind);
  }

  // What MapLibre needs to know about each cam: its number, live video or not, exact spot or not, and which town it stands for (or a number of its own).
  const points = some => ({
    type: 'FeatureCollection',
    features: some.map(c => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [c.lon, c.lat] }, properties: { i: c.i, v: c.video ? 1 : 0, x: c.spot === 1 ? 1 : 0, g: c.town >= 0 ? c.town : -1 - c.i } })),
  });

  function inView() {
    const b = map.getBounds(), west = b.getWest(), wide = b.getEast() - west, south = b.getSouth(), north = b.getNorth();
    return shown.filter(c => c.lat >= south && c.lat <= north && ((c.lon - west) % 360 + 360) % 360 <= wide);
  }
  function countView() {
    if (!map) return;
    const n = cams.length ? inView().length : 0, b = $('mv-inview');
    b.hidden = failed; b.disabled = !n;
    b.querySelector('span').textContent = !cams.length ? 'Loading the cams' : n ? camsWord(n) + ' in view' : 'No cams in view';
  }

  // ---------------------------------------------------------------------------------------------------------------------------- the address

  // The visitor counter listens in on history.pushState and replaceState and would count every nudge of the map as a new page. These are the browser's own.
  const pushState = History.prototype.pushState, replaceState = History.prototype.replaceState;
  let saveSoon = 0, skipPop = false;

  function readAddress() {
    const a = {};
    for (const part of location.hash.slice(1).split('&')) {
      const view = part.match(/^(\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/), eq = part.indexOf('=');
      if (view) a.view = { zoom: Math.min(MAX_ZOOM, +view[1]), center: [Math.max(-180, Math.min(180, +view[3])), Math.max(-84, Math.min(84, +view[2]))] };
      else if (eq > 0) try { a[part.slice(0, eq)] = decodeURIComponent(part.slice(eq + 1)); } catch (e) { /* half an address: leave that bit out */ }
    }
    a.placeType = ['city', 'region', 'state', 'country'].find(type => a[type]);
    return a;
  }

  // step: '' keeps the same step in the browser's history; 'card', 'list' or 'jump' adds one, so that Back undoes it.
  function save(step) {
    if (!map) return;
    clearTimeout(saveSoon);
    const zoom = map.getZoom(), centre = map.getCenter().wrap(), digits = zoom < 5 ? 1 : zoom < 9 ? 2 : zoom < 13 ? 3 : 4;
    const bits = [zoom.toFixed(2).replace(/\.?0+$/, '') + '/' + centre.lat.toFixed(digits) + '/' + centre.lng.toFixed(digits)];
    if (state.video) bits.push('show=video');
    if (state.day) bits.push('day=1');
    if (state.kind) bits.push('kind=' + state.kind);
    if (state.night) bits.push('night=1');
    if (list && list.address) bits.push(list.address);
    if (card) bits.push('cam=' + encodeURIComponent(card.id));
    const mark = { mv: step || (history.state && history.state.mv) || '' };
    try { (step ? pushState : replaceState).call(history, mark, '', location.pathname + location.search + '#' + bits.join('&')); } catch (e) { /* Safari refuses more than 100 changes in 30 seconds */ }
  }

  // Closing something that added a step takes that step back out, so nobody has to press Back twice.
  function undo(step) {
    if (history.state && history.state.mv === step) { skipPop = true; history.back(); } else save();
  }
  addEventListener('popstate', () => {
    if (!map || !cams.length) return;
    if (skipPop) { skipPop = false; save(); return; }
    const a = readAddress();
    if (!Object.keys(a).some(k => a[k])) return; // a link to a heading further down the page is not for us
    readFilters(a); if (a.view) map.jumpTo(a.view);
    go(a);
  });
  function readFilters(a) {
    const known = [...$('mv-kind').options].some(o => o.value === a.kind);
    Object.assign(state, { video: a.show === 'video', day: a.day === '1', kind: known ? a.kind : '', night: a.night === '1' });
  }

  // Show what an address asks for. (Its filters and its view come first: when the page opens they are there long before the list of cams, and the
  // visitor may have changed them by the time it arrives.)
  function go(a) {
    closeCard(true);
    if (!a.placeType && a.list !== 'view') closeList(true);
    applyFilters(); drawNight();
    if (a.placeType) openPlace(a.placeType, a[a.placeType], { stay: !!a.view, quiet: true });
    else if (a.list === 'view') openView({ quiet: true });
    if (!a.cam) return;
    const c = cams.find(x => x.id === a.cam), asleep = resting.find(x => x.id === a.cam);
    if (c && c.spot) return openCard(c, { fly: !a.view, quiet: true });
    note(asleep ? (asleep.away ? `That cam only plays on ${asleep.away & 64 ? 'its owner\'s own website' : 'YouTube'}, so it is not on the map.` : 'That cam is resting at the moment, so it is not on the map.') : c ? 'We do not know where that cam is, so it is not on the map yet.' : 'That cam is not on the map right now.',
      c || asleep ? 'Open its page' : '', () => { location.href = camPage(c || asleep); });
  }

  // --------------------------------------------------------------------------------------------------------------------------------- the map

  function canDraw() {
    try {
      const el = document.createElement('canvas'), gl = el.getContext('webgl2') || el.getContext('webgl');
      if (!gl) return false;
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext(); // phones allow only a few of these at a time
      return true;
    } catch (e) { return false; }
  }

  function library() {
    const load = (base, file, hash) => new Promise((ok, bad) => {
      const el = document.createElement(file.endsWith('.css') ? 'link' : 'script');
      if (el.tagName === 'LINK') { el.rel = 'stylesheet'; el.href = base + file; } else el.src = base + file;
      el.integrity = hash; el.crossOrigin = 'anonymous';
      el.onload = ok; el.onerror = () => { el.remove(); bad(new Error(base + file)); };
      document.head.appendChild(el);
    });
    const get = (file, hash) => load(LIB[0], file, hash).catch(() => load(LIB[1], file, hash));
    return Promise.all([get('maplibre-gl.css', CSS_HASH), get('maplibre-gl.js', JS_HASH)]);
  }

  async function mapStyle() {
    const get = async () => { const r = await fetch(STYLE); if (!r.ok) throw new Error('map style ' + r.status); return r.json(); };
    return ourLook(await get().catch(get)); // one more try before giving up
  }

  // "Positron" is OpenFreeMap's calmest style, so our dots stand out best on it, but it is all grey. Give it the site's warm white land and a pale
  // blue sea, English names, and names big enough to read. Road numbers and little symbols go: they look like dots.
  function ourLook(style) {
    const fills = { park: '#e9eedd', water: '#c9dfee', landcover_wood: '#e2ead4', landuse_residential: '#f1ece0', building: '#ece6d9' };
    const bigger = size => {
      if (typeof size === 'number') return Math.max(16, size);
      if (!Array.isArray(size) || size[0] !== 'interpolate') return 16;
      return size.map((v, i) => i > 3 && i % 2 === 0 && typeof v === 'number' ? Math.max(16, v) : v); // ["interpolate", how, ["zoom"], zoom, size, zoom, size, ...]
    };
    const name = ['let', 'name', ['to-string', ['coalesce', ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]],
      ['match', ['var', 'name'], ['Derry/Londonderry', 'Londonderry/Derry'], 'Derry', 'County Londonderry', 'County Derry', ['var', 'name']]]; // on this site it is Derry
    style.layers = style.layers.filter(l => !/shield|^airport$|highway-name-path|waterway_line_label|railway_(service|transit)/.test(l.id));
    for (const l of style.layers) {
      const paint = l.paint = l.paint || {}, layout = l.layout = l.layout || {}, from = l['source-layer'];
      if (l.type === 'background') paint['background-color'] = '#faf7ef';
      if (l.type === 'fill' && fills[l.id]) paint['fill-color'] = fills[l.id];
      if (l.id === 'waterway') paint['line-color'] = '#b5d2e6';
      if (l.type === 'line' && from === 'boundary') paint['line-color'] = '#aab0bf';
      if (l.type !== 'symbol') continue;
      layout['text-field'] = name;
      layout['text-size'] = bigger(layout['text-size']);
      layout['text-anchor'] = 'center';
      delete layout['text-offset']; delete layout['icon-image'];
      paint['text-color'] = from === 'water_name' ? '#44719c' : from === 'place' ? '#3a4557' : '#5d6879';
      paint['text-halo-color'] = from === 'water_name' ? '#c9dfee' : '#fffdf8';
      paint['text-halo-width'] = 1.6;
    }
    delete style.sprite;
    return style;
  }

  // Where to start: the whole world on a wide screen; on a phone the visitor's own side of it, guessed from their clock and not from where they are.
  function startView(a) {
    if (a.view) return a.view;
    const some = a.placeType ? camsOf(a.placeType, a[a.placeType]).filter(c => c.spot) : [];
    if (some.length) return { bounds: boxOf(mainPart(some)), fitBoundsOptions: { padding: room(), maxZoom: closest(a.placeType, some) } };
    const one = a.cam && cams.find(c => c.id === a.cam && c.spot);
    if (one) return { center: [one.lon, one.lat], zoom: one.spot === 1 ? 12 : 10 };
    const wide = box.clientWidth, ownSide = Math.max(-100, Math.min(140, -new Date().getTimezoneOffset() / 4));
    return { center: [wide < 900 ? ownSide : 8, 28], zoom: Math.max(0.9, Math.min(2.6, Math.log2(wide / 512))) };
  }

  function makeMap(style, a) {
    map = new maplibregl.Map(Object.assign({
      container: 'mv-map', style, maxZoom: MAX_ZOOM, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0,
      attributionControl: false, // the credit is on the page itself (class mv-credit), at a size people can read
      fadeDuration: 120, refreshExpiredTiles: false, validateStyle: false,
      pixelRatio: Math.min(devicePixelRatio || 1, 2), // sharper than this only makes a phone hot
      locale: { 'Map.Title': 'Map of webcams. The arrow keys move it, plus and minus zoom, Enter lists the cams in view.' },
    }, startView(a)));
    map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
    window.WTC_MAP = map; // a handle for testing in the browser console

    // When not one map tile comes, show the plan B. A slow network gives no error, so it does not end up here.
    let tiles = 0;
    map.on('data', e => { if (e.sourceId === TILES && e.tile) tiles++; });
    map.on('error', e => { if (e.sourceId === TILES && !tiles) setTimeout(() => { if (!tiles) planB('The map did not load this time.', true); }, 4000); });

    map.on('styleimagemissing', e => { const image = drawDot(e.id); if (image && !map.hasImage(e.id)) map.addImage(e.id, image, { pixelRatio: SHARP }); });
    map.once('style.load', () => { addDots(); $('mv-load').hidden = true; $('mv-tools').hidden = false; drawNight(); countView(); });
    map.on('moveend', () => {
      clearTimeout(saveSoon); saveSoon = setTimeout(save, 250);
      countView();
      if (popup) seat(card, map.project(popup.getLngLat()), map.getZoom()); // it changes to the other side of its dot when that keeps more of it in sight
      if (list && list.address === 'list=view') showList();
    });
    map.on('resize', () => {
      if (!card) return;
      map.stop();
      if (popup) popup.setLngLat(popup.getLngLat()); // or it still stands where it was in the old window
      keepInSight(card);
    });
    map.on('zoomstart', () => box.classList.add('is-zooming'));
    map.on('idle', () => { box.classList.remove('is-zooming'); showPeeks(); });
    map.on('click', press);
    if (hovers) { map.on('mousemove', hover); map.getCanvas().addEventListener('mouseleave', () => hover(null)); }
    map.getCanvas().addEventListener('keydown', e => { if (e.key === 'Enter' && shown.length) { e.preventDefault(); openView({}); panel.focus({ preventScroll: true }); } });
  }

  // ------------------------------------------------------------------------------------------------------------------------ the dots and groups

  function addDots() {
    map.addSource('cams', {
      type: 'geojson', data: points(shown), maxzoom: MAX_ZOOM + 1, cluster: true, clusterMaxZoom: MAX_ZOOM, clusterRadius: 48,
      // Kept for every group: how many are live video, how many have an exact spot, and the lowest and highest town number (the same = all one town).
      clusterProperties: { v: ['+', ['get', 'v']], x: ['+', ['get', 'x']], lo: ['min', ['get', 'g']], hi: ['max', ['get', 'g']] },
    });
    const many = ['get', 'point_count'], live = ['get', 'v'], exact = ['get', 'x'];
    const share = ['case', ['==', live, 0], 0, ['==', live, many], 8, ['max', 1, ['min', 7, ['round', ['/', ['*', 8, live], many]]]]]; // in eighths, but never "none" or "all" when that is not true
    map.addLayer({
      id: 'cams', type: 'symbol', source: 'cams',
      layout: {
        'icon-image': ['case', ['has', 'point_count'], ['concat', 'group-', many, '-', share, '-', ['min', 1, exact]], ['concat', 'dot-', live, '-', exact]],
        'icon-allow-overlap': true, // the names on the map make room for our dots, not the other way round
        'icon-padding': 1,
        'symbol-sort-key': ['coalesce', many, 1], // the biggest groups on top
      },
    });
    dots = map.getSource('cams');
  }

  // Every dot and every group circle is a small picture, drawn here once, when the map first asks for it. Its name says what to draw:
  //   dot-<1 live video, 0 photo>-<1 exact spot, 0 only the area>        group-<how many cams>-<how much of it is live video, in eighths>-<1 or 0, as above>
  // The number is part of the picture. That way the dots do not have to wait for the map's letters, and they are there first on a slow network.
  const SHARP = 2; // drawn at double size, for sharp edges on phones
  const easel = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); // one for all; the option keeps it where its pixels are quick to fetch
  function drawDot(name) {
    const [what, a, b, c] = name.split('-'), group = what === 'group', pale = (group ? c : b) === '0';
    if (!group && what !== 'dot') return null;
    const r = !group ? (hovers ? 7.5 : 9) : a < 10 ? 17 : a < 100 ? 21 : a < 1000 ? 26 : 32, size = 2 * Math.ceil(r + 5);
    const g = easel;
    g.canvas.width = g.canvas.height = size * SHARP; // this also wipes it clean
    g.scale(SHARP, SHARP); g.translate(size / 2, size / 2);
    const disc = (radius, colour) => { g.beginPath(); g.arc(0, 0, radius, 0, 2 * Math.PI); g.fillStyle = colour; g.fill(); };
    const ring = (radius, width, colour, from, to) => { g.beginPath(); g.arc(0, 0, radius, from * 2 * Math.PI, to * 2 * Math.PI); g.lineWidth = width; g.strokeStyle = colour; g.stroke(); };
    g.shadowColor = 'rgba(24,33,47,.38)'; g.shadowBlur = 3 * SHARP; g.shadowOffsetY = SHARP;
    disc(r + 1.5, '#fff');
    g.shadowColor = 'transparent';
    const live = pale ? '#f29aa5' : RED, photo = pale ? '#fbd674' : AMBER;
    if (!group) {
      disc(r, a === '1' ? live : photo);
      if (pale) ring(r - 1, 2, a === '1' ? RED : '#e0a100', 0, 1); // so that a pale dot still shows on the pale land
    } else {
      const width = r > 25 ? 5.5 : 4.5, top = -0.25, turn = top + b / 8; // red from the top clockwise for the live part, amber for the rest
      if (b > 0) ring(r - width / 2, width, live, top, turn);
      if (b < 8) ring(r - width / 2, width, photo, turn, top + 1);
      g.font = `700 ${r > 25 ? 17 : 16}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillStyle = INK;
      const text = num(+a), m = g.measureText(text);
      g.fillText(text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
    return g.getImageData(0, 0, size * SHARP, size * SHARP);
  }

  // The dark half of the world, as one soft picture over the map: nothing where the sun is up, darkest where it stands 16 degrees below the horizon,
  // and the twilight in between.
  function drawNight() {
    $('mv-night').classList.toggle('on', state.night); $('mv-night').setAttribute('aria-pressed', String(state.night));
    if (!map || !dots) return;
    if (map.getLayer('night')) { map.removeLayer('night'); map.removeSource('night'); }
    if (!state.night) return;
    const n = 360; // about one dot for every degree. Never 256 or 512: MapLibre expects smaller copies of such a picture, does not make them, and paints it black
    const el = document.createElement('canvas'), g = el.getContext('2d');
    el.width = el.height = n;
    const picture = g.createImageData(n, n), px = picture.data, sun = overhead(new Date()), east = [];
    for (let x = 0; x < n; x++) east.push(Math.cos((((x + 0.5) / n) * 360 - 180 - sun.lon) * Math.PI / 180));
    for (let y = 0, p = 0; y < n; y++) {
      const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / n))); // the rows are spaced the way the map stretches the world
      const up = Math.sin(lat) * Math.sin(sun.tilt), side = Math.cos(lat) * Math.cos(sun.tilt);
      for (let x = 0; x < n; x++, p += 4) {
        const t = Math.max(0, Math.min(1, (0.02 - up - side * east[x]) / 0.3));
        px[p] = 27; px[p + 1] = 38; px[p + 2] = 82; px[p + 3] = 107 * t * t * (3 - 2 * t);
      }
    }
    g.putImageData(picture, 0, 0);
    const edge = 85.0511287798066, names = map.getStyle().layers.find(l => l.type === 'symbol'); // it lies under the names and the dots
    map.addSource('night', { type: 'canvas', canvas: el, animate: false, coordinates: [[-180, edge], [180, edge], [180, -edge], [-180, -edge]] });
    map.addLayer({ id: 'night', type: 'raster', source: 'night', paint: { 'raster-fade-duration': 0 } }, names && names.id);
  }

  // -------------------------------------------------------------------------------------------------------------------- pressing and pointing

  // The dot or group closest to a point on the screen, if one is near enough.
  function dotAt(point, slack) {
    if (!dots) return null;
    let best = null, least = Infinity;
    const lng = map.unproject(point).lng;
    for (const f of map.queryRenderedFeatures([[point.x - slack, point.y - slack], [point.x + slack, point.y + slack]], { layers: ['cams'] })) {
      const [lon, lat] = f.geometry.coordinates, at = map.project([nearCopy(lon, lng), lat]), d = Math.hypot(at.x - point.x, at.y - point.y);
      if (d < least) { least = d; best = f; }
    }
    return best;
  }
  const townOf = p => p.cluster && p.lo === p.hi && p.lo >= 0 ? towns[p.lo] : null; // a group that is all one town, or nothing

  async function press(e) {
    const f = dotAt(e.point, hovers ? 4 : 18);
    closeTip();
    if (!f) return pressEmpty();
    const p = f.properties, town = townOf(p);
    if (!p.cluster) return openCard(cams[p.i]);
    if (town) return openSpot(town.name, shown.filter(c => c.town === p.lo), true);
    let splits, leaves;
    try { [splits, leaves] = await Promise.all([dots.getClusterExpansionZoom(p.cluster_id), dots.getClusterLeaves(p.cluster_id, p.point_count, 0)]); } catch (err) { return; } // the filters changed in the meantime
    const some = leaves.map(x => cams[x.properties.i]);
    if (splits > MAX_ZOOM) return openSpot('Cams at this spot', some); // several cams on one mast: no zoom ever pulls them apart
    // Zoom until the group fills the free part of the map, and at least one step.
    const [[w, s], [e2, n]] = boxOf(some.map(c => ({ lat: c.lat, lon: nearCopy(c.lon, e.lngLat.lng) }))), a = map.project([w, n]), b = map.project([e2, s]);
    const fit = map.cameraForBounds([[w, s], [e2, n]], { padding: room(), maxZoom: 15 });
    map.easeTo({ center: map.unproject([(a.x + b.x) / 2, (a.y + b.y) / 2]), offset: aim(), zoom: Math.max(fit ? fit.zoom : 0, map.getZoom() + 1), duration: 700 });
  }
  function pressEmpty() {
    if (card) closeCard();
    else if (list && phone.matches) { if (list.low === false) { list.low = true; showList(); } else closeList(); }
  }

  let tip = null, tipFor = '', tipWait = 0;
  function closeTip() {
    cancelAnimationFrame(tipWait);
    if (tip) tip.remove();
    for (const [, small] of peeks) small.getElement().classList.remove('is-under');
    tip = null; tipFor = '';
  }
  function hover(e) {
    if (!e) return closeTip();
    cancelAnimationFrame(tipWait);
    tipWait = requestAnimationFrame(() => {
      const peek = e.originalEvent.target.closest('.mv-peek'), f = peek ? null : dotAt(e.point, 3), town = f && townOf(f.properties);
      const c = peek ? cams[peek.dataset.cam] : f && !f.properties.cluster ? cams[f.properties.i] : null;
      map.getCanvas().style.cursor = f ? 'pointer' : '';
      const key = town ? 'town' + f.properties.lo : c && c !== card ? 'cam' + c.i : '';
      if (key === tipFor) return;
      closeTip();
      if (!key) return;
      const at = town || c;
      tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, focusAfterOpen: false, className: 'mv-pop mv-tip', maxWidth: 'none', offset: town ? 26 : 14 })
        .setLngLat([nearCopy(at.lon, e.lngLat.lng), at.lat])
        .setHTML(town ? `<p><b>${esc(town.name)}</b>, ${camsWord(f.properties.point_count)}</p>` : `${picture(c)}<p><b>${esc(c.name)}</b></p>`).addTo(map);
      if (peeks.has(c)) peeks.get(c).getElement().classList.add('is-under'); // its small picture makes way for this bigger one
      tipFor = key;
    });
  }

  // ------------------------------------------------------------------------------------------------------------------------ pictures on the map

  // Close in, where only a few dots are left, a dot shows its picture without being asked, as long as that covers nothing else.
  // Not for people who told their browser to save data. Screen readers get the same cams from the list, so for them these are left out.
  const peeks = new Map(); // cam -> its picture on the map (a MapLibre marker)
  const thrifty = navigator.connection && navigator.connection.saveData;
  function showPeeks() {
    const wanted = dots && !thrifty && map.getZoom() >= 8 ? roomForPeeks() : new Set();
    for (const [c, marker] of peeks) if (!wanted.has(c)) { marker.remove(); peeks.delete(c); }
    for (const c of wanted) {
      if (peeks.has(c)) continue;
      const el = document.createElement('div');
      el.className = 'mv-peek'; el.dataset.cam = c.i; el.innerHTML = picture(c);
      el.onclick = e => { e.stopPropagation(); openCard(c); }; // or the map would take it as a press beside the dot
      peeks.set(c, new maplibregl.Marker({ element: el, anchor: 'bottom', offset: [0, -13] }).setLngLat([c.lon, c.lat]).addTo(map));
      el.setAttribute('aria-hidden', 'true');
    }
  }
  // Which cams get one: the best first, if the picture fits above its dot without touching another dot, another picture or a button.
  function roomForPeeks() {
    const wanted = new Set(), singles = new Map(), f = free(), most = phone.matches ? 6 : 12, w = 66, h = 74;
    const taken = buttons();
    if (me) { const at = map.project(me.getLngLat()); taken.push({ left: at.x - 20, top: at.y - 20, right: at.x + 20, bottom: at.y + 20 }); }
    for (const d of map.queryRenderedFeatures({ layers: ['cams'] })) {
      const p = d.properties, at = map.project(d.geometry.coordinates), r = p.cluster ? 24 : 11;
      taken.push({ left: at.x - r, top: at.y - r, right: at.x + r, bottom: at.y + r, i: p.cluster ? -1 : p.i });
      if (!p.cluster) singles.set(cams[p.i], at);
    }
    for (const [c, at] of [...singles].sort((one, two) => one[0].i - two[0].i)) {
      const mine = { left: at.x - w, top: at.y - 13 - h, right: at.x + w, bottom: at.y - 12, i: c.i };
      if (wanted.size === most) break;
      if (c === card || mine.left < f.left || mine.top < f.top || mine.right > f.right || mine.bottom > f.bottom) continue;
      if (taken.some(t => t.i !== c.i && touch(t, mine))) continue;
      taken.push(mine); wanted.add(c);
    }
    return wanted;
  }

  // ------------------------------------------------------------------------------------------------------------------ where things fit on the map

  // Do not zoom in further than this for a place with few cams, and stay further out where we only know the area.
  const closest = (type, some) => type !== 'city' ? 9 : some.some(c => c.spot === 1) ? 12 : 10;
  const inPanel = () => phone.matches || flat.matches; // a card at its dot needs room; on small screens it goes in the panel

  // The part of the map that is not covered: on a phone the sheet takes the bottom, elsewhere the list takes the left.
  function free() {
    const f = { left: 0, top: 0, right: box.clientWidth, bottom: box.clientHeight };
    if (!panel.hidden) { if (phone.matches) f.bottom = panel.offsetTop; else f.left = panel.offsetLeft + panel.offsetWidth; }
    return f;
  }
  // The space to keep around what we zoom to, so that nothing ends up under the list, the sheet or the buttons.
  function room() {
    const f = free(), w = box.clientWidth, h = box.clientHeight, gap = Math.min(56, h / 9);
    return { left: f.left + (phone.matches ? 34 : 56), right: phone.matches ? 84 : Math.min(180, w * 0.14), top: gap, bottom: h - f.bottom + gap };
  }
  // From the middle of the box to the middle of its free part, for easeTo.
  function aim() { const f = free(); return [(f.left + f.right - box.clientWidth) / 2, (f.top + f.bottom - box.clientHeight) / 2]; }

  // The buttons and the credit lie over the map: here.
  function buttons() {
    const b = box.getBoundingClientRect();
    return [$('mv-tools'), $('mv-inview'), document.querySelector('.mv-credit')].map(el => { const r = el.getBoundingClientRect(); return { left: r.left - b.left, top: r.top - b.top, right: r.right - b.left, bottom: r.bottom - b.top }; });
  }
  const touch = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  // A card at its dot stands above it or below it. Answers where on the map the dot has to be for all of the card to be in sight, clear of the list and the
  // buttons, and as close as possible to "at" (where the dot is now, or where we would like it best). It also turns the card to the side that it chose.
  function seat(c, at, zoom) {
    const f = free(), el = popup.getElement(), half = el.offsetWidth / 2, tall = el.offsetHeight + popup.options.offset, dot = 17, taken = buttons();
    const world = 512 * 2 ** zoom, north = world * (0.5 - Math.asinh(Math.tan(c.lat * Math.PI / 180)) / 2 / Math.PI); // the map ends at the poles: this far above the dot
    let best = { x: (f.left + f.right) / 2, y: tall + 10, above: true, far: Infinity }; // when it fits nowhere, at least its top is in sight
    for (const above of [true, false]) {
      const up = above ? tall : dot, down = above ? dot : tall; // what the dot with its card needs on either side
      const west = half + f.left + 12, east = f.right - half - 12, top = Math.max(up + 10, box.clientHeight - world + north), bottom = Math.min(box.clientHeight - down - 10, north);
      if (west > east || top > bottom) continue;
      const xs = [at.x], ys = [at.y]; // stay, or move until it just clears one of the buttons
      for (const t of taken) { xs.push(t.left - half - 10, t.right + half + 10); ys.push(t.top - down - 8, t.bottom + up + 8); }
      for (const someX of xs) for (const someY of ys) {
        const x = Math.max(west, Math.min(east, someX)), y = Math.max(top, Math.min(bottom, someY)), far = Math.hypot(x - at.x, y - at.y);
        if (far < best.far && !taken.some(t => touch(t, { left: x - half, right: x + half, top: y - up, bottom: y + down }))) best = { x, y, above, far };
      }
    }
    popup.options.anchor = best.above ? 'bottom' : 'top'; popup.setLngLat(popup.getLngLat());
    return best;
  }

  // Move the map just enough for a dot, and the card if it stands at the dot, to be in full sight.
  function keepInSight(c) {
    const here = [nearCopy(c.lon, map.getCenter().lng), c.lat], at = map.project(here);
    if (popup) {
      const to = seat(c, at, map.getZoom());
      if (to.far > 1) map.panBy([at.x - to.x, at.y - to.y], { duration: 350 });
      return;
    }
    const f = free(), edge = 36, [tools] = buttons(), hidden = at.x > tools.left - 22 && at.y < tools.bottom + 22;
    if (hidden || at.x < f.left + edge || at.x > f.right - edge || at.y < f.top + edge || at.y > f.bottom - edge) map.easeTo({ center: here, offset: aim(), duration: 350 });
  }

  // ------------------------------------------------------------------------------------------------------------------- the card of one cam

  const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const CROSS = icon('<path d="M6 6l12 12M18 6 6 18"/>');
  const SUN = icon('<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5v2.5M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>');
  const MOON = icon('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>');

  const camPage = c => '/cam/' + encodeURIComponent(c.id);
  // A photo cam in the dark: its last picture by daylight instead of a black one (windy.com keeps those; for cams under a free licence we keep a small one ourselves).
  function byDay(c) {
    if (c.video || !c.spot || sunHeight(c, overhead(new Date())) > -4) return '';
    return c.ownDay ? `/thumbs/${encodeURIComponent(c.id)}.jpg` : String(c.pic).includes('/plain/current/') ? c.pic.replace('/plain/current/', '/plain/daylight/') : '';
  }
  // The picture with its LIVE or PHOTO label. One that does not load leaves its calm grey box behind, not a broken picture.
  function picture(c, large) {
    const day = byDay(c), src = day || (c.youtube ? `https://i.ytimg.com/vi/${c.pic}/${large ? 'hq' : 'mq'}default.jpg` : c.pic);
    return `<span class="mv-pic">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}`
      + `<span class="mv-pill"><i class="mv-dot ${c.video ? 'live' : 'photo'}"></i>${c.video ? 'LIVE' : 'PHOTO'}</span>${day ? '<span class="mv-byday">By day</span>' : ''}</span>`;
  }

  let ring = null;
  // A ring around one dot: the open card's, or the one whose line in the list you point at.
  function ringAt(c) {
    if (ring) ring.remove();
    ring = null;
    if (!c || !map) return;
    const el = document.createElement('div');
    el.className = 'mv-ring ' + (c.video ? 'live' : 'photo');
    ring = new maplibregl.Marker({ element: el }).setLngLat([nearCopy(c.lon, map.getCenter().lng), c.lat]).addTo(map);
  }

  let popup = null; // the card at its dot; null when the card is in the panel
  // how: fly = go to the cam first, focus = put the keyboard on its button, quiet = do not touch the address
  function openCard(c, how = {}) {
    const fresh = !card, t = timeThere(c), el = document.createElement('div');
    closeTip();
    if (popup) { popup.remove(); popup = null; }
    if (inPanel() && list) closeList(true);
    forget('card');
    card = c; ringAt(c);
    el.className = 'mv-card' + (inPanel() || low.matches ? ' is-lying' : '');
    el.innerHTML = `<a class="mv-card-pic" href="${esc(camPage(c))}" tabindex="-1" aria-hidden="true">${picture(c, true)}</a>
<div class="mv-card-text"><h2>${esc(c.name)}</h2><p>${esc(c.place || c.kindName)}</p></div>
<p class="mv-time" data-cam="${c.i}">${t.dark ? MOON : SUN}<span>${esc(t.text)}</span></p>
${c.spot === 2 ? '<p class="mv-soft">Exact spot not known, only the area.</p>' : ''}
<div class="mv-acts"><a class="btn" href="${esc(camPage(c))}">${c.video ? 'Watch live' : 'See it now'}</a><button type="button" class="btn ghost" data-do="nearby">Cams nearby</button></div>
<button type="button" class="mv-x" data-do="close" aria-label="Close">${CROSS}</button>`;
    el.querySelector('[data-do=close]').onclick = () => closeCard();
    el.querySelector('[data-do=nearby]').onclick = () => { closeCard(true); openNearby(c, 'The closest cams first'); panel.focus({ preventScroll: true }); };
    if (inPanel()) {
      panel.className = 'mv-panel is-card'; panel.setAttribute('aria-label', c.name);
      panel.replaceChildren(el); panel.hidden = false; box.classList.add('has-sheet');
      el.style.touchAction = panel.scrollHeight > panel.clientHeight ? 'pan-y' : ''; // on a very small screen a finger scrolls the card, elsewhere a swipe down closes it
    } else {
      popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, focusAfterOpen: false, className: 'mv-pop', maxWidth: 'none', offset: 19, anchor: 'bottom' })
        .setLngLat([nearCopy(c.lon, map.getCenter().lng), c.lat]).setDOMContent(el).addTo(map);
    }
    if (how.fly) {
      const zoom = Math.max(map.getZoom(), c.spot === 1 ? 12 : 10), w = box.clientWidth / 2, h = box.clientHeight / 2;
      let [x, y] = aim();
      if (popup) { const to = seat(c, { x: w + x, y: h + y + popup.getElement().offsetHeight / 2 }, zoom); x = to.x - w; y = to.y - h; } // the card and its dot together in the middle
      map.easeTo({ center: [c.lon, c.lat], zoom, offset: [x, y], duration: 900 });
    } else keepInSight(c);
    showPeeks(); // the card takes the place of this cam's own small picture
    if (how.focus) el.querySelector('.btn').focus({ preventScroll: true });
    if (!how.quiet) save(fresh ? 'card' : '');
  }

  function closeCard(quiet) {
    if (!card) return;
    const el = popup ? popup.getElement() : panel, inside = el.contains(document.activeElement);
    card = null; ringAt(null);
    if (popup) { popup.remove(); popup = null; }
    if (panel.classList.contains('is-card')) emptyPanel();
    forget('card');
    if (quiet) return;
    showPeeks();
    if (inside) map.getCanvas().focus({ preventScroll: true }); // the keyboard goes back to the map
    undo('card');
  }
  function emptyPanel() { panel.hidden = true; panel.className = 'mv-panel'; panel.replaceChildren(); box.classList.remove('has-sheet'); }

  // --------------------------------------------------------------------------------------------------------------------------- lists of cams

  // A list is { title, find: () => its cams, line: n => the words under the title, address: how the address names it, from: a point to measure
  // from, after: html for the end, low: on a phone, true shows only its title until you ask for the list }.
  function openList(l, how = {}) {
    const fresh = !list;
    if (inPanel()) closeCard(true);
    list = l; l.many = 40; panel.replaceChildren(); showList(); forget('list');
    $('mv-inview').setAttribute('aria-expanded', 'true'); box.classList.add('has-list');
    if (popup) keepInSight(card); // out from under the list
    if (!how.quiet) save(fresh ? 'list' : '');
  }

  function showList() {
    const l = list, some = l.find(), low = !!l.low && phone.matches;
    const old = panel.querySelector('.mv-rows'), down = old ? old.scrollTop : 0, held = panel.contains(document.activeElement) ? document.activeElement.dataset.cam : '';
    const row = c => `<li><a class="mv-row" href="${esc(camPage(c))}" data-cam="${c.i}">${picture(c)}<span class="mv-row-text"><b>${esc(c.name)}</b><span>${esc(l.from ? howFar(l.from, c) : c.place || c.kindName)}</span>${c.out ? `<span>Picture on <i style="font-style:normal;white-space:nowrap">${esc(c.out)}</i></span>` : ''}</span></a></li>`;
    panel.className = 'mv-panel is-list' + (low ? ' is-low' : ''); panel.setAttribute('aria-label', l.title);
    panel.innerHTML = `<div class="mv-panel-top"><div><h2>${esc(l.title)}</h2><p>${esc(l.line ? l.line(some.length) : camsWord(some.length))}</p></div>`
      + `${low ? '<button type="button" class="btn ghost" data-do="see">See the list</button>' : ''}<button type="button" class="mv-x" data-do="close" aria-label="Close the list">${CROSS}</button></div>`
      + (low ? '' : `<div class="mv-rows"><ul>${some.slice(0, l.many).map(row).join('')}</ul>${some.length > l.many ? '<button type="button" class="btn ghost mv-moar" data-do="more">Show more</button>' : ''}${l.after ? `<div class="mv-after">${l.after}</div>` : ''}</div>`);
    panel.hidden = false; box.classList.toggle('has-sheet', phone.matches && !low);
    if (!low) panel.querySelector('.mv-rows').scrollTop = down;
    const again = held && panel.querySelector(`[data-cam="${held}"]`);
    if (again) again.focus({ preventScroll: true });
  }

  function closeList(quiet) {
    if (!list) return;
    const inside = panel.contains(document.activeElement);
    list = null; emptyPanel(); ringAt(card); forget('list');
    box.classList.remove('has-list'); $('mv-inview').setAttribute('aria-expanded', 'false');
    if (me) { me.remove(); me = null; }
    if (inside && !quiet) $('mv-inview').focus({ preventScroll: true });
    if (!quiet) undo('list');
  }
  function raise() { list.low = false; showList(); panel.focus({ preventScroll: true }); }

  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-do]');
    if (!b || !list) return;
    if (b.dataset.do === 'close') closeList();
    if (b.dataset.do === 'see') raise();
    if (b.dataset.do === 'more') {
      const first = list.many;
      list.many += 40; showList();
      const next = panel.querySelectorAll('.mv-row')[first];
      if (next) next.focus({ preventScroll: true });
    }
  });
  for (const type of ['mouseover', 'focusin']) panel.addEventListener(type, e => { const r = e.target.closest('.mv-row'); if (r) ringAt(cams[r.dataset.cam]); });
  for (const type of ['mouseleave', 'focusout']) panel.addEventListener(type, () => { if (list) ringAt(card); });

  // On a phone the sheet also understands a swipe on its top: up shows the list, down puts it away.
  let swipeFrom = null;
  panel.addEventListener('touchstart', e => { swipeFrom = e.target.closest('.mv-panel-top, .mv-card') ? e.touches[0].clientY : null; }, { passive: true });
  panel.addEventListener('touchend', e => {
    if (swipeFrom === null || !phone.matches) return;
    const down = e.changedTouches[0].clientY - swipeFrom;
    swipeFrom = null;
    if (down < -40 && list && list.low) raise();
    else if (down > 40) { if (card) closeCard(); else pressEmpty(); }
  });

  // Two networks let their pictures be shown only where a click opens their own page, so in a list their cams have a drawing (c.out: the network's name). They come after the cams that have a picture.
  // Not in a list of the closest cams: that one stays in the order of the distance.
  const pictured = some => some.filter(c => !c.out).concat(some.filter(c => c.out));
  const openView = how => openList({ title: 'Cams in view', address: 'list=view', find: () => pictured(inView()) }, how);
  function openSpot(title, some, area) {
    const ids = new Set(some.map(c => c.i));
    openList({ title, find: () => pictured(shown.filter(c => ids.has(c.i))), line: area ? n => camsWord(n) + ', exact spots not known' : null });
    if (!card) keepInSight(some[0]);
  }
  // The closest cams to a point. One whose exact spot is known goes before one that is only somewhere in a town just as far away.
  const closestTo = (at, n) => shown.map(c => [km(at, c) + (c.spot === 1 ? 0 : 3), c]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  // The cams closest to a cam or a town.
  function openNearby(at, line, address, how = {}) {
    openList({ title: 'Close to ' + at.name, from: at, address, find: () => closestTo(at, 25).filter(c => c !== at).slice(0, 24), line: () => line }, how);
    if (!how.stay) map.fitBounds(boxOf([at].concat(closestTo(at, 8))), { padding: room(), maxZoom: Math.max(13, map.getZoom()), duration: how.quiet ? 0 : 800 });
  }

  // A country, state or town: zoom to its cams and list them.
  function openPlace(type, name, how = {}) {
    const all = camsOf(type, name), some = all.filter(c => c.spot), page = `/${type === 'country' ? 'place' : type}/${encodeURIComponent(name)}`;
    closeCard(true);
    const bare = type === 'city' && !all.length && bareTowns.find(t => slug(t.name) === name);
    // Say only what we can know: many cams have no known spot, so one of them may well be in this town.
    if (bare) return openNearby(bare, cams.some(c => c.spot && km(bare, c) < 40) ? 'The closest cams first' : 'No cam on the map there yet. These are the closest.', 'city=' + name, how);
    const known = all.length ? all : camsOf(type, name, resting), one = known.length === 1;
    if (!known.length) { closeList(true); note('We have no cams called that yet.'); return; }
    const parts = known[0].place.split(', '), title = type === 'region' ? regionNames[name] : type === 'country' ? parts[parts.length - 1] : type === 'state' ? parts[parts.length - 2] : parts[0];
    if (!some.length) {
      closeList(true);
      note(!all.length ? `The ${one ? 'cam' : 'cams'} in ${title} ${known.every(c => c.away) ? (one ? 'only plays on its owner\'s own page' : 'only play on their owners\' own pages') : (one ? 'is' : 'are') + ' resting at the moment'}, so the map does not show ${one ? 'it' : 'them'}.`
        : `We do not know where the ${one ? 'cam' : 'cams'} in ${title} ${one ? 'is' : 'are'} exactly, so the map cannot show ${one ? 'it' : 'them'} yet.`, `See ${title}`, () => { location.href = page; });
      return;
    }
    note('');
    const ids = new Set(some.map(c => c.i)), missing = all.length - some.length;
    openList({
      title, low: phone.matches, address: type + '=' + encodeURIComponent(name), find: () => pictured(shown.filter(c => ids.has(c.i))),
      line: n => n === some.length ? camsWord(n) + ' on the map' : num(n) + ' of ' + camsWord(some.length) + ' match your filters',
      after: `${missing ? `<p>${num(missing)} more ${missing === 1 ? 'cam' : 'cams'} here ${missing === 1 ? 'has' : 'have'} no known spot yet.</p>` : ''}<a class="btn ghost" href="${esc(page)}">See the ${esc(title)} page</a>`,
    }, { quiet: true });
    if (!how.stay) map.fitBounds(boxOf(mainPart(some)), { padding: room(), maxZoom: closest(type, some), duration: how.quiet ? 0 : 900 });
    if (!how.quiet) save('jump');
  }

  // A short message over the map, with at most one thing to do about it. An empty text takes it away.
  let noteAbout = '';
  function note(text, button, action, about) {
    const inside = noteBox.contains(document.activeElement);
    noteAbout = text ? about || '' : ''; noteBox.hidden = !text;
    noteBox.innerHTML = text ? `<p>${esc(text)}</p>${button ? `<button type="button" class="btn">${esc(button)}</button>` : ''}<button type="button" class="mv-x" aria-label="Close this message">${CROSS}</button>` : '';
    if (!text) { if (inside && map) map.getCanvas().focus({ preventScroll: true }); return; } // the keyboard goes back to the map
    if (button) noteBox.querySelector('.btn').onclick = () => { note(''); action(); };
    noteBox.querySelector('.mv-x').onclick = () => note('');
  }

  // Do it now, or as soon as the map and the list of cams are here.
  let later = null;
  function whenReady(act) {
    if (dots && cams.length) return act();
    if (failed) return noList();
    later = act; note(WAIT, '', null, 'loading');
  }
  const noList = () => note('The list of cams did not load.', 'Try again', () => location.reload());

  // ------------------------------------------------------------------------------------------------------------------------------- near me

  // Asks the browser only when the button is pressed. The answer stays in this page: it is not sent, not saved and not put in the address. (The map
  // does load its tiles for that area, as for any other view.)
  let me = null;
  function nearMe() {
    const no = () => note('Your browser did not tell us where you are. Type your town in the search box instead.');
    say('');
    if (!shown.length) return applyFilters(); // says that no cam matches
    if (!navigator.geolocation) return no();
    note('Waiting for your browser to say where you are.');
    navigator.geolocation.getCurrentPosition(p => {
      note(''); closeCard(true);
      const at = { lat: p.coords.latitude, lon: p.coords.longitude, spot: 1 }, el = document.createElement('div');
      openList({ title: 'Closest to you', from: at, find: () => closestTo(at, 24), line: () => 'Your exact spot stays in this browser' });
      if (me) me.remove();
      el.className = 'mv-me'; el.title = 'You are here';
      me = new maplibregl.Marker({ element: el }).setLngLat([at.lon, at.lat]).addTo(map);
      map.fitBounds(boxOf([at].concat(closestTo(at, 6))), { padding: room(), maxZoom: 12, duration: 900 });
    }, no, { timeout: 20000, maximumAge: 6e5 });
  }

  // ------------------------------------------------------------------------------------------------------------------------------ the search

  // Names, and what somebody types, are compared without capitals, accents, commas, apostrophes and the dots of "U.S.": " sao paulo ", " marthas vineyard ".
  const LETTERS = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i', ħ: 'h' };
  const plain = s => ' ' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’‘ʼ´`]/g, '').normalize('NFC').replace(/\b([a-z])\.(?=[a-z]\b)/g, '$1').replace(/[øłđðþßæœıħ]/g, x => LETTERS[x]).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
  // Two ways to write one word: short and in full, American and British, and big towns in their own language. Either finds the other.
  const SAME = new Map(Object.entries({
    nyc: 'new york', sf: 'san francisco', mt: 'mount', st: 'saint', harbor: 'harbour', center: 'centre', wien: 'vienna', praha: 'prague', munchen: 'munich', koln: 'cologne', nurnberg: 'nuremberg',
    majorca: 'mallorca', lisboa: 'lisbon', sevilla: 'seville', roma: 'rome', venezia: 'venice', firenze: 'florence', napoli: 'naples', milano: 'milan', torino: 'turin', genova: 'genoa', geneve: 'geneva', bruxelles: 'brussels',
    kobenhavn: 'copenhagen', goteborg: 'gothenburg', warszawa: 'warsaw', bucuresti: 'bucharest', beograd: 'belgrade', moskva: 'moscow', athina: 'athens',
  }));
  const full = s => s.replace(/[^ ]+/g, w => SAME.get(w) || w); // " mt fuji " becomes " mount fuji "
  // States and provinces by their two letters, only for what somebody types ("austin tx", "vancouver bc"): in a name, "la" and "de" are ordinary words.
  const SHORT = new Map('al alabama,ak alaska,az arizona,ar arkansas,ca california,co colorado,ct connecticut,de delaware,fl florida,ga georgia,hi hawaii,id idaho,il illinois,in indiana,ia iowa,ks kansas,ky kentucky,la louisiana,me maine,md maryland,ma massachusetts,mi michigan,mn minnesota,ms mississippi,mo missouri,mt montana,ne nebraska,nv nevada,nh new hampshire,nj new jersey,nm new mexico,ny new york,nc north carolina,nd north dakota,oh ohio,ok oklahoma,or oregon,pa pennsylvania,ri rhode island,sc south carolina,sd south dakota,tn tennessee,tx texas,ut utah,vt vermont,va virginia,wa washington,wv west virginia,wi wisconsin,wy wyoming,bc british columbia,ab alberta,on ontario,qc quebec,ns nova scotia,nb new brunswick,pei prince edward island,uk uk,usa usa'.split(',').map(x => [x.slice(0, x.indexOf(' ')), x.slice(x.indexOf(' ') + 1)]));
  const both = s => { const a = plain(s), b = full(a); return a === b ? a : a + b; };
  const TYPE = { Country: { key: 'country', word: 'Country', rank: 3 }, State: { key: 'state', word: 'State in the USA', rank: 2 }, Region: { key: 'region', word: 'Region', rank: 2 }, Place: { key: 'city', word: 'Place', rank: 2 }, 'Kind of cam': { key: 'kind', word: 'Show only this kind', rank: 1 } };
  let places = null, found = [], active = -1;

  // Everything that is searched has a text, with first its name, then its place and then its kind. nameEnd and placeEnd say where those stop.
  const searchable = (name, place, kind) => { const a = both(name), b = both(place || ''); return { text: a + b + both(kind || ''), nameEnd: a.length, placeEnd: a.length + b.length }; };
  // How well it fits what was typed. Every word has to be in it somewhere. In the name counts most, then in the place, then in the kind; and a whole word
  // counts more than the start of one, and that more than a bit from the middle. 0 = no.
  function score(t, words) {
    let sum = 0;
    for (const word of words) {
      let best = 0;
      for (const w of [word, SAME.get(word), words.length > 1 && SHORT.get(word)].filter(Boolean)) {
        let n = 3, at = t.text.indexOf(` ${w} `);
        if (at < 0) { n = 2; at = t.text.indexOf(' ' + w); }
        if (at < 0 && w.length > 3) { n = 1; at = t.text.indexOf(w); }
        if (at >= 0) best = Math.max(best, n + (at < t.nameEnd ? 8 : at < t.placeEnd ? 4 : 0));
      }
      if (!best) return 0;
      sum += best;
    }
    return sum;
  }

  // The first time someone goes to the search box: get the list of places, and make one plain line of text for every cam, a bit at a time.
  let asked = null;
  const getReady = () => asked || (asked = script('/places.js').then(() => {
    const rows = new Map((window.WTC_PLACES || []).filter(p => TYPE[p[3]]).map(p => [p[1], p])); // by address, so that a place that is in the file twice is offered once
    places = [...rows.values()].map(p => ({ title: p[0], type: TYPE[p[3]], key: p[1].split('/').pop(), name: full(plain(p[0])), ...searchable(p[0], p[4]) }))
      .concat(bareTowns.map(t => ({ title: t.name, type: TYPE.Place, key: slug(t.name), name: full(plain(t.name)), ...searchable(t.name), bare: true })));
    suggest();
  }, () => { asked = null; })); // the next press in the box tries again
  async function readCams() {
    for (let i = 0; i < cams.length; i++) {
      const c = cams[i];
      if (!c.text) Object.assign(c, searchable(c.name, c.place, c.kindName));
      if (i % 500 === 499) await new Promise(r => setTimeout(r));
    }
    suggest();
  }

  // Fill "found" with what fits the words in the box: first places, then cams.
  function look() {
    const typed = plain(field.value), words = typed.trim().split(' ').filter(Boolean), whole = full(typed), start = whole.trimEnd(), hits = [], near = [];
    found = []; active = -1;
    if (!words.length) return;
    for (const p of places || []) {
      const s = score(p, words);
      if (s) hits.push([s * 2 + p.type.rank + (p.name === whole ? 30 : p.name.startsWith(start) ? 12 : 0), p]);
    }
    for (const [, p] of hits.sort((a, b) => b[0] - a[0]).slice(0, 5)) found.push(placeOption(p));
    for (const c of cams) { const s = c.text ? score(c, words) : 0; if (s) near.push([s + (c.spot ? 0.5 : 0) + (c.text.startsWith(typed.trimEnd()) ? 1 : 0), c]); }
    for (const [, c] of near.sort((a, b) => b[0] - a[0]).slice(0, 7)) found.push(camOption(c));
  }
  const waiting = () => !failed && (!cams.length || (asked && !places)); // one of the two lists is still on its way
  const NOTHING = 'Nothing found. Try a country, or a bigger town close by.', WAIT = 'Still loading. One moment.';
  function suggest() {
    look();
    $('mv-clear').hidden = !field.value;
    if (!plain(field.value).trim() || document.activeElement !== field) return hideSuggest();
    sug.innerHTML = found.length ? found.map((f, i) => `<div class="mv-opt${f.cam ? ' is-cam' : ''}" role="option" id="mv-opt-${i}" data-n="${i}" aria-selected="false">${f.html}</div>`).join('')
      : `<p class="mv-none">${waiting() ? WAIT : failed ? 'The list of cams did not load.' : NOTHING}</p>`;
    sug.hidden = false; field.setAttribute('aria-expanded', 'true'); field.removeAttribute('aria-activedescendant');
  }
  function placeOption(p) {
    if (p.type.key === 'kind') return { title: '', html: `<b>${esc(p.title)}</b><span>${p.type.word}</span>`, act: () => change({ kind: p.key }) };
    const all = camsOf(p.type.key, p.key), n = all.filter(c => c.spot).length, still = all.length ? [] : camsOf(p.type.key, p.key, resting), asleep = still.length;
    const line = p.bare ? 'Place, shows the closest cams' : p.type.word + (!cams.length ? '' : n ? ', ' + camsWord(n) + ' on the map' : asleep ? (still.every(c => c.away) ? ', only on its owner\'s own page' : ', resting at the moment') : ', not on the map yet');
    return { title: p.title, html: `<b>${esc(p.title)}</b><span>${line}</span>`, act: () => openPlace(p.type.key, p.key) };
  }
  function camOption(c) {
    return {
      cam: c, title: c.name, html: `${picture(c)}<span class="mv-row-text"><b>${esc(c.name)}</b><span>${esc(c.place || c.kindName)}${c.spot ? '' : ' (not on the map, opens its page)'}</span></span>`,
      act: () => { if (c.spot) openCard(c, { fly: true, focus: true }); else location.href = camPage(c); },
    };
  }
  function hideSuggest() { sug.hidden = true; active = -1; field.setAttribute('aria-expanded', 'false'); field.removeAttribute('aria-activedescendant'); }
  function highlight(n) {
    if (!found.length) return;
    active = (n + found.length) % found.length;
    [...sug.children].forEach((el, i) => el.setAttribute('aria-selected', String(i === active)));
    field.setAttribute('aria-activedescendant', 'mv-opt-' + active);
    $('mv-opt-' + active).scrollIntoView({ block: 'nearest' });
  }
  // The box says what you chose for as long as you are looking at that, so an old name never stands beside something else. About: the open 'card' or
  // 'list' that the words belong to, or nothing.
  let about = '';
  const say = (text, what = '') => { field.value = text; about = what; $('mv-clear').hidden = !text; };
  const forget = what => { if ((!about || about === what) && document.activeElement !== field) say(''); }; // nobody's typing is wiped out
  function choose(f) {
    if (!f) return;
    hideSuggest(); field.blur(); // on a phone this puts the keyboard away, so that the map can be seen
    say(f.title);
    whenReady(() => {
      f.act(); say(f.title, f.cam ? 'card' : list ? 'list' : '');
      if (!card) (list ? panel : map.getCanvas()).focus({ preventScroll: true }); // and with real keys you go on where the answer is
    });
  }

  let justCame = false; // to the box: what is in it is selected, so that typing starts a new search
  field.addEventListener('focus', () => { justCame = true; field.select(); getReady(); readCams(); });
  field.addEventListener('click', () => { if (justCame && field.selectionStart === field.selectionEnd) field.select(); justCame = false; }); // Safari lets go of it when the button comes up
  field.addEventListener('input', () => { justCame = false; later = null; about = ''; suggest(); });
  field.addEventListener('blur', () => setTimeout(hideSuggest, 150));
  field.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (sug.hidden) suggest(); highlight(e.key === 'ArrowDown' ? active + 1 : active < 0 ? -1 : active - 1); }
    if (e.key === 'Escape' && !sug.hidden) { e.stopPropagation(); hideSuggest(); }
  });
  sug.addEventListener('mousedown', e => e.preventDefault()); // or the field loses the keyboard before the click lands
  sug.addEventListener('click', e => { const o = e.target.closest('.mv-opt'); if (o) choose(found[o.dataset.n]); });
  $('mv-bar').addEventListener('submit', e => {
    e.preventDefault();
    if (active >= 0 || !waiting() || (places && found.length)) return choose(found[Math.max(0, active)]);
    if (!field.value.trim()) return;
    hideSuggest(); field.blur();
    whenReady(async () => { await getReady(); await readCams(); if (found.length) choose(found[0]); else note(NOTHING); }); // both lists look again when they are here
  });
  $('mv-clear').addEventListener('click', () => { say(''); suggest(); field.focus(); });
  const fitHint = () => { field.placeholder = phone.matches ? 'Place or cam' : 'Find a place or cam'; }; // the long one is cut on a phone
  fitHint(); phone.addEventListener('change', fitHint);

  // ------------------------------------------------------------------------------------------------------------------- the buttons and the keys

  const change = what => { Object.assign(state, what); applyFilters(); if (card && !shown.includes(card)) closeCard(); save(); };
  // "Daylight now" brings the night shade with it, so that you see why one side of the world is empty, and takes it away again.
  let shadeBefore = false;
  function setDay(on) {
    if (on === state.day) return;
    if (on) shadeBefore = state.night;
    state.day = on; state.night = on || shadeBefore;
    drawNight();
  }
  $('mv-all').onclick = () => { setDay(false); change({ video: false }); };
  $('mv-video').onclick = () => change({ video: !state.video });
  $('mv-day').onclick = () => { setDay(!state.day); change({}); };
  $('mv-kind').onchange = () => change({ kind: $('mv-kind').value });
  $('mv-night').onclick = () => { state.night = shadeBefore = !state.night; drawNight(); save(); };
  const around = () => (popup && map.getBounds().contains(popup.getLngLat()) ? { around: popup.getLngLat() } : {}); // an open card stays where it is
  $('mv-in').onclick = () => map.zoomIn(around());
  $('mv-out').onclick = () => map.zoomOut(around());
  $('mv-near').onclick = () => whenReady(nearMe);
  $('mv-inview').onclick = () => { openView({}); panel.focus({ preventScroll: true }); };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || (e.target.closest && e.target.closest('.top'))) return; // the site's header has its own Escape
    if (card) closeCard(); else if (list) closeList(); else note('');
  });
  for (const q of [phone, flat, low]) q.addEventListener('change', () => { // the phone was turned, or the window made smaller
    const c = card;
    if (c) closeCard(true);
    if (list) showList();
    if (c) openCard(c, { quiet: true });
  });

  // --------------------------------------------------------------------------------------------------------------------------------- opening up

  // The map cannot be shown: put the list of all countries in its place.
  function planB(why, again) {
    if ($('mv-app').hidden) return; // it is already there
    if (map) { try { map.remove(); } catch (e) { /* it was already broken */ } map = dots = null; }
    const lands = $('mv-lands'), p = document.createElement('div');
    p.className = 'wrap mv-off';
    p.innerHTML = `<p>${esc(why)} Here are the cams by country instead.</p>${again ? '<button type="button" class="btn">Try the map again</button>' : ''}`;
    if (again) p.querySelector('.btn').onclick = () => location.reload();
    $('mv-app').hidden = true; $('mv-app').after(p, lands); $('mv-rest').open = true;
  }

  async function start() {
    const header = document.querySelector('.top'), fitHeader = () => { if (header) $('mv-app').style.setProperty('--mv-top', header.offsetHeight + 'px'); };
    fitHeader(); addEventListener('resize', fitHeader);
    const a = readAddress(), coming = loadCams().catch(() => false), atMost = ms => new Promise(r => setTimeout(r, ms));
    readFilters(a); applyFilters(); drawNight(); // the buttons are right from the start, and work while the rest is on its way
    setTimeout(() => { $('mv-load').innerHTML = '<span>Still loading the map. You can also <a href="#mv-lands">pick a country</a>.</span>'; }, 9000);
    // Our numbers are drawn in the site's own letters, but it is not worth waiting long for those.
    const letters = document.fonts ? Promise.race([document.fonts.load('700 16px Inter', '0123456789'), atMost(1500)]).catch(() => {}) : null;
    const files = Promise.all([mapStyle(), library(), letters]);
    files.catch(() => {}); // handled below
    if (!canDraw()) return planB('This browser cannot show the map.'); // looked at while the files are on their way, so that it costs no time
    let style;
    try { [style] = await files; } catch (e) { return planB('The map did not load this time.', true); }
    // The name of a place or a cam means nothing until the list of cams is here. Wait a moment for it, so that the map can open at the right spot.
    if (!a.view && (a.placeType || a.cam)) await Promise.race([coming, atMost(2000)]);
    try { makeMap(style, a); } catch (e) { return planB('This browser cannot show the map.'); }
    const came = await coming;
    if (!map) return; // the plan B took over while we waited
    if (came) {
      if (!dots) await map.once('style.load');
      if (noteAbout === 'loading') note('');
      go(a); save();
      if (document.activeElement === field) readCams(); // someone was quicker than the list
      if (later) { later(); later = null; }
    } else { failed = true; countView(); noList(); if (document.activeElement === field) suggest(); }
    // Keep the clocks and the light right while the page stays open.
    setInterval(() => document.querySelectorAll('.mv-time').forEach(el => { el.lastElementChild.textContent = timeThere(cams[el.dataset.cam]).text; }), 20000);
    setInterval(() => { if (!map || document.hidden) return; if (state.night) drawNight(); applyFilters(); }, 3e5);
  }
  start();
})();
