'use strict';
// ISO je dnešní země. Kód pro staré hospodářské scénáře není politickou mapou.
if(typeof module!=='undefined'&&module.exports){require('./data/evropa');require('./data/hranice')}
globalThis.Evropa=(()=>{
 const byId=new Map(),grid=new Map(),large=[],timeline={
 c432:[1919,'Pressburg / Pozsony'],c481:[1949,'Zlín',1990,'Gottwaldov'],c59:[1914,'Petrohrad',1924,'Petrograd',1991,'Leningrad',Infinity,'Petrohrad'],
 g554234:[1946,'Královec / Königsberg'],g2940132:[1953,'Chemnitz',1990,'Karl-Marx-Stadt'],g3081368:[1945,'Breslau'],g3083829:[1945,'Stettin'],g3099434:[1945,'Danzig'],g702550:[1918,'Lemberg / Lwów',1939,'Lwów'],
 c316:[1932,'Nižnij Novgorod',1990,'Gorkij',Infinity,'Nižnij Novgorod'],c347:[1935,'Samara',1991,'Kujbyšev'],g480060:[1931,'Tver',1990,'Kalinin'],c372:[1926,'Jekatěrinoslav',2016,'Dněpropetrovsk'],c466:[1946,'Podgorica',1992,'Titograd'],c404:[1925,'Kristiania'],
 g3058268:[1948,'Šimonovany',1949,'Baťovany'],g3065617:[1948,'Falknov nad Ohří'],g724443:[1918,'Kassa',1938,'Košice',1945,'Kassa']};
 Object.assign(timeline,{
  g709717:[1924,'Juzovka',1929,'Stalin',1961,'Stalino'],g479123:[1924,'Simbirsk'],g542420:[1920,'Jekatěrinodar'],g482283:[1964,'Stavropol na Volze'],g548408:[1934,'Vjatka'],g687700:[1921,'Oleksandrivsk'],
  g701822:[1948,'Mariupol',1989,'Ždanov'],g702658:[1935,'Luhansk',1958,'Vorošilovgrad',1970,'Luhansk',1990,'Vorošilovgrad'],g3096472:[1922,'Kattowitz',1953,'Katowice',1956,'Stalinogród']
 });
 const created={Partizánske:1938,Vorkuta:1936,Gdynia:1926,'Havířov':1955,'Nowa Huta':1949,'Milton Keynes':1967,'Wolfsburg':1938,'Almere Stad':1976,'Lelystad':1967,'Eisenhüttenstadt':1950,'Dunaújváros':1951,'Nová Dubnica':1957};
 const named={'Havlíčkův Brod':[1945,'Německý Brod'],Jeseník:[1947,'Frývaldov'],Volgograd:[1925,'Caricyn',1961,'Stalingrad']};
 const start=p=>created[p.name]||1900;
 function name(p,y){const a=timeline[p.id];if(a)for(let i=0;i<a.length;i+=2)if(y<a[i])return a[i+1];return p.name}
 function attach(cities){
  for(const [id,n,lat,lon,pop,g,geo] of EU34.cities){let p;
   if(id[0]==='c')p=cities[+id.slice(1)];else{p={id,name:n,lat,lon,pop,kind:'město'};cities.push(p);
    const k=Math.floor(lat)*360+Math.floor(lon);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p);if(pop>=250000)large.push(p)}
   p.eu={g,geo,n,pop,k:g.slice(0,2)};byId.set(id,p);if(named[n])timeline[id]=named[n];
   // Dvojjazyčný štítek, nikoli odhad úředního přejmenování.
   const alias=EU34.alias[id];
   if(alias&&!timeline[id]&&start(p)===1900&&['CZ','SK'].includes(p.eu.k))timeline[id]=[1918,p.name+' / '+alias];
  }
 }
 function nearby(v,r){const res=[],dy=r/110,dx=dy/Math.max(.15,Math.cos(v.lat*Math.PI/180));
  for(let y=Math.floor(v.lat-dy);y<=v.lat+dy;y++)for(let x=Math.floor(v.lon-dx);x<=v.lon+dx;x++){let q=grid.get(y*360+x);if(q)res.push(...q)}return res}
 function state(p,y){if(!p?.eu)return '';const {k,g}=p.eu,id=p.id,[a,b,c]=HR34[id]||[k,k,k];
  if(k==='CZ'||k==='SK'){
   if(k==='CZ'){
    if(p.name==='Hlučín'&&y<1920)return 'DE';
    if(['Český Těšín','Třinec','Bohumín','Karviná','Orlová'].includes(p.name)&&y>=1938&&y<1945)return y===1938?'PL':'DE';
   }
   if(y<1918)return 'AH';if(y>=1993)return k;
   if(y>=1938&&y<1945){if(k==='SK'&&['Košice','Komárno','Nové Zámky','Levice','Lučenec','Rožňava','Rimavská Sobota','Dunajská Streda','Šaľa','Šamorín','Kolárovo'].includes(p.name))return 'HU';
    if(k==='CZ'&&['Liberec','Ústí nad Labem','Cheb','Most','Karlovy Vary','Opava','Teplice','Děčín','Znojmo','Chomutov','Jablonec nad Nisou','Šumperk','Jeseník','Krnov','Břeclav','Mariánské Lázně','Sokolov','Česká Lípa','Litoměřice','Žatec', 'Aš', 'Hlučín', 'Nový Jičín', 'Litvínov', 'Varnsdorf', 'Trutnov', 'Jirkov', 'Kadaň', 'Ostrov', 'Bruntál', 'Bílina', 'Tachov', 'Klášterec nad Ohří', 'Šternberk', 'Zábřeh', 'Krupka', 'Český Krumlov', 'Chodov', 'Vrchlabí', 'Nový Bor', 'Uničov', 'Rumburk', 'Svitavy'].includes(p.name))return 'DE';
    if(y>=1939)return k==='SK'?'SK':'PR'}return 'CS'}
  if(k==='AT')return y<1918?'AH':y>=1938&&y<1945?'DE':k;
  if(k==='IE')return y<1922?'GB':k;
  if(k==='IS')return y<1918?'DK':k;
  if(k==='NO'&&y<1905)return 'SN';if(k==='FI'&&y<1917)return 'RE';
  if(k==='TR')return y<1923?'OT':k;
  if(k==='DE')return id==='c93'&&y>=1949&&y<1990?'BL':c==='DD'&&y>=1949&&y<1990?'DD':k;
  if(id==='g3096472'&&y<1922)return 'DE';
  if(k==='PL')return y<1918?a:b==='DA'&&y>=1920&&y<1939?'DA':y<1945&&(b==='DE'||b==='DA'||y>=1939)?'DE':k;
  if(k==='RU'&&g==='RU.23')return y<1945?'DE':y<1991?'SU':'RU';
  if(['LT','LV','EE'].includes(k))return y<1918?a:y<1940?(id==='c426'&&y>=1920&&y<1939?'PL':k):y<1991?'SU':k;
  if(['RU','KZ','UA','MD','BY'].includes(k)){
   if(y<1917)return k==='MD'?'RE':a==='AH'?'AH':'RE';if(y>=1991)return k;
   if(b==='RO'&&y<1940)return 'RO';if(b==='PL'&&y<1939)return 'PL';if(b==='CS'&&y<1945)return y<1939?'CS':'HU';if(b==='FI'&&y<1940)return 'FI';return y<1922?k:'SU'}
  if(['SI','HR','RS','BA','ME','MK','XK'].includes(k)){
   if(y<1918)return id==='c360'?'RS':['SI','HR','BA'].includes(k)?'AH':k==='MK'||k==='XK'?y<1912?'OT':'RS':a;
   if(b==='IT'&&y<1945)return 'IT';return y<({SI:1991,HR:1991,MK:1991,BA:1992,RS:2003,ME:2003,XK:2003}[k])?'YU':y<2006&&['ME','RS','XK'].includes(k)?'SMN':k==='XK'&&y<2008?'RS':k}
  if(k==='HU'&&y<1918)return 'AH';if(k==='AL'&&y<1912)return 'OT';if(k==='RO'&&y<1918&&a==='AH')return 'AH';
  if(k==='FR'&&a==='DE'&&y<1918)return 'DE';if(k==='IT'&&a==='AH'&&y<1918)return 'AH';
  if(k==='MT'&&y<1964||k==='CY'&&y<1960)return 'GB';return k;
 }
 const labels={AH:'Rakousko-Uhersko',RE:'Ruské impérium',OT:'Osmanská říše',CS:'Československo',PR:'Protektorát Čechy a Morava',SU:'Sovětský svaz',DD:'NDR',DA:'Svobodné město Gdaňsk',BL:'Rozdělený Berlín',SN:'Švédsko-norská unie',YU:'Jugoslávie',SMN:'Srbsko a Černá Hora',XK:'Kosovo'};
 const display=new Intl.DisplayNames(['cs'],{type:'region'}),country=(p,y)=>{const k=state(p,y);return labels[k]||(k?display.of(k):'')};
 const kraje=['Jihomoravský kraj','Jihočeský kraj','Kraj Vysočina','Karlovarský kraj','Královéhradecký kraj','Liberecký kraj','Olomoucký kraj','Moravskoslezský kraj','Pardubický kraj','Plzeňský kraj','Středočeský kraj','Ústecký kraj','Zlínský kraj'];
 const area=p=>p.eu.k==='SK'?EU34.regions[p.eu.g].replace(' Region',''):p.eu.k==='CZ'?kraje[Number(p.eu.g.slice(3))-78]||'Praha':EU34.regions[p.eu.g]||p.eu.k;
 function events(p){
  const traction={kun:'koňky',para:'parní tramvaje',el:'elektrické tramvaje',trol:'trolejbusů'};
  const marks=[],stock=[],houses=[],count=n=>n.toLocaleString('cs-CZ');
  const entry=(y,t,s)=>marks.push([y,t,s]);
  if(p.id==='c19')entry(1889,'Světová výstava','Dějiny Paříže');
  if(p.id==='c287')entry(1937,'Otevření letiště v Ruzyni','Letiště Praha');
  if(p.id==='c287')entry(1875,'Rozjezd koňky','Tramvaje v Praze');
  if(p.id==='c446'){entry(1828,'Založení železáren ve Vítkovicích','Ostrava');entry(1901,'Elektrická tramvaj','Tramvaje v Ostravě')}
  if(start(p)>1900)entry(start(p),'Počátek nového města v atlasu',p.eu.n+' · historie');
  for(const [y,t,m] of EU34.events[p.id]||[]){
   const mode=traction[t.replace(/X$/,'')];
   if(mode&&!marks.some(v=>v[0]===y))entry(y,(t.endsWith('X')?'Konec provozu ':'Začátek provozu ')+mode,t.startsWith('trol')?'Přehled trolejbusových sítí':'Přehled tramvajových sítí');
   if(t==='domy')houses.push([y,m]);
   if(t==='domy')stock.push([y,'Zástavba: '+count(m)+' domů','ČSÚ · soupis domů, hranice obce 2015']);
   if(t==='rail')marks.unshift([y,'Stanice v provozu: '+m.replaceAll('_',' ').replace(' (nádraží)',''),'Česká Wikipedie · heslo stanice']);
   if(t==='metro')entry(y,'Zahájení provozu metra','Přehled systémů metra');
   if(t==='tram')entry(y,p.id==='c287'?'První elektrická tramvaj':'Zahájení provozu tramvajové sítě','Přehled tramvají a lehkých drah');
   if(t==='zmínka'||t==='práva')entry(y,t==='zmínka'?'První písemná zmínka':'Městská práva','Slovenský přehled měst')
  }
  const [src,values]=EU34.series[p.id]||['',{}];
  if(src.startsWith('U')){const a=Object.entries(values);for(const [y,v] of a.filter((v,j)=>!j||j===Math.floor(a.length/2)||j===a.length-1))stock.push([+y,'Městská oblast: asi '+count(Math.round(v/100)*100)+' lidí','OSN · odhad WUP '+src.slice(1)])}
  if(src==='S')for(const [y,v] of Object.entries(values))stock.push([+y,'Počet obyvatel: '+count(v),'Slovenský přehled měst']);
  if(p.eu.k==='CZ'){
   // Události v území dnešní obce, nikoli datum vzniku samostatné radnice.
   const changes=[1938,1939,1945,1920,1918,1993];
   for(const y of changes)if(y>start(p)&&state(p,y)!==state(p,y-1))
    entry(y,'Správa území: '+country(p,y-1)+' → '+country(p,y),y===1938?'Seznam obcí a okresů 1938 · ČSR':'Dějiny českých zemí · viz prameny atlasu');
   const growth=houses.slice(1).map(([y,v],i)=>[y,houses[i][0],houses[i][1],v])
    .filter(([y,t])=>t>=start(p)).sort((a,b)=>Math.abs(b[3]-b[2])-Math.abs(a[3]-a[2]))[0];
   if(growth){const [y,t,u,v]=growth;marks.splice(Math.min(marks.length,2),0,[y,`Změna zástavby od roku ${t}: ${count(u)} → ${count(v)} domů`,'ČSÚ · největší změna mezi vybranými soupisy, hranice 2015'])}
  }
  return marks.concat(stock).slice(0,6).sort((a,b)=>a[0]-b[0])
 }
 function series(p,prior){
  const from=start(p),[src,values]=EU34.series[p.id]||['',{}],base=EU34.countries[p.eu.k],point=new Map(),data=[];
  const source=src==='C'?'ČSÚ · sčítání':src==='S'?'Slovenský přehled':src?'OSN · odhad městské oblasti':'model';
  for(const [t,n] of Object.entries(values))if(+t>=from)point.set(+t,{year:+t,pop:n,estimate:src[0]==='U',source});
  const last=[...point.values()].at(-1),now=src[0]==='U'&&last?.year===2025?last.pop:p.eu.pop;
  point.set(2026,{year:2026,pop:now,source:src==='C'?'ČR · přehled 2026':'odhad podle atlasu',estimate:src!=='C'});
  const first=[...point.values()][0],ratio=y=>{const j=Math.min(12,Math.floor((y-1900)/10));return y>=2026?1:((base[j]||10000)/10000*.55+[.32,.39,.42,.51,.54,.51,.63,.76,.88,.95,.96,.98,1][j]*.45)};
  if(from>1900&&!point.has(from))point.set(from,{year:from,pop:Math.min(first.pop,Math.round(first.pop/(1+(first.year-from)*.26))),estimate:true,source:'počátek · odhad'});
  for(let year=1900;year<=2150;year+=10){if(point.has(year))continue;
   let pop;if(year<from)pop=0;else if(year>2026)pop=now*(1+Math.log1p((year-2026)/85)*.65);
   else if(year<first.year&&from===1900)pop=prior?.[(year-1900)/10]*1000||first.pop*ratio(year)/ratio(first.year);else continue;
   point.set(year,{year,pop:Math.round(pop),estimate:true,scenario:year>2026,source:year>2026?'scénář':'model'})}
  const a=[...point.values()].sort((u,v)=>u.year-v.year);
  for(let year=1900;year<=2150;year+=10)if(!point.has(year)){const i=a.findIndex(v=>v.year>year),l=a[i-1],r=a[i];data.push({year,pop:Math.round(l.pop+(r.pop-l.pop)*(year-l.year)/(r.year-l.year)),estimate:true,source:'interpolace'})}
  return a.concat(data).sort((u,v)=>u.year-v.year)
 }
 return {events,byId,attach,nearby,large,state,country,area,series,timeline,start,name};
})();
