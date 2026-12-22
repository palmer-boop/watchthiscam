// Where well-known places are, so that the search can answer for a place that has few cams of its own or none at all
// ("We have not found a cam for Lisbon yet. These are the closest ones on our map"). build.js adds the towns of its own CITIES list and writes it all to /towns.js,
// which src/static/find.js reads. Nothing here is shown as a fact about a cam: it only decides which cams are close to a place.
// Country codes are the same as in build.js. Positions are the middle of the town, good to about 2 km.

// [name, country, latitude, longitude, other names (a|b), how many km around it still count as being there: only for places bigger than a town]
// A name with > in front only points here, it is not another name for the place: whoever types "taj mahal" wants Agra, but Agra is more than that.
const TOWNS = [
  // Ireland and Britain
  ['Cork', 'IE', 51.90, -8.47], ['Limerick', 'IE', 52.66, -8.63], ['Waterford', 'IE', 52.26, -7.11], ['Killarney', 'IE', 52.06, -9.51], ['Dingle', 'IE', 52.14, -10.27],
  ['Cobh', 'IE', 51.85, -8.30], ['Donegal', 'IE', 54.65, -8.11, '', 70], ['Sligo', 'IE', 54.27, -8.47], ['Kilkenny', 'IE', 52.65, -7.25], ['Cliffs of Moher', 'IE', 52.97, -9.43],
  ['Mayo', 'IE', 53.90, -9.30, 'county mayo', 50], ['Kerry', 'IE', 52.15, -9.60, 'county kerry', 50], ['Clare', 'IE', 52.85, -9.00, 'county clare', 40], ['Wicklow', 'IE', 52.98, -6.35, 'county wicklow', 30],
  ['Wexford', 'IE', 52.45, -6.55, 'county wexford', 40], ['Connemara', 'IE', 53.50, -9.85, '', 35],
  ['Belfast', 'GB', 54.60, -5.93], ['Derry', 'GB', 55.00, -7.32], ["Giant's Causeway", 'GB', 55.24, -6.51], ['Cardiff', 'GB', 51.48, -3.18], ['Swansea', 'GB', 51.62, -3.94],
  ['Glasgow', 'GB', 55.86, -4.25], ['Inverness', 'GB', 57.48, -4.22], ['Aberdeen', 'GB', 57.15, -2.09], ['Isle of Skye', 'GB', 57.30, -6.25, 'skye', 45],
  ['Manchester', 'GB', 53.48, -2.24], ['Liverpool', 'GB', 53.41, -2.98], ['Birmingham', 'GB', 52.48, -1.90], ['Bristol', 'GB', 51.45, -2.59], ['Leeds', 'GB', 53.80, -1.55],
  ['Newcastle upon Tyne', 'GB', 54.97, -1.61, 'newcastle'], ['Oxford', 'GB', 51.75, -1.26], ['Cambridge', 'GB', 52.21, 0.12], ['Bath', 'GB', 51.38, -2.36], ['York', 'GB', 53.96, -1.08],
  ['Blackpool', 'GB', 53.82, -3.05], ['Whitby', 'GB', 54.49, -0.61], ['Bournemouth', 'GB', 50.72, -1.88], ['Lake District', 'GB', 54.45, -3.10, '>windermere', 35],
  // Low countries, Germany, the Alps
  ['Brussels', 'BE', 50.85, 4.35, 'bruxelles|brussel'], ['Bruges', 'BE', 51.21, 3.22, 'brugge'], ['Antwerp', 'BE', 51.22, 4.40, 'antwerpen'], ['Ghent', 'BE', 51.05, 3.72, 'gent'],
  ['The Hague', 'NL', 52.08, 4.31, 'den haag|hague|>scheveningen'], ['Utrecht', 'NL', 52.09, 5.12],
  ['Cologne', 'DE', 50.94, 6.96, 'koln'], ['Frankfurt', 'DE', 50.11, 8.68], ['Stuttgart', 'DE', 48.78, 9.18], ['Dusseldorf', 'DE', 51.23, 6.78, 'duesseldorf'], ['Leipzig', 'DE', 51.34, 12.37],
  ['Dresden', 'DE', 51.05, 13.74], ['Nuremberg', 'DE', 49.45, 11.08, 'nurnberg'], ['Heidelberg', 'DE', 49.41, 8.69], ['Garmisch-Partenkirchen', 'DE', 47.50, 11.10, 'garmisch|>zugspitze'],
  ['Sylt', 'DE', 54.91, 8.31], ['Rugen', 'DE', 54.42, 13.43, 'ruegen'], ['Neuschwanstein Castle', 'DE', 47.56, 10.75, 'neuschwanstein'],
  ['Salzburg', 'AT', 47.80, 13.04], ['Innsbruck', 'AT', 47.27, 11.39], ['Hallstatt', 'AT', 47.56, 13.65], ['Graz', 'AT', 47.07, 15.44], ['Kitzbuhel', 'AT', 47.45, 12.39, 'kitzbuehel'],
  ['Lucerne', 'CH', 47.05, 8.31, 'luzern'], ['Interlaken', 'CH', 46.69, 7.86], ['Bern', 'CH', 46.95, 7.45, 'berne'], ['Basel', 'CH', 47.56, 7.59], ['Lausanne', 'CH', 46.52, 6.63],
  ['Davos', 'CH', 46.80, 9.84], ['St Moritz', 'CH', 46.50, 9.84, 'saint moritz|sankt moritz'], ['Grindelwald', 'CH', 46.62, 8.04], ['Chamonix', 'FR', 45.92, 6.87, '>mont blanc'],
  // France, Spain, Portugal
  ['Nice', 'FR', 43.70, 7.27], ['Lyon', 'FR', 45.76, 4.84], ['Bordeaux', 'FR', 44.84, -0.58], ['Biarritz', 'FR', 43.48, -1.56], ['Strasbourg', 'FR', 48.57, 7.75], ['Lille', 'FR', 50.63, 3.06],
  ['Toulouse', 'FR', 43.60, 1.44], ['Nantes', 'FR', 47.22, -1.55], ['Mont Saint-Michel', 'FR', 48.64, -1.51, 'mont st michel'], ['Saint-Tropez', 'FR', 43.27, 6.64, 'st tropez'],
  ['Calais', 'FR', 50.95, 1.86], ['French Riviera', 'FR', 43.60, 7.05, 'cote d azur|riviera', 50], ['Monaco', 'MC', 43.74, 7.42, 'monte carlo'],
  ['Seville', 'ES', 37.39, -5.98, 'sevilla'], ['Valencia', 'ES', 39.47, -0.38], ['Malaga', 'ES', 36.72, -4.42], ['Granada', 'ES', 37.18, -3.60], ['Bilbao', 'ES', 43.26, -2.93],
  ['San Sebastian', 'ES', 43.32, -1.98, 'donostia'], ['Alicante', 'ES', 38.35, -0.48], ['Benidorm', 'ES', 38.54, -0.13], ['Marbella', 'ES', 36.51, -4.88], ['Cadiz', 'ES', 36.53, -6.29],
  ['Ibiza', 'ES', 38.95, 1.43, '', 30], ['Menorca', 'ES', 39.95, 4.05, 'minorca', 30], ['Fuerteventura', 'ES', 28.40, -14.00, '', 55], ['La Palma', 'ES', 28.68, -17.86, '', 25],
  ['Costa del Sol', 'ES', 36.60, -4.60, '', 60], ['Costa Brava', 'ES', 41.90, 3.10, '', 50], ['Santiago de Compostela', 'ES', 42.88, -8.54],
  ['Faro', 'PT', 37.02, -7.93], ['Lagos', 'PT', 37.10, -8.67], ['Albufeira', 'PT', 37.09, -8.25], ['Cascais', 'PT', 38.70, -9.42], ['Sintra', 'PT', 38.80, -9.39], ['Peniche', 'PT', 39.36, -9.38],
  ['Ericeira', 'PT', 38.96, -9.42], ['Coimbra', 'PT', 40.21, -8.43],
  // Italy, Malta, Greece, Cyprus
  ['Turin', 'IT', 45.07, 7.69, 'torino'], ['Bologna', 'IT', 44.49, 11.34], ['Genoa', 'IT', 44.41, 8.93, 'genova'], ['Verona', 'IT', 45.44, 10.99], ['Pisa', 'IT', 43.72, 10.40],
  ['Siena', 'IT', 43.32, 11.33], ['Palermo', 'IT', 38.12, 13.36], ['Catania', 'IT', 37.50, 15.09], ['Bari', 'IT', 41.12, 16.87], ['Rimini', 'IT', 44.06, 12.57], ['Trieste', 'IT', 45.65, 13.77],
  ['Lake Garda', 'IT', 45.60, 10.70, 'garda|lago di garda', 35], ['Lake Como', 'IT', 46.00, 9.26, 'como|>bellagio|lago di como', 35], ['Amalfi Coast', 'IT', 40.63, 14.60, 'amalfi|>positano', 25],
  ['Capri', 'IT', 40.55, 14.24], ['Sorrento', 'IT', 40.63, 14.37], ['Pompeii', 'IT', 40.75, 14.49, '>vesuvius|>mount vesuvius'], ['Stromboli', 'IT', 38.79, 15.21],
  ['Dolomites', 'IT', 46.45, 11.85, 'dolomiti', 55], ['Cortina d Ampezzo', 'IT', 46.54, 12.14, 'cortina'], ['Vatican City', 'VA', 41.90, 12.45, 'vatican'], ['Valletta', 'MT', 35.90, 14.51],
  ['Thessaloniki', 'GR', 40.64, 22.94], ['Mykonos', 'GR', 37.45, 25.33], ['Zakynthos', 'GR', 37.79, 20.90, 'zante'], ['Heraklion', 'GR', 35.34, 25.13], ['Chania', 'GR', 35.51, 24.02],
  ['Kos', 'GR', 36.89, 27.29], ['Paros', 'GR', 37.09, 25.15], ['Nicosia', 'CY', 35.17, 33.36], ['Larnaca', 'CY', 34.92, 33.63], ['Limassol', 'CY', 34.68, 33.04], ['Paphos', 'CY', 34.78, 32.42],
  // The north
  ['Copenhagen', 'DK', 55.68, 12.57, 'kobenhavn'], ['Stockholm', 'SE', 59.33, 18.07], ['Gothenburg', 'SE', 57.71, 11.97, 'goteborg'], ['Malmo', 'SE', 55.60, 13.00], ['Oslo', 'NO', 59.91, 10.75],
  ['Bergen', 'NO', 60.39, 5.32], ['Trondheim', 'NO', 63.43, 10.40], ['Stavanger', 'NO', 58.97, 5.73], ['Alesund', 'NO', 62.47, 6.15], ['Geiranger', 'NO', 62.10, 7.21], ['North Cape', 'NO', 71.17, 25.78, 'nordkapp'],
  ['Helsinki', 'FI', 60.17, 24.94], ['Rovaniemi', 'FI', 66.50, 25.73], ['Turku', 'FI', 60.45, 22.27], ['Tampere', 'FI', 61.50, 23.76], ['Akureyri', 'IS', 65.68, -18.09], ['Vik', 'IS', 63.42, -19.01],
  ['Nuuk', 'GL', 64.18, -51.72], ['Ilulissat', 'GL', 69.22, -51.10],
  // Middle and east of Europe
  ['Bratislava', 'SK', 48.15, 17.11], ['Budapest', 'HU', 47.50, 19.04], ['Lake Balaton', 'HU', 46.83, 17.73, 'balaton', 45], ['Krakow', 'PL', 50.06, 19.94, 'cracow'], ['Wroclaw', 'PL', 51.11, 17.03],
  ['Poznan', 'PL', 52.41, 16.93], ['Brno', 'CZ', 49.20, 16.61], ['Karlovy Vary', 'CZ', 50.23, 12.87], ['Zagreb', 'HR', 45.81, 15.98], ['Zadar', 'HR', 44.12, 15.23], ['Pula', 'HR', 44.87, 13.85],
  ['Hvar', 'HR', 43.17, 16.44], ['Rijeka', 'HR', 45.33, 14.44], ['Plitvice Lakes', 'HR', 44.88, 15.62, 'plitvice'], ['Ljubljana', 'SI', 46.05, 14.51], ['Lake Bled', 'SI', 46.37, 14.11, 'bled'], ['Piran', 'SI', 45.53, 13.57],
  ['Belgrade', 'RS', 44.79, 20.45, 'beograd'], ['Novi Sad', 'RS', 45.25, 19.84], ['Sarajevo', 'BA', 43.86, 18.41], ['Mostar', 'BA', 43.34, 17.81], ['Kotor', 'ME', 42.42, 18.77], ['Budva', 'ME', 42.29, 18.84],
  ['Podgorica', 'ME', 42.44, 19.26], ['Tirana', 'AL', 41.33, 19.82], ['Skopje', 'MK', 42.00, 21.43], ['Ohrid', 'MK', 41.12, 20.80], ['Sofia', 'BG', 42.70, 23.32], ['Varna', 'BG', 43.21, 27.92], ['Burgas', 'BG', 42.50, 27.47],
  ['Bansko', 'BG', 41.84, 23.49], ['Sunny Beach', 'BG', 42.69, 27.71], ['Bucharest', 'RO', 44.43, 26.10, 'bucuresti'], ['Brasov', 'RO', 45.65, 25.61], ['Cluj-Napoca', 'RO', 46.77, 23.59, 'cluj'], ['Sibiu', 'RO', 45.79, 24.15],
  ['Kyiv', 'UA', 50.45, 30.52, 'kiev'], ['Odesa', 'UA', 46.48, 30.73, 'odessa'], ['Lviv', 'UA', 49.84, 24.03], ['Moscow', 'RU', 55.75, 37.62, 'moskva'], ['Saint Petersburg', 'RU', 59.94, 30.31, 'st petersburg'],
  ['Sochi', 'RU', 43.59, 39.73], ['Vladivostok', 'RU', 43.12, 131.89], ['Kaunas', 'LT', 54.90, 23.90], ['Klaipeda', 'LT', 55.70, 21.13], ['Tartu', 'EE', 58.38, 26.72], ['Parnu', 'EE', 58.39, 24.50], ['Jurmala', 'LV', 56.97, 23.77],
  // Turkey, the Caucasus, the Middle East
  ['Izmir', 'TR', 38.42, 27.14], ['Ankara', 'TR', 39.93, 32.86], ['Antalya', 'TR', 36.90, 30.70], ['Bodrum', 'TR', 37.03, 27.43], ['Cappadocia', 'TR', 38.64, 34.83, 'goreme'], ['Tbilisi', 'GE', 41.72, 44.79],
  ['Yerevan', 'AM', 40.18, 44.51], ['Baku', 'AZ', 40.41, 49.87], ['Jerusalem', 'IL', 31.78, 35.22, '>western wall|>wailing wall|>dome of the rock'], ['Haifa', 'IL', 32.79, 34.99], ['Eilat', 'IL', 29.56, 34.95], ['Beirut', 'LB', 33.89, 35.50],
  ['Amman', 'JO', 31.95, 35.93], ['Petra', 'JO', 30.33, 35.44], ['Abu Dhabi', 'AE', 24.45, 54.38], ['Doha', 'QA', 25.29, 51.53, '>qatar'], ['Mecca', 'SA', 21.42, 39.83, 'makkah|>kaaba'], ['Medina', 'SA', 24.47, 39.61],
  ['Riyadh', 'SA', 24.71, 46.68, '>saudi arabia'], ['Jeddah', 'SA', 21.49, 39.19], ['Kuwait City', 'KW', 29.38, 47.98, '>kuwait'], ['Muscat', 'OM', 23.59, 58.41, '>oman'],
  // Africa
  ['Cairo', 'EG', 30.04, 31.24], ['Suez Canal', 'EG', 30.46, 32.35, 'suez', 80], ['Giza', 'EG', 29.98, 31.13], ['Luxor', 'EG', 25.69, 32.64], ['Hurghada', 'EG', 27.26, 33.81], ['Sharm El Sheikh', 'EG', 27.92, 34.33], ['Marrakech', 'MA', 31.63, -7.99, 'marrakesh'],
  ['Casablanca', 'MA', 33.57, -7.59], ['Agadir', 'MA', 30.42, -9.60], ['Tangier', 'MA', 35.77, -5.80], ['Tunis', 'TN', 36.81, 10.18], ['Dakar', 'SN', 14.69, -17.45, '>senegal'], ['Accra', 'GH', 5.60, -0.19, '>ghana'],
  ['Addis Ababa', 'ET', 9.03, 38.74, '>ethiopia'], ['Nairobi', 'KE', -1.29, 36.82], ['Mombasa', 'KE', -4.04, 39.67], ['Diani Beach', 'KE', -4.28, 39.59, 'diani'], ['Serengeti', 'TZ', -2.33, 34.83, '', 120],
  ['Mount Kilimanjaro', 'TZ', -3.07, 37.36, 'kilimanjaro'], ['Zanzibar', 'TZ', -6.16, 39.20], ['Victoria Falls', 'ZW', -17.92, 25.86], ['Johannesburg', 'ZA', -26.20, 28.05], ['Pretoria', 'ZA', -25.75, 28.19],
  ['Durban', 'ZA', -29.86, 31.02], ['Kruger National Park', 'ZA', -24.20, 31.40, 'kruger', 150], ['Windhoek', 'NA', -22.56, 17.08], ['Swakopmund', 'NA', -22.68, 14.53], ['Mauritius', 'MU', -20.30, 57.55, '', 60],
  ['Seychelles', 'SC', -4.65, 55.47, '', 80], ['Madagascar', 'MG', -18.90, 47.50, '', 500],
  // Asia
  ['Beijing', 'CN', 39.90, 116.41, 'peking'], ['Shanghai', 'CN', 31.23, 121.47], ['Guangzhou', 'CN', 23.13, 113.26], ['Shenzhen', 'CN', 22.54, 114.06], ['Chengdu', 'CN', 30.57, 104.07],
  ['Great Wall of China', 'CN', 40.43, 116.57, 'great wall'], ['Macau', 'MO', 22.20, 113.55], ['Busan', 'KR', 35.18, 129.08, 'pusan'], ['Jeju', 'KR', 33.40, 126.55, '', 40], ['Kaohsiung', 'TW', 22.63, 120.30], ['Taichung', 'TW', 24.15, 120.67],
  ['Hanoi', 'VN', 21.03, 105.85], ['Ho Chi Minh City', 'VN', 10.78, 106.70, 'saigon|ho chi minh'], ['Da Nang', 'VN', 16.05, 108.20, 'danang'], ['Ha Long Bay', 'VN', 20.91, 107.18, 'halong bay|ha long|halong'],
  ['Chiang Mai', 'TH', 18.79, 98.99], ['Pattaya', 'TH', 12.93, 100.88], ['Krabi', 'TH', 8.09, 98.91], ['Hua Hin', 'TH', 12.57, 99.96], ['Phnom Penh', 'KH', 11.56, 104.92, '>cambodia'], ['Angkor Wat', 'KH', 13.41, 103.87, 'angkor|>siem reap'],
  ['Kuala Lumpur', 'MY', 3.14, 101.69, '>malaysia'], ['Penang', 'MY', 5.41, 100.33], ['Langkawi', 'MY', 6.35, 99.80], ['Jakarta', 'ID', -6.21, 106.85], ['Yogyakarta', 'ID', -7.80, 110.36], ['Lombok', 'ID', -8.60, 116.30, '', 40],
  ['Manila', 'PH', 14.60, 120.98], ['Boracay', 'PH', 11.97, 121.92], ['Cebu', 'PH', 10.32, 123.89], ['Palawan', 'PH', 9.83, 118.74, '', 150], ['Mumbai', 'IN', 19.08, 72.88, 'bombay'], ['Delhi', 'IN', 28.61, 77.21, 'new delhi'],
  ['Kolkata', 'IN', 22.57, 88.36, 'calcutta'], ['Bengaluru', 'IN', 12.97, 77.59, 'bangalore'], ['Chennai', 'IN', 13.08, 80.27, 'madras'], ['Goa', 'IN', 15.40, 73.95, '', 50], ['Varanasi', 'IN', 25.32, 82.99], ['Agra', 'IN', 27.18, 78.03, '>taj mahal'],
  ['Kathmandu', 'NP', 27.72, 85.32], ['Mount Everest', 'NP', 27.99, 86.93, 'everest'], ['Colombo', 'LK', 6.93, 79.85, '>sri lanka'], ['Almaty', 'KZ', 43.24, 76.95], ['Astana', 'KZ', 51.17, 71.43], ['Bishkek', 'KG', 42.87, 74.59],
  ['Tashkent', 'UZ', 41.30, 69.24, '>uzbekistan'], ['Samarkand', 'UZ', 39.65, 66.96], ['Nara', 'JP', 34.69, 135.80], ['Niigata', 'JP', 37.92, 139.04], ['Hakone', 'JP', 35.23, 139.02], ['Niseko', 'JP', 42.80, 140.69],
  ['Okinawa', 'JP', 26.50, 127.90, '', 60], ['Kumamoto', 'JP', 32.80, 130.71], ['Mount Aso', 'JP', 32.88, 131.10, 'aso'],
  // Australia, New Zealand, the Pacific
  ['Brisbane', 'AU', -27.47, 153.03], ['Gold Coast', 'AU', -28.00, 153.43, 'surfers paradise'], ['Sunshine Coast', 'AU', -26.65, 153.07, '>mooloolaba', 35], ['Noosa', 'AU', -26.39, 153.09], ['Cairns', 'AU', -16.92, 145.77, '>great barrier reef|>barrier reef'],
  ['Byron Bay', 'AU', -28.64, 153.61], ['Bondi Beach', 'AU', -33.89, 151.27, 'bondi'], ['Wollongong', 'AU', -34.42, 150.89], ['Canberra', 'AU', -35.28, 149.13], ['Bells Beach', 'AU', -38.37, 144.28], ['Adelaide', 'AU', -34.93, 138.60],
  ['Perth', 'AU', -31.95, 115.86], ['Margaret River', 'AU', -33.95, 115.07], ['Darwin', 'AU', -12.46, 130.84], ['Hobart', 'AU', -42.88, 147.33], ['Uluru', 'AU', -25.34, 131.04, 'ayers rock'], ['Alice Springs', 'AU', -23.70, 133.88],
  ['Christchurch', 'NZ', -43.53, 172.64], ['Dunedin', 'NZ', -45.88, 170.50], ['Rotorua', 'NZ', -38.14, 176.25], ['Taupo', 'NZ', -38.69, 176.07], ['Wanaka', 'NZ', -44.70, 169.13], ['Milford Sound', 'NZ', -44.67, 167.93],
  ['Tauranga', 'NZ', -37.69, 176.17], ['Raglan', 'NZ', -37.80, 174.87], ['Fiji', 'FJ', -17.80, 178.00, '', 200], ['Bora Bora', 'PF', -16.50, -151.74], ['Tahiti', 'PF', -17.65, -149.45, '', 40], ['Easter Island', 'CL', -27.12, -109.35, 'rapa nui'],
  // The west of the USA
  ['Los Angeles', 'US', 34.05, -118.24, '>hollywood'], ['Santa Monica', 'US', 34.01, -118.50], ['Malibu', 'US', 34.03, -118.68], ['Huntington Beach', 'US', 33.66, -118.00], ['Santa Barbara', 'US', 34.42, -119.70], ['Santa Cruz', 'US', 36.97, -122.03],
  ['Sacramento', 'US', 38.58, -121.49], ['Lake Tahoe', 'US', 39.10, -120.03, 'tahoe', 35], ['Yosemite', 'US', 37.75, -119.59, '>half dome', 30], ['Big Sur', 'US', 36.27, -121.81, '', 40], ['Palm Springs', 'US', 33.83, -116.55],
  ['Death Valley', 'US', 36.50, -117.00, '', 60], ['Joshua Tree', 'US', 33.90, -115.90, '', 40], ['Mount Shasta', 'US', 41.41, -122.19, 'shasta'], ['Seattle', 'US', 47.61, -122.33], ['Portland, Oregon', 'US', 45.52, -122.68, 'portland'],
  ['Mount Rainier', 'US', 46.85, -121.76, 'rainier'], ['Mount St. Helens', 'US', 46.19, -122.19, 'mt st helens|st helens'], ['Mount Hood', 'US', 45.37, -121.70], ['Cannon Beach', 'US', 45.89, -123.96], ['Crater Lake', 'US', 42.94, -122.11],
  ['Denver', 'US', 39.74, -104.99], ['Aspen', 'US', 39.19, -106.82], ['Vail', 'US', 39.64, -106.37], ['Breckenridge', 'US', 39.48, -106.04], ['Salt Lake City', 'US', 40.76, -111.89], ['Park City', 'US', 40.65, -111.50], ['Moab', 'US', 38.57, -109.55],
  ['Zion National Park', 'US', 37.20, -112.99, 'zion'], ['Grand Canyon', 'US', 36.06, -112.11, '', 45], ['Phoenix', 'US', 33.45, -112.07], ['Sedona', 'US', 34.87, -111.76], ['Tucson', 'US', 32.22, -110.97], ['Flagstaff', 'US', 35.20, -111.65],
  ['Albuquerque', 'US', 35.08, -106.65], ['Santa Fe', 'US', 35.69, -105.94], ['Yellowstone', 'US', 44.55, -110.60, '', 65], ['Glacier National Park', 'US', 48.70, -113.72, '', 45], ['Big Sky', 'US', 45.28, -111.40], ['Reno', 'US', 39.53, -119.81],
  ['Boise', 'US', 43.62, -116.21], ['Anchorage', 'US', 61.22, -149.90], ['Juneau', 'US', 58.30, -134.42], ['Fairbanks', 'US', 64.84, -147.72], ['Brooks Falls', 'US', 58.55, -155.79, '>katmai'], ['Denali', 'US', 63.07, -151.01, 'mount mckinley'],
  ['Ketchikan', 'US', 55.34, -131.65], ['Waikiki', 'US', 21.28, -157.83], ['Oahu', 'US', 21.46, -157.98, '', 40], ['Kauai', 'US', 22.05, -159.50, '', 40],
  // The middle and the east of the USA
  ['Dallas', 'US', 32.78, -96.80], ['Austin', 'US', 30.27, -97.74], ['San Antonio', 'US', 29.42, -98.49], ['Corpus Christi', 'US', 27.80, -97.40], ['El Paso', 'US', 31.76, -106.49], ['Oklahoma City', 'US', 35.47, -97.52], ['Kansas City', 'US', 39.10, -94.58],
  ['St. Louis', 'US', 38.63, -90.20, 'saint louis|st louis'], ['Memphis', 'US', 35.15, -90.05], ['Minneapolis', 'US', 44.98, -93.27], ['Milwaukee', 'US', 43.04, -87.91], ['Detroit', 'US', 42.33, -83.05], ['Cleveland', 'US', 41.50, -81.69],
  ['Cincinnati', 'US', 39.10, -84.51], ['Columbus', 'US', 39.96, -83.00], ['Indianapolis', 'US', 39.77, -86.16], ['Pittsburgh', 'US', 40.44, -80.00], ['Philadelphia', 'US', 39.95, -75.17], ['Baltimore', 'US', 39.29, -76.61],
  ['Washington, DC', 'US', 38.91, -77.04, 'washington dc|>white house'], ['Buffalo', 'US', 42.89, -78.88], ['Lake Placid', 'US', 44.28, -73.98], ['Burlington', 'US', 44.48, -73.21], ['Stowe', 'US', 44.47, -72.69],
  ['Mount Washington', 'US', 44.27, -71.30], ['Nantucket', 'US', 41.28, -70.10], ['Virginia Beach', 'US', 36.85, -75.98], ['Charlotte', 'US', 35.23, -80.84], ['Asheville', 'US', 35.60, -82.55], ['Smoky Mountains', 'US', 35.61, -83.49, 'great smoky mountains|>gatlinburg', 40],
  ['Atlanta', 'US', 33.75, -84.39], ['Savannah', 'US', 32.08, -81.09], ['Charleston', 'US', 32.78, -79.93], ['Hilton Head', 'US', 32.16, -80.75], ['Jacksonville', 'US', 30.33, -81.66], ['Orlando', 'US', 28.54, -81.38], ['Tampa', 'US', 27.95, -82.46],
  ['West Palm Beach', 'US', 26.71, -80.05], ['Siesta Key', 'US', 27.27, -82.55], ['Cocoa Beach', 'US', 28.32, -80.61], ['Mackinac Island', 'US', 45.85, -84.62, 'mackinac|>mackinac bridge'], ['Traverse City', 'US', 44.76, -85.62],
  // Canada, Mexico, Middle and South America, the Caribbean
  ['Montreal', 'CA', 45.50, -73.57], ['Quebec City', 'CA', 46.81, -71.21], ['Ottawa', 'CA', 45.42, -75.70], ['Halifax', 'CA', 44.65, -63.58], ['Banff', 'CA', 51.18, -115.57], ['Lake Louise', 'CA', 51.42, -116.18], ['Jasper', 'CA', 52.87, -118.08],
  ['Whistler', 'CA', 50.12, -122.95], ['Edmonton', 'CA', 53.55, -113.49], ['Winnipeg', 'CA', 49.90, -97.14], ['Kelowna', 'CA', 49.89, -119.50], ['Churchill', 'CA', 58.77, -94.17],
  ['Cancun', 'MX', 21.16, -86.85], ['Playa del Carmen', 'MX', 20.63, -87.08], ['Tulum', 'MX', 20.21, -87.46], ['Acapulco', 'MX', 16.86, -99.88], ['Guadalajara', 'MX', 20.67, -103.35], ['Tijuana', 'MX', 32.53, -117.02], ['Popocatepetl', 'MX', 19.02, -98.62],
  ['Mazatlan', 'MX', 23.25, -106.41], ['Puerto Escondido', 'MX', 15.86, -97.07], ['Havana', 'CU', 23.11, -82.37, '>cuba|la habana'], ['Nassau', 'BS', 25.06, -77.35, '>bahamas'], ['Jamaica', 'JM', 18.10, -77.30, '>montego bay|>negril', 120],
  ['Barbados', 'BB', 13.19, -59.54, '', 25], ['Aruba', 'AW', 12.52, -69.97, '', 25], ['Bonaire', 'BQ', 12.20, -68.26, '', 25], ['Cayman Islands', 'KY', 19.32, -81.24, 'grand cayman', 60], ['Punta Cana', 'DO', 18.58, -68.40],
  ['Puerto Rico', 'PR', 18.22, -66.45, '', 100], ['St Lucia', 'LC', 13.91, -60.98, 'saint lucia', 30], ['St Thomas', 'VI', 18.34, -64.93, 'saint thomas'], ['Roatan', 'HN', 16.33, -86.52, '', 40], ['San Jose, Costa Rica', 'CR', 9.93, -84.08],
  ['Panama Canal', 'PA', 9.08, -79.68, '', 45], ['Antigua Guatemala', 'GT', 14.56, -90.73], ['Volcan de Fuego', 'GT', 14.47, -90.88, 'fuego|volcan fuego'], ['Lima', 'PE', -12.05, -77.04, '>peru'], ['Machu Picchu', 'PE', -13.16, -72.55], ['Cusco', 'PE', -13.53, -71.97, 'cuzco'],
  ['Bogota', 'CO', 4.71, -74.07, '>colombia'], ['Cartagena', 'CO', 10.39, -75.51], ['Medellin', 'CO', 6.24, -75.58], ['Quito', 'EC', -0.18, -78.47], ['Galapagos', 'EC', -0.74, -90.32, 'galapagos islands', 150], ['Caracas', 'VE', 10.49, -66.88, '>venezuela'],
  ['La Paz', 'BO', -16.50, -68.15, '>bolivia'], ['Santiago', 'CL', -33.45, -70.67, 'santiago de chile'], ['Valparaiso', 'CL', -33.05, -71.62], ['Torres del Paine', 'CL', -50.94, -73.41], ['Buenos Aires', 'AR', -34.60, -58.38], ['Ushuaia', 'AR', -54.80, -68.30],
  ['Bariloche', 'AR', -41.13, -71.31], ['Mendoza', 'AR', -32.89, -68.84], ['Iguazu Falls', 'AR', -25.69, -54.44, 'iguacu|iguassu|iguazu'], ['Montevideo', 'UY', -34.90, -56.16, '>uruguay'], ['Sao Paulo', 'BR', -23.55, -46.63], ['Florianopolis', 'BR', -27.60, -48.55],
  ['Salvador', 'BR', -12.97, -38.50], ['Brasilia', 'BR', -15.79, -47.88], ['Copacabana', 'BR', -22.97, -43.18, '>ipanema'],
];

