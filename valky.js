'use strict';
// Dopravní pásma, ne politické hranice. Zdroje a odchylky: PREDANI.md TB-32.
globalThis.Valky=(()=>{
 const calendar=[
  ['První světová válka',1914,1918,'Evropa, východní Středomoří',[[ -6,43,42,59],[26,45,30,42]]],
  ['Španělská občanská válka',1936,1939,'Španělsko',[[-7.5,4,36,43.9]]],
  ['Druhá světová válka',1939,1945,'Evropa, severní Afrika, východní Asie a západní Tichomoří',[[-6,46,41,63],[-8,34,26,37],[98,146,-9,46]]],
  ['Korejská válka',1950,1953,'Korejský poloostrov',[[125,130,34,42]]],
  ['Vietnamská válka',1955,1975,'Vietnam',[[105,110,8,22]]],
  ['Suezská krize',1956,1956,'severní Egypt a Sinaj',[[29,35,28,32.5]]],
  ['Válka v Zálivu',1990,1991,'Kuvajt, Irák a přilehlá oblast Zálivu',[[43,50,25,35]]]
 ].map(([name,start,end,region,boxes])=>({name,start,end,region,boxes}));
 const years=new Map();
 for(const c of calendar)for(let y=c.start;y<=c.end+3;y++){
  if(!years.has(y))years.set(y,[]);years.get(y).push(c);
 }
 const scale=s=>[.22,.55,.8,1][s.market.difficulty];
 const active=s=>years.has(Economy.year(s));
 const quiet={level:0,after:0},cache=new WeakMap();
 function area(c,p){const {lat:y,lon:x}=p;
  const inside=d=>c.boxes.some(([a,b,m,n])=>x>=a-d&&x<=b+d&&y>=m-d&&y<=n+d);
  if(!inside(0))return inside(5)?1:0;
  // Švýcarsko, Švédsko a Pyrenejský poloostrov mimo jádro světových válek.
  if(c.name.includes('světová')&&p.eu)return ['CH','SE','PT','ES','IE'].includes(Evropa.state(p,c.start))?1:2;
  if(c.name.includes('světová')&&(x>=5.9&&x<10.5&&y>45.8&&y<47.85||x<3.3&&y<43.6&&y>36||x>11&&x<20&&y>55.3))return 1;
  return 2;
 }
 function zone(y,p){const events=years.get(y);if(!p||!events)return quiet;
  let byYear=cache.get(p);if(!byYear)cache.set(p,byYear=new Map());
  if(byYear.has(y))return byYear.get(y);
  let best=quiet,rank=0;
  for(const c of events){const level=area(c,p),after=Math.max(0,y-c.end),score=level?(level*10-after):0;
   if(score>rank){rank=score;best={c,level,after}}
  }byYear.set(y,best);return best;
 }
 const at=(s,pid)=>zone(Economy.year(s),Transport.place(pid));
 const ends=(s,l)=>[Transport.stop(s,l.a)?.pid,Transport.stop(s,l.b)?.pid];
 function route(s,l){if(!active(s))return quiet;
  const [a,b]=ends(s,l),p=at(s,a),q=at(s,b);return p.level*5-p.after>=q.level*5-q.after?p:q;
 }
 const live=z=>z.level===2&&!z.after;
 function land(s,p){const z=zone(Economy.year(s),p);if(z.level!==2)return 1;
  return 1-(s.safety.accidents?.48*scale(s):.025)*(1-z.after/4);
 }
 function demand(s,l){if(!active(s))return 1;
  const z=route(s,l),c=l.cargo,human=c===Transport.people,luxury=['nábytek','káva','hrozny'].includes(c);
  const goods=['uhlí','ocel','palivo','stroje'].includes(c)||Farms.cargo.includes(c)&&!luxury;
  if(!s.safety.accidents)return !z.level?1:z.after?1.02:human||luxury?.98:1.02;
  if(z.after)return 1+.08*(4-z.after)*scale(s);
  if(live(z))return 1+scale(s)*(human?-.34:luxury?-.47:goods?.38:0);
  return goods&&years.get(Economy.year(s)).some(c=>c.end>=Economy.year(s))?1+scale(s)*(z.level?.24:.1):1;
 }
 function fuel(s,l){if(!active(s)||!live(route(s,l)))return 1;return 1+(s.safety.accidents?.72*scale(s):.025)}
 // Společný index už obsahuje historický skok. Místní přirážka patří do úvěrové marže, ne do jistiny.
 function pressure(s){if(!active(s)||!s.safety.accidents)return 0;
  return s.stops.some(a=>live(at(s,a.pid)))||s.assets.some(a=>live(at(s,a.pid)))?.035*scale(s):0;
 }
 function report(s,p){if(!s.safety.accidents)return;
  const z=zone(Economy.year(s),p);if(!z.level)return;
  if(z.after)return z.level===2?['Obnova dopravní sítě',`${z.c.name} skončila. Stát přispívá na přepravu pracovníků a materiálu. Na trhu jsou vyřazené stroje. Případné změny hranic se do mapy nepromítají.`]:null;
  return [z.c.name+' · '+(z.level===2?'omezení dopravy':'dodávky ze sousedství'),`${z.c.region} (${z.c.start}–${z.c.end}). `+(z.level===2?'Palivo je na příděl. Počítej s výlukami a pomalejším dodáním nových vozidel. ':'Poptávka po zásobách roste. ')+'Za včasnou přepravu pro armádu platí stát dvojnásobnou odměnu. Přijetí je dobrovolné.'];
 }
 // Vyřazené kusy jsou nabídka přímo u vhodné trasy, ne druhý vozový park.
 function used(s,a,b,x){if(!s.safety.accidents||!active(s)||!["truck","plane","ship"].includes(x.f)||x.size!=="M"||x.year>Economy.year(s))return null;
  if(![a,b].some(o=>{const z=at(s,o.pid);return z.level===2&&z.after}))return null;
  const age=Math.min(Economy.year(s)-1900,Math.ceil(x.life*.7));
  return {price:Math.ceil(.54*x.price),born:s.month-12*age,age};
 }
 const held=(s,l)=>s.safety.accidents&&(l?.draftUntil>s.month||l?.deliveryUntil>s.month);
 const delay=(s,a,b)=>s.safety.accidents&&active(s)&&s.month%12>=2&&[a,b].some(x=>live(at(s,x.pid)))?Math.ceil(3*scale(s)):0;
 function order(s,l){const n=delay(s,Transport.stop(s,l.a),Transport.stop(s,l.b));if(n)l.deliveryUntil=s.month+n}
 function restriction(s,l){if(!s.safety?.accidents)return '';
  if(held(s,l))return (l.draftUntil>s.month?'Rekvizice':'Dodání vozu')+' · zbývá měsíců: '+(Math.max(l.draftUntil||0,l.deliveryUntil||0)-s.month);
  if(!active(s)||!l.external&&!l.via)return '';
  // Pásmo hranice je přechod mezi zónami; námořní uzávěra platí i uvnitř pásma.
  const sea=Economy.family[l.vehicle]==='ship';if(s.month%12<3||s.month%12>=3+Math.ceil(scale(s)*(sea?4:2)))return '';
  const ids=l.via||[l.a,l.b];let prev=null;
  for(const id of ids){const pid=Transport.stop(s,id)?.pid,z=at(s,pid);
   if(sea&&live(z))return 'Námořní trasa uzavřena';
   if(prev&&live(prev)!==live(z))return 'Hranice pásma uzavřena';prev=z;
  }return '';
 }
 function ration(s,l){return s.safety.accidents&&active(s)&&live(route(s,l))?1-.19*scale(s)-(l.cargo===Transport.people?.39:0):1}
 // Stojící vůz nespaluje palivo. Za méně vypravených jízd neúčtujeme celý výkon.
 function operating(s,l){if(!active(s)||!s.safety.accidents)return 1;
  if(restriction(s,l))return .55;return .35+.65*ration(s,l);
 }
 function close(s){if(!active(s)||!s.safety.accidents)return;
  if(s.month%12===0){
   for(const l of s.lines){if(l.damage||held(s,l))continue;const z=route(s,l);
    if(!live(z)||Economy.year(s)!==z.c.start)continue;
    const n=Math.ceil(scale(s)*3),pay=Math.max(1,Math.round(Economy.running(s,l)*n*1.25));
    l.draftUntil=s.month+n;Economy.book(s,'sales',pay);
    Press.publish(s,{month:s.month,pid:ends(s,l).find(id=>live(at(s,id))),tag:'Doprava',headline:'Rekvizice · linka '+l.id,text:`Stát dočasně přebírá vozidlo. Náhrada ${Press.money(Ceny.nominal(pay,Economy.year(s)))} připsána. Linka se sama vrátí do provozu v ${n+1}/${Economy.year(s)}.`,action:-1});break;
   }
  }
  if(Safety.roll(s,0,323)>.025*Safety.rate(s))return;
  const pool=[...s.edges,...s.stops,...s.assets].filter(o=>!o.damage&&(live(at(s,o.pid))||live(at(s,o.to))));
  if(pool.length)Safety.warDamage(s,pool[Math.floor(pool.length*Safety.roll(s,0,324))]);
 }
 function toggle(s){for(const t of [s,...s.market.firms]){t.safety.accidents=s.safety.accidents;
  if(!s.safety.accidents)for(const l of t.lines){delete l.draftUntil;delete l.deliveryUntil}
 }delete s.press.offerMonth;Zakazky.list(s)}
 return {calendar,area,scale,active,zone,at,route,live,land,demand,fuel,pressure,report,used,held,delay,order,restriction,ration,operating,close,toggle};
})();
