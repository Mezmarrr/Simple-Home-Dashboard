(function(){
'use strict';
var App=window.HouseApp;if(!App)return;
var $=function(id){return document.getElementById(id)};
var KEY='orbit_solar',LSKEY='orbit.solar';
var cfg={power:'',energy:'',maxKw:0};
var S=Object.assign({refreshMinutes:5,fromHour:5,toHour:19},(App.config&&App.config.solar)||{});
var shown=null,wasIn=false,peakW=0,peak=null;
var POWER_UNITS={W:1,kW:1000,MW:1e6},ENERGY_UNITS={Wh:0.001,kWh:1,MWh:1000};
function ha(){return App.ha}
function loc(){return (App.config&&App.config.locale)||undefined}
function fmtTime(d){return d.toLocaleTimeString(loc(),{hour:'numeric',minute:'2-digit'})}
function st(id){return id?ha().states[id]:null}
function unitOf(s){return (s&&s.attributes&&s.attributes.unit_of_measurement)||''}
function name(id){var s=st(id);return (s&&s.attributes&&s.attributes.friendly_name)||id}
function el(tag,text){var e=document.createElement(tag);e.textContent=text;return e}

/* ---------- readings ---------- */
function watts(){
  var s=st(cfg.power);
  if(!s || s.state==null || !String(s.state).trim())return null;
  var unit=unitOf(s),f=unit?POWER_UNITS[unit]:1;
  var w=Number(s.state)*f;
  return Number.isFinite(w)?w:null;
}
function updateFlow(w){
  var flow=$('pvFlow');
  var active=ha().on && w>0;
  flow.toggleAttribute('hidden',!active);
  if(!active)return;
  var ratio=Math.min(1,w/((cfg.maxKw>0?cfg.maxKw:5)*1000));
  var duration=6-3.8*Math.sqrt(ratio);
  // Retain the current position when the inverter sends a new value.
  if(flow.getAnimations){
    flow.getAnimations({subtree:true}).forEach(function(anim){
      if(anim.animationName==='pvOrbit')anim.playbackRate=4/duration;
    });
  }else flow.style.setProperty('--orbit',duration.toFixed(2)+'s');
}
function kwhOf(id){
  var s=st(id);if(!s)return null;var v=parseFloat(s.state);if(isNaN(v))return null;
  var f=ENERGY_UNITS[unitOf(s)];return v*(f==null?1:f);
}
function setBig(box,n,u){box.textContent='';box.appendChild(document.createTextNode(n));if(u)box.appendChild(el('small',u))}

/* ---------- best reading today ---------- */
function dayKey(d){return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
function fmtPow(w){return w>=1000?(w/1000).toFixed(2)+' kW':Math.round(w)+' W'}
function notePeak(w,at){
  if(!(w>0))return;
  if(!peak||peak.day!==dayKey(new Date())||w>peak.w){if(dayKey(at)===dayKey(new Date()))peak={w:w,at:at,day:dayKey(at)}}
  renderPeak();
}
function renderPeak(){
  var box=$('solarPeak');
  if(!peak||peak.day!==dayKey(new Date())){box.textContent='';return}
  box.textContent='Best today '+fmtPow(peak.w)+' at '+fmtTime(peak.at);
}
function loadPeak(){
  var s=st(cfg.power);if(!cfg.power||!s)return;
  var f=POWER_UNITS[unitOf(s)];if(f==null)f=1;
  var start=new Date();start.setHours(0,0,0,0);
  App.haCall({type:'history/history_during_period',start_time:start.toISOString(),end_time:new Date().toISOString(),entity_ids:[cfg.power],include_start_time_state:false,significant_changes_only:false,minimal_response:true,no_attributes:true}).then(function(r){
    var rows=(r&&r[cfg.power])||[];
    rows.forEach(function(x){var v=parseFloat(x.s);if(isNaN(v))return;var t=x.lu||x.lc||x.last_updated;notePeak(v*f,t?new Date(typeof t==='number'?t*1000:t):new Date())});
  }).catch(function(){});
}

/* ---------- power (live) ---------- */
function renderPower(){
  var strip=$('solarStrip'),w=watts();
  updateFlow(w);
  strip.hidden=!ha().on;
  if(!ha().on)return;
  if(!cfg.power){setBig($('solarNow'),'–');$('solarPct').textContent=cfg.energy?'':'Choose your solar sensors in Connect.';$('solarBarWrap').hidden=true;strip.style.setProperty('--p',0);return}
  if(w===null){setBig($('solarNow'),'–');$('solarPct').textContent='Power reading unavailable';$('solarBarWrap').hidden=true;strip.style.setProperty('--p',0);return}
  if(w>=1000)setBig($('solarNow'),(w/1000).toFixed(2),'kW');else setBig($('solarNow'),w>0&&w<1?'<1':String(Math.round(w)),'W');
  w=Math.max(0,w);
  peakW=Math.max(peakW,w);notePeak(w,new Date());
  var max=cfg.maxKw>0?cfg.maxKw*1000:0;
  if(max){var p=Math.min(1,w/max);$('solarBar').style.width=(p*100).toFixed(1)+'%';$('solarBarWrap').hidden=false;
    $('solarPct').textContent=Math.round(p*100)+'% of '+cfg.maxKw+' kW';strip.style.setProperty('--p',p.toFixed(3))}
  else{$('solarBarWrap').hidden=true;$('solarPct').textContent='';strip.style.setProperty('--p',Math.min(1,w/Math.max(peakW,1000)).toFixed(3))}
}

/* ---------- energy today (refreshes on a schedule) ---------- */
function inWindow(d){var h=d.getHours()+d.getMinutes()/60;return h>=S.fromHour&&h<S.toHour}
function readEnergy(now){
  var s=st(cfg.energy),k=kwhOf(cfg.energy);
  shown={kwh:k,at:now,updated:s&&s.last_updated?new Date(s.last_updated):now};
  renderEnergy(now);loadPeak();
}
function renderEnergy(now){
  var box=$('solarEnergy'),note=$('solarNote');
  if(!ha().on){return}
  if(!cfg.energy){setBig(box,'–');note.textContent='';return}
  if(!shown||shown.kwh===null){setBig(box,'–');note.textContent='No reading yet.';return}
  var k=shown.kwh;setBig(box,k<10?k.toFixed(2):k.toFixed(1),'kWh');
  var hrs=function(h){return h===0?'12 am':h<12?h+' am':h===12?'12 pm':(h-12)+' pm'};
  note.textContent=inWindow(now)
    ?'Every '+S.refreshMinutes+' min, '+hrs(S.fromHour)+' to '+hrs(S.toHour)+' · updated '+fmtTime(shown.updated)
    :'Day total · refreshes again at '+hrs(S.fromHour);
}
function energyTick(now){
  now=now||new Date();var inw=inWindow(now);
  if(!ha().on||!cfg.energy){wasIn=inw;return}
  if(!shown)readEnergy(now);
  else if(inw&&now-shown.at>=S.refreshMinutes*60000)readEnergy(now);
  else if(!inw&&wasIn)readEnergy(now);      // one last reading as the window closes
  else renderEnergy(now);
  wasIn=inw;
}
window.HouseSolar={energyTick:energyTick,config:function(){return cfg}};
setInterval(function(){energyTick(new Date())},20000);

/* ---------- storage ---------- */
function save(){
  App.lsSet(LSKEY,cfg);
  if(ha().on)App.haCall({type:'frontend/set_user_data',key:KEY,value:cfg}).catch(function(){});
}
function load(){var l=App.lsGet(LSKEY);if(l&&typeof l==='object')cfg=Object.assign(cfg,l)}

/* ---------- finding the sensors ---------- */
var LIKELY=/solar|pv|pac|inverter|generat|etoday|e_today|yield/i,NOT=/grid|house|load|consum|import|export|battery|feed/i;
function candidates(units){
  var out=[];Object.keys(ha().states).forEach(function(id){
    if(id.indexOf('sensor.')!==0)return;var s=ha().states[id],u=unitOf(s);
    out.push({id:id,unit:u,match:units[u]!=null,score:(LIKELY.test(id+' '+name(id))?2:0)-(NOT.test(id+' '+name(id))?3:0)});
  });
  return out;
}
function best(units,wantToday){
  var c=candidates(units).filter(function(x){return x.match&&x.score>0});
  if(wantToday){var t=c.filter(function(x){return /today|daily|day|etoday|e_today/i.test(x.id+' '+name(x.id))});if(t.length)c=t}
  else c=c.filter(function(x){return !/today|daily|total|etotal|day/i.test(x.id+' '+name(x.id))});
  c.sort(function(a,b){return b.score-a.score||a.id.localeCompare(b.id)});
  return c[0]?c[0].id:'';
}
function fill(sel,units,current){
  sel.textContent='';var none=document.createElement('option');none.value='';none.textContent='None';sel.appendChild(none);
  var c=candidates(units),likely=c.filter(function(x){return x.match}),other=c.filter(function(x){return !x.match});
  var grp=function(label,list){if(!list.length)return;var g=document.createElement('optgroup');g.label=label;
    list.sort(function(a,b){return b.score-a.score||name(a.id).localeCompare(name(b.id))}).forEach(function(x){
      var o=document.createElement('option');o.value=x.id;o.textContent=name(x.id)+(x.unit?' ('+x.unit+')':'');g.appendChild(o)});sel.appendChild(g)};
  grp('Matching units',likely);grp('Other sensors',other);sel.value=current||'';
}
function buildPicker(){
  $('solarCard').hidden=!ha().on;if(!ha().on)return;
  fill($('solPower'),POWER_UNITS,cfg.power);fill($('solEnergy'),ENERGY_UNITS,cfg.energy);
  $('solMax').value=cfg.maxKw||'';
}
function autoDetect(){
  var changed=false;
  if(!cfg.power){var p=best(POWER_UNITS,false);if(p){cfg.power=p;changed=true}}
  if(!cfg.energy){var e=best(ENERGY_UNITS,true);if(e){cfg.energy=e;changed=true}}
  if(changed){save();$('solarDetected').hidden=false}
}
$('solPower').addEventListener('change',function(){cfg.power=this.value;peak=null;save();renderPower();loadPeak()});
$('solEnergy').addEventListener('change',function(){cfg.energy=this.value;shown=null;save();energyTick(new Date());renderPower()});
$('solMax').addEventListener('input',function(){cfg.maxKw=parseFloat(this.value)||0;save();renderPower()});

/* ---------- Home Assistant hooks ---------- */
App.onConnected.push(function(){
  var done=function(){autoDetect();buildPicker();shown=null;peak=null;wasIn=inWindow(new Date());renderPower();energyTick(new Date());loadPeak()};
  App.haCall({type:'frontend/get_user_data',key:KEY}).then(function(r){
    var v=r&&r.value;if(v&&typeof v==='object'){cfg=Object.assign(cfg,v);App.lsSet(LSKEY,cfg)}done();
  }).catch(done);
});
App.onDisconnected.push(function(){updateFlow(0);$('solarStrip').hidden=true;$('solarCard').hidden=true;shown=null});
App.onState.push(function(id){
  if(id===cfg.power)renderPower();
  // the energy figure is deliberately NOT redrawn here: it follows its own schedule
});
load();
})();
