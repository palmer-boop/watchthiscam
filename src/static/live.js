// Watch This Cam: the "right now" pages (sunsets / sunrises, warmest / coldest cams, snow, northern lights, earthquakes).
// The page says which one it is with <body data-live="warm|cold|snow|sunset|sunrise|aurora|quakes">, or "menu" for the page with a box for each of them.
(function(){
var mode=document.body.getAttribute('data-live');
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function row(rk,href,img,name,sub,val,small){
 return '<a class="rankrow" href="'+href+'"><span class="rk">'+rk+'</span><img loading="lazy" src="'+esc(img)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span class="nm"><b>'+esc(name)+'</b><i>'+esc(sub)+'</i></span><span class="val">'+val+(small?' <small>'+small+'</small>':'')+'</span></a>';}
function clock(d){return d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});}
function ago(ms){var m=Math.round((Date.now()-ms)/60000);if(m<60)return m+' min ago';var h=Math.round(m/60);if(h<48)return h+(h===1?' hour ago':' hours ago');return Math.round(h/24)+' days ago';}
function km(a,b,c,d){var R=6371,t=Math.PI/180,x=(c-a)*t,y=(d-b)*t,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*t)*Math.cos(c*t)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.sqrt(h));}
// Height of the sun above the horizon, in degrees (negative = below).
function sunAlt(lat,lon,ms){var r=Math.PI/180,n=ms/86400000-10957.5,L=(280.46+0.9856474*n)%360,g=(357.528+0.9856003*n)*r,
 lam=(L+1.915*Math.sin(g)+0.02*Math.sin(2*g))*r,eps=23.439*r,dec=Math.asin(Math.sin(eps)*Math.sin(lam)),ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)),
 gmst=(18.697374558+24.06570982441908*n)%24,ha=(gmst*15+lon)*r-ra;
 return Math.asin(Math.sin(lat*r)*Math.sin(dec)+Math.cos(lat*r)*Math.cos(dec)*Math.cos(ha))/r;}

// ---- Warmest / coldest cams right now ----
if(mode==='warm'||mode==='cold'){(function(){
 var P=window.NOWPTS||[],key='wtc_temps2',c=null;
 function paint(){
  var a=[];for(var i=0;i<P.length;i++)if(c.t[i]!=null)a.push({p:P[i],t:c.t[i]});
  if(!a.length){$('big').textContent='';$('bigtxt').textContent='';$('rank').innerHTML='<p class="note">The weather service did not answer just now. Try again in a minute.</p>';return;}
  a.sort(function(x,y){return mode==='warm'?y.t-x.t:x.t-y.t;});
  $('rank').innerHTML=a.slice(0,25).map(function(o,i){return row(i+1,'/cam/'+o.p[0]+'.html',o.p[3],o.p[1],o.p[2],Math.round(o.t)+'°C',Math.round(o.t*9/5+32)+'°F');}).join('');
  var b=a[0];$('big').textContent=Math.round(b.t)+'°C';
  $('bigtxt').innerHTML=(mode==='warm'?'The warmest':'The coldest')+' of the '+a.length+' cam locations we checked: <a href="/cam/'+b.p[0]+'.html">'+esc(b.p[1])+'</a>'+(b.p[2]&&b.p[1].indexOf(b.p[2])<0?', '+esc(b.p[2]):'')+'. That is '+Math.round(b.t*9/5+32)+'°F.';
  $('stamp').textContent='Checked at '+clock(new Date(c.at))+' your time. Reload for the latest.';
  try{sessionStorage.setItem('wtc_fact_'+mode,JSON.stringify({at:c.at,s:Math.round(b.t)+'°C ('+Math.round(b.t*9/5+32)+'°F) in '+(b.p[2]||b.p[1]),i:b.p[3]}))}catch(e){}
 }
 try{c=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}
 if(c&&c.n===P.length&&Date.now()-c.at<900000){paint();return;}
 var t=new Array(P.length),jobs=[],sz=80;
 for(var s=0;s<P.length;s+=sz)(function(s){var part=P.slice(s,s+sz);
  jobs.push(fetch('https://api.open-meteo.com/v1/forecast?latitude='+part.map(function(p){return p[4];}).join(',')+'&longitude='+part.map(function(p){return p[5];}).join(',')+'&current=temperature_2m')
   .then(function(r){return r.json();}).then(function(j){var arr=Array.isArray(j)?j:[j];arr.forEach(function(o,i){if(o&&o.current&&o.current.temperature_2m!=null)t[s+i]=o.current.temperature_2m;});}).catch(function(){}));})(s);
 Promise.all(jobs).then(function(){c={at:Date.now(),n:P.length,t:t};
  if(t.some(function(x){return x!=null;})){try{sessionStorage.setItem(key,JSON.stringify(c))}catch(e){}}
  paint();});
})();}

