const fs=require('fs'),assert=require('assert');
global.window=global;global.parent=global;global.location=new URL('https://example.com/local/orbit/index.html');
const html=fs.readFileSync('index.html','utf8'), ids={};
class E{
 constructor(){this.children=[];this.firstChild={};this.style={setProperty(){},removeProperty(){}};this.classList={toggle:(c,v)=>this[c]=v,contains:c=>this[c],remove(){},add(){}};this.dataset={};this.value='';this.textContent='';this.events={}}
 append(...items){this.children.push(...items)}appendChild(i){this.append(i);return i}prepend(...items){this.children.unshift(...items)}replaceChildren(...i){this.children=i}setAttribute(k,v){this[k]=v}removeAttribute(k){delete this[k]}addEventListener(k,f){this.events[k]=f}querySelector(){return new E()}querySelectorAll(){return []}add(i){this.append(i)}close(){this.open=false}showModal(){this.open=true}remove(){}getBoundingClientRect(){return {width:800,height:500}}
}
for(const [,id] of html.matchAll(/ id="([^"]+)"/g)){assert(!ids[id],id);ids[id]=new E()}
global.document=new E();document.body=new E();document.createElement=()=>new E();document.getElementById=id=>{assert(ids[id],id);return ids[id]};global.Option=E;global.addEventListener=global.scrollTo=global.setInterval=()=>{};global.localStorage={getItem(){return null},setItem(){}};global.matchMedia=()=>({matches:false})
for(const [,f] of html.matchAll(/<script src="\.\/([^?]+)/g))require(process.cwd()+'/'+f)
for(const [,v] of html.matchAll(/data-view="([^"]+)"/g)){assert(ids[v]);HouseApp.show(v)}
ids.floorToggle.onclick();assert(ids.stage.cutaway);assert.equal(ids.areas.children.length,5);ids.focus34.onclick();assert(ids.house.focus34);console.log('ok')

// Simulate a connected instance with two fictional board members.
;(async()=>{
  const app=window.HouseApp;
  app.ha.on=true;
  app.ha.states={};
  app.haCall=async message=>{
    assert.equal(message.type,'family_hub/board');
    return {members:['Member A','Member B'],version:0,data:null,photos:false};
  };
  app.show('calendar');
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(ids.hStatus.textContent,/Synced/);
  assert.equal(ids.hTabs.children.length,6);
  for(const tab of ids.hTabs.children)tab.onclick();
  app.show('house');
  console.log('Family Hub navigation passed');
})().catch(error=>{console.error(error);process.exitCode=1});
