'use strict';
// Částky i rozpočty počítače jsou v korunách 1900. Jedna tabulka pro UI i simulaci.
globalThis.Market=(()=>{
 const levels=[
  {name:'Lehká',capital:420000,limit:800000,rate:.45,sales:1.75,cost:.68,count:1,pace:24,shock:0,tax:0,wear:.55,help:'Průvodce'},
  {name:'Střední',capital:250000,limit:500000,rate:1,sales:1.25,cost:.9,count:2,pace:12,shock:120,tax:.08,wear:1,help:'Tipy'},
  {name:'Těžká',capital:190000,limit:300000,rate:1.25,sales:1.1,cost:.96,count:4,pace:6,shock:72,tax:.15,wear:1.12,help:'Stručná'},
  {name:'Realita',capital:150000,limit:150000,rate:1.5,sales:1,cost:1,count:6,pace:3,shock:42,tax:.21,wear:1.25,help:'Na žádost'}
 ];
 levels.forEach((v,d)=>Object.assign(v,{duel:[0,3,2,1][d],ads:[0,24,12,6][d],premium:[0,.04,.08,.12][d],wait:[18,12,9,6][d]}));
 const classic={...levels[1],sales:1,cost:1,tax:0,shock:0};
 const init=(difficulty=1,classic=false)=>({...Market.careerInit(),difficulty,classic,distress:0,lost:false,news:[],watch:[],auctions:[],bought:0,firms:[],retired:[],price:1,layer:false});
 const rules=s=>s.market.classic?classic:levels[s.market.difficulty];
 const interest=s=>Ceny.urok(Economy.year(s),Valky.pressure(s)+Cykly.risk(s)*.32)*rules(s).rate*(1-s.market.rank/100);
 const shocks=['Hospodářská krize · tržby dopravy −25 %','Stávka · tržby dopravy −15 %','Dražší palivo · ceny energie +30 %'];
 function event(s){const n=rules(s).shock;return !n||s.month<n||s.month%n>=3?-1:(Math.floor(s.month/n)-1)%3}
 const sales=s=>rules(s).sales*([.75,.85,1.0][event(s)]??1),cost=s=>rules(s).cost*(event(s)===2?1.3:1);
 function report(s,text){s.market.news.unshift({month:s.month,text});s.market.news.length=Math.min(16,s.market.news.length)}
 function settle(s){const m=s.market,r=rules(s),E=Economy;
  const tax=Math.round(Math.max(0,E.operating(s.book))*r.tax);if(tax)E.book(s,'tax',tax);
  if(m.difficulty===3||m.bot!=null){m.distress=s.cash<0?m.distress+1:0;m.lost=m.distress>=6}
 }
 function notice(s){const m=s.market;
  if(event(s)>=0&&s.month%rules(s).shock===0)report(s,shocks[event(s)]+' na 3 měsíce.');
  if(m.distress)report(s,m.lost?'Úpadek firmy.':`Chybí hotovost. Do úpadku: ${6-m.distress} měs. Prodej majetek nebo si půjč.`);
 }
 function enable(s){if(s.market.lost||s.month>=Economy.END)return;s.racing=true;delete s.market.trial}
 const label=s=>s.market.trial?'Na vyzkoušení':levels[s.market.difficulty].name;
 return {enable,label,levels,rules,init,interest,event,sales,cost,report,settle,notice};
})();
