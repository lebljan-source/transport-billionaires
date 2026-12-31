'use strict';
// Separate the feedback controller from the DOM for deterministic tests.
globalThis.Graphics=(()=>{
 const levels=[
  {label:'Nízká',ratio:.85,pixels:850000,grid:144,shadow:0,mirror:0,hz:0},
  {label:'Střední',ratio:1.15,pixels:1550000,grid:192,shadow:1536,mirror:480,hz:6},
  {label:'Vysoká',ratio:1.65,pixels:2350000,grid:256,shadow:2048,mirror:640,hz:12}
 ];
 const tablet={...levels[0],label:'Slabší tablet',pixels:490000,ratio:.72,grid:112};
 function control(touch=false){
  let slow=0,fast=0,delay=0,level=1,seconds=0;
  return {get current(){return level<0?tablet:levels[level]},set(mode){level=mode==='tablet'?-1:mode==='low'?0:mode==='high'?2:1;slow=fast=delay=seconds=0},
   sample(fps){ // Na dotyku necyklit mezi profily při každé změně scény.
    if(touch){
     slow=fps<48?slow+1:0;
     if(++seconds>=2&&slow>=2&&level>=0){level=-1;return true}
     return false;
    }
    if(delay){delay--;return false}
    slow=fps<52?slow+1:0;fast=fps>=59?fast+1:0;
    if(slow>=2&&level>0)level--;
    else if(fast>=10&&level<2)level++;
    else return false;
    delay=6;fast=slow=0;return true;
   }};
 }
 function setup(resize){
  const $=id=>document.getElementById(id),picker=$('quality'),counter=$('fps'),check=$('showFps'),panel=$('graphics');
  const touch=navigator.maxTouchPoints>0,ctl=control(touch),key='tb.quality';let start=-1,n=0;
  if(touch)picker.value='auto';
  try{const saved=localStorage.getItem(key);if(['tablet','low','medium','high','auto'].includes(saved))picker.value=saved}catch{}
  ctl.set(picker.value);
  function update(){start=-1;n=0;$('effective').textContent='Právě teď: '+ctl.current.label;resize()}
  picker.onchange=()=>{try{localStorage.setItem(key,picker.value)}catch{}ctl.set(picker.value);update()};
  $('options').onclick=()=>{$('effective').textContent='Právě teď: '+ctl.current.label;panel.showModal()};
  check.onchange=()=>{counter.hidden=!check.checked};
  addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.matches('input,textarea,select,[contenteditable]'))check.click()});
  document.addEventListener('visibilitychange',()=>{start=-1;n=0});
  return {get current(){return ctl.current},frame(t){
   if(start<0||document.hidden){start=t;n=0;return}
   n++;if(t-start<1000)return;
   const fps=n*1000/(t-start);start=t;n=0;
   if(!counter.hidden)counter.textContent=Math.round(fps)+' sn./s · '+ctl.current.label;
   if(picker.value==='auto'&&ctl.sample(fps))update();
  }};
 }
 return {control,setup};
})();
