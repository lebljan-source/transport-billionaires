'use strict';
// Rozhodnutí až při zvednutí. Druhý kontakt kdekoliv (i na panelu)
// zneplatní oba prsty až do posledního up. Posun se nikdy nevrátí na klepnutí.
globalThis.mapGestures=function(canvas,api,actions){
 // Dotyk na mapě nesmí syntetickým kliknutím potvrdit ani zrušit právě otevřený návrh.
 let fromMap=false;
 addEventListener("pointerdown",e=>{fromMap=(e.target===canvas||!!e.target.closest('.pin'))&&e.pointerType!=="mouse"},true);
 const down=canvas.onpointerdown,move=canvas.onpointermove,up=canvas.onpointerup;
 const contacts=new Map();let quiet=0,blocked=false;
 const cool=()=>{quiet=performance.now()+180};
 const moved=(a,e)=>Math.hypot(e.clientX-a.x,e.clientY-a.y)>(e.pointerType==='mouse'?5:9);
 function invalidate(){blocked=true;actions.stop();cool()}
 addEventListener('pointerdown',e=>{
  const pin=e.target.closest('.pin'),map=e.target===canvas||!!pin;
  if(!contacts.size)blocked=false;
  const a={map,pin,x:e.clientX,y:e.clientY,time:e.timeStamp,pan:false,drag:false};
  contacts.set(e.pointerId,a);
  if(contacts.size>1)invalidate();
  if(!map)return;
  const eligible=!blocked&&performance.now()>=quiet&&api.stable&&e.button===0&&!e.shiftKey;
  down(e);
  if(eligible)a.intent=pin?'pin':actions.begin(e);
 },true);
 // Piny se chovají jako mapa; přístup klávesnicí zůstává nativní.
 canvas.onpointerdown=null;
 addEventListener('pointermove',e=>{
  const a=contacts.get(e.pointerId);if(!a)return;
  if(!a.drag&&(moved(a,e)||e.getCoalescedEvents?.().some(p=>moved(a,p))))a.drag=true;
  if(!a.map)return;
  if(!blocked&&!a.drag)return;
  if(!blocked&&a.intent==='draw'){api.track(e);actions.draw(e);return}
  a.pan=true;move(e);
 },true);
 canvas.onpointermove=null;
 function finish(e){
  const a=contacts.get(e.pointerId);if(!a)return;
  contacts.delete(e.pointerId);
  if(a.map)up(e);
  if(e.type!=='pointerup'){invalidate();return}
  const tap=!a.drag&&!moved(a,e)&&e.timeStamp-a.time<=350;
  if(blocked||a.pan){actions.stop();cool();return}
  if(!a.map){if(!tap&&e.target.closest('#estimate,#builder,#results'))blocked=true;return}
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  if(!api.stable||!(hit===canvas||hit?.closest('.pin'))){actions.stop();return}
  if(tap&&a.intent==='pin'){a.pin.choose?.(e.pointerType,e);return}
  if(!a.pin&&a.intent&&(tap||a.drag&&a.intent==='draw'))actions.end(e,tap);
  else actions.stop();
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,finish,true);
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
 addEventListener('click',e=>{
  if(e.detail&&(blocked||e.target.closest('.pin')||fromMap&&e.target.closest('#estimate,#dispatch,#choice37,#pick37,#stanice38'))){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 addEventListener('wheel',e=>{if(contacts.size||e.target===canvas||e.target.closest('.pin'))invalidate()},true);
 addEventListener('blur',()=>{for(const pointerId of contacts.keys())up({pointerId});contacts.clear();invalidate()});
 return e=>{up(e);invalidate()};
};
