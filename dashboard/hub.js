(()=>{
'use strict';
const A=window.HouseApp,H=A.ha,C=window.familyPlanner;
const $=id=>document.getElementById(id),body=$('hBody'),msg=$('hStatus'),dialog=$('hDialog'),form=$('hForm');
let members=[];
const tabs=['Today','Calendar','Chores','Rewards','Meals','Shopping'];
const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const shift=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n),label=d=>d.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});
const now=()=>day(new Date()),id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const empty=()=>({chores:[],shopping:[],stars:{},rewards:[],history:[],meals:{}});
let version=-1,data=empty(),tab='Today',active=false,week=0,who=members[0],busy=false,seq=0,photoReady=false,photoSeq=0,brief=[],briefSeq=0,briefNote='',dateSeen=now();
function node(tag,text='',cls=''){const e=document.createElement(tag);e.textContent=text;e.className=cls;return e}
function btn(text,fn,cls=''){const b=node('button',text,cls);b.type='button';b.onclick=fn;return b}
function box(...els){const e=node('div','','hRow');e.append(...els);return e}
function panel(title,...els){const p=node('article','','hPanel');p.append(node('h3',title),...els);return p}
function grid(...els){const g=node('div','','hGrid');g.append(...els);return g}
function clear(){$('cSleep').hidden=true;stopFrame();members=[];who='';data=empty();version=-1;photoReady=false;brief=[];briefSeq++;seq++;photoSeq++;dialog.close();body.replaceChildren();$('cSleep').style.backgroundImage='none'}
async function request(type,fields={}){
 if(!H.on)throw Error('Connect Home Assistant first.');
 let timeout;
 try{return await Promise.race([A.haCall({type:'family_hub/'+type,...fields}),new Promise((_,fail)=>timeout=setTimeout(()=>fail(Error('Request timed out. Refresh to check the latest board.')),35000))])}
 finally{clearTimeout(timeout)}
}
function use(r){
 members=r.members||[];
 if(!members.includes(who))who=members[0];
 data=r.data||empty();version=r.version;photoReady=r.photos;msg.textContent='Shared household • Synced';render()}
