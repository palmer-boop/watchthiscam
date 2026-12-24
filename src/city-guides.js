// Hand-written guide text for the city and country pages that get the most search impressions.
// Keys: 'city:<slug>' or 'place:<slug>'. Picks name cam ids; a pick whose cam has left the page is skipped.
// Keep every line true: only say what the cams actually show and facts about the place that do not change.
module.exports = {
  'city:tokyo': {
    lede: 'Tokyo is one of the easiest cities in the world to watch live. Shibuya Crossing, Shinjuku’s back alleys, Tokyo Tower and the bay all have cameras pointed at them around the clock.',
    picks: [
      { id: 'shibuya-scramble-crossing-camera', why: 'the famous scramble. Every couple of minutes the lights stop all traffic and the crowd crosses in every direction at once.' },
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
    lede: 'Malta live: the Grand Harbour, Golden Bay and Gozo. A small country, so these few cams cover a lot of it.',
    picks: [
      { id: 'grand-harbour-malta-ship-spotting', why: 'live video of the Grand Harbour: tankers, cruise ships and ferries by day, the lit-up harbour by night.' },
      { id: 'birgu-north-grand-harbour', why: 'the Grand Harbour from Birgu, looking across to Valletta. Cruise ships and ferries come in here.' },
      { id: 'tourismo-malta-pilot-at-ir-ramla-tal-mix', why: 'ir-Ramla tal-Mixquqa, better known as Golden Bay, one of Malta’s best sandy beaches. Live video.' },
      { id: 'victoria-north-east-tas-salvatur-hill', why: 'Tas-Salvatur Hill on Gozo, Malta’s quieter sister island.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Malta is on Central European Time, one hour ahead of Ireland and the UK. Sunset at Golden Bay faces west over the open sea. In summer the beach cams fill up from mid-morning.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Grand Harbour in Malta?', a: 'Yes, two. Grand Harbour Live streams video of the ships coming and going, and the Birgu cam is a still image across the harbour towards Valletta.' },
      { q: 'Is there a webcam of Golden Bay?', a: 'Yes. The ir-Ramla tal-Mixquqa cam is Golden Bay, and it streams live video.' },
    ],
  },
  'city:porto': {
    lede: 'Porto live: the Ribeira riverfront and the port-wine cellars of Vila Nova de Gaia across the Douro, plus the beach at Matosinhos.',
    picks: [
      { id: 'porto-ribeira-and-vila-nova-de-gaia', why: 'the classic Porto view: the Douro, the Dom Luís I bridge, the Ribeira on one bank and the Gaia wine lodges on the other. River cruise boats pass all day.' },
      { id: 'matosinhos-e-leca-da-palmeira', why: 'Matosinhos and Leça da Palmeira, Porto’s beach and fishing port on the Atlantic.' },
    ],
    sections: [
      { h: 'When to watch', p: [
        'Porto is on Western European Time, the same as Ireland and the UK all year. Late afternoon is the best time on the river cam, when the sun lights up the Ribeira houses. On the night of 23 June the São João festival fills the riverfront and ends with fireworks over the Douro.',
      ] },
    ],
    faq: [
      { q: 'Is there a live webcam of the Ribeira in Porto?', a: 'Yes. The Ribeira and Vila Nova de Gaia cam looks along the Douro with the Dom Luís I bridge in view, live video 24 hours a day.' },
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
  'city:ciudad-juarez': {
    title: 'Ciudad Juárez Border Bridge Cams: the queues to El Paso',
    desc: 'Live cameras at the bridges between Ciudad Juárez and El Paso: Zaragoza, Córdova-Américas, Paso del Norte and Lerdo. See the queues right now, free.',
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
      { q: 'Do the cameras show how long the wait is?', a: 'They show the line of cars, not a number of minutes. US Customs and Border Protection publishes the waiting times for every bridge on its own website.' },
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
