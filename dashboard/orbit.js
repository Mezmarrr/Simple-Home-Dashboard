(()=>{
 const byId=id=>document.getElementById(id);
 const home=byId('house'),focus=byId('focus34');
 const config=window.HouseApp?.config;
 if(config&&(!config.title||config.title==='The house, right now.')){
   config.title='Home overview';
   if(!home.hidden)byId('title').textContent=config.title;
 }
 function expand(on){
   home.classList.toggle('focus34',on);
   focus.setAttribute('aria-pressed',String(on));
   focus.querySelector('span').textContent=on?'Exit focus':'Focus';
 }
 focus.onclick=()=>expand(!home.classList.contains('focus34'));
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!home.hidden&&!document.querySelector('dialog[open]'))expand(false);
 });
 window.HouseApp?.onShow.push(view=>{if(view!=='house')expand(false)});
})();