// ---- Where it is snowing right now (WMO weather codes 71-77 snow, 85-86 snow showers) ----
var SNOW={71:[1,'Light snow'],73:[2,'Snowing'],75:[3,'Heavy snow'],77:[1,'Snow grains'],85:[1,'Snow showers'],86:[3,'Heavy snow showers']};
// Asks about the first `most` places of the list, 80 to a question. The answers are kept for a quarter of an hour, and what is known already is not asked again.
function snowAt(P,most,done){
 var key='wtc_snow2',id=(P[0]||[])[0]+P.length,c=null,jobs=[],sz=80;
 try{c=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}
 if(!c||c.id!==id||Date.now()-c.at>=900000)c={id:id,at:Date.now(),w:[],t:[],got:{}};
 for(var s=0;s<Math.min(most,P.length);s+=sz)if(!c.got[s])(function(s){var part=P.slice(s,s+sz);
  jobs.push(fetch('https://api.open-meteo.com/v1/forecast?latitude='+part.map(function(p){return p[4];}).join(',')+'&longitude='+part.map(function(p){return p[5];}).join(',')+'&current=temperature_2m,weather_code')
   .then(function(r){return r.json();}).then(function(j){var arr=Array.isArray(j)?j:[j];arr.forEach(function(o,i){if(o&&o.current){c.w[s+i]=o.current.weather_code;c.t[s+i]=o.current.temperature_2m;c.got[s]=1;}});}).catch(function(){}));})(s);
 Promise.all(jobs).then(function(){if(jobs.length)try{sessionStorage.setItem(key,JSON.stringify(c))}catch(e){}done(c);});
}
// snowpts.js holds the places: ski areas first, then mountains, then cold towns. On top what you can really see: snow in daylight, the heaviest first.
if(mode==='snow'){(function(){
 var P=window.SNOWPTS||[],W=SNOW,c=null;
 // The other cams at the same resort share its weather, so they are named under it.
 function item(o,i){var r=row(i,'/cam/'+o.p[0]+'.html',o.p[3],o.p[1],o.p[2],o.w[1],o.t!=null?Math.round(o.t)+'°C / '+Math.round(o.t*9/5+32)+'°F':'');
  return o.p[6]?'<div class="rankset">'+r+'<p class="rankmore">Also there: '+o.p[6].map(function(m){return '<a href="/cam/'+m[0]+'.html">'+esc(m[1])+'</a>';}).join(' ')+'</p></div>':r;}
 function paint(){
  var a=[],cold=[];for(var i=0;i<P.length;i++){if(c.w[i]!=null&&W[c.w[i]])a.push({p:P[i],i:i,w:W[c.w[i]],t:c.t[i],d:sunAlt(P[i][4],P[i][5],Date.now())>-3?1:0});else if(c.t[i]!=null)cold.push({p:P[i],t:c.t[i]});}
  var n=a.length+cold.length,day=0,html='';
  if(!n){$('big').textContent='';$('bigtxt').textContent='';$('rank').innerHTML='<p class="note">The weather service did not answer just now. Try again in a minute.</p>';return;}
  a.sort(function(x,y){return y.d-x.d||y.w[0]-x.w[0]||x.i-y.i;});a.forEach(function(o){day+=o.d;});
  if(a.length){
   a.forEach(function(o,i){if(day&&day<a.length&&(i===0||i===day))html+='<h2 class="rankhead">'+(i?'Snowing too, but dark there now':'Snowing in daylight')+'</h2>';html+=item(o,i+1);});
   $('rank').innerHTML=html;
   $('big').textContent=a.length;
   $('bigtxt').innerHTML='of the '+n+' places we checked '+(a.length===1?'has':'have')+' snow falling right now'+(day&&day<a.length?', '+day+' of them in daylight':day?'':(a.length===1?', but it is dark there':', but it is dark at all of them'))+'. Top of the list: <a href="/cam/'+a[0].p[0]+'.html">'+esc(a[0].p[1])+'</a>.';
  }else{
   cold.sort(function(x,y){return x.t-y.t;});
   $('rank').innerHTML='<p class="note">No snow is falling at any of the places we checked just now. These are the coldest instead:</p>'+cold.slice(0,15).map(function(o,i){return row(i+1,'/cam/'+o.p[0]+'.html',o.p[3],o.p[1],o.p[2],Math.round(o.t)+'°C',Math.round(o.t*9/5+32)+'°F');}).join('');
   $('big').textContent='0';$('bigtxt').textContent='of the '+n+' places we checked have snow falling right now.';
  }
  $('stamp').textContent='Checked at '+clock(new Date(c.at))+' your time. Reload for the latest.';
 }
 snowAt(P,P.length,function(r){c=r;paint();});
})();}

