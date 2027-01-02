'use strict';
globalThis.Obnova=(()=>{
 const ages=[5,10,15,20,25,30,35];
 // Doporučení v parku používá dosavadní obsazenost a zájem, ne další simulaci pro každý kus.
 const key=x=>[x.id,x.size,x.cars].join(':');
 function offer(s,l,r=l){const E=Economy,G=Transport,Z=Sizes,park=l.park&&r===l;
  const a=G.stop(s,r.a),b=G.stop(s,r.b),items=[],payload=Smes.active(l);
  let demand=l.capacity*(l.seats29?l.used29/l.seats29:1);
  if(!park&&a&&b&&!r.via&&Demand.human(l.cargo)){
   const d=Demand.pair(s,l);demand=Math.max(demand,l.capacity*Math.min(3,d.interest/d.supply));
  }
  const ids=park?Object.keys(E.fleet).filter(k=>E.family[k]===E.family[l.vehicle]&&E.classes[k]===E.classes[l.vehicle]&&(k!=='rocket'||l.vehicle===k)):
   Z.offer(s,a,b,r,l.cargo,l.vehicle).filter(id=>payload.every(c=>Z.offer(s,a,b,r,c,l.vehicle).includes(id)));
  for(const id of ids)for(const x of Z.variants(s,id,l.cars>2?l.cars:4)){
   const plan=park?{}:Z.needs(s,a,b,r,x),reason=x.locked?'od '+x.year:plan.error?plan.error:plan.cost?plan.name:x.capacity<l.load?'po vyložení':'';
   items.push({...x,reason});
  }
  const usable=items.filter(x=>!x.reason),best=usable.sort((x,y)=>Math.abs(x.capacity-demand)-Math.abs(y.capacity-demand)||x.price-y.price)[0];
  if(best)best.recommended=true;return items;
 }
 function choice(s,l,k,r){return offer(s,l,r).find(x=>key(x)===k&&!x.reason)}
 function install(s,l,x){Smes.scale(l,x);l.vehicle=x.id;delete l.surplus;l.made=l.born=s.month;l.log39=[[l.income,l.spent]];if(!l.park)Valky.order(s,l);Sizes.setup(l,l,x)}
 function model(s,l){const E=Economy;
  for(const id of Object.keys(E.fleet).filter(k=>E.family[k]===E.family[l.vehicle]&&E.since[k]>E.since[l.vehicle]).sort((a,b)=>E.since[b]-E.since[a])){
   const x=Sizes.spec(id,l.size,l.cars);if(!x||x.year>E.year(s)||x.capacity<l.load||id==='rocket')continue;
   if(l.park?E.classes[id]===E.classes[l.vehicle]:Linky.suitable(s,l,{...l,vehicle:id}))return x;
  }
  return Sizes.current(l);
 }
 function quote(s,years,only,picks){const items=[];let price=0,sale=0,skip=0;
  for(const l of only?[only]:Depo.all(s)){
   if(!(only&&picks)&&s.month-l.born<=years*12)continue;
   if(Valky.held(s,l)||l.damage||l.transfer){skip++;continue}
   const k=picks?.get(l.id),x=k?choice(s,l,k):model(s,l);if(!x)return {error:'Neplatná obnova',items:[],net:0};items.push({l,x});price+=x.price;sale+=Economy.prodej(s,l);
  }
  return {price,sale,skip,items,net:price-sale};
 }
 function buy(s,years,only,picks){if(!ages.includes(years)&&!(only&&Depo.all(s).includes(only)&&years===0))return false;
  const {price,sale,net,items}=quote(s,years,only,picks);if(!items.length||!Holding.allowed(s,'transit',Math.max(0,net)))return false;
  Holding.debit(s,'transit',Math.max(0,net));Economy.book(s,'resale',sale);Economy.book(s,'investment',price);
  for(const {l,x} of items)install(s,l,x);
  Transport.settle(s);return true;
 }
 function close(s){const y=s.market.auto29;if(!y)return;const q=quote(s,y);
  if(q.items.length&&Holding.free(s,'transit')-q.net>=10000&&buy(s,y))Market.report(s,`Automatická obnova: ${q.items.length} vozidel.`);
 }
 return {model,key,offer,choice,install,ages,buy,quote,close};
})();
