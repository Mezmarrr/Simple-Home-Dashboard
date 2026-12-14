(function(){
'use strict';
var C = Object.assign({lat:0,lon:0,nightBelow:-6,dayAbove:4,cameras:[],brand:'HOME',brandSub:'LOCAL DASHBOARD',title:''}, window.HOUSE_CONFIG||{});
var $ = function(id){return document.getElementById(id)};
var clamp=function(x,a,b){return Math.min(b,Math.max(a,x))}, smooth=function(t){return t*t*(3-2*t)};
var fmt=function(d){return d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})};
var HORIZON=-0.833;

/* Sun position (NOAA-style approximation, ~0.1° accuracy) */
function sunPosition(date){
  var rad=Math.PI/180, jd=date.getTime()/86400000+2440587.5, n=jd-2451545.0;
  var L=(280.460+0.9856474*n)%360, g=((357.528+0.9856003*n)%360)*rad;
  var lam=(L+1.915*Math.sin(g)+0.020*Math.sin(2*g))*rad, eps=(23.439-4e-7*n)*rad;
  var ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)), dec=Math.asin(Math.sin(eps)*Math.sin(lam));
  var gmst=((18.697374558+24.06570982441908*n)%24+24)%24;
  var ha=(gmst*15+C.lon)-ra/rad; ha=((ha+540)%360)-180;
  var phi=C.lat*rad;
  var el=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(ha*rad))/rad;
  return {elevation:el,rising:ha<0};
}
function nextSunEvent(from){
  var prev=sunPosition(from).elevation;
  for(var m=1;m<=26*60;m++){
    var t=new Date(from.getTime()+m*60000), e=sunPosition(t).elevation;
    if(prev<HORIZON&&e>=HORIZON)return {name:'sunrise',time:t};
    if(prev>=HORIZON&&e<HORIZON)return {name:'sunset',time:t};
    prev=e;
  }
  return {name:'sunrise',time:from};
}
/* Sunrise, sunset and the elevation curve for the calendar day of d */
var dayCache={};
function dayInfo(d){
  var key=d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate();
  if(dayCache[key])return dayCache[key];
  var start=new Date(d.getFullYear(),d.getMonth(),d.getDate()), pts=[], rise=null, set=null, prev=null;
  for(var m=0;m<=1440;m+=5){
    var e=sunPosition(new Date(start.getTime()+m*60000)).elevation; pts.push(e);
    if(prev!==null){
      if(prev<HORIZON&&e>=HORIZON&&!rise)rise=new Date(start.getTime()+m*60000);
      if(prev>=HORIZON&&e<HORIZON&&!set)set=new Date(start.getTime()+m*60000);
    }
    prev=e;
  }
  return dayCache[key]={pts:pts,rise:rise,set:set};
}

/* State */
var live=true, previewMins=720, lightsOn=true, nightAmount=0, viewDate=new Date(), haSun=null;
var HA={url:'',subs:{},registry:[],airIds:[],on:false,ws:null,id:1,pending:{},states:{},manual:false,retry:null,lightsOn:0};
var layout={devices:{},outside:'',air:''}, editing=false;

function render(elevation,rising){
  var t=clamp((C.dayAbove-elevation)/(C.dayAbove-C.nightBelow),0,1), n=smooth(t);
  nightAmount=n;
  $('night').style.opacity=n.toFixed(3);
  $('lit').style.opacity=(HA.on?0:n*(lightsOn?1:0)).toFixed(3);
  $('glows').style.opacity=(HA.on?n:0).toFixed(3);
  $('tint').style.opacity=(clamp(1-Math.abs(elevation)/8,0,1)*0.55).toFixed(3);
  var label=elevation>=C.dayAbove?'Day':elevation<=C.nightBelow?'Night':(rising?'Sunrise':'Sunset');
  var ev=nextSunEvent(viewDate);
  $("scene-phase").textContent=(live?"":"PREVIEW · ")+label.toUpperCase();
  $('subtitle').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  $('sunLabel').textContent='NEXT '+ev.name.toUpperCase();
  $('sunReading').textContent=fmt(ev.time);
  $('sunNote').textContent=(ev.time.toDateString()===viewDate.toDateString()?'Today':'Tomorrow')+(live?'':' · Preview');
  drawChart();
}

