'use strict';
// Jeden výpočet pro mapu, plánky i přestavbu. Do potvrzení nezasahuje do profilu.
globalThis.Poloha=(()=>{
 const N=Napojeni;
 function remote(e,a,b){
  const G=Transport,end=(t,u)=>{const p=G.place(t.pid),v=G.exit({...t,dir:t.dir??Corridor.bearing(p,u)},.37);return [World.offset(p,t.x,t.z),World.offset(p,v.x,v.z)]};
  const axis=[...end(a,e.nodes[1]),...e.nodes.slice(1,-1),...end(b,e.nodes.at(-2)).reverse()];
  return {...Corridor.measure(axis,e.mode),aligned:true};
 }
 function adjust(s,r,a,q){
  const G=Transport,p=G.place(a.pid),dir=N.step(q.dir??a.dir??a.suggested??2),at={x:q.x,z:q.z,dir};
  if(r.move)return rebuild(s,r.move,at);
  let next;
  if(r.edges){
   const plan=G.plan(s,p,a.kind,at);if(!plan.stops)return plan;
   const swap=t=>t===a?plan.stops[0]:t,stops=r.stops.map(swap);
   const edges=r.edges.map(e=>{const x=swap(e.a),y=swap(e.b);return {...e,a:x,b:y,...remote(e,x,y)}});
   next=Land.quote(s,{stops,edges,edge:edges[0],cost:edges.reduce((n,e)=>n+e.cost,G.stopTypes[a.kind][1]*stops.length)});
  }else if(r.edge){const e=r.edge;next=G.plan(s,p,a.kind,e.a===a?at:e.a,e.b===a?at:e.b)}
  else next=G.plan(s,p,a.kind,at);
  if(!next.stops)return next;
  const b=next.stops[r.stops.indexOf(a)];if(!b||next.stops.length!==r.stops.length)return {error:'Překrýváš jinou stanici.'};
  if(a.tramStop)b.tramStop=true;
  const error=N.collision(s,p,{...b,dir});return error?{error}:next;
 }
 function rebuild(s,old,q=old){
  const G=Transport,p=G.place(old.pid),rest={...s,stops:s.stops.filter(t=>t!==old),edges:s.edges.filter(e=>e.a!==old.id&&e.b!==old.id)};
  const trial=G.plan(rest,p,old.kind,q);if(!trial.stops)return trial;
  const a=trial.stops[0],error=N.collision(s,p,{...a,dir:q.dir??a.dir});if(error)return {error};
  for(let n=2;n<=Stanice.level(old);n++){const error=Stanice.conflict(s,{...a,id:old.id},n);if(error)return {error}}
  let works=0;const changed=[];
  for(const e of s.edges)if(e.a===old.id||e.b===old.id){
   const x=e.a===old.id?a:G.stop(s,e.a),y=e.b===old.id?a:G.stop(s,e.b);
   if(!e.remote&&G.dist(x,y)<.22)return {error:'Po přesunu by úsek byl příliš krátký.'};
   const next={...e,...(e.remote?remote(e,x,y):G.profile(p,x,y,e.kind))};
   if(!e.remote&&next.points.some(v=>Realty.conflict(s,p,v,.03)))return {error:'Nový úsek by protnul budovu.'};
   changed.push(next);works+=Math.max(0,next.cost-e.cost)+Math.ceil(G.dist(old,a)*250);
  }
  return {...trial,error:null,revision:G.revision(s),move:old,changed,works,cost:trial.cost-Math.floor(G.stopTypes[a.kind][1]*.45)+works};
 }
 function commit(s,r){
  const G=Transport,old=r.move;if(!s.stops.includes(old)||r.revision!==G.revision(s)||r.month!==s.month)return {error:'Přestavbu je třeba přepočítat.'};
  const next={...old,...r.stops[0]};delete next.repair;delete next.face;
  const t={...s,stops:s.stops.map(a=>a===old?next:a),edges:s.edges.map(e=>r.changed.find(x=>x.id===e.id)||e)};
  const lines=[];
  for(const l of s.lines){if(!Linky.ids(l).includes(old.id)&&!l.edges.some(id=>r.changed.some(e=>e.id===id))){lines.push(l);continue}
   const route=l.via?Linky.route(t,l.via,l.paths):G.route({edges:t.edges.filter(e=>l.edges.includes(e.id))},G.stop(t,l.a),G.stop(t,l.b));
   if(route.error||route.buildEdge)return {error:'Přesun by přerušil linku.'};
   const u={...l,...route};Sizes.setup(u,route,Sizes.current(l));u.duration=u.base*l.duration/l.base;lines.push(u);
  }
  Linky.change(s,'Přestavba stanice',r.cost,()=>{
   s.stops[s.stops.indexOf(old)]=next;s.edges.splice(0,s.edges.length,...t.edges);s.lines.splice(0,s.lines.length,...lines);
   Holding.debit(s,'transit',r.cost);Economy.book(s,'investment',r.cost);
  });return {...r,stops:[next]};
 }
 return {adjust,remote,rebuild,commit};
})();
