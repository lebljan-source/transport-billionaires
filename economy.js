'use strict';
// Pure campaign model. Money is in whole game crowns. Month numbers start at zero.
globalThis.Economy=(()=>{
 const MONTH=18,END=251*12,launchCost=5000000,targets=[500000,1000000,10000000,100000000,1000000000];
 const eras=[[1900,'Věk páry'],[1918,'Motory'],[1950,'Věk proudu'],[1980,'Magnety'],[2030,'Čistá energie'],[2070,'Vakuové tratě'],[2120,'Ke hvězdám']];
 const year=s=>1900+Math.floor(Math.min(END-1,s.month)/12),era=s=>eras.findLastIndex(([y])=>y<=year(s));
 // key, first offer, visual family, name, km/h, capacity, price, cargo class
 const catalogue=[
 ['bus',1900,'bus','Motorový omnibus',24,18,3600,'public'],['tram',1900,'tram','Elektrická tramvaj',32,40,8900,'public'],
 ['truck',1900,'truck','Nákladní auto',20,12,4300,'goods'],['train',1900,'train','Parní vlak',62,80,20900],['ship',1900,'ship','Parník',31,120,25500],
 ['plane',1919,'plane','Vrtulové letadlo',165,16,31700,'public'],['diesel',1924,'train','Dieselový vlak',92,105,39000],['motor',1928,'train','Motorový vůz',75,46,14800,'public'],
 ['trolley',1930,'bus','Trolejbus',42,51,12300,'public'],['electric',1935,'train','Elektrický expres',130,115,78000],
 ['jet',1952,'plane','Proudové letadlo',720,68,295000,'public'],['container',1956,'ship','Kontejnerová loď',44,240,79000,'goods'],['longbus',1960,'bus','Kloubový autobus',59,84,18400,'public'],
 ['fast',1964,'train','Rychlovlak',210,145,176000,'public'],['mag',1984,'train','Městský maglev',42,55,16700,'public'],['low',1990,'tram','Nízkopodlažní tramvaj',70,107,26400,'public'],
 ['maglev',2004,'train','Dálkový maglev',431,176,348000,'public'],['battery',2010,'bus','Bateriový autobus',75,76,23700,'public'],
 ['auto',2030,'bus','Autonomní elektrobus',94,99,29800,'public'],['drone',2034,'plane','Poštovní dron',160,26,22000,'post'],['hydrogen',2040,'ship','Vodíková loď',70,280,125000],
 ['blimp',2050,'plane','Nákladní vzducholoď',132,210,119000,'goods'],['tube',2070,'train','Vakuový tubus',1190,250,1950000],['robot',2070,'ship','Automatická loď',87,350,193000],
 ['rocket',2120,'plane','Raketoplán',3200,175,4500000,'public']];
 const family={},since={},classes={},fleet={};
 for(const [id,y,f,name,speed,n,price,mode] of catalogue){family[id]=f;since[id]=y;classes[id]=mode;
  fleet[id]=[name,({bus:'road',truck:'road',tram:'rail',train:'rail',ship:'sea',plane:'air'})[f],speed,n,price]}
 function allowed(s,id,a,b){if(since[id]>year(s)||!Object.hasOwn(fleet,id))return false;
  if(id==='rocket')return !!s.port?.ready&&a.pid!==b.pid&&[a.id,b.id].includes(s.port.id);
  return id!=='tube'||a.pid!==b.pid;
 }
 const empty=()=>({sales:0,run:0,interest:0,investment:0,credit:0});
 const init=()=>({month:0,debt:0,book:empty(),annual:empty(),past:[],years:[],growth:{},service:{},racing:false,rivals:[{cash:250000,hubs:[]},{cash:250000,hubs:[]}],port:null,record:250000});
 function book(s,key,n){s.book[key]+=n;s.annual[key]+=n;s.cash+=['sales','credit'].includes(key)?n:-n}
 const net=b=>b.sales-b.run-b.interest-b.investment+b.credit;
 function loan(s,n){if(![50000,-50000].includes(n)||s.debt+n<0||s.debt+n>500000||n<0&&s.cash< -n)return false;
  s.debt+=n;book(s,'credit',n);return true}
 const age=(s,l)=>Math.floor((s.month-l.born)/12),life=id=>({bus:12,truck:12,plane:20,train:30,tram:25,ship:35})[family[id]];
 function running(s,l){const v=l.vehicle,worn=Math.min(3,age(s,l)/life(v));
  return Math.ceil(fleet[v][4]*(v==='tube'?.009:.004)*(1+worn*worn)*(year(s)>=2070&&family[v]==='ship'?.65:1))}
 function renew(s,l){const n=fleet[l.vehicle][4];if(!s.lines.includes(l)||s.cash<n||!age(s,l))return false;
  book(s,'investment',n);l.born=s.month;l.duration=l.base;return true}
 function value(s){
  let stops=0,edges=0,fees=0,cars=0;
  for(const x of s.stops)stops+=Transport.stopTypes[x.kind][1];
  for(const e of s.edges)edges+=e.cost;
  for(const l of s.lines){fees+=l.fee;cars+=fleet[l.vehicle][4]*Math.max(.05,.9-age(s,l)/life(l.vehicle)*.8)}
  return s.cash-s.debt+Math.round(.8*(stops+edges+fees+(s.port?launchCost:0))+cars);
 }
 if(typeof module!=='undefined'&&module.exports)require('./chronicle');
 const base=(s,p)=>Chronicle.population(p,year(s));
 const population=(s,p)=>base(s,p)?base(s,p)+(s.growth[p.id]||0):0,district=(s,p)=>Math.min(4,Math.floor((s.growth[p.id]||0)/Math.max(1,base(s,p)*.05)));
 // Regions are a coarse game geography, used only for the space contract.
 function region(p){return p.lon< -30?(p.lat>12?'Severní Amerika':'Jižní Amerika'):p.lon>110&&p.lat< -9?'Oceánie':p.lon<40&&p.lat>35?'Evropa':p.lon<52&&p.lat<36?'Afrika':'Asie'}
 function space(s,id){const a=Transport.stop(s,id);if(s.port||year(s)<2120||s.cash<launchCost||a?.kind!=='air'||!Transport.place(a.pid).pop)return false;
  book(s,'investment',launchCost);s.port={id,pid:a.pid,ocel:0,palivo:0,cestující:0,regions:[],ready:false};s.version++;return true}
 function supply(s,p,from,c,n){if(!p.pop)return;
  s.service[p.id]=(s.service[p.id]||0)+n;const r=s.port;
  if(!r||r.ready||p.id!==r.pid||!['ocel','palivo','cestující'].includes(c))return;
  r[c]+=n;const area=region(from);if(!r.regions.includes(area))r.regions.push(area);
  if(r.ocel>=100&&r.palivo>=100&&r.cestující>=250&&r.regions.length>=2){r.ready=true;s.version++}
 }
 function rivals(s){if(!s.racing)return;
  // Two regional operators reinvest in the busiest towns. Existing offices share demand.
  const cities=[...new Set(s.stops.map(a=>a.pid))].map(Transport.place).filter(p=>p.pop);
  for(const [i,r] of s.rivals.entries()){
   const score=p=>(s.service[p.id]||0)*(i?5:1)+Math.sqrt(population(s,p))*(i?.15:1);
   if(s.month%6===i&&r.cash>=50000&&r.hubs.length<16){const best=cities.filter(p=>!r.hubs.includes(p.id)).sort((a,b)=>score(b)-score(a))[0];
    if(best){r.cash-=50000;r.hubs.push(best.id)}}
   for(const id of r.hubs)r.cash+=Math.round((1200+score(Transport.place(id))*.6)*(1+(year(s)-1900)/22))-500;
  }
 }
 const share=(s,id)=>s.racing?1-.14*s.rivals.filter(r=>r.hubs.includes(id)).length:1;
 function close(s){const old=era(s);rivals(s);
  for(const l of s.lines){const cost=running(s,l);l.spent+=cost;book(s,'run',cost)}
  book(s,'interest',Math.ceil(s.debt*.005));s.past.unshift(s.book);s.past.length=Math.min(12,s.past.length);s.book=empty();
  for(const [id,n] of Object.entries(s.service)){const p=Transport.place(id),d=district(s,p);
   s.growth[id]=Math.min(p.pop*2,(s.growth[id]||0)+Math.ceil(Math.min(n*2,base(s,p)*.001)));if(d!==district(s,p))s.version++}
  s.service={};s.month++;
  if(s.month%12===0){s.years.unshift(s.annual);s.annual=empty()}
  for(const l of s.lines)l.duration=l.base*(1+Math.min(1.5,Math.max(0,age(s,l)/life(l.vehicle)-1)*.5));
  if(old!==era(s))s.version++;
 }
 return {MONTH,END,launchCost,targets,eras,year,era,fleet,family,since,classes,allowed,init,book,net,loan,age,life,running,renew,value,population,district,space,supply,share,close};
})();
