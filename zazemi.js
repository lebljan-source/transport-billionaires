'use strict';
// TB-39: vedení patří úseku, hala stanici, hospodaření stroji (i při změně linky).
globalThis.Zazemi=(()=>{
 const names={rail:'Depo',road:'Garáž',sea:'Dok',air:'Hangár'},rate=450,robotPrice=50000;
 const fail=error=>({error});
 function wire(s,r,pay=false){
  if(Economy.year(s)<1935)return fail('Elektrifikace je dostupná od roku 1935.');
  const ids=new Set(r.edges),edges=s.edges.filter(e=>ids.has(e.id));
  if(!edges.length||edges.length!==ids.size||edges.some(e=>e.kind!=='rail'||e.idle))return fail('Nejdřív postav souvislou trať.');
  const missing=edges.filter(e=>!e.wire),cost=Math.ceil(missing.reduce((n,e)=>n+e.km,0)*rate);
  if(pay&&cost){if(!Holding.allowed(s,'transit',cost))return fail('Chybí peníze na trolej.');
   charge(s,cost);for(const e of missing)e.wire=true;
  }return {cost};
 }
 function charge(s,n){Holding.debit(s,'transit',n);Economy.book(s,'investment',n);Transport.settle(s)}
 function robot(s){if(s.robot39||Economy.year(s)<2040||!Holding.allowed(s,'transit',robotPrice))return fail('Automatizace není dostupná.');
  charge(s,robotPrice);s.robot39=true;return {cost:robotPrice}}
 const reliability=(s,l)=>Math.min(99,Sizes.current(l).reliability+(s.robot39?3:0));
 function migrate(s,check,int){
  const old=!s.park39;
  check((old||s.park39===true)&&(!s.robot39||s.robot39===true&&Economy.year(s)>=2040));
  for(const a of s.stops){if(old||s.market.bot!=null)a.yard=true;check(!a.yard||a.yard===true)}
  for(const e of s.edges)check(!e.wire||e.wire===true&&e.kind==='rail'&&Economy.year(s)>=1935);
  for(const l of [...s.lines,...s.depot]){
   if(old&&l.vehicle==='electric'&&!l.park)for(const e of s.edges)if(l.edges.includes(e.id))e.wire=true;
   if(l.vehicle==='electric'&&!l.park)check(wire(s,l).cost===0);
   if(l.made!=null)check(int(l.made,s.month));
   if(l.log39)check(Array.isArray(l.log39)&&l.log39.length<=13&&l.log39.every(t=>Array.isArray(t)&&t.length===2&&t.every(v=>int(v))));
  }s.park39=true;
 }
 function close(s){for(const l of Depo.all(s)){
  const h=l.log39??=[[l.income,l.spent]];h.push([l.income,l.spent]);if(h.length>13)h.shift();
 }}
 function row(s,l){const h=l.log39||[],[a,b]=h[0]||[0,0],[c,d]=h.at(-1)||[0,0],made=1900+Math.floor((l.made??l.born)/12);
  return {l,made,age:Economy.year(s)-made,months:Math.max(0,h.length-1),sales:c-a,cost:d-b,net:c-a-d+b,value:Economy.prodej(s,l),reliability:reliability(s,l)}
 }
 function buy(s,a,id,size,cars){const x=Sizes.spec(id,size,cars),G=Transport;
  if(!a||!s.stops.includes(a)||a.idle||!a.yard||!x||x.kind!==a.kind||x.year>Economy.year(s)||id==='rocket'&&!s.port?.ready||Depo.all(s).length>=500||!Holding.allowed(s,'transit',x.price))return fail('Zkontroluj zázemí, rok, kapacitu parku a peníze.');
  const cargo=Economy.classes[id]==='post'?G.mail:id==='tanker'?'ropa':Economy.classes[id]==='goods'?'obilí':G.people;
  const l={id:s.next++,a:a.id,b:a.id,park:{pid:a.pid,id:a.id,x:a.x,z:a.z},vehicle:id,cargo,dir:1,t:0,wait:1.6,load:0,trips:0,income:0,spent:0,log39:[[0,0]],edges:[],points:[],km:0,fee:0,born:s.month,made:s.month,built:s.month};
  Sizes.setup(l,l,x);s.depot.push(l);charge(s,x.price);return l;
 }
 function batch(s,list,mode,apply=false,target){
  const E=Economy,all=Depo.all(s);if(!list.length||new Set(list).size!==list.length||list.some(l=>!all.includes(l)||Valky.held(s,l)||l.transfer))return fail('Některý stroj není k dispozici.');
  if(mode==='Opravit'){
   const cases=s.safety.cases.filter(c=>list.some(l=>l.damage===c.num)),cost=cases.reduce((n,c)=>n+c.due,0);
   if(!cases.length||Holding.free(s)<cost||s.market.lost)return fail('Nic k opravě nebo chybí peníze.');
   if(apply)cases.forEach(c=>Safety.repair(s,c));return {cost,detail:'Oprava celých škodních událostí včetně staveb: '+cases.length};
  }
  if(list.some(l=>l.damage))return fail('Nejdřív oprav škodu.');
  if(mode==='Vyměnit'){
   const items=list.map(l=>{
    const spec=target&&Sizes.spec(target,l.size,l.cars);
    const x=target?spec&&Obnova.choice(s,l,Obnova.key(spec)):Obnova.model(s,l);
    return {l,x};
   }).filter(({l,x})=>x&&l.vehicle!==x.id);
   if(!items.length)return fail('Žádný novější slučitelný typ. Zkontroluj trolej a velikost stanic.');
   const cost=items.reduce((n,{l,x})=>n+x.price-E.prodej(s,l),0);
   if(!Holding.allowed(s,'transit',Math.max(0,cost)))return fail('Chybí peníze na doplatek.');
   if(apply){Holding.debit(s,'transit',Math.max(0,cost));for(const {l,x} of items){E.book(s,'resale',E.prodej(s,l));E.book(s,'investment',x.price);Obnova.install(s,l,x)}Transport.settle(s)}
   return {cost,detail:`Výměna ${items.length} z ${list.length}: `+items.map(({l,x})=>l.id+' → '+x.name).join(', ')};
  }
  if(!['Prodat','Sešrotovat'].includes(mode))return fail('Neznámý pokyn.');
  const cost=mode==='Prodat'?-list.reduce((n,l)=>n+E.prodej(s,l),0):0;
  if(apply)Linky.change(s,mode,cost,()=>{for(const l of list){const a=l.park?s.depot:s.lines;a.splice(a.indexOf(l),1)}E.book(s,'resale',-cost)});
  return {cost,detail:'Stroje zmizí i s nákladem, jejich linky skončí. Trať zůstane.'};
 }
 return {batch,names,rate,robotPrice,wire,robot,reliability,migrate,close,row,buy};
})();
