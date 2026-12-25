// Hand-written guide text for the city and country pages that get the most search impressions.
// Keys: 'city:<slug>' or 'place:<slug>'. Picks name cam ids; a pick whose cam has left the page is skipped.
// Keep every line true: only say what the cams actually show and facts about the place that do not change.
// A text may only promise what plays. up('id') is true while that cam plays here (research/resting.json), so the old sentence comes back by itself when an owner says yes or a cam wakes up.
const REST = (() => { try { return require('../research/resting.json'); } catch (e) { return {}; } })(), up = id => !REST[id];
const GOLDEN = up('tourismo-malta-pilot-at-ir-ramla-tal-mix'), RIBEIRA = up('porto-ribeira-and-vila-nova-de-gaia'), ACUNA = up('ciudad-acuna-the-border-bridge-to-del-rio-texas'), PLAZA = up('ciudad-acuna-the-macroplaza'), CORDOVA = up('ciudad-juarez-the-queue-for-the-cordova-americas-bridge') || up('transmisi-n-en-vivo-puente-internacional-3');
module.exports = {
  'city:tokyo': {
    lede: 'Tokyo is one of the easiest cities in the world to watch live. Shibuya Crossing, Shinjuku’s back alleys, Tokyo Tower and the bay all have cameras pointed at them around the clock.',
    picks: [
      { id: 'shibuya-scramble-crossing-tokyo-japan', why: 'the famous scramble. Every couple of minutes the lights stop all traffic and the crowd crosses in every direction at once.' },
      { id: 'shinjuku-east-exit-3d-cat-screen-tokyo', why: 'outside Shinjuku Station’s East Exit, under the giant 3D cat billboard. Busy at every hour.' },
      { id: 'tokyo-shinjuku-jr-omoideyokocho-2024', why: 'Omoide Yokocho in Shinjuku, the narrow lane of tiny bars and yakitori stalls beside the JR tracks. Best after dark.' },
      { id: 'tokyo-tower-live-camera', why: 'Tokyo’s red-and-white tower. Worth a look at night when it is lit up.' },
      { id: 'hamamatsu-cho-railway-tracks-tokyo', why: 'a train-spotter’s favourite: commuter trains and the Shinkansen passing on parallel tracks.' },
      { id: 'ryogoku-tokyo-s-sumo-district', why: 'Ryogoku, home of the national sumo hall.' },
      { id: 'sunshine-60-street-ikebukuro-tokyo', why: 'Sunshine 60 Street in Ikebukuro, a packed shopping street.' },
      { id: 'tokyo-bay-from-shinonome', why: 'a wide view across Tokyo Bay and the expressways, best at dusk when the lights come on.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Tokyo is on Japan Standard Time (UTC+9) all year, with no daylight saving. When it is breakfast time in Ireland or the UK, it is evening in Tokyo, which is the best time to watch: the neon is on and the crossings are at their busiest.',
        'Weekday rush hours (roughly 7 to 9 in the morning and 5 to 8 in the evening, local time) are when Shibuya and the station cams are most crowded. Late at night the streets go quiet, but the bar alleys in Shinjuku keep going.',
      ] },
    ],
    faq: [
      { q: 'Is there a live camera of Shibuya Crossing?', a: 'Yes. There are several on this page, including two looking straight down on the scramble crossing and one on Center Gai. They stream live video 24 hours a day.' },
      { q: 'What time is it in Tokyo right now?', a: 'Tokyo is on Japan Standard Time, UTC+9, with no daylight saving. Each cam page shows the current local time next to the stream.' },
      { q: 'Are these Tokyo webcams free to watch?', a: 'Yes. They are public streams published by the people who run the cameras. There is no sign-up.' },
    ],
  },

  'place:taiwan': {
    title: 'Taiwan live webcams: coast, mountains and cities',
    desc: 'Watch Taiwan live: Taipei below its mountains, cruise ships in Keelung, the blue bays of Kenting, sheep at Cingjing Farm, the highest road pass and the Pacific coast.',
    lede: 'Taiwan is a small island with a lot in it: surf beaches, mountain roads above 3,000 metres, tea hills, old temples and busy harbours. Most of these cameras belong to public offices such as national parks, scenic areas and the road, weather and water services, so you see the real thing, rain included.',
    picks: [
      { id: 'taipei-the-skyline-and-the-mountains-across-the-river', why: 'the capital from across the river, with the ridge of Yangmingshan behind it. Best around sunset, when the lights come on.' },
      { id: 'keelung-cruise-ships-and-the-maritime-plaza', why: 'cruise ships, ferries and the evening crowd in the middle of the port of Keelung.' },
      { id: 'qixingtan-the-blue-bay-and-its-pebble-beach', why: 'the deep blue Pacific and a long pebble beach near Hualien.' },
      { id: 'kenting-fish-on-the-coral-reef-under-water', why: 'under water on the reef of South Bay. Go in daylight, Taiwan time.' },
      { id: 'cingjing-farm-sheep-on-the-high-green-hillside', why: 'sheep on a steep mountain pasture with a little white windmill.' },
      { id: 'wuling-the-top-of-taiwans-highest-road-pass', why: 'the car park at the top of the highest road pass in Taiwan, 3,275 metres up. In a cold spell there can be snow.' },
      { id: 'sandiaojiao-the-white-lighthouse-on-the-eastern-cape', why: 'the white lighthouse on the easternmost cape of the main island.' },
      { id: 'kenting-yachts-in-the-harbour-of-houbihu', why: 'yachts and dive boats at the warm southern end of the island.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Taiwan is eight hours ahead of Ireland and the UK in winter and seven in summer. It is the same time all over the island and the clocks never change. For daylight, look in the late evening, at night or in the early morning from Europe, or in the evening from America.',
        'The sun comes up over the Pacific on the east coast (Yilan, Hualien, Taitung) and goes down over the sea on the west coast (Tainan, Kaohsiung and the west side of Kenting), so you can catch both on one small island.',
      ] },
      { h: 'Rain in the north, sun in the south', p: [
        'In winter the wind blows from the north-east. It often brings grey skies and drizzle to Taipei, Keelung and Yilan, while Tainan, Kaohsiung and Kenting stay dry and bright. If one end of the island is lost in cloud, try the other.',
        'In summer it is hot everywhere and typhoons can pass, most of them between July and September. The harbour and coast cams show how big the waves get, and some may go off for a while when a storm hits.',
      ] },
    ],
    faq: [
      { q: 'What time is it in Taiwan?', a: 'Taiwan is on UTC+8 all year, with no summer time. That is eight hours ahead of Ireland and the UK in winter and seven hours ahead in summer.' },
      { q: 'Who runs the cameras in Taiwan?', a: 'Mostly public bodies: national parks and scenic areas, the forestry service, the highway bureau, the weather service, the water agency, the ocean research academy and several cities and counties. Some come from temples, farms, dive shops and people who love their view. Each cam page says who it is.' },
      { q: 'Are the Taiwan webcams free to watch?', a: 'Yes. They are public cameras and there is no sign-up.' },
    ],
  },

  'city:taipei': {
    lede: 'Taipei lies in a bowl of green mountains, and that is what these cameras show best: the skyline from across the river, a crossing full of scooters, and the meadows and forest of Yangmingshan National Park just above the city.',
    picks: [
      { id: 'taipei-the-skyline-and-the-mountains-across-the-river', why: 'the towers of the old city centre with the ridge of Yangmingshan behind them. Lovely at sunset and after dark.' },
      { id: 'taipei-the-crossing-on-ruiguang-road-in-neihu', why: 'a city crossing seen from high above, in the office district of Neihu.' },
      { id: 'yangmingshan-all-of-taipei-from-the-forest', why: 'the whole city and its river from the forest of the national park.' },
      { id: 'yangmingshan-walkers-on-the-qingtiangang-meadow', why: 'the high meadow that people from Taipei walk to on days off.' },
      { id: 'yangmingshan-the-wooden-deck-at-datun-nature-park', why: 'a quiet wooden deck among the hills, often half in the clouds.' },
    ],
    sections: [
      { h: 'City below, clouds above', p: [
        'Yangmingshan is a group of old volcanoes on the northern edge of Taipei. The highest is Mount Qixing, 1,120 metres. The park has its own weather: it can be thick fog on the meadow while the city below is in the sun. That is worth a look on the cameras before anyone drives up.',
        'Taipei is on UTC+8 all year, eight hours ahead of Ireland and the UK in winter and seven in summer. When the lights come on over the skyline it is late morning in Europe, or midday in summer.',
      ] },
    ],
  },

  'city:matsumoto-and-kamikochi': {
    lede: 'Matsumoto has one of the oldest castles in Japan, and behind the city the Northern Alps go up to 3,000 metres. These cameras show both: the black keep and its moat, and the rivers, birch woods and volcanoes around Kamikochi and Norikura.',
    picks: [
      { id: 'matsumoto-castle-the-honmaru-garden-and-the-keep', why: 'the black and white keep from its inner garden.' },
      { id: 'kamikochi-kappa-bashi-camera', why: 'the famous wooden bridge at Kamikochi with the Hotaka peaks behind it.' },
      { id: 'mount-yakedake-the-volcano-above-kamikochi', why: 'the volcano that stands over the Kamikochi valley.' },
      { id: 'matsumoto-castle-the-keep-from-above', why: 'the whole castle island from above, with the Alps behind it on clear days.' },
      { id: 'kamagafuchi-a-curtain-of-water-azusa-river', why: 'a broad curtain of water where the Azusa leaves the valley.' },
      { id: 'mount-norikura-the-bare-summits-from-the-highlands', why: 'a volcano of 3,026 metres, deep in snow for more than half the year.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Japan is on UTC+9 all year, nine hours ahead of Ireland and the UK in winter and eight in summer. Morning in the mountains is the evening before in Europe. The peaks are most often free of cloud early in the day.',
        'Kamikochi is closed to visitors from the middle of November to the middle of April, so in winter the bridge camera shows a valley with nobody in it. In summer it is one of the best loved walks in the country, and private cars have to stay outside.',
      ] },
    ],
    faq: [
      { q: 'How old is Matsumoto Castle?', a: 'The keep was built in the 1590s. It is one of twelve in Japan that have come down to us from the age of the samurai, and one of five that are national treasures.' },
    ],
  },

  'city:izu-peninsula': {
    lede: 'The Izu Peninsula hangs down into the Pacific south-west of Tokyo. It is the seaside of the capital: sandy coves, hot springs, a small white lighthouse at the very tip and, in Kawazu, a zoo full of giant tortoises.',
    picks: [
      { id: 'shimoda-the-round-cove-of-sotoura', why: 'a small round bay of blue-green water, one of nine beaches around Shimoda.' },
      { id: 'yumigahama-palms-and-pines-along-the-beach', why: 'a long bow of sand with old pines behind it, live video.' },
      { id: 'giant-tortoise-ranch-izoo-shizuoka', why: 'giant tortoises on their daily rounds. Slow, but always up to something.' },
      { id: 'irozaki-the-lighthouse-at-the-tip-of-izu', why: 'the little white lighthouse at the southern end of the peninsula.' },
      { id: 'shimoda-izu-the-harbour', why: 'the harbour that opened to American ships in 1854.' },
      { id: 'kawazu-trains-crossing-the-river', why: 'the coast railway over the Kawazu River, a town known for its early cherry blossom.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Japan is on UTC+9 all year, nine hours ahead of Ireland and the UK in winter and eight in summer. It is light in Izu while most of Europe sleeps, so early risers and night owls get the best of it.',
        'The cherry trees of Kawazu flower from about the middle of February to early March, weeks before the ones in Tokyo. The beaches are busiest in July and August.',
      ] },
    ],
  },

  'city:shimanami-kaido': {
    lede: 'The Shimanami Kaido is a road over the sea. It hops from Onomichi on Japan\'s main island over six smaller islands to Imabari on Shikoku, and it has a path for bicycles all the way. These cameras watch both ends.',
    picks: [
      { id: 'kurushima-strait-the-giant-bridge-from-close-by', why: 'one of the tall towers from close by, with the traffic high above the water.' },
      { id: 'kurushima-strait-the-bridges-from-mount-kiro', why: 'three suspension bridges in a row, from the lookout on Mount Kiro.' },
      { id: 'onomichi-view-from-the-senkoji-ropeway', why: 'the other end: the rooftops of Onomichi and the narrow strait.' },
      { id: 'kurushima-strait-ships-passing-with-their-names', why: 'cargo ships in the tide, each with its name on the screen.' },
    ],
    sections: [
      { h: 'Bridges, islands and a fast tide', p: [
        'The road opened in full in 1999. The Kurushima bridges at the southern end are about four kilometres long together, and they were the first in the world to put three suspension bridges in one line.',
        'The tide runs hard through the Kurushima Strait, at times as fast as ten knots. Ships even change sides here, depending on which way the water flows. It is light there when it is night in Europe: Japan is on UTC+9 all year.',
      ] },
    ],
  },

  'city:miyazaki': {
    lede: 'Miyazaki is the warm south-east corner of Kyushu. These cameras show the palm trees along its river, the coast road that runs south beside the Pacific, and the volcanoes of the Kirishima mountains inland, with steam coming out of the ground.',
    picks: [
      { id: 'ebino-plateau-the-steam-vents-of-mount-io', why: 'steam puffing out of a crater that woke up in 2018, after 250 quiet years.' },
      { id: 'miyazaki-the-oyodo-river-and-the-palm-trees', why: 'palm trees on the river in the middle of the city.' },
      { id: 'kirishima-down-into-the-ohachi-crater', why: 'straight down into a deep red and grey crater.' },
      { id: 'miyaura-the-nichinan-coast-road-above-the-rocks', why: 'the coast road curving round a wooded cliff above the Pacific.' },
      { id: 'ebino-plateau-the-peaks-of-the-kirishima-mountains', why: 'two dark peaks side by side beyond the open grassland.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Japan is on UTC+9 all year, nine hours ahead of Ireland and the UK in winter and eight in summer. It gets light on this coast when it is late evening in Europe.',
        'Winter days are mild and often sunny by the sea, while there can be snow around the vents up on the Ebino Plateau.',
      ] },
    ],
  },

  'city:beppu-and-oita': {
    lede: 'Beppu has more hot springs than any other town in Japan, and steam rises between its houses all day. These cameras show the bay with its coast railway, an inn full of cats, and the bare volcanoes of the Kuju mountains behind.',
    picks: [
      { id: 'beppu-the-cats-of-the-inn-at-their-window', why: 'the cats of an old hot spring inn, usually asleep and always worth a look.' },
      { id: 'beppu-bay-camera-limited-express-yufuin-', why: 'trains and cars side by side along the sea wall.' },
      { id: 'mount-hossho-the-bare-crater-slopes-kuju', why: 'close up on the bare slopes of a volcano.' },
      { id: 'beppu-bay-the-coast-road-and-the-hills', why: 'the whole bay from a hotel roof.' },
      { id: 'yabakei-where-two-rocky-rivers-meet', why: 'two mountain rivers meeting in a rocky gorge.' },
      { id: 'kuju-mountains-the-high-ridge-from-ueno', why: 'the highest mountains on the main island of Kyushu.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Japan is on UTC+9 all year, nine hours ahead of Ireland and the UK in winter and eight in summer. The cats keep their own hours, but late evening in Europe is breakfast time at the inn.',
        'There is even skiing down here: the run at Kuju is one of the southernmost in Japan, and most of its snow is made by machines.',
      ] },
    ],
  },

  'city:wakayama-and-koyasan': {
    lede: 'South of Osaka the land climbs into deep forest, and in the middle of it stands Koyasan, a town of temples high in the mountains. These cameras show its great red pagoda, and the coast below with a white beach, fishing towns and a reef under water.',
    picks: [
      { id: 'koyasan-the-great-red-pagoda', why: 'the Konpon Daito, the red and white pagoda at the heart of Koyasan.' },
      { id: 'shirahama-wakayama-the-white-beach', why: 'a curved beach of very white sand.' },
      { id: 'kushimoto-the-reef-under-the-sea', why: 'fish on a reef, under water. Best by day.' },
      { id: 'saikazaki-the-fishing-port-and-the-hillside-houses', why: 'houses stacked up a hill above the boats.' },
      { id: 'kushimoto-the-roofs-and-the-bay-from-the-hill', why: 'the southernmost town of Japan\'s main island.' },
    ],
    sections: [
      { h: 'A town of temples, and a warm sea', p: [
        'The monk Kukai was given the mountain in the year 816. Today there are more than a hundred temples in Koyasan, and visitors can stay the night in many of them. Snow is common here in winter.',
        'Down at Kushimoto the warm Kuroshio current runs close to the shore, so corals and bright fish live much further north than you would expect.',
        'Japan is on UTC+9 all year, nine hours ahead of Ireland and the UK in winter and eight in summer.',
      ] },
    ],
  },

  'city:kenting': {
    lede: 'Kenting is the warm southern tip of Taiwan: coral reefs, sandy bays and a national park between three seas. These cameras go all the way round it, from the sunset side in the west to the surf in the east, and one of them is under water.',
    picks: [
      { id: 'kenting-south-bay-from-the-hillside', why: 'the whole curve of South Bay, one of the most popular beaches of Kenting.' },
      { id: 'kenting-fish-on-the-coral-reef-under-water', why: 'four metres down on the reef. Fish swim right up to the glass by day.' },
      { id: 'kenting-yachts-in-the-harbour-of-houbihu', why: 'yachts, dive boats and the green hills of the national park.' },
      { id: 'kenting-the-little-bay-of-wanlitong', why: 'a small rocky bay where snorkellers go in.' },
      { id: 'jialeshui-waves-on-taiwans-wild-south-east-corner', why: 'the wild side, where the open Pacific comes in and surfers wait for it.' },
      { id: 'kenting-the-big-sky-and-the-sea-from-guanshan', why: 'the hill for sunsets over the sea.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Kenting is on UTC+8 all year. The bays are at their bluest around the middle of the day there, which is early morning in Europe. The sun goes down over the sea at Guanshan, Wanlitong and Shanhai.',
        'From about October to March a strong, dry wind falls from the hills here. People call it the luoshan wind. You can see it in the palms at Hejie and in the white caps on the water, while the sky stays blue.',
      ] },
    ],
  },

  'city:tromso': {
    lede: 'Tromsø sits about 350 km north of the Arctic Circle. People watch it for the northern lights, for the polar night when the sun never rises, and for the midnight sun in summer.',
    picks: [
      { id: 'troms-aurora-cam', why: 'pointed at the sky for the northern lights. Check it on a clear, dark night.' },
      { id: 'troms-harbour-and-city-centre', why: 'the harbour and the town centre, live video.' },
      { id: 'troms-alpinpark', why: 'the ski slopes at Tromsø Alpinpark, live video. Floodlit in the dark months.' },
      { id: 'tromso-fjellheisen', why: 'from Fjellheisen, the mountain above town, looking down on the island and the bridge. (The cable car itself is being rebuilt; a sign on the camera says it reopens in 2027.)' },
      { id: 'tromso-north', why: 'a still image looking north, updated through the day.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'From late November to mid-January the sun does not rise over Tromsø. Around midday there is a few hours of blue twilight, then it is dark again. From late May to late July it is the other way round: the sun does not set.',
        'The aurora season runs from about September to March. It needs a dark, clear sky, so the aurora cam is worth checking in the evening and night, local time. Tromsø is on Central European Time, one hour ahead of Ireland and the UK.',
      ] },
    ],
    faq: [
      { q: 'Can I watch the northern lights live in Tromsø?', a: 'Yes, when they are out. The Tromsø Aurora Cam on this page points at the night sky. You need a clear night between about September and March; cloud or the bright summer nights hide them.' },
      { q: 'Why is the Tromsø webcam dark in the middle of the day?', a: 'From late November to mid-January is the polar night: the sun stays below the horizon all day. You get a few hours of blue twilight around midday and darkness the rest of the time.' },
      { q: 'What time is it in Tromsø?', a: 'Tromsø is on Central European Time (UTC+1), or UTC+2 in summer: one hour ahead of Ireland and the UK all year.' },
    ],
  },

  'city:venice': {
    lede: 'Venice live: the Rialto Bridge, the Grand Canal, St Mark’s basin and the lagoon. Most of these cameras sit in hotels and palazzi along the water, so you get the boat traffic up close.',
    picks: [
      { id: 'venice-italy-rialto-bridge-streaming-fro', why: 'the Rialto Bridge from Palazzo Bembo, with gondolas, vaporetti and delivery boats on the Grand Canal below.' },
      { id: 'venice-san-marco-basin-in-streaming', why: 'St Mark’s basin, where the cruise boats, water taxis and the San Giorgio island view are.' },
      { id: 'grand-canal-venice-from-ristorante-tratt', why: 'another stretch of the Grand Canal, close to water level.' },
      { id: 'ponte-delle-guglie-venice-view-from-hote', why: 'Ponte delle Guglie on the Cannaregio canal, a busy local crossing near the station.' },
      { id: 'venice-laguna-of-venice-with-30x-from-ca', why: 'a zoom camera out over the lagoon.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Venice is on Central European Time, one hour ahead of Ireland and the UK. Early morning is when the city works: delivery barges, rubbish boats and commuters on the vaporetto, before the day-trippers arrive. Sunset over the basin is the other good time.',
        'In autumn and winter, watch for acqua alta, the high tides that flood the lowest parts of the city. Big events like Carnival in February and the Regata Storica in September show up on the canal cams too.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Rialto Bridge?', a: 'Yes. The Rialto Bridge cam on this page streams live from Palazzo Bembo on the Grand Canal, 24 hours a day.' },
      { q: 'Can I see if Venice is flooded right now?', a: 'The canal and basin cams show the water level in real time, so during acqua alta you can see the water come up along the banks.' },
      { q: 'Are the Venice webcams free?', a: 'Yes. They are public streams run by the hotels and businesses that own the cameras. No sign-up.' },
    ],
  },

  'city:dublin': {
    lede: 'Dublin live, from the port and the Liffey to Dublin Bay off Dún Laoghaire and a few ordinary northside streets.',
    picks: [
      { id: 'dublin-port-city-view-ship-movements-on-', why: 'ships coming up the Liffey into Dublin Port, with the city behind.' },
      { id: 'dublin-port-poolbeg-lighthouse-view', why: 'Dublin Port’s own camera at the red Poolbeg Lighthouse, where every ship in and out passes.' },
      { id: 'dublin-bay-ships-at-dublin-port', why: 'Dublin Bay and the ferries in and out of the port.' },
      { id: 'dun-laoghaire-east-pier-dublin-bay', why: 'Dublin Bay from Dún Laoghaire, a still image that refreshes through the day.' },
      { id: 'the-brian-boru-pub-glasnevin-dublin-irel', why: 'outside the Brian Boru pub in Glasnevin, an everyday Dublin street corner.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Dublin runs on Irish time: GMT in winter, an hour ahead in summer. The port cams are busiest in the morning and evening when the ferries to Holyhead and Liverpool come and go.',
        'On a summer evening the bay cams catch the light over the water; in winter the port cams are lit up against the dark.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of Dublin Port?', a: 'Yes, three. Dublin Port runs one at the Poolbeg Lighthouse, one looks across Dublin Bay at the ferries, and one watches ships coming up the River Liffey with the city behind them.' },
      { q: 'Are there more webcams in Ireland?', a: 'Yes. The Ireland page has cams from Galway, the west coast and around the country.' },
    ],
  },

  'city:amsterdam': {
    lede: 'Amsterdam live: the railway into Centraal Station, the IJ harbour behind it, and the city from the water side.',
    picks: [
      { id: 'amsterdam-de-vijf-bruggen-camera-1', why: 'ProRail’s own camera at De Vijf Bruggen, the rail bridges on the way into Centraal. A train every minute or two at busy times.' },
      { id: 'amsterdam-stationseiland-centraal-statio', why: 'Stationseiland, the island Centraal Station is built on.' },
      { id: 'movenpick-hotel-panoramic-rooftop-view-i', why: 'a rooftop panorama over the IJ, with ferries and river cruise ships.' },
      { id: 'station-amsterdam-centraal-de-vijf-brugg', why: 'a second ProRail angle on the same bridges, looking towards the station.' },
      { id: 'amsterdam-oosterdoksdoorgang-rail-cam', why: 'another ProRail camera, at the Oosterdok side of Centraal.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Amsterdam is on Central European Time, one hour ahead of Ireland and the UK. Weekday rush hours are the busiest on the rail cams. The rooftop view over the IJ is best at sunset.',
              ] },
    ],
    faq: [
      { q: 'Is there a live webcam at Amsterdam Centraal?', a: 'Yes, several. Two are ProRail cameras on the rail bridges into Centraal, and one looks across Stationseiland.' },
      { q: 'Are these Amsterdam webcams live video?', a: 'Most are live video. One or two are still images that refresh through the day; those are marked PHOTO.' },
      { q: 'Are there more Dutch webcams?', a: 'Yes. The Netherlands page has cams from beaches, harbours and other towns.' },
    ],
  },

  'city:rhodes': {
    lede: 'Rhodes webcams: the town beaches, the windsurf beach at Theologos and Lindos.',
    picks: [
      { id: 'lindos-south-east-lindos-beach-lindos-ac', why: 'Lindos on the east coast, the island’s best-known village, a still image that refreshes through the day.' },
      { id: 'rhodes-west-surf-and-kite-theologos', why: 'Theologos on the west coast, a windsurfing and kitesurfing beach. Useful for checking the wind.' },
      { id: 'rhodes-south-west-fishing-pier-akti-kana', why: 'the fishing pier at Akti Kanari in Rhodes town.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Rhodes is on Eastern European Time, two hours ahead of Ireland and the UK. The beach cams are busiest from May to October; in winter they show what the island looks like without the crowds.',
        'These Rhodes cams are still images that refresh every few minutes rather than live video, so they are good for checking the weather, the sea and how busy a beach is.',
      ] },
    ],
    faq: [
      { q: 'What is the weather like in Rhodes right now?', a: 'The beach and harbour cams on this page refresh through the day, so you can see the sky and the sea as they are now. Each cam page also shows the current local weather where we have it.' },
      { q: 'Is there a webcam in Lindos?', a: 'Yes. The Lindos cam on this page is a still image of Lindos that refreshes through the day.' },
      { q: 'Are there more webcams in Greece?', a: 'Yes. The Greece page has cams from Athens, the islands and the mainland coast.' },
    ],
  },

  'city:paris': {
    lede: 'Paris live: Sacré-Cœur on Montmartre, the Eiffel Tower over the rooftops, and the Seine.',
    picks: [
      { id: 'sacr-c-ur-de-montmartre', why: 'live video from the steps of Sacré-Cœur, with all of Paris spread out below.' },
      { id: 'paris-skyline-with-the-eiffel-tower', why: 'live video over the Paris rooftops, with the Eiffel Tower and Tour Montparnasse on the skyline.' },
      { id: 'paris-quartier-de-chaillot-paris-la-tour', why: 'the Eiffel Tower from the Chaillot side.' },
      { id: 'paris-north-west-beaugrenelle-seineriver', why: 'the Seine at Beaugrenelle, where the river cruise boats pass.' },
      { id: 'paris-palais-d-i-na', why: 'Palais d’Iéna, near the Trocadéro.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Paris is on Central European Time, one hour ahead of Ireland and the UK. After dark the Eiffel Tower sparkles for five minutes at the start of every hour, which is the moment to have the Eiffel cam open.',
        'The Montmartre cam is best at sunset, when the city turns gold and the lights come on below.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Eiffel Tower?', a: 'Yes, two. The Paris skyline cam is live video with the Eiffel Tower in view, and the Chaillot cam is a still image of the tower that refreshes through the day.' },
      { q: 'When does the Eiffel Tower sparkle?', a: 'After dark, for five minutes at the start of every hour.' },
      { q: 'Are there more webcams in France?', a: 'Yes. The France page has the Alps ski resorts, the Riviera and the Atlantic coast.' },
    ],
  },

  'place:malta': {
    lede: `Malta live: the Grand Harbour${GOLDEN ? ', Golden Bay' : ''} and Gozo. A small country, so these few cams cover a lot of it.`,
    picks: [
      { id: 'grand-harbour-malta-ship-spotting', why: 'live video of the Grand Harbour: tankers, cruise ships and ferries by day, the lit-up harbour by night.' },
      { id: 'birgu-north-grand-harbour', why: 'the Grand Harbour from Birgu, looking across to Valletta. Cruise ships and ferries come in here.' },
      { id: 'tourismo-malta-pilot-at-ir-ramla-tal-mix', why: 'ir-Ramla tal-Mixquqa, better known as Golden Bay, one of Malta’s best sandy beaches. Live video.' },
      { id: 'victoria-north-east-tas-salvatur-hill', why: 'Tas-Salvatur Hill on Gozo, Malta’s quieter sister island.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Malta is on Central European Time, one hour ahead of Ireland and the UK.' + (GOLDEN ? ' Sunset at Golden Bay faces west over the open sea. In summer the beach cams fill up from mid-morning.' : ''),
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Grand Harbour in Malta?', a: 'Yes. Grand Harbour Live streams video of the ships coming and going.' },
      { q: 'Is there a webcam of Golden Bay?', a: GOLDEN ? 'Yes. The ir-Ramla tal-Mixquqa cam is Golden Bay, and it streams live video.' : 'Not at the moment. The cam at ir-Ramla tal-Mixquqa, better known as Golden Bay, has stopped.' },
    ],
  },
  'city:porto': {
    lede: RIBEIRA ? 'Porto live: the Ribeira riverfront and the port-wine cellars of Vila Nova de Gaia across the Douro, plus the beach at Matosinhos.' : 'Porto live: the beach at Matosinhos and Leça da Palmeira, Porto’s own stretch of the Atlantic.',
    picks: [
      { id: 'porto-ribeira-and-vila-nova-de-gaia', why: 'the classic Porto view: the Douro, the Dom Luís I bridge, the Ribeira on one bank and the Gaia wine lodges on the other. River cruise boats pass all day.' },
      { id: 'matosinhos-e-leca-da-palmeira', why: 'Matosinhos and Leça da Palmeira, Porto’s beach and fishing port on the Atlantic.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Porto is on Western European Time, the same as Ireland and the UK all year. ' + (RIBEIRA ? 'Late afternoon is the best time on the river cam, when the sun lights up the Ribeira houses. ' : '') + 'On the night of 23 June the São João festival fills the riverfront and ends with fireworks over the Douro.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Ribeira in Porto?', a: RIBEIRA ? 'Yes. The Ribeira and Vila Nova de Gaia cam looks along the Douro with the Dom Luís I bridge in view, live video 24 hours a day.' : 'Not at the moment. The cam that looked along the Douro at the Ribeira has stopped. The Matosinhos cam shows Porto’s beach.' },
      { q: 'What time is it in Porto?', a: 'Porto is on the same time as Dublin and London all year: GMT in winter, an hour ahead in summer.' },
      { q: 'Are there more webcams in Portugal?', a: 'Yes. The Portugal page has the Algarve beaches, Madeira and the Azores.' },
    ],
  },

  'city:barcelona': {
    lede: 'Barcelona webcams: still images from around the city that refresh through the day, handy for checking the weather and the light before you go.',
    sections: [
      { h: 'What these cams are', p: [
        'The Barcelona cams on this page are photo cams, not live video: each one takes a new picture every few minutes. Barcelona is on Central European Time, one hour ahead of Ireland and the UK.',
        'For live video from the Spanish coast, the Spain page has beach and harbour cams from the Costa del Sol, Mallorca and the Canary Islands.',
      ] },
    ],
  },
  // Asked for a lot in Singapore and Malaysia. Title and description say what the six cameras show; nothing here goes out of date.
  'city:woodlands-and-tuas-checkpoints': {
    title: 'Woodlands & Tuas Checkpoint Cameras: the traffic right now',
    desc: 'See the traffic at the Woodlands and Tuas checkpoints right now: six official cameras on the Causeway, the Second Link and the roads that lead to them. Free.',
    together: 1,
    intro: 'These cameras send a new picture about every five minutes. Pick one, or see all of them together.',
    lede: 'The two roads from Singapore to Johor in Malaysia, seen by the cameras of the Land Transport Authority: the Causeway at Woodlands and the Second Link at Tuas.',
    picks: [
      { id: 'woodlands-causeway-the-road-over-the-water-to-johor', why: 'the whole Causeway, with Johor at the top of the picture and Woodlands at the bottom.' },
      { id: 'tuas-second-link-the-bridge-between-singapore-and-johor', why: 'the ramps and the start of the bridge at Tuas, where lorries and buses line up.' },
      { id: 'woodlands-checkpoint-the-roads-by-the-border-building', why: 'the flyovers beside the checkpoint building, with the lanes to the Causeway on the right.' },
    ],
    sections: [
      { h: 'Which way is which', p: [
        'The yellow labels with little arrows are the Land Transport Authority’s own. They point to where each road leads: Johor is Malaysia, Woodlands, AYE and BKE are the Singapore side.',
        'If only one side of the road is full, that is the way people are waiting to go. It can be quiet on one of the two crossings while the other is packed, so look at both before you set off.',
      ] },
      { h: 'How old are the pictures?', p: 'The cameras send single pictures, not video, and a new one comes about every five minutes. Open a camera and its page fetches the next picture by itself.' },
      { h: 'When is it busy?', p: 'Singapore’s Immigration & Checkpoints Authority warns of heavy traffic at both checkpoints around long weekends, school holidays and festive days, and asks travellers to look at the traffic before they leave home.' },
    ],
    faq: [
      { q: 'Is there a live camera on the Woodlands Causeway?', a: 'Yes. One camera looks along the Causeway to Johor, and two more show the roads by the Woodlands Checkpoint and the expressway up to it. A new picture comes about every five minutes.' },
      { q: 'Is there a camera at the Tuas Second Link?', a: 'Yes, there are three: at the start of the bridge, on the ramps of the Tuas Checkpoint, and on the expressway before it.' },
      { q: 'Do the cameras show the queue in Johor Bahru?', a: 'No. They belong to Singapore, so they show the Causeway, the start of the Second Link and the Singapore side of both crossings.' },
      { q: 'Who runs these cameras?', a: 'The Land Transport Authority of Singapore. It gives the pictures away as open data on data.gov.sg, and Watch This Cam shows them straight from there.' },
    ],
  },
  // "Puentes Juárez en vivo": the queues for the bridges to El Paso, all of them live video.
  'city:vancouver-border-crossings': {
    title: 'Peace Arch and Pacific Highway Border Cams: see the line-up',
    desc: 'Live cameras and official waiting times at the Peace Arch, Pacific Highway, Aldergrove and Abbotsford border crossings south of Vancouver. Free.',
    together: 1,
    intro: 'These are road cameras of the province, with a new picture every few minutes. Pick one, or see them all together.',
    lede: 'The four roads from the Vancouver area into Washington State: the line-up on camera, and the official waiting times both ways.',
    picks: [
      { id: 'peace-arch-border-crossing-the-lanes-into-the-usa', why: 'the cars creep past the white Peace Arch and its park on their way to the American border post.' },
      { id: 'pacific-highway-border-crossing-the-lanes-into-the-usa', why: 'row after row of cars at the crossing next door, the one that lorries use too.' },
      { id: 'abbotsford-border-crossing-the-lanes-to-sumas', why: 'cars for Sumas keep right, and the ones arriving in Canada come past on the left.' },
    ],
    sections: [
      { h: 'Which crossing is which', p: [
        'Peace Arch is where Highway 99 from Vancouver turns into Interstate 5 to Seattle. The Canadian side is also called Douglas. Lorries cannot cross there.',
        'Pacific Highway is a little further east, at the end of Highway 15, and lorries use it as well as cars. Highway 13 goes through Aldergrove to Lynden, and Highway 11 goes through Abbotsford to Sumas.',
      ] },
      { h: 'Is the border open at night?', p: 'Peace Arch, Pacific Highway and Abbotsford are open day and night. At Aldergrove the American side is open from 8 in the morning until midnight, by the clock in Washington State.' },
      { h: 'Mind the clocks', p: 'The Vancouver area stopped changing its clocks in 2026. From early November to the middle of March it is one hour later there than in Washington State. For the rest of the year the clocks on both sides agree.' },
    ],
    faq: [
      { q: 'Is there a live camera at the Peace Arch border?', a: 'Yes. One camera shows the cars on their last stretch to the American border post, beside the white arch. A second one shows Highway 99 at the duty free shop just before it.' },
      { q: 'How long is the wait at the border right now?', a: 'The table on this page has the latest official waiting times for cars, into the USA and into Canada. The cameras show you how long the line really is.' },
      { q: 'Which crossing do lorries use?', a: 'Pacific Highway, Aldergrove and Abbotsford all take lorries. Peace Arch does not.' },
    ],
  },
  'city:peace-bridge': {
    title: 'Peace Bridge Cams: the wait at Fort Erie and Buffalo now',
    desc: 'Live video from both ends of the Peace Bridge between Fort Erie, Ontario and Buffalo, New York, with the official waiting times both ways. Free.',
    together: 1,
    intro: 'These are live video cams from the people who run the bridge, day and night. Pick one, or see them all together.',
    lede: 'Both ends of the Peace Bridge between Fort Erie and Buffalo, with the official waiting times for this bridge and two more near Niagara Falls.',
    picks: [
      { id: 'peace-bridge-the-american-border-lanes-in-buffalo', why: 'the American end of the bridge, where drivers from Canada wait for the border booths.' },
      { id: 'peace-bridge-the-canadian-border-booths', why: 'cars from Buffalo spread over the lanes to the Canadian border booths.' },
      { id: 'peace-bridge-the-motorway-from-ontario', why: 'the very end of the QEW in Fort Erie, where the way to the bridge begins.' },
    ],
    sections: [
      { h: 'Which camera shows what', p: 'Going to the USA? Look at the motorway from Ontario first, then at the American border lanes in Buffalo. Going to Canada? Look at the traffic to Canada, then at the Canadian border booths. Lorries have a yard of their own at the Canadian end, with its own camera.' },
      { h: 'If the line is long', p: 'The Rainbow Bridge at Niagara Falls and the Lewiston-Queenston Bridge north of it cross the same river. The table has the waiting times for all three, so you can compare them before you set off. The Rainbow Bridge is for cars and people on foot, not for lorries.' },
    ],
    faq: [
      { q: 'Is there a live camera at the Peace Bridge?', a: 'Yes. The bridge authority streams live video from both ends of the bridge, day and night, and you can watch it here for free.' },
      { q: 'How long is the wait at the Peace Bridge right now?', a: 'The table on this page has the latest official waiting times for cars, into the USA and into Canada. The cameras show you how long the line really is.' },
    ],
  },
  'city:ciudad-acuna-and-del-rio': {
    title: 'Ciudad Acuña to Del Rio Border Bridge Cam: see the queue',
    desc: `Live cameras in Ciudad Acuña, Mexico and Del Rio, Texas: ${ACUNA ? 'the border bridge, the street that leads to it' : 'the street that leads to the border bridge'} and ${PLAZA ? 'the Macroplaza' : 'the roads on both sides'}, with the official wait. Free.`,
    local: ['es', 'Puente internacional de Ciudad Acuña a Del Rio, en vivo'],
    together: 1,
    intro: 'These are live video cams from a local radio station, day and night, with music. Pick one, or see them all together.',
    lede: ACUNA ? 'The bridge from Ciudad Acuña to Del Rio in Texas, the streets on both sides, and the official waiting time into the USA.' : 'The streets on both sides of the bridge from Ciudad Acuña to Del Rio in Texas, and the official waiting time into the USA.',
    picks: [
      { id: 'ciudad-acuna-the-border-bridge-to-del-rio-texas', why: 'the long bridge over the Rio Grande, with the cars on their way to Texas.' },
      { id: 'ciudad-acuna-the-street-to-the-border-bridge', why: 'the street that leads to the customs building and the bridge.' },
      { id: 'ciudad-acuna-the-macroplaza', why: 'the big open square of the town, with palm trees and a tall arch.' },
    ],
    sections: [
      { h: 'About the bridge', p: 'It crosses the Rio Grande, which people in Mexico call the Río Bravo. The crossing is open day and night, for cars, lorries and people on foot.' },
    ],
    faq: [
      { q: 'How long is the wait at the Del Rio bridge right now?', a: 'The table on this page has the latest official waiting time for cars going into the USA. The cameras show you the line itself.' },
      { q: 'Why is there music on these cameras?', a: 'A local radio station runs them and plays its music over the picture. You can turn the sound off in the player.' },
    ],
  },
  'city:ciudad-juarez': {
    title: 'Ciudad Juárez Border Bridge Cams: the queues to El Paso',
    desc: `Live cameras and official waiting times at the bridges between Ciudad Juárez and El Paso: Zaragoza, ${CORDOVA ? 'Córdova-Américas, ' : ''}Paso del Norte and Lerdo. Free.`,
    local: ['es', 'Puentes internacionales de Ciudad Juárez en vivo'],
    together: 1,
    intro: 'These are live video cams, day and night. Pick one, or see them all together.',
    lede: 'The queues for the bridges from Ciudad Juárez to El Paso, filmed by the border bridge trust of the state of Chihuahua.',
    picks: [
      { id: 'ciudad-juarez-lorries-waiting-at-the-zaragoza-bridge', why: 'the lorries climbing to the Zaragoza bridge, with the lanes for cars beside them.' },
      { id: 'transmisi-n-en-vivo-puente-internacional', why: 'the queue for the Paso del Norte bridge, down a shopping street in the old centre.' },
      { id: 'transmisi-n-en-vivo-puente-internacional-3', why: 'the rows of cars at the Córdova-Américas bridge, the one without a toll.' },
      { id: 'transmisi-n-en-vivo-puente-internacional-4', why: 'the cars that wait at the Zaragoza bridge in the east of the city.' },
    ],
    sections: [
      { h: 'Which bridge is which', p: [
        'Zaragoza is in the east of the city and has lanes of its own for lorries. Córdova-Américas is the one people in El Paso call the Bridge of the Americas, or the free bridge.',
        'Paso del Norte and Lerdo are the two bridges in the old centre. Cars go to El Paso over Paso del Norte, and most of the traffic on Lerdo comes the other way.',
      ] },
      { h: 'What time is it there?', p: 'Ciudad Juárez keeps the same time as El Paso, summer and winter. The time on each camera page is the local time at the bridge.' },
    ],
    faq: [
      { q: 'Is there a live camera at the Zaragoza bridge?', a: 'Yes, there are three: one on the queue of cars, one on the lorries on their way up to the bridge, and one on the toll booths.' },
      { q: 'Which bridge to El Paso has no toll?', a: 'Córdova-Américas, also called the Bridge of the Americas. You pay a toll on the others.' },
      { q: 'How long is the wait into El Paso right now?', a: 'The table on this page has the latest official waiting times for every bridge, for normal lanes, Ready Lanes and SENTRI. The cameras show you how long the line really is.' },
    ],
  },
  'city:sydney': {
    lede: 'Sydney live: the Harbour Bridge and the Opera House from across the water, and Bondi Beach. The two views most people picture when they think of Sydney.',
    picks: [
      { id: 'webcamsydney-1-of-harbour', why: 'the Harbour Bridge and the Opera House in one frame, with ferries crossing the harbour. This is the one to have open for the New Year fireworks.' },
      { id: 'bondi-beach-sydney', why: 'Bondi Beach from above the promenade: the surf, the lifeguard flags and the crowds on a hot day.' },
    ],
    sections: [
      { h: 'Watching Sydney from Ireland or the UK', p: [
        'Sydney is 11 hours ahead of Ireland and the UK from November to March, 9 hours ahead from April to September, and 10 hours ahead for a few weeks in between while the clocks change. So when you are having your breakfast, it is evening in Sydney and the harbour is lit up.',
        'New Year’s Eve is the big one. The midnight fireworks over the Harbour Bridge go off at 1pm on 31 December, Irish time, and there is an earlier family display at 9pm Sydney time (10am Irish time). Christmas Day at Bondi is a tradition of its own, with thousands of Irish and British backpackers on the beach.',
      ] },
    ],
    faq: [
      { q: 'Can I watch the Sydney New Year fireworks live?', a: 'Yes. The Sydney Harbour cam on this page looks straight at the Harbour Bridge and the Opera House. The midnight fireworks are at 1pm on 31 December in Ireland and the UK.' },
      { q: 'Is there a live webcam of Bondi Beach?', a: 'Yes. The Bondi Beach cam streams live video from above the promenade, 24 hours a day.' },
      { q: 'What time is it in Sydney now?', a: 'Sydney is 11 hours ahead of Ireland and the UK from November to March and 9 hours ahead from April to September (10 hours for a few weeks around the clock changes). Each cam page shows the local time next to the stream.' },
    ],
  },
};
