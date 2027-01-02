'use strict';
// Jediný soupis pro náhled i vypořádání. U hraničního spoje nesčítat dvě země.
globalThis.Odchod=(()=>{
 const E=Economy,R=Riziko,fail=error=>({error});
 const rate=r=>r.level===3?.06:r.urgent?.38:r.level===2?.72:1;
 function items(s){const out=[],st=new Map(s.stops.map(a=>[a.id,a]));
  function add(type,x,pid,label,value,to){const p=Transport.place(pid),key=type+':'+out.length;
   out.push({type,x,key,pid,code:R.code(p),to:to&&R.code(Transport.place(to)),label:p.name+' · '+label,value:Math.round(value)})}
  for(const a of s.stops)add('stops',a,a.pid,'Stanice '+a.id,Transport.stopTypes[a.kind][1]*E.stavba(s,a)+(s.port?.id===a.id?E.launchCost*E.stavba(s,s.port):0));
  for(const a of s.edges)add('edges',a,st.get(a.a).pid,'Trať '+a.id,a.cost*E.stavba(s,a),st.get(a.b).pid);
  for(const a of s.lines)add('lines',a,st.get(a.a).pid,'Linka '+a.id+' s vozem',E.prodej(s,a)+a.fee*E.stavba(s,a),st.get(a.b).pid);
  for(const a of s.depot)add('depot',a,a.park.pid,Depo.name(a)+' · vůz '+a.id,E.prodej(s,a));
  for(const a of s.assets)add('assets',a,a.pid,Realty.types[a.kind]?.name|| (Telecom.node(a)?'Síť':a.farm?'Farma':'Pozemek'),Realty.value(s,a)+(a.farm?Math.round(.5*Farms.price(a)):0));
  for(const a of s.holding.links)add('links',a,a.pid,'Spojení',Telecom.value(s,a),a.to);
  for(const a of s.plots24||[])add('plots',a,a.pid,'Půda po trati',Odprodej.value(s,a));return out;
 }
 function quote(s,code,keys=null,dest=null){const all=items(s),rows=all.filter(a=>a.code===code&&(!keys||keys.includes(a.key)));
  if(!rows.length||keys&&rows.length!==keys.length||s.month>=E.END||s.market.lost)return fail('Vyber platné položky.');
  const set=new Set(rows.map(a=>a.x));
  // U prodeje stanice zahrnout dotčené tratě a jejich linky, nikoli cizí koncové stanice.
  for(const a of rows)if(a.type==='stops'||a.type==='edges'){
   const q=Odprodej.lot(s,a.x);if(q.error)return q;for(const x of [...q.edges,...q.lines])set.add(x);
  }
  for(const a of all)if(a.type==='links'&&rows.some(r=>r.type==='assets'&&Telecom.node(r.x)&&[a.pid,a.x.to].includes(r.pid)))set.add(a.x);
  const list=all.filter(a=>set.has(a.x)),cars=list.filter(a=>['lines','depot'].includes(a.type));
  if(list.some(a=>a.x.damage||a.x.wreck)||cars.some(a=>a.x.transfer||Valky.held(s,a.x)))return fail('Nejprve oprav škody nebo počkej na návrat vozu.');
  const p=Transport.place(rows[0].pid),target=dest&&Transport.place(dest);
  if(dest&&(!target?.pop||R.code(target)===code||!cars.length||cars.some(a=>Dejiny.blocked(s,{pid:dest,kind:Depo.kind(a.x)}))))return fail('Pro přesun vyber vozy a dostupné zahraniční město.');
  let price=0,held=0,cost=0,months=0,full=true;
  for(const a of list){const place=Transport.place(a.pid),risk=R.at(s,place),factor=rate(risk);let value=a.value;
   if(dest&&cars.includes(a)){const km=World.distance(place,target);cost+=Math.ceil(300+km*.18);months=Math.max(months,Math.min(12,1+Math.floor(km/1500)));value-=E.prodej(s,a.x)}
   const n=Math.max(0,Math.floor(value*factor));price+=n;if(risk.urgent||risk.level===3)held+=Math.floor(n/2);if(factor<1)full=false;
  }
  if(cost>Holding.free(s)+price-held)return fail('Na přepravu chybí volné peníze.');
  const part={};for(const k of ['assets','links','lines','depot','edges','stops','plots'])part[k]=list.filter(r=>r.type===k).map(r=>r.x);
  // Na dražbu TB-21 jen soběstačný balík bez sdílených uzlů.
  let buyer;if(full&&!dest&&!part.plots.length&&!part.links.length&&!part.assets.some(Telecom.node)&&s.market.bot==null&&price>0&&part.edges.every(x=>[x.a,x.b].every(id=>set.has(Transport.stop(s,id))))&&part.lines.every(l=>[l.a,l.b].every(id=>set.has(Transport.stop(s,id)))&&l.edges.every(id=>part.edges.some(x=>x.id===id)))){
   const b=Market.auctionBid(s,s,s,price,0).rival;
   if(b&&!b.market.lost&&b.lines.length+b.depot.length+cars.length<=500&&b.assets.length+part.assets.length<=500&&b.edges.length+part.edges.length<=2000&&b.stops.length+part.stops.length<=2000&&[...part.stops,...part.assets].every(a=>!Dejiny.blocked(b,a)))buyer=b;
  }
  return {list,buyer,part,p,cars,price,held,now:price-held,cost,months};
 }
 function sell(s,code,keys=null,dest=null){const q=quote(s,code,keys,dest);if(q.error)return q;
  const {part,buyer,price,held,now,cost,months,cars}=q;
  if(dest)for(const {x} of cars){if(!x.park)Depo.park(s,x);const v=s.depot.find(l=>l.id===x.id);v.park={pid:dest,x:0,z:0,id:0};v.transfer={ship:true,until:s.month+months,via:[]}}
  if(buyer){Market.transferLot(s,buyer,part);E.book(buyer,'investment',price)}else{
   for(const k of ['assets','lines','stops','edges','depot'])if(k!=='depot'||!dest)s[k]=s[k].filter(x=>!part[k].includes(x));
   s.plots24=(s.plots24||[]).filter(x=>!part.plots.includes(x));s.holding.links=s.holding.links.filter(x=>!part.links.includes(x));
  }
  for(const a of part.stops){delete s.stocks['t'+a.id];delete s.industry['t'+a.id];for(const v of s.depot)if(v.park.id===a.id)v.park.id=0}
  E.book(s,'resale',now);if(cost){Holding.debit(s,'transit',cost);E.book(s,'investment',cost)}
  if(held){const claims=s.claims40??=[],due=s.month+12,c=claims.find(c=>c.due===due);if(c)c.amount+=held;else claims.push({due,amount:held})}
  Transport.settle(s);return q;
 }
 function close(s){if(s.claims40){for(const c of s.claims40)if(c.due<=s.month)E.book(s,'resale',c.amount);s.claims40=s.claims40.filter(c=>c.due>s.month)}
  const i=s.market.bot;if(i==null||s.month%12||!s.safety.accidents||s.market.classic&&!s.hra33)return;
  const home=Market.homeOf(s),r=R.at(s,home);if(!r.level){delete s.response40;return}
  if([1,4].includes(i)&&r.level<=2){const q=sell(s,R.code(home));if(!q.error)s.response40='odchod'}
  else if(r.level===3&&s.response40!=='odchod')s.response40='zůstává';
 }
 function restricted(s,pid){return s.market.bot==null&&(!s.market.classic||s.hra33)&&pid&&R.at(s,Transport.place(pid)).level>=2}
 const redirect='Cena se změnila. Prodej přes Firma → Můj majetek podle zemí.';
 return {items,quote,sell,close,rate,restricted,redirect};
})();
