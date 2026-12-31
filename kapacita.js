'use strict';
// Automatický blok. Provoz na pronajaté trati se započítá jejímu vlastníkovi.
globalThis.Kapacita=(()=>{
 function users(s,e){const a=s.lines.filter(l=>l.edges.includes(e.id));
  for(const b of Market.others(s))for(const l of b.lines)if(l.pass&&Cesta.host(b,l)?.e===e)a.push(l);
  return a;
 }
 function info(s,e){const lines=users(s,e),year=Economy.year(s),era=[1930,1960,1990,2020,2070].filter(y=>year>=y).length;
  const n=lines.filter(l=>!l.damage).length,cap=(1+Math.floor(e.km/40)+era)*(e.double?2:1);
  return {lines,n,cap,extra:Math.max(0,n/cap-1),price:Math.ceil(800+e.km*110)};
 }
 function delay(s,l){if(Economy.family[l.vehicle]!=='train')return 0;
  const h=Cesta.host(s,l);let x=h?info(h.t,h.e).extra:0;
  for(const e of s.edges)if(e.kind==='rail'&&l.edges.includes(e.id))x=Math.max(x,info(s,e).extra);
  return x;
 }
 function double(s,e){if(!s.edges.includes(e)||e.kind!=='rail'||e.double||e.idle||e.damage)return false;
  const {price}=info(s,e);if(!Holding.allowed(s,'transit',price))return false;
  Holding.debit(s,'transit',price);Economy.book(s,'investment',price);e.double=true;Transport.settle(s);s.version++;return true;
 }
 return {info,delay,double,users};
})();
