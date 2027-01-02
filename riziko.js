'use strict';
// TB-40. Stálé obchodní oblasti (nepřepisovat klíče vlastnictví při změně hranic).
globalThis.Riziko=(()=>{
 const groups={IN:'3 5 7 34 36 40 41 47 57 76 105 119 133 151 178 215 221 227 233 242 251 253 261 288 291 299 301 304 309 311 313 322 323 329 333 345 346 352 361 370 376 442 s21',BR:'4 13 44 75 78 84 86 89 109 128 177 194 216 330 335 363 378 382 s9 s30',AR:'9 271 332 s19',AU:'58 69 206 250 343 441 s6 s8 s29',CA:'49 82 162 342 353 369 427 493 s14 s24',MX:'2 68 80 171 248 260 344',EG:'12 70',NG:'21 106 136 245 276 334 384 s15',ZA:'92 101 131 302 383 431 s32',KR:'20 90 143 264 278',VN:'48 66 197',ID:'22 124 158 184 218 290 321',PK:'11 38 252 254 269 307 408',PH:'16 285',MY:'147 274',SG:'50',TH:'37',TW:'35 129 135',BD:'8 60 247',SA:'64 112 294 390 s13',IR:'27 149 238 283 324',CO:'29 97 166 212',VE:'115 188 213',EC:'146 225',NZ:'296 436',TR:'79 141 259 312',MA:'103 224 391',CM:'202 239',IQ:'52 305',CD:'28 298 310',MM:'73 308 395',BO:'185 244 456',LY:'172 337',SY:'130 150',AE:'295 422',SD:'56 157',AO:'51 359',CI:'77 460',DO:'179 249'};
 const ids=new Map();for(const [k,v] of Object.entries(groups))for(const n of v.split(' '))ids.set(n.startsWith('s')?n:'c'+n,k);
 const code=p=>ids.get(p.id)||Cykly.country(p)||p.id;
 const names={CS:'Československo',US:'USA',DD:'Východní Německo',SU:'Sovětský prostor',YU:'Jugoslávie',RU:'Rusko',GB:'Británie'},intl=new Intl.DisplayNames('cs',{type:'region'});
 const name=k=>names[k]||(/^[A-Z]{2}$/.test(k)?intl.of(k):Transport.place(k)?.name||k);
 // Klíče pramenů jako v TB-33. Vodítka jsou kontext, ne dobové předpovědi.
 const wars=[['Balkánské spory a závody ve zbrojení','Balkan_Wars'],['Politické spory za druhé republiky','Second_Spanish_Republic'],['Zbrojení a změny v Porýní','Remilitarization_of_the_Rhineland'],['Rozdělení Koreje podél 38. rovnoběžky','Division_of_Korea'],['Boje v Indočíně komplikují obchod','First_Indochina_War'],['Spory o britskou přítomnost u průplavu','Suez_Crisis'],['Náklady války Íránu s Irákem zatěžují rozpočty','Iran–Iraq_War']];
 const hints={1923:'Marka po válce ztrácí hodnotu',1946:'Válečné financování oslabuje pengő',1973:'Stoupá závislost na dovozu ropy',1979:'Dodávky závisejí na vývoji v Íránu',1997:'Banky spoléhají na krátkodobé zahraniční úvěry',2008:'Přibývá rizikových hypoték',2009:'Napětí na americkém trhu bydlení',2020:'Po SARS a MERS trvá riziko výpadku cestování'};
 const events=[...Valky.calendar.map((w,i)=>({...w,title:w.name,hint:wars[i][0],ref:wars[i][1],match:p=>Valky.area(w,p)===2})),
 ...Cykly.cycles.filter(c=>c.loss>0).map(c=>({...c,hint:hints[c.start]||'Burzovní spekulace a nákupy akcií na úvěr',match:p=>Cykly.phase(c.start,p).title===c.title})),
 ...Dejiny.events.map(e=>({...e,start:e.year,end:e.year,title:'znárodnění',hint:e.code==='GB'?'Diskuse o veřejném vlastnictví po volbách 1945':e.code==='FR'?'Zadlužení francouzských drah':e.code==='CN'?'První pětiletý plán':e.code==='CU'?'Politické nepokoje na Kubě':e.code==='RU'?'Válka a spory o půdu':e.code==='RO'&&e.year===1950?'První převody průmyslu':'Válka mění úlohu státu v hospodářství',match:p=>Cykly.country(p)===e.code}))];
 const delay=e=>e.code&&e.start===1948?24:36;
 const labels=['klidno','napětí','hrozí','krize'];
 const lead=(s,e)=>12*(e.start-1900)-s.month;
 function signal(s,e){const m=lead(s,e);if(m>delay(e)||Economy.year(s)>e.end)return 0;return m<=0?3:m<=12?2:1}
 function detail(s,e){const m=lead(s,e),vague=s.market.difficulty===3&&m>12;
  if(m<=0)return e.text||e.title;
  if(e.code==='CS'&&e.year===1948)return m>12?'Po dekretech z roku 1945 přichází volební rok.':'Po volbách 1946 roste vliv zastánců dalších převodů.';
  if(e.start===1939&&m<=3)return 'Po mnichovské dohodě se mění hranice a dopravní trasy.';
  return e.hint+'.'+(vague?' Výsledek není jistý.':'');
 }
 function at(s,p){let level=0,reason='Bez hlášeného ohrožení',event,urgent=false;
  if(s.safety.accidents)for(const e of events){const l=signal(s,e);if(!l||l<level||!e.match(p)||l===level&&lead(s,e)>=lead(s,event))continue;
   level=l;event=e;urgent=l===2&&lead(s,e)<=3;reason=s.market.difficulty===3&&l===1?detail(s,e):e.title+' '+e.start;
  }
  if(!level&&s.safety.accidents&&Dejiny.blocked(s,{kind:'road',pid:p.id})){level=3;reason='Trh soukromé dopravy je uzavřen'}
  if(!level&&falseAlarm(s,p)){level=1;reason='Nejistota na finančních trzích'}
  return {level,urgent,reason,label:labels[level],event};
 }
 function falseAlarm(s,p){return s.safety.accidents&&s.market.difficulty===3&&[1962,1987].includes(Economy.year(s))&&code(p)==='US'}
 const ports=['New York','Buenos Aires','Zürich','Stockholm','São Paulo','Bombaj','Lagos','Sydney','Tokio','Toronto','Nairobi','Praha'];
 function havens(s){const y=Economy.year(s);return ports.map(World.get).filter(p=>p&&!at(s,p).level&&Chronicle.population(p,y)>Chronicle.population(p,y-1)&&!Dejiny.blocked(s,{pid:p.id,kind:'parcel'}))}
 const rule='Poslední 3 měsíce před zásahem i za krize zůstane polovina tržby z prodeje v zemi na 12 měsíců.';
 function article(s,p,e){const m=lead(s,e),early=m>12&&s.market.difficulty===3;
  const headline=p.name+' · '+(m<=3?'Naléhavé':m<=12?'Hrozí':'Napětí')+(early?'':' · '+e.title+' '+e.start);
  const advice=s.safety.hideVictims?'Zkus podnikat i jinde.':m>12?'Teď ještě prodáš bez srážky.':m>3?'Kupců ubývá. Zvaž prodej.':'Omezení převodu už platí.';
  const safe=havens(s).slice(0,4).map(q=>q.name).join(', ');
  return {month:s.month,pid:p.id,tag:'Hospodářství',action:0,risk40:true,headline,text:`${detail(s,e)} ${advice} ${rule} ${safe?'Klid a růst: '+safe+'.':''} Herní výhled, ne dobová předpověď.`};
 }
 function warnings(s,p){if(!s.safety.accidents)return [];
  const a=events.filter(e=>[delay(e),12,3].includes(lead(s,e))&&e.match(p)).map(e=>article(s,p,e));
  if(falseAlarm(s,p)&&s.month%12===0)a.push({month:s.month,pid:p.id,tag:'Hospodářství',action:0,risk40:true,headline:p.name+' · Napětí',text:'Napětí na trzích může ochromit obchod. Výsledek není jistý. Zvaž druhou pobočku.'});return a;
 }
 function close(s){if(!s.safety.accidents||s.market.bot!=null||![0,9].includes(s.month%12))return;
  const seen=new Set(),places=[Press.current(s),...[...s.stops,...s.assets,...s.holding.links,...s.plots24||[],...s.depot.map(l=>l.park)].map(a=>Transport.place(a.pid))];
  for(const p of places){if(!p||seen.has(code(p)))continue;seen.add(code(p));if(s.month%12||p!==places[0])for(const a of warnings(s,p))Press.publish(s,a)}
  if(s.month%12)return;
  const y=Economy.year(s),opened=new Set();for(const e of events){if((e.open||e.end+1)!==y)continue;
   const p=[...places,...ports.map(World.get),...World.cities].find(q=>q&&e.match(q)&&!at(s,q).level);if(!p||opened.has(code(p)))continue;opened.add(code(p));
   Press.publish(s,{month:s.month,pid:p.id,tag:'Hospodářství',action:0,risk40:true,headline:'Obnova · '+p.name,text:'Trh se znovu otevírá. Porovnej cenu půdy a sleduj dražby zkrachovalých firem v Konkurenci. Nabídky nejsou zaručené.'});
  }
 }
 return {code,name,events,lead,delay,signal,at,detail,rule,havens,close,warnings};
})();
