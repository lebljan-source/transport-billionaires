'use strict';
globalThis.makeSafetyPanel=function(api,{row,h,p,money,action,button,office,save}){
 const s=api.game,G=Transport,S=Safety;
 return function panel(){const a=s.safety;
  h('Pověst '+a.reputation+' % · ochrana '+money(S.premium(s))+' měsíčně');
  p('Odškodnění z vlastních peněz letos: '+money(s.annual.compensation)+'. V bilanci je oddělené od ostatního provozu.');
  for(const c of a.cases){const place=G.place(c.pid);h(S.names[c.k]+' · '+place.name);
   p('Plnění celkem '+money(c.cover)+' · zaplacené odškodné po plnění '+money(c.compensation)+'. '+(c.loss?'Oprava zahrnuje náhradu ztraceného vozu.':''));
   const r=row();action('Opravit · '+money(c.due),'repair'+c.num,()=>S.repair(s,c),r,Holding.free(s)<c.due);
   button('Ukázat místo','scene'+c.num,()=>{office.close();api.fly(place)},r);
  }
  for(const [id,v] of Object.entries(a.effects))if(v.until>s.month)p(`${G.place(id).name} · omezená poptávka a sklizeň ještě ${v.until-s.month} měs.`);
  function toggle(k,name){const b=row();action(name+' · '+(a[k]?'ano':'ne'),'safe-'+k,()=>{a[k]=!a[k];if(k==='accidents'){Valky.toggle(s)}},b)}
  toggle('accidents','Nehody, války a zásahy do majetku');
  toggle('hideVictims','Dětské čtení · skrýt údaje o obětech');
  h('Pojištění · hradí 80 %, při válce 25 % škod na stavbách');
  toggle('vehicles','Vozidla');toggle('property','Stavby a sítě');toggle('liability','Odpovědnost');toggle('resilient','Odolnější stavby');
  h('Údržba všech vozidel');const r=row();['Úsporná','Běžná','Důkladná'].forEach((t,i)=>action(t,'care'+i,()=>{a.maintenance=i},r,a.maintenance===i));
  p('Odhad nehod za rok při dnešním provozu. Riziko zvyšuje stáří, slabá spolehlivost, počasí a souběh spojů. Pomáhá obnova v Linkách, signál sítě a oddělení přejezdů. Důkladná údržba stojí navíc, úsporná šetří na servisu. Oprava zastaví možnost vrátit dřívější stavby.');
  for(const l of s.lines){const v=Sizes.current(l),place=G.place(G.stop(s,l.a).pid);h(`#${l.id} · ${place.name} · ${v.name} · ${S.blocked(s,l)?'uzavřeno':riskLabel(s,l)}`);
   p(`Stáří ${Economy.age(s,l)} z ${v.life} let · spolehlivost ${v.reliability} % · signál ${Math.round(100*Telecom.signal(s,place.id))} %`);
   const bar=row();function upgrade(k,t,price){action(l[k]?t+' ✓':t+' · '+money(price),k+l.id,()=>{if(l[k]||!Holding.allowed(s,'transit',price))return;Holding.debit(s,'transit',price);Economy.book(s,'investment',price);l[k]=true;G.settle(s)},bar,l[k]||!Holding.allowed(s,'transit',price))}
   if(Economy.family[l.vehicle]!=='train')upgrade('signals','Signalizace',1800);if(l.separated||S.crossing(s,l))upgrade('separated','Mimoúrovňové křížení',8500);
  }
 };
};
globalThis.riskLabel=(s,l)=>s.safety.accidents?'riziko '+(100*(1-(1-Safety.risk(s,l))**12)).toLocaleString('cs-CZ',{maximumFractionDigits:3})+' % ročně':'nehody vypnuté';
