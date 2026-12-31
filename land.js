'use strict';
// Metry čtvereční, stálé koruny roku 1900. Dobový index přidává až rozhraní.
globalThis.Land=(()=>{
 const lot=a=>a.kind==='parcel',area=a=>40000*a.nx*a.nz;
 const overlap=(a,b)=>a.pid===b.pid&&Math.abs(a.x-b.x)<(Realty.width(a)+Realty.width(b))/2-1e-8&&Math.abs(a.z-b.z)<(Realty.depth(a)+Realty.depth(b))/2-1e-8;
 const contains=(a,b,r=0)=>a.pid===b.pid&&Realty.covers(a,b.x,b.z,r);
 const occupied=(s,a)=>s.assets.some(b=>a!==b&&overlap(a,b))||s.stops.some(b=>contains(a,b,b.kind==='air'?.36:.065))||s.edges.some(e=>!e.remote&&e.pid===a.pid&&e.points.some(q=>Realty.covers(a,q.x,q.z,.03)));
 function soil(p,a){
  if([[-1,0],[1,0],[0,1],[0,-1]].some(([x,z])=>World.wet(p,a.x+x*.23,a.z+z*.23)))return 'u vody';
  if(Math.hypot(a.x,a.z)<.88)return 'stavební';
  const n=Math.sin(a.x*4+p.lon)+Math.cos(a.z*3+p.lat);
  return n>1.46?'les':n>0?'louka':'orná půda';
 }
 function rate(s,p,a,planned=false,residential=true){
  const y=Economy.year(s),t=y-1900,d=Math.hypot(a.x,a.z),pop=Economy.population(s,p)/1e6;
  const region=Chronicle.region(p),capital=({ 'New York':1.32,'Tokio':1.19,'Londýn':1.1 })[p.name]||Math.min(1,.38+Math.sqrt(pop)*.28);
  const peak=Math.max(Chronicle.population(p,Math.max(1900,y-12))/1e6,.001);
  const scarcity=Math.min(1,pop/6),core=1/(1+d*1.35),front=.42+Math.sqrt(pop)*.88+Math.min(t,130)*.005;
  const urban=front>d?1:.27,wealth=Math.exp(Math.min(t,125)*(.004+.016*capital)+Math.max(0,t-125)*.002);
  const slump=pop<peak*.99?Math.pow(pop/peak,3):1;
  const cycle=(1+.09*Math.sin(t*.47+p.lon))*Valky.land(s,p)*Cykly.rent(s,p);
  let access=planned?.55:0;
  for(const b of s.stops)if(b.pid===p.id){const f=Math.max(0,1-Transport.dist(a,b)/1.25);
   if(f)access=Math.max(access,f*((b.kind==='rail'?.35:.18)+(s.lines.some(l=>l.a===b.id||l.b===b.id)?.2:0)))}
  const quality=({'u vody':1.23,'les':.8,'louka':.94})[soil(p,a)]||1;
  return (.11+.89*Math.min(1,Math.max(0,(pop-2)/2)))*(.023+.064*Math.sqrt(pop))*(.36+1.6*core)*(1+scarcity*core)*urban*quality*wealth*cycle*slump*(1+access)*(1+.22*Telecom.signal(s,p.id))*(residential?Mesto.price(s,{pid:p.id,x:a.x,z:a.z}):1);
 }
 const value=(s,a,planned=false)=>Math.max(1,Math.round(area(a)*rate(s,Transport.place(a.pid),a,planned)));
 const tax=(s,a)=>Math.ceil(.004*value(s,a)),net=(s,a)=>Math.floor(.98*value(s,a));
 function close(s,a){
  const due=tax(s,a),m=s.month%12;
  a.run=Math.floor((m+1)*due/12)-Math.floor(m*due/12);a.rent=a.lease?Math.ceil(a.cost*.008/12*Cykly.rent(s,Transport.place(a.pid))*Mesto.rent(s,a)):0;
  Economy.book(s,'upkeep',a.run);Economy.book(s,'rent',a.rent);
  if(m===11)a.history.push(value(s,a));
 }
 function manage(s,a,action){
  if(!s.assets.includes(a)||!lot(a)||s.month>=Economy.END||a.farm||occupied(s,a))return false;
  if(action==='lease')a.lease=!a.lease;
  else if(action==='sell'&&!a.lease){Economy.book(s,'resale',net(s,a));s.assets.splice(s.assets.indexOf(a),1)}else return false;
  Transport.settle(s);return true;
 }
 // Integrace záboru po dílech; za stejný vzorek se nikdy neplatí dvakrát.
 function quote(s,r){
  const lots=s.assets.filter(lot);let gross=0,free=0,blocked=false;
  function sample(pid,q,m2){const p=Transport.place(pid);if(!p.pop)return;
   if(Market.others(s).some(t=>t.assets.some(a=>a.pid===pid&&Realty.covers(a,q.x,q.z))))blocked=true;
   // Dopravní výkup podle tarifu, bez slevy pro druhou souběžnou trať.
   const n=rate(s,p,q,false,!!r.asset)*m2,owner=lots.find(a=>a.pid===pid&&Realty.covers(a,q.x,q.z));gross+=n;
   if(owner){if(owner.lease||owner.farm)blocked=true;free+=n}
  }
  if(r.asset){const a=r.asset,d=Realty.types[a.kind].size;
   for(const u of Realty.plots(a))for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)sample(a.pid,{x:u.x+i*d/5,z:u.z+j*d/5},d*d*40000);
  }
  for(const a of r.stops)sample(a.pid,a,({road:600,rail:4400,air:14000,sea:6500})[a.kind]);
  for(const e of r.edges||(r.edge?[r.edge]:[]))if(!e.remote)e.points.slice(1).forEach((q,i)=>sample(e.pid,Transport.point(q,e.points[i],.5),Transport.dist(q,e.points[i])*(e.kind==='rail'?12000:8000)));
  if(blocked)return {error:'Překáží cizí vlastnictví, pacht nebo farma.'};
  const market=Math.round(gross-free),land=Math.round(market*1.2),saving=Math.round(Math.round(gross)*1.2)-land;
  const crossing=(r.edges||(r.edge?[r.edge]:[])).reduce((n,e)=>n+Cesta.krizeni(s,e),0);
  let access=0;
  for(const a of r.stops){if(!a.access&&!Napojeni.connect(s,a))return {error:'Nelze připojit stanici k ulici. Přesuň ji blíž k síti.'};access+=a.access.cost}
  return {...r,market,land,saving,crossing,access,cost:r.cost+access+land+crossing,revision:Transport.revision(s),month:s.month};
 }
 return {lot,area,overlap,occupied,soil,rate,value,tax,net,close,manage,quote};
})();
