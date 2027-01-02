'use strict';
globalThis.makeCompany=function(api,ops){
 const s=api.game,G=Transport,E=Economy,P=Profiles,$=id=>document.getElementById(id),office=$('office'),desk=$('desk');
 const money=n=>Ceny.castka(n,E.year(s)),date=m=>`${m%12+1} / ${1900+Math.floor(m/12)}`;
 let profile=0,store,failed=false,locked=false,tab=0,stamp=0,version=-1,coach=false,lastTask='',finished=false;
 const note=t=>$('notice').textContent=t;
 function save(){try{if(locked||!store)throw Error();store.save(profile,s);stamp=performance.now();version=G.revision(s);failed=false;return true}
  catch{failed=true;note('Neuloženo. Stáhni si zálohu přes Export.');return false}}
 try{store=P.store(localStorage);profile=store.current();Object.assign(s,store.read(profile),{hra33:true});Market.bind(s)}catch{locked=failed=true}
 addEventListener('tb:predObnovou',e=>{if(!save())e.preventDefault()});
 addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 function replace(next,i){const v=s.version;delete s.narok33;Object.assign(s,next,{version:v+1,hra33:true});Market.bind(s);profile=i;$('player').textContent=P.names[i];ops.reset();coach=!next.market.goal&&next.market.difficulty===0&&!next.lines.length;finished=false;lastTask='';save();open(3)}
 function select(i){if(i===profile||!save())return;
  try{const next=store.read(i);store.select(i);replace(next,i)}catch{note('Profil nejde načíst. Původní hra zůstala otevřená.')}}
 function add(type,t,parent=desk,cls=''){const e=document.createElement(type);e.textContent=t;e.className=cls;parent.append(e);return e}
 function button(t,id,fn,parent=desk,active=false){const e=add('button',t,parent,active?'active':'');e.id=id;e.onclick=fn;return e}
 const row=()=>add('div','',desk,'row'),p=t=>add('p',t),h=t=>add('h3',t);
 function pair(label,n){const r=row();add('span',label,r);add('b',typeof n==='number'?money(n):n,r)}
 function action(t,id,fn,parent,disabled=false){const b=button(t,id,()=>{fn();save();open(tab)},parent);b.disabled=disabled;return b}
 const safety=makeSafetyPanel(api,{row,h,p,money,action,button,office,save});
 const deals=makeDealsUI(api,{add,button,h,p,row,desk,open,save,money,date,office});
 const press=makePress(api,{ops,open,office,save,deals});
 const ui=makeMarketUI(api,{deals,add,button,h,p,row,desk,open,save,money,date,office});
 function finance(){
  pair("Výsledek • "+ui.title(),Ceny.kc(s.record));
  if(s.market.sale){const a=s.market.sale;h(a.hostile?'Nepřátelské převzetí':'Prodej holdingu');p(s.market.firms.find(b=>b.market.bot===a.id)?.holding.name+' • cena '+money(a.cost));return}
  if(s.market.lost){h("Úpadek firmy");p("Šest uzávěrek bez hotovosti. Výsledek najdeš také v exportu.");return}
  if(s.market.distress||s.market.warning!=null)p(s.market.news[0].text);
  if(s.market.incoming)button('Nabídka na tvůj holding','incoming21',()=>open(6));
  if(s.month>=E.END){h('Prosinec 2150 · konec hry');p('Svět si můžeš dál prohlížet. V Profilech si výsledek ulož přes Export. Novou firmu můžeš založit i v jiném profilu.');button('Přejít do profilů','finishGame',()=>open(3))}
  const y=E.year(s);
  const price=add('div','',desk,'cenik');
  add('span','Cenová hladina · '+Ceny.cislo(Ceny.index(y))+'× proti 1900',price);
  if(Cykly.risk(s))add('span','Dočasný strop úvěru: '+money(Cykly.limit(s)),price);
  if(Valky.pressure(s))add('span','Místní inflační tlak na úvěry +'+Ceny.cislo(100*Valky.pressure(s))+' bodu ročně',price);
  add('b','Roční inflace '+Ceny.cislo(100*Ceny.inflace(y))+' %',price);
  const val=E.value(s),goal=E.targets.find(n=>s.record<n);
  pair('Hodnota firmy dnes',val);pair('Ve stálých cenách 1900',Ceny.kc(val));const bar=add('progress','');bar.max=goal||1e9;bar.value=s.record;
  pair(goal?'Další cíl':'Miliardář! Nejlepší výsledek',Ceny.kc(goal||s.record));
  p('Cíl: miliarda v cenách roku 1900. Počítá se účet + majetek po odpisech − dluh. Inflace sama nestačí.');
  const r=row();for(const n of E.targets)add('span',(s.record>=n?'✓ ':'')+(n===1e9?'1 mld.':(n/1000000).toLocaleString('cs-CZ')+' mil.'),r,n<=s.record?'won':'');
  if(s.month>=E.END)return;
  h('Banka · '+Ceny.cislo(Market.interest(s)*100)+' % měsíčně');pair('Dluh',s.debt);const bank=row();bank.id='bankovniAkce';
  action('Půjčit '+money(50000),'borrow',()=>E.loan(s,50000),bank,s.debt>=Cykly.limit(s));action('Splatit '+money(50000),'repay',()=>E.loan(s,-50000),bank,!s.debt||s.cash<50000);
  if(!s.racing)button("Zapnout konkurenci","race",()=>{Market.enable(s);save();open(6)});
  else button("Konkurence a ceny","race",()=>open(6));
  if(Object.keys(s.growth).length){h('Noví obyvatelé díky dopravě a výstavbě');for(const [id,n] of Object.entries(s.growth).sort((a,b)=>b[1]-a[1]).slice(0,8))pair(G.place(id).name,'+ '+n.toLocaleString('cs-CZ'))}
 }
 function accounts(){pair('Na účtu',s.cash);pair('Kupní síla účtu v roce 1900',Ceny.kc(s.cash));h('Přehled peněz');
  const choices=[],box=add('select','');box.id='period';
  function offer(t,b,y=E.year(s)){box.add(new Option(t,choices.length));choices.push({b,y})}
  if(s.month<E.END){offer('Tento měsíc · '+date(s.month),s.book);offer('Letos · '+E.year(s),s.annual)}
  s.past.forEach((b,i)=>offer('Měsíc · '+date(s.month-1-i),b,Ceny.rok(s.month-1-i)));s.years.forEach((b,i)=>offer('Rok · '+(1899+s.years.length-i),b,1899+s.years.length-i));
  const units=add('select','');units.id='priceMode';units.setAttribute('aria-label','Ceny bilance a grafu');
  for(const name of ['Běžné ceny','Stálé ceny roku 1900'])units.add(new Option(name));
  const out=add('div',''),plot=add('div','');
  units.onchange=box.onchange=()=>{out.replaceChildren();plot.replaceChildren();const {b,y}=choices[box.selectedIndex];
   const convert=(n,year)=>units.selectedIndex?n:Ceny.nominal(n,year);
   for(const [label,n] of [["Tržby z dopravy",b.sales],["Nájmy",b.rent],["Prodej a předplatné",b.retail],["Údržba mimo dopravu",-b.upkeep],['Provoz bez odškodnění',b.compensation-b.run],['Odškodnění',-b.compensation],['Úroky',-b.interest],['Daň ze zisku',-b.tax],['Po úroku a dani',E.operating(b)],['Stavby a nákupy',-b.investment],["Prodej majetku",b.resale],['Úvěr / splátky',b.credit],['Pohyby na účtu',E.net(b)]]){const r=add('div','',out,'row');add('span',label,r);add('b',Ceny.kc(convert(n,y)),r,n<0?'minus':'won')}
  if(s.past.length){
   add('h3','Provoz po úroku · poslední měsíce',plot);const chart=add('div','',plot,'bars');
   const net=s.past.map((b,i)=>convert(E.operating(b),Ceny.rok(s.month-1-i))),scale=Math.max(1,...net.map(Math.abs));
   net.reverse().forEach((value,i)=>{const label=date(s.month-net.length+i)+' · '+Ceny.kc(value),bar=add('div','',chart,value<0?'loss':'');bar.title=label;bar.setAttribute('aria-label',label);bar.style.height=Math.max(2,Math.abs(value)*48/scale)+'%'});
  }
  };box.onchange();
  p('Účet i dluh se v lednu upraví podle cen. V bilanci vidíš jen pohyby bez tohoto přepočtu. Provoz a úroky platíš na konci měsíce. Ve volbě nahoře najdeš posledních 12 měsíců a všechny uzavřené roky.');
 }
 function timeline(){const y=E.year(s),r=s.port;
  pair(E.eras[E.era(s)][1],s.month===E.END?'Konec roku 2150':date(s.month));
  p('Posun propočítá jízdy i účty. Rok sám o sobě vozidla nevymění. Ve starých vozech jezdíš pomaleji a dráž.');
  if(s.safety.cases.length)p("Přeskok čeká na opravu ve Firmě → Bezpečnost.");
  const jump=row();for(const n of [1,5,20])action('+'+n+(n===1?' rok':' let'),'skip'+n,()=>{for(let m=0;m<n*12&&!s.market.lost&&!s.safety.cases.length;m++){G.step(s,(s.month+1)*E.MONTH-s.time);if(s.market.distress||s.market.incoming||s.market.warning!=null)break}},jump,s.month>=E.END);
  h('Kosmodrom · od roku 2120');
  if(!r){p('Vyber městské letiště. Základna stojí '+money(E.launchCost)+'. Pak bude potřebovat ocel, palivo a lidi ze dvou světadílů.');
   if(y>=2120)for(const a of s.stops.filter(a=>a.kind==='air'&&G.place(a.pid).pop))button('Navrhnout · '+G.place(a.pid).name+' '+a.id,'space'+a.id,()=>{office.close();ops.space(a)},desk);
  }else{button('Ukázat · '+G.place(r.pid).name,'locate',()=>{office.close();api.fly(G.place(r.pid))});
   p(r.ready?'Připraveno! Spoj letiště '+r.id+' s jiným městem raketoplánem.':'Doruč do města libovolnou linkou. Zkus uhlí → Třinec → město a ropa → rafinerie → město. Přidej zámořský let.');
   pair('Ocel · palivo · lidé',`${r.ocel}/100 · ${r.palivo}/100 · ${r.cestující}/250`);p('Odkud: '+(r.regions.join(', ')||'čekáme na první zásilku'))}
  h("Poptávka a tržby");p("V detailu města zapni Poptávku. Modrá znamená bydlení, zlatá práci a růžová cíle cest. Spoj dvě živá místa. Kruh ukazuje dosah, před stavbou vidíš roční odhad pro uvedený vůz. Bez linky platíš jen stanici. V Linkách vyber jízdné a četnost; blízké spoje se dělí, prázdné také stojí peníze. Náklad potřebuje rampu u zdroje i odběratele. Jedna animovaná jízda zastupuje sérii spojů.");
  h('Jak svozit lidi na letiště');p('Ve městě dej Stavět → Zastávka a potvrď místo v centru. Otevři Linky → Na mapě: kam a klepni na letiště. Zvol Dostavět zastávku a potvrď cenu i cestu. Vyprav autobus s cestujícími. Podobně funguje tramvaj po kolejích. Do 610 m od nádraží, přístavu nebo letiště se přestup počítá společně. Svoz zvyšuje zájem o navazující linku.');p('Mimo stavbu klepni přímo na stanici. V uzlu si vyber, čím pojedeš. Druh změníš nahoře v Linkách. Mezi dvěma hotovými zastávkami použij Dostavět silnici.');
  h('Přístavy, letiště a náklad');p('Stavět → Přístav nebo Letiště → lupou dvě města → potvrdit → Linky. Pro cestující vybírej města, ne samotné průmyslové doky. První letadlo od roku 1919. Šedá velikost ukazuje rok uvedení. Velký stroj může potřebovat rozšíření obou stanic.');p('Podle poptávky rozdělí místa, + a − přesouvají vozy či podíl. Zboží potřebuje zdroj i odběr. Rozdělit kapacitu u linky je zdarma i za jízdy, stávající náklad dojede. Plné naložení může zdržet celý spoj.');h('Vozidla · při uvedení → dnes');p('Maglev a tubus vyber u nádraží, tubus jen mezi místy. Dron a vzducholoď startují na letišti. Od roku 2070 automatické přístavy sleví provoz lodí o 35 %.');
  for(const [id,n] of Object.entries(E.since))pair((n<=y?'✓ ':'')+n+' · '+G.fleet[id][0],Ceny.castka(G.fleet[id][4],n)+(n<=y?' → '+money(G.fleet[id][4]):''));
 }
 function profiles(){const group=row();P.names.forEach((name,i)=>button(name,'slot'+i,()=>select(i),group,i===profile));
  p(failed?'Automatické ukládání selhalo. Použij Export.':'Ukládám každých 5 sekund, při stavbě a odchodu. Každý profil má svou vlastní firmu.');
  pair('Aktivní hra',ui.title()+' · '+P.names[profile]+' · '+E.year(s));pair('Hotovost',s.cash);
  const q=s.market.goal;if(q){h(Scenare.label(q));p(Scenare.list[q.id].hint)}
  button('Nová hra · scénáře','scenarios29',()=>{desk.replaceChildren();office.scrollTop=0;h('Nová hra');
   button('Volná hra · od roku 1900','free29',()=>ui.table(d=>confirmGame(G.create(d)),profile!==0));
   h('Scénáře');p('Cíl platí do konce uvedeného roku. Potom můžeš hrát dál.');
   for(const d of Scenare.list){const box=add('div','',desk,'rank19');
    button(d.title,'scenario29-'+d.id,()=>confirmGame(Scenare.start(d.id,profile?0:1)),box);add('div',`${d.year}–${d.end} · ${Ceny.castka(d.cash,d.year)} · ${d.hint}`,box)}
  });
  deals.career(profile,store);
  const io=row();button('Export hry','exportGame',()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([P.encode(s)],{type:'application/json'}));a.href=url;a.download=`TB-${P.names[profile]}-${E.year(s)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)},io);
  const file=add('input','');file.type='file';file.accept='.json';file.id='importFile';file.hidden=true;
  button('Import hry','importGame',()=>file.click(),io);
  function confirmGame(next,imported=false){const i=profile;desk.replaceChildren();office.scrollTop=0;
   if(s.market.scored){const best=next.market.scored??={};for(const [id,n] of Object.entries(s.market.scored))best[id]=Math.max(n,best[id]||-1)}
   if(next.market.goal){h(Scenare.label(next.market.goal));p(Scenare.list[next.market.goal.id].hint)}h(`Nahradit hru: ${P.names[i]}?`);p(`${Market.label(next)} • ${E.year(next)} · ${Ceny.castka(next.cash,E.year(next))} · linek: ${next.lines.length}. Původní hru můžeš předtím exportovat.`);
   let duration;
   if(!imported){const label=add("label","Délka hry · počáteční tempo ",desk);duration=add("select","",label);duration.id="length36";
    for(const [name,v] of [["Krátká · rok za 90 s",8],["Běžná · rok za 12 minut",1],["Dlouhá · rok za 24 minut",.5]])add("option",name,duration).value=v;
    duration.value=1;p("Rychlost můžeš kdykoli přepnout. Rok konce hry i pravidla zůstávají stejné.")}
   button('Zpět','back',()=>open(3));button('Ano, nahradit','accept',()=>{try{store.save(i,next);locked=false;replace(next,i);if(duration)ops.tempo(+duration.value);note('Hra načtena.')}catch{note('Nelze uložit, hra zůstala beze změny.')}},desk,true)}
  file.onchange=async()=>{const f=file.files[0];if(!f)return;try{if(f.size>P.limit*3)throw Error();const next=P.decode(await f.text());if(file.isConnected&&office.open)confirmGame(next,true)}catch{note('Neplatný soubor. Hra zůstala beze změny.')}file.value=''};
  p('Na jiném zařízení, po přesunu souboru nebo změně adresy použij export a import.');button('Začít znovu v roce 1900','newGame',()=>ui.table(d=>confirmGame(G.create(d)),profile!==0));
 }
 function parcels(){const lots=s.assets.filter(Land.lot);h('Pozemky · '+lots.length);
  if(!lots.length)return p('Stavět → Pozemky. Na louce nebo orné půdě lze založit farmu.');
  for(const [i,a] of lots.entries()){
   const onlyFarm=selected()==='agro';if(onlyFarm&&!a.farm&&(a.lease||!Farms.choices(a).length||Land.occupied(s,a)))continue;
   const place=G.place(a.pid),v=Land.value(s,a),sale=Land.net(s,a),busy=Land.occupied(s,a),year=Ceny.rok(a.ready);
   h(place.name+' · '+Land.soil(place,a)+' · '+Land.area(a).toLocaleString('cs-CZ')+' m²');
   if(!onlyFarm){pair('Koupeno '+year,Ceny.castka(a.cost,year));pair('Dnes',v);pair('Zisk po 2 % v dnešních cenách',sale-a.cost);pair('Roční daň',Land.tax(s,a));pair('Odhad s nádražím a linkou',Land.value(s,a,true));
   const history=[a.cost,...a.history,v],max=Math.max(...history),chart=add('canvas','',desk);chart.width=600;chart.height=86;chart.style.cssText='width:100%;height:52px;background:#10293a;border-radius:8px';
   const ctx=chart.getContext('2d');ctx.strokeStyle='#7bf4bd';ctx.lineWidth=4;ctx.beginPath();history.forEach((n,j)=>ctx.lineTo(3+j*594/(history.length-1),81-76*n/max));ctx.stroke();
   p(year+' → '+E.year(s)+' · ve stálých cenách: '+Ceny.kc(a.cost)+' → '+Ceny.kc(v));
   }
   const r=row();button('Ukázat','findLand'+i,()=>{office.close();api.fly({...World.offset(place,a.x,a.z),city:place},1.2,'city')},r);
   if(s.month>=E.END)continue;
   if(a.farm&&selected()==='estate'){p('Využívá farma. Správa: Zemědělství → Farmy.');continue}
   if(a.farm){const [name,c]=Farms.crops[a.farm];h(name+' · '+Farms.tech(E.year(s))[0]);p(Obsluha.trend(a.trend));pair('Sklizeň · '+c,Ceny.cislo(Farms.tonnes(a.harvest||0))+" t");pair('Provoz včetně daně',a.run);p('Zásoba: '+(a.batch?.n||0)+' · Postav zastávku do 950 m a vyprav nákladní auto.');action('Ukončit farmu','stopFarm'+i,()=>Farms.start(s,a,null),row());continue}
   if(busy){p('Využívá stavba nebo doprava.');continue}
   if(!onlyFarm){action(a.lease?'Ukončit pacht':'Pronajmout','lease'+i,()=>Land.manage(s,a,'lease'),r);if(a.lease){pair('Pacht za měsíc',Math.ceil(a.cost*.008/12));continue}
   const sell=button(Odchod.restricted(s,a.pid)?'Náhled prodeje':'Prodat za '+money(sale),'sellLand'+i,()=>{if(Odchod.restricted(s,a.pid))return capital.single(a);sell.textContent='Potvrdit prodej';sell.onclick=()=>{Land.manage(s,a,'sell');save();open(4)}},r);
   const build=row(),kind=add('select','',build);kind.id='landKind'+i;
   for(const t of Object.values(Realty.types))if((!selected()||selected()===Holding.owner({kind:t.key}))&&t.size<=.2*Math.min(a.nx,a.nz)&&!['quarter','parcel'].includes(t.key)&&E.year(s)>=Realty.since(t.key,place))add('option',t.name,kind).value=t.key;
   button('Postavit','buildLand'+i,()=>{office.close();ops.develop(a,kind.value)},build);
   }
   const crops=Farms.choices(a);if(selected()!=='estate'&&crops.length){const rr=row(),pick=add('select','',rr);pick.id='crop'+i;for(const k of crops)add('option',Farms.crops[k][0],pick).value=k;
    action('Založit farmu · '+money(Farms.price(a)),'farm'+i,()=>Farms.start(s,a,pick.value),rr,!Holding.allowed(s,'agro',Farms.price(a)))}
  }
 }
 function portfolio(){const R=Realty,all=s.assets.filter(a=>!Land.lot(a)&&!Telecom.node(a)&&(!selected()||Holding.owner(a)===selected())),done=all.filter(a=>R.ready(s,a)&&R.types[a.kind].group!==3),sum=f=>all.reduce((n,a)=>n+f(a),0);
  parcels();
  h("Portfolio · "+all.length+" staveb");pair("Hodnota dnes",sum(a=>R.value(s,a)));
  pair("Obsazenost hotových budov",done.length?Math.round(done.reduce((n,a)=>n+a.occ,0)/done.length)+" %":"—");
  const uzaverka=n=>Ceny.castka(n,Ceny.rok(Math.max(0,s.month-1)));
  const rep=s.holding.reports[0];if(rep){const [income,cost]=rep[selected()||'estate'];h('Poslední uzávěrka · '+date(s.month-1));pair('Příjmy',uzaverka(income));pair('Provoz a údržba',uzaverka(-cost));pair('Výsledek '+(selected()==='agro'?'zemědělství':'realit'),uzaverka(income-cost))}
  for(const [i,a] of all.entries()){const t=R.types[a.kind],place=G.place(a.pid);
   h(place.name+" · "+t.name+(a.kind==="quarter"?" · "+R.units(a)+" domů":""));
   if(!R.ready(s,a)){p("Dokončení za "+(a.ready-s.month)+" měs. · pořizovací cena "+Ceny.castka(a.cost,Ceny.rok(a.ready-t.months)));continue}
   const calm=Mesto.calm(s,a),delta=(calm-50)*.4;
   pair('Klid čtvrti '+calm+' / 100',t.group===3?'Veřejná služba':'Nájem '+(delta>0?'+':'')+delta.toLocaleString('cs-CZ',{maximumFractionDigits:1})+' %');
   pair(t.group===3?"Veřejná služba":"Obsazeno "+a.occ+" %",uzaverka(a.sales+a.rent-a.run)+" / měs.");
   p("Nájem "+uzaverka(a.rent)+" · tržby "+uzaverka(a.sales)+" · údržba "+uzaverka(a.run)+(t.need?" · zboží: "+a.goods+" ks, potřeba "+t.need+" / měs.":""));
   const r=row();button("Ukázat","showLot"+i,()=>{office.close();api.fly({...World.offset(place,a.x,a.z),city:place},1.6,"city")},r);
   const sale=button(Odchod.restricted(s,a.pid)?'Náhled prodeje':"Prodat za "+money(R.value(s,a)),"sellLot"+i,()=>{if(Odchod.restricted(s,a.pid))return capital.single(a);sale.textContent="Potvrdit prodej";sale.onclick=()=>{R.sell(s,a);save();open(4)}},r);sale.disabled=s.month>=E.END;
  }
  if(selected()!=='estate'){h('Od pole do obchodu');p('Nejbližší zastávka do 950 m: z farmy mléko do mlékárny, výrobky k obchodu. Obilí → mlýn → pekárna, dobytek → jatka, třtina nebo cukrovka → cukrovar. Cukr a bavlnu přijímá továrna, ovoce tržnice i obchody. Centrum do 650 m vykupuje také. Pro každý úsek vyprav vlastní vůz. Nová auta a vlaky od roku 1930 chladí.')}if(selected()==='agro')return;
  p('Pacht, farma nebo prodej půdy uzavřou historii staveb. Půda zdražuje hlavně s růstem města, krizí může zlevnit.');
  h('Město a čtvrti');p('Přibliž město. Podpořit výstavbu ukáže cenu a přírůstek na tři roky. Více lidí znamená víc zájemců o jízdu, ne jistý zisk. Klid čtvrtí ukáže mapu: 50 je běžná ulice. Park a elektrická doprava pomáhají, provoz, továrny a letiště ruší. Klid mění nájem až o 20 % a cenu až o 10 %.');
  h("Jak začít s realitami");p("Stavět → Bydlení. Ve městě vyber souš. Pro čtvrť klepni na dva protější rohy nebo zapni Kreslit a táhni šikmo přes 300 až 900 metrů na každou stranu. Otoč domy a potvrď cenu. Do konce měsíce lze stavbu vrátit.");
  p("Přivez cestující do 950 m od domů. Práce, obchody a služby v okruhu 1,15 km zvednou nájem. Spoj elektrárnu s rozvody tím, že obě postavíš poblíž domů.");
  p("Bez zboží centrum nevydělá. Postav sklad nebo továrnu u jedné zastávky a obchody u druhé. Sklad plní nejbližší stanici. Po dokončení otevři Linky a pošli od skladu nákladní auto se zbožím. Fungují i výrobky z průmyslu.");
 }
  const selected=()=>$('branch').value;
 function switchTo(k){$('branch').value=k;$('branch').onchange();open(0)}
 function advertising(pid){
  const A=Reklama,active=A.active(s);desk.replaceChildren();office.scrollTop=0;
  button('← Firma','adBack26',()=>open(0));h('Reklama holdingu · pověst '+s.safety.reputation+' %');
  const box=add('div','',desk,'rank19'),bar=add('div','',box,'row');
  function select(id,title,list){const e=add('select','',bar);e.id=id+'26';e.setAttribute('aria-label',title);e.style.maxWidth='100%';for(const [k,v] of list)e.add(new Option(v,k));e.onchange=draw;return e}
  const sites=[...new Set([...s.stops,...s.assets,...s.holding.links].map(a=>a.pid).filter(Boolean).concat(Press.current(s).id))];
  const town=select('city','Místo',sites.map(id=>[id,G.place(id).name])),scope=select('scope','Dosah',A.scopes.entries()),
   route=select('route','Linka',s.lines.map(l=>[l.id,'#'+l.id+' · '+Market.ends(s,l).map(a=>G.place(a.pid).name).join(' → ')])),
   period=select('period','Trvání',A.lengths.map(n=>[n,n+' měs.']));period.value='3';scope.options[2].disabled=!s.lines.length;
  if(pid&&sites.includes(pid))town.value=pid;
  const share=add('h3','',box),info=add('div','',box),go=button('','start26',()=>{
   if(A.start(s,town.value,+scope.value,+period.value,line())){save();advertising(s.ad.ids[0])}else draw();
  },box),line=()=>s.lines.find(l=>l.id===+route.value);
  function draw(){const k=+scope.value,a=active||A.quote(s,town.value,k,+period.value,line());if(!a)return;
   route.hidden=k!==2||!!active;town.hidden=k===2&&!active;scope.hidden=period.hidden=!!active;
   for(const e of [route,town,scope,period])e.style.display=e.hidden?'none':'';
   const id=town.hidden?a.ids[0]:town.value,has=[s,...Market.others(s)].some(t=>t.lines.some(l=>(l.via||[l.a,l.b]).some(i=>G.stop(t,i).pid===id)));
   share.id='share26';share.textContent=G.place(id).name+(has?' · náš podíl v dopravě '+(100*Market.city(s,id)).toFixed(1).replace('.',',')+' %':' · bez linek');
   info.textContent=(active?'Běží: ':'')+A.label(a)+' · '+'počet míst: '+a.ids.length+' · '+A.media(Ceny.rok(a.until-a.months))+' · '+(active?'zbývá ':'')+(a.until-s.month)+' měs. · váha v soutěži +'+Math.round(100*A.strength(a))+' %';
   go.textContent='Spustit za '+money(a.cost);if(active)go.remove();go.disabled=s.market.lost||Holding.free(s)<a.cost||a.until>E.END;
   if(!active&&go.disabled)info.textContent+=a.until>E.END?' · přesahuje konec hry':' · chybí volné peníze';
  }draw();
  p('Místní kampaň platí v jednom místě, regionální do 250 km, linková v místech vybrané linky. Pomůže všem dcerám, hlavně proti soupeřům. Bez konkurence přidá jen trochu zájmu. Plný vůz víc lidí nepobere.');
  p('Platíš předem. Běží vždy jedna kampaň. Při překryvu s minulou do roka účinek slábne. Pověst se po nehodě obnoví rychleji, opravu ale zaplať zvlášť.');
 }
 const capital=globalThis.Capital40=makeCapital(s,{desk,office,row,h,p,button,add,open,money,save,api});
 function dashboard(){button("Můj majetek podle zemí","countries40",capital.overview);button('Graf a pořadí','chart29',()=>showChart(s,{desk,office,h,p,button,add,row}));add('b',P.names[profile]+' · '+deals.title(s),desk,'won');button('Postup a odznaky','career21',()=>open(3));
  button(Reklama.active(s)?'Reklama · '+(s.ad.until-s.month)+' měs.':'Reklama','ads26',()=>advertising());const H=Holding,v=H.assets(s),sum=Object.values(v).reduce((a,b)=>a+b,0),k=selected(),f=s.holding.fund;
  if(k){const [name,y,n,help,col]=H.branches[k];h(name+' · '+(f[k]==null?'od '+y:'v provozu'));p(help);
   button('← Celý holding','all16',()=>switchTo(''));
   if(f[k]==null)action('Založit · vklad '+money(n),'found16',()=>H.transfer(s,k,n),row(),E.year(s)<y||H.free(s)<n||s.month>=E.END);
   else{pair('Investiční rezerva',f[k]);pair('Volné na stavění včetně rezervy',H.free(s,k));const r=row();
    for(const delta of [5000,-5000])action((delta>0?'Přidat ':'Vrátit ')+money(Math.abs(delta)),'transfer'+delta,()=>H.transfer(s,k,delta),r,(delta>0?H.free(s):f[k])<5000||s.month>=E.END);
    if(f[k])action('Vrátit vše','release16',()=>H.transfer(s,k,-f[k]),r,s.month>=E.END);
   }
   pair('Majetek',v[k]);const list=s.holding.reports.map(r=>r[k]);h('Poslední měsíc · bez úroku holdingu');
   if(list.length){const [income,cost]=list[0],last=n=>Ceny.castka(n,Ceny.rok(s.month-1));pair('Tržby a nájmy',last(income));pair('Provoz',last(-cost));pair('Zisk',last(income-cost));
    const chart=add('canvas','',desk);chart.width=560;chart.height=98;chart.style.width='100%';const c=chart.getContext('2d'),max=Math.max(1,...list.flat());c.fillStyle='#102736';c.fillRect(0,0,560,98);
    list.reverse().forEach(([a,b],i)=>{const x=8+i*46;c.fillStyle=col;c.fillRect(x,92,16,-86*a/max);c.fillStyle='#f68574';c.fillRect(x+17,92,16,-86*b/max)});
    p('Tržby a náklady (červeně) · až 12 měsíců ve stálých cenách zleva doprava.');
   }else p('Graf tržeb a nákladů se objeví po měsíční uzávěrce.');
   if(k==='transit')button('Spravovat linky','dispatch16',()=>{office.close();$('lines').click()});
   if(k==='agro')p('Půdu kup v Realitách. Tady otevři kartu Farmy a vyber plodinu nebo stádo.');
   if(k==='tel')network();return
  }
  if(s.safety.cases.length)button("Mimořádnosti · opravy: "+s.safety.cases.length,"alerts20",()=>open(7));
  if(s.safety.accidents)p("Státní doprava: v novinách si vyber, nebo odmítni. Počítá se až vyložení z uvedeného místa. Vojáci cestují jako běžní cestující. Armáda platí dvojnásobek, obnova polovinu navíc. Pozor na termín, příděly paliva a uzávěry. Za rekvizici dostaneš náhradu automaticky. Po skončení hledej ve velikosti M ojeté nákladní auto, parník nebo vrtulové letadlo.");
  p("Noviny 📰: v liště klepni na titulek nebo na počet nepřečtených. V archivu vyber téma nebo stav čtení. V listu nastav upozornění a pauzu. Zavřeš tlačítkem, mimo list, Esc nebo tahem doprava. Po automatické pauze zavření obnoví čas. Dětské čtení v Bezpečnosti skryje počty obětí. V Bezpečnosti zvol údržbu, pojištění a opravy. V dětském profilu vypneš nehody i války jedním tlačítkem. Rozpracované státní zakázky se zruší bez pokuty.");
  const r=row(),input=add('input','',r);input.id='brand16';input.maxLength=42;input.value=s.holding.name;input.setAttribute('aria-label','Jméno holdingu');
  action('Přejmenovat','rename16',()=>{s.holding.name=input.value.trim()||s.holding.name},r);
  const brand=row();add('b','Znak holdingu',brand);
  for(const [j,color] of Cesta.colors.entries()){
   const b=action(Cesta.marks[Cesta.mark(s)],'paint26-'+j,()=>Cesta.paint(s,color,Cesta.marks[Cesta.mark(s)]),brand);
   b.title=['Mátová','Rudá','Modrá','Oranžová','Fialová','Žlutá'][j];b.setAttribute('aria-label',b.title);b.style.cssText=`background:${color};color:#10202c;min-width:40px;${color===Cesta.barva(s)?'outline:2px solid white':''}`;
  }
  for(const [j,m] of Cesta.marks.entries())button(m,'mark26-'+j,()=>{Cesta.paint(s,Cesta.barva(s),m);save();open(0)},brand,j===Cesta.mark(s));
  h('Majetek dcer · '+money(sum));const bar=add('div','',desk,'share16'),cards=add('div','',desk,'business16');
  for(const id of H.keys){const [title,,deposit,,color]=H.branches[id],frac=sum?v[id]/sum:0;
   add('span','',bar).style.cssText=`width:${frac*100}%;background:${color}`;
   const b=button(title,'card-'+id,()=>switchTo(id),cards);b.style.borderColor=color;
   add('small',f[id]==null?'Vklad '+money(deposit):money(v[id])+' · '+Math.round(frac*100)+' %',b);
  }
  pair('Hotovost holdingu',s.cash);if(s.past.length)pair('Zisk za minulý měsíc',Ceny.castka(E.operating(s.past[0]),Ceny.rok(s.month-1)));pair('Volné mimo rezervy',H.free(s));p('Jedna pokladna. Vklad zůstává dceři na stavby. První zakázka ji také založí a rovnou čerpá vklad. Provoz se platí společně, úvěr bere holding. Změna rezerv uzavře historii stavění.');finance()
 }
 function network(){const T=Telecom,net=T.stats(s);h('Pokrytí · '+net.subs.toLocaleString('cs-CZ')+' předplatitelů');
  pair('Odhad za měsíc po údržbě',net.sales-net.run);
  for(const [id,c] of Object.entries(net.cities))pair(G.place(id).name+' · '+Math.round(100*c.cover)+' %',c.subs.toLocaleString('cs-CZ')+' lidí');
  p('Stavět → Sítě → Telefon. Na mapě vyber dvě města, v detailu spoj dva body. Ústředny se doplní. Tlačítko Signál ukáže pokrytí. Stožáry, vysílače i datová centra potřebují elektrárnu a rozvody do 1,8 km.');
  p('Předplatné závisí na kapacitě, dosahu a stáří techniky. Obnova stojí 52 % původní ceny a uzavře historii.');
  const city=[api.local?.place,G.place(s.port?.pid),G.place(s.stops[0]?.pid),World.get('Praha')].find(x=>x?.pop&&E.population(s,x));
  h('Starty · '+city.name+' · '+(s.port?.ready?'vlastní kosmodrom':E.year(s)>=2017?'opakovaně použitelná raketa':'kosmická agentura'));
  p('Vyber město na mapě pro prodej služeb. GPS zrychlí odbavení vlaků, ostatní družice zvětší dosah. Od 2017 levnější komerční starty (−32 %), zásobený kosmodrom od 2120 ušetří dalších 28 % – herní odhad.');
  for(const [k,[name,y]] of Object.entries(T.orbit)){
   const b=button(name+' · '+y+' · '+money(T.launchPrice(s,k)),'launch-'+k,()=>{const r=T.launch(s,k,city);if(!r.error){office.close();ops.satellite(r)}},row());b.disabled=!!T.launch(s,k,city).error;
  }
  for(const [i,a] of T.items(s).entries()){
   h(T.tech[a.kind][0]+' · '+G.place(a.pid).name+(a.to?' → '+G.place(a.to).name:''));pair('Stav techniky',T.node(a)&&!T.powered(s,a)?'Chybí elektřina':Math.round(100*T.health(s,a))+' %');
   const r=row(),cost=Math.ceil(a.cost*.52);if(T.node(a))button('Ukázat','site'+i,()=>{office.close();api.fly({...World.offset(G.place(a.pid),a.x,a.z),city:G.place(a.pid)},1.25,'city')},r);
   action('Obnovit · '+money(cost),'refit'+i,()=>T.refit(s,a),r,T.age(s,a)<1||!Holding.allowed(s,'tel',cost));
  }
 }
 function open(i){tab=i;office.classList.toggle("wide19",i===6);note('');$('heading').textContent=P.names[profile]+' · '+E.year(s);desk.replaceChildren();$('tabs').replaceChildren();
  const k=selected();$('heading').textContent=(k?Holding.branches[k][0]:s.holding.name)+' · '+E.year(s);
  ['Firma','Bilance','Éry','Profily',k==='agro'?'Farmy':'Reality','Sítě','Konkurence'].forEach((t,j)=>{if(!k||[0,3,6].includes(j)||j===4&&['agro','estate'].includes(k)||j===2&&k==='transit')button(t,'tab'+j,()=>open(j),$('tabs'),i===j)});button("Bezpečnost"+(s.safety.cases.length?" · "+s.safety.cases.length:""),"tab7",()=>open(7),$("tabs"),i===7);button("Vozový park","park39",()=>{office.close();Park39.fleet()},$("tabs"));button("Noviny","paper20",()=>press.show(),$("tabs"));[dashboard,accounts,timeline,profiles,portfolio,network,ui.panel,safety][i]();if(s.market.lost&&i!==3)for(const b of desk.querySelectorAll("button"))b.disabled=true;if(s.month>=E.END&&i===2)for(const b of desk.querySelectorAll('button'))b.disabled=true;if(!office.open)office.showModal();office.scrollTop=0}
 $('town28').onclick=()=>{
  const city=api.local?.place;if(!city?.pop)return;
  const q=Mesto.quote(s,city),num=n=>n.toLocaleString('cs-CZ');
  office.classList.remove('wide19');desk.replaceChildren();$('tabs').replaceChildren();note('');
  $('heading').textContent=city.name+' · výstavba';
  button(capital.risk(city)+' ›','townRisk40',()=>capital.article(city));
  pair('Obyvatel dnes',num(E.population(s,city)));
  if(q.left){h('Výstavba probíhá');pair('Zbývá měsíců',String(q.left));pair('Ještě přibude asi',num(q.remaining)+' obyv.')}
  else if(q.error)p(q.error);
  else {
   h('Za 3 roky asi o '+num(q.gain)+' obyvatel víc');
   p('Větší poptávka po cestování může zdražit pozemky. Vydělat mohou i soupeři.');
   p(`Podpora ${q.count+1} ze 3 · Každé opakování má poloviční účinek. Platíš jednou z rozpočtu realit.`);
   pair('Cena celkem',q.cost);
   if(!q.can)p('Nestačí volné peníze.');
   const r=row();button('Zrušit','cancel28',()=>office.close(),r);
   button('Zaplatit '+money(q.cost),'pay28',()=>{if(Mesto.invest(s,city)){save();$('town28').click()}},r,true).disabled=!q.can;
  }
  if(!office.open)office.showModal();office.scrollTop=0;
 };
 $('company').onclick=()=>open(0);$('calendar').onclick=()=>open(selected()&&selected()!=='transit'?0:2);$('player').onclick=()=>open(3);$('closeOffice').onclick=()=>office.close();
 $('learn').onclick=()=>{coach=true;lastTask='';if(!s.lines.length&&!s.edges.length){api.fly(World.get('Praha'));ops.road()}};
 $('dismiss').onclick=()=>coach=false;
 function guide(){const road=s.edges.find(e=>e.kind==='road');
  const stage=s.income?3:s.lines.length?2:road?1:0,key=stage+':'+s.version+ops.paused;if(key===lastTask)return;lastTask=key;
  const instructions=[['1 · Klepni na oba břehy řeky. Nebo ti pomůžu postavit most.', 'Navrhnout most',()=>ops.bridge()],
   ['2 · Máš dvě zastávky! Otevři Linky a stiskni Vypravit.','Linky',()=>ops.dispatch(road)],
   ['3 · Za cestu zaplatí jen skuteční cestující. '+(ops.paused?'Spusť čas.':'Zkus čas zrychlit.'),ops.paused?'Spustit':'Zrychlit',()=>$(ops.paused?'pause':'pace').click()],
   ['Výborně! Už vyděláváš. Teď zkus vézt poštu.','Hotovo',()=>coach=false]];
  const [msg,label,fn]=instructions[stage];$('task').textContent=msg;$('assist').textContent=label;$('assist').onclick=fn;
 }
 const controls=['build','lines','learn','pace','pause'];let prevMonth=-1;
 function update(){if(!failed&&(version!==G.revision(s)||performance.now()-stamp>5000))save();
  const q=s.market.goal,b=$('goal29'),label=q?Scenare.label(q):'';if(b.textContent!==label){b.textContent=label;b.onclick=()=>open(3)}
  b.hidden=!q||!$('builder').hidden||coach;
  press.update();ui.update();deals.reward();const done=s.month>=E.END||s.market.lost,name=P.names[profile]+(failed?' ⚠':'');
  if(prevMonth!==s.month){prevMonth=s.month;$('calendar').textContent=s.market.lost?'Úpadek':done?'Cíl · 2150':date(s.month)}
  if($('player').dataset.rank!==deals.title(s))$('player').dataset.rank=deals.title(s);
  if($('player').textContent!==name)$('player').textContent=name;
  for(const id of controls)if($(id).disabled!==done)$(id).disabled=done;
  if(done&&!finished){finished=true;coach=false;ops.reset();save();if(!office.open||tab!==3)open(0)}
  if($('coach').hidden===coach)$('coach').hidden=!coach;if(coach)guide();
 }
 return {update,afterDraw:press.afterDraw};
};
