'use strict';
globalThis.Scenare=(()=>{
 // Podmínky jsou stejné pro všechny dopravce, včetně nástupu ke hře později.
 const list=[
  ['Praha ↔ Vídeň','Převez vlakem mezi městy 200 000 lidí.',1900,450000,1910,200000],
  ['Poštovní expres','Doruč 300 000 zásilek pošty.',1918,180000,1923,300000],
  ['Velká Praha','Převez po Praze 150 000 lidí.',1930,230000,1936,150000],
  ['Přes Atlantik','Doprav letecky mezi Londýnem a New Yorkem 200 000 lidí.',1965,1300000,1972,200000],
  ['Uhelné zásoby','Dovez odběratelům 200 000 jednotek uhlí.',1975,520000,1983,200000],
  ['Internet z vesmíru','Zprovozni internet na nízké dráze a jednu ústřednu.',2018,2100000,2023,2]
 ].map(([title,hint,year,cash,end,target],id)=>({title,hint,year,cash,end,target,id}));
 function join(s,id){const d=list[id];s.cash=s.record=d.cash;s.market.goal={id,n:0,result:0}}
 function start(id,difficulty=1){const s=Transport.create(difficulty),d=list[id];join(s,id);s.month=(d.year-1900)*12;s.time=s.month*Economy.MONTH;
  s.years=Array.from({length:d.year-1900},()=>Economy.init().annual);return s;
 }
 function delivery(s,a,b,l,n){const q=s.market.goal;if(!q||q.result)return;
  const G=Transport,c=l.cargo,f=Economy.family[l.vehicle],between=(x,y)=>a!==b&&[a,b].includes(x)&&[a,b].includes(y);
  if([c===G.people&&f==='train'&&between('Praha','Vídeň'),c===G.mail,c===G.people&&a===b&&a==='Praha',c===G.people&&f==='plane'&&between('Londýn','New York'),c==='uhlí'][q.id])q.n+=n;
 }
 function label(q){const d=list[q.id];return `${d.title} · ${q.result===1?'Splněno':q.result===-1?'Nesplněno':`${q.n}/${d.target} do ${d.end}`}`}
 function review(s){const m=s.market,q=m.goal;if(!q||q.result)return;const d=list[q.id];
  if(q.id===5)q.n=Number(s.holding.links.some(a=>a.kind==='broadband'&&!a.damage))+Number(s.assets.some(a=>a.kind==='exchange'&&!a.damage&&a.ready<=s.month));
  q.result=m.lost?-1:q.n>=d.target?1:Economy.year(s)>d.end?-1:0;
  if(q.result){(m.scored??={})[q.id]=Math.max(m.scored[q.id]||-1,q.result);Market.report(s,label(q));s.version++}
 }
 // Soupeř nejdřív zkusí trasu ke společnému cíli; používá běžnou nabídku staveb a svůj rozpočet.
 function pursue(b,route,plot){const q=b.market.goal;if(!q||q.result)return false;
  const G=Transport,p=World.get('Praha');
  if(q.id===5){if(!b.assets.some(a=>a.kind==='exchange'))return !!plot(b,p,'exchange');
   if(Economy.year(b)<2019)return true;
   if(!b.holding.links.some(a=>a.kind==='broadband'))return !G.accept(b,Telecom.launch(b,'broadband',p)).error;
   return false;
  }
  if(b.lines.length)return false;
  const [a,z,v,c]=[[p,World.get('Vídeň'),'train'],[p,p,'tram',G.mail],[p,p,'bus'],[World.get('Londýn'),World.get('New York'),'jet'],[World.get('Ostravsko'),World.get('Třinec'),'diesel','uhlí']][q.id];
  return !!route(b,a,{x:.1,z:0},z,{x:1.12,z:0},v,c,'M');
 }
 function validate(s,check,int){const {goal:q,scored}=s.market;
  if(q!=null)check(int(q.id,list.length-1)&&int(q.n)&&[-1,0,1].includes(q.result)&&Economy.year(s)>=list[q.id].year);
  if(scored!=null)check(typeof scored==='object'&&!Array.isArray(scored)&&Object.entries(scored).every(([i,v])=>list.some(d=>String(d.id)===i)&&[-1,1].includes(v)));
 }
 return {list,start,join,delivery,label,review,validate,pursue};
})();
