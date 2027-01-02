'use strict';
globalThis.Telecom=(()=>{
 // Rok služby v této třídě, Kč za km (u družice za start), kapacita, životnost.
 const wires={telegraph:['Telegraf',1900,36,8500,25],phone:['Telefon',1900,79,22000,22],trunk:['Dálkový kabel',1921,112,54000,20],ocean:['Podmořský telefonní kabel',1956,145,280000,22],fiber:['Optika do domu',2001,190,170000,12]};
 const orbit={relay:['Spojová družice',1965,580000,220000,15],broadcast:['Televizní družice · přímý příjem (odhad)',1984,670000,245000,13],gps:['Navigační družice GPS',1995,740000,300000,12],broadband:['Internet · síť na nízké dráze',2019,2900000,480000,9]};
 const launchPrice=(s,k)=>Math.round(orbit[k][2]*(Economy.year(s)>=2017?.68:1)*(s.port?.ready?.72:1));
 const sites={exchange:['Ústředna',1900,16500,6500,20,.32],radio:['Rozhlasový vysílač',1920,33000,44000,19,.68],tv:['Televizní vysílač',1950,51000,70000,16,.73],mobile:['Stožár GSM',1991,73000,112000,10,.78],dataCentre:['Datové centrum',2000,138000,175000,8,.52]};
 const tech={...sites,...wires,...orbit},node=a=>Object.hasOwn(sites,a.kind),sat=a=>Object.hasOwn(orbit,a.kind),key=a=>a.pid+':'+a.x+':'+a.z;
 const items=s=>[...s.assets.filter(node),...s.holding.links],age=(s,a)=>(s.month-(a.refit??a.ready))/12,
  health=(s,a)=>Math.max(.035,1-Math.max(0,age(s,a)/tech[a.kind][4]-.45)*.82),value=(s,a)=>Math.round(a.cost*.7*health(s,a));
 const powered=(s,a)=>a.kind==='exchange'||['power','grid'].every(k=>s.assets.some(b=>b.kind===k&&Realty.ready(s,b)&&Realty.near(a,b,1.8)));
 const fail=error=>({error});
 function plan(s,k,via,start,end){const t=tech[k],remote=!start,added=[],G=Transport;
  if(!Object.hasOwn(wires,k)||Economy.year(s)<t[1])return fail('Tato technologie zatím není dostupná.');
  if(!via.every(p=>p?.pop&&Economy.population(s,p))||remote&&(via.length!==2||via[0]===via[1]))return fail('Zvol dvě různá existující města.');
  const [p,q=p]=via,sea=Economy.region(p)!==Economy.region(q);
  if(k==='ocean'&&!sea)return fail('Podmořský kabel musí propojit různé světadíly.');
  if(sea&&!['ocean','fiber','telegraph'].includes(k))return fail('Mezi světadíly zvol telegraf, podmořský kabel nebo optiku.');
  function terminal(p,point){const list=s.assets.filter(a=>node(a)&&a.pid===p.id);
   const found=point?list.find(a=>G.dist(a,point)<.18):list.find(a=>a.kind==='exchange')||list[0];if(found)return found;
   for(let i=0;i<(point?1:60);i++){
    const pos=point||{x:.25+.24*(i%6),z:.24*(Math.floor(i/6)-3)},r=Realty.plan(s,p,'exchange',pos);
    if(r.asset){added.push(r.asset);return r.asset}
   }
  }
  const a=terminal(p,start),b=terminal(q,end);if(!a||!b||a===b||!remote&&G.dist(a,b)<.22)return fail('Spoj dvě antény nebo volná místa na souši alespoň 220 m od sebe.');
  const A=key(a),B=key(b);if(s.holding.links.some(l=>l.kind===k&&[l.a,l.b].includes(A)&&[l.a,l.b].includes(B)))return fail('Toto vedení už existuje.');
  const km=remote?World.distance(p,q):G.dist(a,b),along=s.edges.some(e=>remote?e.remote&&[e.a,e.b].every(id=>via.includes(G.place(G.stop(s,id).pid))):!e.remote&&e.pid===p.id&&[a,b].every(v=>e.points.some(u=>G.dist(u,v)<.2)));
  const full=Math.ceil((k==="fiber"?550000:2400)+km*t[2]*(remote?1:25)),cost=Math.round(full*(along?.65:1));
  return quote(s,{kind:k,pid:p.id,to:q.id,a:A,b:B,km,cost},added,full-cost);
 }
 function launch(s,k,p=Transport.place(s.port?.pid)||World.get("Praha")){
  if(!Object.hasOwn(orbit,k)||Economy.year(s)<orbit[k][1])return fail("Technologie ještě není dostupná.");
  if(!p?.pop||!Economy.population(s,p))return fail("Vyber existující město.");
  if(s.holding.links.some(a=>a.kind===k))return fail('Tuto družici již máš.');
  return quote(s,{kind:k,pid:p.id,cost:launchPrice(s,k)},[],0)
 }
 function quote(s,link,added,discount){if(s.assets.length+added.length>500||s.holding.links.length>=500||s.month>=Economy.END)return fail('Další stavbu nelze přidat.');
  link.ready=s.month;return {link,added,discount,stops:[],cost:link.cost+added.reduce((n,a)=>n+a.cost,0),revision:Transport.revision(s),month:s.month}
 }
 function apply(s,r,on){if(on){s.assets.push(...r.added);s.holding.links.push(r.link)}else{
  for(const a of r.added)s.assets.splice(s.assets.indexOf(a),1);s.holding.links.splice(s.holding.links.indexOf(r.link),1)}
 }
 function endpoints(s,l){return [l.a,l.b].map(id=>s.assets.find(a=>node(a)&&key(a)===id))}
 function validate(s,check,int){const list=s.assets.filter(node);check(new Set(list.map(key)).size===list.length);
  for(const a of items(s)){
   check(Object.hasOwn(tech,a.kind)&&int(a.ready,s.month)&&Economy.year({month:a.ready})>=(sites[a.kind]?Realty.since(a.kind,Transport.place(a.pid)):tech[a.kind][1])&&int(a.cost)&&a.cost>0&&(a.refit==null||int(a.refit,s.month)&&a.refit>=a.ready));
   if(s.holding.links.includes(a)){
    if(sat(a))check(Transport.place(a.pid)?.pop&&s.holding.links.filter(l=>a.kind===l.kind).length===1);
    else{const [u,v]=endpoints(s,a);check(Object.hasOwn(wires,a.kind)&&u&&v&&u!==v&&u.pid===a.pid&&v.pid===a.to&&Number.isFinite(a.km)&&a.km>0)}
   }
  }
 }
 // Přepočet jen při změně sítě, profilu nebo měsíce. Jedno město = jeden trh.
 const cache=new WeakMap();
 function stats(s){const id=s.market.price+":"+s.month+':'+Transport.revision(s),last=cache.get(s.holding);if(last?.id===id)return last;
  const cities={},active=new Map(),all=items(s);let run=0,sales=0,subs=0,nav=0,boost=0;
  function add(pid,n,reach,q){const c=cities[pid]??={cap:0,reach:0,q:0};c.cap+=n;c.reach+=reach*(1-c.reach);c.q=Math.max(c.q,q)}
  for(const a of all){const t=tech[a.kind],h=health(s,a);run+=Math.ceil((node(a)?t[2]:a.cost)*(.0021+.001*(1-h)));
   if(a.damage)continue;
   if(sat(a)){if(a.kind==='gps')nav=h;else boost+=.18*h;add(a.pid,t[3]*h,.65*h,h);continue}
   if(node(a)&&powered(s,a)){const homes=Demand.area(s,a,a.kind==="exchange"?2:1.55).home;const local=h*Math.min(1,homes/80000);active.set(key(a),local);const reach=t[5]*local/(1+.24*Math.hypot(a.x,a.z));add(a.pid,t[3]*local,reach,local)}
  }
  for(const a of s.holding.links)if(!a.damage&&!sat(a)&&active.has(a.a)&&active.has(a.b)){
   const h=Math.min(active.get(a.a),active.get(a.b),health(s,a)),n=tech[a.kind][3]*h;
   for(const pid of new Set([a.pid,a.to]))add(pid,n,(a.kind==='telegraph'?.16:.45)*h,h);
  }
  for(const [pid,c] of Object.entries(cities)){
   const pop=Economy.population(s,Transport.place(pid));c.cover=Math.min(1,c.reach*(1+boost));c.subs=Math.floor(Market.demand(s,pid,"tel")*Math.min(pop*c.cover*.4,c.cap)*(1+boost*.5));
   c.signal=c.cover*c.q;c.sales=Math.round(s.market.price*c.subs*Demand.subscription(s)*c.q);sales+=c.sales;subs+=c.subs;
  }
  const r={id,cities,sales,run,subs,nav};cache.set(s.holding,r);return r;
 }
 const signal=(s,pid)=>s.holding.fund.tel==null?0:stats(s).cities[pid]?.signal||0;
 function close(s){const r=stats(s);Economy.book(s,'retail',r.sales);Economy.book(s,'upkeep',r.run);
  for(const [id,c] of Object.entries(r.cities))if(c.subs)s.service[id]=(s.service[id]||0)+Math.ceil(13*c.signal);return r}
 function refit(s,a){const n=Math.ceil(a.cost*.52);if(a.damage||!items(s).includes(a)||age(s,a)<1||!Holding.allowed(s,'tel',n))return false;
  Holding.debit(s,'tel',n);Economy.book(s,'investment',n);a.refit=s.month;Transport.settle(s);return true}
 return {sites,wires,orbit,tech,key,node,sat,items,age,health,value,powered,plan,launch,launchPrice,apply,endpoints,validate,stats,signal,close,refit};
})();
