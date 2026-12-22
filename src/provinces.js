// The name of the province, county or region of a cam in plain English, for cams of which no town is written down: "Piedmont, Italy" says more than "Italy".
// Comes from research/regions.json { cam id: [province, larger region, country, latitude, longitude] } (Natural Earth's names, made by research/regions-make.mjs).
const REGION = { IT: 1 };                                             // here the larger region is what people know (Tuscany, not Massa-Carrara)
const SAY = {                                                          // names Natural Earth writes in another way than visitors would
  Hordaland: 'Vestland', 'Sogn og Fjordane': 'Vestland', Oppland: 'Innlandet', Hedmark: 'Innlandet', 'Aust-Agder': 'Agder', 'Vest-Agder': 'Agder', 'Sør-Trøndelag': 'Trøndelag', 'Nord-Trøndelag': 'Trøndelag',   // Norway joined these counties in 2018 and 2020
  Lombardia: 'Lombardy', Piemonte: 'Piedmont', Toscana: 'Tuscany', Sardegna: 'Sardinia', 'Trentino-Alto Adige': 'South Tyrol and Trentino', "Valle d'Aosta": 'Aosta Valley', Lazio: 'Lazio',
  'Corse-du-Sud': 'Corsica', 'Haute-Corse': 'Corsica', Highland: 'Scottish Highlands', 'Shetland Islands': 'Shetland', Halton: 'Cheshire', 'Las Palmas': 'Canary Islands', 'Santa Cruz de Tenerife': 'Canary Islands',
  'South Bohemian': 'South Bohemia', 'South Moravian': 'South Moravia', 'Central Bohemian': 'Central Bohemia', 'Moravian-Silesian': 'Moravia-Silesia', 'Plzeň-': 'Plzeň Region',
  'Centre Macedonia': 'Central Macedonia', 'East Macedonia and Thrace': 'Eastern Macedonia and Thrace', 'West Greece': 'Western Greece', 'Stereá Elláda': 'Central Greece',
  'Pomeranian Voivodeship': 'Pomerania', 'West Pomeranian Voivodeship': 'West Pomerania', 'Greater Poland Voivodeship': 'Greater Poland', 'Lesser Poland Voivodeship': 'Lesser Poland', 'Masovian Voivodeship': 'Masovia',
  'Lower Silesian Voivodeship': 'Lower Silesia', 'Silesian Voivodeship': 'Silesia', 'Podkarpackie Voivodeship': 'Subcarpathia', 'Warmian-Masurian Voivodeship': 'Warmia and Masuria', 'Podlaskie Voivodeship': 'Podlasie',
  'Primorje-Gorski': 'Primorje and Gorski Kotar', 'Finland Proper': 'Southwest Finland', 'Brussels Capital': 'Brussels', 'Okinawa Prefecture': 'Okinawa', 'Suss-Massa-Draa': 'Souss-Massa', 'Marrakesh-Tensift-El Haouz': 'Marrakesh region',
  'Sagarmatha Zone': 'Everest region', 'Bagmati Zone': 'Bagmati', Qaasuitsup: 'Northwest Greenland', 'Karpoš': 'Skopje', 'Herzegovina-Neretva Canton': 'Herzegovina', 'West Herzegovina Canton': 'Herzegovina', 'Żebbuġ': 'Gozo',
};
// Where the province has the same name as its main town, say that the whole province is meant.
const KIND = {
  CH: n => n === 'Basel-Stadt' ? 'Basel' : /^(Ticino|Grisons|Graubünden|Valais|Vaud|Jura)$/.test(n) ? n : 'Canton of ' + n, ES: n => /^(A Coruña|Alicante|Almería|Barcelona|Cádiz|Castellón|Córdoba|Gerona|Girona|Granada|Huelva|Huesca|Jaén|León|Lérida|Lleida|Lugo|Málaga|Murcia|Orense|Ourense|Pontevedra|Salamanca|Segovia|Sevilla|Tarragona|Teruel|Toledo|Valencia|Zaragoza)$/.test(n) ? n + ' province' : n, IE: n => 'Co. ' + n, PT: n => n === 'Faro' ? 'Algarve' : /^(Madeira|Azores)$/.test(n) ? n : n + ' district',
  CZ: n => /^(Prague|.*(Bohemia|Moravia|Silesia|Region))$/.test(n) ? n : n + ' Region', RO: n => n === 'Bucharest' ? n : n + ' county', HU: n => n === 'Budapest' ? n : n + ' county', EE: n => n + ' county', LT: n => n + ' county',
  SK: n => n + ' region', KG: n => n + ' region', KZ: n => n + ' region', BG: n => n === 'Sofia' ? 'Sofia region' : n + ' province', TR: n => /^(Istanbul|Ankara)$/.test(n) ? n : n + ' province', CY: n => n + ' district',
  HR: n => n === 'Zadar' ? 'Zadar county' : n, BE: n => /^(Antwerp|Luxembourg|Liege|Liège|Namur)$/.test(n) ? n + ' province' : n, IL: n => n === 'Northern' ? 'Northern Israel' : n === 'Southern' ? 'Southern Israel' : n === 'Haifa' ? 'Haifa district' : n,
  IS: n => ({ Northeastern: 'Northeast Iceland', Northwestern: 'Northwest Iceland', Southern: 'South Iceland', Austurland: 'East Iceland', Western: 'West Iceland', Westfjords: 'Westfjords', 'Southern Peninsula': 'Reykjanes Peninsula' })[n] || '',
};
const LEAVE = new Set(['Finnmark FI', 'Pyrénées-Orientales AD', 'Dragaš AL', 'Abkhazia GE', 'Oued Ed-Dahab MA', 'Denmark DK', 'North West SG', 'Central Singapore Community Development Council SG', 'Falkland Islands FK', 'Antarctica AQ', 'Gibraltar GI', 'Luxembourg LU', 'Greenland GL']);
module.exports = function province(cc, p, countryName) {
  if (!p || !p[0] || LEAVE.has(p[0] + ' ' + cc) || cc === 'US' || cc === 'SG') return '';
  let n = REGION[cc] && p[1] ? p[1] : p[0]; n = SAY[n] || n; if (KIND[cc]) n = KIND[cc](n);
  return !n || n === countryName || n.length > 34 ? '' : n;
};
