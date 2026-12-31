'use strict';
globalThis.Vyvoj=(()=>{
 // Jeden bod za prosinec, rozehraný rok zůstává živý. Nikdy nedopočítat minulou hodnotu z dnešní.
 function sample(s,b=s.annual,m=s.month){return [m,Economy.value(s),b.sales+b.rent+b.retail,Economy.operating(b),s.market.volume29||0]}
 function close(s){if(s.month%12)return;
  (s.market.series??=[]).push(sample(s,s.years[0],s.month-1));s.market.volume29=0;
 }
 function rank(s,k,nominal){return Cesta.firmy(s).map(b=>{
  const points=[...b.market.series||[],sample(b)].map(a=>[a[0],nominal&&k!==4?Ceny.nominal(a[k],Ceny.rok(a[0])):a[k]]);
  return {b,points,value:points.at(-1)[1]};
 }).sort((a,b)=>b.value-a.value)}
 function validate(s,check,int){const {series,volume29}=s.market;
  check(volume29==null||int(volume29));
  if(series!=null)check(Array.isArray(series)&&series.length<=251&&series.every((a,i)=>Array.isArray(a)&&a.length===5&&a.every(Number.isSafeInteger)&&int(a[0],s.month-1)&&a[0]%12===11&&(!i||a[0]>series[i-1][0])&&int(a[4])));
 }
 return {rank,close,validate};
})();
