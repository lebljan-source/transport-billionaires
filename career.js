'use strict';
// Hodnosti jsou součástí konkrétní rozehrávky včetně její neměnné obtížnosti.
Object.assign(Market,(()=>{
 const M=Market;
 // Titul, čisté jmění, zisk za posledních 12 měsíců, obory, podíl, vítězství.
 const ranks=[['Začátečník',0,0,0,0,0],['Podnikatel',150000,1,1,0,0],['Pokročilý podnikatel',400000,5000,1,.05,0],['Ředitel',1000000,15000,2,.1,0],['Generální ředitel',3000000,40000,2,.15,1],['Průmyslník',10000000,80000,3,.2,1],['Magnát',50000000,150000,3,.25,1],['Executive Boss',200000000,400000,4,.35,1],['Miliardář',1000000000,1000000,4,.5,1]];
 const badges={first:'Nový majitel · koupit firmu',city:'Vládce města · 70 % dopravy proti soupeři',billion:'První miliarda · v cenách roku 1900',fair:'Férová výhra · úpadek ztrátového soupeře na společné trase',ocean:'Za oceán · spoj přes Atlantik nebo Pacifik',orbit:'Na oběžné dráze · první družice',group:'Čtyři pilíře · všechny obory'};
 const careerInit=()=>({rank:0,badges:[],wins:0,celebrate:false});
 function progress(s){const m=s.market,v=M.metrics(s),n=M.sectors(s).length;
  return [v.equity,v.profit,n,v.share,m.bought+m.wins];
 }
 function promote(s){if(s.market.bot!=null||s.market.lost)return;
  const m=s.market,stats=progress(s),[value,,count]=stats,old=m.rank;
  const add=(id,fn)=>{if(!m.badges.includes(id)&&fn()){m.badges.push(id);M.report(s,'Odznak • '+badges[id])}};
  add('first',()=>m.bought);add('fair',()=>m.wins);add('billion',()=>Math.max(s.record,value)>=1e9);add('group',()=>count===4);add('orbit',()=>s.holding.links.some(Telecom.sat));
  add('ocean',()=>s.lines.some(l=>{if(!['air','sea'].includes(Economy.fleet[l.vehicle][1]))return false;
   const [a,b]=M.ends(s,l).map(x=>Transport.place(x.pid));return Economy.region(a).endsWith('Amerika')!==Economy.region(b).endsWith('Amerika')&&World.distance(a,b)>3800}));
  add('city',()=>s.stops.some(a=>Transport.place(a.pid).pop&&s.lines.some(l=>l.a===a.id||l.b===a.id)&&m.firms.some(b=>b.lines.some(l=>M.ends(b,l).some(x=>x.pid===a.pid)))&&M.city(s,a.pid)>=.7));
  while(m.rank+1<ranks.length&&ranks[m.rank+1].slice(1).every((n,i)=>stats[i]>=n||i===4&&!s.racing))m.rank++;
  if(old===m.rank)return;
  m.celebrate=true;s.record=Math.max(s.record,value);
  Press.publish(s,{month:s.month,pid:Press.current(s).id,headline:'Povýšení • '+ranks[m.rank][0],tag:'Kariéra',action:0,text:`${s.holding.name} získává titul na úrovni ${M.levels[m.difficulty].name}. Banka snižuje sazbu o ${m.rank} % z původního úroku.`});
 }
 function watch(s,id){const m=s.market;if(!m.firms.some(b=>b.market.bot===id))return false;
  if(m.watch.includes(id))m.watch=m.watch.filter(i=>i!==id);else m.watch.unshift(id);return true}
 function dispatch(s,b,headline,text){const m=s.market,id=b.market.bot,star=m.watch.includes(id);
  const pid=[...b.stops,...b.assets].find(a=>Transport.place(a.pid).pop)?.pid??M.homeOf(b).id;
  Press.publish(s,{month:s.month,pid,headline,tag:star?'★ Sledovaná firma':'Konkurence',text,action:6,firm:id});
  M.report(s,(star?'★ ':'')+headline);Object.assign(m.news[0],{firm:id,star});
 }
 function observe(s,b){const t=b.market,id=t.bot,{state,equity}=M.metrics(b),name=b.holding.name,old=t.health;
  if(state>=2)t.weak=(t.weak||0)+1;else t.weak=0;
  const units=M.sectors(b),stock=units.join(',')+':'+b.lines.length+':'+b.assets.length,star=s.market.watch.includes(id);
  if(state!==old||t.stock!==stock||s.month%12===0){
   (t.history??=[]).unshift({month:s.month,state,equity});t.history.length=Math.min(12,t.history.length);
  }
  if(!t.success&&profitPositive()){t.success=true;dispatch(s,b,name+' je v zisku',`Za poslední rok vydělává. Počet linek: ${b.lines.length}.`)}
  function profitPositive(){return s.month-t.since>=12&&state<2&&M.metrics(b).profit>0}
  if(state>=2&&state!==old)dispatch(s,b,name+(state===2?' je v potížích':' hledá kupce'),`Stav: ${M.labels[state]}. Před koupí porovnej majetek, úvěr a hotovost. V nabídce najdeš i jednotlivé divize.`);
  else if(t.weak===2&&units.length)dispatch(s,b,name+' • na prodej je divize '+Holding.branches[units.at(-1)][0],'Při prodeji divize zůstanou firmě peníze i závazky. Kupující získá jen příslušný provoz.');
  else if(t.weak===3)dispatch(s,b,name+' hledá kupce','O provoz mohou projevit zájem i další firmy. Nabízená cena se může změnit.');
  else if(star&&(old!==state||t.stock!==stock))dispatch(s,b,name+' • '+M.labels[state],`Počet linek: ${b.lines.length}. Pozemky a stavby: ${b.assets.length}. Sleduješ změny hospodaření a majetku.`);
  t.health=state;t.stock=stock;
 }
 function end(s,hostile){const m=s.market;m.sale={...m.incoming,hostile};m.incoming=null;m.lost=true;Transport.settle(s)}
 function answer(s,accept){const m=s.market;if(!m.incoming||m.lost)return false;
  if(accept)end(s,false);else{m.incoming=null;m.cooldown=s.month+12}return true}
 function approaches(s){const m=s.market,v=Economy.value(s),red=m.difficulty===3&&s.debt>0&&v<0;
  if(!red)delete m.warning;
  if(m.difficulty<2||!m.firms.length||!red&&s.cash>=M.rules(s).capital*.08){m.incoming=null;return}
  const buyer=m.firms.find(b=>Holding.free(b)>Math.max(v,0)*1.15+5000&&M.metrics(b).state<2);
  if(!buyer){m.incoming=null;delete m.warning;return}
  const id=buyer.market.bot,name=buyer.holding.name;
  if(!red&&s.month<(m.cooldown||0))return;
  const first=m.incoming?.id!==id;
  m.incoming={id,cost:Math.max(1000,Math.round(v*1.05))};
  if(red){if(m.warning==null)m.warning=s.month;
   if(s.month-m.warning>=3){end(s,true);return}
   M.report(s,`Předlužení! Za ${3-(s.month-m.warning)} měs. hrozí nepřátelské převzetí. Obnov čisté jmění alespoň na nulu.`);
  }else if(first)M.report(s,name+' nabízí odkup tvé firmy. Rozhodni ve Firmě → Konkurence.');
 }
 function review(s){const m=s.market;if(m.bot!=null||m.lost||s.month>=Economy.END)return;
  if(s.racing){for(const b of m.firms)observe(s,b);
   // Hráč má tři uzávěrky náskok. Počítač ponechá rezervu a nekupuje prázdné schránky.
   for(const b of m.firms)if(s.month-(b.market.since||0)>=24&&b.market.weak>=4&&(b.cash<M.rules(s).capital*.2||M.metrics(b).equity<0)&&M.sectors(b).length){
    const buyer=m.firms.find(t=>t!==b&&M.metrics(t).state<2&&t.market.bought<2&&t.cash>M.rules(s).capital*.5);
    if(buyer){const q=M.offer(s,b,'all',buyer);if(q.ok&&q.after>20000&&M.acquire(s,b,q.cost,'all',buyer))break}
   }
   approaches(s);
  }
  promote(s);
  // Přednost sledovaných v rámci stejné uzávěrky, ne před varováním o vlastní firmě.
  for(const [a,star] of [[s.press.archive,x=>x.tag==='★ Sledovaná firma'],[m.news,x=>x.star]]){
   const i=a.findIndex(x=>x.month===s.month&&star(x));if(i>0&&!m.distress&&m.warning==null)a.unshift(...a.splice(i,1));
  }
 }
 function validateCareer(s,check,int,list){const m=s.market;
  for(const [k,v] of Object.entries(careerInit()))if(!Object.hasOwn(m,k))m[k]=v;
  check(int(m.rank,ranks.length-1)&&int(m.wins,Economy.END)&&typeof m.celebrate==='boolean'&&list(m.badges,7)&&new Set(m.badges).size===m.badges.length&&m.badges.every(x=>Object.hasOwn(badges,x)));
  check(m.history==null||list(m.history,12)&&m.history.every(x=>int(x.month,s.month)&&int(x.state,3)&&Number.isSafeInteger(x.equity)));
  check(m.weak==null||int(m.weak,Economy.END));check(m.warning==null||m.difficulty===3&&int(m.warning,s.month));
  for(const a of [m.incoming,m.sale])if(a)check(m.difficulty>=2&&int(a.cost)&&m.firms.some(t=>t.market.bot===a.id));
  if(m.sale)check(m.lost&&typeof m.sale.hostile==='boolean'&&(!m.sale.hostile||m.difficulty===3&&s.debt>0&&Economy.value(s)<0));
 }
 return {ranks,badges,careerInit,progress,promote,watch,dispatch,review,answer,validateCareer};
})());
