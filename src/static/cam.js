// Watch This Cam: everything a cam page does. The page sets window.CAM = { id, n, la, ln, loc, tz }.
(function(){
var CAM=window.CAM||{},cur=CAM.id;
var REPORT_URL='https://wtc-report.dark-frog-60a0.workers.dev/report';
function $(i){return document.getElementById(i);}

// Retro TV-static flash when flipping channels (shuffle / auto surf).
var sc=$('tvstatic'),chEl=$('tvch');
function flash(go){
 if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){go();return;}
 var ctx;try{ctx=sc.getContext('2d');}catch(e){go();return;}
 if(!ctx){go();return;}
 var w=sc.width=Math.min(innerWidth,520),h=sc.height=Math.min(innerHeight,300);
 sc.style.display='block';chEl.textContent='CH '+(Math.floor(Math.random()*98)+2);chEl.style.display='block';
 var done=false,f=0;function fin(){if(done)return;done=true;go();}
 (function draw(){var im=ctx.createImageData(w,h),d=im.data;for(var i=0;i<d.length;i+=4){var v=Math.random()*255|0;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}ctx.putImageData(im,0,0);if(++f<13)requestAnimationFrame(draw);else fin();})();
 setTimeout(fin,650);
}
function smart(){try{return localStorage.getItem('wtc_smart')!=='0'}catch(e){return true}}
function seen(){try{return JSON.parse(sessionStorage.getItem('wtc_seen')||'[]')}catch(e){return[]}}
function vidOnly(){try{return localStorage.getItem('wtc_vid')==='1'}catch(e){return false}}
// Remember this cam: for avoid-repeat surfing (session) and the Recently-watched row (persistent)
try{var _sn=seen();if(_sn.indexOf(cur)<0){_sn.push(cur);if(_sn.length>60)_sn=_sn.slice(-60);sessionStorage.setItem('wtc_seen',JSON.stringify(_sn));}}catch(e){}
try{var _rc=JSON.parse(localStorage.getItem('wtc_recent')||'[]').filter(function(x){return x!==cur;});_rc.unshift(cur);if(_rc.length>12)_rc=_rc.slice(0,12);localStorage.setItem('wtc_recent',JSON.stringify(_rc));}catch(e){}
// Opened from one of our lists (day.js kept it for this tab): Prev and Next walk through that list, and a line says where you are in it.
// Only straight from that list or from cam to cam. For everybody else, and for a cam that is not in the list, they stay as they are.
// The page also keeps its list in its own step of the history. After Back it goes on with that one, even if another list was opened in between.
(function(){var l=null,mine=history.state&&history.state.list,r=document.referrer,o=location.origin;
 function keep(){try{if(l)sessionStorage.setItem('wtc_list',JSON.stringify(l));else sessionStorage.removeItem('wtc_list');}catch(e){}}
 try{l=mine||JSON.parse(sessionStorage.getItem('wtc_list')||'null');}catch(e){}
 if(l&&!mine){if(r!==o+l.at&&r.indexOf(o+'/cam/')!==0)l=null;else try{History.prototype.replaceState.call(history,Object.assign({},history.state,{list:l}),'');}catch(e){}}
 keep();addEventListener('pageshow',function(e){if(e.persisted)keep();});
 var n=l&&l.ids?l.ids.length:0,i=n?l.ids.indexOf(cur):-1,w=document.querySelector('.cam .where');if(i<0||n<3||!w)return;
 if(i||!l.cut)$('prev').href='/cam/'+l.ids[(i+n-1)%n];if(i<n-1||!l.cut)$('next').href='/cam/'+l.ids[(i+1)%n];
 var p=document.createElement('p'),a=document.createElement('a');p.className='inlist';a.href=l.at;a.textContent=(i+1)+' of '+l.of;p.appendChild(a);w.parentNode.insertBefore(p,w);})();
// The next cam is chosen while the static flickers (pick.js); if that small list does not come, /random tries again.
function goRnd(){var u='',shown=false;function go(){if(shown&&u)location.href=u;}
 WTCPick({day:smart(),video:vidOnly(),seen:seen().concat(cur)},function(id){u=id?'/cam/'+id+'.html':'/random.html';go();});
 flash(function(){shown=true;go();});}
setTimeout(WTCPick.warm,2500);
var s=$('surprise');if(s)s.onclick=function(e){e.preventDefault();goRnd();};

// Auto surf: auto-flip to a random cam every DUR, surviving page loads via sessionStorage. Speed in localStorage.
var bar=$('surfbar'),fill=bar.firstChild,btn=$('surf'),sp=$('surfspeed');
var timer,surfing=false;
function get(){try{return sessionStorage.getItem('wtc_surf')==='1'}catch(e){return false}}
function set(v){try{sessionStorage.setItem('wtc_surf',v?'1':'0')}catch(e){}}
function speed(){var v=0;try{v=+localStorage.getItem('wtc_surf_ms')}catch(e){}return v||20000;}
function markSpeed(){[].forEach.call(sp.querySelectorAll('button'),function(b){b.classList.toggle('on',+b.dataset.ms===speed());});}
function stop(){surfing=false;clearTimeout(timer);fill.style.transition='none';fill.style.width='0%';bar.classList.remove('on');btn.classList.remove('on');btn.innerHTML='▶ Auto surf';sp.hidden=true;}
function start(){surfing=true;set(true);bar.classList.add('on');btn.classList.add('on');btn.innerHTML='⏸ Stop surfing';sp.hidden=false;markSpeed();
 var DUR=speed();clearTimeout(timer);
 fill.style.transition='none';fill.style.width='0%';
 requestAnimationFrame(function(){fill.style.transition='width '+(DUR/1000)+'s linear';fill.style.width='100%';});
 timer=setTimeout(function(){goRnd();},DUR);}
sp.onclick=function(e){var b=e.target.closest('button');if(!b)return;try{localStorage.setItem('wtc_surf_ms',b.dataset.ms)}catch(err){}markSpeed();if(surfing)start();};
btn.onclick=function(){if(surfing){set(false);stop();}else start();};
// Somebody is searching: do not jump to the next cam under their fingers, and carry on when the search is closed.
document.addEventListener('wtc:searching',function(e){if(!surfing)return;if(e.detail){clearTimeout(timer);fill.style.transition='none';fill.style.width='0%';}else start();});
if(get())start();
// After Back the browser may show this page just as it was left, under the noise. Take that away, and let Auto surf begin again or stay off.
addEventListener('pageshow',function(e){if(!e.persisted)return;sc.style.display=chEl.style.display='none';if(get())start();else stop();});

// Favourites (localStorage), fullscreen, share
function favs(){try{var a=JSON.parse(localStorage.getItem('wtc_favs')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}}
var favBtn=$('fav'),fid=favBtn.dataset.id;
function paintFav(){var on=favs().indexOf(fid)>=0;favBtn.classList.toggle('on',on);favBtn.innerHTML=on?'♥ Saved':'♡ Save';}
favBtn.onclick=function(){var a=favs(),i=a.indexOf(fid);if(i<0)a.push(fid);else a.splice(i,1);try{localStorage.setItem('wtc_favs',JSON.stringify(a))}catch(e){}paintFav();};
paintFav();
var pl=$('player');
// Full screen. With a key (OK on a remote) also in browsers that cannot do it, as on some televisions: there the picture fills the window, and OK or Back takes that away again.
function fillWin(on){pl.classList.toggle('fill',on);document.documentElement.classList.toggle('fill-on',on);}
function full(key){var f=pl.requestFullscreen||pl.webkitRequestFullscreen,p;
 function no(){if(!key)return;fillWin(true);try{history.pushState({fill:1},'');}catch(e){}}
 if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else if(pl.classList.contains('fill')){fillWin(false);if(history.state&&history.state.fill)history.back();}
 else if(!f)no();
 else{try{p=f.call(pl);}catch(e){no();}if(p&&p.catch)p.catch(no);}}
window.addEventListener('popstate',function(){if(!(history.state&&history.state.fill))fillWin(false);});
$('fs').onclick=function(){full(false);};
var shBtn=$('share');
shBtn.onclick=function(){var u=location.href;if(navigator.share){navigator.share({title:CAM.n||document.title,url:u}).catch(function(){});}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){var t=shBtn.innerHTML;shBtn.innerHTML='✓ Copied';setTimeout(function(){shBtn.innerHTML=t;},1500);});}};

