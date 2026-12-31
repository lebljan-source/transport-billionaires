'use strict';
globalThis.Farms=(()=>{
 const crops={milk:['Mléčná farma','mléko'],beef:['Dobytek','dobytek'],hens:['Drůbež','vejce'],grain:['Obilí','obilí'],potato:['Brambory','brambory'],beet:['Cukrovka','cukrovka'],fruit:['Ovoce a zelenina','ovoce a zelenina'],vine:['Vinice','hrozny'],coffee:['Káva','káva'],cane:['Cukrová třtina','cukrová třtina'],cotton:['Bavlna','bavlna'],rice:['Rýže','rýže']};
 const works={dairy:['mléko','mléčné výrobky'],mill:['obilí','mouka'],bakery:['mouka','pečivo'],meat:['dobytek','maso'],sugar:['cukrovka','cukr']};
 const inputs={'cukrová třtina':'sugar',...Object.fromEntries(Object.entries(works).map(([k,[c]])=>[c,k]))};
 const cargo=[...new Set([...Object.values(crops),...Object.values(works)].map(x=>x[1]))];
 const food=c=>cargo.includes(c)&&!inputs[c]&&!['cukr','bavlna'].includes(c);
 const fresh={'mléko':11,'mléčné výrobky':16,'maso':12,'pečivo':14,'ovoce a zelenina':20,'hrozny':23,'vejce':30};
 const tech=y=>y>=2050?['Vertikální farmy',4]:y>=1970?['Moderní technika',2.45]:y>=1920?['Traktory',1.55]:['Koně a ruční práce',1];
 function choices(a){const p=Transport.place(a.pid),lat=Math.abs(p.lat),r=Chronicle.region(p);
  if(!['orná půda','louka'].includes(Land.soil(p,a)))return [];
  const list=['milk','beef','hens','grain','potato','fruit'];
  if(lat>=28&&lat<60)list.push('beet');if(lat>25&&lat<53)list.push('vine');
  if(lat<26)list.push('coffee','cane','cotton','rice');else if(lat<42&&['east','west'].includes(r))list.push('rice');return list;
 }
 const price=a=>3200+Realty.units(a)*800;
 function start(s,a,k){if(Dejiny.blocked(s,a)||!s.assets.includes(a)||!Land.lot(a)||s.month>=Economy.END)return false;
  if(k===null&&a.farm){delete a.farm;delete a.batch;delete a.trend}
  else if(!a.farm&&!a.lease&&!Land.occupied(s,a)&&choices(a).includes(k)&&Holding.allowed(s,"agro",price(a))){
   a.farm=k;Holding.debit(s,'agro',price(a));Economy.book(s,'investment',price(a));
  }else return false;
  Transport.settle(s);return true;
 }
 function harvest(s,a){const p=Transport.place(a.pid),m=(s.month+(p.lat<0?6:0))%12,y=Economy.year(s);
  const herd=['milk','beef','hens'].includes(a.farm),rich=(Land.soil(p,a)==='louka')===herd;
  const season=herd?(m<3||m>9?.72:1):y>=2050?1:[6,7,8,9].includes(m)?3:0;
  return Math.round((Safety.impact(s,a.pid)<1?(Safety.effect(s,a.pid).crop?.18:.52):1)*Realty.units(a)*season*(1+.25*Telecom.signal(s,a.pid))*(rich?10:7)*tech(y)[1]);
 }
 function produce(a,c,n,time){if(!n)return;
  const batch=a.batch??={n:0,at:time};if(fresh[c]&&time-batch.at>fresh[c])batch.n=0;
  if(!batch.n)batch.at=time;batch.n=Math.min(480,batch.n+n);
 }
 // Herní odhad: dávka sklizně 60 kg; prodej pouze za přijatou surovinu.
 const tonnes=n=>n*.06;
 function sale(s,l,n){
  const a=sites(s,Transport.stop(s,l.a)).find(x=>x.farm&&output(x)===l.cargo);if(!a)return;
  const y=Economy.year(s),price=y<1920?35:y<1950?24:y<1990?12:6;
  const value=Math.round(Market.demand(s,a.pid,"agro")*s.market.price*tonnes(n)*price*(l.cargo==="mléko"?1.8:1));
  a.sales+=value;Economy.book(s,"retail",value);
 }
 function close(s,a){if(!a.farm)return;
  a.harvest=Obsluha.output(a,'trend',harvest(s,a));produce(a,crops[a.farm][1],a.harvest,s.time);
  const cost=Math.ceil(Realty.units(a)*14*tech(Economy.year(s))[1]);a.run+=cost;Economy.book(s,'upkeep',cost);
 }
 const output=a=>a.farm?crops[a.farm][1]:works[a.kind]?.[1];
 const serves=(s,a,b)=>Realty.ready(s,a)&&Realty.near(a,b,.95)&&!s.stops.some(t=>t.pid===a.pid&&t.kind===b.kind&&Transport.dist(t,a)<Transport.dist(a,b));
 const sites=(s,b)=>s.assets.filter(a=>serves(s,a,b));
 const existing=b=>Transport.place(b.pid).pop&&Math.hypot(b.x,b.z)<.65;
 const accepts=(a,c)=>inputs[c]?a.kind===inputs[c]:food(c)?!!Realty.types[a.kind].need:a.kind==='plant';
 function options(s,a,b){if(!s)return cargo;
  const targets=sites(s,b);return [...new Set(sites(s,a).map(output).filter(c=>c&&(existing(b)||targets.some(t=>accepts(t,c)))))];
 }
 const chilled=l=>['road','rail'].includes(Economy.fleet[l.vehicle][1])&&l.built>=360;
 const expired=(s,l)=>fresh[l.cargo]&&s.time-l.picked>fresh[l.cargo]*(chilled(l)?4:1);
 function load(s,l,b){for(const a of sites(s,b))if(output(a)===l.cargo&&a.batch?.n){const u=a.batch;
   if(fresh[l.cargo]&&s.time-u.at>fresh[l.cargo]){u.n=0;continue}
   l.picked=u.at;l.load=Math.min(u.n,l.capacity);u.n-=l.load;Obsluha.pick(a,'trend',l.load);break
  }}
 function unload(s,l,b,n){const c=l.cargo;
  if(expired(s,l)){l.spoiled=(l.spoiled||0)+n;return false}
  const a=sites(s,b).find(x=>accepts(x,c));if(!a)return !!existing(b);
  if(inputs[c])produce(a,output(a),Obsluha.output(a,'trend',n),s.time);
  else if(food(c))s.service[b.pid]=(s.service[b.pid]||0)+2*n;
  else {const bin=s.stocks['t'+b.id]??={};bin.zboží=Math.min(180,(bin.zboží||0)+n)}
  return true;
 }
 return {sale,tonnes,start,crops,works,price,choices,tech,cargo,food,fresh,harvest,close,output,options,chilled,expired,load,unload};
})();
