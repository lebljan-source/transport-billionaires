'use strict';
// Jediný městský program na trhu. Růst se připíše všem, účet jen investorovi.
globalThis.Mesto=(()=>{
 const months=36,root=s=>Market.root(s),program=(s,p)=>root(s).towns?.[p.id];
 const earned=(r,m)=>Math.floor(r.gain*Math.min(months,Math.max(0,m-r.start))/months);
 function quote(s,p){
  if(!p?.pop||Transport.place(p.id)!==p||!Economy.population(s,p))return {error:'Vyber existující město.'};
  const r=program(s,p),count=r?.count||0,left=r?r.start+months-s.month:0;
  if(left>0)return {error:'Výstavba probíhá',left,remaining:r.gain-earned(r,s.month)};
  const base=Chronicle.population(p,Economy.year(s));
  const gain=Math.min(Math.round(base*.04/2**count),p.pop*2-(s.growth[p.id]||0));
  if(count>=3||gain<1)return {error:'Město už využilo možnosti podpory.'};
  if(s.month+months>Economy.END||s.market.lost)return {error:'Na tři roky výstavby už nezbývá čas.'};
  const cost=Math.round((6000+6000*Math.sqrt(Economy.population(s,p)/500000))*(1+(Economy.year(s)-1900)/250));
  return {cost,gain,count,can:Holding.allowed(s,'estate',cost)};
 }
 function invest(s,p){
  const q=quote(s,p);if(!q.can)return false;
  const t=root(s),prev=program(s,p);
  Holding.debit(s,'estate',q.cost);Economy.book(s,'investment',q.cost);
  t.towns[p.id]={start:s.month,gain:q.gain,count:q.count+1,prior:prev?prev.prior+prev.gain:0};
  Transport.settle(s);if(t!==s)t.version++;
  Market.report(t,`${s.holding.name} podporuje výstavbu: ${p.name} · 3 roky.`);return true;
 }
 function close(s){
  for(const [id,r] of Object.entries(root(s).towns||{})){
   const n=earned(r,s.month+1)-earned(r,s.month);if(!n)continue;
   const p=Transport.place(id),d=Economy.district(s,p);
   s.growth[id]=Math.min(p.pop*2,(s.growth[id]||0)+n);if(d!==Economy.district(s,p))s.version++;
  }
 }
 function join(s,b){for(const [id,r] of Object.entries(s.towns))b.growth[id]=r.prior+earned(r,s.month)}
 function rival(s,b){
  if(b.month%12||b.market.distress||!b.lines.length)return;
  for(const a of b.stops){if(a.idle||!b.lines.some(l=>(l.via||[l.a,l.b]).includes(a.id)&&l.cargo===Transport.people))continue;
   const p=Transport.place(a.pid),q=quote(b,p);
   if(q.can&&!q.count&&Holding.free(b,'estate')>Math.max(350000,20*q.cost)&&invest(b,p))break;
  }
 }
 // Jedna linka má jeden příspěvek podle nejbližšího místa, nikoli počtu bodů křivky.
 function calm(s,a){
  let score=50;
  const weight=(b,r)=>Math.max(0,1-Math.hypot(a.x-b.x,a.z-b.z)/r);
  for(const b of [s,...Market.others(s)]){
   for(const u of b.assets)if(u.pid===a.pid&&Realty.ready(b,u)){
    if(u.kind==='park')score+=28*weight(u,1.05);
    if(['plant','power','mill','meat','sugar','dairy'].includes(u.kind))score-=31*weight(u,1.25);
   }
   for(const u of b.stops)if(u.pid===a.pid&&u.kind==='air'&&!u.idle&&!u.damage)score-=42*weight(u,1.85);
   for(const l of b.lines){
    const kind=Economy.fleet[l.vehicle][1];if(!['rail','road'].includes(kind)||l.wreck||Safety.blocked(b,l))continue;
    const r=kind==='rail'?.85:.65;let near=0;
    for(const id of l.via||[l.a,l.b]){const u=Transport.stop(b,id);if(u?.pid===a.pid)near=Math.max(near,weight(u,r))}
    for(const e of b.edges)if(!e.remote&&e.pid===a.pid&&l.edges.includes(e.id))for(const u of e.points)near=Math.max(near,weight(u,r));
    if(!near)continue;
    const fuel=Obsluha.fuel(b,l).name,traffic=Math.max(.5,Math.min(3,(l.frequency||1)*l.base/l.duration));
    const effect=fuel==='elektřina'?7:fuel==='uhlí'?-23:fuel==='benzin'?-13:kind==='rail'?-12:-7;
    score+=near*(effect>0?effect-5*(traffic-1):effect*traffic);
   }
  }
  return Math.max(0,Math.min(100,Math.round(score)));
 }
 const price=(s,a)=>1+(calm(s,a)-50)*.002;
 const rent=(s,a)=>1+(calm(s,a)-50)*.004;
 return {quote,invest,close,join,rival,calm,price,rent};
})();
