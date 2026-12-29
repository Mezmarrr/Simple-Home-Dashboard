(()=>{
'use strict';
if(!document.styleSheets)return;
const root=document.documentElement, button=document.getElementById('palette44'), modal=document.getElementById('looks44'), grid=modal.querySelector('.samples');
const themes=[
 ['orbit','Orbit','Original midnight blue','#060b16','#152441','#5af2ed','#eff6ff','#a4b6cf','18px'],
 ['pearl','Pearl','Frosted silver and ink','#e6e9f0','#ffffff','#324b82','#101b34','#495971','26px'],
 ['ember','Ember','Charcoal and copper','#100e0d','#211b18','#ffa456','#fff3e3','#ccb9aa','12px'],
 ['reef','Reef','Sea glass and graphite','#060f10','#122326','#54f5c2','#e6fff9','#a3c7bf','16px'],
 ['dune','Dune','Warm linen and clay','#efe7dc','#fffdf8','#865b47','#30221a','#725a4a','24px'],
 ['iris','Iris','Twilight and lavender','#100e20','#211c38','#c6adff','#faf5ff','#c3b7d8','22px']
];
let userKey='',saved='orbit',selected='orbit';
if(!button||!modal||!document.styleSheets)return;
const demo=!!document.getElementById('guide');
const solar=document.getElementById('solarStrip');
const day=document.querySelector('#house .cards .daylight'), cards=day?.parentNode, wide=matchMedia('(min-width:1140px)'), house=document.querySelector('#house');
function positionDay(){
 if(!day)return;
 const separate=wide.matches&&['pearl','dune'].includes(root.dataset.look)&&!house.classList.contains('focus34');
 const target=separate?house:cards;
 if(day.parentNode!==target){
  if(separate)target.append(day,solar);
  else{cards.prepend(solar);cards.append(day)}
 }
 day.classList.toggle('side45',separate);
}
wide.addEventListener('change',positionDay);
new MutationObserver(positionDay).observe(house,{attributes:true,attributeFilter:['class']});
const originals=[];
function collect(rules){
 for(const r of rules){
  if(r.cssRules)collect(r.cssRules);
  if(!r.selectorText||!r.style||/\#stage|\.scene-tag|\#pins |\#devices |\.camFeed/.test(r.selectorText))continue;
  for(const prop of Array.from(r.style)){
   const v=r.style.getPropertyValue(prop);
   if(/url\(/.test(v)||!/(?:rgba?\(|\bwhite\b|#[0-9a-f]{3})/i.test(v))continue;
   originals.push([r.style,prop,v,r.style.getPropertyPriority(prop)]);
  }
 }
}
for(const sheet of document.styleSheets){
 if(['orbit-design'].includes(sheet.ownerNode.id))continue;
 try{collect(sheet.cssRules)}catch{}
}
function paint(id){
 const t=themes.find(x=>x[0]===id)||themes[0], [key,name,,bg,panel,accent,ink,muted,radius]=t;
 const light=['pearl','dune'].includes(key), mix=(a,b,n)=>'color-mix(in srgb,'+a+' '+n+'%,'+b+')';
 const line=mix(ink,panel,light?17:19),sub=mix(ink,panel,5);
 const cache=new Map();
 function tint(token,r,g,b,a){
  if(cache.has(token))return cache.get(token);
  if(token==='white')r=g=b=255;
  if(token[0]==='#'){
   let h=token.slice(1);if(h.length<=4)h=[...h].map(x=>x+x).join('');
   [r,g,b,a]=h.match(/../g).map(x=>parseInt(x,16));if(a!=null)a/=255;
  }
  r=+r;g=+g;b=+b;
  const y=.26*r+.61*g+.13*b;
  let c=y<19?bg:y<33?panel:y<48?sub:y<85?line:y<192?muted:ink;
  if(y>85&&Math.max(r,g,b)-Math.min(r,g,b)>58){
   c=r>g*1.3&&r>b*1.15?(light?'#a53430':'#ff9783'):r>b*1.4&&r>g?(light?'#88510e':'#ffd084'):g>r*1.28&&g>b*1.06?(light?'#07664d':'#74edbb'):accent;
  }
  if(y<80&&g>r*1.7&&g>b*.95)c=mix(accent,panel,16);
  if(a!=null&&+a<1)c=mix(c,'transparent',Math.round(+a*100));
  cache.set(token,c);return c;
 }
 for(const [s,p,v,priority] of originals){
  const val=key==='orbit'?v:v.replace(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)|\bwhite\b|#[\da-f]{3,8}\b/gi,tint);
  s.setProperty(p,val,priority);
 }
 root.dataset.look=key;positionDay();
 for(const [k,v] of Object.entries({bg,panel,panel2:sub,line,text:ink,muted,sage:accent,blue:accent,gold:light?'#935319':'#ffce83',orange:accent,curve:radius})){
  if(key==='orbit')root.style.removeProperty('--'+k);else root.style.setProperty('--'+k,key==='dune'&&['blue','sage','orange'].includes(k)?'#79503c':v);
 }
 root.style.colorScheme=light?'light':'dark';
 selected=key;
 for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.id===key));
 button.title='Theme · '+name;
}
for(const [id,name,desc,bg,panel,accent,ink] of themes){
 const b=document.createElement('button');b.type='button';b.dataset.id=id;
 b.style.cssText='--paper:'+bg+';--tile:'+panel+';--pop:'+accent+';--type:'+ink;
 const layouts={orbit:'Classic sidebar',pearl:'Compact rail · charts right',dune:'Top tabs · charts left',ember:'Top tabs · wide house',reef:'Readings left · grid',iris:'Right rail · tiles first'};
 b.innerHTML='<span class="mini" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>'+name+'</strong><small>'+layouts[id]+'</small>';
 b.onclick=()=>paint(id);grid.append(b);
}
const phone=matchMedia('(max-width:700px), (max-height:500px) and (max-width:1000px)');
const nav=document.querySelector('aside nav');
const more=document.createElement('button'), drawer=document.createElement('dialog');
more.id='more47';more.type='button';more.setAttribute('aria-haspopup','dialog');
more.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg><span>More</span>';
drawer.id='drawer47';drawer.setAttribute('aria-label','More pages');
drawer.innerHTML='<div><strong>More pages</strong><button type="button">Close</button></div><section></section>';
document.body.append(drawer);nav.after(more);
const others=[...nav.querySelectorAll('button[data-view]')].filter(b=>!['house','calendar','cameras','energy'].includes(b.dataset.view));
for(const item of others){
 item.classList.add('extra47');
 const proxy=document.createElement('button');proxy.type='button';
 proxy.innerHTML=item.innerHTML;
 proxy.onclick=()=>{drawer.close();item.click()};
 drawer.querySelector('section').append(proxy);
}
function mark(){
 const index=others.findIndex(b=>b.getAttribute('aria-current')==='page');
 more.classList.toggle('chosen',index>=0);
 [...drawer.querySelector('section').children].forEach((b,i)=>b.classList.toggle('chosen',i===index));
}
new MutationObserver(mark).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});mark();
more.onclick=()=>drawer.showModal();
drawer.querySelector('button').onclick=()=>drawer.close();
drawer.onclick=e=>{if(e.target===drawer&&e.clientY<drawer.getBoundingClientRect().top)drawer.close()};
const captions={orbit:'Classic · overview',pearl:'Gallery · house first',ember:'Cinema · wide view',reef:'Console · data first',dune:'Linen · soft cards',iris:'Mosaic · readings first'};
function fit(){
 if(!phone.matches)drawer.close();
 for(const b of grid.children){const label=b.querySelector('small');if(!label.dataset.full)label.dataset.full=label.textContent;label.textContent=phone.matches?captions[b.dataset.id]:label.dataset.full}
}
phone.addEventListener('change',fit);fit();
function identify(){
 if(demo){userKey='demo';return}
 let uid;try{uid=parent.document.querySelector('home-assistant')?.hass?.user?.id}catch{}
 if(!uid&&document.readyState==='complete')uid='browser';
 if(uid&&userKey!=='orbit.look.'+uid){
  userKey='orbit.look.'+uid;
  try{saved=localStorage.getItem(userKey)||'orbit'}catch{}
  paint(saved);saved=selected;
 }
}
identify();let tries=0;const timer=setInterval(()=>{identify();if(userKey||++tries>20)clearInterval(timer)},500);
button.onclick=()=>{identify();modal.showModal();grid.querySelector('[aria-pressed=true]')?.focus()};
modal.querySelector('.cancel44').onclick=()=>{paint(saved);modal.close()};
modal.onclose=()=>{if(selected!==saved)paint(saved)};
modal.querySelector('.save44').onclick=()=>{
 try{if(!userKey)userKey='orbit.look.browser';if(!demo)localStorage.setItem(userKey,selected);saved=selected;modal.close()}
 catch{modal.querySelector('p').textContent='Could not save. Check browser storage permissions.'}
};
paint(saved);
})();
