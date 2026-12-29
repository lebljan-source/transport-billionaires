'use strict';
// Pure simulation. All persistent values are JSON, positions are local km.
globalThis.Transport=(()=>{
 const {height,wet,river,distance,clamp,places}=World;
 const byId=new Map(places.map(p=>[p.id,p])),place=id=>byId.get(id);
 const stopTypes={road:['Zastávka',600],rail:['Nádraží',3200],sea:['Přístav',6200],air:['Letiště',14900]};
 const people='cestující',mail='pošta';
 const E=Economy,{fleet}=E;
 const recipes={uhlí:'ocel',ruda:'ocel',ocel:'stroje',obilí:'mouka',ropa:'palivo',dřevo:'nábytek'};
 const products=['ocel','stroje','mouka','palivo','nábytek'];
 const keys=Object.keys(fleet);
 function create(){return {...E.init(),cash:250000,next:1,version:0,stops:[],edges:[],lines:[],stocks:{},income:0,delivered:{},time:0,last:null}}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),mix=(a,b,t)=>a+(b-a)*t;
 function point(a,b,t){return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y||0,b.y||0,t)}}
 function segment(q,a,b){const t=clamp(((q.x-a.x)*(b.x-a.x)+(q.z-a.z)*(b.z-a.z))/(dist(a,b)**2||1),0,1);return dist(q,point(a,b,t))}
 function nearest(list,q,r){let best;for(const s of list){const d=dist(q,s);if(d<r){best=s;r=d}}return best}
 const stop=(s,id)=>s.stops.find(x=>x.id===id);
 function station(s,p,kind,q,snap){
  if(!p?.id||!stopTypes[kind]||!q||!(Math.hypot(q.x,q.z)<4.96))return {error:'Stav do 5 km od středu místa.'};
  const local=s.stops.filter(a=>a.pid===p.id);
  const found=nearest(local.filter(a=>a.kind===kind),q,.16);
  if(snap&&found)return found;
  let {x,z}=q;
  if(kind==='sea'){
   if(!p.pop&&p.kind!=='přístav')return {error:'Přístav patří na řeku ve městě nebo k moři v docích.'};
   x=p.pop?river(p,z):-.71;
   if(Math.abs(x-q.x)>.52)return {error:'Klikni blíž k vodě.'};
  }else if(wet(p,x,z))return {error:'Začni i skonči na souši. Přes vodu vznikne most.'};
  if(local.some(a=>dist(a,{x,z})<((a.kind==='air'||kind==='air')?.37:.16)))return {error:'Příliš blízko jiné stanice.'};
  return {x,z,y:kind==='sea'?0:height(p,x,z)+.017,pid:p.id,kind};
 }
 // Compare the relief with a graded alignment; keep bridge approaches smooth.
 function profile(p,a,b,kind){
  const km=dist(a,b),n=Math.ceil(km/.045),points=[];let bridge=0,tunnel=0;
  for(let i=0;i<=n;i++){
   const t=i/n,q=point(a,b,t),h=height(p,q.x,q.z),water=h<0;
   if(water||h<q.y-.059){q.form='bridge';bridge+=km/n}
   else if(h>q.y+.056){q.form='tunnel';tunnel+=km/n}
   else q.y=Math.max(q.y,h+.015);
   points.push(q);
  }
  for(let i=1;i<n;i++)if(points[i].form!=='tunnel'){
   for(let j=Math.max(1,i-7);j<=Math.min(n-1,i+7);j++)if(points[j].form==='bridge')points[i].y=Math.max(points[i].y,.103-.011*Math.abs(j-i));
   points[i].y=Math.min(points[i].y,a.y+i*.014,b.y+(n-i)*.014);
  }
  return {km,bridge,tunnel,points,cost:Math.ceil((km+bridge*2+tunnel*3.2)*(kind==='rail'?4400:1900))};
 }
 function plan(s,p,kind,start,end){
  const a=station(s,p,kind,start,!!end);if(a.error)return a;
  const stops=a.id?[]:[a];let edge;
  if(end){
   if(!['rail','road'].includes(kind))return {error:'Zde stačí kliknout.'};
   const b=station(s,p,kind,end,true);if(b.error)return b;
   if(dist(a,b)<.22)return {error:'Táhni dál, alespoň 220 m.'};
   if(s.edges.some(e=>[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(b.id)))return {error:'Tento úsek už stojí.'};
   if(!b.id)stops.push(b);
   edge={kind,pid:p.id,a,b,...profile(p,a,b,kind)};
  }
  const cost=(edge?.cost||0)+stops.length*stopTypes[kind][1];
  return {stops,edge,cost,error:s.cash<cost?'Chybí peníze.':null};
 }
 function build(s,...args){const r=plan(s,...args);if(r.error)return r;
  for(const a of r.stops){a.id=s.next++;s.stops.push(a)}
  if(r.edge){const e=r.edge;e.id=s.next++;e.a=e.a.id;e.b=e.b.id;s.edges.push(e)}
  E.book(s,'investment',r.cost);s.version++;return r;
 }
 function hit(s,p,q){return nearest(s.stops.filter(a=>a.pid===p.id),q,.126)||s.edges.find(e=>e.pid===p.id&&segment(q,stop(s,e.a),stop(s,e.b))<.085)}
 function remove(s,obj){
  if(!obj)return 'Klikni na vlastní stavbu.';
  if(obj.id===s.port?.id)return 'Tady stojí kosmodrom.';
  if(s.lines.includes(obj))s.lines.splice(s.lines.indexOf(obj),1);
  else if(s.lines.some(l=>l.a===obj.id||l.b===obj.id||l.edges.includes(obj.id)))return 'Nejdřív zruš linku.';
  else if(s.edges.includes(obj))s.edges.splice(s.edges.indexOf(obj),1);
  else if(s.stops.includes(obj)){
   if(s.edges.some(e=>e.a===obj.id||e.b===obj.id))return 'Nejdřív zbourat připojené úseky.';
   s.stops.splice(s.stops.indexOf(obj),1);
  }else return 'Stavba nenalezena.';
  s.version++;return null;
 }
 // Dijkstra over shared terminals. Crossings without a station are grade-separated in the graph.
 function route(s,a,b){
  if(!a||!b||a===b||a.kind!==b.kind)return {error:'Vyber dvě různé stanice stejného typu.'};
  const p=place(a.pid),q=place(b.pid),external=p!==q,kind=a.kind;
  if(external||kind==='air'||kind==='sea'){
   if(kind==='sea'&&external&&(![p,q].every(x=>x.kind==='přístav')))return {error:'Mezi oblastmi plují lodě jen z mořských doků do doků.'};
   const km=external?distance(p,q):dist(a,b),points=[];
   if(!external)for(let i=0;i<=80;i++){
    const t=i/80,v=point(a,b,t);if(kind==='sea'&&p.pop)v.x=river(p,v.z);
    if(kind==='air')v.y+=Math.sin(t*Math.PI)*.52;points.push(v);
   }
   return {km,external,points,edges:[],fee:external?Math.ceil(km*({rail:130,road:75}[kind]||0)):0};
  }
  const best=new Map([[a.id,0]]),prev=new Map(),open=new Set([a.id]);
  while(open.size){let u;for(const v of open)if(u==null||best.get(v)<best.get(u))u=v;
   if(u===b.id)break;open.delete(u);
   for(const e of s.edges){const v=e.a===u?e.b:e.b===u?e.a:null,d=best.get(u)+e.km;
    if(v&&d<(best.get(v)??Infinity)){best.set(v,d);prev.set(v,{u,e});open.add(v)}
   }
  }
  if(!prev.has(b.id))return {error:'Propoj stanice tažením stejného typu cesty.'};
  const edges=[],points=[];
  for(let v=b.id;v!==a.id;){const {u,e}=prev.get(v);edges.unshift(e.id);const path=e.a===u?e.points:[...e.points].reverse();points.unshift(...path.slice(0,-1));v=u}
  points.push({...b});return {edges,points,km:best.get(b.id),fee:0};
 }
 function options(a,b,vehicle){
  if(!a||!b||!keys.includes(vehicle)||fleet[vehicle][1]!==a.kind||b.kind!==a.kind)return [];
  const p=place(a.pid),q=place(b.pid),out=[];
  const mode=E.classes[vehicle];if(mode==='post')return [mail];
  if(mode!=='goods')out.push(people,mail);
  if(mode!=='public'&&p!==q&&(recipes[p.kind]===q.kind||q.pop&&products.includes(p.kind)))out.push(p.kind);
  return out;
 }
 function launch(s,vehicle,aid,bid,cargo){
  const a=stop(s,aid),b=stop(s,bid),r=route(s,a,b);if(r.error)return r;
  if(!options(a,b,vehicle).includes(cargo))return {error:'Tento vůz nebo cíl náklad nepřijímá.'};
  if(!E.allowed(s,vehicle,a,b))return {error:'Tento stroj ještě není dostupný.'};
  const [,kind,speed,capacity,price]=fleet[vehicle],cost=price+r.fee;
  if(s.cash<cost)return {error:'Chybí peníze na vozidlo a trasu.'};
  const line={id:s.next++,a:aid,b:bid,vehicle,cargo,...r,speed,capacity,cost,dir:1,t:0,wait:1.6,load:0,trips:0,income:0,
   born:s.month,spent:0,duration:Math.max(3,Math.log1p(r.km)*220/speed)};
  line.base=line.duration;s.lines.push(line);E.book(s,'investment',cost);s.version++;return line;
 }
 function fare(km,speed,n,cargo){// Long-haul rates taper above 500 km, and the express premium grows sublinearly.
  const billed=km<=500?km:500+(km-500)*.23;
  const premium=speed<=200?speed:200+Math.sqrt(100*(speed-200));
  return Math.round(n*(4+14*Math.sqrt(billed))*(1+premium/125)*(cargo===people?1:cargo===mail?1.18:1.7))}
 function source(s,l){return stop(s,l.dir===1?l.a:l.b)}
 function stock(s,a,c){
  const id=[people,mail].includes(c)?'t'+a.id:a.pid;
  const bin=s.stocks[id]??={};return bin[c]??=(products.includes(c)?0:48);
 }
 function load(s,l){
  if(l.dir===-1&&![people,mail].includes(l.cargo))return;
  const a=source(s,l),c=l.cargo,n=Math.min(l.capacity,Math.floor(stock(s,a,c)));
  s.stocks[[people,mail].includes(c)?'t'+a.id:a.pid][c]-=n;l.load=n;
 }
 function arrive(s,l){
  l.dir*=-1;l.wait=1.6;l.trips++;const n=l.load;l.load=0;if(!n)return;
  const a=source(s,l),p=place(a.pid),c=l.cargo,value=fare(l.km,l.speed,n,c);
  if(recipes[c]===p.kind){stock(s,a,p.kind);s.stocks[p.id][p.kind]+=n}
  const from=place(stop(s,l.dir===1?l.b:l.a).pid);
  E.supply(s,p,from,c,n);const paid=Math.round(value*E.share(s,from.id));
  s.delivered[c]=(s.delivered[c]||0)+n;l.income+=paid;E.book(s,'sales',paid);s.income+=paid;
  s.last={id:l.id,value:paid,cargo:c,n,time:s.time};
 }
 function step(s,dt){
  if(!(dt>0&&Number.isFinite(dt)))return;
  while(dt>0&&s.month<E.END){
   const end=(s.month+1)*E.MONTH,span=Math.min(dt,end-s.time,1);
   tick(s,span);dt-=span;
   if(s.time>=end){s.time=end;E.close(s)}
   s.record=Math.max(s.record,E.value(s));
  }
 }
 function tick(s,dt){
  s.time+=dt;
  for(const key in s.stocks){const bin=s.stocks[key];for(const c in bin)if(!products.includes(c))bin[c]=Math.min(180,bin[c]+dt*(c===mail?1.7:3.4))}
  for(const l of s.lines){let left=dt;
   while(left>0){
    if(l.wait>0){const t=Math.min(l.wait,left);l.wait-=t;left-=t;if(!l.wait)load(s,l)}
    else{const rest=(l.dir===1?1-l.t:l.t)*l.duration;
     if(left<rest){l.t+=l.dir*left/l.duration;break}
     l.t=l.dir===1?1:0;left-=rest;arrive(s,l);
    }
   }
  }
 }
 return {create,profile,plan,build,stop,hit,remove,segment,point,dist,place,route,options,launch,step,fare,stock,people,mail,fleet,recipes,stopTypes,products};
})();
