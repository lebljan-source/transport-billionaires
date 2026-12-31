'use strict';
// TB-31. Pohyb, mzdy, palivo a čas zůstávají společné; oddíly mají vlastní zbytky a účty.
globalThis.Smes=(()=>{
 const units=x=>x.cars||Math.min(10,x.capacity), sum=a=>a.reduce((n,x)=>n+x,0);
 const serves=(l,c)=>l.mix?l.mix.some(p=>p.cargo===c&&p.units):l.cargo===c;
 const active=l=>l.mix?l.mix.filter(p=>p.units).map(p=>p.cargo):[l.cargo];
 function choices(s,l,staticOnly=false){const G=Transport,v=l.via||[l.a,l.b],out=new Set();
  for(const a of v)for(const b of v)if(a!==b&&(l.via||a===l.a)){
   for(const c of G.options(G.stop(s,a),G.stop(s,b),l.vehicle,staticOnly?undefined:s))out.add(c);
  }
  return [...out];
 }
 function split(n,weights){const total=sum(weights);let prev=0,x=0;
  return weights.map(w=>{x+=w;const k=total?Math.round(n*x/total):0,d=k-prev;prev=k;return d});
 }
 function caps(l){return split(l.capacity,l.mix.map(p=>p.units))}
 function scale(l,x){if(!l.mix||units(x)===sum(l.mix.map(p=>p.units)))return;
  const used=l.mix.filter(p=>p.units).length,reserve=units(x)>=used?1:0;
  const u=split(units(x)-reserve*used,l.mix.map(p=>p.units)).map((n,i)=>n+(l.mix[i].units?reserve:0));l.mix.forEach((p,i)=>p.units=u[i]);l.cargo=l.mix.find(p=>p.units).cargo}
 function suggestion(s,l,options=choices(s,l)){
  const G=Transport,v=l.via||[l.a,l.b],weights=options.map(c=>{
   let demand=0;
   for(let i=0;i<v.length-1;i++)for(let j=i+1;j<v.length;j++){
    const a=G.stop(s,v[i]),b=G.stop(s,v[j]),q={...l,mix:null,cargo:c,a:a.id,b:b.id,via:null,external:a.pid!==b.pid,km:l.via?l.km*(l.marks[j]-l.marks[i]):l.km};
    if(!G.options(a,b,l.vehicle,s).includes(c))continue;
    if(Demand.human(c))demand+=Demand.pair(s,q).load*(c===G.mail?.35:1);
    else if(Demand.accepts(s,q))demand+=Math.min(1,(Obsluha.stockAt(s,a,c)||0)/l.capacity);
   }
   return demand;
  });
  const n=units(l),order=weights.map((w,i)=>i).filter(i=>weights[i]>0).sort((a,b)=>weights[b]-weights[a]);
  const keep=order.slice(0,n);if(!keep.length)keep.push(Math.max(0,options.indexOf(l.cargo)));
  const result=split(n-keep.length,weights.map((w,i)=>keep.includes(i)?w||1:0));
  return Object.fromEntries(options.map((c,i)=>[c,result[i]+Number(keep.includes(i))]));
 }
 const fields=['load','income','volume','fraction','picked','tonnesRest','fareRest','spoiled'];
 function assign(s,l,plan){const allowed=choices(s,l),keys=Object.keys(plan);
  if(!s.lines.includes(l)||!keys.every(c=>allowed.includes(c)&&Number.isInteger(plan[c])&&plan[c]>=0)||sum(Object.values(plan))!==units(l))return false;
  if(!l.mix){const p={cargo:l.cargo};if(l.via)p.segments=[...l.segments];for(const k of fields)if(l[k]!==undefined)p[k]=l[k];l.mix=[p];
   for(const m of l.manifest||[])m.cargo=l.cargo;
  }
  for(const c of keys)if(!l.mix.some(p=>p.cargo===c)&&plan[c])l.mix.push({cargo:c,load:0,income:0});
  for(const p of l.mix)p.units=plan[p.cargo]||0;
  l.cargo=l.mix.find(p=>p.units).cargo;l.held=0;s.version++;return true;
 }
 // Rozdělení se může změnit i za jízdy. Stávající zásilky nejprve dojedou do cíle.
 function each(l,fn){const limits=caps(l),next=[];
  for(const [i,p] of l.mix.entries()){
   if(!p.units&&!p.load)continue;
   const q={...l,mix:null,cargo:p.cargo,capacity:limits[i],manifest:l.manifest?.filter(m=>m.cargo===p.cargo)};
   for(const k of fields)q[k]=p[k];
   // U průjezdné linky ulož také oddělené výnosy po úsecích.
   if(l.via)q.segments=[];
   fn(q);
   if(l.via)q.segments.forEach((v,j)=>{if(!v)return;
    p.segments??=[];p.segments[j]=(p.segments[j]||0)+v;l.segments[j]=(l.segments[j]||0)+v;
   });
   for(const k of ['load','income','volume','spoiled'])if(q[k]!=null)l[k]=(l[k]||0)+q[k]-(p[k]||0);
   for(const k of ['boardA','boardB'])if(q[k]!=null)l[k]=q[k];
   for(const k of fields)if(q[k]!==undefined)p[k]=q[k];else delete p[k];
   for(const m of q.manifest||[]){m.cargo=p.cargo;next.push(m)}
  }
  if(l.via)l.manifest=next;
 }
 function board(s,l,load){let wait=false;
  each(l,q=>{
   q.capacity=Math.min(q.capacity,q.load+l.capacity-l.load);if(q.load>=q.capacity)return;
   const human=Demand.human(q.cargo);let ramp;
   if(l.via)ramp=Linky.board(s,q,load,true);
   else if(human){const free={...q,capacity:q.capacity-q.load,load:0};q.load+=Demand.board(s,free);q.fraction=free.fraction;ramp=q.load>0||Demand.pair(s,free).interest>0}
   else ramp=load(s,q);
   if((ramp||human&&q.load>0)&&q.load<q.capacity)wait=true;
  });return wait;
 }
 function arrive(s,l,deliver){
  const before=l.income;
  if(l.via){const k=l.marks.indexOf(l.t);each(l,q=>Linky.arrive(s,q,deliver));l.wait=1.6;l.trips++;if(!k||k===l.via.length-1)l.dir*=-1}
  else each(l,q=>{const n=q.load;q.load=0;if(n)deliver(s,q,n)});
  if(l.income>before&&s.last?.id===l.id)s.last.total=l.income-before;
 }
 function clear(l){if(l.mix)l.mix=l.mix.map(({picked,segments,...p})=>({...p,load:0}))}
 function validate(s,l,x,check,int,cargo){if(l.mix===undefined)return;
  check(Array.isArray(l.mix)&&l.mix.length>0&&l.mix.length<=cargo.length);
  const seen=new Set(),allowed=l.park?cargo:choices(s,l,true);
  for(const p of l.mix){check(p&&cargo.includes(p.cargo)&&!seen.has(p.cargo)&&int(p.units,units(x))&&int(p.load,x.capacity)&&int(p.income));seen.add(p.cargo);
   if(p.units||p.load)check(allowed.includes(p.cargo));
   for(const k of ['volume','spoiled'])if(p[k]!=null)check(int(p[k]));
   for(const k of ['fraction','fareRest','tonnesRest'])if(p[k]!=null)check(Number.isFinite(p[k])&&p[k]>=0&&p[k]<1);
   if(p.picked!=null)check(Number.isFinite(p.picked)&&p.picked>=0&&p.picked<=s.time);
   if(p.segments!=null)check(Array.isArray(p.segments)&&p.segments.length<16&&p.segments.every(n=>n==null||int(n)));
   if(l.via)check(Array.isArray(l.manifest)&&sum(l.manifest.filter(m=>m.cargo===p.cargo).map(m=>m.n))===p.load);
  }
  check(serves(l,l.cargo)&&sum(l.mix.map(p=>p.units))===units(x)&&sum(l.mix.map(p=>p.load))===l.load&&sum(l.mix.map(p=>p.income))===l.income);
 }
 return {units,active,serves,choices,split,caps,scale,suggestion,assign,board,arrive,clear,validate};
})();
