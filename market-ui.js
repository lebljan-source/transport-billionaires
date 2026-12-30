'use strict';
globalThis.makeMarketUI=function(api,{add,button,h,p,row,desk,open,save,money,date,office}){
 const s=api.game,M=Market,E=Economy,G=Transport,pct=x=>Math.round(x*100)+' %';
 const title=()=>M.levels[s.market.difficulty].name+(s.market.classic?' · původní sazby':'');
 function table(select,child){
  desk.replaceChildren();office.scrollTop=0;office.classList.add('wide19');
  h('Nová firma • 1900');p('Zvol pravidla na celou hru. Změnou uprostřed by šlo získat levný úvěr a připsat rekord těžší úrovni.');
  const box=add('div','',desk,'scroll19'),tab=add('table','',box,'levels19'),head=add('tr','',tab);add('th','Obtížnost',head);
  M.levels.forEach((v,i)=>button(v.name,'level'+i,()=>select(i),add('th','',head),i===(child?0:1)));
  for(const [label,fn] of [['Start • tis. Kč',x=>x.capital/1000],['Strop úvěru • tis. Kč',x=>x.limit/1000],['Úrok vůči bance',x=>pct(x.rate)],['Tržby dopravy',x=>pct(x.sales)],['Provoz dopravy',x=>pct(x.cost)],['Počet soupeřů',x=>x.count],['Další tah • měs.',x=>x.pace],['Otřesy po měsících',x=>x.shock||'nikdy'],['Daň ze zisku',x=>pct(x.tax)],['Stárnutí vozů',x=>pct(x.wear)],['Nápověda',x=>x.help],['Úpadek hráče',x=>x===M.levels[3]?'ano':'ne']]){
   const tr=add('tr','',tab);add('th',label,tr);for(const v of M.levels)add('td',fn(v),tr);
  }
  p('Lehká pro Natálku a Domču. Realita používá původní poměr tržeb a nákladů. Po šesti uzávěrkách v minusu firma končí.');
  p('Stejný kapitál, sazby a ceny pro všechny. Soupeři mají úpadek vždy. Základ úroku se mění s inflací. Krize, stávka a dražší palivo se střídají po třech měsících trvání.');
 }
 function panel(){const m=s.market,r=M.rules(s),done=m.lost||s.month>=E.END;
  h(title()+' • trh');const buttons=row();
  if(!s.racing){p('Hraješ bez konkurence. Zapnutím vstoupí firmy od příští uzávěrky. Původní sazby zůstanou.');button('Zapnout konkurenci','race',()=>{s.racing=true;save();open(6)},buttons).disabled=done}
  else button((m.layer?'Skrýt':'Zobrazit')+' sítě na mapě','map19',()=>{m.layer=!m.layer;save();open(6)},buttons,m.layer);
  if(!done)button('Další měsíc','month19',()=>{G.step(s,(s.month+1)*E.MONTH-s.time);save();open(6)},buttons);
  const group=[s,...m.firms].sort((a,b)=>E.value(b)-E.value(a));
  const revenue=b=>b.past.reduce((n,x)=>n+x.sales+x.rent+x.retail,0),total=group.reduce((n,b)=>n+revenue(b),0);
  p('Pořadí podle čistého majetku • podíl na tržbách za posledních 12 měsíců');
  group.forEach((b,j)=>{const i=b.market.bot,[name,color,trait,city]=M.names[i]||[s.holding.name,'#76ebc6','ty',''];
   const card=add('div','',desk,'rank19');card.style.borderColor=color;
   add('b',`${j+1}. ${name} · ${money(E.value(b))} · ${total?pct(revenue(b)/total):'—'}`,card).style.color=color;
   add('div',`${trait} ${city} · linky: ${b.lines.length} · stavby: ${b.assets.length}`,card);
   if(s===b||done)return;
   const q=M.offer(s,b),buy=button('Koupit za '+money(q.cost),'buy19-'+i,()=>{
    desk.replaceChildren();office.scrollTop=0;h('Převzít '+name+'?');p(`Cena ${money(q.cost)} • zůstane ${money(s.cash-q.cost)}. Přebíráš stavby i vozidla, ne úvěry ani hotovost. Cena je hodnota aktiv + 15 % a 5 tisíc stálých Kč. Odkup uzavře historii stavby.`);
    button('Zpět','cancel19',()=>open(6));button('Potvrdit převzetí','take19',()=>{M.acquire(s,b,q.cost);save();open(6)},desk,true);
   },card);buy.disabled=!q.ok;
   button('Mapa','loc19-'+i,()=>{m.layer=true;save();office.close();api.fly(G.place(b.stops[0]?.pid)||World.get(city))},card);
  });
  if(m.news.length){h('Zprávy');for(const n of m.news.slice(0,4))p(date(n.month)+' · '+n.text)}
  function price(label,obj,key,id){const bar=row();add('b',label,bar);for(const x of [.8,1,1.25])button(pct(x),id+Math.round(x*100),()=>{obj[key]=x;save();open(6)},bar,(obj[key]??1)===x).disabled=done}
  h('Ceny a podíly');price('Nájmy, zboží a služby',m,'price','price19-');
  for(const l of s.lines){const [a,b]=M.ends(s,l),p1=G.place(a.pid),p2=G.place(b.pid);
   const name=p1===p2?p1.name:p1.name+' → '+p2.name;
   p(`${name} • podíl města ${pct(M.city(s,a.pid))}${p1===p2?'':' / '+pct(M.city(s,b.pid))} • trasa ${pct(M.share(s,l))} • odbavení ${pct(M.slots(s,l))}`);
   price(`#${l.id} ${l.cargo}`,l,'tariff','fare19-'+l.id+'-');
   for(const b of m.firms)for(const k of b.lines)if(M.match(s,l,b,k))p(`${b.holding.name} • tarif ${pct(k.tariff??1)}`);
  }
  if(m.difficulty===2)p('Sleduj marži a splátky.');if(m.difficulty<2)p('Tip: levnější a častější spoje lákají lidi, ale zlevnění nemusí vydělat. Sleduj v Bilanci výsledek po dani.');
  const details=add('details','');add('summary','Jak funguje trh?',details);
  add('p','U města a trasy jde o odhad zájmu podle času, ceny, četnosti a pohodlí. Kapacita města: 6 železničních, 3 letecké a 4 lodní linky; při přetížení se odbavení krátí všem. Vedle zastávky soupeře se za půdu připlácí 25 %. Před úpadkem prodej vozidlo v Linkách, pozemek v Realitách nebo si ve Firmě půjč.',details);
  for(const n of m.news.slice(4))add('p',date(n.month)+' · '+n.text,details);
 }
 const toast=add('button','',document.body,'glass flash19');toast.hidden=true;let last,until=0;
 function update(){const m=s.market,news=m.news[0],start=!s.stops.length&&!s.assets.length&&!s.debt&&!s.income&&m.classic&&!s.racing;
  if(news!==last){last=news;until=performance.now()+8000}
  const hot=news&&performance.now()<until;toast.hidden=office.open||!document.getElementById('builder').hidden||(!start&&!hot&&!m.distress)||!document.querySelector('#coach').hidden;
  if(toast.hidden)return;
  const text=start?'Nová hra • vybrat obtížnost':news?.text||'Zkontroluj hotovost';if(toast.textContent!==text){toast.textContent=text;toast.onclick=()=>{open(start?3:6);if(start)document.getElementById('newGame').click()}}
 }
 return {update,table,panel,title};
};
