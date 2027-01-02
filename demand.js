'use strict';
// TB-17. Všechna pásma a sazby jsou herní odhad, ne jízdní řády ani archivní ceníky.
if(typeof module!=='undefined'&&module.exports)require('./obsluha');
globalThis.Demand=(()=>{
 const E=Economy,level={sales:1,cost:1}; // Realita, společné místo pro TB-19
 const bands=[ // rok, místní cesty/os./rok, silnice, kolej, voda, vzduch; stálé Kč/oskm
  [1900,85,.040,.034,.027,.094],[1920,135,.024,.016,.014,.078],
  [1950,195,.008,.006,.005,.014],[1970,235,.0028,.0024,.002,.006],
  [1990,260,.0026,.0023,.0019,.003],[2010,285,.003,.0026,.002,.0028],
  [2050,310,.003,.0026,.002,.0026]];
 const band=s=>bands.findLast(b=>b[0]<=E.year(s));
 const radii={road:[.48,.61,.72],rail:[1.15,1.65,2.1],sea:[1.3,1.9,2.6],air:[12,32,55],ramp:[1.3,1.65,2]};
 const radius=(s,k)=>radii[k][E.year(s)<1950?0:E.year(s)<1990?1:2];
 const fixed=(s,a)=>Math.ceil(({road:3,rail:55,sea:100,air:1550})[a.kind]*Market.rules(s).cost);
 // Herní odhad: měsíční služba ve stálých cenách, nikoli výnos celého operátora.
 const subscription=s=>E.year(s)>=1990?.34:E.year(s)>=1950?.10:.031;
 const grids=new Map();
 // Jedna vážená mřížka pro mapu, nábor cestujících i ostatní obory.
 function cells(s,p){
  const pop=p.pop?E.population(s,p):0;if(!pop)return [];
  // Mírná odlišnost spádové plochy: herní model, ne údaj o konkrétním městě.
  const spread=p.id[0]!=='g'?1:p.lat>56?1.09:p.lat<44?.93:1;
  const size=Math.min(3.05,spread*(.72+Math.log10(1+pop/18000)*.92)),key=p.id+':'+Math.round(size*10);
  let grid=grids.get(key);
  if(!grid){let homes=0,jobs=0,goals=0;grid=[];
   for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){
    const x=i*.25,z=j*.25,d=Math.hypot(x,z)/(Math.round(size*10)/10);
    if(d>1||World.wet(p,x,z))continue;
    const w=1.1-d,home=w*(1+.45*Math.sin(i*1.1+j*.35)),job=w*w*(1.3-.65*Math.sin(i*1.1+j*.35)),goal=w**3;
    grid.push({x,z,home,job,goal});homes+=home;jobs+=job;goals+=goal;
   }
   for(const c of grid){c.home/=homes;c.job*=.46/jobs;c.goal*=.16/goals}
   if(grids.size>120)grids.clear();grids.set(key,grid);
  }
  const out=grid.map(c=>({x:c.x,z:c.z,home:c.home*pop,job:c.job*pop,goal:c.goal*pop}));
  for(const a of s.assets)if(a.pid===p.id&&Realty.ready(s,a)&&!Land.lot(a)&&!Telecom.node(a)){
   const t=Realty.types[a.kind],n=Realty.units(a),h=t.group===1;
   out.push({x:a.x,z:a.z,home:h?n*Math.round(a.occ*.42):0,job:h?0:18*n,goal:h?0:(t.need?70:15)*n,asset:a});
  }
  return out;
 }
 const maps=new WeakMap();
 function grid(s,p){let m=maps.get(s),key=s.month+':'+s.version+':'+(s.growth[p.id]||0);
  if(!m)maps.set(s,m=new Map());let v=m.get(p.id);
  if(!v||v.key!==key)m.set(p.id,v={key,data:cells(s,p)});return v.data;
 }
 function area(s,a,r,ignore){
  const team=r==null?Napojeni.group(s,a):[a];r??=Math.max(...team.map(b=>radius(s,b.kind)));
  const p=Transport.place(a.pid);let home=0,job=0,goal=0;
  for(const c of grid(s,p)){
   if(ignore&&c.asset===ignore)continue;
   let weight=0;
   for(const b of team){const d2=(c.x-b.x)**2+(c.z-b.z)**2,reach=team.length===1?r:radius(s,b.kind);
    if(d2>reach**2)continue;
    // Větší spád letiště přesahuje mapu. Delší cesta k odbavení odradí část lidí.
    weight=Math.max(weight,b.kind==="air"?1/(1+Math.max(0,Math.sqrt(d2)-1.5)*.14):1);
    if(weight===1)break;
   }
   home+=weight*c.home;job+=weight*c.job;goal+=weight*c.goal;
  }
  return {r,home:Math.round(home),job:Math.round(job),goal:Math.round(goal)};
 }
 const human=c=>c===Transport.people||c===Transport.mail;
 function accepts(s,l){
  const G=Transport,a=G.stop(s,l.a),b=G.stop(s,l.b),p=G.place(a.pid),q=G.place(b.pid),c=l.cargo;
  if(human(c))return true;
  if(['tanker','freighter'].includes(l.vehicle)&&p.kind==='přístav'&&q.kind==='přístav')return [a,b].every(t=>Math.hypot(t.x,t.z)<=radius(s,'ramp'));
  if(p.pop&&Farms.cargo.includes(c))return Farms.options(s,a,b).includes(c);
  const ramp=t=>Math.hypot(t.x,t.z)<=radius(s,'ramp');
  if(c==='zboží'){
   if(!s.assets.some(x=>Realty.producer(x)&&Realty.ready(s,x)&&Napojeni.group(s,a).some(t=>Realty.near(x,t,.95))))return false;
  }else if(!ramp(a)||(p.kind==="přístav"?c!=="kontejnery":p.kind!==c))return false;
  if(!q.pop)return ramp(b)&&(G.recipes[c]===q.kind||q.kind==='přístav'&&(G.products.includes(c)||c==="kontejnery"));
  return (G.products.includes(c)||c==='zboží'||c==='kontejnery')&&area(s,b,radius(s,'ramp')).home>0;
 }
 // Jeden průjezd animace zastupuje sérii spojů. Zpět se nákladní stroj vrací prázdný.
 function service(s,l){
  const f=E.family[l.vehicle],air=f==='plane',far=l.external,goods=!human(l.cargo),km=l.km;
  const kind=E.fleet[l.vehicle][1],rate=band(s)[{road:2,rail:3,sea:4,air:5}[kind]],speed=l.speed;
  const hours=km/(speed*.76)*(l.duration/l.base),freq=(l.frequency??1)*l.base/l.duration;
  const runs=air?(speed<200?360:1100):goods?(f==='train'?540:1250):far?(f==='bus'?2800:1520):f==='tram'?18500:7200;
  const seats=air&&speed>=600?4:goods&&f==='train'?11:far&&f==='train'?3:1;
  const trips=216/(l.base+1.6)/(goods?2:1),batch=Math.max(1,Math.round(runs*seats/trips));
  const unit=rate*(goods?(kind==='rail'?.42:kind==='sea'?.25:1.55):l.cargo===Transport.mail?1.18:1);
  const price=Cykly.route(s,l,true)*unit*km*(l.tariff??1),supply=batch*trips*l.capacity*freq;
  return {air,f,goods,far,km,hours,freq,batch,price,supply,unit};
 }
 function running(s,l){const v=service(s,l),x=Sizes.current(l),wear=Math.min(3,E.age(s,l)*Market.rules(s).wear/x.life);
  const ratio=v.goods?.49:v.air?.52:v.far?(v.f==="bus"?.66:.41):v.f==='tram'?.59:.77;
  // Úspora z rozsahu; doplnění paliva je ve smluvní síti, nikoli nová stanice.
  const scale=x.size==='M'?1:x.size==='S'?1.13:.86;
  const refuel=1+.012*Math.min(12,Math.ceil(v.km/x.range)-1);
  const risk=1+wear*(100-x.reliability)*.001;
  return Math.ceil((s.robot39?.85:1)*(l.vehicle==='electric'?.78:1)*Market.rules(s).cost*Obsluha.fuel(s,l).mult*(Math.max(72,v.unit*v.km*v.supply*ratio*scale*refuel*risk)/12)*(1+.12*wear*wear)*(E.year(s)>=2070&&v.f==="ship"?.65:1));
 }
 function overlap(s,a,b){if(a.pid!==b.pid)return 0;return Math.max(0,1-Math.max(0,Transport.dist(a,b)-.25)/(radius(s,a.kind)+radius(s,b.kind)))}
 function pair(s,l){
  const G=Transport,a=G.stop(s,l.a),b=G.stop(s,l.b),A=area(s,a),B=area(s,b),v=service(s,l);
  let peers=0,feeds=0;
  for(const m of s.lines)if(m!==l&&m.id!==l.id&&!m.transfer&&Smes.serves(m,l.cargo)){const c=G.stop(s,m.a),d=G.stop(s,m.b);
   const match=m.via?Market.match(s,l,s,m):Math.max(overlap(s,a,c)*overlap(s,b,d),overlap(s,a,d)*overlap(s,b,c));
   if(match)peers+=match*Math.min(2,Math.sqrt(m.speed/l.speed));
   else if((m.via||[m.a,m.b]).some(id=>[a,b].some(t=>Napojeni.group(s,t).some(u=>u.id===id))))feeds++;
  }
  const ends=(x,y)=>Math.sqrt(x.home*(y.job*1.8+y.goal*1.4));
  const market=(ends(A,B)+ends(B,A))/2;
  const purpose=v.far?(v.air?'turistika a obchod':'mezi městy'):'bydlení, práce a služby';
  const rate=v.air?(l.speed<200?.07:.54):v.far?14:band(s)[1]*.19;
  const reach=v.air?9500:v.far?380:3.6;
  const other=Market.capture(s,l)*Market.slots(s,l)*(v.far&&!v.air&&v.km>500&&E.year(s)>=1952?.7:1);
  const comfort=(l.comfort??1)*(1-.05*Math.min(3,E.age(s,l)/Sizes.current(l).life));
  const quality=Obsluha.factor(s,l.dir===-1?b.id:a.id,l.cargo);
  const interest=quality*market*rate*other*comfort*Math.min(1.15,Math.pow(v.freq,.72))*(1+.12*Math.min(2,feeds)*.55)*Math.pow(.68,l.transfers||0)
   /((1+v.km/reach)*(1+v.hours/(v.air?22:v.far?5:.28))*(l.tariff??1)**1.35);
  const raw=Valky.demand(s,l)*Cykly.route(s,l)*interest/v.supply,loss=Math.max(0,raw-1)*v.supply;
  const load=Safety.demand(s,l)*Math.min(1,raw)*(v.air?.87:v.f==='tram'?.68:v.far?.78:1)/(1+peers);
  return {...v,A,B,peers,feeds,purpose,interest,loss,load,reason:!market?'chybí zdroj nebo cíl':peers?'souběžné spoje':v.freq<.8?'řídké spoje':loss?'plná kapacita, část lidí odchází':'velikost trhu, čas a cena'};
 }
 function board(s,l){const d=pair(s,l),n=l.capacity*d.load+(l.fraction||0);l.fraction=n-Math.floor(n);return Math.floor(n)}
 function receipt(s,l,n){const v=service(s,l),farm=v.goods&&Farms.cargo.includes(l.cargo)&&Transport.place(Transport.stop(s,l.a).pid).pop;
  if(farm){const weight=Farms.tonnes(n)+(l.tonnesRest||0),count=Math.floor(weight);l.tonnesRest=weight-count;
   const sum=(l.fareRest||0)+Farms.tonnes(n)*Math.max(v.price,1)*Market.sales(s)*Valky.demand(s,l)*Cykly.route(s,l),paid=Math.floor(sum);l.fareRest=sum-paid;return {count,paid}}
  const count=Math.round(n*v.batch*v.freq);return {count,paid:Math.round(count*v.price*Market.sales(s)*(v.goods?Valky.demand(s,l)*Cykly.route(s,l):1))}}
 // Kopie zachová totožnost konců existující cesty. Nezasahuje do historie stavby.
 function forecast(state,proposal,order){
  const G=Transport,{s,r}=structuredClone({s:state,r:proposal});
  Market.bind(s);let ids=[],a,b;
  if(r){
   const edges=r.edges||(r.edge?[r.edge]:[]);
   a=edges[0]?.a||r.stops[0];b=edges.at(-1)?.b;
   if(!a)return null;
   // Pro rozpočet i pod limitem peněz je projekce podmíněná nákupem.
   s.cash+=r.cost+1e8;delete r.revision;delete r.error;
   if(G.accept(s,r).error)return null;
   ids=r.stops.map(x=>x.id);
   if(b){const vehicle={rail:'train',road:'bus',air:'plane',sea:'ship'}[a.kind];
    if(E.allowed(s,vehicle,a,b))order={vehicle,a:a.id,b:b.id,cargo:G.people};}
  }else s.cash+=1e8;
  if(order){a=G.stop(s,order.a);b=G.stop(s,order.b)}
  const ends=[...new Set([a,b].filter(Boolean))];
  const zones=ends.map(x=>area(s,x));
  if(!order)return {zones,count:0,paid:0,cost:12*ends.reduce((n,x)=>n+fixed(s,x),0)};
  const old=order.replace&&s.lines.find(x=>x.id===order.replace);
  if(order.upgrade)G.expand(s,order.vehicle,order.a,order.b,order.size,order.cars,old||undefined);
  const l=old?G.replace(s,old,order.size,order.cars,order.vehicle):G.launch(s,order.vehicle,order.a,order.b,order.cargo,order.size,order.cars);if(l.error)return null;
  if(order.mix&&!Smes.assign(s,l,order.mix))return null;
  const initial={spent:l.spent,income:l.income,volume:l.volume||0};
  for(const key of ['frequency','tariff'])if(order[key])l[key]=order[key];
  const monthly=running(s,l),d=pair(s,l);
  const upkeep=s.stops.filter(x=>ids.includes(x.id)||ends.includes(x)).reduce((n,x)=>n+fixed(s,x),0);
  const months=Math.min(12,E.END-s.month);
  G.step(s,months*E.MONTH);
  return {zones,monthly,vehicle:l.vehicle,cargo:l.cargo,supply:d.supply,count:(l.volume||0)-initial.volume,paid:l.income-initial.income,cost:l.spent-initial.spent+months*upkeep,reason:human(l.cargo)?d.reason:l.income?'dle zásob a odběru':'chybí zásoba nebo odběr'};
 }
 return {overlap,level,band,subscription,radius,fixed,grid,area,human,accepts,service,running,pair,board,receipt,forecast};
})();