// ---- Cams inside a warning of the US National Weather Service. warnpts.js: [id, name, place, picture, lat, lon, forecast zone, county, number of the time zone, 1 = plays on a wall + 2 = at the water], the best first ----
if(mode==='storm'){(function(){
 var P=window.WARNPTS||[],TZ=window.WARNTZ||[],open={},was=null,
 // what we show, the most serious first; a 1 at the end: only for cams at the water, because such a warning covers the whole county
 K=[['Tornado Warning','🌪️','A tornado has been seen, or shows up on the radar.'],['Tsunami Warning','🌊','Big waves after an earthquake may reach this coast.'],['Extreme Wind Warning','🌀','The worst winds of a hurricane are about to arrive.'],
  ['Hurricane Warning','🌀','Hurricane winds are expected within a day and a half, or are there now.'],['Storm Surge Warning','🌊','A storm is pushing the sea inland, or is about to.',1],['Tropical Storm Warning','🌀','Winds of a tropical storm are expected within a day and a half, or are there now.'],
  ['Flash Flood Warning','🌊','Water is rising fast, or is about to.'],['Severe Thunderstorm Warning','⛈️','Large hail, or gusts of 58 miles an hour and more.'],['Blizzard Warning','🌨️','Hours of wind and blowing snow, with hardly any view.'],['Ice Storm Warning','🧊','Freezing rain covers roads, trees and power lines with ice.'],
  ['Snow Squall Warning','🌨️','A short, sharp burst of snow and wind. Bad news on the road.'],['Winter Storm Warning','❄️','Heavy snow or ice.'],['Lake Effect Snow Warning','❄️','Heavy snow in narrow bands beside the Great Lakes.'],['Flood Warning','🌊','A river or stream is over its banks, or soon will be.'],
  ['Coastal Flood Warning','🌊','The sea comes over the shore at high tide.',1],['Lakeshore Flood Warning','🌊','The wind pushes the lake over its shore.',1],['High Wind Warning','💨','Strong wind for hours, or gusts of 58 miles an hour and more.'],['Dust Storm Warning','💨','Blowing dust, with hardly any view.'],
  ['High Surf Warning','🌊','Big and dangerous waves on the beaches.',1],['Extreme Cold Warning','🥶','Dangerously cold air.'],['Extreme Heat Warning','🥵','Dangerous heat.']],
 URL='https://api.weather.gov/alerts/active?status=actual&event='+K.map(function(k){return encodeURIComponent(k[0]);}).join(',');
 function within(g,la,lo){return (g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]).some(function(p){for(var r=p[0],c=false,i=0,j=r.length-1;i<r.length;j=i++){var a=r[i],b=r[j];if((a[1]>la)!==(b[1]>la)&&lo<(b[0]-a[0])*(la-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;});}
 function there(t,z,o){o.timeZone=z;try{return new Date(t).toLocaleString('en-US',o);}catch(e){delete o.timeZone;return new Date(t).toLocaleString('en-US',o);}}
 function hour(t,z){return there(t,z,{hour:'numeric',minute:'2-digit'}).replace(':00','').replace(/\s?([AP])M/,function(_,x){return ' '+x.toLowerCase()+'m';});}
 function day(t,z){var d=there(t,z,{weekday:'short'});return d===there(Date.now(),z,{weekday:'short'})&&t-Date.now()<864e5?'there':d+', there';}
 // the warnings of one cam, the most serious first: {k: number of the kind, a: start, z: end or 0}
 function sort(feat,now){
  var shape=[],zone={};
  feat.forEach(function(f){var p=f.properties,k=-1,i,o;for(i=0;i<K.length;i++)if(K[i][0]===p.event)k=i;if(k<0||p.messageType==='Cancel')return;
   o={k:k,a:Date.parse(p.onset||p.effective)||0,z:Date.parse(p.ends)||0,x:Date.parse(p.expires)||0};if(o.z?o.z<now:o.x&&o.x<now&&f.geometry)return;
   if(f.geometry){o.g=f.geometry;shape.push(o);}else((p.geocode||{}).UGC||[]).forEach(function(u){(zone[u]=zone[u]||[]).push(o);});});
  return P.map(function(p,i){var l=shape.filter(function(o){return within(o.g,p[4],p[5]);}).concat(zone[p[6]]||[],zone[p[7]]||[]).filter(function(o){return !K[o.k][3]||p[9]>1;});l.sort(function(x,y){return (x.a>now)-(y.a>now)||x.k-y.k||(y.z||9e15)-(x.z||9e15);});return l.length?{p:p,i:i,w:l[0],l:l}:null;}).filter(Boolean);
 }
 function list(a,now,later){   // in daylight first, then the best pictures; never more than two of one place among the first twelve
  var seen={},html='',n=later?'later':a[0].w.k,cut=open[n]?a.length:12;
  a.forEach(function(o){o.d=sunAlt(o.p[4],o.p[5],now)>-4?0:1;});a.sort(function(x,y){return x.d-y.d||x.i-y.i;});
  a.forEach(function(o,i){seen[o.p[2]]=(seen[o.p[2]]||0)+1;o.s=o.d*1e5+i+(seen[o.p[2]]>2?1e4:0);});a.sort(function(x,y){return x.s-y.s;});
  a.slice(0,cut).forEach(function(o,i){var z=TZ[o.p[8]]||'America/New_York',w=o.w,also=[];o.l.forEach(function(x){if(x.k!==w.k&&also.indexOf(K[x.k][0])<0)also.push(K[x.k][0]);});
   html+=row(i+1,'/cam/'+o.p[0]+'.html',o.p[3],o.p[1],(later?K[w.k][0]+'. ':'')+o.p[2]+(o.d?', dark there now':'')+(also.length&&!later?'. Also: '+also.slice(0,2).join(', '):''),later?'from '+hour(w.a,z):w.z?'until '+hour(w.z,z):'for now',later?day(w.a,z):w.z?day(w.z,z):'no end given');});
  return html+(a.length>cut?'<p class="rankall"><button class="btn ghost" type="button" data-all="'+n+'">Show all '+a.length+'</button></p>':'');
 }
 function paint(feat,at){
  var now=at,all=sort(feat,now),on=all.filter(function(o){return o.w.a<=now;}),to=all.filter(function(o){return o.w.a>now&&o.w.a<now+36*36e5;}),html='',wall=[],k,kinds=[];
  for(k=0;k<K.length;k++){var a=on.filter(function(o){return o.w.k===k;});if(!a.length)continue;kinds.push([a.length,K[k][0]]);html+='<h2 class="rankhead">'+K[k][1]+' '+K[k][0]+'</h2><p class="rankwhat">'+K[k][2]+'</p>'+list(a,now);wall=wall.concat(a.filter(function(o){return o.p[9]&1;}).slice(0,6));}
  if(to.length)html+='<h2 class="rankhead">On the way</h2><p class="rankwhat">Here a warning starts later.</p>'+list(to,now,1);
  var top=kinds.slice().sort(function(x,y){return y[0]-x[0];})[0];$('big').textContent=on.length;
  $('bigtxt').textContent='of the '+P.length.toLocaleString('en')+' US cams we check '+(on.length===1?'is':'are')+' inside a weather warning right now'+(kinds.length?', '+(kinds.length<2?'for a ':top[0]*2>on.length?'most of them for a ':'most often for a ')+top[1]:'')+(to.length?'. Another '+to.length+(to.length===1?' has':' have')+' one on the way':'')+'.';
  if(html!==was){was=html;$('rank').innerHTML=html||'<p class="note">It is quiet: no cam of ours is inside a warning at the moment. The cams below are good ones for when the weather turns.</p>';}
  var b=$('stormwall');if(b){b.hidden=wall.length<4;b.href='/wall#cams='+wall.slice(0,24).map(function(o){return o.p[0];}).join(',')+'&n='+[12,9,6,4].filter(function(x){return x<=wall.length;})[0];}
  $('stamp').textContent='Checked at '+clock(new Date(at))+' your time. The page looks again every five minutes.';
  $('rank').onclick=function(e){var t=e.target.getAttribute&&e.target.getAttribute('data-all');if(t){open[t]=1;paint(feat,at);}};
 }
 function ask(){fetch(URL,{headers:{Accept:'application/geo+json'}}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){paint(j.features||[],Date.now());}).catch(function(){if(was!==null)return;$('big').textContent='';$('bigtxt').textContent='';$('rank').innerHTML='<p class="note">The weather service did not answer just now. The page tries again in a few minutes.</p>';});}
 ask();setInterval(function(){if(!document.hidden)ask();},300000);
})();}

// ---- The menu page: the boxes that can say something about this minute without much asking do so. Without an answer a box keeps its own line and picture. ----
if(mode==='menu'){(function(){
 function tell(k,text,src){var b=document.querySelector('[data-fact="'+k+'"]');if(!b)return;b.querySelector('span').textContent=text;var i=b.querySelector('img');
  if(!i||!src||/\.svg$/.test(src))return;var n=new Image();n.onload=function(){if(n.naturalWidth>200){i.src=n.src;i.style.visibility='';}};n.src=src;}
 var now=Date.now();
 // Sunsets and sunrises: worked out here, from the positions of the best cams (the same small file the home page uses).
 fetch('/home.json').then(function(r){return r.json();}).then(function(all){var hit={};
  all.forEach(function(c){var a=sunAlt(c[5],c[6],now);if(a<-1||a>3.5||/aurora|northern lights/i.test(c[1])||/Animals|Planes/.test(c[7]))return;var k=sunAlt(c[5],c[6],now+600000)<a?'sunset':'sunrise';if(!hit[k])hit[k]=c;});
  for(var k in hit)tell(k,(k==='sunset'?'Going down right now: ':'Coming up right now: ')+(hit[k][2]||hit[k][1]),hit[k][3]===0?'https://i.ytimg.com/vi/'+hit[k][4]+'/mqdefault.jpg':hit[k][4]);
 }).catch(function(){});
 // The warmest and the coldest: only if that page was open in the last quarter of an hour.
 ['warm','cold'].forEach(function(k){try{var f=JSON.parse(sessionStorage.getItem('wtc_fact_'+k)||'null');if(f&&now-f.at<900000)tell(k,'Right now: '+f.s,f.i);}catch(e){}});
 // Snow: the first 80 places, in one question. The snow page asks only for the rest.
 var P=window.SNOWPTS||[];
 if(P.length)snowAt(P,80,function(c){var a=[],n=0;for(var i=0;i<P.length;i++){if(c.t[i]!=null)n++;if(SNOW[c.w[i]])a.push({p:P[i],i:i,w:SNOW[c.w[i]][0],d:sunAlt(P[i][4],P[i][5],now)>-3?1:0});}
  a.sort(function(x,y){return y.d-x.d||y.w-x.w||x.i-y.i;});
  if(a.length)tell('snow',n===P.length?'Snow is falling at '+a.length+' of the '+n+' places we checked':'Falling right now: '+(a[0].p[2]||a[0].p[1]),a[0].d?a[0].p[3]:'');});
 fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json').then(function(r){return r.json();}).then(function(j){
  var l=j.filter(function(x){return x&&x.Kp!=null;}).pop(),k=l?parseFloat(l.Kp):NaN;if(!isNaN(k))tell('aurora','Right now: '+kpWord(k)[1].toLowerCase().replace(/ g(\d)/,' G$1')+' (Kp '+Math.round(k*10)/10+')');}).catch(function(){});
 fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson').then(function(r){return r.json();}).then(function(j){
  var q=(j.features||[]).filter(function(x){return x&&x.properties&&x.properties.mag!=null;}).sort(function(a,b){return b.properties.mag-a.properties.mag;})[0];
  if(q)tell('quakes','Strongest in the last 24 hours: M '+q.properties.mag.toFixed(1)+', '+q.properties.place);}).catch(function(){});
})();}

