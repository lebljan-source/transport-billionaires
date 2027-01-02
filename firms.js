'use strict';
// Podnik je běžná hra, nikoli odhad výnosu. Zpětný odkaz nepatří do exportu.
if(typeof module!=="undefined"&&module.exports)require("./reklama");
Object.assign(Market,(()=>{
 const M=Market,owners=new WeakMap();
 const names=[
  ['Šafrán Express','#ffc54b','dravá • silnice','Praha',1900],
  ['Kolejník','#5fd8fb','opatrná • železnice','New York',1900],
  ['Úrodný jih','#88df81','půda a farmy','São Paulo',1905],
  ['Nad obzorem','#f996cf','letectví','Tokio',1919],
  ['Pískovec','#c5a5ff','reality','Káhira',1925],
  ['Jižní puls','#ff8361','telekomunikace','Sydney',1930]
 ];
 function bind(s){for(const b of s.market.firms)owners.set(b,s);return s}
 function all(s){const root=owners.get(s)||s;return root.racing?[root,...root.market.firms]:[s]}
 function others(s){return all(s).filter(b=>s!==b)}
 const ends=(s,l)=>[Transport.stop(s,l.a),Transport.stop(s,l.b)];
 function match(s,l,t,k){if(!Smes.serves(k,l.cargo))return 0;
  const [a,b]=ends(s,l),[c,d]=ends(t,k),o=Demand.overlap;
  if(!k.via&&!l.via)return Math.max(o(s,a,c)*o(s,b,d),o(s,a,d)*o(s,b,c));
  const left=l.via?l.via.map(id=>Transport.stop(s,id)):[a,b],right=k.via?k.via.map(id=>Transport.stop(t,id)):[c,d];
  let best=0;for(const x of left)for(const y of right){const n=o(s,x,y);if(!n)continue;
   for(const u of left)if(x!==u)for(const v of right)if(y!==v)best=Math.max(best,n*o(s,u,v))}
  return best;
 }
 function score(s,l){const v=Demand.service(s,l),age=Economy.age(s,l)*M.rules(s).wear/Sizes.current(l).life;
  return (l.comfort??1)*(1-.05*Math.min(3,age))*v.freq**.8/((1+v.hours/(v.air?22:v.far?5:.28))*(l.tariff??1)**2.1);
 }
 function weight(s,l){
  const grade=id=>Obsluha.grade(s,id,l.cargo).score;
  return score(s,l)*(1+Reklama.lineBoost(s,l))*(.5+(grade(l.a)+grade(l.b))/400);
 }
 function share(s,l,interest=false,rows){let n=0;
  for(const t of others(s)){let lost=0;
   for(const k of t.lines){const w=match(s,l,t,k);if(w)lost+=w*weight(t,k)}
   if(lost&&rows)rows.push({name:t.holding.name,part:lost});n+=lost;
  }
  if(!n)return 1+(interest?Reklama.lineBoost(s,l)/10:0);
  const own=weight(s,l),total=own+n;if(rows)for(const r of rows)r.part/=total;
  return own/total;
 }
 function contest(s,l){const rows=[];share(s,l,false,rows);
  return rows.sort((a,b)=>b.part-a.part).map(r=>`Konkurent ${r.name} vám bere ${Math.round(100*r.part)} % ${l.cargo===Transport.people?'cestujících':'poptávky'}.`).join(' ');
 }
 // Městská kvóta odbavení: souběžné linky si rozdělí nástupiště, mola či sloty.
 const capacity=a=>Stanice.cap(a);
 function slots(s,l){let fraction=1;
  for(const id of l.via||[l.a,l.b]){const a=Transport.stop(s,id),cap=capacity(a);if(!cap)continue;
   const used=Stanice.load(s,a);
   fraction=Math.min(fraction,cap/Math.max(1,used));
  }return fraction;
 }
 function city(s,pid){const n=t=>t.lines.reduce((a,l)=>a+((l.via||[l.a,l.b]).some(i=>Transport.stop(t,i).pid===pid)?score(t,l)*(1+Reklama.boost(t,pid)):0),0),sum=all(s).reduce((a,t)=>a+n(t),0);return sum?n(s)/sum:1}
 function demand(s,pid,category){const price=s.market.price;let n=0;
  for(const t of others(s))if(t.assets.some(a=>a.pid===pid&&Realty.ready(t,a)&&(category==='agro'?a.farm:category==='tel'?Telecom.node(a):Realty.types[a.kind].group===category)))n+=(price/t.market.price)**2*(1+Reklama.boost(t,pid));
  const ad=Reklama.boost(s,pid);
  return Safety.impact(s,pid)*Math.min(1,price**-1.4)*(n?1/(1+n/(1+ad)):1+ad/10);
 }
 function occupied(s,a){return others(s).some(t=>t.assets.some(b=>a.pid===b.pid&&Realty.covers(b,a.x,a.z,Math.max(Realty.width(a),Realty.depth(a))/2)))}
 function quote(s,p,a){return others(s).some(t=>t.stops.some(b=>p.id===b.pid&&Transport.dist(a,b)<.8))?1.25:1}
 function found(s,i,local){const b=Transport.create(s.market.difficulty);b.racing=false;b.market.bot=i;b.market.since=s.month;b.market.classic=s.market.classic;
  b.month=s.month;b.time=s.month*Economy.MONTH;b.years=s.years.map(()=>Economy.init().annual);b.holding.name=names[i][0];
  if(local){b.market.local=local;b.cash=b.record=local.capital;b.holding.name=local.name}
  if(s.market.goal)Scenare.join(b,s.market.goal.id);Mesto.join(s,b);s.market.firms.push(b);owners.set(b,s);return b;
 }
 function route(b,p,a,q,c,v='bus',cargo=Transport.people,size='S'){
  const G=Transport,k=Economy.fleet[v][1],start=b.next;
  // Rozpočet před stavbou: nepořizovat poloviční trasu bez peněz na vůz.
  const x=structuredClone(b);owners.set(x,owners.get(b));
  // Kopie výdělečné linky nesmí stát na původním nástupišti.
  const uhel=p===q?Math.atan2(c.z-a.z,c.x-a.x):Math.atan2(p.lat-q.lat,World.wrap(q.lon-p.lon)*Math.cos(p.lat*World.rad));
  function vedle(city,pt){const obs=others(b).flatMap(t=>t.stops.filter(z=>z.pid===city.id));
   if(!obs.some(z=>G.dist(z,pt)<.21))return pt;
   for(const d of [.24,-.24,.44,-.44,.68,-.68])for(const w of [uhel,uhel+.62,uhel-.62]){
    const v={x:pt.x-Math.sin(w)*d,z:pt.z+Math.cos(w)*d};
    const r=G.plan(b,city,k,v);if(r.stops?.length&&!obs.some(z=>G.dist(z,r.stops[0])<.21))return v;
   }
  }
  a=vedle(p,a);c=vedle(q,c);if(!a||!c)return;
  function buy(t){let u,w;
   if(p===q&&['road','rail'].includes(k)){const r=G.build(t,p,k,a,c);if(!r.edge)return;u=r.edge.a;w=r.edge.b}
   else{const r=G.build(t,p,k,a);if(!r.stops?.length)return;u=r.stops[0].id;
    const z=G.build(t,q,k,c);if(!z.stops?.length)return;w=z.stops[0].id}
   const from=G.stop(t,u),to=G.stop(t,w),r=G.route(t,from,to);
   if(r.error||!Sizes.offer(t,from,to,r,cargo).includes(v))return null;
   const options=Sizes.list(t,v).map(x=>({x,plan:Sizes.needs(t,from,to,r,x)}))
    .filter(({x,plan})=>!plan.error&&(Valky.used(t,from,to,x)?.price??x.price)+plan.cost+r.fee<=t.cash-5000);
   if(!options.length)return null;
   const draft=Sizes.setup({...r,dir:1,a:u,b:w,vehicle:v,cargo,born:t.month},r,Sizes.spec(v));
   const d=Demand.human(cargo)&&Demand.pair(t,draft);
   const wanted=d?draft.capacity*Math.min(size==='S'?1:1.75,d.interest/d.supply):Sizes.spec(v,size).capacity;
   const {x,plan}=options.sort((a,b)=>Math.abs(a.x.capacity-wanted)-Math.abs(b.x.capacity-wanted))[0];
   if(plan.cost&&G.expand(t,v,u,w,x.size,x.cars).error)return null;
   const l=G.launch(t,v,u,w,cargo,x.size,x.cars,!!Valky.used(t,from,to,x));if(l.error)return null;
   if(cargo===G.people&&!t.market.goal&&Smes.choices(t,l).includes(G.mail))Smes.assign(t,l,Smes.suggestion(t,l));
   return l;
  }
  if(!buy(x)||x.cash<5000||x.next===start)return;return buy(b);
 }
 function plot(b,p,k,anchor){const G=Transport,farm=k==="parcel"&&b.market.bot===2;if(farm)anchor={x:1.55,z:1.2};
  for(let i=0;i<24;i++){const q={x:(anchor?.x??.38)+(.22+.19*(i%4))*Math.cos(i*2.4),z:(anchor?.z??.42)+(.22+.19*(i%4))*Math.sin(i*2.4)};
   const r=Realty.plan(b,p,k,q);if(!r.error&&(!farm||Farms.choices(r.asset).length)&&r.cost+5000<b.cash&&!G.accept(b,r).error)return r.asset;
  }
 }
 // ID je místo u stolu, nikoli dědičná identita. Uvolnění po dražbě / odchodu.
 const homeOf=b=>b.market.local?Transport.place(b.market.local.pid):World.get(names[b.market.bot][3]);
 const pool=['Madrid','Londýn','Chicago','Paříž','Tokio','Lisabon','Řím','Peking','Berlín','New York'];
 function entrant(s,i){const m=s.market,n=m.serial||0,year=Economy.year(s);
  const occupied=new Set([s,...m.firms].flatMap(b=>[...b.stops,...b.assets].map(x=>Cykly.country(x.pid))));
  const free=p=>!occupied.has(Cykly.country(p));
  const towns=pool.map((_,j)=>World.get(pool[(j+n*3)%pool.length])).filter(Boolean).sort((a,b)=>+free(b)-+free(a));
  let p=towns[0],v=['bus','ship','truck','plane'][n%4];
  if(v==='plane'&&year<1919)v='bus';
  let mill='Holešovický mlýn',goods='obilí';
  if(v==='truck'){
   const src=World.get('Polabí');if(free(src)&&!(year>=1948&&year<1990))p=src;
   else if(free(World.get('Porúří'))){p=World.get('Porúří');mill='Duisburg';goods='uhlí'}else v='bus';
  }
  const capital={bus:39000,truck:24000,ship:57000,plane:96000}[v]+5000*m.difficulty;
  const name=({bus:'Spoje',truck:'Sklady',ship:'Plavba',plane:'Křídla'})[v]+' '+p.name+' '+(n+1);
  const b=found(s,i,{pid:p.id,name,capital}),q={x:.4,z:.3},bank=z=>({x:World.river(p,z),z});
  let l;if(v==='truck')l=route(b,p,q,World.get(mill),q,v,goods);
  if(v==='plane')l=route(b,p,{x:-1,z:.7},towns[1],{x:1,z:.7},v);
  if(v==='ship')l=route(b,p,bank(-.54),p,bank(1.58),v);
  if(!l&&v!=='truck')for(const z of [.7,-.5,.42,-.8]){l=route(b,p,{x:-1,z},p,{x:1,z});if(l)break}
  m.serial=n+1;
  if(!l){m.firms.pop();return}
  if(l.vehicle!==v)b.holding.name=b.market.local.name='Spoje '+p.name+' '+(n+1);
  if(!m.difficulty||n%5===4){l.frequency=.5;l.tariff=1.25}
  return b;
 }
 function decide(s,b,first){
  for(const e of b.edges)if(e.kind==='rail'&&!e.double&&Kapacita.info(b,e).extra&&b.cash>3*Kapacita.info(b,e).price)Kapacita.double(b,e);const G=Transport,E=Economy,i=b.market.bot,name=b.holding.name,home=homeOf(b),r=M.rules(s);
  const tell=t=>M.report(s,name+' • '+t);
  if(b.response40==='odchod')return;
  const age=s.month-b.market.since,duel=r.duel&&((first&&s.stops.some(a=>a.pid===home.id))||Math.floor(age/r.pace)%r.duel===0&&(age>=12||r.duel===1));
  if(b.market.local&&(!r.duel||age<12||b.lines[0]?.frequency===.5))return;
  if(!b.market.local&&Scenare.pursue(b,route,plot))return;
  if(!first&&!b.market.local&&Odprodej.decide(s,b,tell))return;
  if(b.cash<0){if(!E.loan(b,50000)&&b.lines.length)G.remove(b,b.lines.at(-1));return}
  for(const l of [...b.lines]){
   if(E.age(b,l)>=Sizes.current(l).life){if(l.income<l.spent||!Obnova.buy(b,0,l))G.remove(b,l)}
   else if(duel&&s.lines.some(k=>match(b,l,s,k)>.5&&(k.tariff??1)<=1)&&(l.tariff??1)>.8){l.tariff=.8;tell('zlevňuje jízdné na 80 %.')}
  }
  const target=duel&&s.lines.filter(l=>l.income>l.spent&&Demand.human(l.cargo)).sort((a,b)=>(b.income-b.spent)-(a.income-a.spent))[0];
  const focus=duel&&(target?G.stop(s,target.a):s.stops[0]),local=focus&&G.place(focus.pid).pop?G.place(focus.pid):home;
  // Další firma nenapodobuje dálkový let, pokud už stejný trh obsluhuje konkurent.
  const served=target&&E.family[target.vehicle]==='plane'&&s.market.firms.some(t=>t!==b&&t.lines.some(k=>match(s,target,t,k)>.5));
  if(target&&!served&&b.lines.length<4&&(!first||i===0)&&!b.lines.some(k=>match(b,k,s,target)>.5)){
   const [a,c]=ends(s,target),l=route(b,G.place(a.pid),a,G.place(c.pid),c,target.vehicle,target.cargo,i%2?'M':'S');
   if(l){tell(`vstupuje na tvou linku č. ${target.id} • ${G.place(a.pid).name} (${l.size}).`);return}
  }
  if(b.market.local){
   if(b.lines.length<1+s.market.difficulty&&b.cash>60000&&home.pop&&M.metrics(b).profit>0){
    const z=[-.5,.42,-.8][b.lines.length%3];route(b,home,{x:-1,z},home,{x:1,z});
   }return;
  }
  if(first||!b.lines.length&&b.cash>40000){
   const rail=i===1,v=rail?'train':'bus';let l;
   if(i===3)l=route(b,home,{x:-1,z:.7},World.get('Ósaka')||World.get('Soul'),{x:1,z:.7},'plane',G.people,'M');
   for(const z of [.7,-.5,.42,-.8]){if(l)break;l=route(b,home,{x:-1,z},home,{x:1,z},v,G.people,i%2?'M':'S')}
   if(l){tell(`${E.fleet[l.vehicle][0]} ${l.size} • ${home.name}.`);return}
  }
  if(i===5&&!b.stops.some(a=>a.kind==="sea")&&b.cash>70000){
   const bank=z=>({x:World.river(home,z),z});
   if(route(b,home,bank(-.54),home,bank(1.58),"ship")){tell("otevírá říční spoj • Sydney.");return}
  }
  if(b.assets.length<8){const kinds=['parcel','office','exchange','parcel','house','shop','power','grid'];
   const k=kinds[(b.assets.length+([0,1,3,1,4,2][i]))%kinds.length],p=focus&&b.assets.length%2===0?local:home;
   const a=plot(b,p,k,p===local?focus:null);if(a){
    if(k==='parcel'&&(i===2||b.assets.some(x=>x!==a&&Land.lot(x))))Farms.start(b,a,Farms.choices(a)[0]);
    tell(`${a.farm?'farma':k==='parcel'?'kupuje půdu':Realty.types[k].name} • ${p.name}${a.premium?' (připlácí 25 %)':''}.`);
   }
  }
  if(i===5||r.count>2)b.market.price=s.market.price<=1?.8:1;
  for(const a of Telecom.items(b))if(Telecom.health(b,a)<.55&&b.cash>a.cost)Telecom.refit(b,a);
 }
 function advance(s){if(!s.racing)return;
  for(const b of bind(s).market.firms){
   if(s.hra33)b.hra33=true;b.safety.accidents=s.safety.accidents;Safety.correspondents.set(b,s);
   try{Transport.step(b,Economy.MONTH)}finally{Safety.correspondents.delete(b)}

  }
 }
 function turn(s){if(!s.racing||s.market.lost||s.month>=Economy.END)return;
  const m=s.market,r=M.rules(s);
  for(let i=0;i<r.count;i++){
   const returned=m.retired.includes(i);
   if(returned){
    const due=(m.returnAt??={});due[i]??=s.month+r.wait;
    if(s.month<due[i])continue;
    m.auctions=m.auctions.filter(t=>t.market.bot!==i);
    // Starý článek nesmí otevřít novou firmu stejné barvy.
    for(const a of [...s.press.archive,...m.news])if(a.firm===i){if(a.action===6)a.former=true;else delete a.firm}
    for(const l of s.lines)if(l.pass?.owner===i)delete l.pass;
   }
   let b=m.firms.find(t=>t.market.bot===i);
   if(b?.market.lost&&Dejiny.state(b)){b.market.lost=false;b.market.distress=0}
   if(b?.market.lost){M.bankrupt(s,b);continue}
   const rotating=i===(m.difficulty?1:0),first=!b;
   if(b&&(rotating||b.market.local)&&s.month-(b.market.since||0)>=120&&!Dejiny.state(b)){
    M.dispatch(s,b,b.holding.name+' uzavírá provoz','Po deseti letech končí místní koncese. Místo získá nový dopravce.');M.retire(s,b);continue;
   }
   if(first){
    if(s.month<(m.difficulty===0?24:2)+i*3||Economy.year(s)<names[i][4])continue;
    b=rotating||returned?entrant(s,i):found(s,i);if(!b)continue;
    if(returned){m.retired=m.retired.filter(x=>x!==i);delete m.returnAt[i]}
    M.dispatch(s,b,b.holding.name+' zahajuje činnost',homeOf(b).name+' • Nový podnik je v přehledu dopravců.');
   }
   if((first&&!b.market.local)||(!first&&s.month%r.pace===i%r.pace)){decide(s,b,first);Stanice.bot(b)}
   Reklama.rival(s,b);Mesto.rival(s,b);
   if(i<2)s.rivals[i]={cash:Math.max(0,b.cash),hubs:[...new Set(b.stops.map(x=>x.pid).filter(id=>Transport.place(id).pop))].slice(0,16)};
  }
 }
 return {homeOf,names,root:s=>owners.get(s)||s,bind,others,buildRoute:route,ends,match,capacity,contest,share,capture:(s,l)=>share(s,l,true),slots,city,demand,occupied,quote,found,advance,turn};
})());
