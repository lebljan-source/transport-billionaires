'use strict';
// TB-24. Vůz má pořád totéž ID. Mezi zastávkami zabírá místo až do svého cíle.
globalThis.Linky=(()=>{
 const G=Transport,E=Economy,D=Demand,ids=l=>l.via||[l.a,l.b],fail=error=>({error});
 const cycle=l=>2*(l.duration+1.6*(ids(l).length-1));
 // Zápis do společné historie. Kopírují se jen změněné seznamy a účty,
 // ne model světa. Původní objekty musí přežít kvůli starším příkazům.
 function snapshot(s){
  const {next,cash,version}=s,book={...s.book},annual={...s.annual},fund={...s.holding.fund};
  const lists=['edges','stops','lines','depot','plots24'].map(k=>[k,s[k]?.slice()]);
  return ()=>{Object.assign(s,{next,cash,version,book:{...book},annual:{...annual}});s.holding.fund={...fund};
   for(const [k,v] of lists)if(!v)delete s[k];else (s[k]??=[]).splice(0,s[k].length,...v)};
 }
 function change(s,name,cost,fn,other){
  const parties=other?[s,other]:[s],take=()=>parties.map(snapshot),before=take(),clock=s.time;
  fn();for(const t of parties)t.version++;
  const after=take(),stamp=()=>parties.map(t=>[t.time,t.version,t.cash,t.next,JSON.stringify(t.holding.fund)]).join('|');let key=stamp();
  if(s.market.bot==null)G.record(s,{name,cost,city:'Doprava',month:s.month,
   guard:()=>s.time!==clock||stamp()!==key?'Síť nebo čas se změnily.':null,
   apply:redo=>{for(const restore of redo?after:before)restore();key=stamp()}});
 }
 function route(s,via,paths){
  if(!Array.isArray(via)||via.length<2||via.length>16||new Set(via).size!==via.length)return fail('Vyber 2 až 16 různých zastávek.');
  const stops=via.map(i=>G.stop(s,i)),r={a:via[0],b:via.at(-1),via,paths:[],marks:[0],km:0,fee:0,edges:[],points:[],external:false,fast:false};
  if(stops.some(a=>!a||a.kind!==stops[0].kind||a.idle))return fail('Stanice chybí nebo je odstavená.');
  for(let i=1;i<via.length;i++){
   // Tady už jen používáme hotové hrany. Nehledat novou silnici při přesunu do jiné sítě.
   const path=paths?.[i-1],t={edges:path?s.edges.filter(e=>path.includes(e.id)):s.edges,stops:s.stops};
   const q=G.route(t,stops[i-1],stops[i],true);if(q.error)return q;
   if(q.buildEdge||path&&path.join(',')!==q.edges.join(',')||['rail','road'].includes(stops[0].kind)&&!q.edges.length)return fail('Chybí úsek.');
   r.km+=q.km;r.marks.push(r.km);r.paths.push(q.edges);r.edges.push(...q.edges);r.external||=!!q.external;r.fast||=!!q.fast;
   if(!r.external)r.points.push(...q.points.slice(i>1?1:0));
  }
  if(r.external)r.points=[];r.marks=r.marks.map(x=>x/r.km);return r;
 }
 function suitable(s,r,l){
  const a=G.stop(s,r.a),b=G.stop(s,r.b),x=Sizes.current(l);
  if(!x||!a||!b||x.kind!==a.kind||!E.allowed(s,l.vehicle,a,b)||l.vehicle==='train'&&r.fast)return false;
  if(l.vehicle==='electric'&&Zazemi.wire(s,r).cost!==0)return false;
  if(Sizes.needs(s,a,b,r,x).cost||ids(r).some(id=>Sizes.needs(s,a,G.stop(s,id),r,x).cost))return false;
  const v=ids(r);return Smes.active(l).every(c=>v.some(i=>v.some(j=>i!==j&&G.options(G.stop(s,i),G.stop(s,j),l.vehicle,s).includes(c))));
 }
 function reset(l,r){const next={...l,...r,held:0,full:!!l.full&&(!!l.mix||!D.human(l.cargo)),t:0,dir:1,wait:1.6,load:0,manifest:[],segments:[],entries:{}};
  for(const k of ['pass','picked','via','paths','marks','departure','transfer','park'])if(!Object.hasOwn(r,k))delete next[k];
  Smes.clear(next);Sizes.setup(next,r,Sizes.current(l));next.duration*=l.duration/l.base||1;return next;
 }
 // Přepočet polohy přes zachované stanice, nikoli podle celkové délky nové linky.
 function continueRun(l,r){const v=reset(l,r),old=ids(l),marks=l.marks||[0,1],at=i=>r.via.indexOf(old[i]);
  const k=marks.indexOf(l.t),i=k>=0?k:marks.findLastIndex(t=>t<l.t),j=k>=0?k:i+1;
  if(at(i)<0||at(j)<0)return v;
  const a=r.marks[at(i)],b=r.marks[at(j)];
  v.t=i===j?a:a+(b-a)*(l.t-marks[i])/(marks[j]-marks[i]);
  const neighbor=at(i+l.dir);v.dir=i!==j?l.dir*Math.sign(b-a):neighbor<0?l.dir:Math.sign(neighbor-at(i));
  if(v.t===1)v.dir=-1;if(v.t===0)v.dir=1;v.wait=l.wait;
  const passengers=l.mix&&!l.via?l.mix.filter(p=>p.load).map(p=>({cargo:p.cargo,n:p.load,picked:p.picked,i:l.dir===1?0:1,j:l.dir===1?1:0})):l.manifest||(l.load?[{i:l.dir===1?0:1,j:l.dir===1?1:0,n:l.load,...(l.picked==null?{}:{picked:l.picked})}]:[]);
  for(const m of passengers){const x=at(m.i),y=at(m.j);if(x<0||y<0||(r.marks[y]-v.t)*v.dir<=0||(r.marks[x]-v.t)*v.dir>0)continue;
   v.manifest.push({...m,i:x,j:y});v.load+=m.n;if(v.mix)v.mix.find(p=>p.cargo===m.cargo).load+=m.n}
  for(const [index,id] of old.entries())if(at(index)>=0)v.entries[id]=l.entries?.[id]??(index===0?l.boardA:l.boardB)??0;
  return v;
 }
 function pair(l,i,j){const a=l.via[i],b=l.via[j];return {...l,a,b,via:null,dir:1,load:0,km:l.km*Math.abs(l.marks[i]-l.marks[j]),external:false}}
 // Průjezd zastávkou: část volné kapacity rezervujeme pro každou poptávanou relaci.
 function board(s,l,load,mixed=false){
  const i=l.marks.indexOf(l.t),orders=[],human=D.human(l.cargo);
  for(let j=i+l.dir;j>=0&&j<l.via.length;j+=l.dir){
   const p=pair(l,i,j),a=G.stop(s,p.a),b=G.stop(s,p.b);p.external=a.pid!==b.pid;
   if(!G.options(a,b,l.vehicle,s).includes(l.cargo))continue;
   if(!human&&!D.accepts(s,p))continue;
   const weight=human?D.pair(s,p).load:1;if(weight>0)orders.push({p,j,weight});
  }
  const free=l.capacity-l.load,total=Math.max(1,orders.reduce((n,x)=>n+x.weight,0));
  for(const {p,j,weight} of orders){let n;
   if(human){const f=free*weight/total+(l.fraction||0);n=Math.min(l.capacity-l.load,Math.floor(f));l.fraction=f-Math.floor(f)}
   else{p.capacity=Math.min(l.capacity-l.load,Math.ceil(free/total));if(!p.capacity)break;load(s,p);n=p.load}
   if(n){const prev=l.manifest.find(m=>m.i===i&&m.j===j);
    if(prev)prev.n+=n;else l.manifest.push({i,j,n,...(p.picked==null?{}:{picked:p.picked})});l.load+=n}
  }
  return (mixed||!human)&&orders.length>0;
 }
 function arrive(s,l,deliver){
  const k=l.marks.indexOf(l.t);l.wait=1.6;l.trips++;
  for(const m of l.manifest)if(m.j===k){
   const p=pair(l,m.i,k);p.external=G.stop(s,p.a).pid!==G.stop(s,p.b).pid;p.picked=m.picked;p.dir=-1;
   deliver(s,p,m.n);l.load-=m.n;
   const paid=p.income-l.income,volume=(p.volume||0)-(l.volume||0);
   for(const key of ['income','volume','fareRest','tonnesRest','spoiled'])if(p[key]!=null)l[key]=p[key];
   if(l.cargo===G.people)l.entries[p.a]=(l.entries[p.a]||0)+volume;
   let rest=paid;const end=Math.max(m.i,k),start=Math.min(m.i,k);
   for(let j=start;j<end;j++){
    const n=j===end-1?rest:Math.floor(paid*(l.marks[j+1]-l.marks[j])/(l.marks[end]-l.marks[start]));
    l.segments[j]=(l.segments[j]||0)+n;rest-=n;
   }
  }
  l.manifest=l.manifest.filter(m=>m.j!==k);if(k===0||k===l.via.length-1)l.dir*=-1;
 }
 function next(l){return l.dir===1?l.marks.find(t=>t>l.t):l.marks.findLast(t=>t<l.t)}
 function plan(s,l,order,estimate=true){
  if(!s.lines.includes(l)||Valky.held(s,l)||l.damage||l.transfer)return fail('Vůz není k dispozici.');
  const t=Market.bind(structuredClone(s)),kind=E.fleet[l.vehicle][1],via=[],items=[];
  if(order.length<2||order.length>16)return fail('Vyber 2 až 16 zastávek.');
  const places=order.map(x=>G.place(typeof x==='number'?G.stop(t,x)?.pid:x));
  if(places.some(x=>!x))return fail('Místo nenalezeno.');
  if(kind==='rail'||kind==='road')for(let i=1;i<places.length;i++){
   if(World.distance(places[i-1],places[i])<=2500)continue;
   const a=G.stop(t,order[i-1]),b=G.stop(t,order[i]);
   if(!a||!b||!G.route({edges:t.edges},a,b).edges?.length)return fail('Dlouhou pozemní stavbu rozděl na úseky do 2 500 km nebo použij loď či letadlo.');
  }
  function build(q){if(q.error)return q;const v=G.accept(t,q);if(!v.error)items.push(v);return v}
  for(const [i,x] of order.entries()){
   const p=places[i];let a=typeof x==='number'?G.stop(t,x):t.stops.find(u=>u.pid===x&&u.kind===kind);
   if(!a){const q=Corridor.plan(t,kind,[p,places[i?i-1:1]]);if(q.error)return q;
    const stop=q.stops.find(x=>x.pid===p.id);if(!stop)return fail('Chybí vhodná stanice.');
    const v=build(Land.quote(t,{stops:[stop],cost:G.stopTypes[kind][1]}));if(v.error)return v;a=stop}
   if(a.kind!==kind||via.includes(a.id)||a.idle)return fail('Vyber jinou aktivní zastávku stejného druhu.');
   if(i){const b=G.stop(t,via.at(-1)),r=G.route(t,b,a);
    // Při vložení nové stanice nejezdi podruhé přes předchozí město.
    const backtrack=b.id>=s.next&&r.edges?.some(id=>id>=s.next);
    if(r.error||r.buildEdge||backtrack){const q=b.pid===a.pid?G.plan(t,p,kind,b,a):Corridor.plan(t,kind,[places[i-1],p]);
     if(q.error)return q;if(q.edge?.remote){q.edge.a=b;q.edge.b=a}
     const v=build(q);if(v.error)return v}
   }via.push(a.id);
  }
  const r=route(t,via);if(r.error)return r;
  const cost=s.cash-t.cash;if(!suitable(t,r,l))return fail('Nevhodná trakce, náklad či velikost. Zkontroluj nástupiště.');
  const line=continueRun(l,r),stops=t.stops.slice(s.stops.length),edges=t.edges.slice(s.edges.length);
  if(t.edges.length>2000||t.stops.length>2000)return fail('Síť je příliš velká.');
  const q={line,cost,stops,edges,land:items.reduce((a,x)=>a+x.land,0),crossing:items.reduce((a,x)=>a+x.crossing,0),seconds:cycle(line)-cycle(l)};
  if(estimate){const project=u=>{const f=u.lines.find(a=>a.id===l.id),start=f.income,spent=f.spent;
    G.step(u,Math.min(12,E.END-u.month)*E.MONTH);return [f.income-start,f.spent-spent]};
   const [a,b]=project(Market.bind(structuredClone(s)));t.lines[s.lines.indexOf(l)]=structuredClone(line);
   const [c,d]=project(t);q.revenue=c-a;q.expenses=d-b+12*stops.reduce((n,x)=>n+D.fixed(s,x),0);
  }return q;
 }
 function edit(s,l,order){const q=plan(s,l,order,false);if(q.error)return q;
  change(s,'Úprava linky '+l.id,q.cost,()=>{
   s.stops.push(...q.stops);s.edges.push(...q.edges);s.next+=q.stops.length+q.edges.length;
   s.lines[s.lines.indexOf(l)]=q.line;Holding.debit(s,'transit',q.cost);E.book(s,'investment',q.cost);
  });return q;
 }
 function restore(s,l,check){
  check(Array.isArray(l.paths)&&l.paths.length===l.via.length-1&&l.paths.every(p=>Array.isArray(p)&&p.length<=2000));
  const r=route(s,l.via,l.paths);check(!r.error&&r.a===l.a&&r.b===l.b&&r.edges.join()===l.edges.join()&&suitable(s,r,l));
  Object.assign(l,r);Sizes.setup(l,r,Sizes.current(l));
  check(Array.isArray(l.manifest)&&l.manifest.length<=(l.mix?256*l.mix.length:256)&&l.manifest.reduce((n,m)=>n+m.n,0)===l.load);
  for(const {i,j,n,picked} of l.manifest)check(Number.isInteger(i)&&Number.isInteger(j)&&i!==j&&l.via[i]&&l.via[j]&&Number.isInteger(n)&&n>0&&(picked==null||Number.isFinite(picked)&&picked<=s.time));
  check(Array.isArray(l.segments)&&l.segments.length<l.via.length&&l.segments.every(n=>n==null||Number.isSafeInteger(n)&&n>=0)&&l.entries&&Object.values(l.entries).every(Number.isSafeInteger));
 }
 return {route,ids,cycle,change,reset,suitable,board,arrive,next,plan,edit,restore};
})();