async function sync(){
 if(!active||busy)return;
 const s=++seq;
 try{const r=await request('board');if(s===seq&&r.version!==version)use(r);else if(s===seq)msg.textContent='Shared household • Synced'}
 catch{if(s===seq)msg.textContent=H.on?'Cannot sync. Check the Family Hub integration.':'Connect Home Assistant to see shared lists.'}
}
async function update(fn){
 if(busy||version<0)return;
 const next=JSON.parse(JSON.stringify(data));
 try{fn(next)}catch(e){msg.textContent=e.message;return}
 busy=true;const s=++seq;msg.textContent='Saving…';
 try{
  const r=await request('board',{version,data:next});
  if(s===seq){use(r);dialog.close()}
 }catch(e){
  busy=false;await sync();msg.textContent=e.message;$('hError').textContent=e.message;
 }finally{busy=false}
}
function field(title,type,value){
 const l=node('label',title),i=node(Array.isArray(type)?'select':'input');
 if(Array.isArray(type))for(const v of type)i.add(new Option(v,v));
 else i.type=type;
 if(type==='number'){i.min=1;i.max=999}
 i.required=type!=='optional';i.maxLength=140;i.value=value??'';l.append(i);form.append(l);return i;
}
function editor(kind,item={},key=''){
 const start=version;
 form.replaceChildren();$('hError').textContent='';$('hHeading').textContent=(item.id?'Edit ':'Add ')+kind;
 const name=field(kind==='Meal'?key.replace('|',' · '):'Name','text',item.name);
 const person=kind==='Chore'&&field('Assigned to',members,item.person||who);
 const due=kind==='Chore'&&field('Due','date',item.due||now());
 const points=['Chore','Reward'].includes(kind)&&field(kind==='Chore'?'Stars earned':'Star cost','number',item.points||1);
 const qty=kind==='Shopping'&&field('Quantity or note','optional',item.qty);
 form.append(node('button','Save','hPrimary'));
 if(item.id)form.append(btn('Remove',()=>{if(confirm('Remove '+item.name+'?'))commit(true)}));
 function commit(remove){
  if(start!==version){$('hError').textContent='Board changed. Reopen this item to use its latest version.';return}
  const title=name.value.trim();if(!title&&!remove){$('hError').textContent='Enter a name.';return}
  update(d=>{
   if(kind==='Meal'){if(remove)delete d.meals[key];else d.meals[key]=title;return}
   const list=d[{Chore:'chores',Reward:'rewards',Shopping:'shopping'}[kind]],i=list.findIndex(o=>o.id===item.id);
   if(remove){list.splice(i,1);return}
   const o={...item,id:item.id||id(),name:title};
   if(points)o.points=Number(points.value);
   if(person){o.person=person.value;o.due=due.value}
   if(qty)o.qty=qty.value.trim();
   if(i<0)list.push(o);else list[i]=o;
  })
 }
 form.onsubmit=e=>{e.preventDefault();commit(false)};dialog.showModal();name.focus();
}
$('hClose').onclick=()=>dialog.close();
function balance(d,p){return d.stars[p]||0}
function toggle(d,key){
 const o=d.chores.find(x=>x.id===key),p=o.person;
 const next=balance(d,p)+(o.done?-o.points:o.points);
 if(next<0)throw Error('Those stars have already been spent.');
 d.stars[p]=next;o.done=!o.done;
}
function redeem(d,r,p){
 if(balance(d,p)<r.points)throw Error('Earn more stars first.');
 d.stars[p]-=r.points;d.history.unshift({name:r.name,person:p,points:r.points,date:now()});d.history.length=Math.min(100,d.history.length);
}
function task(o){
 const title=btn(o.name,()=>editor('Chore',o),'hText');title.disabled=!!o.done;
 const check=btn(o.done?'✓':'○',()=>update(d=>toggle(d,o.id)),'hCheck');check.setAttribute('aria-label',(o.done?'Undo ':'Complete ')+o.name);
 const sub=node('small',o.person+' · '+(o.due===now()?'Today':o.due)+' · '+o.points+' ★');
 if(o.due<now()&&!o.done)sub.className='hLate';
 const info=node('div');info.append(title,sub);const row=box(check,info);row.classList.toggle('hDone',!!o.done);return row;
}
const meals=['Breakfast','Lunch','Dinner'];
function meal(d,m){
 const key=day(d)+'|'+m,v=data.meals[key];
 return btn(v||'＋ '+m,()=>editor('Meal',v?{name:v,id:key}:{},key),v?'hMeal':'hBlank')
}
function render(){
 if(!active)return;
 $('calendar').classList.toggle('board',tab!=='Calendar');
 for(const b of $('hTabs').children)b.setAttribute('aria-pressed',String(b.textContent===tab));
 body.replaceChildren();if(tab==='Calendar')return;
 if(version<0||!members.length){
   body.append(panel('Set up Family Hub',node('p',version<0?'Connect Home Assistant and enable family_hub. You can use Calendar independently.':'Replace the example members in orbit-family.json with your own unique household labels, then restart Home Assistant.'),btn('Refresh',sync)));
   return
 }
 const today=new Date(),pending=data.chores.filter(o=>!o.done).sort((a,b)=>a.due.localeCompare(b.due));
 const header=(t,...el)=>body.append(box(node('h2',t),...el));
 const add=k=>btn('＋ '+k,()=>editor(k),'hPrimary');
 if(tab==='Today'){
  const weather=H.states[C.weather]||Object.values(H.states).find(s=>s.entity_id?.startsWith('weather.'));
  const temp=weather?.attributes.temperature;
  const greeting=today.getHours()<12?'Good morning':today.getHours()<18?'Good afternoon':'Good evening';
  const hero=node('div','','hHero');
  hero.append(node('small',label(today).toUpperCase()),node('h2',greeting+', family'),node('div',weather?(temp!=null?temp+(weather.attributes.temperature_unit||'°C')+'  ·  ':'')+weather.state.replaceAll('_',' '):'Weather unavailable'),node('p',pending.length+' open chores   ·   '+data.shopping.filter(o=>!o.done).length+' items to buy'));
  body.append(hero);
  const schedule=panel('Today’s plans');
  for(const e of brief){
   const row=box(node('strong',e.when),node('span',e.name),node('small',e.owner));row.style.borderLeft='4px solid '+e.colour;schedule.append(row)
  }
  if(briefNote||!brief.length)schedule.append(node('p',briefNote||'No plans today.'));
  schedule.append(btn('Open calendar →',()=>select('Calendar')));
  const todo=panel('Still to do',...pending.map(task));if(!pending.length)todo.append(node('p','All caught up.'));
  todo.append(add('Chore'));
  const menu=panel('On the menu');for(const m of meals)menu.append(node('small',m),meal(today,m));
  body.append(grid(schedule,todo,menu));
  const photo=btn('Start slideshow · 10s',startFrame);body.append(box(photo,node('small',photoReady?'Immich · Changes every 10 seconds':'Clock mode · Set up Immich in orbit-family.json')));
 }
 if(tab==='Chores'){
  header('Chores',add('Chore'),btn('Clear completed',()=>{if(confirm('Clear completed chores and keep earned stars?'))update(d=>d.chores=d.chores.filter(o=>!o.done))}));
  body.append(grid(...members.map((p,i)=>{
   const list=data.chores.filter(o=>o.person===p).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.due.localeCompare(b.due));
   const count=list.filter(o=>o.done).length,bar=node('progress');bar.max=list.length||1;bar.value=count;
   const card=panel(p+'  ·  '+balance(data,p)+' ★',node('small',count+' of '+list.length+' done'),bar,...list.map(task),btn('＋ Assign',()=>editor('Chore',{person:p})));
   card.style.setProperty('--person',['#b1d7fa','#fdd4c1','#bceada','#e6c8ff'][i%4]);return card;
  })));
 }
 if(tab==='Rewards'){
  header('Star shop',add('Reward'));
  body.append(box(...members.map(p=>btn(p+' · '+balance(data,p)+' ★',()=>{who=p;render()},who===p?'hPrimary':''))));
  const shop=grid(...data.rewards.map(r=>{
   const b=btn('Redeem · '+r.points+' ★',()=>{if(confirm('Spend '+r.points+' stars for '+who+' on '+r.name+'?'))update(d=>redeem(d,r,who))},'hPrimary');
   b.disabled=balance(data,who)<r.points;return panel(r.name,box(b,btn('Edit',()=>editor('Reward',r))));
  }));
  body.append(shop);if(!data.rewards.length)body.append(node('p','Add a reward and set its star cost to get started.'));
  body.append(panel('Redeemed',...data.history.map(h=>box(node('span',h.person+' · '+h.name),node('small',h.date+' · −'+h.points+' ★')))));
 }
 if(tab==='Meals'){
  const monday=shift(today,week*7-(today.getDay()+6)%7);
  header(label(monday)+' – '+label(shift(monday,6)),btn('‹ Week',()=>{week--;render()}),btn('Today',()=>{week=0;render()}),btn('Week ›',()=>{week++;render()}));
  const plan=node('div','','hPlan');plan.append(box(...['Day',...meals].map(m=>node('strong',m))));
  for(let i=0;i<7;i++){
   const d=shift(monday,i),row=box(node('strong',label(d)),...meals.map(m=>meal(d,m)));
   if(day(d)===now())row.classList.add('hCurrent');plan.append(row)
  }body.append(plan)
 }
 if(tab==='Shopping'){
  header('Shopping',add('Shopping'),btn('Clear bought',()=>{if(confirm('Remove checked items?'))update(d=>d.shopping=d.shopping.filter(o=>!o.done))}));
  const list=panel(data.shopping.filter(x=>!x.done).length+' to buy');
  for(const o of [...data.shopping].sort((a,b)=>Number(!!a.done)-Number(!!b.done))){
   const check=btn(o.done?'✓':'○',()=>update(d=>{const x=d.shopping.find(i=>i.id===o.id);x.done=!x.done}),'hCheck');check.setAttribute('aria-label','Toggle '+o.name);
   const row=box(check,btn(o.name,()=>editor('Shopping',o),'hText'),node('small',o.qty));if(o.done)row.classList.add('hDone');list.append(row);
  }body.append(list);
 }
}
async function briefing(){
 const n=++briefSeq;
 if(!active||tab!=='Today')return;
 try{const result=await window.familyAgenda();if(n!==briefSeq)return;brief=result.items;briefNote=result.note}
 catch{if(n!==briefSeq)return;brief=[];briefNote='Calendar unavailable.'}
 render();
}
function select(name){
 tab=name;render();
 if(name==='Today')briefing();
 if(name==='Calendar')window.familyRefresh();
}
for(const name of tabs)$('hTabs').append(btn(name,()=>select(name)));
const frame=$('cSleep');
let slideTimer,clockTimer,front=0,full=false;
let previousLayer=null,animation=null,bag=[],lastMove='';
function clearLayers(){
 if(animation)animation.cancel();
 animation=null;previousLayer=null;
 for(const layer of frame.querySelectorAll('.ambientLayer'))layer.remove();
}
function moveName(){
 if(!bag.length){
  bag=['fade','left','right','up','down','drift'];
  for(let k=bag.length-1;k>0;k--){
   const j=Math.floor(Math.random()*(k+1));
   [bag[k],bag[j]]=[bag[j],bag[k]];
  }
  if(bag.at(-1)===lastMove)bag.unshift(bag.pop());
 }
 return lastMove=bag.pop();
}
function transitionPhoto(src){
 const old=previousLayer,layer=document.createElement('div');
 layer.className='ambientLayer';layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:absolute;inset:0;z-index:-1;pointer-events:none;background:center/cover no-repeat;overflow:hidden;';
 layer.style.backgroundImage='url("'+src+'")';
 frame.append(layer);previousLayer=layer;
 if(!old)return;
 const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 if(still||!layer.animate){old.remove();return}
 const move=moveName(),timing={duration:2500,easing:'cubic-bezier(.42,0,.2,1)'};
 const vector={left:[100,0],right:[-100,0],up:[0,100],down:[0,-100]}[move];
 let frames;
 if(vector){
  const [x,y]=vector;
  const shift=(v)=>'translate3d('+x*v+'%,'+y*v+'%,0)';
  frames=[{transform:shift(1)},{transform:shift(0)}];
  old.animate([{transform:shift(0)},{transform:shift(-.999)}],{...timing,fill:'forwards'});
 }else{
  frames=[{opacity:0,transform:move==='drift'?'scale(1.065)':'none'},{opacity:1,transform:'none'}];
 }
 const anim=layer.animate(frames,timing);
 animation=anim;
 anim.onfinish=()=>{old.remove();if(animation===anim)animation=null};
}