// "Put it on your TV": steps for the phone or laptop in your hand (ontv.js, fetched at the first press). Not on a television.
if(!/\bTV\b|SmartTV|Web0S|Tizen|BRAVIA|\bAFT/i.test(navigator.userAgent)){var tvb=document.createElement('button');tvb.type='button';tvb.className='iconbtn';tvb.id='ontv';tvb.textContent='📺 On your TV';shBtn.parentNode.insertBefore(tvb,shBtn);
 tvb.onclick=function(){var o=$('embedbtn')?{hash:'cams='+cur+'&n=1',one:true}:{};if(window.wtcOnTv)return window.wtcOnTv(o);var j=document.createElement('script');j.src='/ontv.js';j.onload=function(){if(window.wtcOnTv)window.wtcOnTv(o);};document.head.appendChild(j);};}

// Embed: show the copy-paste code
var eb=$('embedbtn'),ebox=$('embedbox');
if(eb&&ebox){eb.onclick=function(){ebox.hidden=!ebox.hidden;eb.classList.toggle('on',!ebox.hidden);eb.setAttribute('aria-expanded',String(!ebox.hidden));if(!ebox.hidden){var ta=$('embedcode');ta.focus();ta.select();}};
 var cp=$('copyembed');cp.onclick=function(){var ta=$('embedcode');ta.select();function ok(){cp.innerHTML='✓ Copied';setTimeout(function(){cp.innerHTML='Copy code';},1600);}
  if(navigator.clipboard){navigator.clipboard.writeText(ta.value).then(ok,function(){try{document.execCommand('copy');ok();}catch(e){}});}else{try{document.execCommand('copy');ok();}catch(e){}}};}

