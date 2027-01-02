'use strict';
// TB-24 · majetek je v grafu provozovatele, odstavený vůz není linka.
globalThis.Odprodej=(()=>{
 const G=Transport,E=Economy,L=Linky,M=Market,fail=error=>({error});
 const price=x=>x.cost||G.stopTypes[x.kind][1],sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
 const upkeep=x=>Math.ceil(price(x)*.00008);
 const uses=(l,x)=>l.edges.includes(x.id)||L.ids(l).includes(x.id);
 function lot(s,x){
  if(!s.stops.includes(x)&&!s.edges.includes(x))return fail('Stavba už neexistuje.');
  const edges=s.edges.filter(e=>e===x||[e.a,e.b].includes(x.id)),stops=s.stops.includes(x)?[x]:[];
  const lines=s.lines.filter(l=>uses(l,x)||edges.some(e=>uses(l,e)));
  const ends=s.stops.filter(a=>edges.some(e=>[e.a,e.b].includes(a.id))&&!stops.includes(a));
  const shared=[];for(const a of ends){
   if(s.edges.some(e=>!edges.includes(e)&&[e.a,e.b].includes(a.id))||s.lines.some(l=>!lines.includes(l)&&uses(l,a)))shared.push(a);
   else stops.push(a);
  }
  if(stops.some(a=>s.port?.id===a.id)||[...lines,...edges,...stops,...shared].some(a=>a.damage))return fail('Nejdřív vyřeš opravu nebo ochranu kosmodromu.');
  return {x,edges,stops,shared,lines};
 }
 function plot(s,x){const a=x.a?G.stop(s,x.a):x,p=G.place(a.pid),base=price(x);
  if(!p.pop||s.assets.some(t=>Land.lot(t)&&t.pid===a.pid&&Realty.covers(t,a.x,a.z)))return;
  const m2=x.a?Math.min(80000,x.km*(a.kind==='rail'?12000:8000)):({rail:4400,road:600,sea:6500,air:14000})[a.kind];
  return {pid:a.pid,x:a.x,z:a.z,m2,limit:Math.floor(base*.09)};
 }
 const value=(s,a)=>Math.min(a.limit,Math.floor(a.m2*Land.rate(s,G.place(a.pid),a)*.85));
 function land(s,a){if(Odchod.restricted(s,a.pid))return fail(Odchod.redirect);if(!s.plots24?.includes(a))return fail('Půda není tvoje.');const n=value(s,a);
  L.change(s,'Pozemek',-n,()=>{s.plots24.splice(s.plots24.indexOf(a),1);E.book(s,'resale',n)});return {price:n}}
 function quote(s,x,mode,buyer){
  const q=lot(s,x);if(q.error)return q;
  if(!['idle','open'].includes(mode)&&Odchod.restricted(s,x.pid||G.stop(s,x.a)?.pid))return fail(Odchod.redirect);
  const parts=[...q.edges,...q.stops],base=sum(parts,price),condition=sum(parts,a=>price(a)*E.stavba(s,a));
  const profit=sum(q.lines,l=>(l.income-l.spent)/Math.max(1,s.month-l.built));
  const ask=Math.floor(Math.min(base*.85,condition*Math.max(.45,Math.min(1.05,.82+profit*18/base))));
  let n=0,extra=0,bid=0;const plots=[];
  if(mode==='idle'||mode==='open'){
   if(!!x.idle!==(mode==='open'))return fail('Stav se změnil.');
   return {...q,stops:x.a?[]:[x],edges:x.a?[x]:[],lines:x.idle?[]:q.lines,mode,price:0,fee:x.idle?0:upkeep(x)};
  }else if(mode==='scrap'){
   n=Math.floor(condition*(E.year(s)<1950?.32:E.year(s)<2000?.27:.22));
   for(const a of parts){const u=plot(s,a);if(u)plots.push(u)}
   if((s.plots24?.length||0)+plots.length>4000)return fail('Nejdřív prodej volné pozemky.');
  }else if(mode==='market'||mode==='offer'){
   const root=s.market.bot==null?s:buyer;
   if(mode==='market'){
    const {rival,bid:top}=M.auctionBid(root,s,buyer,Math.floor(ask*.68),0);bid=top;
    if(!buyer)buyer=rival;
    n=Math.min(Math.floor(base*.85),bid?bid+(buyer===rival?0:500):Math.floor(ask*.68));
   }else n=Math.floor(ask*(buyer&&M.metrics(buyer).state>=2?.74:profit<0?.89:1));
   if(buyer){extra=sum(q.shared,price);
    if(!M.others(s).includes(buyer)||buyer.stops.length+q.stops.length+q.shared.length>2000||buyer.edges.length+q.edges.length>2000||Holding.free(buyer)<n+extra)return fail('Kupující odmítá: nestačí hotovost nebo kapacita sítě.');
   }else if(mode!=='market')return fail('Vyber dopravce.');
  }else return fail('Neznámá volba.');
  return {...q,mode,price:n,base,ask,extra,bid,buyer,plots};
 }
 function transact(s,x,mode,buyer){const q=quote(s,x,mode,buyer);if(q.error)return q;
  const t=q.buyer,root=s.market.bot==null||!t?s:t;
  L.change(root,mode==='idle'?'Odstavení':mode==='open'?'Obnovení':'Odprodej',root===s?-q.price:q.price+q.extra,()=>{
   for(const l of q.lines)Depo.park(s,l);
   if(mode==='idle'||mode==='open'){
    const list=x.a?s.edges:s.stops;list[list.indexOf(x)]={...x,idle:mode==='idle'};return;
   }
   if(t){const ids=new Map();for(const a of [...q.stops,...q.shared]){ids.set(a.id,t.next);t.stops.push({...a,id:t.next++,idle:false,listed:null})}
    for(const e of q.edges)t.edges.push({...e,a:ids.get(e.a),b:ids.get(e.b),id:t.next++,idle:false,listed:null,lane:t.market.bot==null?0:.18*(t.market.bot+1)});
    E.book(t,'investment',q.price+q.extra);
   }
   for(const a of q.stops)s.stops.splice(s.stops.indexOf(a),1);
   for(const e of q.edges)s.edges.splice(s.edges.indexOf(e),1);
   if(q.plots.length)(s.plots24??=[]).push(...q.plots);
   E.book(s,'resale',q.price);
  },root===s?t:s);return q;
 }
 function offers(s){return s.market.firms.flatMap(b=>[...b.edges,...b.stops].filter(x=>x.listed!=null).map(x=>({b,x})))}
 function decide(s,b,tell){
  const listed=[...b.edges,...b.stops].find(x=>x.listed!=null);
  if(listed){if(b.month-listed.listed<12)return false;
   const q=transact(b,listed,'market',s.market.firms.find(t=>t!==b&&Holding.free(t)>price(listed)*2));
   if(!q.error){tell('prodává ztrátovou trasu na trhu.');return true}return false}
  const bad=b.lines.find(l=>l.loss>=6&&!l.damage);
  if(bad){const x=b.edges.find(e=>bad.edges.includes(e.id))||G.stop(b,bad.a);
   if(!lot(b,x).error){x.listed=b.month;tell('nabízí ztrátovou trasu. Otevři Linky → Prodat trať.');return true}}
  const parked=b.depot?.find(v=>!v.transfer);if(parked){
   const line=b.lines.find(l=>l.income>l.spent&&Depo.kind(l)===Depo.kind(parked));
   if(line&&!Depo.move(b,[parked],L.ids(line),line.cargo).error){tell('posiluje linku vozem z depa.');return true}
   for(const e of b.edges)if(e.kind===Depo.kind(parked)&&!Depo.move(b,[parked],[e.a,e.b]).error){tell('přesouvá vůz z depa.');return true}
  }
  // Neexperimentovat s jediným zdrojem příjmů firmy.
  if(b.lines.length<2||b.month%12>=M.rules(b).pace||b.cash<70000)return false;
  const l=b.lines.find(v=>!v.via&&v.income>v.spent&&v.trips>=12&&Demand.human(v.cargo));if(!l)return false;
  const p=G.place(G.stop(b,l.b).pid),a=b.stops.find(x=>x.kind===Depo.kind(l)&&![l.a,l.b].includes(x.id)&&World.distance(p,G.place(x.pid))<110),dest=a?.id||World.places.filter(q=>q.pop&&q!==p&&World.distance(p,q)<110).sort((a,c)=>c.pop-a.pop)[0]?.id;
  if(dest&&!L.edit(b,l,[l.a,l.b,dest]).error){tell('prodlužuje výdělečnou linku.');return true}return false;
 }
 return {lot,quote,transact,value,land,upkeep,offers,decide};
})();

if(typeof module!=='undefined'&&module.exports)require('./odchod');
