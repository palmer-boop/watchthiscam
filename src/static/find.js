// Watch This Cam: finding a cam. This file is on every page, so it does nothing until somebody needs it.
//   Part 1  Words      makes names and questions comparable ("Tromsø" = "tromso", "nyc" = "new york", "penguins" = "penguin")
//   Part 2  Finding    which cams and pages fit a question, best first (needs no page, so it can be tested in Node)
//   Part 3  Loading    the lists are fetched once, the first time they are wanted
//   Part 4  On screen  the search field and its list, the full-height search on phones, the menu, the heart in the header
// Other scripts use it through window.WTCFind (described at the end of the file).
// The lists: /places.js (pages), /towns.js (where well-known towns are) and /all.js (every cam). build.js says what is in each row.
(function () {
  'use strict';

  // ------------------------------------------------------------------ Part 1: words

  // Letters that are not a plain letter plus an accent, so taking the accents off does not help.
  const ODD = { 'ø': 'o', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ı': 'i', 'ħ': 'h' };

  // "Ōamaru: Martha's Café & Bar" becomes "oamaru marthas cafe bar". Letters of other alphabets stay as they are.
  function plain(text) {
    let s = String(text == null ? '' : text).toLowerCase();
    if (/[^\x00-\x7f]/.test(s)) {
      s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[øłđðþßæœıħ]/g, c => ODD[c]).replace(/[’‘ʼ´]/g, '');
      return s.replace(/'/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }
    return s.replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }

  // Words that say nothing about which cam is meant. They are only left out when there is something else to go on.
  const EMPTY = new Set(('a an the of in on at to for from near by with and or me my some any show find watch see live cam cams camera cameras ' +
    'webcam webcams stream streams streaming video videos feed feeds view views please best good right now today tonight').split(' '));

  // Different words for the same thing. "a|b" works both ways. "a>b" means: whoever types a also wants b, but not the other way round.
  const SAME = new Map();
  const PHRASE = 4;   // the longest saying in this list, in words
  ('new york>nyc|new york city;nyc|new york city;ny>new york;usa|united states|united states of america|america|us;uk|united kingdom|great britain|britain;netherlands|holland;' +
   'czechia|czech republic;uae|united arab emirates|emirates;turkey|turkiye;south korea|korea;la>los angeles;sf|san fran>san francisco;' +
   'dc>washington;nola>new orleans;philly>philadelphia;' +
   'american>usa;british|english>uk;scottish>scotland;welsh>wales;irish>ireland;french>france;german>germany;spanish>spain;italian>italy;' +
   'portuguese>portugal;dutch>netherlands;swiss>switzerland;austrian>austria;greek>greece;norwegian>norway;swedish>sweden;finnish>finland;' +
   'danish>denmark;icelandic>iceland;polish>poland;czech>czechia;croatian>croatia;turkish>turkey;russian>russia;japanese>japan;thai>thailand;' +
   'canadian>canada;mexican>mexico;brazilian>brazil;australian|aussie>australia;hawaiian>hawaii;' +
   'deutschland>germany;osterreich>austria;schweiz|suisse|svizzera>switzerland;espana>spain;italia>italy;brasil>brazil;norge>norway;sverige>sweden;suomi>finland;' +
   'danmark>denmark;polska>poland;hrvatska>croatia;eire>ireland;new england>maine|vermont|new hampshire|massachusetts|rhode island|connecticut;' +
   'harbour|harbor|harbours|harbors;centre|center;theatre|theater;mount|mt;mountain|mountains|mtn;saint|st;' +
   'northern lights|aurora|auroras|aurora borealis|polar lights>polarlicht|nordlys|revontulet;' +
   'christmas|xmas;christmas market|christmas markets>weihnachtsmarkt|christkindlmarkt;' +
   'airport|airports>aeropuerto|aeroporto|flughafen|runway;train|trains|railway|railways|railroad|railcam|railcams>bahnhof;' +
   'bird|birds>eagle|eagles|osprey|ospreys|owl|owls|falcon|falcons|stork|storks|puffin|puffins|heron|herons|penguin|penguins|hummingbird|hummingbirds|kestrel|albatross|condor|swans|bird feeder|nest;' +
   'cat|cats|kitten|kittens;dog|dogs|puppy|puppies;fish>aquarium|reef|underwater;safari|safaris>waterhole|kruger|masai mara|amboseli;' +
   'cruise|cruises|cruise ship|cruise ships>bridge cam;castle|castles>schloss|burg|chateau|castello|castillo|castelo;' +
   'church|churches>cathedral|chapel|abbey|parish|basilica|kirche;lighthouse|lighthouses>faro|phare|leuchtturm|farol;' +
   'waterfall|waterfalls>falls|wasserfall|cascata;bridge|bridges>brucke|ponte|puente;square|squares>plaza|piazza|platz|marktplatz|praca|rynek;' +
   'market|markets>markt|marktplatz|mercado|mercato;lake|lakes>lago|loch|lac;island|islands|isle>isla|insel|ilha;volcano|volcanoes|volcanos>volcan|vulkan')
    .split(';').forEach(line => {
      const [ask, more] = line.split('>'), all = ask.split('|');
      all.forEach(w => SAME.set(w, (SAME.get(w) || []).concat(all.filter(x => x !== w), more ? more.split('|') : [])));
    });

  // The same word as one or as several: penguin, penguins / beach, beaches / puppy, puppies.
  function oneOrMany(w) {
    if (w.length < 3 || w.indexOf(' ') > 0) return [];
    const out = [w + 's'];
    if (/(?:ch|sh|[sxzo])$/.test(w)) out.push(w + 'es');
    if (/[^aeiou]y$/.test(w)) out.push(w.slice(0, -1) + 'ies');
    if (w.length > 3 && /[^s]s$/.test(w)) out.push(w.slice(0, -1));
    if (w.length > 4 && /(?:ch|sh|[sxzo])es$/.test(w)) out.push(w.slice(0, -2));
    if (w.length > 4 && /ies$/.test(w)) out.push(w.slice(0, -3) + 'y');
    return out;
  }

  // Names of places are written in two ways, "Mt. Hood" and "Mount Hood". This makes them the same, and the second one gives the short way.
  const LONG = { mt: 'mount', st: 'saint', harbor: 'harbour', center: 'centre' }, SHORT = { mount: 'mt', saint: 'st', harbour: 'harbor', centre: 'center' };
  const spelt = (name, how) => name.split(' ').map(w => how[w] || w).join(' ');

  // A question as a list of things that all have to fit: "Live cams in New York harbor" is two, new york and harbor.
  // apart = take the names of places apart into single words (used when nothing has the whole name).
  function askedFor(question, apart) {
    const words = plain(question).split(' ').filter(Boolean).slice(0, 12), things = [];
    const known = s => SAME.has(s) || (!apart && ((readyTowns() && T.names.has(spelt(s, LONG))) || (readyPages() && P.names.has(s))));
    for (let i = 0; i < words.length;) {
      let n = Math.min(PHRASE, words.length - i);
      while (n > 1 && !known(words.slice(i, i + n).join(' '))) n--;
      things.push(thing(words.slice(i, i + n).join(' ')));
      i += n;
    }
    const telling = things.filter(t => !EMPTY.has(t.word));
    return (telling.length ? telling : things).slice(0, 6);
  }
  function thing(word) {
    const long = spelt(word, LONG), towns = readyTowns();
    // The name of a town, a region or a country only fits when it is there as it is: Lagos is not many lagos (lakes), and Faro is not the start of Faroe.
    const name = !!(towns && towns.own.has(long)) || !!(readyPages() && P.names.has(word));
    const all = new Set([word, ...(SAME.get(word) || []), ...(name ? [] : oneOrMany(word))]);
    if (word.indexOf(' ') > 0) all.add(long).add(spelt(long, SHORT));
    if (towns) (towns.equal.get(long) || []).forEach(w => all.add(w));
    return { word, name, start: ' ' + word, whole: Array.from(all, w => ' ' + w + ' '), inside: word.length > 4 && word.indexOf(' ') < 0 ? word : '', area: towns ? towns.areas.get(long) : undefined };
  }

  // How well one thing fits a text (plain words with a space at both ends).
  // 3 = the whole word, 2 = the start of a word, 1 = only inside a longer word, 0 = not there. For the name of a place the start of a word is worth only 1.
  function fit(text, t) {
    const at = text.indexOf(t.start);
    if (t.name) return t.whole.some(w => nameIn(text, w)) ? 3 : at >= 0 && nameIn(text, t.start) ? 1 : 0;
    if (at >= 0 && text.charCodeAt(at + t.start.length) === 32) return 3;
    for (let i = 0; i < t.whole.length; i++) if ((i || at >= 0) && text.indexOf(t.whole[i]) >= 0) return 3;
    return at >= 0 ? 2 : t.inside && text.indexOf(t.inside) >= 0 ? 1 : 0;
  }
  // Is this name in the text? Not when "new" stands in front of it: York is not New York, Mexico is not New Mexico, and Wales is not New South Wales.
  function nameIn(text, name) {
    let at = text.indexOf(name);
    while (at > 3 && / new( south)?$/.test(text.slice(0, at))) at = text.indexOf(name, at + 1);
    return at >= 0;
  }

  // Are these two words the same but for one letter: a wrong one, a missing one, one too many, or two that swapped places?
  function oneOff(a, b) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0;
    while (i < la && i < lb && a[i] === b[i]) i++;
    if (la > lb) return a.slice(i + 1) === b.slice(i);
    if (la < lb) return a.slice(i) === b.slice(i + 1);
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }

  // ------------------------------------------------------------------ Part 2: finding

  // What the lists hold, made ready for searching. Made once for each list, when it arrives.
  let C = null;   // the cams
  let P = null;   // the pages about a place, a kind of cam or a subject
  let T = null;   // where well-known towns and regions are

  function readyCams() {
    const A = window.WTC_ALL;
    if (!A || !A.cams || !A.cams.length) return null;
    if (C && C.from === A && C.withPages === !!window.WTC_PLACES) return C;
    const pad = s => ' ' + plain(s) + ' ', kindWords = {};
    // "Other words people use" for each kind of cam (boats for harbours, slopes for snow): a weaker reason to show a cam than its own name.
    (window.WTC_PLACES || []).forEach(p => { const m = /^\/kind\/([a-z-]+)$/.exec(p[1]); if (m) kindWords[m[1]] = ' ' + plain(p[4]) + ' '; });
    C = {
      from: A, withPages: !!window.WTC_PLACES, rows: A.cams,
      names: C && C.from === A ? C.names : A.cams.map(r => pad(r[1])),   // one plain lower-case string for each cam
      places: A.pls.map(pad), countries: A.cos.map(pad), kinds: A.cats.map(k => pad(k[1])), kindWords: A.cats.map(k => kindWords[k[0]] || ' '),
      looked: new Map(), vocabulary: null,
    };
    return C;
  }
  function readyPages() {
    const L = window.WTC_PLACES;
    if (!L) return null;
    if (P && P.from === L) return P;
    const seen = new Set();
    // The UK has "Northern Ireland" among its other words. Whoever asks for Ireland does not mean the UK, so it is found by its region instead (see pageHits).
    P = { from: L, names: new Set(L.filter(p => /^(Country|State|Place)$/.test(p[3])).map(p => plain(p[0]))), states: new Set(L.filter(p => p[3] === 'State').map(p => plain(p[0]))), rows: L.filter(p => !seen.has(p[1]) && seen.add(p[1])).map(p => ({ p, title: ' ' + plain(p[0]) + ' ', other: (' ' + plain(p[4]) + ' ').replace(' northern ireland ', ' '), words: plain(p[0]).split(' ').filter(w => !EMPTY.has(w)).length || 1 })) };
    return P;
  }
  function readyTowns() {
    const L = window.WTC_TOWNS;
    if (!L) return null;
    if (T && T.from === L) return T;
    T = { from: L, rows: [], names: new Set(), own: new Set(), equal: new Map(), areas: new Map() };   // own = only the real names, not the words that point to a town
    const canon = s => spelt(plain(s), LONG).replace(/^the /, '');
    L.towns.forEach(t => {
      // A name with ">" in front points to the town, but is not another name for it (see src/towns.js).
      const others = t[4] ? t[4].split('|') : [], same = [canon(t[0])].concat(others.filter(n => n[0] !== '>').map(canon));
      T.rows.push({ name: t[0], country: t[1], lat: t[2], lon: t[3], reach: t[5] || 0, called: same.concat(others.filter(n => n[0] === '>').map(canon)) });
      same.forEach(n => T.own.add(n));
      if (same.length > 1) same.forEach(n => T.equal.set(n, (T.equal.get(n) || []).concat(same)));
    });
    L.areas.forEach(a => [a[0]].concat(a[1] ? a[1].split('|') : []).forEach((n, i, all) => {
      const area = i ? T.areas.get(canon(all[0])) : { name: a[0], lands: new Set(a[2]), shape: a[3], without: a[4] ? a[4].split('|') : [], cams: null };
      T.areas.set(canon(n), area);
    }));
    T.rows.forEach(t => t.called.forEach(n => T.names.add(n)));
    T.areas.forEach((a, n) => { T.names.add(n); T.own.add(n); });
    if (C) { C.vocabulary = null; C.looked.clear(); }   // they did not know these names yet
    return T;
  }

  // Is a spot inside an outline [lat, lon, lat, lon, ...]? Four numbers are a box: south, west, north, east.
  function inside(shape, lat, lon) {
    if (shape.length === 4) return lat >= shape[0] && lat <= shape[2] && lon >= shape[1] && lon <= shape[3];
    let yes = false;
    for (let i = 0, j = shape.length - 2; i < shape.length; j = i, i += 2) {
      if ((shape[i + 1] > lon) !== (shape[j + 1] > lon) && lat < (shape[j] - shape[i]) * (lon - shape[i + 1]) / (shape[j + 1] - shape[i + 1]) + shape[i]) yes = !yes;
    }
    return yes;
  }
  // Which cams are in an area (Scotland, Europe)? One 0 or 1 for each cam, worked out the first time somebody asks for it.
  // An area with a shape only counts cams whose spot is known: we do not guess.
  function inArea(a) {
    if (a.cams && a.for === C.from) return a.cams;
    const not = a.without.map(n => T.areas.get(plain(n))).filter(Boolean).map(inArea), lands = C.from.cos.map(c => a.lands.has(c));
    a.for = C.from;
    return a.cams = Uint8Array.from(C.rows, (r, i) => r[2] >= 0 && lands[r[2]] && (a.shape ? r[8] && inside(a.shape, r[6], r[7]) : !not.length || r[8]) && !not.some(n => n[i]) ? 1 : 0);
  }

  // How well one thing fits every cam: { fits, points }. It is kept, because most letters somebody types only change the last word of the question.
  const PTS = { name: [0, 2, 6, 10], place: [0, 1, 5, 9], kind: [0, 1, 4, 8] };
  function look(t) {
    if (C.looked.has(t.word)) return C.looked.get(t.word);
    const n = C.names.length, out = { fits: new Uint8Array(n), points: new Uint8Array(n) }, area = t.area ? inArea(t.area) : null;
    // Places, countries and kinds are shared by many cams, so each is looked at once.
    const place = C.places.map(s => fit(s, t)), country = C.countries.map(s => fit(s, t)), kind = C.kinds.map((s, i) => { const v = fit(s, t); return v > 1 ? v : fit(C.kindWords[i], t) > 1 ? 1 : 0; });
    for (let i = 0; i < n; i++) {
      const r = C.rows[i], a = fit(C.names[i], t), p = Math.max(area && area[i] ? 3 : r[11] >= 0 ? place[r[11]] : 0, r[2] >= 0 ? country[r[2]] : 0), d = r[3] >= 0 ? kind[r[3]] : 0;
      out.fits[i] = Math.max(a, p, d); out.points[i] = Math.max(PTS.name[a], PTS.place[p], PTS.kind[d]);
    }
    if (C.looked.size > 40) C.looked.clear();
    C.looked.set(t.word, out);
    return out;
  }
  // Runs one question over every cam. Gives { n, low, points, .. }: for each cam the weakest of its fits (0 = does not fit) and how good it is overall.
  function runOver(things) {
    const n = C.names.length, low = new Uint8Array(n), points = new Uint8Array(n), by = things.map(look), all = ' ' + things.map(t => t.word).join(' ') + ' ';
    const has2 = new Uint8Array(n), alike = new Uint8Array(n);   // one of the fits is only the start of a word / only looks like the name of a place
    let count = 0;
    for (let i = 0; i < n; i++) {
      let weakest = 3, sum = 0;
      for (let k = 0; k < by.length && weakest; k++) {
        const v = by[k].fits[i];
        if (v < weakest) weakest = v;
        if (v === 2) has2[i] = 1; else if (v === 1 && things[k].name) alike[i] = 1;
        sum += by[k].points[i];
      }
      if (!weakest) continue;
      low[i] = weakest; count++;
      points[i] = Math.min(250, sum + (things.length > 1 && C.names[i].indexOf(all) >= 0 ? 3 : 0));
    }
    return { n: count, low, points, has2, alike };
  }

  // Every word that is in the name of a cam, a place or a page, and how likely it is that somebody means it: what a mistyped word is compared with.
  function vocabulary() {
    if (C.vocabulary) return C.vocabulary;
    const words = new Map(), add = (s, by) => s.split(' ').forEach(w => { if (w.length > 3) words.set(w, (words.get(w) || 0) + by); });
    // A word that is the whole name of a country, a town or a page is likelier than one that is only a part of many names (Ireland before island).
    const title = s => { const w = s.trim(); if (w.length > 3 && w.indexOf(' ') < 0) add(w, 2000); else add(w, 5); };
    C.names.forEach(s => add(s, 1)); C.places.forEach(s => add(s, 5)); C.countries.forEach(title); C.kinds.forEach(title);
    if (readyPages()) P.rows.forEach(x => { if (x.p[3] !== 'Guide' && x.p[3] !== 'Right now') title(x.title); });
    if (readyTowns()) T.names.forEach(title);
    return C.vocabulary = words;
  }
  // The words it could have been, the likeliest first: { w, sure }. Only for words of five letters or more.
  // sure = two letters swapped places (pengiuns), or it is the name of a place or a page (irland, reykjavic). Any other word may well be
  // what somebody wanted to say, ducks is not a mistake for docks, so then we only ask.
  function meant(word, typing) {
    if (word.length < 5 || word.indexOf(' ') > 0) return [];
    const out = [], letters = s => s.split('').sort().join(), mine = letters(word);
    vocabulary().forEach((n, w) => {
      const same = w[0] === word[0] ? 3000 : 0;
      if (Math.abs(w.length - word.length) < 2 && oneOff(word, w)) out.push({ w, by: Math.min(n, 2900) + same + 500, sure: !!same && (n >= 2000 || letters(w) === mine) });
      else if (typing && same && word.length > 5 && w.length > word.length + 1 && (oneOff(word, w.slice(0, word.length)) || oneOff(word, w.slice(0, word.length + 1)))) out.push({ w, by: Math.min(n, 2900) + same });   // not finished typing yet
    });
    return out.sort((a, b) => b.by - a.by).slice(0, 5);
  }
  // A question in which nothing is known, with its typing mistakes put right: { words, sure }, or null when that does not help either.
  function putRight(things, typing) {
    const better = things.slice(), unsure = [];
    let some = false;
    things.forEach((t, k) => {
      if (things.length > 1 && runOver([t]).low.some(v => v > 1)) return;   // this word is known
      for (const m of meant(t.word, typing)) {   // the likeliest word that gives something, together with the other words
        better[k] = thing(m.w);
        if (runOver(better).n || townIn(better)) { some = true; if (!m.sure) unsure.push(m.w); return; }
      }
      better[k] = t;
    });
    if (!some) return null;
    // A word that makes a saying or a name together with the word next to it is sure as well: northern lights, san francisco.
    const words = better.map(x => x.word).join(' '), names = askedFor(words).map(t => t.word).filter(w => w.indexOf(' ') > 0).join(' ').split(' ');
    return { words, sure: unsure.every(w => names.indexOf(w) >= 0) };
  }

  // The town a question names, if we know where it is, and what else was asked: "beach near lisbon" gives Lisbon and [beach].
  function townIn(things, typing) {
    if (!readyTowns()) return null;
    const text = ' ' + things.map(t => spelt(t.word, LONG)).join(' ') + ' ';
    let best = null, size = 0;
    // The longest name wins; between two of the same length the town whose own name it is.
    for (const t of T.rows) t.called.forEach((c, k) => { if ((c.length > size || (c.length === size && !k)) && text.indexOf(' ' + c + ' ') >= 0) { best = { town: t, name: c }; size = c.length; } });
    if (!best && typing) {   // the start of a town's name, while it is being typed
      const s = text.trim();
      if (s.length > 3) for (const t of T.rows) if (t.called[0].indexOf(s) === 0) { best = { town: t, name: s }; break; }
    }
    if (!best) return null;
    // "Darwin Australia" is just Darwin: the name of its own country says nothing more.
    const rest = text.replace(' ' + best.name + ' ', ' ').trim(), land = ' ' + plain(best.town.country) + ' ';
    return { town: best.town, name: best.name, rest: rest ? askedFor(rest).filter(t => fit(land, t) < 3) : [] };
  }

  const RAD = Math.PI / 180;
  function km(la1, lo1, la2, lo2) {
    const a = Math.sin((la2 - la1) * RAD / 2), b = Math.sin((lo2 - lo1) * RAD / 2);
    return 12742 * Math.asin(Math.min(1, Math.sqrt(a * a + Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * b * b)));
  }
  // Cams close to a spot, the closest first: [[row, km], ..]. Only cams whose spot is known, and none that are resting.
  function near(lat, lon, far, things, not) {
    const fits = things && things.length ? runOver(things).low : null, out = [];
    C.rows.forEach((r, i) => {
      if (!r[8] || r[10] & 1 || (fits && !fits[i]) || (not && not.has(i))) return;
      const d = km(lat, lon, r[6], r[7]);
      if (d <= far) out.push([i, d]);
    });
    return out.sort((a, b) => a[1] - b[1]);
  }

  // When somebody asks for a town, a cam far away from it that only has the word in its name fits less: Venice Beach is not Venice, and Perth Amboy is not Perth.
  // So does a cam in another town of that name (London in Canada), unless we have none in the town itself. Within 500 km it may well be the same place, because
  // some names are those of a region (Höfn, South Iceland). Everything in a state of that name (New York) is as good.
  // alike: 1 = the start of a word (Faroe for Faro), 2 = this.
  function lookalikes(run, place) {
    const t = place.town, part = s => plain(s) === place.name, far = [];
    if (place.rest.length || !T.own.has(place.name) || (P && P.states.has(place.name))) return;
    let home = false;
    C.rows.forEach((r, i) => {
      if (run.low[i] < 2 || !r[8]) return;
      const d = km(t.lat, t.lon, r[6], r[7]);
      if (d <= Math.max(100, 2 * t.reach)) home = true; else far.push([i, d, part(r[1].split(/[,:(]/)[0]) || String(C.from.pls[r[11]] || '').split(',').some(part)]);
    });
    far.forEach(([i, d, called]) => { if (!called || (home && d > 500)) { run.low[i] = 1; run.alike[i] = 2; } });
  }

  // Everything there is to say about a question, or null when nothing was asked. All lists hold row numbers of WTC_ALL.cams, in the file's order.
  //   main     the cams that fit
  //   more     cams that may fit too: a word for that kind of cam, the word inside a longer one (fjord in Geirangerfjord), a name that only looks like it (Faroe for Faro), or another place of that name
  //   alike    the last two sorts of those once more
  //   points   how well each cam fits; higher is better
  //   fixed    the question with a typing mistake put right, when that is what was searched for
  //   guess    what it may have been, when we are not sure enough to search for that instead
  //   town     a town or region it names, with near = [[row, km], ..]: the closest cams that are not in main
  //   missing  the words we have nothing for in that town ("eye" in "london eye"): the lists are about the town alone then, and asked is its name
  function find(question, typing, right) {
    if (!readyCams()) return null;
    let things = askedFor(question), guess = '';
    if (!things.length) return null;
    let run = runOver(things), place = townIn(things, typing && !run.n);
    if (!run.n && !place) {   // no cam has the name of that place as a whole: try its words one by one
      const single = askedFor(question, true);
      if (single.length > things.length) { things = single; run = runOver(things); }
    }
    if (!right && !run.n && !place && !pageHits(things).full.length) {
      // Nothing at all. With the mistakes put right it is asked again as a whole, so that "nothern lights" finds all that "northern lights" finds.
      const better = putRight(things, typing), again = better && find(better.words, typing, true);
      if (again && again.main.length + again.near.length + again.more.length) {
        if (typing || better.sure) return Object.assign(again, { fixed: better.words });
        guess = better.words;
      }
    }
    if (place) lookalikes(run, place);
    const whole = [], started = [], loose = [], looseWhole = [], alike = [];
    for (let i = 0; i < run.low.length; i++) {
      const v = run.low[i];
      if (v === 3) whole.push(i); else if (v === 2) started.push(i); else if (v === 1) { if (run.alike[i]) alike.push(i); else { loose.push(i); if (!run.has2[i]) looseWhole.push(i); } }
    }
    // Whole words win. The start of a word only counts while there is no whole one: "paris" must not bring up every parish church.
    // And what only looks like the name of a place is never the answer, at most something that may fit too.
    const main = whole.length ? whole : started.length ? started : loose, names = whole.length ? alike.filter(i => run.alike[i] === 2) : alike;
    const more = (whole.length ? looseWhole : started.length ? loose : []).concat(names), out = { things, main, more, alike: names, all: run, fixed: '', guess, town: null, near: [], missing: '', asked: '' };
    if (place) {
      const have = new Set(main), t = place.town;
      out.town = t; out.rest = place.rest.map(x => x.word).join(' ');
      out.near = near(t.lat, t.lon, t.reach || (main.length ? 60 : 300), place.rest, have);
      if (!main.length && place.rest.some(x => !x.name) && !(out.near.length && out.near[0][1] <= Math.max(100, t.reach))) {
        // The town is known, but nothing like the rest is anywhere near it. Then the town itself is a better answer than a canal on the other side of the world.
        const asked = T.own.has(place.name) ? place.name : t.name, own = more.length > names.length ? null : find(asked, typing, true);
        if (own && own.main.length + own.near.length) return Object.assign(own, typing && out.rest.length < 3 ? {} : { missing: out.rest, asked });   // "london e" is still being typed
        out.near = [];
      } else if (!main.length && !out.near.length) {
        // Nothing around it: the ones that are not too far, or else simply the closest few. Their distance is always shown with them.
        out.near = near(t.lat, t.lon, 2e4, place.rest, have).filter((x, i) => i < 6 || (i < 24 && x[1] < 1500));
      }
      if (out.near.length && more.length) { const by = new Set(out.near.map(x => x[0])), not = i => !by.has(i); out.more = more.filter(not); out.alike = names.filter(not); }
    }
    return out;
  }

  // The best few cams for the list under the search field.
  function top(found, max, now) {
    const day = daylight(now), best = [];
    // One walk along the list, keeping the best few: quicker than sorting thousands of cams at every letter.
    for (let i = 0; i < found.all.low.length; i++) {
      if (!found.all.low[i] || found.all.alike[i]) continue;
      let k = found.all.points[i] * 10 + (C.rows[i][10] & 1 ? -200 : 0);
      const worst = best.length === max ? best[max - 1][1] : -999;
      if (k + 3 <= worst) continue;   // not good enough, not even in daylight: no need to work out where the sun is
      if (day(C.rows[i])) k += 3;
      if (k <= worst) continue;
      let at = best.length;
      while (at > 0 && best[at - 1][1] < k) at--;
      best.splice(at, 0, [i, k]);
      if (best.length > max) best.pop();
    }
    return best.map(x => x[0]);
  }

  // Pages that fit: those where every word fits first, then (for a question of several words) the best page for each single word.
  const WEIGHT = { Country: 0.6, State: 0.5, Region: 0.5, Place: 0.5, 'Kind of cam': 0.7, Theme: 0.55, 'Right now': 0.9, Page: 0.4, Guide: 0 };
  function pageHits(things, extra, typing) {
    let full = [];
    const part = things.map(() => null);
    if (!readyPages() || !things.length) return { full, part: [] };
    for (const x of P.rows) {
      let all = true, sum = 0, inTitle = 0, low = 3;
      things.forEach((t, k) => {
        const a = fit(x.title, t), here = x.p[3] === 'Country' && t.area && t.area.lands.size < 3 && t.area.lands.has(x.p[0]), b = here ? 3 : fit(x.other, t);   // here: Queensland is in Australia
        const v = Math.max(a > 1 ? a : 0, b === 3 ? 1.6 : b === 2 ? 1 : 0);
        if (a > 1) inTitle += t.word.split(' ').length;
        if (!v) all = false;
        sum += v; low = Math.min(low, Math.max(a, b));
        if (a === 3 && things.length > 1 && t.word.length > 2 && x.p[3] !== 'Guide' && !(P.names.has(x.title.trim()) && x.title.indexOf(' ' + t.word) > 0)) {   // "bay" alone is not Mobile Bay
          const s = 1 / x.words + (WEIGHT[x.p[3]] || 0) + Math.log10(1 + x.p[2]) * 0.2;
          if (!part[k] || s > part[k].s) part[k] = { s, x };
        }
      });
      if (all) full.push({ low, s: sum / things.length + 1.5 * Math.min(1, inTitle / x.words) + (WEIGHT[x.p[3]] || 0) + Math.log10(1 + x.p[2]) * 0.2 + (extra || []).filter(w => x.title.indexOf(' ' + w + ' ') >= 0).length, x });
    }
    // Here too: the start of a word only counts while there is no whole one, or while somebody is still typing.
    if (!typing && full.some(f => f.low === 3)) full = full.filter(f => f.low === 3);
    const whole = full.sort((a, b) => b.s - a.s).map(f => f.x);
    return { full: whole, part: part.filter((p, i) => p && whole.indexOf(p.x) < 0 && part.findIndex(q => q && q.x === p.x) === i).map(p => p.x) };
  }
  function pages(question, max, typing) {
    // Little words like "tonight" are not needed for a page to fit, but they do say which one of two is meant.
    const things = askedFor(question), hits = pageHits(things, plain(question).split(' ').filter(w => EMPTY.has(w) && w.length > 4), typing), out = hits.full.concat(hits.part);
    const place = P && townIn(things), page = (type, name) => P.rows.find(x => x.p[3] === type && x.p[0] === name && out.indexOf(x) < 0);
    if (place) {
      // "nyc" is the page of New York, the city. "Lisbon" has no page of its own, but Portugal has.
      const own = page('Place', place.town.name), home = page('Country', place.town.country);
      if (own) out.unshift(own);
      if (home && out.length < 3) out.push(home);
    }
    return out.slice(0, max).map(x => x.p);
  }

  // Where the sun is overhead right now (NOAA's short formula, good to a fraction of a degree). The same sums as globe.js.
  function sunAt(ms) {
    const d = new Date(ms), day = (ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5, g = 2 * Math.PI / 365 * day;
    const lat = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const slow = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    return { lat, lon: -(d.getUTCHours() * 60 + d.getUTCMinutes() + slow - 720) / 4 * RAD };
  }
  // Gives a function that says for a cam: true = the sun is up there now, false = it is not, null = we cannot know.
  // A cam without a known spot is somewhere among the other cams of its country and time zone. When the sun is up at all four corners of the box around
  // those, it is up for this cam too; when it is down at all four, it is dark. In between, or when there are no others, we do not know.
  let kept = null, boxes = null;
  function daylight(now) {
    now = now || Date.now();
    const A = window.WTC_ALL;
    if (kept && kept.at === now && kept.from === A) return kept.day;
    const s = sunAt(now), sin = Math.sin(s.lat), cos = Math.cos(s.lat), up = (lat, lon) => Math.sin(lat * RAD) * sin + Math.cos(lat * RAD) * cos * Math.cos(lon * RAD - s.lon) > 0;
    if (A && (!boxes || boxes.from !== A)) {
      boxes = { from: A, by: new Map() };
      A.cams.forEach(r => {
        if (!r[8] || r[2] < 0 || r[9] < 0) return;
        const k = r[2] + '|' + r[9], b = boxes.by.get(k);   // south, west, north, east
        if (b) { b[0] = Math.min(b[0], r[6]); b[1] = Math.min(b[1], r[7]); b[2] = Math.max(b[2], r[6]); b[3] = Math.max(b[3], r[7]); } else boxes.by.set(k, [r[6], r[7], r[6], r[7]]);
      });
    }
    const day = r => {
      if (r[8]) return up(r[6], r[7]);
      const b = boxes && boxes.by.get(r[2] + '|' + r[9]);
      if (!b) return null;
      const n = up(b[0], b[1]) + up(b[0], b[3]) + up(b[2], b[1]) + up(b[2], b[3]);
      return n === 4 ? true : n ? null : false;
    };
    kept = { at: now, from: A, day };
    return day;
  }

  const W = window.WTCFind = { plain, askedFor, find, top, pages, near, daylight, towns: readyTowns, inArea: n => (readyCams() && readyTowns() && T.areas.get(n) ? inArea(T.areas.get(n)) : null) };
  if (!window.document) return;   // the tests in Node stop here

  // ------------------------------------------------------------------ Part 3: loading

  const doc = document, root = doc.documentElement;
  const FILES = { all: ['/all.js', 'WTC_ALL'], places: ['/places.js', 'WTC_PLACES'], towns: ['/towns.js', 'WTC_TOWNS'] };
  const coming = {};
  // Fetches one of the lists, once. The promise fails when the file does not come or is not what it should be; asking again then tries again.
  function load(what) {
    const [src, name] = FILES[what], here = () => { const v = window[name]; return v && (what !== 'all' || (v.cams && v.cams.length)) ? v : null; };
    if (here()) return Promise.resolve(here());
    if (coming[what]) return coming[what];
    return coming[what] = new Promise((yes, no) => {
      const s = doc.createElement('script');
      // Without a connection the service worker answers with a page instead of the list, so "it loaded" is not enough: the list has to be there.
      const end = () => { if (here()) return yes(here()); coming[what] = null; s.remove(); no(new Error(src)); };
      s.src = src; s.async = true; s.onload = s.onerror = end;
      doc.head.appendChild(s);
    });
  }
  // Everything the search uses. The cams are what matters: the other two only make it better, so they may fail quietly.
  const loadAll = () => {
    const small = ['towns', 'places'].map(x => load(x).catch(() => {})), all = load('all');
    // The words that a typing mistake is compared with take a moment to collect, so that is done while nobody is waiting for it.
    Promise.all([all, ...small]).then(() => (window.requestIdleCallback || setTimeout)(() => { if (readyCams()) vocabulary(); }), () => {});
    return all;
  };

  // ------------------------------------------------------------------ Part 4: on screen

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // Some cam names have long dashes in them. On our pages a dash with spaces becomes a colon, any other one a hyphen.
  const tidy = s => String(s || '').replace(/\s+[–—]\s+/, ': ').replace(/\s+[–—]\s+/g, ', ').replace(/[–—]/g, '-');
  const many = (n, one, more) => n.toLocaleString('en') + ' ' + (n === 1 ? one : more || one + 's');
  // The same words for a cam everywhere: its picture, its place and what it is.
  const A = () => window.WTC_ALL;
  const picture = r => (r[4] === 0 ? 'https://i.ytimg.com/vi/' + r[5] + '/mqdefault.jpg' : r[5]);
  // foto-webcam.eu lets its pictures be shown where a click on the picture opens its own page. Cards do that; everywhere else those cams get a drawing.
  const ownPage = r => { const A = window.WTC_ALL, s = A && A.fw && A.fw[r[0]]; return s ? 'https://www.foto-webcam.eu/webcam/' + s + '/' : ''; };
  // Where windy.com also has the last picture by daylight: day.js shows that one while it is dark there.
  const byDay = r => (r[8] && (r[10] & 8 || String(r[5]).indexOf('/plain/current/') > 0) ? ` data-day="${r[6]},${r[7]}"${r[10] & 8 ? ` data-src="/thumbs/${r[0]}.jpg"` : ''}` : '');
  const placeOf = r => String(A().pls[r[11]] || A().cos[r[2]] || '').replace(/^(.+, .+), USA$/, '$1');   // "Monterey, California", but "Texas, USA"
  const kindOf = r => (r[3] >= 0 ? A().cats[r[3]][1] : '');
  const stateOf = r => (r[10] & 1 ? ['rest', 'RESTING'] : r[4] === 2 ? ['photo', 'PHOTO'] : ['live', 'LIVE']);
  const MILES = /^en-(?:us|gb)\b/i.test(navigator.language || '');
  function distance(d) {
    if (MILES) d *= 0.6214;
    if (d < 1.5) return 'close by';   // most spots are not known any better than this
    d = d < 10 ? Math.round(d) : d < 100 ? Math.round(d / 5) * 5 : Math.round(d / 10) * 10;
    return d.toLocaleString('en') + (MILES ? '\u00a0miles' : '\u00a0km') + '\u00a0away';   // spaces that keep the words on one line
  }
  const phone = () => window.matchMedia('(max-width: 719px)').matches;
  const el = (tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
  const PIN = icon('<path d="M12 21s7-6.2 7-11.6a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.4"/>');
  const ICONS = {
    Country: PIN, State: PIN, Region: PIN, Place: PIN,
    'Kind of cam': icon('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
    Guide: icon('<path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2Zm0 0v13"/>'),
    'Right now': icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    Page: icon('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Zm0 0v14m6-12v14"/>'),
    see: icon('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
  };
  ICONS.Theme = ICONS['Kind of cam'];
  const TYPE = { State: 'US state', Region: 'Region', Place: 'Place', Country: 'Country', 'Kind of cam': 'Kind of cam', Theme: 'Theme', Guide: 'Guide', 'Right now': 'Right now', Page: 'Page' };
  // Good places to start when nothing has been typed yet.
  const START = [['Beaches', '/kind/beach', 'Kind of cam', 'Sun, sea and surf'], ['Northern lights tonight', '/live/northern-lights', 'Right now', 'Where they can be seen'],
    ['Newest cams', '/new', 'Right now', 'Just added'], ['Map', '/map', 'Page', 'Cams on a world map']];
  const browse = q => '/browse' + (q ? '?q=' + encodeURIComponent(q) : '');

  // The list under one search field. The field in the header, the big one on the home page and the full-height search on phones all use this.
  let fields = 0;
  function suggestions(input, host, always) {
    const id = 'fd' + ++fields, box = el('div', 'fd-box'), list = el('div', 'fd-list'), say = el('p', 'fd-say');
    let open = false, at = -1, slow = 0, late = false, failed = false, rows = new Map();
    list.id = id; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Suggestions');
    say.setAttribute('role', 'status');
    box.append(list, say); box.hidden = true; host.appendChild(box);
    const set = o => { for (const k in o) input.setAttribute(k, o[k]); };
    set({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': id, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });

    // A line is kept and used again while it stays the same, so that pictures do not flicker while you type. (The same cam can be 10 miles from one town and 120 from another.)
    const line = (href, cls, html) => {
      const key = href + cls + html;
      let a = rows.get(key);
      if (!a) { a = el('a', 'fd-row ' + cls, html); a.href = href; a.tabIndex = -1; a.setAttribute('role', 'option'); if (rows.size > 300) rows = new Map(); rows.set(key, a); }
      return a;
    };
    const pageLine = p => line(p[1], 'fd-page', `<span class="fd-ic">${ICONS[p[3]] || PIN}</span><span class="fd-txt"><b>${esc(tidy(p[0]))}</b> <i>${TYPE[p[3]] || ''}</i></span>${p[2] ? `<span class="fd-n">${many(p[2], 'cam')}</span>` : ''}`);
    const startLine = p => line(p[1], 'fd-page fd-start', `<span class="fd-ic">${ICONS[p[2]]}</span><span class="fd-txt"><b>${p[0]}</b> <i>${p[3]}</i></span>`);
    const camLine = (i, km) => {
      const r = A().cams[i], s = stateOf(r);
      return line('/cam/' + r[0], 'fd-cam' + (km == null ? '' : ' fd-near'), `<span class="fd-pic"><img src="${esc(picture(r))}"${byDay(r)} alt="" width="96" height="54"></span><span class="fd-txt"><b>${esc(tidy(r[1]))}</b><i><em class="${s[0]}">${s[1]}</em> ${esc(placeOf(r) || kindOf(r))}${km == null ? '' : ', ' + distance(km)}</i></span>`);
    };
    const title = t => { const e = el('p', 'fd-t'); e.textContent = t; e.setAttribute('role', 'presentation'); return e; };

    // What to show for what is in the field now.
    function draw() {
      const q = input.value.trim(), out = [];
      let told = '';
      const group = (t, lines) => { if (lines.length) out.push(title(t), ...lines); };
      if (!plain(q)) {   // nothing typed yet, or only signs
        out.push(title('Good places to start'), ...START.map(startLine));
      } else {
        const found = find(q, true), asked = found && (found.fixed || found.asked) || q, pg = pages(found && found.fixed || q, 6, true);
        if (found && found.fixed && !found.missing) out.push(title(`Nothing for “${q}”. Did you mean “${found.fixed}”?`));
        group('Places', pg.map(pageLine));
        if (found) {
          // What is really called that, then what is close to it, then (for the name of a place) one or two that only look like it.
          const best = top(found, 8), may = found.alike.slice(0, best.length < 6 ? 2 : 8 - best.length), by = found.near.slice(0, 8 - best.length - may.length);
          const says = found.missing || (by.length && !best.length) ? nothingHere(asked, found).join('. ') : '', around = by.filter(x => isClose(found, x)), far = by.slice(around.length), row = x => camLine(x[0], x[1]);
          group(best.length && says || 'Cams', best.map(i => camLine(i)));
          group(best.length ? closeTo(found) : says, around.map(row));
          group(around.length ? 'Further away' : says, far.map(row));
          group(best.length + by.length ? 'These may fit too' : `Nothing is called “${asked}”, but these may fit`, may.map(i => camLine(i)));
          const all = found.main.length + found.more.length, left = best.length ? all > best.length + may.length : all + found.near.length > by.length + may.length;
          if (left) out.push(line(browse(asked), 'fd-all', `<span class="fd-ic">${ICONS.see}</span><span class="fd-txt"><b>See all ${best.length ? many(all, 'cam') + ' ' : ''}for “${esc(asked)}”</b></span>`));
          const n = best.length + by.length + may.length;
          if (!n && !pg.length) out.push(title(`Nothing found for “${q}”. Check the spelling, or start here:`), ...START.map(startLine));
          told = [pg.length && many(pg.length, 'place'), n && many(n, 'cam')].filter(Boolean).join(' and ') || 'Nothing found';
        } else if (failed) {
          const p = title('The list of cams did not arrive. '), b = el('button', 'fd-again', 'Try again');
          b.type = 'button'; b.onclick = () => { failed = false; fetch(); input.focus(); }; p.appendChild(b); out.push(p); told = p.textContent;
        } else if (late) { out.push(title('Getting the list of cams. This takes a little longer on a slow connection.')); }
      }
      list.replaceChildren(...out);
      if (window.WTCDay) window.WTCDay(list);
      list.querySelectorAll('.fd-row').forEach((a, i) => { a.id = id + '-' + i; });
      point(-1);
      list.scrollTop = 0;
      if (say.textContent !== told) say.textContent = told;
    }
    function fetch() {
      clearTimeout(slow); late = false;
      if (window.WTC_ALL && window.WTC_PLACES && window.WTC_TOWNS) return;
      slow = setTimeout(() => { late = true; if (open) draw(); }, 900);
      load('places').then(again, () => {}); load('towns').then(again, () => {});
      loadAll().then(() => { failed = false; again(); }, () => { failed = true; again(); }).then(() => clearTimeout(slow));
    }
    const again = () => { if (open) draw(); };

    // The line the arrow keys are on. The cursor stays in the field; screen readers follow aria-activedescendant.
    function point(n) {
      const all = list.querySelectorAll('.fd-row');
      if (all[at]) { all[at].classList.remove('on'); all[at].removeAttribute('aria-selected'); }
      at = n;
      if (all[n]) { all[n].classList.add('on'); all[n].setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', all[n].id); all[n].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
    }
    // Where the list goes and how high it may be: it ends above the bottom of the window, or above the keyboard of a tablet.
    function place() {
      if (!open || always) return;
      const f = host.getBoundingClientRect(), tall = window.visualViewport ? visualViewport.height : window.innerHeight, wrap = host.classList.contains('hd-find') && host.closest('.wrap');
      list.style.maxHeight = Math.max(280, Math.min(760, tall - f.bottom - 26)) + 'px';
      if (!wrap) return;
      // The field in the header is narrow, its list is wider: it starts where the field starts if there is room, and never goes past the end of the header.
      const room = wrap.getBoundingClientRect().right - parseFloat(getComputedStyle(wrap).paddingRight) - f.left, w = Math.min(560, Math.max(room, 500));
      box.style.width = w + 'px'; box.style.left = Math.min(0, room - w) + 'px';
    }
    window.addEventListener('resize', place); if (window.visualViewport) visualViewport.addEventListener('resize', place);
    function show() {
      if (open) return;
      open = true; box.hidden = false; input.setAttribute('aria-expanded', 'true'); place();
      load('places').then(again, () => {});
      if (input.value.trim()) fetch();
      draw(); searching(true);
    }
    // The full-height search on phones is one big list, so its list only goes away together with it (forced).
    function hide(forced) {
      if (!open || (always && !forced)) return;
      open = false; box.hidden = true; point(-1); input.setAttribute('aria-expanded', 'false'); searching(false);
    }
    input.addEventListener('input', () => { if (input.value.trim()) fetch(); if (open) draw(); else show(); });
    input.addEventListener('keydown', e => {
      const n = list.querySelectorAll('.fd-row').length;
      if (e.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) return show();
        const step = e.key === 'ArrowDown' ? 1 : -1;   // -1 is "back in the field", so the keys go round through it
        point(at + step >= n ? -1 : at + step < -1 ? n - 1 : at + step);
      } else if (e.key === 'Enter' && open && at >= 0) { e.preventDefault(); const a = list.querySelectorAll('.fd-row')[at]; if (e.ctrlKey || e.metaKey) window.open(a.href, '_blank', 'noopener'); else a.click(); }
    });
    // A press on a line must not take the cursor out of the field (Safari would close the list before the click arrives).
    list.addEventListener('mousedown', e => { if (e.target !== list && !e.target.closest('button')) e.preventDefault(); });
    pictures(list, img => { img.style.visibility = 'hidden'; });
    return { show, hide, draw, isOpen: () => open };
  }
  // "the Lake District", "the Isle of Skye", but just "Lisbon".
  const the = name => (/(District|Coast|Islands|Mountains|Lakes|Canal|Canyon|Riviera|Keys|Banks|Tatras|Dolomites|Seychelles|Galapagos|Serengeti|Causeway)$|^(Isle of|Cliffs of|Costa|Great Wall)\b/.test(name) ? 'the ' : '') + name;
  const closeTo = found => found.town ? 'Close to ' + the(found.town.name) : '';
  const isClose = (found, x) => x[1] <= Math.max(60, found.town.reach);   // km: what is still called close to a town
  // What to say when nothing has the name of the town that somebody asked for, or when we only have the town: [title, the line under it].
  // We never say that there is no cam, or that these are the closest of all: the spot of some of our cams is not known.
  function nothingHere(q, found) {
    const t = found.town, name = the(t.name), close = found.near.length && found.near[0][1] <= (t.reach || 15), map = 'These are the closest ones on our map.';
    if (found.missing) return [`Nothing for “${found.missing}” near ${name}`, found.main.length ? `These are our cams for “${found.asked}”.` : close ? `These cams are close to ${name}.` : `These are the cams closest to ${name} on our map.`];
    if (close) return [`Cams ${found.rest ? `for “${found.rest}” ` : ''}${t.reach ? 'in and around' : 'close to'} ${name}`, 'The closest ones come first.'];
    return ['We have not found a cam for ' + (plain(q) === plain(t.name) ? name : `“${q}”`) + ' yet', map];
  }
  // Pictures that do not come. YouTube answers with a small grey one when a video has none, and says "fine", so its size gives it away.
  function pictures(where, missing) {
    where.addEventListener('error', e => { if (e.target.tagName === 'IMG') missing(e.target); }, true);
    where.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.naturalWidth === 120 && /ytimg/.test(i.src)) missing(i); }, true);
  }
  // Tells other scripts that somebody is searching, so that Auto surf on the cam pages can wait: true when a list opens, false when it closes.
  const searching = on => doc.dispatchEvent(new CustomEvent('wtc:searching', { detail: on }));

  // Enter in a search field. The browse page answers itself, without loading a page (it listens for wtc:search and calls preventDefault).
  const answered = (q, over) => !doc.dispatchEvent(new CustomEvent('wtc:search', { detail: { q, over }, cancelable: true }));

  // Calls what() when somebody presses, or moves with the Tab key, outside of box. A press inside a player (a page of another site in a frame)
  // is not heard here: all we notice is that the window loses the focus to that frame.
  function outside(box, what) {
    const away = e => { if (!box.contains(e.target)) what(); };
    doc.addEventListener('pointerdown', away); doc.addEventListener('focusin', away);
    window.addEventListener('blur', () => setTimeout(() => { const a = doc.activeElement; if (a && a.tagName === 'IFRAME' && !box.contains(a)) what(); }));
  }

  // A field in the page, with its list under it.
  const attached = new Map();
  function attach(input) {
    if (attached.has(input)) return attached.get(input);
    const form = input.form, host = form || input.parentElement, s = suggestions(input, host);
    attached.set(input, s); host.classList.add('fd-host');
    const clear = host.querySelector('.fd-x') || host.appendChild(el('button', 'fd-x', icon('<path d="M6 6l12 12M18 6 6 18"/>')));
    clear.type = 'button'; clear.setAttribute('aria-label', 'Clear the search');
    // The clear button sits at the end of the field, whatever its size is and whatever comes after it (a "Search" button, for example).
    const full = () => {
      clear.hidden = !input.value;
      if (clear.hidden) return;
      const h = host.getBoundingClientRect(), f = input.getBoundingClientRect();
      clear.style.right = h.right - f.right - host.clientLeft + 1 + 'px'; clear.style.top = f.top - h.top - host.clientTop + (f.height - 44) / 2 + 'px';
      if (parseFloat(getComputedStyle(input).paddingRight) < 44) input.style.paddingRight = '46px';
    };
    // The field also gets another size without the window changing: when the lettering of the page arrives.
    full(); input.addEventListener('input', full); if (window.ResizeObserver) new ResizeObserver(full).observe(input); else window.addEventListener('resize', full);
    clear.addEventListener('click', () => { input.value = ''; full(); input.focus(); if (s.isOpen()) s.draw(); else s.show(); });
    // On a phone the whole screen is used, so a tap or a letter in the field goes there.
    const start = () => { if (phone()) sheet.open(input.value, input); else s.show(); };
    s.fill = q => { input.value = q; full(); };
    input.addEventListener('click', start);
    input.addEventListener('focus', () => { if (!phone()) s.show(); });
    input.addEventListener('input', () => { if (phone()) { s.hide(); sheet.open(input.value, input); } });
    input.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (s.isOpen()) s.hide(); else if (input.value) { input.value = ''; full(); } else input.blur();
      e.preventDefault();
    });
    outside(host, () => s.hide());
    // Coming back with the Back button, browsers can show the page as it was left. Then the list must not lie over it.
    window.addEventListener('pageshow', e => { if (e.persisted && s.isOpen()) { s.hide(); input.blur(); } });
    if (form) form.addEventListener('submit', e => { const q = input.value.trim(); if (answered(q)) { e.preventDefault(); s.hide(); input.blur(); } else if (!q) { e.preventDefault(); location.href = '/browse'; } });
    return s;
  }

  // The full-height search on phones. The back button closes it, like people expect from something that covers the whole screen.
  const sheet = (() => {
    let box, input, s, opener, on = false;
    const fit = () => { const v = window.visualViewport; if (on && v) { box.style.height = v.height + 'px'; box.style.top = v.offsetTop + 'px'; } };   // the part the keyboard leaves free
    function make() {
      box = el('div', 'fs', `<form class="fs-bar" action="/browse" role="search"><button type="button" class="fs-back" aria-label="Close the search">${icon('<path d="M19 12H5m6.5-6.5L5 12l6.5 6.5"/>')}</button>
<input name="q" type="search" enterkeyhint="search" placeholder="Place or kind of cam" aria-label="Search the cams"><button type="button" class="fd-x" aria-label="Clear the search" hidden>${icon('<path d="M6 6l12 12M18 6 6 18"/>')}</button></form>`);
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search');
      input = box.querySelector('input'); s = suggestions(input, box, true);
      const x = box.querySelector('.fd-x'), full = () => { x.hidden = !input.value; };
      input.addEventListener('input', full); x.onclick = () => { input.value = ''; full(); s.draw(); input.focus(); };
      box.querySelector('.fs-back').onclick = back;
      box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (answered(q, true)) { close(); return; } leave(browse(q)); });
      // The search is a step of its own in the history, so a page that is opened from it takes its place: Back then goes to the page underneath.
      box.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); leave(a.href); });
      box.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); back(); }
        if (e.key === 'Tab') { const f = Array.from(box.querySelectorAll('button:not([hidden]), input')), i = f.indexOf(doc.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
      });
      box.querySelector('.fd-box').addEventListener('touchmove', () => { if (doc.activeElement === input) input.blur(); }, { passive: true });   // scrolling the list puts the keyboard away
      doc.body.appendChild(box);
    }
    const leave = url => location.replace(url);
    function open(q, from, select) {
      if (on) return;
      if (!box) make();
      on = true; opener = from || null; box.hidden = false; root.classList.add('fs-on');
      input.value = q || ''; box.querySelector('.fd-x').hidden = !input.value;
      input.focus(); if (select) input.select(); s.show(); s.draw(); fit();
      history.pushState(Object.assign({}, history.state, { wtcSearch: 1 }), '');
    }
    function close() {
      if (!on) return;
      const here = box.contains(doc.activeElement) || doc.activeElement === doc.body;   // the browse page may have moved the focus to its answer
      on = false; box.hidden = true; root.classList.remove('fs-on'); s.hide(true);
      if (opener && opener.matches('input')) opener.blur(); else if (opener && here) opener.focus({ preventScroll: true });
    }
    function back() { if (history.state && history.state.wtcSearch) history.back(); else close(); }
    window.addEventListener('popstate', () => close());
    window.addEventListener('pageshow', e => { if (e.persisted) close(); });
    if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
    return { open, isOpen: () => on };
  })();

  // Opens the search from anywhere: the field in the header when it is there, the full-height search on phones.
  function openSearch(from, q) {
    const field = doc.querySelector('.top input[data-find]');
    if (!phone() && field && field.offsetParent) { if (typeof q === 'string') { field.value = q; field.dispatchEvent(new Event('input')); } field.focus(); field.select(); }
    else sheet.open(typeof q === 'string' ? q : field ? field.value : '', from && from.nodeType ? from : null, true);   // on the browse page the field holds the question of that page
  }

  // The small tools the browse, favourites and widget pages share with the search.
  const fill = (input, q) => { if (input) attach(input).fill(q); };   // puts words in a field without opening its list
  Object.assign(W, { load, loadAll, open: q => openSearch(null, q), attach, fill, esc, tidy, many, picture, byDay, ownPage, placeOf, kindOf, stateOf, typeOf: p => TYPE[p[3]] || '', distance, pictures, nothingHere, closeTo, isClose, browse });

  // ---- The header: search, menu, heart ----
  function start() {
    const header = doc.querySelector('.top');
    doc.querySelectorAll('input[data-find]').forEach(attach);
    doc.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-search]');
      if (b && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openSearch(b); }
    });
    // "/" goes to the search, as on many sites, unless somebody is typing or the header is not there (the wall in its full-screen mode).
    doc.addEventListener('keydown', e => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || sheet.isOpen() || !(header && header.offsetParent)) return;
      if (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault(); openSearch(null);
    });

    if (!header) return;
    // The cam pages and the wall have keys of their own (space = another cam). They must not hear the keys that are pressed in the header.
    header.addEventListener('keydown', e => { if (e.key !== '/' || /^INPUT$/.test(e.target.tagName)) e.stopPropagation(); });

    // The menu is a <details>, so it also works without this script. Here it learns to close itself.
    const menu = header.querySelector('.hd-menu');
    if (menu) {
      const shut = () => { menu.open = false; };
      outside(menu, shut);
      menu.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { shut(); menu.querySelector('summary').focus(); } });
      window.addEventListener('pageshow', e => { if (e.persisted) shut(); });
    }
    // Where we are now.
    const here = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    header.querySelectorAll('.hd-nav a, .hd-list a').forEach(a => { const p = a.pathname.replace(/\/$/, ''); if (p && (here === p || (/^\/(live|guide)$/.test(p) && here.indexOf(p + '/') === 0))) a.setAttribute('aria-current', 'page'); });

    // The heart shows how many cams are saved on this device. Saving happens in other scripts, so look again after every click.
    let last = -1;
    const heart = () => {
      let n = 0;
      try {
        const list = k => { const a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; }, gone = list('wtc_gone');   // wtc_gone: see favourites.js
        n = list('wtc_favs').filter(id => gone.indexOf(id) < 0).length;
      } catch (e) { /* nothing saved, or no storage */ }
      if (n === last) return;
      last = n;
      header.querySelectorAll('[data-saved]').forEach(b => { b.textContent = n || ''; });
      const a = header.querySelector('.hd-fav');
      if (a) { a.classList.toggle('on', n > 0); a.setAttribute('aria-label', n ? 'Favourites, ' + n + ' saved' : 'Favourites'); }
    };
    heart();
    doc.addEventListener('click', () => setTimeout(heart, 60)); window.addEventListener('storage', heart); window.addEventListener('pageshow', heart);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