// Report a dead feed: one report per cam per browser.
var rp=$('report');
if(rp){var rk='wtc_rep_'+cur,sent=false;try{sent=localStorage.getItem(rk)==='1'}catch(e){}
 if(sent){rp.innerHTML='✓ Reported';rp.disabled=true;}
 rp.onclick=function(){if(rp.disabled)return;rp.disabled=true;rp.innerHTML='Sending…';
  fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({id:cur})}).then(function(r){if(!r.ok)throw 0;
   try{localStorage.setItem(rk,'1')}catch(e){}rp.innerHTML='✓ Thanks, we will check it';}).catch(function(){rp.disabled=false;rp.innerHTML='⚑ Could not send, try again';});};}

// ---- Time, sun and weather at the camera ----
var tz=CAM.tz||'',la=CAM.la,ln=CAM.ln,located=(CAM.loc==='exact'||CAM.loc==='city');
function fmtTime(d){
 if(tz){try{return d.toLocaleTimeString('en-GB',{timeZone:tz,hour:'numeric',minute:'2-digit',hour12:true}).replace(/\s?([ap])m/i,function(_,x){return x.toLowerCase()+'m';});}catch(e){}}
 var t=new Date(d.getTime()+(CAM.off||0)*3600000),h=t.getUTCHours(),mn=t.getUTCMinutes();
 return ((h%12)||12)+':'+(mn<10?'0':'')+mn+(h<12?'am':'pm');}
function localYMD(d){
 if(tz){try{var p=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(d),o={};p.forEach(function(x){o[x.type]=+x.value;});return [o.year,o.month,o.day];}catch(e){}}
 var t=new Date(d.getTime()+Math.round((ln||0)/15)*3600000);return [t.getUTCFullYear(),t.getUTCMonth()+1,t.getUTCDate()];}
