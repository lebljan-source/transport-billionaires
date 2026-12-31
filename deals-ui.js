'use strict';
globalThis.makeDealsUI=function(api,{add,button,h,p,row,desk,open,save,money,date,office}){
 const s=api.game,M=Market,E=Economy,H=Holding,G=Transport,pct=x=>Math.round(x*100)+' %';
 const title=t=>M.ranks[t.market.rank][0],reset=()=>{desk.replaceChildren();office.scrollTop=0};
 const name=k=>H.branches[k][0],id=b=>b.market.bot;
 function watch(b,parent,back,suffix=''){
  const on=s.market.watch.includes(id(b));button(on?'★ Sleduji':'☆ Sledovat','watch21-'+id(b)+suffix,()=>{M.watch(s,id(b));save();back()},parent,on);
 }
 function summary(b,parent){const v=M.metrics(b),color=M.names[id(b)][1];parent.style.borderColor=color;
  add('b',b.holding.name+'   ·   '+M.labels[v.state],parent).style.color=color;
  const grid=add("div","",parent,"grid21");
  for(const [label,value] of [["Čistý majetek",money(v.equity)],["Hotovost",money(b.cash)],["Dluh",money(b.debt)],["Zisk",money(v.profit)],["Trh",pct(v.share)],["Trend",(v.trend>0?"↗ ":v.trend<0?"↘ ":"→ ")+money(v.trend)]]){
   const cell=add("div","",grid);add("small",label,cell);add("b",value,cell);
  }
 }
 function inventory(b,a,parent){const lines=[];
  for(const l of a.lines)lines.push(`${E.fleet[l.vehicle][0]} ${l.size||'M'} · ${M.ends(b,l).map(x=>G.place(x.pid).name).join(' → ')} · ${l.cargo}`);
  for(const x of a.assets)lines.push(`${Realty.types[x.kind].name}${x.farm?' · farma':''} · ${G.place(x.pid).name}`);
  for(const x of a.links)lines.push(Telecom.tech[x.kind][0]+' · '+G.place(x.pid).name);
  add('div',`Linky a vozy: ${a.lines.length}   ·   Zastávky: ${a.stops.length}   ·   Pozemky a stavby: ${a.assets.length}   ·   Sítě: ${a.links.length}`,parent);
  for(const t of lines)add('div',t,parent);
 }
 function preview(b,key='all'){
  reset();const q=M.offer(s,b,key),v=M.metrics(b);
  h(`${b.holding.name} • ${q.full?'celá firma':q.auction?'dražba':name(key)}`);
  const result=add('div','',desk,'deal21');add('strong','Kupní cena   '+money(q.cost),result);
  add('div',`Hotovost   ${money(s.cash)} → ${money(q.after)}`,result);
  add('div',`Úvěr   ${money(s.debt)} → ${money(q.credit)}   /   strop ${money(M.rules(s).limit)}`,result);
  p(`Majetek ${money(q.assets)} + pokladna ${money(q.cash)} − dluhy ${money(q.debt)} = ${money(q.base)}. ${M.labels[v.state]} · trh ${pct(v.share)}. Ocenění ${money(q.ask)}. Začlenění ${money(q.fee)}.`);
  if(q.rival)p(`${q.rival.holding.name} nabízí ${money(q.bid)}. Tvoje nabídka je o ${money(500)} vyšší před začleněním.`);
  if(q.full&&v.state<2){const n=Math.floor(q.cost*.9);const reply=add("p", "Zdravá firma žádá prémii.");
   button("Zkusit nabídnout "+money(n),"bid21",()=>{if(!M.acquire(s,b,n))reply.textContent="Odmítnuto. Majitel trvá na ceně "+money(q.cost)+"."});}
  if(!q.full)p('Pokladna i úvěr zůstávají prodávajícímu.');
  if(q.reason)p(q.reason);
  const r=row();button('Zrušit','cancel19',()=>card(id(b)),r);
  button(q.auction?'Přihodit a koupit':'Koupit','take19',()=>{
   if(!M.acquire(s,b,q.cost,key)){preview(b,key);return}
   save();reset();h('Převzato • '+b.holding.name);p('Majetek je v dcerách holdingu. V Konkurenci můžeš přeznačit a sloučit spoje.');
   button('Do holdingu','holding21',()=>open(0),desk,true);button('Konkurence','back21',()=>open(6));
  },r,true).disabled=!q.ok;
  h('Co získáš');inventory(b,q.part,add('div','',desk,'rank19'));
 }
 function card(i){const m=s.market,b=m.firms.find(t=>id(t)===i),a=m.auctions.find(t=>id(t)===i);reset();
  button('← Konkurence','back21',()=>open(6));
  if(!b){if(a)auction(a);else p('Tato firma už na trhu nepůsobí.');return}
  summary(b,add('div','',desk,'rank19'));const r=row();watch(b,r,()=>card(i));
  p(Reklama.active(b)?'Reklama: '+Reklama.label(b.ad)+' · zbývá '+(b.ad.until-b.month)+' měs.':'Bez aktivní reklamy');
  button('Koupě • '+money(M.offer(s,b).cost),'buy19-'+i,()=>preview(b),r,true);
  for(const k of M.sectors(b))button('Jen '+name(k)+' • '+money(M.offer(s,b,k).cost),'division21-'+k,()=>preview(b,k),r);
  h('Provoz a mapa');const places=row();
  for(const pid of new Set([...b.stops,...b.assets,...b.holding.links].map(x=>x.pid)))button('Mapa · '+G.place(pid).name,'loc21-'+pid,()=>{m.layer=true;save();office.close();api.fly(G.place(pid))},places);
  inventory(b,M.parts(b,'all'),add('div','',desk,'rank19'));
  h('Historie • čistý majetek ve stálých cenách');for(const x of b.market.history||[])p(`${date(x.month)} · ${M.labels[x.state]} · ${Ceny.kc(x.equity)}`);
 }
 function auction(b){h('Dražba • '+b.holding.name);M.lots(b).forEach((key,i)=>{const a=add('div','',desk,'rank19'),q=M.offer(s,b,key);inventory(b,q.part,a);
  button('Dražit • '+money(q.cost),'lot21-'+id(b)+'-'+i,()=>preview(b,key),a)});
 }
 function incoming(){const m=s.market,a=m.incoming;if(!a)return;
  h('Nabídka na tvůj holding');p(`${M.names[a.id][0]} nabízí ${money(a.cost)} za celou firmu. Přijetí ukončí hru a uloží výsledek.`);
  if(m.warning!=null)p(`Pozor, předlužení! Za ${3-(s.month-m.warning)} měs. hrozí nepřátelské převzetí i po odmítnutí. Obnov čisté jmění na nulu.`);
  const r=row();button('Odmítnout','reject21',()=>{M.answer(s,false);save();open(6)},r);button('Prodat…','sell21',()=>{reset();h('Opravdu ukončit hru prodejem?');button('Zrušit','cancelSale21',()=>open(6));button('Prodat za '+money(a.cost),'confirmSale21',()=>{M.answer(s,true);save();open(0)})},r);
 }
 function manage(){const lines=s.lines.filter(l=>l.brand);if(!lines.length)return;
  h('Převzaté linky');p('Sloučení sjednotí značku a tarif souběžných spojů, oba vozy jezdí dál.');
  for(const l of lines){const r=row();add('b',`#${l.id} · ${l.brand}`,r);
   button('Přeznačit','brand21-'+l.id,()=>{l.brand=s.holding.name;save();open(6)},r);
   const k=s.lines.find(k=>l!==k&&M.match(s,l,s,k)>.5);
   if(k)button('Sloučit s #'+k.id,'join21-'+l.id,()=>{l.brand=k.brand=s.holding.name;l.tariff=k.tariff??1;l.group=k.group=k.group||k.id;save();open(6)},r);
   button('Prodat vůz • '+money(E.prodej(s,l)),'resell21-'+l.id,()=>{G.remove(s,l);save();open(6)},r).disabled=!!l.damage;
  }
 }
 function list(){const m=s.market,seen=new Set();incoming();
  const firms=[...m.firms].sort((a,b)=>Number(m.watch.includes(id(b)))-Number(m.watch.includes(id(a)))||E.value(b)-E.value(a));
  p('Zisk a podíl na tržbách za 12 měsíců. Trend porovnává poslední dvě čtvrtletí. Hvězdička dá zprávám přednost.');
  if(m.watch.length){const r=row();for(const i of m.watch)button('★ '+M.names[i][0],'star21-'+i,()=>card(i),r)}
  for(const k of [...H.keys,'empty']){const group=firms.filter(b=>k==='empty'?!M.sectors(b).length:M.sectors(b).includes(k));
   if(k==='empty'&&!group.length)continue;h(k==='empty'?'Bez provozu':name(k));if(!group.length)p('Zatím bez soupeřů.');
   for(const b of group){const i=id(b),suffix=seen.has(i)?'-'+k:'';seen.add(i);const box=add('div','',desk,'rank19');summary(b,box);
    watch(b,box,()=>open(6),suffix);button('Karta firmy','card21-'+i+suffix,()=>card(i),box);button('Koupě','buy19-'+i+suffix,()=>preview(b),box);
   }
  }
  m.auctions.forEach(auction);manage();
 }
 function career(profile,store){h('Síň slávy • toto zařízení');
  Profiles.names.forEach((name,i)=>{try{const t=i===profile?s:store.read(i),m=t.market;
   const box=add('div','',desk,'rank19');add('b',name+' · '+title(t),box);add('div',`${M.levels[m.difficulty].name}${m.classic?' · původní sazby':''} · rekord ${Ceny.kc(t.record)} · odznaky ${m.badges.length}/${Object.keys(M.badges).length}`,box);
  }catch{p(name+' · nelze načíst')}});
  if(s.market.scored){h('Scénáře · nejlepší výsledek');for(const [id,result] of Object.entries(s.market.scored))add('div',Scenare.label({id,result}),desk,result===1?'won':'')}
  h('Odznaky');for(const [id,t] of Object.entries(M.badges)){const won=s.market.badges.includes(id);add('div',(won?'◆ ':'◇ ')+t,desk,won?'won':'')}
  progress();
 }
 function progress(){const m=s.market,n=M.ranks[m.rank+1];h('Hodnost • '+title(s)+' · '+M.levels[m.difficulty].name);p(`Sleva z úroku ${m.rank} % · koupeno ${m.bought} · poraženo ${m.wins}`);
  if(!n)return;const stats=M.progress(s);p('Další titul: '+n[0]+' • splň vše při uzávěrce (ceny roku 1900).');
  ['Majetek','Zisk za 12 měsíců','Obory','Trh','Vítězství'].forEach((t,i)=>{if(!n[i+1]||i===4&&!s.racing)return;
   const fmt=i<2?Ceny.kc:i===3?pct:String;add('div',`${stats[i]>=n[i+1]?'✓':'○'} ${t}   ${fmt(stats[i])} / ${fmt(n[i+1])}`,desk)});
 }
 function reward(){if(!s.market.celebrate||document.querySelector('dialog[open]')||!document.getElementById('builder').hidden)return;
  s.market.celebrate=false;save();api.audio?.award();const d=add('dialog','',document.body,'award21');
  add('div','✦   '+s.market.rank+'   ✦',d);add('small','POVÝŠENÍ   /   '+M.levels[s.market.difficulty].name,d);add('h2',title(s),d);
  add('p',`Banka ti zlevní úrok o ${s.market.rank} % oproti základní sazbě.`,d);button('Pokračovat','award21',()=>d.close(),d,true);d.onclose=()=>d.remove();d.showModal();
 }
 return {list,card,progress,career,reward,title};
};
