'use strict';
// Stálé ceny 1900; běžné koruny podle období účtování.
if(typeof module!=='undefined'&&module.exports){require('./ceny');require('./mesto');require('./kapacita');require('./obnova');require('./scenare');require('./vyvoj')}
if(typeof module!=="undefined"&&module.exports)require("./market");
if(typeof module!=="undefined"&&module.exports)require("./firms");
if(typeof module!=="undefined"&&module.exports)require("./deals");
if(typeof module!=="undefined"&&module.exports)require("./career");
if(typeof module!=="undefined"&&module.exports)require("./press");
if(typeof module!=="undefined"&&module.exports)require("./safety");
globalThis.Economy=(()=>{
 const MONTH=18,END=251*12,launchCost=5000000,targets=[500000,1000000,10000000,100000000,1000000000];
 const eras=[[1900,'Věk páry'],[1918,'Motory'],[1950,'Věk proudu'],[1980,'Magnety'],[2030,'Čistá energie'],[2070,'Vakuové tratě'],[2120,'Ke hvězdám']];
 const year=s=>Ceny.rok(s.month),era=s=>eras.findLastIndex(([y])=>y<=year(s));
 // key, first offer, visual family, name, km/h, capacity, price, cargo class
 const catalogue=[
 ['bus',1900,'bus','Motorový omnibus',24,18,10000,'public'],['tram',1900,'tram','Elektrická tramvaj',32,40,8900,'public'],
 ['truck',1900,'truck','Nákladní auto',20,12,4300,'goods'],['train',1900,'train','Parní vlak',62,80,20900],['ship',1900,'ship','Parník',31,120,25500],
 ['plane',1919,'plane','Vrtulové letadlo',165,16,31700,'public'],['diesel',1924,'train','Dieselový vlak',92,105,39000],['motor',1928,'train','Motorový vůz',75,46,14800,'public'],
 ['trolley',1930,'bus','Trolejbus',42,51,12300,'public'],['electric',1935,'train','Elektrický expres',130,115,78000],
 ['jet',1952,'plane','Proudové letadlo',720,68,295000,'public'],['container',1956,'ship','Kontejnerová loď',44,240,79000,'goods'],['longbus',1960,'bus','Kloubový autobus',59,84,13600,'public'],
 ['fast',1964,'train','Rychlovlak',210,145,176000,'public'],['mag',1984,'train','Městský maglev',42,55,16700,'public'],['low',1990,'tram','Nízkopodlažní tramvaj',70,107,26400,'public'],
 ['maglev',2004,'train','Dálkový maglev',431,176,348000,'public'],['battery',2010,'bus','Bateriový autobus',75,88,14900,'public'],
 ['auto',2030,'bus','Autonomní elektrobus',94,99,29800,'public'],['drone',2034,'plane','Poštovní dron',160,26,22000,'post'],['hydrogen',2040,'ship','Vodíková loď',70,280,125000],
 ['blimp',2050,'plane','Nákladní vzducholoď',132,210,119000,'goods'],['tube',2070,'train','Vakuový tubus',1190,250,1950000],['robot',2070,'ship','Automatická loď',87,350,193000],
 ['freighter',1900,'ship','Nákladní parník',23,150,38700,'goods'],['tanker',1900,'ship','Cisternová loď',24,195,49600,'goods'],
 ['lorry',1930,'truck','Silniční diesel',65,14,8500,'goods'],['coach',1959,'bus','Městský autobus',62,62,11800,'public'],
 ['rocket',2120,'plane','Raketoplán',3200,175,4500000,'public']];
 const family={},since={},classes={},fleet={};
 for(const [id,y,f,name,speed,n,price,mode] of catalogue){family[id]=f;since[id]=y;classes[id]=mode;
  fleet[id]=[name,({bus:'road',truck:'road',tram:'rail',train:'rail',ship:'sea',plane:'air'})[f],speed,n,price]}
 function allowed(s,id,a,b){if(since[id]>year(s)||!Object.hasOwn(fleet,id))return false;
  if(id==='rocket')return !!s.port?.ready&&a.pid!==b.pid&&[a.id,b.id].includes(s.port.id);
  return id!=='tube'||a.pid!==b.pid;
 }
 if(typeof module!=='undefined'&&module.exports){require('./realty');require('./holding')}
 const empty=()=>({sales:0,run:0,compensation:0,tax:0,interest:0,investment:0,credit:0,rent:0,retail:0,upkeep:0,resale:0});
 const init=()=>({towns:{},industry:{},staleCeny:1900,press:Press.init(),safety:Safety.init(),holding:Holding.init(),month:0,debt:0,book:empty(),annual:empty(),past:[],years:[],growth:{},service:{},racing:false,rivals:[{cash:250000,hubs:[]},{cash:250000,hubs:[]}],port:null,record:250000});
 function book(s,key,n){s.book[key]+=n;s.annual[key]+=n;s.cash+=['sales','credit','rent','retail','resale'].includes(key)?n:-n}
 const operating=b=>b.sales+b.rent+b.retail-b.run-b.upkeep-b.interest-(b.tax||0);
 const net=b=>operating(b)+b.resale-b.investment+b.credit;
 function loan(s,n){if(![50000,-50000].includes(n)||s.debt+n<0||s.market.lost||n>0&&s.debt+n>Cykly.limit(s)||n<0&&Holding.free(s)< -n)return false;
  s.debt+=n;book(s,'credit',n);return true}
 const age=(s,l)=>Math.floor((s.month-l.born)/12),life=id=>({bus:12,truck:12,plane:20,train:30,tram:25,ship:35})[family[id]];
 // Práce posádky je část provozu, ne nová platba navíc.
 const wages=(s,l)=>Math.round(running(s,l)*.35);
 function running(s,l){if(l.base)return Demand.running(s,l);const v=l.vehicle,worn=Math.min(3,age(s,l)/life(v));
  return Math.ceil((v==='bus'?3600:fleet[v][4])*(v==='tube'?.009:.004)*(1+worn*worn)*(year(s)>=2070&&family[v]==='ship'?.65:1))}
 function renew(s,l){const n=Sizes.current(l).price;if(l.damage||Valky.held(s,l)||!s.lines.includes(l)||!Holding.allowed(s,"transit",n)||!age(s,l))return false;
  Holding.debit(s,'transit',n);book(s,'investment',n);delete l.surplus;l.made=l.born=s.month;l.log39=[[l.income,l.spent]];Valky.order(s,l);l.duration=l.base;return true}
 // Dopravní stavby: za 60 let odepsat až na 20 %, na zemi zůstává pozemek.
 const stavba=(s,a)=>Math.max(.2,.8-(s.month-a.built)/1200);
 const prodej=(s,l)=>l.wreck?0:Math.round(Sizes.current(l).price*Math.min(l.surplus?.45:1,Math.max(.05,.9-age(s,l)*Market.rules(s).wear/Sizes.current(l).life*.8)));
 function value(s){return s.cash-s.debt+Object.values(Holding.assets(s)).reduce((a,b)=>a+b,0)}
 function transportValue(s){
  let stops=0,edges=0,fees=0,cars=0;
  for(const l of s.depot||[])cars+=prodej(s,l);
  for(const x of s.stops)stops+=Transport.stopTypes[x.kind][1]*stavba(s,x);
  for(const e of s.edges)edges+=e.cost*stavba(s,e);
  for(const l of s.lines){fees+=l.fee*stavba(s,l);cars+=prodej(s,l)}
  return Math.round(stops+edges+fees+(s.port?launchCost*stavba(s,s.port):0)+cars);
 }
 if(typeof module!=='undefined'&&module.exports)require('./chronicle');
 const base=(s,p)=>Chronicle.population(p,year(s));
 const population=(s,p)=>base(s,p)?base(s,p)+(s.growth[p.id]||0):0,district=(s,p)=>Math.min(4,Math.floor((s.growth[p.id]||0)/Math.max(1,base(s,p)*.05)));
 // Regions are a coarse game geography, used only for the space contract.
 function region(p){return p.lon< -30?(p.lat>12?'Severní Amerika':'Jižní Amerika'):p.lon>110&&p.lat< -9?'Oceánie':p.lon<40&&p.lat>35?'Evropa':p.lon<52&&p.lat<36?'Afrika':'Asie'}
 function space(s,id){const a=Transport.stop(s,id);if(s.port||year(s)<2120||!Holding.allowed(s,"transit",launchCost)||a?.kind!=='air'||!Transport.place(a.pid).pop)return false;
  Holding.debit(s,'transit',launchCost);book(s,'investment',launchCost);s.port={built:s.month,id,pid:a.pid,ocel:0,palivo:0,cestující:0,regions:[],ready:false};s.version++;return true}
 function supply(s,p,from,c,n){if(!p.pop)return;
  s.service[p.id]=(s.service[p.id]||0)+n;const r=s.port;
  if(!r||r.ready||p.id!==r.pid||!['ocel','palivo','cestující'].includes(c))return;
  r[c]+=n;const area=region(from);if(!r.regions.includes(area))r.regions.push(area);
  if(r.ocel>=100&&r.palivo>=100&&r.cestující>=250&&r.regions.length>=2){r.ready=true;s.version++}
 }
 const share=(s,id)=>Market.city(s,id);
 function close(s){const old=era(s);Market.advance(s);Zakazky.settle(s);Safety.close(s);const network=Telecom.close(s);if(s.assets.length)Realty.close(s);Obsluha.closePlants(s);
  for(const a of s.stops)book(s,"run",a.idle?Odprodej.upkeep(a):Demand.fixed(s,a));
  for(const e of s.edges)if(e.idle)book(s,'run',Odprodej.upkeep(e));
  for(const l of s.lines){const cost=l.wreck?0:Math.ceil(running(s,l)*Valky.operating(s,l)*(s.safety.maintenance===0?.9:1));l.spent+=cost;book(s,'run',cost)}
  Depo.close(s);Zazemi.close(s);Obnova.close(s);
  book(s,'interest',Math.ceil(s.debt*Market.interest(s)));Market.settle(s);Holding.close(s,network);s.past.unshift(s.book);s.past.length=Math.min(12,s.past.length);s.book=empty();
  for(const [id,n] of Object.entries(s.service)){const p=Transport.place(id),d=district(s,p);
   s.growth[id]=Math.min(p.pop*2,(s.growth[id]||0)+Math.ceil(Math.min(n*2,base(s,p)*.001)));if(d!==district(s,p))s.version++}
  Mesto.close(s);s.service={};s.month++;
  if(s.month%12===0){s.years.unshift(s.annual);s.annual=empty()}
  for(const l of s.lines)l.duration=l.base*(1+Math.min(1.5,Math.max(0,age(s,l)*Market.rules(s).wear/Sizes.current(l).life-1)*.5));
  if(old!==era(s))s.version++;Market.notice(s);Market.turn(s);Zakazky.close(s);Press.close(s);Riziko.close(s);Valky.close(s);Dejiny.close(s);Odchod.close(s);Market.review(s);Scenare.review(s);Vyvoj.close(s);
 }
 return {region,transportValue,stavba,prodej,wages,MONTH,END,launchCost,targets,eras,year,era,fleet,family,since,classes,allowed,init,book,operating,net,loan,age,life,running,renew,value,population,district,space,supply,share,close};
})();