function localHour(d){
 if(tz){try{var o={};new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'numeric',minute:'numeric',hour12:false}).formatToParts(d).forEach(function(x){o[x.type]=+x.value;});if(o.hour>=0)return o.hour%24+(o.minute||0)/60;}catch(e){}}
 return ((d.getUTCHours()+d.getUTCMinutes()/60+(CAM.off||0))%24+24)%24;}
// Sunrise/sunset for the camera's own calendar day (the standard sunrise equation; good to a minute or two).
function sunTimes(){
 if(la==null||ln==null)return null;
 var r=Math.PI/180,ymd=localYMD(new Date()),n=Date.UTC(ymd[0],ymd[1]-1,ymd[2])/86400000-10957;
 var J=n-ln/360,M=(357.5291+0.98560028*J)%360,Mr=M*r;
 var C=1.9148*Math.sin(Mr)+0.02*Math.sin(2*Mr)+0.0003*Math.sin(3*Mr);
 var lam=((M+C+180+102.9372)%360)*r;
 var Jt=2451545.0+J+0.0053*Math.sin(Mr)-0.0069*Math.sin(2*lam);
 var dec=Math.asin(Math.sin(lam)*Math.sin(23.44*r));
 var cw=(Math.sin(-0.833*r)-Math.sin(la*r)*Math.sin(dec))/(Math.cos(la*r)*Math.cos(dec));
 if(cw>1)return{polar:'night'};if(cw<-1)return{polar:'day'};
 var w=Math.acos(cw)/r/360;function D(j){return new Date((j-2440587.5)*86400000);}
 return{rise:D(Jt-w),set:D(Jt+w)};}
var sun=located?sunTimes():null;
function dayNow(){var d=new Date();
 if(sun){if(sun.polar)return sun.polar==='day';return d>=sun.rise&&d<sun.set;}
 var h=localHour(d);return h>=6&&h<20;}
var lt=$('localtime'),nt=$('nowtime');
if((lt||nt)&&(tz||CAM.off!=null)){(function p(){var d=new Date(),txt=(dayNow()?'☀️':'🌙')+' '+fmtTime(d);
 if(lt)lt.textContent=' · '+txt+' local';if(nt)nt.textContent=txt;setTimeout(p,20000);})();}
if(sun&&$('nowrise')){
 if(sun.polar){$('nowrise').textContent=sun.polar==='day'?'Sun up all day':'No sunrise today';$('nowset').textContent=sun.polar==='day'?'No sunset today':'Dark all day';}
 else{$('nowrise').textContent=fmtTime(sun.rise);$('nowset').textContent=fmtTime(sun.set);}}
// Weather right now from MET Norway (free, open data). Cached for an hour per spot.
var WX=[['thunder','Thunderstorm','⛈️'],['sleet','Sleet','🌨️'],['snow','Snow','🌨️'],['heavyrain','Heavy rain','🌧️'],['lightrain','Light rain','🌦️'],['rain','Rain','🌧️'],['fog','Fog','🌫️'],['partlycloudy','Partly cloudy','⛅'],['cloudy','Cloudy','☁️'],['fair','Mostly clear',''],['clearsky','Clear','']];
function paintWx(o){var a=$('nowwx'),b=$('nowwx2');if(!a||o==null||o.t==null)return;
 var label='',icon='',night=/_night$/.test(o.s||'');
 for(var i=0;i<WX.length;i++){if((o.s||'').indexOf(WX[i][0])>=0){label=WX[i][1];icon=WX[i][2]||(night?'🌙':(WX[i][0]==='fair'?'🌤️':'☀️'));break;}}
 a.textContent=(icon?icon+' ':'')+Math.round(o.t)+'°C / '+Math.round(o.t*9/5+32)+'°F';
 var bits=[];if(label)bits.push(label);if(o.w!=null)bits.push('wind '+Math.round(o.w*3.6)+' km/h');
 if(b)b.textContent=bits.join(', ');}