function stopFrame(){
 clearLayers();
 ++photoSeq;clearTimeout(slideTimer);clearTimeout(clockTimer);
 frame.style.removeProperty('--slide0');frame.style.removeProperty('--slide1');
 frame.classList.remove('hasPhoto','second');front=0;
 if(full&&document.fullscreenElement===frame&&frame.hidden)document.exitFullscreen().catch(()=>{});
 if(frame.hidden)full=false;
}
function tickClock(){
 if(frame.hidden)return;
 window.frameClock();
 clockTimer=setTimeout(tickClock,60020-Date.now()%60000);
}
function startFrame(){
 window.familyFrame();
 if(frame.requestFullscreen&&document.fullscreenEnabled&&!document.fullscreenElement)
  frame.requestFullscreen().then(()=>{full=true}).catch(()=>{});
}
async function loadPhoto(){
 const {src}=await request('photo');
 if(!/^data:image\/(jpeg|png|webp|avif);base64,/.test(src))throw Error('Invalid image');
 const img=new Image();img.src=src;await img.decode();return src;
}
window.stopFamilyFrame=stopFrame;
window.familyPhoto=()=>{
 stopFrame();tickClock();
 $('cPhotoMsg').textContent='';
 const session=photoSeq;
 const running=()=>session===photoSeq&&!frame.hidden&&active&&!document.hidden;
 let photos=[],current='',pending=false,deadline=0;
 function display(src){
  current=src;
  transitionPhoto(src);$('cPhotoMsg').textContent='';
 }
 function schedule(){
  if(!running())return;
  const candidates=photos.filter(x=>x!==current);
  if(candidates.length){
   const choice=candidates[0];display(choice);
   photos=photos.filter(x=>x!==choice);photos.push(choice);
  }else if(!current)$('cPhotoMsg').textContent='Waiting for photos';
  deadline+=10000;
  if(deadline<=Date.now())deadline=Date.now()+10000;
  slideTimer=setTimeout(schedule,deadline-Date.now());
  fill(2);
 }
 async function fill(attempts){
  if(pending||!running())return;
  pending=true;
  try{
   for(let i=0;i<attempts&&running();i++){
    const src=await loadPhoto();
    if(!running())return;
    if(photos.includes(src))continue;
    if(!current){
     display(src);photos.push(src);deadline=Date.now()+10000;
     slideTimer=setTimeout(schedule,10000);
    }else{
     photos.unshift(src);
     if(photos.length>4)photos.splice(3,1);
     if(photos.length>=3||attempts===2)break;
    }
   }
  }catch{if(running()&&!current)$('cPhotoMsg').textContent='Waiting for Immich'}
  finally{pending=false}
  if(running()&&!current)slideTimer=setTimeout(begin,3000);
 }
 function begin(){
  if(!running())return;
  if(photoReady)fill(4);else slideTimer=setTimeout(begin,2000);
 }
 begin();
};
document.addEventListener('visibilitychange',()=>{
 if(frame.hidden)return;
 if(document.hidden)stopFrame();else window.familyPhoto();
});
A.onShow.push(v=>{active=v==='calendar';if(active){render();sync();briefing()}else{briefSeq++;photoSeq++}});
A.onConnected.push(()=>{sync();briefing()});
A.onDisconnected.push(()=>{clear();msg.textContent='Disconnected';render()});
setInterval(()=>{if(!active||document.hidden)return;sync();if(dateSeen!==now()){dateSeen=now();render();briefing()}},5000);
setInterval(()=>{if(active&&!document.hidden)briefing()},60000);
})();
