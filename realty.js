'use strict';
// Rozměry v km. Jedna smlouva o výstavbě = jeden krok historie i jedna položka při prodeji.
if(typeof module!=='undefined'&&module.exports){require('./telecom');require('./land');require('./farms')}
globalThis.Realty=(()=>{
 const groups=['Doprava','Bydlení','Byznys','Infrastruktura','Pozemky','Sítě'],types={};
 function add(group,rows){for(const [key,name,price,months,year=1900,size=.16,need=0] of rows)types[key]={key,name,group,price,months,year,size,need}}
 add(1,[['house','Rodinný dům',3600,2,1900,.12],['row','Řadové domy',8500,3],['tenement','Činžovní dům',12500,4],['flat','Bytový dům',17400,4,1920],['estate','Sídliště',46000,7,1950,.32],['high','Výškový bytový dům',35000,6,1955,.2],['quarter','Nová čtvrť',3700,5,1900,.15],['garden','Vertikální zahrady',68000,8,2045,.22]]);
 add(2,[['shop','Obchod',5600,2,1900,.12,1],['market','Tržnice',8100,2,1900,.18,2],['store','Obchodní dům',18000,4,1900,.2,4],['mall','Nákupní centrum',47000,6,1956,.32,10],['office','Kanceláře',22000,4],['tower','Mrakodrap',72000,9,1900,.22],['hotel','Hotel',23500,5],['depot','Sklad',9800,2,1900,.2],['plant','Továrna',29400,5,1900,.26],['hub','Přístav dronů',52000,6,2050,.22]]);
 add(3,[['power','Elektrárna',21600,5,1900,.24],['grid','Rozvody',3800,1,1900,.12],['water','Vodárna',8200,3],['school','Škola',9100,3],['hospital','Nemocnice',18200,5,1900,.22],['park','Park',4500,1,1900,.2],['stadium','Stadion',26000,6,1900,.3],['square','Náměstí',5100,2,1900,.2]]);
 add(2,[['dairy','Mlékárna',11500,3],['mill','Mlýn',8800,3],['bakery','Pekárna',6400,2],['meat','Jatka',13500,4],['sugar','Cukrovar',14800,4]]);
 add(4,[['parcel','Koupit půdu',0,0,1900,.2]]);
 add(5,Object.entries(Telecom.sites).map(([k,[name,y,n]])=>[k,name,n,0,y,k==='dataCentre'?.18:.1]));
 const since=(k,p)=>k==='tv'&&p?.id==='c25'?1936:k==='tower'&&p?({north:1900,europe:1931,latin:1923,east:1929,west:1959,africa:1939,pacific:1958})[Chronicle.region(p)]:types[k].year;
 const units=a=>a.nx*a.nz,ready=(s,a)=>!a.damage&&a.ready<=s.month,local=(a,b)=>a.pid===b.pid,near=(a,b,r)=>local(a,b)&&Transport.dist(a,b)<r;
 const width=a=>types[a.kind].size*a.nx,depth=a=>types[a.kind].size*a.nz;
 function plots(a){const out=[],d=types[a.kind].size;
  for(let i=0;i<a.nx;i++)for(let j=0;j<a.nz;j++)out.push({x:a.x+d*(i-(a.nx-1)/2),z:a.z+d*(j-(a.nz-1)/2),y:a.y});return out}
 function covers(a,x,z,r=0){return Math.abs(a.x-x)<width(a)/2+r&&Math.abs(a.z-z)<depth(a)/2+r}
 const conflict=(s,p,q,r)=>s.assets.some(a=>(!Land.lot(a)||a.lease||a.farm)&&a.pid===p.id&&covers(a,q.x,q.z,r));
 function plan(s,p,k,q,b=q,dir=0){
  const t=types[k],year=Economy.year(s),fail=error=>({error});
  if(Dejiny.blocked(s,{pid:p?.id,kind:k}))return fail('Tento obor je zde pro soukromníky uzavřený.');
  if(!p?.pop||!Economy.population(s,p))return fail('Vyber město, které už existuje.');
  if(!Object.hasOwn(types,k)||year<since(k,p))return fail('Tato stavba zatím není dostupná.');
  if(s.assets.length>=500||s.month+t.months>=Economy.END)return fail('Další stavbu už nestihneme.');
  const parcel=k==='parcel',district=k==='quarter',nx=parcel?Math.max(1,Math.round(Math.abs(b.x-q.x)/t.size)):district?Math.round(Math.abs(b.x-q.x)/t.size):1,nz=parcel?Math.max(1,Math.round(Math.abs(b.z-q.z)/t.size)):district?Math.round(Math.abs(b.z-q.z)/t.size):1;
  if(district&&!(nx>=2&&nz>=2&&nx<=6&&nz<=6))return fail('Táhni šikmo přes 2 až 6 parcel v obou směrech (300 až 900 m).');
  if(parcel&&!(nx<=6&&nz<=6))return fail('Nejvýše 1 200 m na každou stranu.');
  const x=district||parcel?(q.x+b.x)/2:q.x,z=district||parcel?(q.z+b.z)/2:q.z,y=World.height(p,x,z)+.009;
  const a={kind:k,pid:p.id,x,z,y,nx,nz,dir,ready:s.month+t.months,pop:Economy.population(s,p),rent:0,sales:0,run:0,occ:0,goods:0,served:0};
  if(!(Math.hypot(x,z)<4.8)||!Number.isInteger(dir)||dir<0||dir>7)return fail('Stav do 4,8 km od centra.');
  for(const u of plots(a))for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
   const X=u.x+t.size*i,Z=u.z+t.size*j;
   if(World.wet(p,X,Z)||Math.abs(World.height(p,X,Z)+.009-y)>.025)return fail('Vyber rovnější souš.');
  }
  if(Market.occupied(s,a))return fail("Obsazeno jinou firmou.");
  if(parcel){
   if(Land.occupied(s,a))return fail('Tato půda už je obsazená.');
   a.lease=false;a.history=[];a.premium=Market.quote(s,p,a)>1;a.cost=Math.round(Land.value(s,a)*(a.premium?1.25:1));
   return {asset:a,cost:a.cost,land:a.cost,stops:[],month:s.month,revision:Transport.revision(s)};
  }
  if(s.assets.some(o=>(!Land.lot(o)||o.lease||o.farm)&&local(a,o)&&Math.abs(o.x-x)<(width(a)+width(o))/2&&Math.abs(o.z-z)<(depth(a)+depth(o))/2)||s.stops.some(o=>local(a,o)&&covers(a,o.x,o.z,o.kind==='air'?.36:.065))||s.edges.some(e=>!e.remote&&local(a,e)&&e.points.some(u=>covers(a,u.x,u.z,.03))))return fail('Tady už něco stojí.');
  const r=Land.quote(s,{asset:a,cost:t.price*units(a),stops:[]});a.cost=r.cost;return r;
 }
 function value(s,a){if(Telecom.node(a))return Telecom.value(s,a);if(Land.lot(a))return Land.value(s,a);const ratio=Economy.population(s,Transport.place(a.pid))/a.pop;
  // Půda se neodepisuje. Stavbě zůstane po 60 letech 25 %.
  const budova=Math.min(a.cost,types[a.kind].price*units(a));
  const wear=Math.min(.75,Math.max(0,s.month-a.ready)/960);
  return Math.round((a.cost-budova*wear)*(ready(s,a)?.81:.55)*Math.min(1.8,Math.sqrt(Math.max(.45,ratio)))*(1+a.occ*.001)*Mesto.price(s,a))}
 function sell(s,a){if(Telecom.node(a))return false;if(Land.lot(a))return Land.manage(s,a,"sell");if(!s.assets.includes(a)||!ready(s,a)||s.month>=Economy.END)return false;
  Economy.book(s,'resale',value(s,a));s.assets.splice(s.assets.indexOf(a),1);s.version++;return true}
 const producer=a=>['depot','plant','hub'].includes(a.kind);
 function supply(s,stop,c,n){if(!s.assets.length)return;
  const passengers=c===Transport.people;if(!passengers&&c!=='zboží'&&!Farms.food(c)&&!Transport.products.includes(c))return;
  const list=s.assets.filter(a=>!Land.lot(a)&&ready(s,a)&&near(a,stop,.95));
  if(passengers){for(const a of list)a.served+=n;return}
  for(const a of list.sort((a,b)=>Transport.dist(a,stop)-Transport.dist(b,stop))){const take=Math.min(n,types[a.kind].need*3-a.goods);a.goods+=take;n-=take;if(!n)break}
 }
 function close(s){const G=Transport,E=Economy,active=s.assets.filter(a=>!Telecom.node(a)&&!Land.lot(a)&&ready(s,a));
  for(const a of s.assets)if(Land.lot(a)){Land.close(s,a);Farms.close(s,a)}
  for(const a of s.assets)if(a.ready===s.month+1)s.version++;
  for(const a of active){const t=types[a.kind],p=G.place(a.pid),around=active.filter(b=>near(a,b,1.15)),services=new Set(around.filter(b=>types[b.kind].group===3).map(b=>b.kind));
   const amenity=Math.min(.3,.045*services.size+(services.has('power')&&services.has('grid')?.09:0));
   const households=around.reduce((n,b)=>n+(types[b.kind].group===1?units(b)*types[b.kind].price/3500:0),0);
   const zone=Demand.area(s,a,1.15,a),market=Math.min(1,Math.sqrt(zone.home/260000)+households*.019);
   const jobs=zone.job>0||around.some(b=>types[b.kind].group===2),shops=around.some(b=>types[b.kind].need),access=Math.min(1,a.served/24);
   const use=t.group===1?.12+.11*market+.47*access+.1*jobs+.1*shops:.06+.3*market+.5*access;
   const stock=t.need?Math.min(1,a.goods/t.need):1;a.goods=Math.max(0,a.goods-t.need);
   a.served=0;a.occ=t.group===3||t.group===2&&!market&&!access||t.group===1&&!jobs&&!access?0:Math.min(100,Math.round(100*Market.demand(s,a.pid,t.group)*Math.min(1,use+amenity*.55)*(a.kind==='mall'?stock:.55+.45*stock)));
   const base=t.price*units(a),gross=Math.round(Cykly.rent(s,p)*s.market.price*base*(t.group===2?.014:.011)*a.occ/100*(1+.18*Telecom.signal(s,a.pid))*(1+amenity)*(.39+.61*access));
   a.sales=t.group===2?Math.round(gross*.55*stock):0;a.rent=Math.round((gross-(t.group===2?Math.round(gross*.55):0))*Mesto.rent(s,a));a.run=Math.ceil(base*(t.group===3?.002:.0027));
   E.book(s,'rent',a.rent);E.book(s,'retail',a.sales);E.book(s,'upkeep',a.run);
   const growth=t.group===3?3:Math.ceil(units(a)*a.occ/40*(1+amenity));
   s.service[a.pid]=(s.service[a.pid]||0)+growth;
   const stops=s.stops.filter(b=>near(a,b,.95)).sort((b,c)=>G.dist(a,b)-G.dist(a,c));
   if(stops.length){const b=stops[0],bin=s.stocks['t'+b.id]??={};
    if(producer(a))bin.zboží=Math.min(90,(bin.zboží||0)+Obsluha.output(s.industry,'t'+b.id,a.kind==='plant'?36:18));
   }
  }
 }
 return {groups,types,since,plan,plots,covers,width,depth,conflict,ready,value,sell,supply,close,units,producer,near};
})();