if(located&&$('nowwx')&&window.fetch){(function(){
 var key='wtc_wx_'+la.toFixed(2)+'_'+ln.toFixed(2),c=null;
 try{c=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}
 if(c&&Date.now()-c.at<3600000){paintWx(c.d);return;}
 fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+la.toFixed(3)+'&lon='+ln.toFixed(3)).then(function(r){return r.ok?r.json():null;}).then(function(j){
  if(!j||!j.properties||!j.properties.timeseries||!j.properties.timeseries.length)throw 0;
  var d=j.properties.timeseries[0].data,det=d.instant.details,nx=d.next_1_hours||d.next_6_hours||{};
  var o={t:det.air_temperature,w:det.wind_speed,s:(nx.summary&&nx.summary.symbol_code)||''};
  try{sessionStorage.setItem(key,JSON.stringify({at:Date.now(),d:o}))}catch(e){}paintWx(o);
 }).catch(function(){var a=$('nowwx');if(a)a.textContent='Not available';});})();}

// US cams: is a warning of the National Weather Service in force at this very spot? Then a line over the weather says so, with the way to all our cams inside one (/live/storms; the same kinds in the same order as in live.js).
if(located&&$('now')&&$('now').getAttribute('data-nws')&&window.fetch){(function(){
 var n=$('now'),sea=n.getAttribute('data-nws')==='2',K='Tornado|Tsunami|Extreme Wind|Hurricane|Storm Surge|Tropical Storm|Flash Flood|Severe Thunderstorm|Blizzard|Ice Storm|Snow Squall|Winter Storm|Lake Effect Snow|Flood|Coastal Flood|Lakeshore Flood|High Wind|Dust Storm|High Surf|Extreme Cold|Extreme Heat'.split('|');
 fetch('https://api.weather.gov/alerts/active?status=actual&point='+n.getAttribute('data-at')).then(function(r){return r.ok?r.json():{};}).then(function(j){
  var t=Date.now(),b=null;(j.features||[]).forEach(function(f){var p=f.properties||{},e=p.event||'',k=/ Warning$/.test(e)?K.indexOf(e.slice(0,-8)):-1,z=Date.parse(p.ends||p.expires)||0;
   if(k<0||(!sea&&/Surge|Coastal|Lakeshore|Surf/.test(e))||p.messageType==='Cancel'||Date.parse(p.onset||p.effective)>t||(z&&z<t))return;if(!b||k<b.k)b={k:k,e:e,z:Date.parse(p.ends)||0};});
  if(!b)return;var a=document.createElement('a'),day='';a.className='nowstripe here nws';a.href='/live/storms';a.innerHTML='<b>⚠️ '+b.e+'</b><span></span><em>All storm cams →</em>';
  if(b.z)try{day=' on '+new Date(b.z).toLocaleDateString('en-GB',tz?{weekday:'long',timeZone:tz}:{weekday:'long'});}catch(x){}
  a.querySelector('span').textContent='in force here'+(b.z?' until '+fmtTime(new Date(b.z))+day:'');n.parentNode.insertBefore(a,n);
 }).catch(function(){});})();}

// Smart surf: skip cams where it's night there
var sn=$('skipnight');
function paintSmart(){sn.classList.toggle('on',smart());sn.innerHTML=(smart()?'☀ ':'🌙 ')+'skip night';}
if(sn){sn.onclick=function(){try{localStorage.setItem('wtc_smart',smart()?'0':'1')}catch(e){}paintSmart();};paintSmart();}
// Video-only toggle: shuffle only to live video cams
var vo=$('vidonly');
function paintVid(){vo.classList.toggle('on',vidOnly());}
if(vo){vo.onclick=function(){try{localStorage.setItem('wtc_vid',vidOnly()?'0':'1')}catch(e){}paintVid();};paintVid();}
// Sound toggle (YouTube cams start muted so they can autoplay)
var snd=$('sound');
if(snd){var yf=$('ytframe'),son=false;
 snd.onclick=function(){son=!son;yf.src=son?snd.dataset.unmute:snd.dataset.mute;snd.classList.toggle('on',son);snd.innerHTML=son?'🔊 Sound on':'🔇 Sound';};}