// ---- Sunsets / sunrises happening now (worked out in the browser from each cam's spot; clouds from Open-Meteo) ----
if(mode==='sunset'||mode==='sunrise'){(function(){
 var P=window.SUNPTS||[],set=mode==='sunset',now=Date.now(),M=60000,H0=-0.833,list=[];
 for(var i=0;i<P.length;i++){var p=P[i],a=sunAlt(p[4],p[5],now);
  if(a<-12||a>14)continue;
  var prev=sunAlt(p[4],p[5],now-61*M),hit=null;
  for(var m=-60;m<=75;m++){var b=sunAlt(p[4],p[5],now+m*M);if(set?(prev>H0&&b<=H0):(prev<H0&&b>=H0)){hit=m;break;}prev=b;}
  if(hit===null||hit<(set?-35:-25)||hit>60)continue;
  list.push({p:p,m:hit,c:null});}
 list.sort(function(x,y){return Math.abs(x.m)-Math.abs(y.m);});
 list=list.slice(0,40);
 var word=set?'sunset':'sunrise',other=set?'sunrise':'sunset',clouds=false;
 function when(m){return m===0?(set?'The sun is setting now':'The sun is rising now'):m>0?(set?'Sun sets in ':'Sun rises in ')+m+' min':(set?'Sun set ':'Sun rose ')+(-m)+' min ago';}
 function sky(c){return c==null?'':c<25?'Clear sky':c<70?'Some cloud':'Cloudy';}
 function draw(withPlayer){
  $('stamp').textContent='Worked out at '+clock(new Date(now))+' your time. Reload for the latest.';
  if(!list.length){$('big').textContent='0';$('bigtxt').innerHTML='of our outdoor cams is at '+word+' this minute. The sun moves fast, so try again in a few minutes, or watch a <a href="/live/'+other+'.html">'+other+'</a> instead.';$('rank').innerHTML='';return;}
  $('big').textContent=list.length;
  $('bigtxt').innerHTML=(list.length===1?'cam where the sun is ':'cams where the sun is ')+(set?'going down':'coming up')+' around now, soonest first'+(clouds?', cloudy skies at the bottom':'')+'.';
  $('rank').innerHTML=list.map(function(x,i){var p=x.p,v=x.m===0?'now':Math.abs(x.m)+' min',s=(x.m>0?'to '+word:x.m<0?'since '+word:'')+(x.c!=null?(x.m===0?'':' · ')+sky(x.c):'');return row(i+1,'/cam/'+p[0]+'.html',p[3],p[1],p[2]&&p[1].indexOf(p[2])<0?p[2]:'',v,s);}).join('');
  if(!withPlayer)return;
  var ok=function(x){return x.c==null||x.c<70;},top=null,k;
  for(k=0;k<list.length&&!top;k++)if(list[k].p[6]&&ok(list[k])&&!old[list[k].p[0]])top=list[k];
  for(k=0;k<list.length&&!top;k++)if(list[k].p[7]&&ok(list[k]))top=list[k];
  if(!top){$('sunplay').innerHTML='';return;}
  on=top.p[0];
  var lnk='<a href="/cam/'+top.p[0]+'.html">'+esc(top.p[1])+'</a>';
  $('sunplay').innerHTML=top.p[6]?'<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/'+top.p[6]+'?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1" title="'+esc(top.p[1])+'" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div><p class="note">Playing: '+lnk+'. '+when(top.m)+'.</p>'
   :'<a class="player" style="display:block" href="/cam/'+top.p[0]+'.html"><img src="'+esc(top.p[3])+'" alt="'+esc(top.p[1])+'" onerror="this.style.visibility=\'hidden\'"></a><p class="note">Latest picture from '+lnk+'. '+when(top.m)+'.</p>';
 }
 var old={},on='';
 $('sunplay').addEventListener('camgone',function(){old[on]=1;draw(true);});   // ytnow.js: that stream has stopped, so play the next one
 draw(false);
 if(!list.length)return;
 fetch('https://api.open-meteo.com/v1/forecast?latitude='+list.map(function(x){return x.p[4];}).join(',')+'&longitude='+list.map(function(x){return x.p[5];}).join(',')+'&current=cloud_cover')
  .then(function(r){return r.json();}).then(function(j){var a=Array.isArray(j)?j:[j];
   for(var k=0;k<list.length&&k<a.length;k++){list[k].c=a[k]&&a[k].current&&a[k].current.cloud_cover!=null?a[k].current.cloud_cover:null;}
   clouds=list.some(function(x){return x.c!=null;});
   list.sort(function(x,y){var bx=x.c!=null&&x.c>=70?1:0,by=y.c!=null&&y.c>=70?1:0;return bx-by||Math.abs(x.m)-Math.abs(y.m);});
   draw(true);}).catch(function(){draw(true);});
})();}

