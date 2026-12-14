(()=>{
'use strict';
const A=window.HouseApp,H=A.ha,$=k=>document.getElementById(k),key='orbit.mapping', cfg=A.lsGet(key)||{};
const state=k=>H.on&&H.states[k], value=k=>state(k)?.state, attr=k=>state(k)?.attributes||{}, name=k=>attr(k).friendly_name||k;
const el=(tag,text,cls)=>{let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function button(t,fn){let b=el('button',t);b.onclick=fn;return b}
const rooms=A.config.rooms;
const groups=['Weather','Energy','Servers','Cameras','Rooms'],fields=[
 ['weather','Weather','weather'],['alert','Weather alert','binary_sensor|sensor|alert'],['moon','Moon phase','sensor'],
 ['use','House consumption • power','sensor'],['gridIn','Grid import • power','sensor'],['gridOut','Grid export • power','sensor'],
 ['used','Consumption today • energy','sensor'],['bought','Import today • energy','sensor'],['sold','Export today • energy','sensor'],
 ['rate','Import cents / kWh','#'],['credit','Export cents / kWh','#'],['supply','Supply cents / day','#'],
 ...A.config.metrics.map(t=>['srv'+t,t,'sensor|binary_sensor|update']),
 ...['Home','Away','Night'].map(t=>['scene'+t,t+' scene','scene']),
 ['wake','Wake tablet on motion','binary_sensor']];
let selected=null,tab='house',timer,historyToken=0,lastMotion={},wall=false,shown=false;
function save(){A.lsSet(key,cfg);redraw()}
function choices(label,keyName,domains,multiple=false){
 const l=el('label',label),input=el(domains==='#'?'input':'select');
 if(domains==='#'){input.type='number';input.step='any';input.min='0';input.value=cfg[keyName]??''}
 else{
  input.multiple=multiple;
  if(!multiple)input.add(new Option('Unassigned',''));
  Object.keys(H.states).filter(id=>domains.split('|').includes(id.split('.')[0])).sort((a,b)=>name(a).localeCompare(name(b))).forEach(id=>{
   const option=new Option(name(id)+' · '+id,id);option.selected=multiple?(cfg[keyName]||[]).includes(id):cfg[keyName]===id;input.add(option)
  });
 }
 input.onchange=()=>{cfg[keyName]=multiple?[...input.selectedOptions].map(o=>o.value):input.value;save();if(keyName==='use')history()};
 l.append(input);return l
}
function setup(){
 const panel=$('settings30');panel.replaceChildren();
 const d=el('details',null,'card spaced');d.id='mapping30';d.append(el('summary','Rooms, energy, weather & server settings'));
 d.append(el('p',H.on?'Mappings are saved on this browser. Choose live power in W or kW and daily totals in Wh or kWh.':'Connect Home Assistant below to assign entities.'));
 panel.append(d);if(!H.on)return;
 const groupsByName={};
 for(const title of groups){const g=el('details');g.append(el('summary',title));groupsByName[title]=g;d.append(g)}
 fields.forEach(([k,t,domains],i)=>groupsByName[i<3?'Weather':i<12?'Energy':k.startsWith('srv')?'Servers':'Cameras'].append(choices(t,k,domains)));
 const c=groupsByName.Cameras;
 c.append(choices('Openings and motion','security','binary_sensor',true),el('p','Select several with Ctrl or Command. Coverage cones are illustrative. Enter x and y as percentages of the image and direction clockwise from right.'));
 for(let i=0;i<5;i++){
  const k='cam'+i;
  c.append(choices('Camera '+(i+1),k,'camera'),choices('Motion snapshot trigger',k+'motion','binary_sensor'));
  const row=el('div',null,'coords');
  for(const [field,title] of [['x','X %'],['y','Y %'],['angle','Degrees']])row.append(choices(title,k+field,'#'));
  c.append(row)
 }
 groupsByName.Rooms.append(el('p','Tap a room in Floor plan view to assign its devices. Select several with Ctrl or Command.'));
 rooms.forEach(([n])=>groupsByName.Rooms.append(choices(n,'r'+n,'light|fan|switch|sensor|binary_sensor|climate|cover|camera',true)));
}
function mapping(){A.show('connect');$('mapping30').open=true;$('mapping30').scrollIntoView()}
document.querySelectorAll('.mapping').forEach(d=>d.append(button('Configure entities',mapping)));
function place(e,x,y,w,h){Object.assign(e.style,{left:x/16+'%',top:y/10+'%',width:w/16+'%',height:h/10+'%'})}
function read(id){return state(id)?value(id)+' '+(attr(id).unit_of_measurement||''):'Unavailable'}
async function service(id,action){
 if(!H.on||!state(id))throw Error('Device unavailable');
 await A.haCall({type:'call_service',domain:id.split('.')[0],service:action,target:{entity_id:id},service_data:{}})
}
function roomData(){
 const box=$('roomData');box.replaceChildren();
 const ids=cfg['r'+selected]||[];
 if(!H.on)box.append(el('p','Connect Home Assistant to use devices.'));
 else if(!ids.length)box.append(el('p','Assign the lights, fans and sensors in this room below.'));
 for(const id of ids){
  const row=el('div',null,'ribbon');row.append(el('span',name(id)),el('strong',read(id)));
  if(/^(fan|light|switch)\./.test(id)&&['on','off'].includes(value(id))){
   const action=value(id)==='on'?'turn_off':'turn_on';
   row.append(button(action==='turn_on'?'Turn on':'Turn off',async()=>{
    $('roomStatus').textContent='Sending…';
    try{await service(id,action);$('roomStatus').textContent='Command sent'}catch(e){$('roomStatus').textContent=e.message}
   }))
  }
  if(id.startsWith('camera.')&&state(id))row.append(button('Watch',()=>{$('room30').close();A.openCamera(id)}));
  box.append(row)
 }
}
function openRoom(n){
 selected=n;$('roomName').textContent=n;$('roomStatus').textContent='';
 $('room30').querySelector('details')?.remove();roomData();
 if(H.on){
  const d=el('details');d.append(el('summary','Assign room devices'),el('p','Choose multiple using Ctrl or Command. Changes save on this browser.'));
  const l=choices('Entities','r'+n,'light|fan|switch|sensor|binary_sensor|climate|cover|camera',true);d.append(l);
  l.addEventListener('change',()=>{roomData();setup()});$('room30').append(d)
 }
 $('room30').showModal()
}
$('closeRoom').onclick=()=>$('room30').close();
const targets=rooms.map(([n,x,y,w,h])=>{
 const b=button('',()=>openRoom(n));place(b,x,y,w,h);b.setAttribute('aria-label',n+' controls');$('areas').append(b);return b
});
for(const [n] of rooms)$('roomStrip').append(button(n,()=>openRoom(n)));
function roomLights(){
 $('roomStrip').hidden=!$('stage').classList.contains('cutaway');
 rooms.forEach(([n],i)=>{
  const ids=cfg['r'+n]||[],on=ids.filter(k=>value(k)==='on'),b=targets[i];
  const has=type=>on.some(k=>k.startsWith(type+'.')),det=types=>on.some(k=>types.includes(attr(k).device_class));
  b.classList.toggle('bright',has('light'));b.classList.toggle('motion',det(['motion','occupancy','presence']));
  const txt=ids.filter(k=>state(k)&&['temperature','humidity'].includes(attr(k).device_class)).map(read);
  if(det(['door','window','opening'])||ids.some(k=>value(k)==='open'))txt.push('Open');
  if(det(['motion','occupancy','presence']))txt.push('Active');
  const flowing=ids.some(k=>['cooling','heating','fan'].includes(attr(k).hvac_action));
  b.classList.toggle('airflow',flowing);
  if(on.some(id=>id.startsWith('switch.')))txt.push('Power on');
  const info=txt.join(' · '),stamp=info+'|'+has('fan');
  if(b.dataset.stamp!==stamp){b.dataset.stamp=stamp;b.replaceChildren();if(info)b.append(el('small',info));if(has('fan'))b.append(el('i','✣'))}
 })
}
function pinMap(){
 const box=$('pins');box.replaceChildren();
 for(let i=0;i<5;i++){
  let k='cam'+i,id=cfg[k];if(!state(id))continue;
  const b=button('◉',()=>A.openCamera(id));b.title=name(id);b.setAttribute('aria-label',name(id));
  b.style.left=(cfg[k+'x']??[20,50,80,80,20][i])+'%';b.style.top=(cfg[k+'y']??[20,20,20,80,80][i])+'%';
  b.style.setProperty('--angle',(cfg[k+'angle']??[225,270,315,45,135][i])+'deg');
  b.classList.toggle('hot',value(cfg[k+'motion'])==='on');box.append(b)
 }
}
$('zones').onclick=()=>{
 if(!$('pins').children.length){mapping();return}
 shown=!shown;$('pins').classList.toggle('showPins',shown);$('zones').setAttribute('aria-pressed',String(shown))
};
function security(){
 $('security').replaceChildren();$('modes').replaceChildren();
 for(let t of ['Home','Away','Night']){
  let id=cfg['scene'+t];if(state(id))$('modes').append(button(t,async()=>{
   if(confirm('Activate '+name(id)+'?'))try{await service(id,'turn_on')}catch(e){alert(e.message)}
  }))
 }
 for(const id of cfg.security||[]){
  const active=value(id)==='on',opening=['door','window','opening','garage_door'].includes(attr(id).device_class);
  $('security').append(el('span',name(id)+' · '+(['on','off'].includes(value(id))?(opening?(active?'Open':'Closed'):(active?'Active':'Clear')):read(id)),active?'chip hot':'chip'))
 }
 if(!$('security').children.length)$('security').append(button('Set up security sensors',mapping))
}
async function motion(id){
 if(value(id)!=='on')return;
 if(id===cfg.wake)wake();
 for(let i=0;i<5;i++){
  const k='cam'+i,cam=cfg[k];if(cfg[k+'motion']!==id||!state(cam)||Date.now()-(lastMotion[k]||0)<30000)continue;
  lastMotion[k]=Date.now();
  try{
   const r=await A.haCall({type:'auth/sign_path',path:'/api/camera_proxy/'+cam,expires:60});
   if(!H.on)continue;
   const img=el('img'),item=button('',()=>A.openCamera(cam));img.alt=name(cam);img.src=H.url+r.path;
   item.append(img,el('small',name(cam)+' · '+new Date().toLocaleTimeString()));$('captures').prepend(item);
   if($('captures').children.length>6)$('captures').lastChild.remove()
  }catch{}
 }
}
function quantity(id,daily=false){
 const f=(daily?{Wh:.001,kWh:1,MWh:1000}:{W:.001,kW:1,MW:1000})[attr(id).unit_of_measurement];
 const v=value(id);return f&&v!=null&&String(v).trim()&&Number.isFinite(Number(v))?Number(v)*f:null
}
function metric(box,t,v){let card=el('article',null,'card');card.append(el('small',t),el('strong',v));box.append(card)}
function energy(){
 const pv=window.HouseSolar.config(),box=$('flow30'),cost=$('costs');box.replaceChildren();cost.replaceChildren();
 for(const [n,id,dir] of [['Solar',pv.power,'sun'],['House',cfg.use,'load'],['Import',cfg.gridIn,'in'],['Export',cfg.gridOut,'out']]){
  const v=quantity(id),r=el('div',null,'powerLine '+dir+(v>0?' running':''));
  r.append(el('span',n),el('i'),el('b',v==null?'—':v.toFixed(2)+' kW'));box.append(r)
 }
 const used=quantity(cfg.used,true),generated=quantity(pv.energy,true),bought=quantity(cfg.bought,true),sold=quantity(cfg.sold,true);
 for(const [n,v] of [['Solar today',generated],['Used today',used],['Imported',bought],['Exported',sold]])metric(cost,n,v==null?'—':v.toFixed(2)+' kWh');
 const money=n=>n.toLocaleString(undefined,{style:'currency',currency:window.HOUSE_CONFIG.currency});
 $('powerBill').hidden=true;
 const rates=['rate','credit','supply'].every(k=>cfg[k]!==''&&Number.isFinite(Number(cfg[k])));
 if(rates&&sold!=null&&generated!=null)metric(cost,'Estimated solar benefit today',money((Math.max(0,generated-sold)*cfg.rate+sold*cfg.credit)/100));
 if(rates&&sold!=null&&bought!=null){
  const net=(bought*cfg.rate-sold*cfg.credit)/100;
  metric(cost,'Estimated cost so far',money(net+cfg.supply/100));
  const now=new Date(),hours=now.getHours()+now.getMinutes()/60;
  if(hours>=1){
   const projected=30*(net*24/hours+cfg.supply/100);
   metric(cost,'30-day projection',money(projected));
   if(projected>0&&A.reviewBill){
    $('powerBill').hidden=false;
    $('powerBill').onclick=()=>A.reviewBill(projected.toFixed(2))
   }
  }
 }
 $('basis').textContent='Use separate positive import and export sensors. Estimates assume flat rates, no battery and all surplus solar exported. The 30-day figure extrapolates today’s hourly average after 1 am.'
}
async function history(){
 const id=cfg.use,days=+$('period').value||1,box=$('history30'),token=++historyToken;
 if(!H.on||!id){box.textContent='Assign a house consumption power sensor to see history.';return}
 const end=Date.now(),begin=end-days*86400000,count=days===1?24:days;
 box.textContent='Loading recorded power…';
 try{
  const result=await A.haCall({type:'history/history_during_period',start_time:new Date(begin).toISOString(),end_time:new Date(end).toISOString(),entity_ids:[id],include_start_time_state:true,significant_changes_only:false,minimal_response:true,no_attributes:true});
  if(token!==historyToken)return;
  const bins=Array.from({length:count},()=>[]),unit=attr(id).unit_of_measurement;
  for(const row of result[id]||[]){
   const t=row.lu||row.lc||row.last_updated,ms=typeof t==='number'?t*1000:Date.parse(t);
   const i=Math.max(0,Math.floor((ms-begin)/(end-begin)*count)),n=Number(row.s??row.state);
   if(bins[i]&&isFinite(n))bins[i].push(n)
  }
  let peaks=bins.map(a=>a.length?a.reduce((p,n)=>Math.max(p,n),0):null);
  if(!peaks.some(x=>x!==null))throw Error();
  const max=Math.max(1,...peaks),graph=el('div',null,'bars');box.replaceChildren();
  peaks.forEach((n,i)=>{
   const stamp=new Date(begin+i*(end-begin)/count).toLocaleString(undefined),label=stamp+' · '+(n===null?'No samples':n+' '+unit);
   const b=button('',()=>caption.textContent=label);b.title=label;b.setAttribute('aria-label',label);
   b.style.height=Math.max(3,100*n/max)+'%';if(n==null)b.style.opacity=.15;graph.append(b)
  });
  const caption=el('p','Recorded peak per '+(days===1?'hour':'24 hours')+' · oldest first · tap a bar for details');box.append(graph,caption)
 }catch{if(token===historyToken)box.textContent='No samples returned. Check Home Assistant history and recorder retention.'}
}
$('period').onchange=history;
function servers(){
 const box=$('metrics');box.replaceChildren();
 fields.filter(([k])=>k.startsWith('srv')&&cfg[k]).forEach(([k,t])=>metric(box,name(cfg[k]),read(cfg[k])));
 if(!box.children.length)box.append(el('p','Choose your server sensors under Configure entities.'))
}
function weather(){
 const w=cfg.weather||Object.keys(H.states).find(id=>id.startsWith('weather.')),condition=value(w),a=attr(w);
 const now=new Date(),hour=now.getHours()+now.getMinutes()/60;
 $('conditions').textContent=[condition?.replaceAll('-',' '),a.temperature!=null?a.temperature+'°':null,value(cfg.moon)?.replaceAll('_',' ')].filter(Boolean).join(' · ')||'House overview';
 const fx=$('weatherFx');fx.className=/rain|pouring|lightning/.test(condition)?'rain':/cloud|fog/.test(condition)?'cloud':'';
 fx.classList.toggle('storm',/lightning/.test(condition));fx.style.setProperty('--sky',Math.round(hour*15)+'deg');
 const warning=value(cfg.alert);$('warning30').textContent=warning&&!['clear','off','none','unknown','unavailable','idle','0'].includes(warning.toLowerCase())?name(cfg.alert)+' · '+warning:''
}
function redraw(){
 roomLights();pinMap();weather();security();energy();servers();
 if($('room30').open)roomData()
}
function wake(){
 $('idle').hidden=true;clearTimeout(timer);
 if(wall)timer=setTimeout(()=>{if(!wall)return;if(tab!=='house'||$('room30').open){wake();return}$('idle').hidden=false;idleClock()},90000)
}
function idleClock(){
 if($('idle').hidden)return;
 const d=new Date();$('idle').replaceChildren(el('strong',d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})),el('span',d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})+' · '+$('conditions').textContent),el('small','Tap to return'))
}
$('wall').onclick=()=>{
 wall=!wall;document.body.classList.toggle('tablet30',wall);$('wall').textContent=wall?'Exit tablet':'Tablet mode';
 if(wall)document.documentElement.requestFullscreen?.().catch(()=>{});else if(document.fullscreenElement)document.exitFullscreen();
 wake()
};
$('idle').onclick=wake;
for(const type of ['click','keydown','touchmove'])document.addEventListener(type,()=>{if(wall&&$('idle').hidden)wake()},{passive:true});
function clock(){const h=new Date().getHours();document.body.classList.toggle('late30',h>=21||h<6);idleClock();weather()}
setInterval(clock,30000);
let queued=false;
A.onState.push(id=>{
 motion(id);
 if(!Object.values(cfg).some(v=>Array.isArray(v)?v.includes(id):v===id)&&!id.startsWith('weather.')&&!Object.values(window.HouseSolar.config()).includes(id))return;
 if(queued)return;queued=true;
 setTimeout(()=>{queued=false;redraw()},350)
});
A.onShow.push(v=>{tab=v;redraw();if(v==='energy')history();wake()});
A.onConnected.push(()=>{setup();redraw();if(tab==='energy')history()});
A.onDisconnected.push(()=>{historyToken++;$('captures').replaceChildren();$('history30').replaceChildren();$('room30').close();setup();redraw()});
$('floorToggle').addEventListener('click',roomLights);
setup();clock();redraw()
})();