// A stream that has stopped often still counts as live at YouTube and only shows a turning wheel. After 25 seconds of that we say so and offer the next cam.
if(snd)(function(){var f=$('ytframe'),st,at=Date.now(),p=null;if(!f)return;
 addEventListener('message',function(e){if(e.source!==f.contentWindow||typeof e.data!=='string')return;var d;try{d=JSON.parse(e.data).info;}catch(x){return;}
  if(d&&typeof d.playerState==='number'&&d.playerState!==st){st=d.playerState;at=Date.now();if(p&&st===1)p.hidden=true;}});
 setInterval(function(){if(document.hidden){at=Date.now();return;}if(st!==3||Date.now()-at<25000)return;
  if(!p){var n=$('next');p=document.createElement('p');p.className='note';p.id='nopic';p.setAttribute('role','status');p.innerHTML='No picture yet? This stream may have stopped for now.'+(n?' <a href="'+n.getAttribute('href')+'">Show me the next cam</a>':'');$('player').insertAdjacentElement('afterend',p);}p.hidden=false;},3000);})();

// The stream has stopped for good, says the player (ytnow.js), and there is no new one to change to: say so, and where to look.
document.addEventListener('camgone',function(e){var f=e.target,ch=f.getAttribute&&f.getAttribute('data-ch'),a=document.querySelector('.cam-actions'),t=document.querySelector('.livetag'),n=$('next'),p;
 if(f.id!=='ytframe'||!a||$('stopped'))return;
 p=document.createElement('p');p.className='resting';p.id='stopped';p.setAttribute('role','status');
 p.innerHTML=(e.detail==='old'?'<b>This stream has stopped.</b> What you see is an old recording. Sometimes the owner has already started a new stream: ':'<b>YouTube does not play this stream here.</b> It may have stopped, or it may be blocked where you are: ')+'<a href="'+(ch?'https://www.youtube.com/channel/'+ch+'/streams':'https://www.youtube.com/watch?v='+(/\/embed\/([\w-]+)/.exec(f.src)||[])[1])+'" target="_blank" rel="noopener">look on YouTube</a>. '+($('others')?'<a href="#others">See more cams like this</a>':n?'<a href="'+n.getAttribute('href')+'">Show me the next cam</a>':'');
 a.insertAdjacentElement('afterend',p);if(t){t.setAttribute('data-was',t.className+'|'+t.innerHTML);t.className='livetag rest';t.textContent=e.detail==='old'?'STOPPED':'NOT PLAYING';}});
document.addEventListener('camback',function(){var p=$('stopped'),t=document.querySelector('.livetag'),w;if(p)p.parentNode.removeChild(p);if(t&&(w=t.getAttribute('data-was'))){t.className=w.split('|')[0];t.innerHTML=w.slice(w.indexOf('|')+1);}});

// A remote has no space bar, so on a television Down goes to "Surprise me" first. A very wide window counts as one until a mouse moves in it. Everywhere else Down scrolls.
var TV=/TV\b|Web0S|Tizen|BRAVIA|\bAFT/i.test(navigator.userAgent),wide=matchMedia('(min-width: 1700px), (min-width: 900px) and (min-height: 480px) and (max-height: 620px) and (min-resolution: 1.9dppx)').matches,mouse=false;
document.addEventListener('mousemove',function(){mouse=true;});
(function(){var h=document.querySelector('p.kbd-hint'),b=document.querySelector('.cam-actions'),s=TV||wide;if(!h)return;if(TV)h.className+=' tv';
 h.insertAdjacentHTML(TV?'afterbegin':'beforeend',s?' With a TV remote: <kbd>OK</kbd> for the whole screen, <kbd>↓</kbd> for Surprise me. ':' <kbd>Enter</kbd> shows the cam on the whole screen.');
 if(s&&b)b.parentNode.insertBefore(h,b.nextSibling);})();   // right under the picture, where it can be seen without scrolling