// ---- Northern lights tonight ----
var KP=[[0,'Quiet','The aurora is faint and stays in the far north.'],[3,'Unsettled','A decent night in the far north if the sky is clear.'],[4,'Active','Good odds across the aurora zone tonight.'],
  [5,'Storm, G1','A geomagnetic storm. The lights can reach further south than usual.'],[6,'Storm, G2','A moderate storm. The lights can reach well beyond the Arctic.'],
  [7,'Storm, G3','A strong storm. The aurora can be seen far from the poles.'],[8,'Storm, G4','A severe storm. A rare, widespread display is possible.'],[9,'Storm, G5','An extreme storm, the top of the scale.']];
function kpWord(k){var w=KP[0];for(var i=0;i<KP.length;i++)if(k>=KP[i][0])w=KP[i];return w;}
if(mode==='aurora'){(function(){
 var word=kpWord;
 fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json').then(function(r){return r.json();}).then(function(j){
  var rows=j.filter(function(x){return x&&x.time_tag&&x.Kp!=null;});if(!rows.length)throw 0;
  var last=rows[rows.length-1],k=parseFloat(last.Kp),w=word(k);
  $('big').textContent='Kp '+(Math.round(k*10)/10);
  $('bigtxt').textContent=w[1]+'. '+w[2]+' Measured by NOAA for the three hours from '+clock(new Date(last.time_tag+'Z'))+' your time.';
 }).catch(function(){$('bigtxt').textContent='NOAA did not answer just now. Try again in a minute.';});
 fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json').then(function(r){return r.json();}).then(function(j){
  var days={},order=[];
  j.forEach(function(x){if(!x||!x.time_tag||x.kp==null||x.observed==='observed')return;var d=new Date(x.time_tag+'Z');if(d.getTime()<Date.now()-10800000)return;
   var key=d.toLocaleDateString([], {weekday:'long'});if(!(key in days)){days[key]=0;order.push(key);}days[key]=Math.max(days[key],parseFloat(x.kp));});
  if(!order.length)return;
  $('kpdays').innerHTML=order.slice(0,4).map(function(d,i){var k=days[d];return '<div><span>'+(i===0?'Rest of today':esc(d))+'</span><b>Kp '+(Math.round(k*10)/10)+'</b><br><i class="note">'+word(k)[1]+'</i></div>';}).join('');
  $('kpwrap').hidden=false;
 }).catch(function(){});
 // Which aurora-zone cams are in the dark right now.
 var list=$('rank');if(list){var rows=[].slice.call(list.querySelectorAll('.rankrow')),now=Date.now();
  rows.forEach(function(el){var a=sunAlt(+el.dataset.la,+el.dataset.ln,now),v=el.querySelector('.val');el._a=a;
   v.innerHTML=a<-9?'Dark now':a<0?'Twilight':'Daylight';v.style.color=a<-9?'':'var(--muted)';});
  // Dark ones first, and among those the cams that are there for the northern lights, then the ones furthest north.
  function dark(e){return e._a<-9?0:e._a<0?1:2;}
  rows.sort(function(x,y){return dark(x)-dark(y)||(y.dataset.nl?1:0)-(x.dataset.nl?1:0)||y.dataset.la-x.dataset.la;}).forEach(function(el,i){el.querySelector('.rk').textContent=i+1;list.appendChild(el);});}
})();}

