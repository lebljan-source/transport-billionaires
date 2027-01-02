'use strict';
if(typeof module!=='undefined'&&module.exports){require('./technika');require('./landmarks');require('./dejiny');require('./cykly');require('./valky');require('./riziko');require('./zakazky')}
globalThis.Press=(()=>{
 const regional={europe:'Evropský telegraf tratí',north:'Northern Track Gazette',latin:'Correo del Andén',pacific:'Southern Rail & Tide',west:'Karavanní obzor',east:'Východní kurýr cest',africa:'Meridian Transit Post'};
 const titles=new Map(Object.entries({'Praha':'Pražský posel','New York':'The New York Track Chronicle','Londýn':'London Junction Courier','Sydney':'Sydney Harbour Herald-Post','Tokio':'Tokijské listy cest'}));
 const title=p=>titles.get(Chronicle.key(p))||regional[Chronicle.region(p)];
 const style=y=>y<1925?'press':y<1960?'photo':y<2000?'colour':y<2050?'web':'signal';
 // Světový milník ≠ den místního zahájení dopravy. Nabídky odpovídají katalogu hry.
 function catalogue(){const s=Transport.create();s.month=3000;return Technika.list(s,World.get("Praha")).map(x=>[x.year,x.title])}
 const history=[['Paříž',1900,'Světová výstava v Paříži','Město hostí světovou výstavu a otevírá první linku metra.'],['Praha',1922,'Vznik Velké Prahy','K Praze se připojily okolní obce.'],['New York',1929,'Propad na burze','Říjnový krach na newyorské burze provází počátek velké hospodářské krize.'],['New York',1935,'Stavební práce pokračují i v době krize','V New Yorku pokračuje během velké hospodářské krize výstavba komplexu v centru Manhattanu.'],['New York',1939,'Světová výstava v Queensu','New York hostí světovou výstavu.'],['Londýn',1948,'Návrat letních her','Londýn hostí první poválečné letní olympijské hry.'],['Tokio',1964,'Letní olympijské hry','Tokio hostí letní olympijské hry.'],['Sydney',2000,'Letní hry v Austrálii','Sydney hostí letní olympijské hry.'],['Londýn',2012,'Sport v londýnských ulicích','Londýn hostí letní olympijské hry.'],['New York',2020,'Město v době pandemie','V New Yorku omezila pandemie covidu veřejný život i cestování.'],['San Francisco',1906,'Zemětřesení a požáry','Zemětřesení a následné požáry poničily velkou část města.'],['Praha',2002,'Povodeň na Vltavě','Srpen přinesl zaplavení části města i stanic metra.']];
 const init=()=>({frequency:1,pause:1,archive:[]}),focus=new WeakMap();
 function current(s){return [focus.get(s),Transport.place(s.stops[0]?.pid),Transport.place(s.assets[0]?.pid),Transport.place(s.holding.links[0]?.pid),World.get('Praha')].find(p=>p?.pop&&Economy.population(s,p))}
 function issue(s,p=current(s)){
  const y=Economy.year(s),city=Chronicle.key(p),articles=[];
  function put(tag,headline,text,action=0){articles.push({month:s.month,pid:p.id,tag:y>2026?'Scénář hry':tag,headline,text,action})}
  Dejiny.news(s,p,put);articles.push(...Riziko.warnings(s,p));
  const news=Valky.report(s,p);if(news)put('Doprava',...news,-1);
  for(const [name,date,h,t] of history)if(name===city&&date===y)put('Historie',h,t);
  Cykly.news(s,p,put);
  for(const t of Technika.list(s,p,y))articles.push(Technika.article(s,p,t));
  for(const m of Monuments.active(p,y))if(m.year===y&&!m.estimate&&!/Transamerická|Baťův|Chrysler|Sears|Petronas|Bank|Eureka|Shanghai Tower|Taipei|Transamerica|CN Tower|Willis|Trump|Burj Khalifa/i.test(m.name))put('Městská kronika · herní mapa','Nová dominanta: '+m.name,'Od tohoto roku se stavba objevuje na mapě. Zkontroluj spojení do centra.');
  if(y===1973||y===1979)put('Svět · dějiny','Ropný šok mění ceny paliva',y===1973?'Ropné embargo zasáhlo mimo jiné USA. Ve hře porovnej provozní náklady vozidel.':'Revoluce v Íránu narušila dodávky ropy. Ve hře zkontroluj výdaje na provoz.',1);
  if(!articles.length||y%5===0){const pop=Economy.population(s,p),prev=Chronicle.population(p,Math.max(1900,y-5));
   put('Herní odhad',pop>prev?'Město roste. Kde chybí spojení?':pop<prev?'Město ztrácí obyvatele':'Městská doprava v číslech',`Počet obyvatel v modelu: ${pop.toLocaleString('cs-CZ')}. Porovnej spád zastávek a vytížení linek.`, -1)}
  return articles.map(a=>prepare(s,a));
 }
 // Vydání je snímek v čase. V archivu nečteme dnešní sazby ani novou pojistku.
 const money=n=>n.toLocaleString('cs-CZ')+' Kč';
 function paragraph(s,a){
  const r=a.report;
  if(!r)return [a.text,a.context||'Ze starého vydání se dochovala jen tato zpráva. Podrobný účet tehdy list neukládal.'];
  const policy=['vozidla','stavby','odpovědnost'].filter((_,i)=>r.policy[i]).join(', ');
  const lines=r.routes?' Dotčené linky: '+r.routes+'.':'';
  const delay=r.due?'Poškozený majetek nelze používat do zaplacení opravy. Pak je ihned k dispozici.':'Oprava není nutná.';
  const text=[r.line?`${r.operator} zastavuje linku č. ${r.line}. ${r.model}, stáří ${r.age} ${r.age===1?'rok':r.age>=2&&r.age<=4?'roky':'let'}, katalogová rychlost ${r.speed} km/h. Příčina podle šetření ve hře: ${r.cause}. ${r.loss?'Vůz musí být nahrazen.':'Vůz vyžaduje opravu.'}`:
   `${r.operator} hlásí ${r.k==='war'?'škodu na infrastruktuře v důsledku války.':'následky přírodní události. Pokles poptávky potrvá '+r.months+' měsíců.'}`,
   `${delay}${lines} Škoda na majetku: ${money(r.damage)}. ${policy?'Sjednané pojištění: '+policy:'Firma není pojištěná'}. Pojišťovna uhradí firmě ${money(r.company)} zápočtem. Při opravě zaplatí firma ${money(r.due)}.`];
  if(!s.safety.hideVictims&&s.safety.accidents){
   if(r.line)text.push(`Cestujících ve voze: ${r.aboard}. Zemřelých: ${r.dead}, zraněných: ${r.hurt}. Na odškodnění pozůstalým připadá ${money(r.family)} (pojišťovna ${money(r.survivors)}), zraněným ${money(r.medical)} (pojišťovna ${money(r.injured)}). Firma již ze svého zaplatila ${money(r.compensation)}. Pověst klesla o ${r.drop} bodů na ${r.after} %. Zájem na lince je na ${r.fear} měs. od nehody snížen o 46 %.`);
   else text.push('Na vozidlech nebyly při této události ve hře zaznamenány žádné oběti. Odškodnění: 0 Kč.');
  }
  text.push('Částky ve stálých cenách roku 1900 jako v účetní knize.');return text;
 }
 function prepare(s,a){
  const p=Transport.place(a.pid),y=Economy.year(s),t=a.tag,h=a.headline;
  const localAssets=[...s.stops,...s.assets,...s.holding.links].filter(o=>o.pid===a.pid||o.to===a.pid).length;
  const rival=a.action===6||a.rival,war=t==='Doprava',economy=t==='Hospodářství'||t.startsWith('Svět');
  const techNews=t.startsWith('Technika')||!!a.tech39;
  const shock=economy&&(/Převod majetku/.test(h)||Cykly.phase(y,p).loss>0&&!/Výhled/.test(h));
  a.urgent=!!(a.risk40||a.report||war&&h!=='Obnova dopravní sítě'||shock);
  a.mine=!rival&&!!(a.risk40&&localAssets||a.action===7||/tvůj holding|Kariéra|Provoz|Reklama/.test(t)||/Převod majetku|Restituce|Rekvizice/.test(h)||t==='Zakázky'&&a.action===1||(war||shock)&&localAssets);
  a.section=a.report?'Nehody':rival?'Konkurence':techNews?'Technika':'Hospodářství';
  const footprint=`${s.holding.name} má v místě ${localAssets} zastávek, nemovitostí a síťových prvků.`;
  if(!a.report&&!a.tech39)a.context=techNews?`Vozidla a technologie se zavádějí postupně. ${footprint} Nové vybavení se nekupuje automaticky. Před objednávkou porovnej pořizovací cenu a měsíční náklady.`:
   t.startsWith('Reklama')?`Inzerce. Za kampaň zadavatel zaplatil ${money(a.cost)} ve stálých cenách. Po jejím skončení podpora poptávky vyprchá.`:
   rival?`${footprint} Na kartě konkurenta můžeš sledovat dnešní hodnotu firmy a zjistit, zda je k prodeji. Cena se může od vydání změnit.`:
   t==='Zakázky'?`Rozhoduje skutečně doručený náklad, nikoli odjezd. ${a.action===1?'Částka je již zaúčtována.':'Podpis této zakázky už není volný.'} Současně lze plnit nejvýše tři zakázky.`:
   t==='Provoz'?'Při čekání na plné naložení vůz neodjede, dokud nedostane dost nákladu. Mezitím dál platíš provoz. Porovnej zásoby u nástupiště s kapacitou vozu.':
   war?`${footprint} Dnešní přirážka k úvěru kvůli válce je ${Ceny.cislo(100*Valky.pressure(s))} procentního bodu ročně. Státní zakázky najdeš v dnešním vydání.`:
   economy||t==='Kariéra'?`${footprint} Celkový úvěrový limit je ${money(Cykly.limit(s))}, dluh ${money(s.debt)} ve stálých cenách roku 1900. Snížení limitu neznamená okamžitou splátku.`:
   `${footprint} Město má ve hře ${Economy.population(s,p).toLocaleString('cs-CZ')} obyvatel. ${t==='Historie'?'Jde o dobovou zprávu, nikoli účet za škodu na tvém majetku.':'Před rozšířením provozu porovnej vytížení linek se spádem zastávek.'}`;
  return a;
 }
 const filters=['Vše','Moje firma','Nehody','Hospodářství','Technika','Konkurence','Nepřečtené','Přečtené'];
 function matches(a,i){return !i||[false,a.mine,a.section==='Nehody',a.section==='Hospodářství',a.section==='Technika',a.action===6||a.rival||a.section==='Konkurence',!a.read,a.read][i]}
 function arrival(press,seen){
  const incoming=[];for(const x of press.archive){if(x===seen)break;if(!x.read)incoming.push(x)}
  const stop=incoming.find(x=>x.urgent&&(press.pause===2||press.pause===1&&x.mine));
  const flash=press.frequency&&(stop||incoming.find(x=>x.urgent&&x.mine)||incoming.find(x=>press.frequency===2||x.urgent||x.action===6||x.section==='Technika'||['Historie','Hospodářství','Provoz'].includes(x.tag)));
  return {stop:!!stop&&!!press.frequency,flash};
 }
 function validateReport(x,check,int){const r=x.report;
  if(!r)return;
  check(r.pid===x.pid&&r.month===x.month&&Object.hasOwn(Safety.names,r.k)&&typeof r.operator==='string'&&typeof r.routes==='string'&&Array.isArray(r.policy)&&r.policy.length===3&&r.policy.every(v=>typeof v==='boolean'));
  for(const k of ['damage','company','due','cover','compensation','family','medical','survivors','injured','months'])check(int(r[k]));
  check(r.due+r.company===r.damage&&r.company+r.survivors+r.injured===r.cover&&r.compensation+r.injured+r.survivors===r.family+r.medical);
  if(r.line){for(const k of ['line','dead','hurt','aboard','age','drop','after','fear'])check(int(r[k]));check(r.dead+r.hurt<=r.aboard&&typeof r.model==='string'&&typeof r.cause==='string'&&Number.isFinite(r.speed))}
 }
 function publish(s,story){if(s.market.bot!=null)return;const a=s.press.archive;a.unshift(story.section?story:prepare(s,story));if(a.length>100)a.length=100}
 function local(s,pid){return current(s).id===pid||s.stops.some(a=>a.pid===pid)||s.assets.some(a=>a.pid===pid)||s.holding.links.some(a=>a.pid===pid||a.to===pid)}
 function close(s){if(s.market.bot!=null||s.month>=Economy.END)return;
  const p=current(s);
  if(s.month%12===0){
   // Změna kamery nesmí umlčet krizi nebo válku ve vzdálené pobočce.
   const known=new Set(),places=new Set([...s.stops,...s.assets,...s.holding.links].flatMap(o=>[o.pid,o.to]).filter(Boolean));
   for(const id of places){if(id===p.id)continue;const q=Transport.place(id),y=Economy.year(s);
    if(!q?.pop||!(Valky.zone(y,q).level||Cykly.phase(y,q).loss>0))continue;
    for(const a of issue(s,q))if(!a.risk40&&a.urgent&&!known.has(a.headline)){known.add(a.headline);publish(s,a)}
   }
  }
  if(Economy.year(s)===1936&&s.month%12===0&&p.id!=='c25'&&local(s,'c25')){const a=issue(s,Transport.place('c25')).find(t=>t.tech39==='tv');if(a)publish(s,a)}
  if(s.month%12===0){const list=issue(s,p);for(const a of list.reverse())if(a.tag!=='Herní odhad'||s.month%60===0)publish(s,a);
   for(const [name,y] of history)if(y===Economy.year(s)&&name!==Chronicle.key(p)){const q=World.get(name);if(q&&local(s,q.id))for(const a of issue(s,q))if(a.tag==='Historie')publish(s,a)}
  }
  if(s.month%12===0){for(const m of Monuments.list)if(!m.estimate&&m.year===Economy.year(s)&&m.city!==Chronicle.key(p)){
   const q=World.get(m.city);if(q&&local(s,q.id))for(const a of issue(s,q))if(a.tag.startsWith("Městská"))publish(s,a);
  }}
  if(s.growth[p.id]&&s.month%12===6)publish(s,{pid:p.id,month:s.month,headline:'Obsluha přivádí obyvatele',tag:'Hra · tvůj holding',text:`Díky obsluze a výstavbě má město navíc ${s.growth[p.id].toLocaleString('cs-CZ')} obyvatel.`,action:-1});
 }
 function validate(s,check,int,list){Zakazky.validate(s,check,int,list);const a=s.press;check(a&&int(a.frequency,2)&&list(a.archive,100));a.pause??=1;check(int(a.pause,2));for(const x of a.archive){check(x&&int(x.month,s.month)&&Transport.place(x.pid)&&[-1,0,1,2,5,6,7].includes(x.action)&&(x.action!==6||int(x.firm,5))&&[x.headline,x.text,x.tag].every(t=>typeof t==='string'&&t.length<=600));check((x.context==null||typeof x.context==='string'&&x.context.length<1200)&&(x.read==null||typeof x.read==='boolean'));validateReport(x,check,int);if(!x.section){x.mine=x.action===7;x.section=x.mine||/Herní událost/.test(x.tag)?'Nehody':x.action===6?'Konkurence':x.tag.startsWith('Technika')?'Technika':'Hospodářství'}}}
 return {money,paragraph,filters,matches,arrival,title,style,get tech(){return catalogue()},issue,publish,focus,local,current,close,validate,init};
})();