function drawChart(){
  var info=dayInfo(viewDate), W=360,H=130,L=18,R=18,T=10,B=26, pw=W-L-R, ph=H-T-B, ymin=-45, ymax=90;
  var X=function(m){return L+m/1440*pw}, Y=function(e){return T+(ymax-e)/(ymax-ymin)*ph};
  var s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Sun height across today">';
  // night band
  var inNight=false,x0=0;
  for(var i=0;i<info.pts.length;i++){
    var night=info.pts[i]<C.nightBelow,m=i*5;
    if(night&&!inNight){inNight=true;x0=X(m)}
    if((!night||i===info.pts.length-1)&&inNight){inNight=false;s+='<rect x="'+x0.toFixed(1)+'" y="'+T+'" width="'+(X(m)-x0).toFixed(1)+'" height="'+ph+'" fill="#0b100b" opacity=".75"/>'}
  }
  s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="#354331"/>';
  var d='';info.pts.forEach(function(e,i){d+=(i?'L':'M')+X(i*5).toFixed(1)+' '+Y(e).toFixed(1)});
  s+='<path d="'+d+'" fill="none" stroke="#d3b877" stroke-width="2"/>';
  [[0,'12am'],[360,'6am'],[720,'12pm'],[1080,'6pm'],[1440,'12am']].forEach(function(a){s+='<text x="'+X(a[0])+'" y="'+(H-8)+'" text-anchor="middle">'+a[1]+'</text>'});
  var start=new Date(viewDate.getFullYear(),viewDate.getMonth(),viewDate.getDate());
  var cur=(viewDate-start)/60000, cx=X(clamp(cur,0,1440)), cy=Y(sunPosition(viewDate).elevation);
  s+='<line x1="'+cx+'" x2="'+cx+'" y1="'+T+'" y2="'+(T+ph)+'" stroke="#aebf91" stroke-dasharray="3 3"/><circle cx="'+cx+'" cy="'+cy+'" r="5" fill="#d79971"/>';
  $('sunChart').innerHTML=s+'</svg>';
  var dl=info.rise&&info.set?info.set-info.rise:null; if(dl!==null&&dl<0)dl+=864e5;
  $('split').innerHTML=
    row('Sunrise',info.rise?fmt(info.rise):'–')+row('Sunset',info.set?fmt(info.set):'–')+
    row('Daylight',dl?Math.floor(dl/36e5)+' h '+Math.round(dl%36e5/6e4)+' min':'–');
}
function row(a,b){return '<div class="split-row"><span>'+a+'</span><b>'+b+'</b></div>'}

function tick(){
  var d=live?new Date():(function(){var x=new Date();x.setHours(0,previewMins,0,0);return x})();
  viewDate=d;
  var s=(live&&haSun)?haSun:sunPosition(d);
  render(s.elevation,s.rising);
  $('clock').textContent=fmt(new Date());
  if(live){$('scrub').value=d.getHours()*60+d.getMinutes()}
  $('scrubVal').textContent=fmt(d);
  $('scrub').setAttribute('aria-valuetext',fmt(d));
  $('live').textContent=live?'Live':'Return to live';
  $('caption').textContent=live?'Today':'Preview · '+fmt(d);
}
/* Hook for the Home Assistant stage: pass the sun.sun state object */
window.setSunFromHA=function(st){haSun={elevation:Number(st.attributes.elevation),rising:!!st.attributes.rising};tick()};

$('scrub').addEventListener('input',function(e){live=false;previewMins=Number(e.target.value);$('live').setAttribute('aria-pressed','false');tick()});
$('live').addEventListener('click',function(){live=true;$('live').setAttribute('aria-pressed','true');tick()});
$('lights').addEventListener('click',function(){
  lightsOn=!lightsOn;this.setAttribute('aria-pressed',String(lightsOn));
  tick();
});


