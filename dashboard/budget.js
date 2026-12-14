(()=>{
  const A=window.HouseApp, $=id=>document.getElementById(id);
  const frame=$('budgetFrame'),field=$('budgetUrl'),link=$('budgetOpen');
  function parse(input){
    if(!input)return '';
    const u=new URL(input);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error('Use an HTTP or HTTPS address without credentials, queries or fragments.');
    return u.href;
  }
  let url='';
  try{url=parse(A.lsGet('orbit.budget'))}catch{}
  field.value=url;
  $('budgetSave').onclick=()=>{
    try{
      url=parse(field.value.trim());
      A.lsSet('orbit.budget',url);
      $('budgetMsg').textContent=url?'Saved on this browser.':'Disabled.';
    }catch(e){$('budgetMsg').textContent=e.message}
  };
  function show(){
    link.hidden=frame.hidden=!url;
    $('budgetAddr').textContent=url||'Add an optional budget app under Connect → Budget.';
    if(url){link.href=url;frame.src=url}
  }
  $('budgetReload').onclick=show;
  A.onShow.push(v=>{if(v==='budget')show();else frame.removeAttribute('src')});
})();