// ---- Earthquakes this week, and the nearest cam to each ----
if(mode==='quakes'){(function(){
 var cams=((window.WTC_ALL||{}).cams||[]).filter(function(c){return c[8]&&!(c[10]&1);}).map(function(c){return {i:c[0],n:c[1],la:c[6],ln:c[7]};});
 function nearest(la,ln){var b=null,bd=1e9;for(var i=0;i<cams.length;i++){var d=km(la,ln,cams[i].la,cams[i].ln);if(d<bd){bd=d;b=cams[i];}}return bd<=400?{c:b,km:bd}:null;}
 var map=null;try{map=L.map('bigmap',{worldCopyJump:true,preferCanvas:true,scrollWheelZoom:false,dragging:!L.Browser.mobile}).setView([20,10],2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors',subdomains:'abc',maxZoom:9,minZoom:1}).addTo(map);}catch(e){}
 fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson').then(function(r){return r.json();}).then(function(j){
  var f=(j.features||[]).filter(function(x){return x&&x.properties&&x.geometry&&x.properties.mag!=null;});
  f.sort(function(a,b){return b.properties.time-a.properties.time;});
  if(!f.length){$('bigtxt').textContent='No earthquakes of magnitude 4.5 or more in the past week.';return;}
  var big=f.slice().sort(function(a,b){return b.properties.mag-a.properties.mag;})[0];
  $('big').textContent='M '+big.properties.mag.toFixed(1);
  $('bigtxt').textContent='The strongest of '+f.length+' earthquakes of magnitude 4.5 or more in the past 7 days: '+big.properties.place+', '+ago(big.properties.time)+'. Data from the US Geological Survey.';
  f.forEach(function(q){var c=q.geometry.coordinates,p=q.properties,n=nearest(c[1],c[0]);q._n=n;
   if(map){var mk=L.circleMarker([c[1],c[0]],{radius:3+(p.mag-4.5)*4,weight:1,color:'#ff3b4e',fillColor:'#ff3b4e',fillOpacity:.35});
    mk.bindPopup('<b style="font:700 18px system-ui">M '+p.mag.toFixed(1)+'</b><br><span style="font:16px/1.45 system-ui">'+esc(p.place)+'<br>'+ago(p.time)+(n?'<br>Nearest cam: <a href="/cam/'+n.c.i+'.html">'+esc(n.c.n)+'</a> ('+Math.round(n.km)+' km)':'')+'</span>');mk.addTo(map);}});
  $('rank').innerHTML=f.slice(0,40).map(function(q){var p=q.properties,c=q.geometry.coordinates,n=q._n;
   return '<div class="rankrow nolink"><span class="rk"></span><span class="nm"><b>'+esc(p.place)+'</b><i>'+ago(p.time)+', '+Math.round(c[2])+' km deep'+(n?'. Nearest cam: <a href="/cam/'+n.c.i+'.html">'+esc(n.c.n)+'</a>, '+Math.round(n.km)+' km away':'')+'</i></span><span class="val">'+p.mag.toFixed(1)+'</span></div>';}).join('');
 }).catch(function(){$('bigtxt').textContent='The US Geological Survey feed did not answer just now. Try again in a minute.';});
})();}
})();
