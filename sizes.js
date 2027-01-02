'use strict';
// TB-18. Střed zachovává fyzickou kapacitu i účetní cenu TB-17.
// Odvozené verze jsou dobové archetypy, nikoli přesné technické listy.
globalThis.Sizes=(()=>{
 const E=Economy,keys=['S','M','L'],words={S:'Malá',M:'Střední',L:'Velká'};
 // Kapacita S/L ve vztahu ke středu, dojezd km, počet lidí ve službě.
 const factors={bus:[.5,1.7,320,1],tram:[.6,1.8,450,1],train:[.5,2,900,3],truck:[.28,2.1,670,1],ship:[.3,3.8,6000,14],plane:[.38,2.8,4800,5]};
 const names={bus:['Minibus','Standard','Kloubový'],tram:['Sólo','Dlouhý vůz','Souprava'],truck:['Dodávka','Valník','Tahač s návěsem'],train:['Krátká','Standard','Dlouhá'],ship:['Říční / pobřežní','Námořní','Zaoceánská'],plane:['Regionální','Střední','Dálkové']};
 const power={train:760,diesel:1100,motor:310,electric:2900,fast:5100,mag:1400,maglev:8000,tube:14000};
 const ranges={bus:120,truck:100,train:320,plane:800,jet:7200,drone:220,blimp:5600,rocket:21000,ship:2700,container:13500,robot:18000,battery:240};
 const firstLarge={plane:1938,jet:1970,truck:1914};
 function spec(id,size='M',cars){
  const f=E.family[id],i=keys.indexOf(size);if(!Object.hasOwn(E.fleet,id)||i<0)return null;
  const [name,kind,v,n,p]=E.fleet[id],train=f==='train',large=i===2,small=!i;
  const [lo,hi,km,staff]=factors[f],year=Math.max(E.since[id],large?firstLarge[id]||0:0);
  cars??=train?[1,2,4][i]:0;
  if(!Number.isInteger(cars)|| (train?cars<1||cars>(id==='motor'?4:8)||(cars===1?'S':cars===2?'M':'L')!==size:cars!==0))return null;
  const ratio=train?cars/2:[lo,1,hi][i],capacity=Math.round(n*ratio),price=Math.round(p*(.22+.78*ratio));
  const speed=Math.round(v*(train?[1.04,1,.97]:f==='plane'?[.86,1,1.12]:[1.07,1,.92])[i]);
  const range=Math.round((ranges[id]||km)*(f==='plane'||f==='ship'?[.35,1,2.1]:[.76,1,1.3])[i]);
  const crew=['auto','robot','drone'].includes(id)?0:Math.max(1,Math.round(staff*(.35+.65*ratio)));
  const life=E.life(id)+(small?-2:large?2:0),reliability=Math.min(99,Math.round(88+Math.min(9,(year-1900)/14)+(1-i)));
  let label=names[f][i];if(id==='bus'&&large)label='Patrový';if(id==='truck'&&small)label='Rozvážka';
  if(['drone','blimp','rocket','longbus'].includes(id))label=words[size];
  const kw=train?Math.round(power[id]*(.6+.4*ratio)):0;
  if(train)label+=` · ${kw} kW · ${cars} ${cars===1?'vůz':cars<5?'vozy':'vozů'}`;
  return {id,f,kind,name,label,size,cars,kw,year,estimate:!['jet','container','fast','maglev'].includes(id)||size!=='M',capacity,price,speed,range,crew,life,reliability};
 }
 function variants(s,id,cars=4){return keys.map(k=>spec(id,k,k==='L'&&E.family[id]==='train'?Math.min(cars,id==='motor'?4:8):undefined)).filter(Boolean).map(x=>({...x,locked:x.year>E.year(s)}))}
 function list(s,id,cars=4){return variants(s,id,cars).filter(x=>!x.locked).map(({locked,...x})=>x)}
 // Jeden zdroj typů pro katalog, obnovu, přesuny i automatické firmy.
 function offer(s,a,b,r,cargo,vehicle){
  if(!a||!b||a===b||a.kind!==b.kind)return [];
  const G=Transport,stops=r?.via?.map(id=>G.stop(s,id))||[a,b];
  return Object.keys(E.fleet).filter(id=>{
   if(E.fleet[id][1]!==a.kind||vehicle&&E.family[id]!==E.family[vehicle]||id==='train'&&r?.fast)return false;
   if(!E.allowed(s,id,a,b)&&E.since[id]<=E.year(s))return false;
   if(id==='tube'&&a.pid===b.pid)return false;
   return stops.some(x=>stops.some(y=>x!==y&&(r?.via||x===a)&&G.options(x,y,id,s).some(c=>!cargo||cargo===c)));
  });
 }
 function current(l){return spec(l.vehicle,l.size,l.cars)}
 const requirements={air:['Velké letiště s dráhou 3 200 m',36000],sea:['Hluboký přístav (14 m)',14800],rail:['Dlouhé nástupiště (240 m)',4600],road:['Zpevněná silnice a rampa',900]};
 function needs(s,a,b,r,x){
  if(!x||x.year>E.year(s))return {error:'Tato velikost ještě není dostupná.'};
  if(x.id==='electric'&&Zazemi.wire(s,r).cost!==0)return {error:'Nejdřív elektrifikuj celou trať.'};
  const [name,base]=requirements[a.kind],items=[];
  if(x.size==='L'&&x.f!=='bus'&&x.f!=='tram'){
   items.push(...(r.via?r.via.map(id=>Transport.stop(s,id)):[a,b]).filter(t=>!t.expanded));
   if(a.kind==='road')items.push(...s.edges.filter(e=>r.edges.includes(e.id)&&!e.expanded));
  }
  const cost=items.reduce((sum,t)=>sum+(t.points?Math.ceil(460*t.km):base),0);
  return {name,items,cost,stages:Math.max(1,Math.ceil(r.km/x.range))};
 }
 // Místo volného přepisování parametrů ukládáme jen klíč velikosti a délku.
 function setup(l,r,x){const base=Math.max(3,Math.log1p(r.km)*(r.fast?180:220)/x.speed);
  Object.assign(l,{size:x.size,cars:x.cars,speed:x.speed,capacity:x.capacity,cost:x.price+r.fee,base,duration:base});return l}
 return {variants,offer,requirements,keys,words,spec,list,current,needs,setup};
})();
