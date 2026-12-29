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
    'webcam webcams stream streams streaming video videos feed feeds view views please best good right now today tonight watching looking').split(' '));
  // Words for what happens there: "planes landing", "volcano erupting". Hardly any name has them, so when they are the reason that almost nothing is found, we look without them.
  const DOING = new Set(('landing erupting falling spotting flying walking swimming sleeping feeding eating nesting hatching playing running moving passing arriving leaving departing sailing docking ' +
    'boarding crashing breaking blowing melting glowing').split(' '));
  // Real words that look like another word with a typing mistake: a storm is not a stork, a koala is not Kuala Lumpur, and whoever types poodle does not mean Poole.
  // They are never put right. (Found by asking for 1,500 everyday words, one by one. Nothing else in the search uses this list.)
  const REAL = new Set(('storm storms panda pandas koala koalas pizza rocket rockets meteor meteors flood floods sleet frost cloudy midday planet planets tides burning beast dingo pheasant quail doves robins starling swallows ' +
    'gulls marmot mouse ferret poodle salmon manta worms terrapin caiman cobra leaves season hangar boeing metro driver motel hostel bakery graves ballet dancer party choir rugby skate poker pasta bread cakes cookie candy ' +
    'bagel bacon carrot beans beers vodka girls crowd crowds riots bonfire scary witch weird lovely towel bench stairs short mayan colors sleep growing cooking baking robin swallow person money').split(' '));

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
   'christmas|xmas;christmas market|christmas markets>weihnachtsmarkt|christkindlmarkt|christkindl markt;christmas tree|christmas trees|xmas tree|xmas trees;' +
   'christmas lights|xmas lights>christmas tree|christmas trees|christmas market|christmas markets;santa claus|father christmas;' +
   'new year|new years|new years eve|new year eve|new years day|happy new year|nye;ball drop|ball dropping;' +
   'airport|airports>aeropuerto|aeroporto|flughafen|runway;plane|planes|airplane|airplanes|aeroplane|aeroplanes|aircraft>airport|airports|runway|aeropuerto|aeroporto|flughafen;' +
   'geyser|geysers>geysir|hot spring|hot springs;rocket|rockets|rocket launch|rocket launches>launch pads|launch tower|starship|starbase;train|trains|railway|railways|railroad|railcam|railcams>bahnhof;' +
   'bird|birds>eagle|eagles|osprey|ospreys|owl|owls|falcon|falcons|stork|storks|puffin|puffins|heron|herons|penguin|penguins|hummingbird|hummingbirds|kestrel|albatross|condor|swans|bird feeder|nest;' +
   'cat|cats|kitten|kittens;dog|dogs|puppy|puppies;fish>aquarium|reef|underwater;safari|safaris>waterhole|kruger|masai mara|amboseli;' +
   'planes trains|planes and trains>plane|planes|train|trains|airport|railway;cruise|cruises|cruise ship|cruise ships>bridge cam;castle|castles>schloss|burg|chateau|castello|castillo|castelo;' +
   'church|churches>cathedral|chapel|abbey|parish|basilica|kirche;cathedral|cathedrals>duomo|kathedrale|catedral|cattedrale|domkirche;western wall|wailing wall;lighthouse|lighthouses>faro|phare|leuchtturm|farol;' +
   'waterfall|waterfalls>falls|wasserfall|cascata;bridge|bridges>brucke|ponte|puente;square|squares>plaza|piazza|platz|marktplatz|praca|rynek;' +
   'market|markets>markt|marktplatz|mercado|mercato;lake|lakes>lago|loch|lac;island|islands|isle>isla|insel|ilha;volcano|volcanoes|volcanos>volcan|vulkan;temple bar>dublin')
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
    const known = s => SAME.has(s) || (C && C.things.has(s)) || (!apart && ((readyTowns() && T.names.has(spelt(s, LONG))) || (readyPages() && P.names.has(s))));
    for (let i = 0; i < words.length;) {
      let n = Math.min(PHRASE, words.length - i);
      while (n > 1 && !known(words.slice(i, i + n).join(' '))) n--;
      things.push(thing(words.slice(i, i + n).join(' ')));
      i += n;
    }
    const telling = things.filter(t => !EMPTY.has(t.word) && !/^20[23]\d$/.test(t.word));   // "new year 2027"
    return (telling.length ? telling : things).slice(0, 6);
  }
  function thing(word) {
    const long = spelt(word, LONG), towns = readyTowns();
    // The name of a town, a region or a country only fits when it is there as it is: Lagos is not many lagos (lakes), and Faro is not the start of Faroe.
    const name = !!(towns && towns.own.has(long)) || !!(readyPages() && P.names.has(word));
    const all = new Set([word, ...(SAME.get(word) || []), ...(name ? [] : oneOrMany(word))]);
    if (word.indexOf(' ') > 0) all.add(long).add(spelt(long, SHORT));
    if (towns) (towns.equal.get(long) || []).forEach(w => all.add(w));
    if (towns && towns.sights.has(long)) all.add(word + 's');   // Disneyland's
    // A sea lion is no lion, a sea cow no cow, and a prairie dog no dog.
    const not = /^(?:lion|cow|horse|dog)s?$/.test(word) ? / (?:sea (?:lion|cow|horse)|prairie dog)s?(?= )/g : null;
    return { word, name, not, start: ' ' + word, whole: Array.from(all, w => ' ' + w + ' '), inside: word.length > 4 && word.indexOf(' ') < 0 ? word : '', area: towns ? towns.areas.get(long) : undefined };
  }

  // How well one thing fits a text (plain words with a space at both ends).
  // 3 = the whole word, 2 = the start of a word, 1 = only inside a longer word, 0 = not there. For the name of a place the start of a word is worth only 1.
  function fit(text, t) {
    if (t.not) text = text.replace(t.not, ' ');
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

  const FLIES = / (?:air|airports?|airfield|airstrip|runways?|(?:sea)?planes?|aircraft|jets?|zeppelins?) |aero|aviat|flug(?:hafen|platz)|helicop|helid|helip/;
  function readyCams() {
    const A = window.WTC_ALL;
    if (!A || !A.cams || !A.cams.length) return null;
    if (C && C.from === A && C.withPages === !!window.WTC_PLACES) return C;
    const pad = s => ' ' + plain(s) + ' ', kindWords = {};
    // "Other words people use" for each kind of cam (boats for harbours, slopes for snow): a weaker reason to show a cam than its own name.
    (window.WTC_PLACES || []).forEach(p => { const m = /^\/kind\/([a-z-]+)$/.exec(p[1]); if (m) kindWords[m[1]] = ' ' + plain(p[4]) + ' '; });
    const names = C && C.from === A ? C.names : A.cams.map(r => pad(r[1]));   // one plain lower-case string for each cam
    // "Planes & trains" is one kind on the site, but whoever asks for a train does not mean an airport. So here they are two: the trains keep the place of the kind, the planes come at the end.
    const both = A.cats.findIndex(k => k[0] === 'transport'), land = k => k[0] === 'transport';
    C = {
      from: A, withPages: !!window.WTC_PLACES, rows: A.cams, names,
      places: A.pls.map(pad), countries: A.cos.map(pad), kinds: A.cats.map(k => (land(k) ? ' trains ' : pad(k[1]))).concat(' planes '), kindWords: A.cats.map(k => (land(k) ? ' train railway ' : kindWords[k[0]] || ' ')).concat(' airport plane '),
      kindOf: A.cams.map((r, i) => (r[3] === both && FLIES.test(names[i]) ? A.cats.length : r[3])),
      looked: new Map(), vocabulary: null, things: new Map(), wild: A.cats.findIndex(k => k[0] === 'wildlife'),
    };
    // What is to be seen on a cam although its name does not say so, from the sentence on its page: "palm trees", "clock tower" (src/see-words.js).
    (A.sees || []).forEach(s => { let at = 0; const x = { rows: s[1].map(d => at += d), animal: !!s[2] }; s[0].split('|').forEach(w => C.things.set(w, x)); });
    regions();
    return C;
  }
  // The regions with a page of their own bring the list of their cams with them: "bavaria" is all of them, Munich too, and not only the cams that have the word in their name.
  function regions() {
    if (C && T) (C.from.rgs || []).forEach(g => {
      const n = canon(g[1]); if (T.own.has(n)) return;   // the name of a town, or it is known already (Scotland)
      T.areas.set(n, { name: g[1], page: g[0], lands: new Set(g[2].map(i => C.from.cos[C.rows[i][2]])), cams: null }); T.names.add(n); T.own.add(n);
    });
  }
  function readyPages() {
    const L = window.WTC_PLACES;
    if (!L) return null;
    if (P && P.from === L) return P;
    const seen = new Set();
    // The UK has "Northern Ireland" among its other words. Whoever asks for Ireland does not mean the UK, so it is found by its region instead (see pageHits).
    P = { from: L, names: new Set(L.filter(p => /^(Country|State|Place)$/.test(p[3])).map(p => plain(p[0]))), states: new Set(L.filter(p => p[3] === 'State').map(p => plain(p[0]))), rows: L.filter(p => !seen.has(p[1]) && seen.add(p[1])).map(p => ({ p, title: ' ' + plain(p[0]) + ' ', other: (' ' + plain(p[4]) + ' ').replace(' northern ireland ', ' '), about: p[4] && p[4].indexOf('|') > 0 ? p[4].split('|').map(plain) : null, words: plain(p[0]).split(' ').filter(w => !EMPTY.has(w)).length || 1 })) };
    return P;
  }
  const canon = s => spelt(plain(s), LONG).replace(/^the /, '');
  function readyTowns() {
    const L = window.WTC_TOWNS;
    if (!L) return null;
    if (T && T.from === L) return T;
    T = { from: L, rows: [], names: new Set(), own: new Set(), sights: new Set(), equal: new Map(), areas: new Map() };   // own = only the real names, not the words that point to a town
    const add = (t, more) => {
      // A name with ">" in front points to the town, but is not another name for it (see src/towns.js).
      const others = t[4] ? t[4].split('|') : [], same = [canon(t[0])].concat(others.filter(n => n[0] !== '>').map(canon));
      T.rows.push(Object.assign({ name: t[0], country: t[1], lat: t[2], lon: t[3], reach: t[5] || 0, own: same.length, called: same.concat(others.filter(n => n[0] === '>').map(canon)) }, more));
      same.forEach(n => { T.own.add(n); if (more) T.sights.add(n); });
      if (same.length > 1) same.forEach(n => T.equal.set(n, (T.equal.get(n) || []).concat(same)));
    };
    L.towns.forEach(t => add(t));
    // Famous sights: home = the town page that goes with it, cams = the ones that show it although their name does not say so.
    (L.sights || []).forEach(s => add([s[0], s[1], s[2], s[3], s[4], s[6]], { sight: true, home: s[5], cams: s[7] || [] }));
    L.areas.forEach(a => [a[0]].concat(a[1] ? a[1].split('|') : []).forEach((n, i, all) => {
      const area = i ? T.areas.get(canon(all[0])) : { name: a[0], lands: new Set(a[2]), shape: a[3], without: a[4] ? a[4].split('|') : [], cams: null };
      T.areas.set(canon(n), area);
    }));
    T.rows.forEach(t => t.called.forEach(n => T.names.add(n)));
    T.areas.forEach((a, n) => { T.names.add(n); T.own.add(n); });
    regions();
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
    if (a.page) {   // a region with a page: its cams are in the list
      const g = (C.from.rgs || []).find(x => x[0] === a.page), its = new Set(g ? g[2] : []);
      a.for = C.from;
      return a.cams = Uint8Array.from(C.rows, (r, i) => (its.has(i) ? 1 : 0));
    }
    const not = a.without.map(n => T.areas.get(plain(n))).filter(Boolean).map(inArea), lands = C.from.cos.map(c => a.lands.has(c));
    a.for = C.from;
    return a.cams = Uint8Array.from(C.rows, (r, i) => r[2] >= 0 && lands[r[2]] && (a.shape ? r[8] && inside(a.shape, r[6], r[7]) : !not.length || r[8]) && !not.some(n => n[i]) ? 1 : 0);
  }

  // Who asks for one of these wants to see the animal: not the Lions Gate Bridge, Horse Creek Road or a ski lodge called Eagle.
  const BEASTS = ' animal bird eagle osprey owl falcon stork puffin heron penguin hummingbird kestrel condor vulture macaw parrot swan crane bear panda lion tiger leopard elephant giraffe zebra rhino hippo monkey ape gorilla chimpanzee meerkat ' +
    'kangaroo koala wolf fox deer elk moose bison buffalo cow horse pony donkey sheep goat pig cat kitten dog puppy rabbit squirrel beaver otter seal sea lion walrus manatee whale dolphin shark ray fish jellyfish turtle tortoise crocodile alligator snake bee ';
  // How well one thing fits every cam: { fits, points, kin }. It is kept, because most letters somebody types only change the last word of the question.
  // kin = the word is in the name of the cam, and it is that kind of cam too (2 = and it is an animal that is not just part of the name of the place).
  const PTS = { name: [0, 2, 6, 10], place: [0, 1, 5, 9], kind: [0, 1, 4, 8] };
  function look(t) {
    if (C.looked.has(t.word)) return C.looked.get(t.word);
    const n = C.names.length, out = { fits: new Uint8Array(n), points: new Uint8Array(n), kin: new Uint8Array(n) }, area = t.area ? inArea(t.area) : null;
    // Places, countries and kinds are shared by many cams, so each is looked at once.
    const place = C.places.map(s => fit(s, t)), country = C.countries.map(s => fit(s, t)), kind = C.kinds.map((s, i) => { const v = fit(s, t); return v > 1 ? v : fit(C.kindWords[i], t) > 1 ? 1 : 0; });
    // For a whole country or state a cam is no better when it also has that in its name. (New York is a town as well.)
    const wide = !!t.area || C.countries.indexOf(t.start + ' ') >= 0 || !!(P && P.states.has(t.word) && !(T && T.rows.some(x => x.called[0] === t.word))), most = wide ? PTS.place[3] : 99;
    const zoo = t.whole.some(w => BEASTS.indexOf(w) >= 0) ? C.from.cats.findIndex(k => k[0] === 'wildlife') : -2;
    for (let i = 0; i < n; i++) {
      const r = C.rows[i], a = fit(C.names[i], t), p = Math.max(area && area[i] ? 3 : r[11] >= 0 ? place[r[11]] : 0, r[2] >= 0 ? country[r[2]] : 0), d = r[3] >= 0 ? kind[C.kindOf[i]] : 0;
      out.fits[i] = Math.max(a, p, d); out.points[i] = Math.min(most, Math.max(PTS.name[a], PTS.place[p], PTS.kind[d]));
      if (a === 3) out.kin[i] = r[3] === zoo && !p ? 2 : d || r[3] === zoo ? 1 : 0;   // (Big Bear Lake has no bears, but a nest of eagles)
    }
    // The sentence about it says that this can be seen there: as good as a whole word, but after the cams that have it in their name.
    const seen = !t.name && C.things.get(t.word);
    if (seen) seen.rows.forEach(i => { out.fits[i] = 3; if (out.points[i] < 7) out.points[i] = 7; });
    // Whoever asks for bears wants to see bears: the animal cams come first, but not one that only has the word in the name of its place (the eagles of Big Bear Lake). Elephant Mountain comes last.
    if (seen && seen.animal) {
      const real = new Set(seen.rows);
      for (let i = 0; i < n; i++) {
        const r = C.rows[i]; if (out.fits[i] < 3) continue;
        if (r[3] !== C.wild) out.points[i] = Math.min(out.points[i], 8); else if (real.has(i) || !(r[11] >= 0 && place[r[11]])) out.points[i] += 4;
      }
    }
    if (C.looked.size > 40) C.looked.clear();
    C.looked.set(t.word, out);
    return out;
  }
  // Runs one question over every cam. Gives { n, low, points, first, .. }: for each cam the weakest of its fits (0 = does not fit) and how good it is overall.
  // first = the few cams that come before all others, also when it is dark there.
  function runOver(things) {
    const n = C.names.length, low = new Uint8Array(n), points = new Uint8Array(n), by = things.map(look), all = ' ' + things.map(t => t.word).join(' ') + ' ';
    const has2 = new Uint8Array(n), alike = new Uint8Array(n);   // one of the fits is only the start of a word / only looks like the name of a place
    const claus = things.some(t => t.word === 'santa');   // "santa" is the man himself, before all the towns that are called Santa something
    const first = [], win = i => { points[i] += 5; first.push(i); };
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
      // For "eagle" a nest comes before a ski lodge called Eagle, for "snow" a slope before a snow leopard. (With more words the whole question decides: "harbour bridge" is Sydney's.)
      points[i] = Math.min(240, sum + (things.length > 1 ? C.names[i].indexOf(all) >= 0 ? 3 : 0 : by[0].kin[i]) + (C.names[i] === all ? 1 : 0));
      if (claus && C.names[i].indexOf(' santa claus ') >= 0) win(i);
    }
    return { n: count, low, points, first, win, has2, alike };
  }

  // Every word that is in the name of a cam, a place or a page, and how likely it is that somebody means it: what a mistyped word is compared with.
  function vocabulary() {
    if (C.vocabulary) return C.vocabulary;
    const words = new Map(), add = (s, by) => s.split(' ').forEach(w => { if (w.length > 3) words.set(w, (words.get(w) || 0) + by); });
    // A word that is the whole name of a country, a town or a page is likelier than one that is only a part of many names (Ireland before island).
    const title = s => { const w = s.trim(); if (w.length > 3 && w.indexOf(' ') < 0) add(w, 2000); else add(w, 5); };
    C.names.forEach(s => { add(s, 1); s.split(' ').forEach(w => { if (w.length > 5 && /[^s]s$/.test(w)) add(w.slice(0, -1), 1); }); });   // "giraffes" is also one giraffe
    C.places.forEach(s => add(s, 5)); C.countries.forEach(title); C.kinds.forEach(title);
    if (readyPages()) P.rows.forEach(x => { if (x.p[3] !== 'Guide' && x.p[3] !== 'Right now') title(x.title); });
    if (readyTowns()) {
      // Short names of sights (bromo, shard) are only worth something when nothing else comes close: a shark is not the Shard.
      const small = new Set(); T.rows.forEach(t => { if (t.sight) t.called.forEach(c => { if (c.length < 8) small.add(c); }); });
      T.names.forEach(s => { if (small.has(s)) add(s, 5); else title(s); });
    }
    return C.vocabulary = words;
  }
  // The words it could have been, the likeliest first: { w, sure }. Only for words of five letters or more.
  // sure = two letters swapped places (pengiuns), or it is the name of a place or a page (irland, reykjavic). Any other word may well be
  // what somebody wanted to say, ducks is not a mistake for docks, so then we only ask. Hardly anybody has the first letter wrong: a rocket is not a pocket.
  function meant(word, typing) {
    if (word.length < 5 || word.indexOf(' ') > 0 || EMPTY.has(word) || DOING.has(word) || REAL.has(word) || (typing && [...REAL].some(w => w.indexOf(word) === 0))) return [];
    const out = [], letters = s => s.split('').sort().join(), mine = letters(word);
    vocabulary().forEach((n, w) => {
      const same = w[0] === word[0];
      if (Math.abs(w.length - word.length) < 2 && oneOff(word, w)) { const mixed = letters(w) === mine; if (same || mixed) out.push({ w, by: Math.min(n, 2900) + (same ? 3500 : 500), sure: same && (n >= 2000 || mixed) }); }
      else if (typing && same && word.length > 5 && w.length > word.length + 1 && (oneOff(word, w.slice(0, word.length)) || oneOff(word, w.slice(0, word.length + 1)))) out.push({ w, by: Math.min(n, 2900) + 3000, sure: n >= 2000 });   // not finished typing yet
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

  // The town or the sight a question names, if we know where it is, and what else was asked: "beach near lisbon" gives Lisbon and [beach].
  // typed = what is in the field while somebody types: then the start of a name is enough ("statue of lib").
  function townIn(things, typed) {
    if (!readyTowns()) return null;
    const text = ' ' + things.map(t => spelt(t.word, LONG)).join(' ') + ' ', could = [], begun = typed ? [text.trim(), canon(typed)].filter(s => s.length > 3) : [];
    // The longest name wins; between two of the same length the town whose own name it is. The other one can still give its page: Lake Bled is in Triglav National Park.
    T.rows.forEach(t => {
      t.called.forEach((c, k) => { if (text.indexOf(' ' + c + ' ') >= 0) could.push({ town: t, name: c, by: c.length + (k ? k < t.own ? 0.5 : 0 : 0.6) }); });
      const s = begun.find(s => (t.sight ? t.called.slice(0, t.own) : t.called.slice(0, 1)).some(c => c.indexOf(s) === 0));
      if (s) could.push({ town: t, name: s, by: s.length - 0.1, begun: true });
    });
    could.sort((a, b) => b.by - a.by);
    for (const c of could) {
      // "Darwin Australia" is just Darwin, and "big ben london" just Big Ben: the name of its own country or town says nothing more.
      const rest = c.begun ? '' : text.replace(' ' + c.name + ' ', ' ').trim(), home = ' ' + plain(c.town.country + ' ' + (c.town.home || '')) + ' ';
      c.rest = rest ? askedFor(rest).filter(t => fit(home, t) < 3) : [];
      // A sight can have a namesake: "blue lagoon malta" is not the one in Iceland. It is only that one when something with the other name is anywhere near it.
      if ((c.town.sight || !(c.begun || T.own.has(c.name))) && C && c.rest.some(t => t.name) && !near(c.town.lat, c.town.lon, 300, c.rest).length) continue;
      c.pages = [c.town.name, c.town.home].concat(could.filter(x => x.name === c.name).map(x => x.town.name));
      return c;
    }
    return null;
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
      if (t.sight && run.low[i] === 1) run.low[i] = 0;   // Big Bend is not nearly Big Ben
      if (run.low[i] < 2 || !r[8]) return;
      const d = km(t.lat, t.lon, r[6], r[7]);
      if (d <= Math.max(100, 2 * t.reach)) home = true; else far.push([i, d, part(r[1].split(/[,:(]/)[0]) || String(C.from.pls[r[11]] || '').split(',').some(part)]);
    });
    far.forEach(([i, d, called]) => { if (t.sight || !called || (home && d > 500)) { run.low[i] = 1; run.alike[i] = 2; } });
    if (!t.sight) return;
    // The cams that show the sight are the answer, also when only their sentence says so, or when the words of its name are apart: "Sydney Harbour Bridge and Opera House".
    const shows = i => { run.low[i] = 3; run.alike[i] = 0; run.points[i] = Math.max(run.points[i], 10); };
    const words = t.called.slice(0, t.own).map(c => c.split(' ').filter(w => !EMPTY.has(w))).filter(l => l.length > 1);
    C.rows.forEach((r, i) => { if (t.cams.indexOf(r[0]) >= 0 || (r[8] && km(t.lat, t.lon, r[6], r[7]) < 30 && words.some(l => l.every(w => C.names[i].indexOf(' ' + w + ' ') >= 0)))) shows(i); });
  }
  // What is left of a question without the words for what happens there, or '' when it has none: "volcano erupting" becomes "volcano".
  // While somebody types, the last word may be the start of one ("bird watc").
  const LITTLE = [...EMPTY, ...DOING].filter(w => w.length > 4);
  function without(things, typing) {
    const rest = things.filter((t, k) => !DOING.has(t.word) && !(typing && k && k === things.length - 1 && t.word.length > 2 && LITTLE.some(w => w.indexOf(t.word) === 0)));
    return rest.length && rest.length < things.length ? rest.map(t => t.word).join(' ') : '';
  }

  // Everything there is to say about a question, or null when nothing was asked. All lists hold row numbers of WTC_ALL.cams, in the file's order.
  //   main     the cams that fit
  //   more     cams that may fit too: a word for that kind of cam, the word inside a longer one (fjord in Geirangerfjord), a name that only looks like it (Faroe for Faro), or another place of that name
  //   alike    the last two sorts of those once more
  //   points   how well each cam fits; higher is better
  //   fixed    the question with a typing mistake put right, when that is what was searched for
  //   guess    what it may have been, when we are not sure enough to search for that instead
  //   town     a town or region it names, with near = [[row, km], ..]: the closest cams that are not in main
  //   missing  the words we have nothing for in that town ("bridge" in "bridge lisbon"): the lists are about the town alone then, and asked is its name
  //   only     how many cams have every word, when that were so few that we looked without a word like "landing" or "erupting". Then fixed is what we looked for
  //   pointed  the question has not the name of that town, but of something in it ("taj mahal" for Agra)
  //   begun    its whole name, when only the start of it is there yet
  function find(question, typing, right) {
    if (!readyCams()) return null;
    let things = askedFor(question), guess = '';
    if (!things.length) return null;
    let run = runOver(things), place = townIn(things, typing && !run.n ? question : '');
    if (!run.n && !place) {   // no cam has the name of that place as a whole: try its words one by one
      const single = askedFor(question, true);
      if (single.length > things.length) { things = single; run = runOver(things); }
    }
    const rest = run.n < 4 ? without(things, typing) : '';
    if (rest) {
      // "Moss landing" is a harbour that we do not have, and not our one lava field with moss: so only when it brings several cams, or those near a town.
      const again = find(rest, typing, right), n = again && !again.missing ? again.main.length : 0;
      if (n > Math.max(2, run.n) || (!run.n && again && again.town && !again.missing && n + again.near.length)) {
        run.low.forEach((v, i) => { if (v) again.all.win(i); });   // the ones that have every word stay the first
        return Object.assign(again, { fixed: again.fixed || rest, only: run.n });
      }
    }
    if (!right && !run.n && !place && !pageHits(things).full.length) {
      // Nothing at all. With the mistakes put right it is asked again as a whole, so that "nothern lights" finds all that "northern lights" finds.
      const better = putRight(things, typing), again = better && find(better.words, typing, true);
      if (again && again.main.length + again.near.length + again.more.length) {
        if (better.sure) return Object.assign(again, { fixed: better.words });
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
    const more = (whole.length ? looseWhole : started.length ? loose : []).concat(names), out = { things, main, more, alike: names, all: run, fixed: '', guess, town: null, near: [], missing: '', asked: '', only: -1 };
    if (place) {
      const have = new Set(main), t = place.town;
      out.town = t; out.rest = place.rest.map(x => x.word).join(' '); out.pointed = !place.begun && !T.own.has(place.name); out.begun = place.begun ? t.name : '';
      out.near = near(t.lat, t.lon, t.reach || (main.length ? 60 : 300), place.rest, have);
      if (!main.length && place.rest.some(x => !x.name || T.sights.has(spelt(x.word, LONG))) && !(out.near.length && out.near[0][1] <= Math.max(100, t.reach))) {
        // The town is known, but nothing like the rest is anywhere near it. Then the town itself is a better answer than a canal on the other side of the world.
        let asked = place.name, own = more.length > names.length ? null : find(asked, typing, true);
        if (own && out.pointed && !own.main.length) own = find(asked = t.name, typing, true);   // "times square" has cams of its own, "taj mahal" only those near Agra
        // "london e" is still being typed. And there is a guide for "times square new year", so nothing is missing: pages() has it, and these are the cams to watch it.
        if (own && own.main.length + own.near.length) return Object.assign(own, (typing && out.rest.length < 3) || (P && P.rows.some(x => place.rest.every(r => isAbout(x, r)))) ? {} : { missing: out.rest, asked });
        out.near = [];
      } else if (!main.length && !out.near.length) {
        // Nothing around it: the ones that are not too far, or else simply the closest few. Their distance is always shown with them.
        out.near = near(t.lat, t.lon, 2e4, place.rest, have).filter((x, i) => i < 6 || (i < 24 && x[1] < 1500));
      }
      if (out.near.length && more.length) { const by = new Set(out.near.map(x => x[0])), not = i => !by.has(i); out.more = more.filter(not); out.alike = names.filter(not); }
      // Of most cams we only know the town. How far such a cam is from a sight in the same town is a guess, so it gets no number: "London, UK" says enough.
      if (t.sight) out.near.forEach(x => { if (x[1] < 25 && C.rows[x[0]][8] === 2) x[1] = null; });
    }
    return out;
  }

  // The best few cams for the list under the search field.
  function top(found, max, now) {
    const day = daylight(now), best = [];
    // One walk along the list, keeping the best few: quicker than sorting thousands of cams at every letter.
    for (let i = 0; i < found.all.low.length; i++) {
      if (!found.all.low[i] || found.all.alike[i]) continue;
      let k = found.all.points[i] * 10 + (C.rows[i][10] & 1 ? -200 : 0) - (C.rows[i][5] === '/mountain.svg' ? 15 : 0);   // a drawing comes after the real pictures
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

  // Cams of an answer, the best fitting ones first. Cams that fit just as well stay in the order they had.
  const ordered = (found, rows) => (found ? rows.slice().sort((a, b) => found.all.points[b] - found.all.points[a]) : rows);

  // Pages that fit: those where every word fits first, then (for a question of several words) the best page for each single word.
  const WEIGHT = { Country: 0.6, State: 0.5, Region: 0.5, Place: 0.5, 'Kind of cam': 0.7, Theme: 0.55, 'Right now': 0.9, Page: 0.4, Guide: 0 };
  const STORY = /^(Guide|Page|Right now)$/;   // pages with something to read
  // Some of them say what they are about ("fireworks|ball drop|midnight" is the New Year guide, although its title does not have it). That has to be there as a whole: a ball is not the ball drop.
  const isAbout = (x, t, typing) => !!x.about && (t.whole.some(w => x.about.indexOf(w.trim()) >= 0) || (typing && t.word.length > 4 && x.about.some(a => a.indexOf(t.word) === 0)));
  function pageHits(things, extra, typing) {
    let full = [];
    const part = things.map(() => null);
    if (!readyPages() || !things.length) return { full, part: [] };
    for (const x of P.rows) {
      let all = true, sum = 0, inTitle = 0, low = 3, about = !!x.about, begun = false;
      things.forEach((t, k) => {
        const a = fit(x.title, t), here = x.p[3] === 'Country' && t.area && t.area.lands.size < 3 && t.area.lands.has(x.p[0]), b = here || isAbout(x, t, typing) ? 3 : x.about ? 0 : fit(x.other, t);   // here: Queensland is in Australia
        const v = Math.max(a > 1 ? a : 0, b === 3 ? 1.6 : b === 2 ? 1 : 0);
        if (a > 1) inTitle += t.word.split(' ').length;
        if (!v) all = false;
        if (b !== 3) about = false;
        if (b === 2 && a < 2) begun = true;   // "church" is only the start of Churchill, one of the other words for Manitoba
        sum += v; low = Math.min(low, Math.max(a, b));
        if (a === 3 && things.length > 1 && t.word.length > 2 && x.p[3] !== 'Guide' && !(P.names.has(x.title.trim()) && x.title.indexOf(' ' + t.word) > 0)) {   // "bay" alone is not Mobile Bay
          const s = 1 / x.words + (WEIGHT[x.p[3]] || 0) + Math.log10(1 + x.p[2]) * 0.2;
          if (!part[k] || s > part[k].s) part[k] = { s, x };
        }
      });
      if (all) full.push({ low, begun, s: sum / things.length + 1.5 * Math.min(1, inTitle / x.words) + (WEIGHT[x.p[3]] || 0) + Math.log10(1 + x.p[2]) * 0.2 + (about ? (x.p[3] === 'Guide' ? 3 : 2) : 0) + (extra || []).filter(w => x.title.indexOf(' ' + w + ' ') >= 0).length, x });
    }
    // Here too: the start of a word only counts while there is no whole one, or while somebody is still typing.
    if (full.some(f => f.low === 3)) full = full.filter(f => f.low === 3 || (typing && !f.begun));
    const whole = full.sort((a, b) => b.s - a.s).map(f => f.x);
    return { full: whole, part: part.filter((p, i) => p && whole.indexOf(p.x) < 0 && part.findIndex(q => q && q.x === p.x) === i).map(p => p.x) };
  }
  // The pages for a question, as rows of places.js. fits = how many of them fit the whole question, or its town: the others are only a help.
  function pages(question, max, typing) {
    // Little words like "tonight" are not needed for a page to fit, but they do say which one of two is meant.
    const things = askedFor(question), little = plain(question).split(' ').filter(w => EMPTY.has(w) && w.length > 4), hits = pageHits(things, little, typing), typed = typing ? plain(question) : '';
    let fits = hits.full.length;
    const story = !P || fits || typed.length < 5 ? [] : P.rows.filter(x => x.about && x.about.some(a => a.indexOf(typed) === 0));   // "christmas lig"
    const out = story.concat(hits.full.concat(hits.part).filter(x => story.indexOf(x) < 0));
    fits += story.length;
    const place = P && townIn(things), page = (type, name) => P.rows.find(x => x.p[3] === type && x.p[0] === name && out.indexOf(x) < 0);
    if (place) {
      // "nyc" is the page of New York, the city. "Lisbon" has no page of its own, but Portugal has.
      const own = place.pages.map(n => page('Place', n) || page('Region', n)).find(Boolean), home = page('Country', place.town.country);
      if (own) out.unshift(own);
      if (home && out.length < 3) out.push(home);
      fits++;
    }
    // "times square new year": what was asked besides the place can be what a guide is about.
    const what = (place ? place.rest : things).filter(t => !t.name);
    if (what.length && (place || what.length < things.length)) {
      const more = pageHits(what, little, typing).full.filter(x => out.indexOf(x) < 0 && what.every(t => isAbout(x, t, typing)));
      out.unshift(...more); fits += more.length;
    }
    return Object.assign(out.slice(0, max).map(x => x.p), { fits });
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

  const W = window.WTCFind = { plain, askedFor, find, top, ordered, pages, near, daylight, towns: readyTowns, inArea: n => (readyCams() && readyTowns() && T.areas.get(n) ? inArea(T.areas.get(n)) : null) };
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
  // Two networks let their pictures be shown where a click on the picture opens the cam's own page. Cards do that; everywhere else those cams get a drawing.
  const ownPage = r => { const o = (window.WTC_ALL || {}).own, c = o && o.c[r[0]], n = c && o.n[c[0]]; return n ? { name: n[0], page: n[1].replace('*', c[1]), pic: n[1].replace('*', c[1]) + n[2] } : null; };
  // Where windy.com also has the last picture by daylight: day.js shows that one while it is dark there.
  const byDay = r => (r[8] && (r[10] & 8 || String(r[5]).indexOf('/plain/current/') > 0) ? ` data-day="${r[6]},${r[7]}"${r[10] & 8 ? ` data-src="/thumbs/${r[0]}.jpg"` : ''}` : '');
  const placeOf = r => String(A().pls[r[11]] || A().cos[r[2]] || '').replace(/^(.+, .+), USA$/, '$1');   // "Monterey, California", but "Texas, USA"
  const kindOf = r => (r[3] >= 0 ? A().cats[r[3]][1] : '');
  const stateOf = r => (r[10] & 1 ? ['rest', r[10] & 32 ? 'ON YOUTUBE' : r[10] & 64 ? 'OWNER’S SITE' : 'RESTING'] : r[4] === 2 ? ['photo', 'PHOTO'] : ['live', 'LIVE']);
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
  // One cam in a list: its picture, its name, and where it is. Also for the lists on the wall page and the widget page.
  const camText = (r, km) => {
    const s = stateOf(r);
    return `<span class="fd-pic"><img src="${esc(picture(r))}"${byDay(r)} alt="" width="96" height="54"></span><span class="fd-txt"><b>${esc(tidy(r[1]))}</b><i><em class="${s[0]}">${s[1]}</em> ${esc(placeOf(r) || kindOf(r))}${km == null ? '' : ', ' + distance(km)}</i>${ownPage(r) ? `<i>Picture on ${esc(ownPage(r).name)}</i>` : ''}</span>`;
  };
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
    const camLine = (i, km) => line('/cam/' + A().cams[i][0], 'fd-cam' + (km == null ? '' : ' fd-near'), camText(A().cams[i], km));
    const title = t => { const e = el('p', 'fd-t'); e.textContent = t; e.setAttribute('role', 'presentation'); return e; };

    // What to show for what is in the field now.
    function draw() {
      const q = input.value.trim(), out = [], found = plain(q) ? find(q, true) : null;
      let told = '';
      const group = (t, lines) => { if (lines.length) out.push(title(t), ...lines); };
      if (!plain(q) || (found && !found.all.n && plain(q).split(' ').every(w => EMPTY.has(w)))) {   // nothing typed yet, only signs, or only a word like "webcam"
        out.push(title('Good places to start'), ...START.map(startLine));
      } else {
        const said = found && found.fixed || q, asked = found && found.asked || said, pg = pages(found && found.begun || said, 6, true);
        // What is really called that, then what is close to it, then (for the name of a place) one or two that only look like it.
        const best = found ? top(found, 8) : [], may = found ? found.alike.slice(0, best.length < 6 ? 2 : 8 - best.length) : [], by = found ? found.near.slice(0, 8 - best.length - may.length) : [], n = best.length + by.length + may.length;
        if (found && found.fixed && !found.missing && found.only < 0) out.push(title(`Nothing for “${q}”. Did you mean “${found.fixed}”?`));
        const none = found && !n && !pg.fits;   // nothing has all of it: that comes first, and what may help after it
        if (none) out.push(title(`Nothing found for “${q}”.${pg.length || found.guess ? '' : ' Check the spelling, or start here:'}`));
        if (none && found.guess) out.push(line(browse(found.guess), 'fd-all', `<span class="fd-ic">${ICONS.see}</span><span class="fd-txt"><b>Did you mean “${esc(found.guess)}”?</b></span>`));
        group(none ? 'These pages may help' : pg.length && STORY.test(pg[0][3]) ? 'Pages' : 'Places', pg.map(pageLine));
        if (found) {
          const says = found.missing || (by.length && !best.length) ? nothingHere(asked, found).join('. ') : '', around = by.filter(x => isClose(found, x)), far = by.slice(around.length), row = x => camLine(x[0], x[1]);
          group(best.length && says || 'Cams', best.map(i => camLine(i)));
          group(best.length ? closeTo(found) : says, around.map(row));
          group(around.length ? 'Further away' : says, far.map(row));
          group(best.length + by.length ? 'These may fit too' : `Nothing is called “${asked}”, but these may fit`, may.map(i => camLine(i)));
          // The number is the one in the heading of the browse page: the cams that really fit and are not resting. What only may fit comes under them there, without a number.
          const all = found.main.filter(i => !(A().cams[i][10] & 1)).length, left = found.main.length + found.more.length + (best.length ? 0 : found.near.length) > n;
          if (left) out.push(line(browse(asked), 'fd-all', `<span class="fd-ic">${ICONS.see}</span><span class="fd-txt"><b>${all > best.length ? `See all ${many(all, 'cam')}` : 'See more'} for “${esc(asked)}”</b></span>`));
          if (none && !pg.length && !found.guess) out.push(...START.map(startLine));
          told = (none ? 'Nothing found. ' : '') + [pg.length && many(pg.length, 'page'), n && many(n, 'cam')].filter(Boolean).join(' and ');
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
  // The name of a sight has its "the" with it already (the Eiffel Tower).
  const called = t => (t.sight ? t.name : the(t.name));
  const the = name => (/(District|Coast|Islands|Mountains|Lakes|Canal|Canyon|Riviera|Keys|Banks|Tatras|Dolomites|Seychelles|Galapagos|Serengeti|Causeway)$|^(Isle of|Cliffs of|Costa|Great Wall)\b/.test(name) ? 'the ' : '') + name;
  const closeTo = found => found.town ? 'Close to ' + called(found.town) : '';
  const isClose = (found, x) => x[1] <= Math.max(60, found.town.reach);   // km: what is still called close to a town
  // What to say when nothing has the name of the town that somebody asked for, or when we only have the town: [title, the line under it].
  // We never say that there is no cam, or that these are the closest of all: the spot of some of our cams is not known.
  function nothingHere(q, found) {
    const t = found.town, name = called(t), close = found.near.length && found.near[0][1] <= (t.reach || 15), map = 'These are the closest ones on our map.';
    if (found.missing) return [`Nothing for “${found.missing}” near ${name}`, found.main.length ? `These are our cams for “${found.asked}”.` : close ? `These cams are close to ${name}.` : `These are the cams closest to ${name} on our map.`];
    if (close && (found.rest || !(t.sight || found.pointed))) return [`Cams ${found.rest ? `for “${found.rest}” ` : ''}${t.reach ? 'in and around' : 'close to'} ${name}`, 'The closest ones come first.'];
    return ['We have not found a cam for ' + (t.sight && !found.rest || plain(q) === plain(t.name) ? name : `“${q}”`) + ' yet', map];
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
  Object.assign(W, { load, loadAll, open: q => openSearch(null, q), attach, fill, esc, tidy, many, picture, byDay, ownPage, placeOf, kindOf, stateOf, typeOf: p => TYPE[p[3]] || '', distance, camText, pictures, nothingHere, closeTo, isClose, browse });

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
    // Share buttons on guides and storm pages (data-share): the phone's own share sheet, or else the link is copied.
    const paste = navigator.clipboard && navigator.clipboard.writeText;
    if (navigator.share || paste) doc.querySelectorAll('[data-share]').forEach(b => {
      const was = b.textContent; b.hidden = false;
      b.addEventListener('click', () => {
        const u = (doc.querySelector('link[rel=canonical]') || location).href;
        if (navigator.share) navigator.share({ title: doc.title.replace(/ \| Watch This Cam$/, ''), url: u }).catch(() => {});
        else navigator.clipboard.writeText(u).then(() => { b.textContent = '✓ Link copied'; setTimeout(() => { b.textContent = was; }, 2200); }, () => {});
      });
    });
    doc.addEventListener('click', () => setTimeout(heart, 60)); window.addEventListener('storage', heart); window.addEventListener('pageshow', heart);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
