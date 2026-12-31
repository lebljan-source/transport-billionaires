'use strict';
if(typeof module!=='undefined'&&module.exports){require('./landmarks');require('./dejiny');require('./cykly');require('./valky');require('./zakazky')}
globalThis.Press=(()=>{
 const regional={europe:'Evropský telegraf tratí',north:'Northern Track Gazette',latin:'Correo del Andén',pacific:'Southern Rail & Tide',west:'Karavanní obzor',east:'Východní kurýr cest',africa:'Meridian Transit Post'};
 const titles=new Map(Object.entries({'Praha':'Pražský posel','New York':'The New York Track Chronicle','Londýn':'London Junction Courier','Sydney':'Sydney Harbour Herald-Post','Tokio':'Tokijské listy cest'}));
 const title=p=>titles.get(Chronicle.key(p))||regional[Chronicle.region(p)];
 const style=y=>y<1925?'press':y<1960?'photo':y<2000?'colour':y<2050?'web':'signal';
 // Světový milník ≠ den místního zahájení dopravy. Nabídky odpovídají katalogu hry.
 const tech=[
 [1900,'Motorové omnibusy míří do ulic','Na trase ze Siegenu začal jezdit motorový autobus už roku 1895. Ve hře spoj dvě zastávky silnicí a vyprav omnibus.'],
 [1903,'Elektrický provoz na jihu Čech','Tábor a Bechyni spojuje elektrická dráha. Pro městské koleje už můžeš koupit elektrickou tramvaj.'],
 [1919,'Letecká pošta a cestující','Herní nabídka: spoj dvě letiště vrtulovým letadlem.'],
 [1935,'Na koleje přichází elektrický expres','Herní milník, nikoli první elektrická dráha. Porovnej kapacitu a náklady expresu s parním vlakem.'],
 [1952,'Proudová letadla v pravidelné dopravě','Z Londýna do Johannesburgu začala pravidelná proudová doprava. Porovnej čas cesty mezi vzdálenými letišti.'],
 [1956,'Náklad putuje v kontejnerech','Z Newarku do Houstonu vyplula loď s kontejnery. Na nákladní trase spoj přístavy kontejnerovou lodí.'],
 [1964,'Tokio a Ósaku spojuje rychlodráha','Na japonské trati začaly jezdit vysokorychlostní vlaky. Vyber vytíženou železniční linku a zvaž rychlovlak.'],
 [1965,'Spojení přes oceán z oběžné dráhy','Začala komerční družicová služba přes Atlantik. Objednej start u agentury, vlastní základnu nepotřebuješ.',5],
 [1984,'Televize přímo z družice','Herní odhad zavedení služby. Vyber město a objednej televizní družici pro domácnosti.',5],
 [1991,'Mobilní sítě GSM vstupují do provozu','Ve Finsku se rozbíhá komerční GSM. Postav stožár v dosahu elektrárny a rozvodů.',5],
 [1995,'Navigace GPS je plně provozní','Americký systém dosáhl plné provozní schopnosti. V herní síti může navigace zkrátit odbavení vlaků.',5],
 [2000,'Nové zázemí pro data','Herní nabídka: datové centrum potřebuje hustou zástavbu, elektrárnu a rozvody.',5],
 [2001,'Optika do domu','Herní odhad: propoj ústředny ve dvou velkých městech. Podél vlastní trati ušetříš.',5],
 [2017,'Raketový stupeň letí znovu','Z Floridy odstartoval s komerční družicí již použitý orbitální nosný stupeň. Ve hře tím klesá cena startu.',5],
 [2019,'Internet z nízké oběžné dráhy','Z Floridy odstartovala první velká série družic pro internetovou síť. Komerční družice pro internet lze ve hře nově objednat ke startu.',5],
 [2030,'Autobusy bez řidiče','Vyzkoušej ve městě autonomní elektrobus.'],[2070,'Vlaky v tubusu','Propoj dvě města a porovnej rychlost a cenu tubusu.'],[2120,'Vlastní starty do vesmíru','Přestav letiště na kosmodrom a zajisti zásobování pro levnější starty.',2]
 ];
 const history=[['Paříž',1900,'Světová výstava v Paříži','Město hostí světovou výstavu a otevírá první linku metra.'],['Praha',1922,'Vznik Velké Prahy','K Praze se připojily okolní obce.'],['New York',1929,'Propad na burze','Říjnový krach na newyorské burze provází počátek velké hospodářské krize.'],['New York',1935,'Stavební práce pokračují i v době krize','V New Yorku pokračuje během velké hospodářské krize výstavba komplexu v centru Manhattanu.'],['New York',1939,'Světová výstava v Queensu','New York hostí světovou výstavu.'],['Londýn',1948,'Návrat letních her','Londýn hostí první poválečné letní olympijské hry.'],['Tokio',1964,'Letní olympijské hry','Tokio hostí letní olympijské hry.'],['Sydney',2000,'Letní hry v Austrálii','Sydney hostí letní olympijské hry.'],['Londýn',2012,'Sport v londýnských ulicích','Londýn hostí letní olympijské hry.'],['New York',2020,'Město v době pandemie','V New Yorku omezila pandemie covidu veřejný život i cestování.'],['San Francisco',1906,'Zemětřesení a požáry','Zemětřesení a následné požáry poničily velkou část města.'],['Praha',2002,'Povodeň na Vltavě','Srpen přinesl zaplavení části města i stanic metra.']];
 const init=()=>({frequency:1,archive:[]}),focus=new WeakMap();
 function current(s){return [focus.get(s),Transport.place(s.stops[0]?.pid),Transport.place(s.assets[0]?.pid),Transport.place(s.holding.links[0]?.pid),World.get('Praha')].find(p=>p?.pop&&Economy.population(s,p))}
 function issue(s,p=current(s)){
  const y=Economy.year(s),city=Chronicle.key(p),articles=[];
  function put(tag,headline,text,action=0){articles.push({month:s.month,pid:p.id,tag:y>2026?'Scénář hry':tag,headline,text,action})}
  Dejiny.news(s,p,put);
  const news=Valky.report(s,p);if(news)put('Doprava',...news,-1);
  for(const [name,date,h,t] of history)if(name===city&&date===y)put('Historie',h,t);
  Cykly.news(s,p,put);
  for(const [year,h,t,action] of tech)if(year===y)put('Technika · tip pro hru',h,t,action??-1);
  for(const m of Monuments.active(p,y))if(m.year===y&&!m.estimate&&!/Transamerická|Baťův|Chrysler|Sears|Petronas|Bank|Eureka|Shanghai Tower|Taipei|Transamerica|CN Tower|Willis|Trump|Burj Khalifa/i.test(m.name))put('Městská kronika · herní mapa','Nová dominanta: '+m.name,'Od tohoto roku se stavba objevuje na mapě. Zkontroluj spojení do centra.');
  if(y===1973||y===1979)put('Svět · dějiny','Ropný šok mění ceny paliva',y===1973?'Ropné embargo zasáhlo mimo jiné USA. Ve hře porovnej provozní náklady vozidel.':'Revoluce v Íránu narušila dodávky ropy. Ve hře zkontroluj výdaje na provoz.',1);
  if(!articles.length||y%5===0){const pop=Economy.population(s,p),prev=Chronicle.population(p,Math.max(1900,y-5));
   put('Herní odhad',pop>prev?'Město roste. Kde chybí spojení?':pop<prev?'Město ztrácí obyvatele':'Městská doprava v číslech',`Počet obyvatel v modelu: ${pop.toLocaleString('cs-CZ')}. Porovnej spád zastávek a vytížení linek.`, -1)}
  return articles;
 }
 function publish(s,story){if(s.market.bot!=null)return;const a=s.press.archive;a.unshift(story);if(a.length>100)a.length=100}
 function local(s,pid){return current(s).id===pid||s.stops.some(a=>a.pid===pid)||s.assets.some(a=>a.pid===pid)||s.holding.links.some(a=>a.pid===pid||a.to===pid)}
 function close(s){if(s.market.bot!=null||s.month>=Economy.END)return;
  const p=current(s);
  if(s.month%12===0){const list=issue(s,p);for(const a of list.reverse())if(a.tag!=='Herní odhad'||s.month%60===0)publish(s,a);
   for(const [name,y] of history)if(y===Economy.year(s)&&name!==Chronicle.key(p)){const q=World.get(name);if(q&&local(s,q.id))for(const a of issue(s,q))if(a.tag==='Historie')publish(s,a)}
  }
  if(s.month%12===0){for(const m of Monuments.list)if(!m.estimate&&m.year===Economy.year(s)&&m.city!==Chronicle.key(p)){
   const q=World.get(m.city);if(q&&local(s,q.id))for(const a of issue(s,q))if(a.tag.startsWith("Městská"))publish(s,a);
  }}
  if(s.growth[p.id]&&s.month%12===6)publish(s,{pid:p.id,month:s.month,headline:'Obsluha přivádí obyvatele',tag:'Hra · tvůj holding',text:`Díky obsluze a výstavbě má město navíc ${s.growth[p.id].toLocaleString('cs-CZ')} obyvatel.`,action:-1});
 }
 function validate(s,check,int,list){Zakazky.validate(s,check,int,list);const a=s.press;check(a&&int(a.frequency,2)&&list(a.archive,100));for(const x of a.archive)check(x&&int(x.month,s.month)&&Transport.place(x.pid)&&[-1,0,1,2,5,6,7].includes(x.action)&&(x.action!==6||int(x.firm,5))&&[x.headline,x.text,x.tag].every(t=>typeof t==='string'&&t.length<=600))}
 return {title,style,tech,issue,publish,focus,local,current,close,validate,init};
})();
