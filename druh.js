'use strict';
// Rozpracovaná volba nepatří do uloženého světa.
globalThis.Druh=(()=>{
 const labels={bus:'Autobus',tram:'Tramvaj',train:'Vlak',ship:'Loď',plane:'Letadlo'};
 const tracks={bus:'road',tram:'rail',train:'rail',ship:'sea',plane:'air'};
 const tools={road:'bus',busStop:'bus',tramStop:'tram',station:'train',rail:'train',fast:'train',air:'plane',sea:'ship'};
 const family=a=>a?.tramStop?'tram':({road:'bus',rail:'train',air:'plane',sea:'ship'})[a?.kind];
 function selection(){
  let type=null,ids=[];
  function clear(){type=null;ids=[]}
  function choose(f,a,b){clear();if(!tracks[f])return;type=f;
   if(a?.kind===tracks[f]){ids=[a.id];if(b&&b!==a&&a.kind===b.kind)ids.push(b.id)}
  }
  return {clear,choose,tool:k=>choose(tools[k]),pick:(a,b)=>choose(family(a),a,b),get type(){return type},get ids(){return ids.slice()}};
 }
 function choices(s,a,want){
  const group=Napojeni.group(s,a),out=group.map(stop=>({stop,type:family(stop)}));
  if(['bus','tram'].includes(want)&&family(group[0])!=='bus'&&!out.some(x=>x.type===want))out.push({build:group[0],type:want});
  return out;
 }
 // Přímá místní cesta používá běžnou cenu, kontrolu pozemku i historii stavby.
 function access(s,hub,type,from){
  const G=Transport,p=G.place(hub.pid),kind=tracks[type];
  if(!['bus','tram'].includes(type)||!s.stops.includes(hub)||hub.idle)return {error:'Vyber vlastní stanici.'};
  const start=from?.kind===kind&&from.pid===hub.pid?from:null;
  const angle=start?Math.atan2(start.z-hub.z,start.x-hub.x):0;
  for(const r of [.49,.57,.4])for(let i=0;i<16;i++){
   const t=angle+i*Math.PI/8,q={x:hub.x+r*Math.cos(t),z:hub.z+r*Math.sin(t)};
   const plan=G.plan(s,p,kind,start||q,start?q:undefined),a=plan.stops?.[0];
   if(!a||plan.error||plan.stops.length!==1)continue;
   if(type==='tram')a.tramStop=true;
   if(Napojeni.group({...s,stops:[...s.stops,a]},a)[0]!==hub)continue;
   const dir=a.dir??(Math.round(Math.atan2(start.x-a.x,a.z-start.z)*4/Math.PI)+8)%8;
   if(!Napojeni.collision(s,p,{...a,dir}))return plan;
  }
  return {error:'Pro zastávku a přístup není místo nebo rozpočet. Zkus jiné umístění do 610 m.'};
 }
 return {labels,tracks,tools,family,selection,choices,access};
})();
