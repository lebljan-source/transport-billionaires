'use strict';
// Rok události a pramen nejsou rokem dostupnosti modelu v obchodě.
globalThis.Technika=(()=>{
 const facts={
 train:[1825,'Stockton–Darlington: otevřena železnice s parní trakcí','National Railway Museum, Locomotion No. 1'],
 bus:[1895,'Siegen–Netphen–Deuz: vyjel motorový omnibus','Mercedes-Benz Classic, The first motorised bus'],
 truck:[1896,'Cannstatt: Daimler vyrobil motorový nákladní vůz pro Anglii','Mercedes-Benz Classic, The first truck'],
 tram:[1881,'Lichterfelde u Berlína: začala jezdit elektrická tramvaj','Siemens Historical Institute, The first electric streetcar'],
 ship:[1807,'New York–Albany: parník Roberta Fultona zahájil dopravu','Britannica, Clermont'],
 tanker:[1886,'Británie: na vodu šel oceánský tanker Glückauf','Britannica, Tanker'],
 plane:[1914,'St. Petersburg–Tampa na Floridě: pravidelná placená letecká linka','Smithsonian, The First Scheduled Airlines'],
 diesel:[1924,'Leningrad: na koleje se dostala diesel-elektrická lokomotiva Šč-el-1','Russian Railway Museum, Shch-EL-1'],
 motor:[1928,'Československo: do provozu přišly motorové vozy řady M 120.3','Atlas lokomotiv, M 120.3'],
 trolley:[1882,'Berlín: zkoušky silničního vozu Elektromote napájeného trolejí','Siemens, Elektromote'],
 electric:[1879,'Berlín: Siemens předvedl elektrickou lokomotivu. Tábor a Bechyni spojila elektrická dráha v roce 1903','Siemens Historical Institute, Electric railway; ČD, Bechyňka'],
 jet:[1952,'Londýn–Johannesburg: Comet zahájil pravidelné lety','Royal Air Force Museum, de Havilland Comet'],
 container:[1956,'Z Newarku do Houstonu vezl Ideal X kontejnery. Náklad nemusí z lodi na vůz po bednách','Port Authority of NY & NJ, Ideal X'],
 fast:[1964,'Tokio–Ósaka: otevřena trať Tókaidó šinkansen','JR Central, History'],
 mag:[1984,'Letiště Birmingham: cestující se svezli na magnetickém polštáři','Birmingham Airport, History'],
 maglev:[2004,'Šanghaj: pravidelná komerční doprava magnetickým vlakem na letiště Pudong','Britannica, Maglev'],
 battery:[2017,'Šen-čen dokončil přechod městských autobusů na elektřinu. Bateriové elektromobily vozily lidi už v 19. století','World Bank, Electrification of Public Transport in Shenzhen; US DOE, History of the Electric Car'],
 power:[1882,'New York: stanice Pearl Street začala zásobovat okolní domy proudem','IEEE Milestones, Pearl Street Station'],
 telegraph:[1844,'Washington–Baltimore: Morse poslal slavnou telegrafní zprávu','Library of Congress, What Hath God Wrought?'],
 phone:[1876,'Boston: Bell přenesl po telefonu srozumitelnou větu','Library of Congress, Bell laboratory notebook, March 10'],
 exchange:[1878,'New Haven: otevřena komerční telefonní ústředna','Connecticut History, First Commercial Telephone Exchange'],
 radio:[1920,'Pittsburgh: stanice KDKA ohlásila výsledky voleb','Britannica, KDKA'],
 tv:[1936,'Londýn: BBC spustila pravidelné televizní vysílání z Alexandra Palace','BBC History, Television Service'],
 ocean:[1956,'Skotsko–Newfoundland: kabel TAT-1 spojil telefonem břehy Atlantiku','IEEE Milestones, TAT-1'],
 mobile:[1991,'Finsko: síť GSM přenesla první oficiální hovor','Nokia, First GSM call'],
 dataCentre:[1989,'CERN u Ženevy: Tim Berners-Lee navrhl web, nikoli celý internet','CERN, The birth of the Web'],
 fiber:[1970,'Corning v USA: vzniklo optické vlákno s nízkým útlumem','IEEE Milestones, Low-Loss Optical Fiber'],
 relay:[1965,'Nad Atlantikem zahájila komerční spojení družice Early Bird','Intelsat, Early Bird'],
 broadcast:[1984,'Japonsko: start televizní družice Yuri 2a','JAXA, BS-2a'],
 gps:[1995,'USA vyhlásily plnou provozní schopnost GPS','GPS SPS Performance Standard 2020, příloha C'],
 reuse:[2017,'Florida: opakovaně použitý první stupeň vynesl SES-10','SES, SES-10 launch'],
 broadband:[2019,'Florida: odstartovala první velká série 60 družic Starlink','Space.com, First 60 Starlink satellites'],
 reservations:[1964,'USA: systém SABRE propojil rezervace American Airlines. Počítače zrychlily hledání volných míst','IBM History, SABRE'],
 internet:[1983,'USA: ARPANET přešel na TCP/IP','Internet Society, A Brief History of the Internet'],
 hydrogen:[2023,'Norsko: trajekt Hydra začal používat kapalný vodík','Norled, MF Hydra']
 };
 // Jedno vydání pro společný trh, u věží místní pravidlo TB-7.
 function list(s,p,y){const E=Economy,T=Telecom,now=E.year(s),out=[];
  function add(id,year,title,target,story,fact=id){if(y!=null?year!==y:year>now)return;
   const f=facts[fact],history=f?`${f[0]} · ${f[1]}. Pramen: ${f[2]}.`:'',future=year>2026;
   const context=[history,`${future?'Představa, nikoli předpověď':'Herní zjednodušení'}: ${year} ${id==='tv'?'v místě vydání (Londýn od 1936, jinde 1950)':id==='tower'?'v tomto regionu':'pro všechny regiony'}. Částky ve stálých Kč roku 1900; dostupnost není datum světové premiéry.`].filter(Boolean).join('\n\n');
   out.push({id,year,title,target,context,text:typeof story==='function'?story():story});
  }
  for(const [k,[name,kind]] of Object.entries(E.fleet)){
   const start=E.since[k],large=Sizes.spec(k,'L').year;
   for(const date of new Set([start,large])){
    const id=k+(date!==start?'-L':'');
    add(id,date,(k==='electric'?'Elektrická lokomotiva · ':k==='battery'?'Elektromobily a elektrobusy · ':'')+name+(date!==start?' · velká verze':''),'buy:'+k,()=>{
     const x=Sizes.spec(k,date===start?'M':'L'),l=sample(s,x),fuel=Obsluha.fuel(s,l);
     const examples=Sizes.list({...s,month:(date-1900)*12},k).map(v=>`${v.size}: ${v.capacity} / ${v.speed} / ${v.price}`).join(' · ');
     return `${k==='electric'?'Nejdřív natáhni trolej za '+Zazemi.rate+' Kč/km. Elektrický expres má proti základu o 22 % levnější provoz.':k==='auto'?'Autonomní řízení nahrazuje řidiče.':k==='rocket'?'Potřebuješ zásobený kosmodrom.':k==='hydrogen'?'Vodíkový pohon mění účet za palivo.':'Na krátké lince zvaž menší stroj. Větší potřebuje dost zákazníků nebo nákladu.'}\n\nKapacita / km/h / cena v Kč při uvedení:\n${examples}.\n\nPohon: ${fuel.name}. Modelový provoz ${x.size} na 100 km mezi městy: ${E.running(s,l)} Kč/měs. v podmínkách vydání. Skutečná částka závisí na trase a stáří.`;
    },k);
    if(date===start&&date===y){const n=s.lines.filter(l=>successor(s,l,k)).length;if(n)add('old-'+k,date,'Váš vozový park zastarává · '+name,'renew:'+k,`Počet starších strojů stejné rodiny na linkách: ${n}. Prohlédni si nabídku za ${Sizes.spec(k,'M').price} Kč ve velikosti M. Při výměně odečteme výkup; trolej, náklad a délka nástupiště mohou výměnu omezit.`,k)}
   }
  }
  for(const [k,[name,date,cost,cap,life]] of Object.entries(T.tech))add(k,T.sites[k]?Realty.since(k,p):date,name,T.orbit[k]?'orbit:'+k:'build:'+k,()=>{
   const price=T.orbit[k]?`Start za ${T.launchPrice(s,k)} Kč. Vlastní kosmodrom není nutný`:T.wires[k]?`Meziměstské vedení: ${k==='fiber'?550000:2400} Kč + ${cost} Kč/km před slevou. Využij vlastní koridor`: `Stavba za ${cost} Kč. Prověř pokrytí v okolí`;
   return `${price}. Jmenovitá kapacita ${cap}, životnost ${life} let. Vyber místo se zákazníky a počítej i s obnovou zařízení.`;
  });
  for(const [k,t] of Object.entries(Realty.types))if(!T.tech[k])add(k,Realty.since(k,p),(k==='power'?'Elektřina a elektrifikace měst · ':'')+t.name,'build:'+k,`${k==='power'||k==='grid'?'Připoj čtvrť přes rozvody k elektrárně. Výkon potřebují také moderní sítě.':k==='parcel'?'Cena se mění podle místní poptávky.':'Než začneš stavět, porovnej volné pozemky a spojení se stanicí.'} Základ ${t.price} Kč bez půdy. Doba stavby v měsících: ${t.months}.`,k==='grid'?'power':k);
  for(const [k,[name,n]] of Object.entries(Transport.stopTypes))add('stop-'+k,1900,name+' · '+Zazemi.names[k],'build:'+(({road:'busStop',rail:'station'})[k]||k),`Za ${n} Kč před výkupem získáš základní stanici i místo na halu. Kapacita ${Stanice.cap({kind:k})}, tři stupně. Rozšíření za ${Sizes.requirements[k][1]} Kč umožní obsloužit více spojů.`);
  for(const [k,t,n] of [['road','Silnice',1900],['rail','Koleje',4400]])add('route-'+k,1900,t+' · mosty a tunely','build:'+k,`Místní úsek: ${n} Kč/km před výkupem. K délce přičti dvojnásobek délky mostů a 3,2násobek tunelů. Kratší cesta nemusí být levnější.`);
  for(const date of [1900,1923,1955,1995])add('ad'+date,date,'Reklama · '+Reklama.media(date),'ads',()=>`Místní kampaň na jeden měsíc v místě vydání stojí ${Reklama.quote(s,p.id,0,1).cost} Kč. Porovnej volná místa před nákupem. Změna média sama nemění sazbu.`);
  for(const date of [1930,1960,1990,2020,2070])add('block'+date,date,'Přesnější zabezpečení tratí · '+date,'lines','Každá kolej automaticky získá prostor pro 1 vlak navíc bez investice. Druhá kolej násobí kapacitu dvěma a stojí 800 Kč + 110 Kč/km, zaokrouhleno nahoru.');
  for(const date of [1900,1920,1970,2050]){const [t,n]=Farms.tech(date);add('farm'+date,date,t,'build:parcel',`Zemědělský výkon má nyní koeficient ${n} proti počátku hry. Zkontroluj velikost polí a zda úrodu stihneš odvézt. Změna je automatická.`)}
  for(const [id,date,title,target,text,f] of [
   ['bechynka',1903,'Elektrický provoz na jihu Čech','buy:tram','Na městských kolejích zkus tramvaj. Základní vůz pojme 40 osob. Samostatnou trolej pro tramvaje neplatíš.','electric'],
   ['wire',1935,'Elektrifikace tratí','lines',`Zaplatíš ${Zazemi.rate} Kč/km jen za dosud nevybavené úseky. Dráty sdílejí všechny spoje; lokomotiva bez nich nevyjede.`,'electric'],
   ['highspeed',1964,'Rychlotrať','build:fast','Parní vlak sem nesmí. Zvaž rychlovlak s rychlostí 210 km/h ve velikosti M.','fast'],
   ['reservations',1964,'Počítače a rezervace','buy:jet','Rezervace nejsou samostatná placená funkce. Sleduj využití linek a uprav oddíly; proudové letadlo M má 68 míst.'],
   ['internet',1983,'Počítačové sítě: cesta k internetu','build:trunk','Samotný protokol nekupuješ. Propoj ústředny dálkovým kabelem od 112 Kč/km plus pevná část.'],
   ['reuse',2017,'Nosič letí podruhé','orbit:relay','Základní ceny družicových startů klesají o 32 %. Zásobený kosmodrom v budoucnu ušetří dalších 28 % ze zlevněné ceny.'],
   ['robots',2040,'Robotizace překladišť a dep','robots',`Automatické třídění a údržba za ${Zazemi.robotPrice} Kč sníží provoz vozidel o 15 % a zvýší spolehlivost o 3 body, nanejvýš na 99 %. Nezlevní stavby.`],
   ['fleet2070',2070,'Automatizovaná plavba','fleet:sea','Námořní provoz má nově koeficient 0,65. Úspora 35 % platí i pro dříve pořízené lodě, nezávisle na investici do dep.'],
   ['space',2120,'Vlastní starty do vesmíru','space',`Přestav letiště za ${E.launchCost} Kč. Dodej 100 oceli, 100 paliva a 250 cestujících nejméně ze dvou světadílů.`],
   ['end',2150,'Poslední ročník: k oběžné dráze','buy:rocket','Další druhy pohonu hra nepředpokládá. Porovnej raketoplán M za 4500000 Kč s modernizací existujících linek.']])add(id,date,title,target,text,f);
  return out.sort((a,b)=>b.year-a.year);
 }
 function sample(s,x){const cargo=Economy.classes[x.id]==='goods'?'obilí':Economy.classes[x.id]==='post'?Transport.mail:Transport.people;
  return Sizes.setup({vehicle:x.id,cargo,born:s.month,external:true,km:100,a:s.stops[0]?.id,b:s.stops[1]?.id},{km:100,fee:0},x)}
 function successor(s,l,k){const E=Economy;return E.family[l.vehicle]===E.family[k]&&E.since[l.vehicle]<E.since[k]&&(!E.classes[k]||E.classes[k]==='public'&&Demand.human(l.cargo)||E.classes[k]==='goods'&&!Demand.human(l.cargo)||E.classes[k]==='post'&&l.cargo===Transport.mail)}
 function article(s,p,t){return {month:(t.year-1900)*12,pid:p.id,tag:t.year>2026?'Scénář hry':'Technika · tip pro hru',headline:t.title,text:t.text,context:t.context,tech39:t.id,action:t.target.startsWith('orbit:')?5:-1,section:'Technika'}}
 return {list,article,sample,facts,successor};
})();