/* ================= Home Assistant ================= */
var STORE_CONN='orbit.conn', STORE_LAYOUT='orbit.layout', DATA_KEY='orbit_dashboard';
var DOMAINS=['light','switch','fan','binary_sensor','lock','cover'];
var dom=function(id){return id.split('.')[0]};
var nameOf=function(id){var st=HA.states[id];return (st&&st.attributes&&st.attributes.friendly_name)||id};
function lsGet(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

function setStatus(badge,msg,isErr){
  $('mode-badge').textContent=badge==='CONNECTED'?'Connected':badge==='NOT CONNECTED'?'Connect Home Assistant ↗':badge;
  $('mode-badge').classList.toggle('online',badge==='CONNECTED');
  var m=$('connMsg');m.textContent=msg||'';m.className=isErr?'err':'';
}
function haSend(msg){
  return new Promise(function(res){msg.id=HA.id++;HA.pending[msg.id]=res;HA.ws.send(JSON.stringify(msg))});
}
function haCall(msg){
  return haSend(msg).then(function(r){if(!r.success)throw new Error((r.error&&r.error.message)||'Request failed');return r.result});
}
function haSubscribe(msg,cb){
  return new Promise(function(res,rej){
    msg.id=HA.id++;var id=msg.id;HA.subs[id]=cb;
    HA.pending[id]=function(r){
      if(r.success)res(function(){delete HA.subs[id];if(HA.on)HA.ws.send(JSON.stringify({id:HA.id++,type:'unsubscribe_events',subscription:id}))});
      else{delete HA.subs[id];rej(new Error((r.error&&r.error.message)||'Request failed'))}
    };
    HA.ws.send(JSON.stringify(msg));
  });
}
function resetReadings(){
  HA.on=false; HA.states={}; haSun=null;
  editing=false; $('stage').classList.remove('editing'); $('editHint').hidden=true;
  $('edit').textContent='Edit layout'; $('edit').setAttribute('aria-pressed','false');
  $('edit').hidden=true; $('lights').hidden=false; $('devCard').hidden=true;
  camStop(); renderDevices(); countLights(); showOutside(); renderAir(); renderCams(); tick();
  window.HouseApp.onDisconnected.forEach(function(f){f()});
}
function haConnect(url,token){
  clearTimeout(HA.retry);HA.manual=false;
  if(HA.ws){if(HA.on)resetReadings();HA.ws.onmessage=null;HA.ws.onclose=null;try{HA.ws.close()}catch(e){}}
  setStatus('CONNECTING…','Connecting…');
  var ws;
  try{ws=new WebSocket(url.replace(/^http/,'ws').replace(/\/+$/,'')+'/api/websocket')}
  catch(e){setStatus('NOT CONNECTED','That address doesn’t look right.',true);return}
  HA.ws=ws;
  ws.onmessage=function(ev){
    var m=JSON.parse(ev.data);
    if(m.type==='event'&&HA.subs[m.id]){HA.subs[m.id](m.event);return}
    if(m.type==='auth_required')Promise.resolve(typeof token==='function'?token():token).then(function(t){ws.send(JSON.stringify({type:'auth',access_token:t}))});
    else if(m.type==='auth_invalid'){HA.manual=true;setStatus('AUTH FAILED','Home Assistant rejected the token. Create a new one and try again.',true);ws.close()}
    else if(m.type==='auth_ok')onAuthed(url,token);
    else if(m.type==='result'&&HA.pending[m.id]){HA.pending[m.id](m);delete HA.pending[m.id]}
    else if(m.type==='event'&&m.event&&m.event.event_type==='state_changed'){
      var d=m.event.data;if(d.new_state)HA.states[d.entity_id]=d.new_state;else delete HA.states[d.entity_id];
      onStateChanged(d.entity_id);
    }
  };
  ws.onclose=function(){
    resetReadings();
    if(HA.manual)return;
    setStatus('RECONNECTING…','Connection lost. Retrying…',true);
    HA.retry=setTimeout(function(){haConnect(url,token)},5000);
    renderDevices();tick();
  };
  ws.onerror=function(){if(!HA.on)setStatus('NOT CONNECTED','Couldn’t reach '+url+'. Check the address and that Home Assistant is running.',true)};
}
function onAuthed(url,token){
  HA.on=true;HA.url=url;HA.token=token;
  $('haToken').value='';
  setStatus('CONNECTED',typeof token==='function'?'Connected with your Home Assistant login.':'Connected.');
  $('discBtn').hidden=false;$('connBtn').textContent='Reconnect';$('edit').hidden=false;$('lights').hidden=true;$('devCard').hidden=false;
  Promise.all([
    haSend({type:'get_states'}),
    haSend({type:'frontend/get_user_data',key:DATA_KEY}),
    haSend({type:'subscribe_events',event_type:'state_changed'}),
    haSend({type:'config/entity_registry/list'}),haSend({type:'get_config'})
  ]).then(function(r){
    const geo=r[4]?.result;
    if(Number.isFinite(geo?.latitude)&&Number.isFinite(geo?.longitude)){
      C.lat=geo.latitude;C.lon=geo.longitude;dayCache={};
      $('eyebrow').textContent='HOME ASSISTANT';
    }
    HA.registry=(r[3]&&r[3].success&&r[3].result)||[];
    HA.states={};(r[0].result||[]).forEach(function(st){HA.states[st.entity_id]=st});
    var saved=r[1].success&&r[1].result&&r[1].result.value;
    if(saved&&saved.devices)layout=saved;else{var l=lsGet(STORE_LAYOUT);if(l&&l.devices){layout=l;saveLayout()}}
    $('connMsg').textContent=(typeof token==='function'?'Connected with your Home Assistant login':'Connected')+' · '+Object.keys(HA.states).length+' entities.';
    buildPicker();renderDevices();renderAir();renderCams();applySun();tick();
    window.HouseApp.onConnected.forEach(function(f){f()});
  });
}
function saveLayout(){
  lsSet(STORE_LAYOUT,layout);
  if(HA.on)haSend({type:'frontend/set_user_data',key:DATA_KEY,value:layout});
}
function onStateChanged(id){
  if(id==='sun.sun')applySun();
  refreshDevice(id);
  var d=dom(id);
  if(d==='light'){countLights();tickSoon()}
  if(id===outsideSource()||d==='weather'||id===layout.outside)showOutside();
  if(HA.airIds.indexOf(id)>-1)renderAir();
  if(id==='sun.sun')tickSoon();
  window.HouseApp.onState.forEach(function(f){f(id)});
}
var tt=null;function tickSoon(){clearTimeout(tt);tt=setTimeout(tick,300)}
function applySun(){var st=HA.states['sun.sun'];if(st)haSun={elevation:Number(st.attributes.elevation),rising:!!st.attributes.rising};else haSun=null}
function countLights(){
  var on=0,all=0;Object.keys(HA.states).forEach(function(id){
    if(dom(id)==='light'){all++;if(HA.states[id].state==='on')on++}});
  HA.lightsOn=on;
  $('lightsReading').textContent=HA.on?on:'–';
  $('lightsNote').textContent=HA.on?'of '+all+' lights.':'Connect to view ↗';
}
var CONDITIONS={'clear-night':'Clear night','cloudy':'Cloudy','exceptional':'Unusual weather','fog':'Foggy','hail':'Hail','lightning':'Thunderstorms','lightning-rainy':'Thunderstorms and rain','partlycloudy':'Partly cloudy','pouring':'Heavy rain','rainy':'Rain','snowy':'Snow','snowy-rainy':'Sleet','sunny':'Sunny','windy':'Windy','windy-variant':'Windy and cloudy'};
function outsideSource(){
  if(layout.outside&&HA.states[layout.outside])return layout.outside;
  var ids=Object.keys(HA.states).filter(function(id){return dom(id)==='weather'}).sort();
  return ids.indexOf('weather.home')>-1?'weather.home':(ids[0]||'');
}
function showOutside(){
  var id=outsideSource(),st=id&&HA.states[id],v=NaN,unit='',note='';
  if(st&&dom(id)==='weather'){
    v=parseFloat(st.attributes.temperature);unit=st.attributes.temperature_unit||'°C';
    var hum=st.attributes.humidity;
    note=[CONDITIONS[st.state]||'',hum!=null?Math.round(hum)+'% humidity':''].filter(Boolean).join(' · ')||'Local weather.';
  }else if(st){v=parseFloat(st.state);unit=st.attributes.unit_of_measurement;note=nameOf(id)+'.'}
  if(st&&!isNaN(v)){
    if(unit==='°F')v=(v-32)*5/9;
    $('outReading').textContent=v.toFixed(1);$('outNote').textContent=note;
  }else{
    $('outReading').textContent='–';
    $('outNote').textContent=HA.on?(id?'No reading right now.':'Add a weather integration, or pick a sensor in Connect.'):'Connect to view ↗';
  }
}

/* ---- Devices on the house ---- */
function stateClass(id){
  var st=HA.states[id];if(!st||st.state==='unavailable'||st.state==='unknown')return 'unavail';
  var d=dom(id),v=st.state;
  if(d==='light'||d==='switch'||d==='fan')return v==='on'?'on':'';
  if(d==='lock')return v==='unlocked'?'alert':'';
  if(d==='cover')return v==='open'?'alert':'';
  return v==='on'?'alert':'';
}
function glowFor(id){
  var st=HA.states[id];if(dom(id)!=='light'||!st||st.state!=='on')return 0;
  var b=st.attributes&&st.attributes.brightness;return b?0.35+0.65*b/255:1;
}
function renderDevices(){
  var box=$('devices'),gl=$('glows');box.textContent='';gl.textContent='';
  if(!HA.on)return;
  Object.keys(layout.devices).forEach(function(id){
    if(!HA.states[id])return;
    var p=layout.devices[id];
    var g=document.createElement('div');g.className='glow';g.dataset.id=id;placeAt(g,p);gl.appendChild(g);
    var b=document.createElement('button');b.type='button';b.dataset.id=id;placeAt(b,p);
    var tip=document.createElement('span');tip.className='tip';b.appendChild(tip);
    b.addEventListener('click',function(){
      if(editing)return;
      var was=b.classList.contains('show');
      document.querySelectorAll('#devices .dot.show').forEach(function(x){x.classList.remove('show')});
      if(!was){b.classList.add('show');clearTimeout(b._t);b._t=setTimeout(function(){b.classList.remove('show')},3500)}
    });
    box.appendChild(b);bindDrag(b);refreshDevice(id);
  });
}
function placeAt(el,p){el.style.left=p.x+'%';el.style.top=p.y+'%'}
function refreshDevice(id){
  var b=document.querySelector('#devices [data-id="'+id+'"]'),g=document.querySelector('#glows [data-id="'+id+'"]');
  if(!b)return;
  var st=HA.states[id],cls=stateClass(id);
  b.className='dot '+cls+(b.classList.contains('show')?' show':'');
  var human=st?(st.state==='on'?'on':st.state):'unknown';
  b.firstChild.textContent=nameOf(id)+' · '+human;
  b.setAttribute('aria-label',nameOf(id)+', '+human);
  if(g){var k=glowFor(id);g.style.display=k?'block':'none';g.style.opacity=k}
}
function bindDrag(b){
  var id=b.dataset.id,dragging=false;
  b.addEventListener('pointerdown',function(e){
    if(!editing)return;dragging=true;b.setPointerCapture(e.pointerId);e.preventDefault();
  });
  b.addEventListener('pointermove',function(e){
    if(!dragging)return;
    var r=$('stage').getBoundingClientRect();
    var x=clamp((e.clientX-r.left)/r.width*100,0,100),y=clamp((e.clientY-r.top)/r.height*100,0,100);
    layout.devices[id]={x:+x.toFixed(2),y:+y.toFixed(2)};
    placeAt(b,layout.devices[id]);var g=document.querySelector('#glows [data-id="'+id+'"]');if(g)placeAt(g,layout.devices[id]);
  });
  var end=function(){if(dragging){dragging=false;saveLayout()}};
  b.addEventListener('pointerup',end);b.addEventListener('pointercancel',end);
  b.addEventListener('keydown',function(e){
    if(!editing)return;var d={ArrowLeft:[-.5,0],ArrowRight:[.5,0],ArrowUp:[0,-.5],ArrowDown:[0,.5]}[e.key];
    if(!d)return;e.preventDefault();var p=layout.devices[id];
    p.x=+clamp(p.x+d[0],0,100).toFixed(2);p.y=+clamp(p.y+d[1],0,100).toFixed(2);
    placeAt(b,p);var g=document.querySelector('#glows [data-id="'+id+'"]');if(g)placeAt(g,p);saveLayout();
  });
}
$('edit').addEventListener('click',function(){
  editing=!editing;this.setAttribute('aria-pressed',String(editing));
  this.textContent=editing?'Done editing':'Edit layout';$('stage').classList.toggle('editing',editing);$('editHint').hidden=!editing;
});


/* ---- Air purifier ---- */
function numState(id){var st=HA.states[id],v=st?parseFloat(st.state):NaN;return isNaN(v)?null:v}
function unitOf(id){var st=HA.states[id];return (st&&st.attributes&&st.attributes.unit_of_measurement)||''}
function airRelated(fanId){
  var reg=HA.registry.filter(function(e){return e.entity_id===fanId})[0], out=[];
  if(reg&&reg.device_id){
    HA.registry.forEach(function(e){if(e.device_id===reg.device_id&&e.entity_id!==fanId&&HA.states[e.entity_id])out.push(e.entity_id)});
  }
  if(!out.length){  // no registry access: fall back to matching the entity name prefix
    var slug=fanId.split('.')[1];
    Object.keys(HA.states).forEach(function(id){if(id!==fanId&&id.indexOf('.'+slug+'_')>0)out.push(id)});
  }
  return out;
}
function bandFor(v){
  return v<=12?['Good','band-good']:v<=35?['Fair','band-fair']:v<=55?['Poor','band-poor']:['Very poor','band-bad'];
}
function addRow(box,label,value){
  var r=document.createElement('div');r.className='split-row';
  var a=document.createElement('span');a.textContent=label;var b=document.createElement('b');b.textContent=value;
  r.appendChild(a);r.appendChild(b);box.appendChild(r);
}
function fmtVal(id){
  var st=HA.states[id];if(!st||st.state==='unavailable'||st.state==='unknown')return '–';
  var v=parseFloat(st.state),u=unitOf(id);
  if(isNaN(v))return st.state;
  if(u==='°F'){v=(v-32)*5/9;u='°C'}
  return (Math.abs(v)>=100?Math.round(v):Math.round(v*10)/10)+(u?' '+u:'');
}
function renderAir(){
  var card=$('airCard'),fan=HA.on&&layout.air&&HA.states[layout.air];
  if(!fan){card.hidden=true;HA.airIds=[];return}
  var ids=airRelated(layout.air);HA.airIds=ids.concat([layout.air]);
  var fname=nameOf(layout.air);card.hidden=false;
  $('airTitle').textContent=fname;
  var a=fan.attributes||{},bits=[];
  bits.push(fan.state==='on'?'On':fan.state==='off'?'Off':fan.state);
  if(fan.state==='on'){
    if(a.preset_mode)bits.push(String(a.preset_mode).replace(/_/g,' '));
    else if(a.percentage!=null)bits.push(a.percentage+'% speed');
  }
  $('airSub').textContent=bits.join(' · ');
  var pm=null,allergen=null,tvoc=null,hum=null,temp=null,filters=[],other=[];
  ids.forEach(function(id){
    var d=dom(id);if(d!=='sensor')return;
    var st=HA.states[id],dc=st.attributes&&st.attributes.device_class,k=id.toLowerCase();
    if(/filter/.test(k))filters.push(id);
    else if(dc==='pm25'||/pm2_?5/.test(k))pm=pm||id;
    else if(/allergen/.test(k))allergen=allergen||id;
    else if(/tvoc|volatile|gas/.test(k))tvoc=tvoc||id;
    else if(dc==='humidity')hum=hum||id;
    else if(dc==='temperature')temp=temp||id;
    else other.push(id);
  });
  var pv=pm?numState(pm):null;
  $('airPm').innerHTML='';
  var big=document.createElement('span');big.textContent=pv===null?'–':String(Math.round(pv));$('airPm').appendChild(big);
  var sm=document.createElement('small');sm.textContent='µg/m³';$('airPm').appendChild(sm);
  var bandEl=$('airBand');
  if(pv===null){bandEl.textContent=pm?'No reading right now.':'No PM2.5 sensor found.';bandEl.className=''}
  else{var b=bandFor(pv);bandEl.textContent=b[0]+' air quality';bandEl.className=b[1]}
  var box=$('airReadings');box.textContent='';
  if(allergen)addRow(box,'Allergen index',fmtVal(allergen));
  if(tvoc)addRow(box,'Gases (TVOC)',fmtVal(tvoc));
  if(hum)addRow(box,'Humidity',fmtVal(hum));
  if(temp)addRow(box,'Temperature',fmtVal(temp));
  other.slice(0,8).forEach(function(id){addRow(box,shortName(id,fname),fmtVal(id))});
  var fb=$('airFilters');fb.textContent='';
  if(filters.length){
    var h=document.createElement('div');h.className='fhead';h.textContent='FILTERS';fb.appendChild(h);
    filters.forEach(function(id){
      var st=HA.states[id],v=numState(id),u=unitOf(id),row=document.createElement('div');row.className='frow';
      var top=document.createElement('div');top.className='top';
      var n=document.createElement('span');n.textContent=shortName(id,fname);
      var val=document.createElement('b'),txt='–';
      if(v!==null){txt=(u==='h'&&v>=48)?'about '+Math.round(v/24)+' days left':v+(u?' '+u:'')+' left'}
      else if(st&&st.state&&st.state!=='unavailable')txt=st.state;
      val.textContent=txt;top.appendChild(n);top.appendChild(val);row.appendChild(top);
      var total=parseFloat(st&&st.attributes&&(st.attributes.total_time||st.attributes.total));
      if(v!==null&&total>0){var bar=document.createElement('div');bar.className='fbar';var i=document.createElement('i');i.style.width=clamp(v/total*100,0,100)+'%';bar.appendChild(i);row.appendChild(bar)}
      fb.appendChild(row);
    });
  }
}
function shortName(id,prefix){
  var n=nameOf(id);if(n.toLowerCase().indexOf(prefix.toLowerCase())===0)n=n.slice(prefix.length).trim();
  return n?n.charAt(0).toUpperCase()+n.slice(1):nameOf(id);
}

/* ---- Setup: connection form and device picker ---- */
function buildPicker(){
  var sel=$('outSel');sel.textContent='';
  var auto=document.createElement('option');auto.value='';auto.textContent='Automatic (local weather)';sel.appendChild(auto);
  var addGroup=function(label,ids){if(!ids.length)return;var g=document.createElement('optgroup');g.label=label;
    ids.forEach(function(id){var o=document.createElement('option');o.value=id;o.textContent=nameOf(id);g.appendChild(o)});sel.appendChild(g)};
  var allIds=Object.keys(HA.states);
  addGroup('Local weather',allIds.filter(function(id){return dom(id)==='weather'}).sort());
  addGroup('Temperature sensors',allIds.filter(function(id){var st=HA.states[id];return dom(id)==='sensor'&&st.attributes&&st.attributes.device_class==='temperature'}).sort());
  sel.value=layout.outside||'';
  var as=$('airSel');as.textContent='';var an=document.createElement('option');an.value='';an.textContent='None';as.appendChild(an);
  var fans=Object.keys(HA.states).filter(function(id){return dom(id)==='fan'}).sort();
  fans.forEach(function(id){var o=document.createElement('option');o.value=id;o.textContent=nameOf(id);as.appendChild(o)});
  if(!layout.air&&fans.length===1){layout.air=fans[0];saveLayout()}
  as.value=layout.air||'';
  renderPickerList();buildCamPicker();showOutside();countLights();
}
function renderPickerList(){
  var q=$('devSearch').value.trim().toLowerCase(),list=$('devList');list.textContent='';
  DOMAINS.forEach(function(d){
    var ids=Object.keys(HA.states).filter(function(id){
      return dom(id)===d&&(!q||nameOf(id).toLowerCase().indexOf(q)>-1||id.indexOf(q)>-1)}).sort(function(a,b){return nameOf(a).localeCompare(nameOf(b))}).slice(0,200);
    if(!ids.length)return;
    var h=document.createElement('div');h.className='dgroup';h.textContent=d.replace('_',' ').toUpperCase();list.appendChild(h);
    ids.forEach(function(id){
      var row=document.createElement('label');row.className='dev';
      var cb=document.createElement('input');cb.type='checkbox';cb.checked=!!layout.devices[id];
      cb.addEventListener('change',function(){
        if(cb.checked){var n=Object.keys(layout.devices).length;layout.devices[id]={x:+(45+(n%6)*2).toFixed(1),y:+(45+(n%6)*2).toFixed(1)}}
        else delete layout.devices[id];
        saveLayout();renderDevices();
      });
      var t=document.createElement('span');t.textContent=nameOf(id);var sm=document.createElement('small');sm.textContent=id;t.appendChild(sm);
      row.appendChild(cb);row.appendChild(t);list.appendChild(row);
    });
  });
}
$('devSearch').addEventListener('input',renderPickerList);
$('airSel').addEventListener('change',function(){layout.air=this.value;saveLayout();renderAir()});
$('outSel').addEventListener('change',function(){layout.outside=this.value;saveLayout();showOutside()});
$('connForm').addEventListener('submit',function(e){
  e.preventDefault();
  var url;
  try{var u=new URL($('haUrl').value.trim());if(!/^https?:$/.test(u.protocol))throw 0;url=u.origin}
  catch(err){setStatus('NOT CONNECTED','That address doesn’t look right. Try https://ha.example.com',true);return}
  $('haUrl').value=url;
  haConnect(url,$('haToken').value.trim());
});
$('discBtn').addEventListener('click',function(){
  HA.manual=true;clearTimeout(HA.retry);if(HA.ws)HA.ws.close();
  try{localStorage.removeItem(STORE_CONN)}catch(e){}
  HA.on=false;HA.token=null;haSun=null;HA.states={};$('haToken').value='';$('discBtn').hidden=true;$('connBtn').textContent='Connect';
  $('edit').hidden=true;$('lights').hidden=false;$('devCard').hidden=true;
  editing=false;$('stage').classList.remove('editing');$('editHint').hidden=true;
  camStop();renderDevices();countLights();showOutside();renderAir();renderCams();setStatus('NOT CONNECTED','Disconnected.');tick();
});
window.HouseApp={config:C,show:show,openCamera:function(id){if(HA.on&&HA.states[id]){show('cameras');camStart(id)}},ha:HA,haCall:haCall,lsGet:lsGet,lsSet:lsSet,onConnected:[],onState:[],onDisconnected:[],onShow:[]};
/* When this page is shown inside Home Assistant (sidebar panel), borrow its login so no token is needed */
function embeddedAuth(){
  try{
    if(window.parent===window)return null;
    var root=window.parent.document.querySelector('home-assistant'),auth=root&&root.hass&&root.hass.auth;
    if(auth&&auth.data&&auth.data.access_token)return auth;
  }catch(e){}
  return null;
}
function freshToken(auth){
  return function(){
    try{if(auth.expired)return auth.refreshAccessToken().then(function(){return auth.accessToken})}catch(e){}
    return auth.accessToken;
  };
}
window.HouseApp.getToken=function(){
  var t=HA.token;return Promise.resolve(typeof t==='function'?t():t);
};
(function init(){
  var emb=embeddedAuth();
  if(emb){$('haUrl').value=window.location.origin;haConnect(window.location.origin,freshToken(emb));return}
  $('haUrl').value=C.haUrl||(/^https?:$/.test(location.protocol)?location.origin:'');
})();

/* Views */
function show(v){
  document.body.dataset.view=v;
  $('title').textContent=v==='house'?C.title:document.querySelector('nav [data-view="'+v+'"] span').textContent;
  window.scrollTo(0,0);
  if(window.HouseApp.onShow)window.HouseApp.onShow.forEach(function(f){f(v)});
  if(v!=='cameras'&&cam.id)camStop();
  document.querySelectorAll('.view').forEach(function(s){s.hidden=s.id!==v});
  document.querySelectorAll('nav button').forEach(function(b){
    if(b.dataset.view===v)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}
document.querySelectorAll('nav button').forEach(function(b){b.addEventListener('click',function(){show(b.dataset.view)})});


/* ================= Cameras ================= */
var cam={id:null,pc:null,unsub:null,timer:null,idle:null,gen:0};
var camIds=function(){return (layout.cameras||[]).filter(function(id){return HA.states[id]})};

function camMsg(text){var m=$('viewerMsg');m.textContent=text||'';m.hidden=!text}
function camMarkPressed(){
  document.querySelectorAll('#camList .cam').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.id===cam.id))});
}
function camStop(message){
  cam.gen++;clearTimeout(cam.timer);clearTimeout(cam.idle);
  if(cam.unsub){try{cam.unsub()}catch(e){}cam.unsub=null}
  if(cam.pc){cam.pc.ontrack=null;cam.pc.onicecandidate=null;cam.pc.oniceconnectionstatechange=null;try{cam.pc.close()}catch(e){}cam.pc=null}
  var v=$('camVideo');v.srcObject=null;v.hidden=true;
  var im=$('camImg');im.onerror=null;im.removeAttribute('src');im.hidden=true;
  cam.id=null;camMarkPressed();
  $('camStop').hidden=true;$('camSound').hidden=true;$('camFull').hidden=true;$('camName').textContent='';
  camMsg(message||(camIds().length?'Choose a camera.':(HA.on?'No cameras selected. Pick some in Connect.':'Connect Home Assistant to see your cameras.')));
}
function camStart(id){
  camStop();cam.id=id;var gen=cam.gen;camMarkPressed();
  $('camName').textContent=nameOf(id);$('camStop').hidden=false;$('camFull').hidden=false;
  camMsg('Starting… battery cameras can take up to 20 seconds to wake.');
  cam.idle=setTimeout(function(){camStop('Stopped to save battery. Choose a camera to watch again.')},(C.cameraMinutes||5)*60000);
  startWebRtc(id,gen).catch(function(){
    if(gen!==cam.gen)return;
    startMjpeg(id,gen);
  });
}
function startWebRtc(id,gen){
  return new Promise(function(resolve,reject){
    if(typeof RTCPeerConnection==='undefined')return reject(new Error('WebRTC not supported'));
    var done=false,fail=function(e){if(done)return;done=true;clearTimeout(cam.timer);reject(e)};
    haCall({type:'camera/webrtc/get_client_config',entity_id:id}).then(function(cfg){
      if(gen!==cam.gen)return;
      var pc=new RTCPeerConnection(cfg.configuration);cam.pc=pc;
      var sessionId=null,queue=[],remote=new MediaStream();
      if(cfg.dataChannel)pc.createDataChannel(cfg.dataChannel);
      cam.timer=setTimeout(function(){fail(new Error('Timed out'))},30000);
      pc.ontrack=function(ev){
        remote.addTrack(ev.track);var v=$('camVideo');v.srcObject=remote;v.hidden=false;$('camSound').hidden=false;$('camImg').hidden=true;
        var p=v.play();if(p&&p.catch)p.catch(function(){});
      };
      pc.onicecandidate=function(ev){
        if(!ev.candidate||!ev.candidate.candidate)return;
        if(sessionId)haCall({type:'camera/webrtc/candidate',entity_id:id,session_id:sessionId,candidate:ev.candidate.toJSON()}).catch(function(){});
        else queue.push(ev.candidate);
      };
      pc.oniceconnectionstatechange=function(){
        var st=pc.iceConnectionState;
        if((st==='connected'||st==='completed')&&!done){done=true;clearTimeout(cam.timer);camMsg('');resolve()}
        else if(st==='failed')fail(new Error('Connection failed'));
      };
      pc.addTransceiver('audio',{direction:'recvonly'});
      pc.addTransceiver('video',{direction:'recvonly'});
      return pc.createOffer({offerToReceiveAudio:true,offerToReceiveVideo:true}).then(function(offer){
        return pc.setLocalDescription(offer).then(function(){return offer});
      }).then(function(offer){
        if(gen!==cam.gen)return;
        var cand='';while(queue.length){cand+='a='+queue.pop().candidate+'\r\n'}
        return haSubscribe({type:'camera/webrtc/offer',entity_id:id,offer:offer.sdp+cand},function(ev){
          if(gen!==cam.gen)return;
          if(ev.type==='session'){
            sessionId=ev.session_id;
            queue.forEach(function(c){haCall({type:'camera/webrtc/candidate',entity_id:id,session_id:sessionId,candidate:c.toJSON()}).catch(function(){})});queue=[];
          }else if(ev.type==='answer'){
            pc.setRemoteDescription({type:'answer',sdp:ev.answer}).catch(fail);
          }else if(ev.type==='candidate'){
            var c=ev.candidate,init=(c.sdpMid||c.sdpMLineIndex!=null)?c:{candidate:c.candidate,sdpMid:'0'};
            pc.addIceCandidate(init).catch(function(){});
          }else if(ev.type==='error'){fail(new Error(ev.message||'Stream error'))}
        }).then(function(unsub){if(gen!==cam.gen){unsub();return}cam.unsub=unsub});
      });
    }).catch(fail);
  });
}
function startMjpeg(id,gen){
  camMsg('Fast video isn’t available for this camera, so a basic stream is being used.');
  haCall({type:'auth/sign_path',path:'/api/camera_proxy_stream/'+id,expires:300}).then(function(r){
    if(gen!==cam.gen)return;
    var im=$('camImg');
    im.onerror=function(){if(gen===cam.gen)camMsg('This camera didn’t respond. Battery cameras sometimes need another try.')};
    im.onload=function(){if(gen===cam.gen)camMsg('')};
    im.src=HA.url+r.path;im.hidden=false;
  }).catch(function(){if(gen===cam.gen)camMsg('Couldn’t start this camera.')});
}
function renderCams(){
  var list=$('camList');list.textContent='';
  camIds().forEach(function(id){
    var b=document.createElement('button');b.type='button';b.className='cam';b.dataset.id=id;
    b.setAttribute('aria-pressed',String(id===cam.id));
    var t=document.createElement('span');t.textContent=nameOf(id);
    var sm=document.createElement('small');sm.textContent=id;t.appendChild(sm);
    var ar=document.createElement('span');ar.setAttribute('aria-hidden','true');ar.textContent='▶';
    b.appendChild(t);b.appendChild(ar);
    b.addEventListener('click',function(){camStart(id)});
    list.appendChild(b);
  });
  $('camCount').textContent=HA.on?camIds().length:'–';
  $('camNote').textContent=HA.on?(camIds().length?'on the Cameras page.':'Pick cameras in Connect.'):'Connect to view ↗';
  if(!cam.id)camStop();
}
function buildCamPicker(){
  var box=$('camPick');box.textContent='';
  var ids=Object.keys(HA.states).filter(function(id){return dom(id)==='camera'}).sort(function(a,b){return nameOf(a).localeCompare(nameOf(b))});
  $('camCard').hidden=!HA.on;
  if(!layout.cameras&&ids.length){layout.cameras=ids.filter(function(id){return !/snapshot/i.test(id+nameOf(id))});saveLayout()}
  if(!ids.length){var p=document.createElement('p');p.className='note';p.textContent='No cameras found in Home Assistant yet. Add a camera integration first.';box.appendChild(p);return}
  ids.forEach(function(id){
    var row=document.createElement('label');row.className='dev';
    var cb=document.createElement('input');cb.type='checkbox';cb.checked=(layout.cameras||[]).indexOf(id)>-1;
    cb.addEventListener('change',function(){
      var cur=layout.cameras||[];
      layout.cameras=cb.checked?cur.concat([id]):cur.filter(function(x){return x!==id});
      if(!cb.checked&&cam.id===id)camStop();
      saveLayout();renderCams();
    });
    var t=document.createElement('span');t.textContent=nameOf(id);var sm=document.createElement('small');sm.textContent=id;t.appendChild(sm);
    row.appendChild(cb);row.appendChild(t);box.appendChild(row);
  });
}
$('camStop').addEventListener('click',function(){camStop()});
$('camFull').addEventListener('click',function(){
  var box=$('viewer'),v=$('camVideo');
  if(box.requestFullscreen)box.requestFullscreen().catch(function(){});
  else if(v.webkitEnterFullscreen&&!v.hidden)v.webkitEnterFullscreen();
});
$('camSound').addEventListener('click',function(){var v=$('camVideo');v.muted=!v.muted;this.textContent=v.muted?'Sound off':'Sound on'});
document.addEventListener('visibilitychange',function(){if(document.hidden&&cam.id)camStop('Stopped to save battery. Choose a camera to watch again.')});

$('brand').firstChild.nodeValue=C.brand;$('brandSub').textContent=C.brandSub;
if(C.title)$('title').textContent=C.title;
$('mode-badge').onclick=function(){show('connect')};
document.querySelectorAll('.stat').forEach(function(card){
  var action=document.createElement('button');
  action.className='statAction';
  action.setAttribute('aria-label',card.querySelector('.label').textContent+' details');
  action.onclick=function(){
    if(card.classList.contains('sun')){ $('scrub').focus(); return }
    show(HA.on&&card.classList.contains('cams')?'cameras':'connect');
  };
  card.appendChild(action);
});
renderCams();
tick();setInterval(function(){tick()},30000);
})();
