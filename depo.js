'use strict';
globalThis.Depo=(()=>{
 const G=Transport,L=Linky,E=Economy,fail=error=>({error});
 const all=s=>s.lines.concat(s.depot||[]),kind=l=>E.fleet[l.vehicle][1];
 const name=l=>({road:'Garáž',rail:'Depo',air:'Hangár',sea:'Dok'})[kind(l)];
 const fee=l=>Math.ceil(Sizes.current(l).price*.00015);
 const where=(s,l)=>l.park||G.stop(s,l.via?l.via[l.marks.reduce((best,t,i)=>Math.abs(l.t-t)<Math.abs(l.t-l.marks[best])?i:best,0)]:l.t>.5?l.b:l.a);
 function park(s,l){
  const a=where(s,l);a.yard=true;const {pid,x,z,id}=a,v={...l,park:{pid,x,z,id},load:0,edges:[],points:[],fee:0};
  for(const k of ['pass','marks','paths','via','manifest','picked','segments','entries','transfer','loss','lastNet'])delete v[k];
  Smes.clear(v);s.lines.splice(s.lines.indexOf(l),1);(s.depot??=[]).push(v);
 }
 function store(s,list){if(!list.length||new Set(list).size!==list.length||list.some(l=>Valky.held(s,l)||l.damage||!s.lines.includes(l)))return fail('Vyber provozuschopné vozy.');
  L.change(s,'Do depa',0,()=>list.forEach(l=>park(s,l)));return {count:list.length};
 }
 function sell(s,l){if(!all(s).includes(l)||Valky.held(s,l)||l.damage||l.transfer)return fail('Vůz není k dispozici.');
  if(Odchod.restricted(s,where(s,l).pid))return fail(Odchod.redirect);
  const n=E.prodej(s,l);L.change(s,'Prodej vozu',-n,()=>{const a=l.park?s.depot:s.lines;a.splice(a.indexOf(l),1);E.book(s,'resale',n)});return {price:n};
 }
 function quote(s,list,via,cargo,picks){
  if(!list.length||new Set(list).size!==list.length||list.some(l=>!all(s).includes(l)||Valky.held(s,l)||l.damage||l.transfer))return fail('Vyber provozuschopné vozy.');
  const r=L.route(s,via);if(r.error)return r;const to=G.stop(s,r.a),p=G.place(to.pid),moves=[];let cost=0;
  for(const l of list){const v={...l,cargo:cargo||l.cargo},key=picks?.get(l.id),x=key&&Obnova.choice(s,v,key,r);
   if(key&&!x)return fail('Tato výměna není dostupná.');
   if(x){v.vehicle=x.id;v.size=x.size;v.cars=x.cars}if(l.mix&&!Smes.serves(l,v.cargo))return fail('Nejdřív uprav rozdělení nákladu.');
   if(!L.suitable(s,r,v))return fail('Neslučitelný druh, trakce, náklad nebo délka vozu č. '+l.id+'.');
   const from=where(s,l),q=G.place(from.pid),start=G.stop(s,from.id),link=start&&start.pid===from.pid?start===to?{km:0}:G.route({edges:s.edges},start,to):null;
   const ship=E.region(p)!==E.region(q)||!link||!!link.error||!!link.fee;
   const km=ship?p===q?G.dist(from,to):World.distance(p,q):link.km;
   const months=1+Math.floor(km/500)+(ship?2:0),price=Math.ceil(Sizes.current(l).price*Math.min(.45,.02+km*.000025+(ship?.12:0)));
   const credit=x?E.prodej(s,l):0;cost+=price+(x?x.price-credit:0);moves.push({l,x,credit,price,ship,months,km,cargo:v.cargo,via:[...via]});
  }
  if(!Holding.allowed(s,'transit',cost))return fail('Chybí peníze na přepravu.');return {cost,moves};
 }
 function move(s,list,via,cargo,picks){const q=quote(s,list,via,cargo,picks);if(q.error)return q;
  L.change(s,'Přesun vozidel',q.cost,()=>{
   let sale=0;for(const {l,months,ship,cargo,via,x,credit} of q.moves){if(!l.park)park(s,l);
    const i=s.depot.findIndex(v=>v.id===l.id);s.depot[i]={...s.depot[i],cargo,transfer:{until:s.month+months,ship,via}};
    if(x){sale+=credit;Obnova.install(s,s.depot[i],x)}}
   Holding.debit(s,'transit',Math.max(0,q.cost));if(sale)E.book(s,'resale',sale);E.book(s,'investment',q.cost+sale);
  });return q;
 }
 function close(s){
  for(const l of s.lines){const net=l.income-l.spent;l.loss=net<(l.lastNet||0)?(l.loss||0)+1:0;l.lastNet=net}
  for(const l of [...s.depot||[]]){
   if(!l.transfer){const n=fee(l);l.spent+=n;E.book(s,'run',n);if((s.month+1)%4)l.born++;continue}
   if(l.transfer.until>s.month+1)continue;
   if(!l.transfer.via.length){delete l.transfer;continue}
   const r=L.route(s,l.transfer.via);delete l.transfer;if(r.error||!L.suitable(s,r,l))continue;
   const v=L.reset(l,r);v.lastNet=v.income-v.spent;s.lines.push(v);s.depot.splice(s.depot.indexOf(l),1);s.version++;
  }
 }
 function validate(s,ids,check,int,list,cargo){check(list(s.depot||[],500-s.lines.length));
  for(const v of s.depot||[]){const x=Sizes.current(v),a=v.park;
   check(x&&x.year<=E.year(s)&&a&&G.place(a.pid)&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&int(a.id)&&cargo.includes(v.cargo)&&!v.damage&&!v.wreck);
   check(v.id&&int(v.id,s.next-1)&&!ids.has(v.id)&&int(v.born,s.month)&&int(v.built,s.month)&&int(v.income)&&int(v.spent)&&int(v.trips));ids.add(v.id);
   v.points=[];check([undefined,1,.8,1.25].includes(v.tariff)&&[undefined,1,.5].includes(v.frequency)&&v.base>0&&Number.isFinite(v.duration)&&v.duration>=v.base);
   Smes.validate(s,v,x,check,int,cargo);if(v.transfer){const t=v.transfer;check(int(t.until,s.month+50)&&t.until>s.month&&list(t.via,16)&&t.via.every(i=>int(i))&&typeof t.ship==='boolean')}
  }
 }
 return {all,kind,name,fee,where,park,store,sell,quote,move,close,validate};
})();
if(typeof module!=='undefined'&&module.exports)require('./odprodej');