document.addEventListener('keydown',function(e){
 if(e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
 var k={13:'Enter',37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown'}[e.keyCode]||e.key,at=document.activeElement,free=!at||at===document.body||at===document.documentElement,big=pl.classList.contains('fill')||document.fullscreenElement||document.webkitFullscreenElement;   // old TV browsers only know the number of a key
 if(e.code==='Space'||k==='r'){e.preventDefault();goRnd();}
 else if(k==='ArrowRight'){e.preventDefault();location.href=$('next').href;}
 else if(k==='ArrowLeft'){e.preventDefault();location.href=$('prev').href;}
 else if(k==='Enter'&&(free||big)){e.preventDefault();if(!e.repeat)full(true);}
 else if(k==='ArrowDown'&&free&&!big&&!e.repeat&&(TV||wide&&!mouse&&window.pageYOffset<40)){e.preventDefault();$('surprise').focus();}
 else if(k==='ArrowUp'&&(TV||wide)&&at===$('surprise')){e.preventDefault();at.blur();}
 else if(k==='Escape'&&pl.classList.contains('fill'))full(true);
 else if(k==='Escape'&&surfing){set(false);stop();}
});

// Photo cams: the next picture is fetched out of sight and takes the place of the old one when it has arrived, so nothing flashes or goes blank.
// A camera that does not answer keeps its last picture and is asked again after 4, 12 and 30 seconds, then at its usual pace. Nothing is fetched while the page is in the background.
var snapim=$('camimg');
if(snapim&&snapim.dataset.refresh&&!$('look')){(function(){
 var i=snapim,t=$('campilltxt'),u=i.dataset.u||i.getAttribute('src'),s=(+i.dataset.refresh||10)*1000,ok=false,busy=false,tries=0,last=Date.now(),AGAIN=[4,12,30];
 function say(x){if(t){t.textContent=x;t.parentNode.hidden=!x;}}
 // No answer from the camera: our own small picture by daylight, where we have one, and the date it is from.
 function lost(){if(i.dataset.own){i.src='/thumbs/'+CAM.id+'.jpg';say('Picture of '+i.dataset.own);}else{i.src='/ph.svg';say('');}}   // that drawing says "No picture right now" itself
 function later(){if(tries<AGAIN.length)setTimeout(go,AGAIN[tries++]*1000);}
 function go(){if(busy)return;busy=true;last=Date.now();if(ok)say('REFRESHING');var n=new Image();
  n.onload=function(){busy=false;ok=true;tries=0;i.onerror=null;i.src=n.src;say('PHOTO');};
  n.onerror=function(){busy=false;say('PHOTO');if(!ok)lost();later();};
  n.src=u+(u.indexOf('?')<0?'?':'&')+'_t='+last;}
 function miss(){i.onerror=null;lost();later();}
 if(!(i.complete&&i.naturalWidth))say('Getting the newest picture');
 if(i.dataset.u)go();   // this operator's fixed address can hand out an old copy, so the time goes behind it from the first moment
 else if(i.complete){if(i.naturalWidth)ok=true;else miss();}
 else{i.onerror=miss;i.addEventListener('load',function(){if(!/\/ph\.svg|\/thumbs\//.test(i.src)){ok=true;say('PHOTO');}});}
 function due(){if(!document.hidden&&Date.now()-last>=s-300)go();}
 setInterval(due,Math.min(s,15000));document.addEventListener('visibilitychange',due);
})();}

// Play the last 24 hours (USGS river cams): the film is only fetched when asked for.
var rep=$('replay');
if(rep){var film=null,pic=$('camimg'),repTxt=rep.innerHTML;rep.onclick=function(){
 if(film){film.pause();film.remove();film=null;pic.style.visibility='';rep.innerHTML=repTxt;rep.classList.remove('on');return;}
 film=document.createElement('video');film.className='film';film.controls=true;film.muted=true;film.playsInline=true;film.autoplay=true;film.loop=true;film.src=rep.dataset.src;
 film.onerror=function(){if(!film)return;film.remove();film=null;pic.style.visibility='';rep.classList.remove('on');rep.innerHTML='The film is not there right now';rep.disabled=true;};
 pic.style.visibility='hidden';pl.appendChild(film);rep.classList.add('on');rep.innerHTML='◼ Back to the latest picture';};}

// Ocean buoys and panoramas: one very wide picture. One that goes all the way round can be turned for ever; one with two ends (data-ends) stops there. Drag, swipe, or use the arrow keys.
var look=$('look');
if(look){(function(){
 var im=$('camimg'),u=im.getAttribute('src'),x=0,ring=0,auto=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),drag=null,last=0,seenIt=true;
 var ends=look.hasAttribute('data-ends'),at=+look.dataset.c||0,way=1;
 function size(){ring=im.naturalWidth?look.clientHeight*im.naturalWidth/im.naturalHeight:0;if(ring&&at){x=at*ring-look.clientWidth/2;at=0;}}
 function paint(){if(!ring)return;if(ends){var m=Math.max(0,ring-look.clientWidth);if(x<=0){x=0;way=1;}else if(x>=m){x=m;way=-1;}}look.style.backgroundPosition=(ends?-x:-(((x%ring)+ring)%ring)).toFixed(1)+'px 0';}
 function use(src){look.style.backgroundImage='url("'+src.replace(/"/g,'%22')+'")';look.classList.add('on');size();paint();}
 var again=0;function lost(){if(!ring&&again<3)setTimeout(function(){im.src=u+(u.indexOf('?')<0?'?':'&')+'_t='+Date.now();},[4,12,30][again++]*1000);}
 if(im.complete&&im.naturalWidth)use(u);else{im.addEventListener('load',function(){use(im.src);});im.addEventListener('error',lost);if(im.complete)lost();}
 addEventListener('resize',function(){size();paint();});document.addEventListener('fullscreenchange',function(){setTimeout(function(){size();paint();},200);});
 if('IntersectionObserver' in window)new IntersectionObserver(function(e){seenIt=e[0].isIntersecting;}).observe(look);
 look.addEventListener('pointerdown',function(e){auto=false;drag=[e.clientX,x];look.classList.add('held');try{look.setPointerCapture(e.pointerId);}catch(err){}});
 look.addEventListener('pointermove',function(e){if(drag){x=drag[1]-(e.clientX-drag[0]);paint();}});
 function drop(){drag=null;look.classList.remove('held');}look.addEventListener('pointerup',drop);look.addEventListener('pointercancel',drop);
 look.addEventListener('keydown',function(e){if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();e.stopPropagation();auto=false;x+=(e.key==='ArrowRight'?1:-1)*60;paint();});
 (function step(t){if(auto&&seenIt&&!document.hidden&&last){x+=Math.min(60,t-last)*0.018*way;paint();}last=t;if(auto)requestAnimationFrame(step);})(0);
 setInterval(function(){var n=new Image(),v=u+(u.indexOf('?')<0?'?':'&')+'_t='+Date.now();n.onload=function(){im.src=v;use(v);};n.src=v;},(+im.dataset.refresh||600)*1000);
})();}

// Mini map: zoomed right in when we know the camera's own position, wider when we only know the city or country.
// The map library is only fetched when the box is about to come into view.
function lib(done){if(window.L){done();return;}var c=document.createElement('link');c.rel='stylesheet';c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';document.head.appendChild(c);
 var j=document.createElement('script');j.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';j.onload=done;document.head.appendChild(j);}
function mini(){try{
 var z=CAM.loc==='exact'?10:CAM.loc==='city'?8:4;
 var mm=L.map('minimap',{zoomControl:false,attributionControl:false,scrollWheelZoom:false,dragging:!L.Browser.mobile}).setView([la,ln],z);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{subdomains:'abc',maxZoom:13,minZoom:2}).addTo(mm);
 L.circleMarker([la,ln],{radius:7,weight:2,color:'#2f80ed',fillColor:'#5aa2ff',fillOpacity:.95}).addTo(mm);}catch(e){}}
var mmEl=$('minimap');
if(mmEl&&la!=null){if('IntersectionObserver' in window){new IntersectionObserver(function(es,ob){if(es.some(function(e){return e.isIntersecting;})){ob.disconnect();lib(mini);}},{rootMargin:'400px'}).observe(mmEl);}else lib(mini);}
})();
