// Watch This Cam: new snow in the next three days. A ski page gives one spot for each resort (.snowline, data-p "lat,lon"); the page "Is it snowing" has the list of all resorts in window.SNOWNEXT.
// The numbers come from weather models, hour by hour, by way of Open-Meteo. No answer: nothing is shown.
(function(){
if(!window.fetch)return;
function $(i){return document.getElementById(i);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
// centimetres of new snow in the next 72 hours, one number for each point, in the same order (null where there is no answer)
function ask(pts){
 // the answer is kept for half an hour while this tab is open, so coming back to the page asks nothing
 var key='snow3:'+pts.length+':'+pts[0].join(',')+':'+pts[pts.length-1].join(',');
 try{var k=JSON.parse(sessionStorage.getItem(key)||'null');if(k&&Date.now()-k.at<18e5&&k.cm.length===pts.length)return Promise.resolve(k.cm);}catch(e){}
 return fetch('https://api.open-meteo.com/v1/forecast?latitude='+pts.map(function(p){return p[0];}).join(',')+'&longitude='+pts.map(function(p){return p[1];}).join(',')+'&hourly=snowfall&forecast_hours=72&timeformat=unixtime')
  .then(function(r){return r.ok?r.json():Promise.reject();}).then(function(j){var l=Array.isArray(j)?j:[j];
   return pts.map(function(p,i){var h=l[i]&&l[i].hourly&&l[i].hourly.snowfall;return h&&h.length?h.reduce(function(a,b){return a+(b||0);},0):null;});})
  .then(function(cm){try{sessionStorage.setItem(key,JSON.stringify({at:Date.now(),cm:cm}));}catch(e){}return cm;});
}
function size(cm,inchFirst){
 var c=(cm<20?Math.round(cm):Math.round(cm/5)*5)+' cm',n=Math.round(cm/2.54),i=(n<1?'less than 1':n)+' in';
 return inchFirst?[i,c]:[c,i];
}
var lines=[].slice.call(document.querySelectorAll('.snowline[data-p]'));
if(lines.length)ask(lines.map(function(l){return l.getAttribute('data-p').split(',');})).then(function(cm){
 var top=$('snowtop'),inch=!!(top&&top.getAttribute('data-in')),best=[];
 lines.forEach(function(l,i){var n=cm[i];if(n===null)return;
  if(n<1)l.textContent=(n<0.3?'No':'Hardly any')+' new snow in the forecast for the next three days.';
  else{var s=size(n,inch);l.innerHTML='<b>'+s[0]+'</b> ('+s[1]+') of new snow in the forecast for the next three days.';}
  l.hidden=false;var box=l.closest?l.closest('section'):null,h=box&&box.querySelector('h2');if(box&&h&&n>=5)best.push({n:n,id:box.id,name:h.textContent.split(': ')[0]});});
 best.sort(function(a,b){return b.n-a.n;});
 if(top&&best.length){top.innerHTML='Most new snow in the next three days: '+best.slice(0,3).map(function(b){return '<a href="#'+esc(b.id)+'">'+esc(b.name)+'</a> <b>'+size(b.n,inch)[0]+'</b>';}).join(', ')+'.';top.hidden=false;}
 var note=$('snownote');if(note&&lines.some(function(l){return !l.hidden;}))note.hidden=false;
}).catch(function(){});
var all=window.SNOWNEXT,rank=$('nextrank');   // [name, where, link, picture, lat, lon]
function list(){ask(all.map(function(x){return [x[4],x[5]];})).then(function(cm){
 var inch=/-US$/i.test(navigator.language||''),l=all.map(function(x,i){return {x:x,n:cm[i]};}).filter(function(o){return o.n!==null&&o.n>=5;}).sort(function(a,b){return b.n-a.n;}).slice(0,12);if(!l.length)return;
 rank.innerHTML=l.map(function(o,i){var s=size(o.n,inch);return '<a class="rankrow" href="'+esc(o.x[2])+'"><span class="rk">'+(i+1)+'</span><img loading="lazy" src="'+esc(o.x[3])+'" alt="" onerror="this.style.visibility=\'hidden\'"><span class="nm"><b>'+esc(o.x[0])+'</b><i>'+esc(o.x[1])+'</i></span><span class="val">'+s[0]+'<small>'+s[1]+'</small></span></a>';}).join('');
 $('snownext').hidden=false;
}).catch(function(){});}
// seventy places are a lot to ask for: only when the visitor comes near the end of the page
if(all&&all.length&&rank){var mark=$('snowmark');
 if(mark&&window.IntersectionObserver){var io=new IntersectionObserver(function(e){if(e.some(function(x){return x.isIntersecting;})){io.disconnect();list();}},{rootMargin:'1200px 0px'});io.observe(mark);}else list();}
})();
