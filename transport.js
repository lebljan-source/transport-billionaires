'use strict';
// Pure simulation. All persistent values are JSON, positions are local km.
if(typeof module!=="undefined"&&module.exports){require("./napojeni");require("./stanice");require("./poloha");require("./demand");require("./cesta");}
if(typeof module!=='undefined'&&module.exports){require('./sizes');require('./smes')}
globalThis.Transport=(()=>{
 const {height,wet,river,distance,clamp,places}=World;
 const byId=new Map(places.map(p=>[p.id,p])),place=id=>byId.get(id);
 const stopTypes={road:['Zastávka',600],rail:['Nádraží',3200],sea:['Přístav',6200],air:['Letiště',14900]};
 const people='cestující',mail='pošta';
 const E=Economy,{fleet}=E;
 const recipes={uhlí:'ocel',ruda:'ocel',ocel:'stroje',obilí:'mouka',ropa:'palivo',dřevo:'nábytek'};
 const products=['ocel','stroje','mouka','palivo','nábytek'];
 const keys=Object.keys(fleet);
 function create(d){if(d==='trial'){const s=create(0);s.racing=false;s.market.trial=true;return s}const market=Market.init(d,d==null),cash=Market.rules({market}).capital;return {...E.init(),park39:true,ad:null,koleje23:true,market,racing:d!=null,assets:[],cash,record:cash,next:1,version:0,stops:[],edges:[],lines:[],depot:[],plots24:[],stocks:{},income:0,delivered:{},time:0,last:null}}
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
   if(!Number.isFinite(x)||Math.abs(x-q.x)>.52)return {error:'Klikni blíž k vodě.'};
  }else if(wet(p,x,z))return {error:'Začni i skonči na souši. Přes vodu vznikne most.'};
  if(s.market.bot==null&&Market.others(s).some(b=>b.stops.some(a=>a.pid===p.id&&dist(a,{x,z})<(kind==="air"?.55:.21))))return {error:"Tady stojí cizí stanice. Zvol sousední místo."};
  if(local.some(a=>dist(a,{x,z})<((a.kind==='air'||kind==='air')?.37:.16)))return {error:'Příliš blízko jiné stanice.'};
  if(Realty.conflict(s,p,{x,z},kind==="air"?.36:.065))return {error:"Pozemek už má budovu."};
  return {x,z,y:kind==='sea'?0:height(p,x,z)+.017,pid:p.id,kind};
 }
 // Compare the relief with a graded alignment; keep bridge approaches smooth.
 const exit=(a,d)=>({x:a.x+Math.sin(a.dir*Math.PI/4)*d,z:a.z-Math.cos(a.dir*Math.PI/4)*d,y:a.y});
 function directions(p,a,choices=[0,1,2,3,4,5,6,7]){return choices.filter(dir=>{
  const q={...a,dir};
  if(a.kind==='air'){
   for(let i=-9;i<=9;i++)for(const dz of [-.072,0,.072]){
    const u=exit({...exit(q,i*.04),dir:dir+2},dz);
    if(wet(p,u.x,u.z)||Math.abs(height(p,u.x,u.z)+.017-a.y)>.04)return false;
   }
  }else if(a.kind==='sea'){
   if(!p.pop)return dir>=5&&dir<=7;
   for(const d of [.07,.14,.21,.28]){const u=exit(q,d);if(!wet(p,u.x,u.z))return false}
  }return true;
 })}
 function profile(p,a,b,kind){
  if(a.dir==null&&b.dir==null)return straight(p,a,b,kind);
  const d=Math.min(.18,dist(a,b)*.24),via=[a];
  for(const s of [a,b])if(s.dir!=null)via.push(exit(s,d));via.push(b);
  const points=[];let km=0,bridge=0,tunnel=0;
  for(let i=1;i<via.length;i++){
   const r=straight(p,via[i-1],via[i],kind);km+=r.km;bridge+=r.bridge;tunnel+=r.tunnel;points.push(...r.points.slice(i>1?1:0));
  }
  return {km,bridge,tunnel,points,cost:Math.ceil((km+bridge*2+tunnel*3.2)*(kind==='rail'?4400:1900))};
 }
 function straight(p,a,b,kind){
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
  if(Dejiny.blocked(s,{pid:p?.id,kind}))return {error:'Soukromá doprava je zde nyní omezená.'};
  const a=station(s,p,kind,start,!!end);if(a.error)return a;
  if(!a.id&&(!end||start.dir!=null)){
   const dirs=directions(p,a);if(!dirs.length)return {error:'Tady není prostor pro bezpečný vjezd. Zkus jiné místo.'};
   a.dir=start.dir!=null&&directions(p,a,[start.dir]).length?Napojeni.step(start.dir):dirs[0];
  }
  const stops=a.id?[]:[a];let edge;
  if(end){
   if(!['rail','road'].includes(kind))return {error:'Zde stačí kliknout.'};
   const b=station(s,p,kind,end,true);if(b.error)return b;
   if(dist(a,b)<.22)return {error:'Táhni dál, alespoň 220 m.'};
   if(s.edges.some(e=>[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(b.id)))return {error:'Tento úsek už stojí.'};
   if(!b.id){if(end.dir!=null)b.dir=Napojeni.step(end.dir);stops.push(b)}
   edge={kind,pid:p.id,a,b,...profile(p,a,b,kind)};
  }
  if(edge?.points.some(q=>Realty.conflict(s,p,q,.03)))return {error:"Trasa vede přes budovu."};
  const cost=(edge?.cost||0)+stops.length*stopTypes[kind][1];
  const r=Land.quote(s,{stops,edge,cost});if(r.cost>s.cash)r.error='Chybí peníze.';return r;
 }
 // Only keep the affected objects. Replacing the profile replaces the stops array,
 // even though the renderer keeps the same game object. No history in TB-1 exports.
 const journals=new WeakMap(),used=new WeakSet();
 function journal(s){
  if(!journals.has(s.stops))journals.set(s.stops,{undo:[],redo:[],epoch:0});
  return journals.get(s.stops);
 }
 const epoch=s=>journal(s).epoch;
 function label(item){
  if(!item.points)return stopTypes[item.kind][0];
  return [item.kind==='rail'?'Koleje':'Silnice',item.bridge&&'most',item.tunnel&&'tunel'].filter(Boolean).join(' + ');
 }
 function remember(s,stops,edge,cost,erase=false,index=-1,edges=edge?[edge]:[],asset=null,network=null,upgrade=null){
  const h=journal(s),item=upgrade?.a||network?.link||asset||edge||stops[0];
  const count=erase?0:stops.length+edges.length;
  const debit=erase?null:Holding.debit(s,network?"tel":Holding.owner(asset),cost);
  h.undo.push({upgrade,network,debit,asset,stops,edge,edges,cost,erase,index,month:s.month,next:s.next,count,
   name:upgrade?upgrade.name:network?Telecom.tech[item.kind][0]:(erase?'Bourání: ':'')+(asset?Realty.types[asset.kind].name:label(item)),city:place(item.pid).name});
  if(h.undo.length>50)h.undo.shift();
  h.redo.length=0;h.epoch++;s.version++;
 }
 function build(s,...args){return accept(s,plan(s,...args))}
 function accept(s,r){
  if(r.error)return r;
  const reason=Dejiny.refuse(s,r);if(reason)return {error:reason};
  if(r.cost>s.cash)return {error:'Chybí peníze.'};
  if(r.revision!=null&&(r.revision!==Transport.revision(s)||r.month!==s.month))return {error:'Návrh už neplatí.'};
  if(!Holding.allowed(s,r.link?"tel":Holding.owner(r.asset),r.cost))return {error:'Chybí volné peníze na vklad či stavbu. Uvolni rozpočet ve Firmě.'};
  if(r.move)return Poloha.commit(s,r);
  if(r.link){Telecom.apply(s,r,true);E.book(s,'investment',r.cost);remember(s,[],null,r.cost,false,-1,[],null,r);return r}
  if(r.asset){const a=r.asset;
   if(r.revision!==Transport.revision(s)||s.assets.includes(a)||r.month!==s.month||r.cost!==a.cost||s.assets.some(b=>!Land.lot(b)&&b.pid===a.pid&&Realty.covers(b,a.x,a.z)))return {error:"Návrh už neplatí."};
   s.assets.push(a);E.book(s,"investment",r.cost);remember(s,[],null,r.cost,false,-1,[],a);return r;
  }
  const edges=r.edges||(r.edge?[r.edge]:[]);
  if(r.stops.some(a=>a.id)||edges.some(e=>e.id||[e.a,e.b].some(a=>!r.stops.includes(a)&&!s.stops.includes(a))))return {error:'Návrh už neplatí.'};
  for(const a of r.stops){a.built=s.month;a.id=s.next++;if(s.market.bot!=null)a.yard=true;s.stops.push(a)}
  for(const e of edges){if(e.remote&&s.market.bot!=null)e.lane=.18*(1+s.market.bot);e.built=s.month;e.id=s.next++;e.a=e.a.id;e.b=e.b.id;s.edges.push(e)}
  E.book(s,'investment',r.cost);remember(s,r.stops,r.edge,r.cost,false,-1,edges);return r;
 }
 function hit(s,p,q){return nearest(s.stops.filter(a=>a.pid===p.id),q,.126)||s.edges.find(e=>!e.remote&&e.pid===p.id&&e.points.some((b,i)=>i&&segment(q,e.points[i-1],b)<.085))}
 function remove(s,obj){
  if(Valky.held(s,obj))return 'Vozidlo není k dispozici.';
  if(obj?.damage)return "Nejdřív proveď opravu ve Firmě.";
  if(!obj)return 'Klikni na vlastní stavbu.';
  if(obj.id===s.port?.id)return 'Tady stojí kosmodrom.';
  if(s.lines.includes(obj)&&Odchod.restricted(s,stop(s,obj.a)?.pid))return Odchod.redirect;
  if(s.lines.includes(obj)){E.book(s,'resale',E.prodej(s,obj));s.lines.splice(s.lines.indexOf(obj),1);s.version++;return null}
  if(s.lines.some(l=>Linky.ids(l).includes(obj.id)||l.edges.includes(obj.id)))return 'Nejdřív zruš linku.';
  const edge=s.edges.includes(obj),list=edge?s.edges:s.stops,index=list.indexOf(obj);
  if(index<0)return 'Stavba nenalezena.';
  if(!edge&&s.edges.some(e=>e.a===obj.id||e.b===obj.id))return 'Nejdřív zbourat připojené úseky.';
  list.splice(index,1);remember(s,edge?[]:[obj],edge?obj:null,0,true,index);return null;
 }
 // Undo only the transaction, not the clock, other lines, loans or deliveries.
 function blocked(s,t,redo){
  if(t.month!==s.month||s.month>=E.END)return 'Herní měsíc skončil.';
  if(t.guard)return t.guard();
  const {stops,edges}=t;
  if(redo&&t.debit&&!Holding.allowed(s,t.debit.k,t.cost))return 'Chybí peníze.';
  if(t.upgrade){
   for(const x of t.upgrade.items){
    if(!s.stops.includes(x)&&!s.edges.includes(x)||!!x.expanded===redo)return 'Stavba se změnila.';
    if(!redo&&s.lines.some(l=>l.size==='L'&&!['bus','tram'].includes(E.family[l.vehicle])&&[...(l.via||[l.a,l.b]),...l.edges].includes(x.id)))return 'Rozšíření využívá linka.';
   }
   return;
  }
  if(t.network)return;
  if(t.asset&&Telecom.node(t.asset)&&!redo&&s.holding.links.some(l=>[l.a,l.b].includes(Telecom.key(t.asset))))return 'Na bod navazuje vedení.';
  if(t.asset&&Land.lot(t.asset)&&!redo&&Land.occupied(s,t.asset))return 'Pozemek už je využitý.';
  if(t.asset)return s.assets.includes(t.asset)===redo?"Stavba se změnila.":undefined;
  if(t.erase===redo){ // removing assets
   if(!t.erase&&(edges.some(e=>used.has(e))||stops.some(a=>used.has(a))))return 'Stavbu už využila linka.';
   if(stops.some(a=>s.port?.id===a.id))return 'Na letišti stojí kosmodrom.';
   if(edges.some(e=>!s.edges.includes(e))||stops.some(a=>!s.stops.includes(a)))return 'Stavba už nestojí.';
   if(stops.some(a=>s.edges.some(e=>!edges.includes(e)&&(e.a===a.id||e.b===a.id))))return 'Navazuje další úsek.';
   if(s.lines.some(l=>edges.some(e=>l.edges.includes(e.id))||stops.some(a=>a.id===l.a||a.id===l.b)))return 'Stavbu využívá linka.';
  }else{
   const exists=id=>stop(s,id)||stops.find(a=>a.id===id);
   if(edges.some(edge=>!exists(edge.a)||!exists(edge.b)))return 'Chybí koncová stanice.';
   if(edges.some(edge=>s.edges.some(e=>[e.a,e.b].includes(edge.a)&&[e.a,e.b].includes(edge.b))))return 'Úsek už stojí.';
   if(stops.some(a=>s.stops.some(b=>a.pid===b.pid&&dist(a,b)<([a.kind,b.kind].includes('air')?.37:.16))))return 'Místo je obsazené.';
  }
 }
 function candidate(s,redo){
  const stack=journal(s)[redo?'redo':'undo'];let reason='';
  for(let i=stack.length-1;i>=0;i--){
   const t=stack[i],why=blocked(s,t,redo);
   if(!why)return {i,name:t.name,city:t.city,cost:t.cost,reason};
   if(!reason)reason=why;
   if(redo||t.month!==s.month)break;
  }
  return {error:reason||(redo?'Není co opakovat.':'Není co vrátit.'),reason};
 }
 function replay(s,redo){
  const r=candidate(s,redo);if(r.error)return r;
  const h=journal(s),[t]=(redo?h.redo:h.undo).splice(r.i,1),{stops,edge,edges}=t;
  if(t.apply){t.apply(redo);(redo?h.undo:h.redo).push(t);h.epoch++;return r}
  if(t.upgrade){for(const x of t.upgrade.items)if(redo)x.expanded=true;else delete x.expanded}
  else if(t.network)Telecom.apply(s,t.network,redo);
  else if(t.asset){if(redo)s.assets.push(t.asset);else s.assets.splice(s.assets.indexOf(t.asset),1)}
  else if(t.erase===redo){
   for(const edge of edges)s.edges.splice(s.edges.indexOf(edge),1);
   for(const a of stops)s.stops.splice(s.stops.indexOf(a),1);
   if(!redo&&s.next===t.next)s.next-=t.count;
  }else if(t.erase){
   (edge?s.edges:s.stops).splice(t.index,0,edge||stops[0]);
  }else{
   // Skipping a used step may leave later IDs in the network.
   for(const a of [...stops,...edges]){
    const list=edges.includes(a)?s.edges:s.stops,i=list.findIndex(b=>b.id>a.id);
    list.splice(i<0?list.length:i,0,a);
   }
   s.next=Math.max(s.next,t.next);
  }
  Holding.restore(s,t.debit,redo);E.book(s,'investment',redo?t.cost:-t.cost);
  (redo?h.undo:h.redo).push(t);h.epoch++;s.version+=redo?1:-1;return r;
 }
 // Dijkstra over shared terminals. Crossings without a station are grade-separated in the graph.
 function route(s,a,b,existing=false){
  if(a?.idle||b?.idle||s.edges.some(e=>e.idle&&[e.a,e.b].includes(a?.id)&&[e.a,e.b].includes(b?.id)))return {error:'Nejdřív obnov odstavenou stavbu.'};
  if(s.edges.some(e=>e.idle)||s.stops?.some(t=>t.idle)){
   const closed=new Set(s.stops?.filter(t=>t.idle).map(t=>t.id));
   s={...s,stops:s.stops?.filter(t=>!t.idle),edges:s.edges.filter(e=>!e.idle&&!closed.has(e.a)&&!closed.has(e.b))};
  }
  if(s.stops&&(!s.stops.includes(a)||!s.stops.includes(b)))return {error:"Vyber vlastní stanice."};
  if(!a||!b||a===b||a.kind!==b.kind)return {error:'Vyber dvě různé stanice stejného typu.'};
  const p=place(a.pid),q=place(b.pid),external=p!==q,kind=a.kind;
  if(kind==='air'||kind==='sea'||external&&!s.edges.some(e=>e.remote))return lease();
  function lease(){
   if(external&&s.stops&&["rail","road"].includes(kind)){
    if(existing)return {error:'Chybí úsek. Nejdřív ho postav.'};
    const e=Cesta.spoj(a,b);if(!e)return {error:"Nenalezena souvislá pozemní cesta."};
    const r={km:e.km,external,points:[],edges:[],fee:e.cost+Cesta.krizeni(s,e)};
    Object.defineProperty(r,"buildEdge",{value:e});return r;
   }
   // Mezi hotovými přístavy počítáme i říční spojení jako schematický koridor.
   const km=external?distance(p,q):dist(a,b),points=[];
   if(!external)for(let i=0;i<=80;i++){
    const t=i/80,v=point(a,b,t);if(kind==='sea'&&p.pop){v.x=river(p,v.z);if(!Number.isFinite(v.x))return {error:'Chybí souvislý vodní tok.'}}
    if(kind==='air')v.y+=Math.sin(t*Math.PI)*.52;points.push(v);
   }
   return {km,external,points,edges:[],fee:external?Math.ceil(km*({rail:130,road:75}[kind]||0)):0};
  }
  const best=new Map([[a.id,0]]),prev=new Map(),open=new Set([a.id]);
  while(open.size){let u;for(const v of open)if(u==null||best.get(v)<best.get(u))u=v;
   if(u===b.id)break;open.delete(u);
   for(const e of s.edges){if(!external&&e.remote)continue;const v=e.a===u?e.b:e.b===u?e.a:null,d=best.get(u)+e.km;
    if(v&&d<(best.get(v)??Infinity)){best.set(v,d);prev.set(v,{u,e});open.add(v)}
   }
  }
  if(!prev.has(b.id))return external?lease():{error:'Propoj stanice tažením stejného typu cesty.'};
  const edges=[],points=[];
  for(let v=b.id;v!==a.id;){const {u,e}=prev.get(v);edges.unshift(e.id);const path=e.a===u?e.points:[...e.points].reverse();points.unshift(...path.slice(0,-1));v=u}
  if(external){
   const r={edges,points:[],external:true,km:best.get(b.id),fee:0};
   if(s.edges.some(e=>edges.includes(e.id)&&e.mode==='fast'))r.fast=true;
   return r;
  }
  const end={...b};delete end.yard;points.push(end);return {edges,points,km:best.get(b.id),fee:0};
 }
 function options(a,b,vehicle,s){
  if(!a||!b||!keys.includes(vehicle)||fleet[vehicle][1]!==a.kind||b.kind!==a.kind)return [];
  const p=place(a.pid),q=place(b.pid),out=[];
  if(vehicle==='tanker')return p!==q&&p.kind==='přístav'&&q.kind==='přístav'?['ropa']:[];
  const mode=['plane','jet','rocket'].includes(vehicle)?null:E.classes[vehicle];if(mode==='post')return [mail];
  if(mode!=='goods')out.push(people,mail);
  if(mode!=="public"&&p.pop&&q.pop&&(p===q||['plane','ship','train'].includes(E.family[vehicle]))&&(!s||s.assets.some(x=>Realty.producer(x)&&Realty.ready(s,x)&&Realty.near(x,a,.95)&&nearest(s.stops.filter(t=>t.pid===x.pid),x,.95)===a)))out.push("zboží");
  if(mode!=='public'&&p!==q&&(recipes[p.kind]===q.kind||q.pop&&products.includes(p.kind)))out.push(p.kind);
  if(mode!=="public"&&p!==q&&q.kind==="přístav"&&products.includes(p.kind))out.push(p.kind);
  if(mode!=="public"&&p.kind==="přístav"&&(q.pop||q.kind==="přístav"&&p!==q))out.push("kontejnery");
  if(mode!=='public'&&p.pop&&q.pop)out.push(...Farms.options(s,a,b));
  if(vehicle==='freighter'&&p.kind==='přístav'&&q.kind==='přístav'&&p!==q)return ['obilí'];
  return out;
 }
 function enlarge(s,a){
  if(!s.stops.includes(a)||a.idle||a.expanded||!Market.capacity(a)||s.market.lost||s.month>=E.END)return {error:'Stanici nelze rozšířit.'};
  const error=Stanice.conflict(s,a,2);if(error)return {error};
  const [name,cost]=Sizes.requirements[a.kind];if(!Holding.allowed(s,'transit',cost))return {error:'Chybí peníze.'};
  a.expanded=true;E.book(s,'investment',cost);remember(s,[],null,cost,false,-1,[],null,null,{items:[a],name,a});return {cost};
 }
 function expand(s,vehicle,aid,bid,size,cars,line){
  const a=stop(s,aid),b=stop(s,bid),r=line||route(s,a,b),x=Sizes.spec(vehicle,size,cars);
  if(!a||!b||r.error||!x||x.kind!==a.kind||!E.allowed(s,vehicle,a,b)||line&&(!s.lines.includes(line)||line.a!==aid||line.b!==bid))return {error:'Neplatná trasa.'};
  const plan=Sizes.needs(s,a,b,r,x),{items,cost,name}=plan;
  if(plan.error||!cost||!Holding.allowed(s,'transit',cost))return {error:plan.error||'Rozšíření není nutné nebo chybí peníze.'};
  for(const item of items)if(!item.points){const error=Stanice.conflict(s,item,2);if(error)return {error}}
  for(const item of items)item.expanded=true;
  E.book(s,'investment',cost);remember(s,[],null,cost,false,-1,[],null,null,{items,name,a});return plan;
 }
 function replace(s,l,size,cars,id=l.vehicle){
  if(Valky.held(s,l))return {error:'Vozidlo není k dispozici.'};
  if(l.damage)return {error:"Nejdřív proveď opravu ve Firmě."};
  if(!s.lines.includes(l))return {error:'Linka už neexistuje.'};
  if(id!==l.vehicle&&!Smes.active(l).every(c=>Sizes.offer(s,stop(s,l.a),stop(s,l.b),l,c,l.vehicle).includes(id)))return {error:'Tento typ se na linku nehodí.'};
  const x=Sizes.spec(id,size,cars),q=Sizes.needs(s,stop(s,l.a),stop(s,l.b),l,x);
  if(q.error||q.cost)return {error:q.error||q.name};
  if(l.load>x.capacity)return {error:'Počkej na vyložení ve stanici.'};
  const credit=E.prodej(s,l),net=x.price-credit;
  if(!Holding.allowed(s,'transit',net))return {error:'Chybí peníze na doplatek.'};
  E.book(s,'resale',credit);Holding.debit(s,'transit',Math.max(0,net));E.book(s,'investment',x.price);
  Smes.scale(l,x);l.vehicle=id;Sizes.setup(l,l,x);delete l.surplus;l.made=l.born=s.month;l.log39=[[l.income,l.spent]];Valky.order(s,l);journal(s).redo.length=0;s.version++;return l;
 }
 function launch(s,vehicle,aid,bid,cargo,size='M',cars,second=false){
  const a=stop(s,aid),b=stop(s,bid),r=route(s,a,b);if(r.error)return r;
  if(s.lines.length+(s.depot?.length||0)>=500)return {error:'Vozový park je plný.'};
  if(Dejiny.blocked(s,a)||Dejiny.blocked(s,b))return {error:'Trh je pro tuto linku uzavřený.'};
  if(!options(a,b,vehicle,s).includes(cargo))return {error:'Tento vůz nebo cíl náklad nepřijímá.'};
  if(!E.allowed(s,vehicle,a,b))return {error:'Tento stroj ještě není dostupný.'};
  const x=Sizes.spec(vehicle,size,cars),q=Sizes.needs(s,a,b,r,x);if(q.error||q.cost)return {error:q.error||q.name};
  const surplus=second&&Valky.used(s,a,b,x);if(second&&!surplus)return {error:'Ojetina není k dispozici.'};
  const cost=(surplus?surplus.price:x.price)+r.fee;
  if(!Holding.allowed(s,"transit",cost))return {error:'Chybí peníze na vozidlo a trasu.'};
  if(r.buildEdge){const e=r.buildEdge;if(s.market.bot!=null)e.lane=.18*(1+s.market.bot);if(x.size==="L"&&e.kind==="road")e.expanded=true;e.id=s.next++;e.built=s.month;s.edges.push(e);r.edges.push(e.id);r.fee=0}
  const line={id:s.next++,a:aid,b:bid,vehicle,cargo,...r,dir:1,t:0,wait:1.6,load:0,trips:0,income:0,
   built:s.month,log39:[[0,0]],made:surplus?surplus.born:s.month,born:surplus?surplus.born:s.month,spent:0};Sizes.setup(line,r,x);if(surplus)line.surplus=true;
  // Lines and construction share the ID sequence. A launch starts a new branch.
  journal(s).redo.length=0;
  used.add(a);used.add(b);
  for(const id of line.edges){const e=s.edges.find(x=>x.id===id);used.add(e);used.add(stop(s,e.a));used.add(stop(s,e.b))}
  Holding.debit(s,'transit',cost);a.yard=true;line.base=line.duration;Valky.order(s,line);s.lines.push(line);E.book(s,'investment',cost);s.version++;return line;
 }
 function source(s,l){return stop(s,l.dir===1?l.a:l.b)}
 function stock(s,a,c){
  const id=[people,mail,"zboží"].includes(c)?'t'+a.id:a.pid;
  const bin=s.stocks[id]??={};return bin[c]??=(products.includes(c)||c==="zboží"||Demand.human(c)?0:48);
 }
 function load(s,l){
  if(l.dir===-1&&![people,mail].includes(l.cargo))return;
  const a=source(s,l),c=l.cargo;
  if(Demand.human(c)){l.load=Demand.board(s,l);return}
  if(!Demand.accepts(s,l))return false;
  // U nákladu omez odběr ze skladu, ne už naložené zboží.
  const limit=Math.min(l.capacity,Math.floor(l.capacity*Market.slots(s,l)),Math.round(l.capacity*Obsluha.factor(s,a.id,c)*Valky.demand(s,l)*Cykly.route(s,l)));
  const trip={...l,capacity:Math.min(limit,l.capacity-l.load),load:0};
  if(trip.capacity>0)loadFreight(s,trip,a,c);
  if(trip.load&&trip.picked!=null)l.picked=l.load?Math.min(l.picked??trip.picked,trip.picked):trip.picked;
  l.load+=trip.load;return true;
 }
 function loadFreight(s,l,a,c){
  if(place(a.pid).pop&&Farms.cargo.includes(c))return Farms.load(s,l,a);
  if(c==="zboží"){for(const t of Napojeni.group(s,a)){
   const n=Math.min(l.capacity-l.load,Math.floor(stock(s,t,c)));s.stocks["t"+t.id][c]-=n;Obsluha.pick(s.industry,"t"+t.id,n);l.load+=n;
  }return}
  const n=Math.min(l.capacity,Math.floor(stock(s,a,c)));
  s.stocks[[people,mail,"zboží"].includes(c)?'t'+a.id:a.pid][c]-=n;Obsluha.pick(s.industry,a.pid,n);l.load=n;
 }
 function arrive(s,l){
  l.dir*=-1;const a0=source(s,l);l.wait=1.6;
  if(a0.kind==='rail'&&s.holding.fund.tel!=null)l.wait/=1+Telecom.signal(s,a0.pid)*.65+Telecom.stats(s).nav*.28;l.trips++;Cesta.plat(s,l);if(l.mix)return Smes.arrive(s,l,deliver);const n=l.load;l.load=0;if(!n)return;
  deliver(s,l,n);
 }
 function deliver(s,l,n){
  const a=source(s,l),p=place(a.pid),c=l.cargo;
  if(!Demand.accepts(s,l)||Demand.human(c)&&!Demand.pair(s,l).interest)return;
  const {count,paid}=Demand.receipt(s,l,n);
  if(recipes[c]===p.kind){const old=stock(s,a,p.kind);s.stocks[p.id][p.kind]=Math.min(Math.max(180,old),old+Obsluha.output(s.industry,p.id,n))}
  const from=place(stop(s,l.dir===1?l.b:l.a).pid);
  if(from.pop&&Farms.cargo.includes(c)){if(!Farms.unload(s,l,a,n))return;Farms.sale(s,l,n)}
  s.market.volume29=(s.market.volume29||0)+count;Scenare.delivery(s,from.name,p.name,l,count);Zakazky.delivery(s,from.id,c,count);
  E.supply(s,p,from,c,n);Realty.supply(s,a,c,n);l.volume=(l.volume||0)+count;
  if(c===people){const k=l.dir===-1?"boardA":"boardB";l[k]=(l[k]||0)+count}
  s.delivered[c]=(s.delivered[c]||0)+n;l.income+=paid;E.book(s,'sales',paid);s.income+=paid;
  if(paid)s.last={id:l.id,value:paid,cargo:c,n:count||n,time:s.time};
 }
 function step(s,dt){
  if(!(dt>0&&Number.isFinite(dt)))return;
  if(s.market.distress&&s.market.bot==null)dt=Math.min(dt,(s.month+1)*E.MONTH-s.time);
  while(dt>0&&!s.market.lost&&s.month<E.END){
   const end=(s.month+1)*E.MONTH,span=Math.min(dt,end-s.time,1);
   tick(s,span);dt-=span;
   if(s.time>=end){s.time=end;E.close(s);if((s.market.distress===1||s.market.warning!=null)&&s.market.bot==null)dt=0}
   s.record=Math.max(s.record,E.value(s));
  }
 }
 function tick(s,dt){
  s.time+=dt;
  for(const key in s.stocks){const bin=s.stocks[key];for(const c in bin)if(!Demand.human(c)&&!products.includes(c)&&c!=="zboží")bin[c]=Math.min(Math.max(180,bin[c]),bin[c]+Obsluha.output(s.industry,key,dt*3.4,false))}
  for(const l of s.lines){if(Safety.blocked(s,l))continue;
   const host=Cesta.host(s,l);if(host&&(host.e.damage||stop(host.t,host.e.a).damage||stop(host.t,host.e.b).damage))continue;let left=dt*Valky.ration(s,l);
   while(left>0){
    if(l.wait>0){const block=1+Kapacita.delay(s,l)*(1+l.duration/1.6),t=Math.min(l.wait*block,left);l.wait=t===l.wait*block?0:l.wait-t/block;left-=t;if(!l.wait){
     const ramp=l.mix?Smes.board(s,l,load):l.via?Linky.board(s,l,load):load(s,l);
     if(l.full&&ramp&&(l.mix||!Demand.human(l.cargo))&&l.load<l.capacity){
      const prev=l.held||0;l.held=prev+1;l.wait=1;
      if(prev<E.MONTH&&l.held>=E.MONTH)Press.publish(s,{month:s.month,pid:stop(s,l.via?l.via[l.marks.indexOf(l.t)]:l.a).pid,tag:'Provoz',headline:`Linka ${l.id} dlouho čeká na náklad`,text:`${l.cargo}: ${l.load}/${l.capacity}. Zkontroluj přísun nebo vypni čekání na plné naložení.`,action:-1});
     }else{if(l.held)l.held=0;l.seats29=(l.seats29||0)+l.capacity;l.used29=(l.used29||0)+l.load}
    }}
    else{const target=l.via?Linky.next(l):l.dir===1?1:0,rest=Math.abs(target-l.t)*l.duration;
     if(left+1e-10<rest){l.t+=l.dir*left/l.duration;break}
     l.t=target;left-=rest;if(l.via&&l.mix)Smes.arrive(s,l,deliver);else if(l.via)Linky.arrive(s,l,deliver);else arrive(s,l);
    }
   }
  }
 }
 function record(s,t){const h=journal(s);h.undo.push(t);if(h.undo.length>50)h.undo.shift();h.redo.length=0;h.epoch++}
 return {enlarge,record,settle(s){const h=journal(s);h.undo.length=h.redo.length=0;h.epoch++;s.version++},revision:s=>s.version+':'+epoch(s),preview:(s,redo=false)=>candidate(s,redo),undo:s=>replay(s,false),redo:s=>replay(s,true),
  create,accept,directions,exit,profile,plan,build,stop,hit,remove,segment,point,dist,place,route,options,expand,replace,launch,step,stock,people,mail,fleet,recipes,stopTypes,products};
})();
if(typeof module!=='undefined'&&module.exports){require('./linky');require('./zazemi');require('./depo')}
