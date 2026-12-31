'use strict';
// Rok = jeden lednový herní mezník. Nikoli datum účinnosti. Klíče pramenů viz PREDANI TB-33.
globalThis.Dejiny=(()=>{
 const industry='plant power grid sugar mill dairy meat',net='rail road air sea',big=industry+' '+net+' store exchange';
 const events=[ // země, převod, návrat na trh (model), odvětví, zpráva, pramen, likvidní ekvivalent
 ['RU',1917,1992,'parcel','Dekret o půdě ruší soukromé vlastnictví půdy.','Decree_on_Land'],
 ['RU',1918,1992,industry+' rail sea','Sovětské Rusko přebírá velký průmysl a obchodní loďstvo.','War_communism'],
 ['FR',1938,2020,'rail','SNCF přebírá hlavní dráhy. Stát má 51 %, původní společnosti drží 49 %.','SNCF',.49],
 ['CS',1945,1990,'power grid','Československé dekrety zahrnují doly, energetiku a vybrané velké podniky.','100/1945'],
 ['PL',1944,1990,'large','Polská pozemková reforma se týká velkých pozemků.','Nationalization_in_Poland'],
 ['PL',1946,1990,industry,'Polský zákon převádí klíčový průmysl a větší provozy.','Nationalization_in_Poland'],
 ['DD',1946,1990,'plant power','Saské hlasování se týká vyvlastnění podniků válečných a nacistických zločinců, nikoli všech firem.','Sachsen'],
 ['YU',1946,1992,industry+' '+net,'Jugoslávie převádí velké podniky včetně dopravních.','YU46'],
 ['BG',1947,1991,industry,'Bulharsko znárodňuje soukromé průmyslové a těžební podniky.','Second_Dimitrov_Government'],
 ['CS',1948,1990,'plant sugar mill dairy meat store rail road air large','Po únoru se znárodnění rozšiřuje. Veřejné dráhy, pravidelné silniční a letecké podniky, velký obchod a průmysl. Zvlášť probíhá pozemková reforma.','311/1948'],
 ['HU',1948,1990,industry,'Maďarsko přebírá velké průmyslové závody.','HU48'],
 ['RO',1948,1991,industry+' '+net+' exchange','Rumunský zákon zahrnuje průmysl, dopravu i spoje.','Nationalization_in_Romania'],
 ['YU',1948,1992,'store','Druhá vlna rozšiřuje okruh dotčených jugoslávských podniků.','YU46'],
 ['GB',1948,1994,'rail','Hlavní britské dráhy přecházejí na stát. Majitelé dostávají státem zaručené cenné papíry.','Transport_Act_1947',1],
 ['GB',1948,1990,'power grid','Británie převádí elektrárenské podniky do veřejného sektoru.','Electricity_Act_1947',1],
 ['RO',1950,1991,'tenement flat','Dekret č. 92 se týká vybraných nemovitostí. Hra zahrnuje velké nájemní domy holdingu.','92/1950'],
 ['CN',1956,1979,industry+' store','V pevninské Číně vrcholí přeměna soukromých podniků na společné se státem.','Economic_history_of_China_(1949–present)'],
 ['CU',1960,2151,big,'Kuba znárodňuje mimo jiné americké podniky. Model počítá se zahraniční pobočkou.','United_States_embargo_against_Cuba']
 ].map(([code,year,open,kinds,text,ref,rate=0])=>({code,year,open,kinds:kinds.split(' '),text,ref,rate}));
 const names={CS:'Československo',PL:'Polsko',DD:'Sasko',GB:'Británie',FR:'Francie',YU:'Jugoslávie',RU:'Sovětské Rusko',CN:'Čína',CU:'Kuba',BG:'Bulharsko',RO:'Rumunsko',HU:'Maďarsko'};
 const facts={1949:'Vznikají Čínská lidová republika a NDR. Ve hře se mění podmínky investic, nikoli všechna vlastnická práva naráz.',1989:'Ve střední a východní Evropě se mění režimy. Ve hře od příštího roku slábnou překážky na hranicích.',1990:'Sjednocení Německa. Spojení přes bývalou hranici získává ve hře více zákazníků.',1991:'Rozpadá se SSSR, začíná rozpad Jugoslávie. Ve hře přechodně klesá přeshraniční poptávka. V Československu se otevírá cesta k restitucím.',1993:'Vzniká Evropská unie. Jednotný trh ve hře usnadňuje obchod mezi členy.',1999:'Euro se začíná používat bezhotovostně. Ve hře roste přeprava mezi prvními členy měnové unie.'};
 const active=s=>(!s.market.classic||s.hra33)&&s.safety.accidents;
 const code=o=>Cykly.country(o?.pid),home=b=>Cykly.country(World.get(Market.names[b.market.bot]?.[3]));
 const state=b=>b.market.bot!=null&&active(b)&&home(b)==='CS'&&Economy.year(b)>=1948&&Economy.year(b)<1990;
 function applies(e,o){return code(o)===e.code&&(e.kinds.includes(o.kind)||e.kinds.includes('large')&&o.kind==='parcel'&&Land.area(o)>500000)}
 function blocked(s,o){if(!o||!active(s)||state(s)&&code(o)===home(s))return false;
  const y=Economy.year(s),k=code(o);
  if(k==='CS'&&y>=1948&&y<1990||k==='DD'&&y>=1949&&y<1990||k==='CN'&&y>=1949&&y<1979&&o.kind==='rail'||k==='RU'&&y>=1918&&y<1992||k==='CU'&&y>=1960)return true;
  if(['PL','HU','BG','RO','YU'].includes(k)&&y>=1949&&y<(k==='YU'?1992:k==='RO'||k==='BG'?1991:1990)&&o.kind!=='house'&&o.kind!=='parcel')return true;
  return events.some(e=>y>=e.year&&y<e.open&&applies(e,o));
 }
 function refuse(s,r){const list=[r.asset,r.link,...r.stops||[]];if(r.link?.to)list.push({pid:r.link.to,kind:'exchange'});
  for(const e of r.edges||(r.edge?[r.edge]:[]))list.push(e.a,e.b);
  if(list.some(x=>blocked(s,x)))return 'V tomto místě teď soukromý podnik v oboru otevřít nelze. Zkus jiné město.';
 }
 const owns=(s,k)=>s.stops.some(a=>code(a)===k)||s.assets.some(a=>code(a)===k)||s.depot?.some(a=>code(a.park)===k);
 function news(s,p,put){const y=Economy.year(s),k=Cykly.country(p);
  for(const e of events)if(e.code===k||owns(s,e.code)){
   if(y===e.year-1||y===e.year-2&&e.code==='CS'&&e.year===1948)put('Hospodářství',`${names[e.code]} · riziko znárodnění ${e.year}`,(e.code==='CS'&&e.year===1948?'Po volbách 1946 se mění politická situace. ':'')+'Herní výhled: '+e.text+(active(s)?' Prodej ohrožený majetek nebo investuj jinde.':' Tvrdé zásahy jsou vypnuté.'),0);
   if(y===e.year)put('Hospodářství',names[e.code]+' · změna vlastnictví',e.text+(active(s)?' Hra: převod vybraného majetku.':' Ve hře bez odebrání.'),0);
   if(y===e.open&&events.find(x=>x.open===y&&x.code===e.code)===e)put('Hospodářství','Návrat na trh · '+names[e.code],'Herní pravidlo: znovu můžeš stavět v uvolněných oborech.',0);
  }
  if(facts[y])put('Hospodářství',({1949:'Čína a východní Německo',1989:'Proměna hranic',1990:'Sjednocení Německa',1991:'Změny států a restituce',1993:'Evropská unie a jednotný trh',1999:'Společná měna'})[y],facts[y],0);
 }
 function bulletin(s,pid,headline,text){Press.publish(s,{month:s.month,pid,headline,text,tag:'Hospodářství',action:0})}
 function transfer(s,e){const G=Transport,E=Economy,take=o=>applies(e,o),stops=new Set(s.stops.filter(take).map(a=>a.id));
  const edges=new Set(s.edges.filter(x=>stops.has(x.a)||stops.has(x.b)).map(x=>x.id));
  const lines=s.lines.filter(l=>(l.via||[l.a,l.b]).some(i=>stops.has(i))||l.edges.some(i=>edges.has(i)));
  const assets=s.assets.filter(take),depot=s.depot.filter(l=>take({...l.park,kind:E.fleet[l.vehicle][1]}));
  const links=s.holding.links.filter(l=>!Telecom.sat(l)&&Telecom.endpoints(s,l).some(o=>assets.includes(o)));
  const pid=assets[0]?.pid||G.stop(s,[...stops][0])?.pid||depot[0]?.park.pid;if(!pid)return;
  const before=E.value(s),damages=new Set();
  // Vůz mimo dotčenou zemi nenič s přeshraniční trasou.
  for(const l of [...lines])if(code(Depo.where(s,l))!==e.code&&!l.damage&&!l.transfer&&!Valky.held(s,l)){Depo.park(s,l);lines.splice(lines.indexOf(l),1)}
  const keep=(list,drop)=>list.filter(o=>{if(!drop(o))return true;if(o.damage)damages.add(o.damage);return false});
  s.lines=keep(s.lines,l=>lines.includes(l));s.depot=keep(s.depot,l=>depot.includes(l));s.edges=keep(s.edges,x=>edges.has(x.id));
  s.stops=keep(s.stops,a=>stops.has(a.id));s.assets=keep(s.assets,a=>assets.includes(a));s.holding.links=keep(s.holding.links,l=>links.includes(l));
  for(const id of stops){delete s.stocks['t'+id];delete s.industry['t'+id]}
  if(stops.has(s.port?.id))s.port=null;
  for(const a of [...s.lines,...s.stops,...s.edges,...s.assets,...s.holding.links])damages.delete(a.damage);
  s.safety.cases=s.safety.cases.filter(c=>!damages.has(c.num));
  const loss=Math.max(0,before-E.value(s)),paid=Math.round(loss*Math.max(e.rate,[.8,.25,.08,0][s.market.difficulty]));
  if(paid)E.book(s,'resale',paid);
  if(e.code==='CS'&&e.year===1948&&loss>paid)s.narok33=Math.round((loss-paid)*.25);
  G.settle(s);bulletin(s,pid,'Převod majetku · '+names[e.code],`Stanice: ${stops.size}, linky: ${lines.length}, nemovitosti: ${assets.length}. Herní náhrada včetně úlevy za obtížnost: ${Ceny.castka(paid,e.year)}. Majetek mimo zemi zůstává, spojení přes odebranou stanici končí.`);
 }
 function close(s){if(s.month%12||s.market.classic&&!s.hra33)return;const y=Economy.year(s);
  if(y===1991&&s.narok33){const n=s.narok33;delete s.narok33;Economy.book(s,'resale',n);bulletin(s,World.get('Praha').id,'Restituce · částečné vyrovnání','Modelová náhrada části hodnoty převzaté v roce 1948: '+Ceny.castka(n,y)+'. Můžeš znovu investovat.')}
  if(!active(s))return;
  if(s.market.bot===0&&y===1948)s.holding.name='Státní · '+Market.names[0][0];
  for(const e of events)if(y===e.year&&owns(s,e.code)){
   if(state(s)&&home(s)===e.code){s.holding.name='Státní · '+Market.names[s.market.bot][0];continue}
   transfer(s,e);
  }
  if(y===1990&&s.market.bot===0)s.holding.name=Market.names[0][0];
 }
 return {events,news,transfer,close,blocked,state,refuse};
})();
