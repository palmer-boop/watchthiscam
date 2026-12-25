// Watch This Cam: "happening now" pages. The page sets window.EVT = { alerts: { areas:[..], match:"regex", from:"Office A|Office B, optional: only these forecast offices, in this order" } }.
// 1) official warnings in force right now (US National Weather Service)  2) live conditions under each camera
(function(){
var EVT=window.EVT||{};
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function when(iso){try{return new Date(iso).toLocaleString([], {weekday:'short',hour:'numeric',minute:'2-digit'});}catch(e){return '';}}
// A page built while the event was live stops saying "Happening now" once its end date has gone by.
var st8=$('evstate');if(st8&&st8.dataset.until&&new Date().toISOString().slice(0,10)>st8.dataset.until)st8.textContent='This event has passed · ';
// A forecast line whose time is over says so (research/events.json: "end" of a fact, UTC). The office may have made the warning longer, so it points to the live box.
function overdue(){document.querySelectorAll('.factlist li[data-end]').forEach(function(l){if(l.className||Date.now()<Date.parse(l.getAttribute('data-end')))return;l.className='over';var b=document.createElement('b');b.textContent='That time has passed.'+($('alerts')&&/NWS/.test(l.textContent)?' The box below shows what is in force now.':'');l.appendChild(b);});}overdue();setInterval(overdue,60000);

// ---- Warnings in force ----
var box=$('alerts');
if(box&&EVT.alerts&&window.fetch){(function(){
 var re=new RegExp(EVT.alerts.match,'i'),from=EVT.alerts.from?new RegExp(EVT.alerts.from,'i'):null,FIRST=6,SEV={Extreme:0,Severe:1,Moderate:2,Minor:3,Unknown:4},all=[],left=EVT.alerts.areas.length,failed=0;
 function done(){
  if(--left>0)return;
  if(failed===EVT.alerts.areas.length){box.innerHTML='<p class="note">The National Weather Service did not answer just now. Reload to try again.</p>';return;}
  var seen={},rows=[];
  // the most serious first, then in the order the offices are named in 'from', so the list looks the same on every visit
  var names=String(EVT.alerts.from||'').split('|'),place=function(p){for(var i=0;i<names.length;i++)if(names[i]&&String(p.senderName||'').indexOf(names[i])>=0)return i;return names.length;};
  all.sort(function(a,b){return (SEV[a.severity]-SEV[b.severity])||(size(a)-size(b))||(place(a)-place(b))||(a.event<b.event?-1:a.event>b.event?1:0)||(a.areaDesc<b.areaDesc?-1:1);});
  all.forEach(function(p){var k=p.event+'|'+p.senderName+'|'+(river(p)?river(p).name:p.areaDesc);if(seen[k])return;seen[k]=1;rows.push(p);});
  var now=Date.now();rows=rows.filter(function(p){var e=Date.parse(p.ends||p.expires||'');return !e||e>now||noEnd(p);});
  if(!rows.length){box.innerHTML='<p class="note">No warnings of this kind are in force right now. The storm may have passed, or not have reached the area yet.</p>';}
  else{var line=function(p){var rv=river(p),ar=String(p.areaDesc||'').split(/\s*;\s*/).filter(function(x,i,l){return l.indexOf(x)===i;}),area=rv?rv.name+(rv.how?', '+rv.how+' flooding':''):ar.slice(0,4).join('; ')+(ar.length>4?' and more':'');
   return '<div class="rankrow nolink"><span class="rk"></span><span class="nm"><b>'+esc(p.event)+'</b><i>'+esc(area)+'. '+(noEnd(p)?'Until further notice.':'Until '+esc(when(p.ends||p.expires))+' your time.')+'</i></span><span class="val by">'+esc(String(p.senderName||'').replace(/^NWS /,''))+'</span></div>';},rest=rows.slice(FIRST);
   if(rest.length<3)rest=[];
   box.innerHTML=rows.slice(0,rows.length-rest.length).map(line).join('')+(rest.length?'<details class="morewarn"><summary>Show the other '+rest.length+' warnings</summary>'+rest.map(line).join('')+'</details>':'');}
  var st=$('alertstamp');if(st)st.textContent='Checked at '+new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+' your time'+(rows.length?', '+rows.length+' in force'+(from?' around these cams':''):'')+'.';
 }
 // A Flood Warning for one river: the office names the river and how bad the flood will be in its text ("* WHAT...Major flooding is forecast. * WHERE...Saco River at Conway."). Null for every other warning.
 function river(p){if(p.event!=='Flood Warning')return null;var d=String(p.description||'').replace(/\s+/g,' '),w=/\* WHERE\.\.\.([^.*;]{2,60}\b(?:River|Creek|Brook|Stream)\b[^.*;]{0,50})\./.exec(d),t=(/\* WHAT\.\.\.(.*?)(?=\* |$)/.exec(d)||['',''])[1],h=/\b(record|major|moderate|minor) flooding is forecast/i.exec(t)||/\b(record|major|moderate|minor) flooding/i.exec(t);
  return w?{name:w[1].trim(),how:h?h[1].toLowerCase():''}:null;}
 // among warnings of the same rank: flash floods first, then big river floods, then everything else, then the smaller river floods
 function size(p){if(/^Flash Flood W/.test(p.event))return 0;var r=river(p),i=r?['record','major','moderate','minor'].indexOf(r.how):-1;return i<0?2:[1,1,3,4][i];}
 function noEnd(p){return !p.ends&&/-0{6}T0{4}Z/.test(((p.parameters||{}).VTEC||[]).join(' '));}
 // a watch that was replaced by a warning (UPG), or one called off (CAN, EXP), stays in the list for a while: leave it out
 function over(p){var v=(p.parameters||{}).VTEC||[];return v.length>0&&v.every(function(x){return /^\/\w\.(CAN|UPG|EXP)\./.test(x);});}
 EVT.alerts.areas.forEach(function(a){
  fetch('https://api.weather.gov/alerts/active?area='+a,{headers:{Accept:'application/geo+json'}}).then(function(r){return r.ok?r.json():Promise.reject();}).then(function(j){
   (j.features||[]).forEach(function(f){var p=f.properties||{};if(re.test(p.event||'')&&(!from||from.test(p.senderName||''))&&!over(p))all.push(p);});done();
  }).catch(function(){failed++;done();});});
})();}

// ---- A US volcano's alert level and the observatory's latest words (USGS) ----
var vb=$('volcano');
if(vb&&EVT.volcano&&window.fetch){(function(){
 var re=new RegExp(EVT.volcano,'i');
 fetch('https://volcanoes.usgs.gov/hans-public/api/volcano/getElevatedVolcanoes').then(function(r){return r.ok?r.json():Promise.reject();}).then(function(list){
  var v=(list||[]).filter(function(x){return re.test(x.volcano_name||'');})[0];
  if(!v){vb.innerHTML='<p class="note">The US Geological Survey has this volcano at its normal background level right now.</p>';return;}
  var sent=new Date(String(v.sent_utc).replace(' ','T')+'Z');
  vb.innerHTML='<div class="bignum"><b>'+esc(v.alert_level)+'</b><span>Alert level from the USGS '+esc(v.obs_fullname||'observatory')+'. Aviation colour code '+esc(String(v.color_code||'').toLowerCase())+'. Updated '+esc(sent.toLocaleString([], {weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}))+' your time. <a href="'+esc(v.notice_url)+'" target="_blank" rel="noopener">Read the full update</a>.</span></div><p class="vsyn" id="vsyn"></p>';
  if(v.notice_data)fetch(v.notice_data).then(function(r){return r.ok?r.json():null;}).then(function(n){
   var s=((n&&n.notice_sections)||[]).filter(function(x){return re.test(x.vName||'');})[0];
   if(s&&s.synopsis){var t=String(s.synopsis).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();$('vsyn').textContent='The observatory says: '+t;}
  }).catch(function(){});
 }).catch(function(){vb.innerHTML='<p class="note">The US Geological Survey did not answer just now. Reload to try again.</p>';});
})();}

// ---- Conditions at each camera (temperature, snow or rain, gusts) ----
var cards=[].slice.call(document.querySelectorAll('.card[data-la]'));
if(cards.length&&window.fetch){(function(){
 var pts=cards.map(function(c){return [(+c.dataset.la).toFixed(2),(+c.dataset.ln).toFixed(2)];});
 function word(code){if(code>=95)return 'thunderstorm';if((code>=71&&code<=77)||code===85||code===86)return 'snowing';if((code>=51&&code<=67)||(code>=80&&code<=82))return 'raining';if(code===45||code===48)return 'fog';return '';}
 function fill(list,offset){list.forEach(function(o,i){var el=cards[offset+i]&&cards[offset+i].querySelector('.cond');if(!el||!o||!o.current)return;var c=o.current,bits=[];
   if(c.temperature_2m!=null)bits.push(Math.round(c.temperature_2m)+'°C / '+Math.round(c.temperature_2m*9/5+32)+'°F');
   var w=word(c.weather_code);if(w)bits.push(w);
   if(c.wind_gusts_10m!=null&&c.wind_gusts_10m>=30)bits.push('gusts '+Math.round(c.wind_gusts_10m)+' km/h ('+Math.round(c.wind_gusts_10m/1.609)+' mph)');
   el.textContent=bits.join(' · ');});}
 for(var s=0;s<pts.length;s+=80)(function(s){var part=pts.slice(s,s+80);
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+part.map(function(p){return p[0];}).join(',')+'&longitude='+part.map(function(p){return p[1];}).join(',')+'&current=temperature_2m,weather_code,wind_gusts_10m')
   .then(function(r){return r.json();}).then(function(j){fill(Array.isArray(j)?j:[j],s);}).catch(function(){});})(s);
})();}

// ---- Map of the cameras on this page ----
if(window.L&&$('bigmap')&&cards.length){try{
 var map=L.map('bigmap',{scrollWheelZoom:false,preferCanvas:true,dragging:!L.Browser.mobile}),b=[];
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',subdomains:'abc',maxZoom:12,minZoom:2}).addTo(map);
 cards.forEach(function(c){var la=+c.dataset.la,ln=+c.dataset.ln,nm=(c.querySelector('.meta b')||{}).textContent||'';b.push([la,ln]);
  L.circleMarker([la,ln],{radius:6,weight:2,color:'#2f80ed',fillColor:c.querySelector('.pill.snap')?'#f5b301':'#5aa2ff',fillOpacity:.9}).bindPopup('<a href="'+c.getAttribute('href')+'" style="font:600 16px system-ui;color:#0b6bcb;text-decoration:none">'+esc(nm)+'</a>').addTo(map);});
 map.fitBounds(b,{padding:[24,24],maxZoom:9});}catch(e){}}
})();