// Famous sights that people ask for by name. Most of them have no cam, and then the search says so and shows the closest ones: "We have not found a cam for Big Ben yet".
// Without this list it only looked at the letters: Big Ben was Big Bend in Texas, and Central Park a park in Calgary.
// A cam that has the name of the sight in its own name, or in the sentence about what you can see there, still comes first.
// [name the way it is said inside a sentence, country, latitude, longitude, other names (as above), the town page that goes with it, km around it (as above)]
const SIGHTS = [
  // London and the rest of Britain
  ['Big Ben', 'GB', 51.501, -0.125, 'houses of parliament|palace of westminster', 'London'], ['Buckingham Palace', 'GB', 51.501, -0.142, '', 'London'], ['Westminster Abbey', 'GB', 51.499, -0.127, '', 'London'],
  ['Downing Street', 'GB', 51.503, -0.128, '10 downing street', 'London'], ['the London Eye', 'GB', 51.503, -0.120, '', 'London'], ['the Tower of London', 'GB', 51.508, -0.076, 'tower bridge', 'London'], ['the Shard', 'GB', 51.505, -0.087, '', 'London'],
  ["St Paul's Cathedral", 'GB', 51.514, -0.098, '', 'London'], ['Covent Garden', 'GB', 51.512, -0.123, '', 'London'], ['Oxford Street', 'GB', 51.515, -0.142, '', 'London'], ['Abbey Road', 'GB', 51.532, -0.178, 'abbey road crossing', 'London'],
  ['Wembley Stadium', 'GB', 51.556, -0.280, 'wembley', 'London'], ['Heathrow Airport', 'GB', 51.470, -0.454, 'heathrow|london heathrow|lhr', 'London'], ['Gatwick Airport', 'GB', 51.154, -0.182, 'gatwick|london gatwick', 'London'],
  ['Windsor Castle', 'GB', 51.484, -0.604, ''], ['Stonehenge', 'GB', 51.179, -1.826, 'stone henge'], ['the White Cliffs of Dover', 'GB', 51.131, 1.359, 'cliffs of dover|>dover'],
  ['Edinburgh Castle', 'GB', 55.949, -3.200, '', 'Edinburgh'], ['Ben Nevis', 'GB', 56.797, -5.004, '', 'Fort William'],
  // France, Spain, Italy, Germany, the north
  ['the Eiffel Tower', 'FR', 48.858, 2.294, 'tour eiffel', 'Paris'], ['Notre-Dame', 'FR', 48.853, 2.350, 'notre dame de paris|notre dame cathedral', 'Paris'], ['the Arc de Triomphe', 'FR', 48.874, 2.295, 'arc du triomphe', 'Paris'],
  ['the Louvre', 'FR', 48.861, 2.338, 'louvre museum|louvre pyramid', 'Paris'], ['the Champs-Élysées', 'FR', 48.870, 2.308, '', 'Paris'], ['the Moulin Rouge', 'FR', 48.884, 2.332, '', 'Paris'],
  ['Versailles', 'FR', 48.805, 2.120, 'palace of versailles', 'Paris'], ['Disneyland Paris', 'FR', 48.872, 2.776, 'euro disney|disney paris', 'Paris'],
  ['the Sagrada Familia', 'ES', 41.404, 2.174, 'la sagrada familia', 'Barcelona'], ['La Rambla', 'ES', 41.381, 2.173, 'las ramblas|ramblas', 'Barcelona'], ['Park Güell', 'ES', 41.414, 2.153, 'parc guell', 'Barcelona'],
  ['Camp Nou', 'ES', 41.381, 2.123, 'nou camp', 'Barcelona'], ['the Alhambra', 'ES', 37.176, -3.588, 'alhambra palace'],
  ['the Trevi Fountain', 'IT', 41.901, 12.483, 'fontana di trevi', 'Rome'], ['the Spanish Steps', 'IT', 41.906, 12.483, '', 'Rome'], ['the Pantheon', 'IT', 41.899, 12.477, '', 'Rome'],
  ['the Leaning Tower of Pisa', 'IT', 43.723, 10.397, 'leaning tower|tower of pisa'], ["St Mark's Square", 'IT', 45.434, 12.339, 'piazza san marco', 'Venice'],
  ['the Brandenburg Gate', 'DE', 52.516, 13.378, 'brandenburger tor', 'Berlin'], ['the Berlin Wall', 'DE', 52.535, 13.390, '>east side gallery|>checkpoint charlie', 'Berlin'], ['Schiphol Airport', 'NL', 52.310, 4.768, 'schiphol|amsterdam airport', 'Amsterdam'],
  ['the Little Mermaid', 'DK', 55.693, 12.599], ['the Blue Lagoon', 'IS', 63.880, -22.449, '', 'Reykjavik'],
  // Greece, Turkey, Egypt, the Middle East, Russia
  ['the Acropolis', 'GR', 37.972, 23.726, 'parthenon|acropolis of athens', 'Athens'], ['Hagia Sophia', 'TR', 41.009, 28.980, 'ayasofya', 'Istanbul'], ['the Blue Mosque', 'TR', 41.005, 28.977, '', 'Istanbul'],
  ['the Pyramids of Giza', 'EG', 29.977, 31.133, 'pyramids|giza pyramids|egyptian pyramids|great pyramid|great pyramids|>sphinx|>great sphinx'], ['the Dead Sea', 'JO', 31.50, 35.48, '', '', 35],
  ['the Burj Khalifa', 'AE', 25.197, 55.274, '', 'Dubai'], ['Palm Jumeirah', 'AE', 25.112, 55.139, '', 'Dubai'], ['Red Square', 'RU', 55.754, 37.620, '>kremlin'],
  // Asia and the Pacific
  ['the Golden Temple', 'IN', 31.620, 74.877], ['the Forbidden City', 'CN', 39.916, 116.397, '>tiananmen square|>tiananmen'], ['Marina Bay Sands', 'SG', 1.283, 103.861, '>marina bay|>gardens by the bay', 'Singapore'],
  ['the Petronas Towers', 'MY', 3.158, 101.712, 'petronas twin towers|petronas'], ['Borobudur', 'ID', -7.608, 110.204], ['Mount Bromo', 'ID', -7.942, 112.953, 'bromo'],
  ['the Sydney Opera House', 'AU', -33.857, 151.215, '', 'Sydney'], ['the Twelve Apostles', 'AU', -38.662, 143.105, '12 apostles'], ['Hobbiton', 'NZ', -37.872, 175.683],
  // New York and the east of the USA
  ['the Statue of Liberty', 'US', 40.689, -74.045, 'lady liberty|>liberty island|>ellis island', 'New York'], ['Central Park', 'US', 40.783, -73.965, '', 'New York'], ['the Empire State Building', 'US', 40.748, -73.986, 'empire state', 'New York'],
  ['Wall Street', 'US', 40.706, -74.009, '', 'New York'], ['Rockefeller Center', 'US', 40.759, -73.979, 'rockefeller|rockefeller plaza', 'New York'], ['Grand Central Terminal', 'US', 40.753, -73.977, 'grand central|grand central station', 'New York'],
  ['One World Trade Center', 'US', 40.713, -74.013, 'world trade center|freedom tower|>ground zero', 'New York'], ['JFK Airport', 'US', 40.641, -73.778, 'jfk|kennedy airport|john f kennedy airport', 'New York'],
  ['the US Capitol', 'US', 38.890, -77.009, 'united states capitol'], ['the Lincoln Memorial', 'US', 38.889, -77.050], ['the Pentagon', 'US', 38.872, -77.056], ['Disney World', 'US', 28.385, -81.564, 'walt disney world|magic kingdom'],
  // The middle and the west of the USA
  ["O'Hare Airport", 'US', 41.974, -87.907, 'ohare|chicago ohare', 'Chicago'], ['the Willis Tower', 'US', 41.879, -87.636, 'sears tower', 'Chicago'], ['the Gateway Arch', 'US', 38.625, -90.185, 'st louis arch'],
  ['Mount Rushmore', 'US', 43.879, -103.459, 'rushmore'], ['Old Faithful', 'US', 44.460, -110.828, 'old faithful geyser', 'Yellowstone'], ['Grand Prismatic Spring', 'US', 44.525, -110.838, 'grand prismatic', 'Yellowstone'],
  ['Antelope Canyon', 'US', 36.862, -111.374, '', 'Lake Powell and Lees Ferry'], ['Horseshoe Bend', 'US', 36.879, -111.510, '', 'Lake Powell and Lees Ferry'], ['the Hoover Dam', 'US', 36.016, -114.738, '', 'Las Vegas'], ['Area 51', 'US', 37.235, -115.811, '', 'Las Vegas'],
  ['the Space Needle', 'US', 47.620, -122.349, '', 'Seattle'], ['Alcatraz', 'US', 37.827, -122.423, 'alcatraz island', 'San Francisco'], ['the Hollywood Sign', 'US', 34.134, -118.322, '', 'Los Angeles'], ['Disneyland', 'US', 33.812, -117.919, 'disneyland california', 'Los Angeles'],
  // Mexico and South America
  ['Chichen Itza', 'MX', 20.684, -88.568, 'chichen'], ['Christ the Redeemer', 'BR', -22.952, -43.210, 'christ redeemer|cristo redentor', 'Rio de Janeiro'], ['the Nazca Lines', 'PE', -14.739, -75.130, 'nazca'],
  ['Salar de Uyuni', 'BO', -20.13, -67.49, 'uyuni|uyuni salt flats', '', 60],
];

