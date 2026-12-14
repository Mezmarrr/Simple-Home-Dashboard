(function(){
 const id=k=>document.getElementById(k), stage=id('stage');
 let open=false, labels=true, zoom=false;
 function draw(){
  stage.classList.toggle('cutaway',open);
  stage.classList.toggle('named',labels);
  stage.classList.toggle('detail',open&&zoom);
  id('floorLayer').setAttribute('aria-hidden',String(!open));
  id('floorToggle').setAttribute('aria-pressed',String(open));
  id('floorAction').textContent=open?'Show roof':'Floor plan view';
  id('viewLabel').textContent=open?'FLOOR PLAN':'HOUSE VIEW';
  id('roomToggle').hidden=id('zoomPlan').hidden=!open;
  id('roomToggle').setAttribute('aria-pressed',String(labels));
  id('zoomPlan').setAttribute('aria-pressed',String(zoom));
  id('zoomPlan').textContent=zoom?'Zoom out':'Zoom in';
 }
 id('floorToggle').onclick=()=>{open=!open;zoom=false;draw()};
 id('roomToggle').onclick=()=>{labels=!labels;draw()};
 id('zoomPlan').onclick=()=>{zoom=!zoom;draw()};
 draw();
})();
