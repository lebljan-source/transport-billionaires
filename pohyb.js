'use strict';
// Jednotka uložené simulace se nemění. Měsíc má třicet stejných dílů.
globalThis.Pohyb=(()=>{
 const rates=[1,2,8,32,.5],names=['Normální','Rychlé','Velmi rychlé','Přeskočit čekání','Pomalé'];
 const elapsed=(seconds,rate)=>seconds*rate*Economy.MONTH/60;
 const days=units=>units*30/Economy.MONTH;
 function timetable(s,l){
  const r=Valky.ration(s,l),legs=l.marks?l.marks.length-1:1;
  return `Čistá jízda jedním směrem: ${days(l.duration/r).toLocaleString('cs-CZ',{maximumFractionDigits:1})} dne · dokončené oběhy: ${Math.floor(l.trips/(2*legs))}`;
 }
 // Jedna animovaná souřadnice na linku, nikoli na scénu. Nepatří do profilu.
 const rides=new WeakMap(),ends=[0,1];
 const limits={train:[.24,.39],bus:[.16,.245],tram:[.165,.24],ship:[.075,.13],truck:[.17,.255],plane:[.44,.58]};
 const factor=rate=>rate>0?Math.min(1.25,1+.065*Math.log2(rate)):0;
 function state(l){
  let a=rides.get(l);if(a&&a.model===l.vehicle&&a.km===(l.km||1)&&a.marks===(l.marks||ends))return a;
  const kind=Economy.family[l.vehicle],[lo,hi]=limits[kind],km=l.km||1;
  const speed=l.speed||Economy.fleet[l.vehicle][2];
  a={model:l.vehicle,kind,km,marks:l.marks||ends,t:l.t||0,dir:l.dir||1,v:0,wait:l.wait?.85:0,
   cruise:lo+(hi-lo)*speed/(speed+({plane:350,train:155,ship:42}[kind]||47)),bends:[]};
  rides.set(l,a);return a;
 }
 // Převod metriky osy místního modelu do podílu trasy. Oblouk brzdí už před vrcholem.
 function bends(a,points,start,end){
  let len=0,dx=0,dz=0;const turns=[];
  for(let i=1;i<points.length;i++){
   const x=points[i].x-points[i-1].x,z=points[i].z-points[i-1].z,d=Math.hypot(x,z);if(!d)continue;
   if(len&&dx*x/d+dz*z/d<.994)turns.push(len);len+=d;dx=x/d;dz=z/d;
  }
  for(const d of turns)a.bends.push(start+(end-start)*d/len);
 }
 function move(a,dt,d,height,rate,slider,external){
  if(!(dt>0&&rate>0))return;
  if(a.wait>0){a.wait=Math.max(0,a.wait-dt);return}
  if(a.t===1)a.dir=-1;else if(!a.t)a.dir=1;
  const goal=a.dir>0?a.marks.find(t=>t>a.t):a.marks.findLast(t=>t<a.t);
  const remaining=Math.abs(goal-a.t)*a.km,unit=2*Math.tan(21*Math.PI/180)*d/height;
  const map=external&&d>=50,boost=factor(rate)*slider;
  // V mapě jsou místo modelů body. Krátká spojnice nesmí zmizet za jediný snímek.
  const base=map?Math.min(75*unit,a.km/2.5)*a.cruise:Math.min(1,370*unit)*a.cruise;
  const cap=unit*(map?48:215),target=Math.min(cap,base*boost);
  let slow=!map&&a.kind!=='plane'&&a.kind!=='ship'?.86:1;
  if(!map)for(const t of a.bends){const dist=Math.abs(t-a.t)*a.km;if(dist<.22)slow=Math.min(slow,.57+1.4*dist)}
  const acc=target/(a.kind==='plane'?1.25:.72),brake=acc*1.12;
  const want=Math.min(target*slow,Math.sqrt(2*brake*remaining+(brake*dt)**2)-brake*dt);
  const next=Math.min(cap,base*1.6,Math.max(a.v-brake*dt,Math.min(want,a.v+acc*dt)));
  const step=Math.min(cap,base*1.6,(a.v+next)*.5)*dt;
  if(step>=remaining||remaining<1e-8){a.t=goal;a.v=0;a.wait=a.kind==='plane'?1.6:1.05}
  else{a.t+=a.dir*step/a.km;a.v=next}
 }
 let clock=0;
 function frame(s,dt,d,height,rate,slider){
  if(!(rate>0&&dt>0))return;
  clock+=dt*factor(rate)*slider*Math.min(1,d/2.5);
  for(const owner of Cesta.firmy(s))for(const l of owner.lines){
   if(!Safety.blocked(owner,l))move(state(l),dt,d,height,rate,slider,l.external);
  }
 }
 return {rates,names,elapsed,days,timetable,state,move,frame,bends,get clock(){return clock}};
})();