// Parts of a country. A cam counts as being there when its country fits and its spot is inside the shape:
// four numbers are a box [south, west, north, east], more are an outline [lat, lon, lat, lon, ...]. At sea the lines are rough on purpose.
// [name, other names (a|b), country, shape or null, areas that are not part of it]
const AREAS = [
  ['Scotland', '', 'GB', [54.60, -5.25, 54.80, -3.75, 54.98, -3.05, 55.14, -2.77, 55.35, -2.47, 55.48, -2.20, 55.65, -2.28, 55.81, -2.00, 57.50, -1.00, 61.50, 0.00, 61.50, -4.00, 59.00, -9.00, 56.50, -9.00, 55.55, -7.20, 55.42, -6.30, 55.15, -5.70]],
  ['Wales', 'cymru', 'GB', [53.50, -4.90, 53.45, -3.35, 53.27, -3.07, 53.10, -2.95, 52.97, -2.75, 52.90, -3.10, 52.75, -3.15, 52.55, -3.10, 52.35, -3.00, 52.20, -3.10, 51.97, -3.00, 51.83, -2.67, 51.60, -2.65, 51.50, -2.85, 51.35, -3.20, 51.30, -5.50, 52.00, -5.60]],
  ['Northern Ireland', '', 'GB', [53.95, -8.30, 55.35, -8.30, 55.35, -6.00, 54.95, -5.50, 54.30, -5.30, 53.95, -5.80]],
  ['England', '', 'GB', null, 'Scotland|Wales|Northern Ireland'],
  ['New York City', 'nyc', 'US', [40.48, -74.27, 40.64, -74.21, 40.65, -74.06, 40.70, -74.05, 40.72, -74.02, 40.77, -74.00, 40.85, -73.95, 40.92, -73.91, 40.90, -73.77, 40.75, -73.69, 40.58, -73.73, 40.53, -73.95, 40.55, -74.04, 40.48, -74.18]],   // "New York" alone is the state too
  ['Canary Islands', 'canaries|canarias|islas canarias', 'ES', [27.4, -18.3, 29.6, -13.2]], ['Balearic Islands', 'balearics|baleares', 'ES', [38.5, 1.0, 40.3, 4.5]],
  ['Algarve', '', 'PT', [36.90, -9.10, 37.45, -7.35]], ['Azores', 'acores', 'PT', [36.5, -31.5, 40.0, -24.5]],
  ['Sicily', 'sicilia', 'IT', [35.40, 11.80, 38.90, 15.62]], ['Sardinia', 'sardegna', 'IT', [38.8, 8.0, 41.35, 9.9]], ['Corsica', 'corse', 'FR', [41.3, 8.5, 43.1, 9.65]],
  ['Brittany', 'bretagne', 'FR', [47.25, -5.30, 48.95, -5.30, 48.95, -1.95, 48.62, -1.57, 48.50, -1.35, 47.70, -1.20, 47.25, -2.50]], ['Crete', 'kriti', 'GR', [34.70, 23.30, 35.75, 26.50]],
  ['Lofoten', 'lofoten islands', 'NO', [67.6, 12.0, 68.7, 15.3]], ['Lapland', 'lappland', 'FI|SE', [65.55, 14.00, 65.55, 25.30, 65.90, 26.80, 65.95, 28.30, 66.35, 29.20, 66.60, 30.20, 70.30, 30.00, 70.30, 14.00]],
  ['Hokkaido', '', 'JP', [41.36, 139.30, 41.36, 140.50, 41.62, 140.90, 41.62, 146.00, 45.60, 146.00, 45.60, 139.30]], ['Kyushu', '', 'JP', [31.00, 129.30, 33.94, 132.00]],
  ['Tasmania', '', 'AU', [-43.8, 143.8, -39.4, 148.6]], ['Western Australia', '', 'AU', [-35.5, 112.0, -13.5, 129.0]], ['Northern Territory', '', 'AU', [-26.0, 129.0, -10.5, 138.0]], ['South Australia', '', 'AU', [-38.2, 129.0, -26.0, 141.0]],
  ['Queensland', 'qld', 'AU', [-9.0, 138.0, -26.0, 138.0, -26.0, 141.0, -29.0, 141.0, -29.0, 149.0, -28.55, 149.4, -28.6, 150.4, -28.9, 151.0, -29.05, 151.4, -28.55, 152.0, -28.3, 152.5, -28.35, 153.0, -28.17, 153.55, -28.17, 155.0, -9.0, 155.0]],
  ['Victoria', '', 'AU', [-34.0, 141.0, -34.1, 142.2, -34.6, 142.7, -35.3, 143.6, -35.8, 144.3, -36.1, 144.75, -36.0, 145.0, -35.85, 145.5, -36.0, 146.0, -36.1, 146.9, -36.05, 147.3, -36.1, 147.95, -36.8, 148.2, -37.505, 149.98, -39.3, 150.0, -39.3, 141.0]],
  ['New South Wales', 'nsw', 'AU', [-28.0, 141.0, -28.0, 155.0, -37.6, 155.0, -37.6, 141.0], 'Queensland|Victoria'],
  ['British Columbia', 'bc', 'CA', [48.0, -140.0, 60.0, -140.0, 60.0, -120.0, 53.8, -120.0, 52.9, -118.5, 52.2, -117.3, 51.45, -116.35, 51.2, -116.0, 50.6, -115.3, 49.6, -114.65, 49.0, -114.07, 48.0, -123.0]],
  ['Alberta', '', 'CA', [48.9, -120.0, 60.0, -110.0], 'British Columbia'], ['Saskatchewan', '', 'CA', [48.9, -110.0, 60.0, -101.5]], ['Manitoba', '', 'CA', [48.9, -101.5, 60.0, -101.5, 60.0, -94.8, 56.9, -89.0, 52.8, -95.15, 48.9, -95.15]],
  ['Ontario', '', 'CA', [41.0, -83.3, 48.0, -95.15, 52.8, -95.15, 56.9, -89.0, 55.2, -82.2, 51.5, -79.52, 47.5, -79.52, 46.3, -78.9, 46.1, -77.5, 45.85, -76.9, 45.55, -76.6, 45.45, -75.95, 45.44, -75.72, 45.57, -75.2, 45.60, -74.5, 45.20, -74.4, 44.9, -74.8, 43.0, -78.5]],
  ['Nova Scotia', '', 'CA', [43.2, -66.5, 44.6, -66.4, 45.85, -64.3, 46.1, -63.0, 47.3, -60.8, 47.0, -59.6, 45.0, -59.5]],
];

