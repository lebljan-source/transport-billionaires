'use strict';
// Podnik je běžná hra, nikoli odhad výnosu. Zpětný odkaz nepatří do exportu.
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
 function match(s,l,t,k){if(l.cargo!==k.cargo)return 0;
  const [a,b]=ends(s,l),[c,d]=ends(t,k),o=Demand.overlap;
  return Math.max(o(s,a,c)*o(s,b,d),o(s,a,d)*o(s,b,c));
 }
 function score(s,l){const v=Demand.service(s,l),age=Economy.age(s,l)*M.rules(s).wear/Sizes.current(l).life;
  return (l.comfort??1)*(1-.05*Math.min(3,age))*v.freq**.8/((1+v.hours/(v.air?22:v.far?5:.28))*(l.tariff??1)**2.1);
 }
 function share(s,l){let n=0;
  for(const t of others(s))for(const k of t.lines){const w=match(s,l,t,k);if(w)n+=w*score(t,k)}
  return n?1/(1+n/score(s,l)):1;
 }
 // Městská kvóta odbavení: souběžné linky si rozdělí nástupiště, mola či sloty.
 function slots(s,l){let fraction=1;
  for(const a of ends(s,l)){const cap={air:3,sea:4,rail:6}[a.kind];if(!cap)continue;
   let used=0;for(const t of all(s))for(const k of t.lines)if(ends(t,k).some(x=>x.pid===a.pid&&x.kind===a.kind))used+=k.frequency??1;
   fraction=Math.min(fraction,cap/Math.max(1,used));
  }return fraction;
 }
 function city(s,pid){const n=t=>t.lines.reduce((a,l)=>a+(ends(t,l).some(x=>x.pid===pid)?score(t,l):0),0),sum=all(s).reduce((a,t)=>a+n(t),0);return sum?n(s)/sum:1}
 function demand(s,pid,category){const price=s.market.price;let n=0;
  for(const t of others(s))if(t.assets.some(a=>a.pid===pid&&Realty.ready(t,a)&&(category==='agro'?a.farm:category==='tel'?Telecom.node(a):Realty.types[a.kind].group===category)))n+=(price/t.market.price)**2;
  return Math.min(1,price**-1.4)/(1+n);
 }
 function occupied(s,a){return others(s).some(t=>t.assets.some(b=>a.pid===b.pid&&Realty.covers(b,a.x,a.z,Math.max(Realty.width(a),Realty.depth(a))/2)))}
 function quote(s,p,a){return others(s).some(t=>t.stops.some(b=>p.id===b.pid&&Transport.dist(a,b)<.8))?1.25:1}
 function found(s,i){const b=Transport.create(s.market.difficulty);b.racing=false;b.market.bot=i;b.market.classic=s.market.classic;
  b.month=s.month;b.time=s.month*Economy.MONTH;b.years=s.years.map(()=>Economy.init().annual);b.holding.name=names[i][0];
  s.market.firms.push(b);owners.set(b,s);M.report(s,`${b.holding.name} zahajuje činnost • ${names[i][3]}.`);return b;
 }
 function route(b,p,a,q,c,v='bus',cargo=Transport.people,size='S'){
  const G=Transport,k=Economy.fleet[v][1],start=b.next;
  // Rozpočet před stavbou: nepořizovat poloviční trasu bez peněz na vůz.
  const x=structuredClone(b);owners.set(x,owners.get(b));
  function buy(t){let u,w;
   if(p===q&&['road','rail'].includes(k)){const r=G.build(t,p,k,a,c);if(!r.edge)return;u=r.edge.a;w=r.edge.b}
   else{const r=G.build(t,p,k,a);if(!r.stops?.length)return;u=r.stops[0].id;
    const z=G.build(t,q,k,c);if(!z.stops?.length)return;w=z.stops[0].id}
   const l=G.launch(t,v,u,w,cargo,size);return l.error?null:l;
  }
  if(!buy(x)||x.cash<5000||x.next===start)return;return buy(b);
 }
 function plot(b,p,k,anchor){const G=Transport,farm=k==="parcel"&&b.market.bot===2;if(farm)anchor={x:1.55,z:1.2};
  for(let i=0;i<24;i++){const q={x:(anchor?.x??.38)+(.22+.19*(i%4))*Math.cos(i*2.4),z:(anchor?.z??.42)+(.22+.19*(i%4))*Math.sin(i*2.4)};
   const r=Realty.plan(b,p,k,q);if(!r.error&&(!farm||Farms.choices(r.asset).length)&&r.cost+5000<b.cash&&!G.accept(b,r).error)return r.asset;
  }
 }
 function decide(s,b,first){const G=Transport,E=Economy,i=b.market.bot,name=names[i][0],home=World.get(names[i][3]),r=M.rules(s);
  const tell=t=>M.report(s,name+' • '+t);
  if(b.cash<0){if(!E.loan(b,50000)&&b.lines.length)G.remove(b,b.lines.at(-1));return}
  for(const l of [...b.lines]){
   if(E.age(b,l)>=Sizes.current(l).life){if(l.income<l.spent||!E.renew(b,l))G.remove(b,l)}
   else if(s.lines.some(k=>match(b,l,s,k)>.5&&(k.tariff??1)<=1)&&(l.tariff??1)>.8){l.tariff=.8;tell('zlevňuje jízdné na 80 %.')}
  }
  const target=s.lines.filter(l=>l.income>l.spent&&Demand.human(l.cargo)).sort((a,b)=>(b.income-b.spent)-(a.income-a.spent))[0];
  const focus=target?G.stop(s,target.a):s.stops[0],local=focus&&G.place(focus.pid).pop?G.place(focus.pid):home;
  if(target&&b.lines.length<4&&(!first||i===0)&&!b.lines.some(k=>match(b,k,s,target)>.5)){
   const [a,c]=ends(s,target),l=route(b,G.place(a.pid),a,G.place(c.pid),c,target.vehicle,target.cargo,i%2?'M':'S');
   if(l){tell(`vstupuje na tvou linku č. ${target.id} • ${G.place(a.pid).name} (${l.size}).`);return}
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
  for(const b of bind(s).market.firms)Transport.step(b,Economy.MONTH);
 }
 function turn(s){if(!s.racing||s.market.lost||s.month>=Economy.END)return;
  const m=s.market,r=M.rules(s);
  for(let i=0;i<r.count;i++){
   if(m.retired.includes(i))continue;
   let b=m.firms.find(t=>t.market.bot===i);
   if(b?.market.lost){m.firms.splice(m.firms.indexOf(b),1);m.retired.push(i);M.report(s,names[i][0]+' končí v úpadku.');continue}
   const first=!b;if(first){if(s.month<(m.difficulty===0?24:2)+i*3||Economy.year(s)<names[i][4])continue;b=found(s,i)}
   if(first||s.month%r.pace===i%r.pace)decide(s,b,first);
   if(i<2)s.rivals[i]={cash:Math.max(0,b.cash),hubs:[...new Set(b.stops.map(x=>x.pid).filter(id=>Transport.place(id).pop))].slice(0,16)};
  }
 }
 function offer(s,b){const assets=Object.values(Holding.assets(b)).reduce((n,x)=>n+x,0),cost=Math.ceil(assets*1.15+5000);
  const ok=!s.market.lost&&s.market.firms.includes(b)&&Holding.free(s)>=cost&&['stops','lines','assets','edges'].every(k=>s[k].length+b[k].length<=({lines:500,assets:500})[k]||['stops','edges'].includes(k)&&s[k].length+b[k].length<=2000);
  return {cost,ok};
 }
 function acquire(s,b,cost){const q=offer(s,b);if(!q.ok||cost!==q.cost)return false;
  // Odkup provozu, nikoli peněžních zůstatků. Čísla objektů jsou lokální firmě.
  const {stops,edges,lines,assets,holding}=structuredClone({stops:b.stops,edges:b.edges,lines:b.lines,assets:b.assets,holding:b.holding});
  const ids=new Map();for(const x of [...stops,...edges,...lines]){ids.set(x.id,s.next);x.id=s.next++}
  for(const x of [...edges,...lines]){x.a=ids.get(x.a);x.b=ids.get(x.b)}for(const l of lines)l.edges=l.edges.map(id=>ids.get(id));
  s.stops.push(...stops);s.edges.push(...edges);s.lines.push(...lines);s.assets.push(...assets);s.holding.links.push(...holding.links);
  for(const k of Object.keys(holding.fund))s.holding.fund[k]??=0;
  Economy.book(s,'investment',cost);Transport.settle(s);s.market.firms.splice(s.market.firms.indexOf(b),1);s.market.retired.push(b.market.bot);M.report(s,'Přebíráš provoz '+b.holding.name+'.');return true;
 }
 return {names,bind,others,ends,match,share,slots,city,demand,occupied,quote,found,advance,turn,offer,acquire};
})());