// Parts of the world, as lists of countries. [name, other names (a|b), countries]. Only the ones that have cams end up in /towns.js.
const PARTS = [
  ['Europe', '', 'AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA VA XK'],
  ['Scandinavia', '', 'NO SE DK'], ['The Nordics', 'nordic', 'NO SE DK FI IS FO GL AX'], ['The Baltics', 'baltic|baltic states', 'EE LV LT'],
  ['The Balkans', 'balkan', 'AL BA BG GR HR ME MK RO RS SI XK'],
  ['Africa', '', 'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG YT ZA ZM ZW'],
  ['Asia', '', 'AE AF AM AZ BD BH BN BT CN GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK QA SA SG SY TH TJ TL TM TR TW UZ VN YE'],
  ['Southeast Asia', 'south east asia', 'BN ID KH LA MM MY PH SG TH TL VN'], ['The Middle East', '', 'AE BH CY EG IL IQ IR JO KW LB OM QA SA SY TR YE'],
  ['North America', '', 'US CA MX GL BM'], ['Central America', '', 'BZ CR GT HN NI PA SV'], ['South America', 'latin america', 'AR BO BR CL CO EC FK GF GY PE PY SR UY VE'],
  ['The Caribbean', 'west indies', 'CB BL SX VI VG DO AG AI AW BB BQ BS CU CW DM GD GP HT JM KN KY LC MF MQ MS PR TC TT VC'], ['Oceania', 'the pacific|south pacific', 'AU NZ CK FJ GU MP NC NU PF PG SB TO VU WS'],
];

module.exports = { TOWNS, SIGHTS, AREAS, PARTS };
