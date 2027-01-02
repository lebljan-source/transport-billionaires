'use strict';
// Jediný ceník pro hráče i počítač. Částky v korunách 1900, převod jen při zobrazení.
Object.assign(Market,(()=>{
 const M=Market,labels=['roste','stabilní','v potížích','před úpadkem'];
 const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0),sales=b=>sum(b.past,x=>x.sales+x.rent+x.retail);
 const share12=b=>sales(b)/Math.max(1,sales(b)+sum(M.others(b),sales));
 const sector=a=>a.farm?'agro':Holding.owner(a);
 function sectors(b){return Holding.keys.filter(k=>k==='transit'?b.stops.length:b.assets.some(a=>sector(a)===k)||k==='tel'&&b.holding.links.length)}
 function metrics(b){const equity=Economy.value(b),profit=sum(b.past,Economy.operating),last=sum(b.past.slice(0,3),Economy.operating),trend=last-sum(b.past.slice(3,6),Economy.operating);
  const state=b.market.distress>=3||equity<0?3:b.cash<0||last<0||b.cash<M.rules(b).capital*.08&&b.debt?2:last>0&&trend>0?0:1;
  return {state,profit,trend,equity,share:share12(b),assets:equity-b.cash+b.debt};
 }
 // Draží se samostatná budova/pozemek nebo jedna linka včetně její infrastruktury.
 // Sdílené zastávky nejsou samostatný los, aby se nemohly prodat dvakrát.
 function parts(b,key){const full=key==='all',road=full||key==='transit',tel=full||key==='tel';
  const lot=key.startsWith('lot:')?b.assets[+key.slice(4)]:null;
  const line=key.startsWith('line:')?b.lines.find(l=>l.id===+key.slice(5)):null;
  const lines=road?b.lines:line?[line]:[],edges=road?b.edges:b.edges.filter(e=>line?.edges.includes(e.id));
  const ids=new Set([...lines,...edges].flatMap(x=>x.via||[x.a,x.b]));
  const stops=road?b.stops:b.stops.filter(a=>ids.has(a.id));
  const assets=b.assets.filter(a=>full||sector(a)===key||a===lot&&!Telecom.node(a));
  return {lines,edges,stops,assets,depot:road?b.depot||[]:[],links:tel?b.holding.links:[],port:road?b.port:null};
 }
 function lots(b){const keys=[];
  b.assets.forEach((a,i)=>{if(!Telecom.node(a))keys.push('lot:'+i)});
  for(const l of b.lines){const part=parts(b,'line:'+l.id),ids=new Set(part.stops.map(x=>x.id));
   if(!ids.has(b.port?.id)&&!b.lines.some(k=>k!==l&&(ids.has(k.a)||ids.has(k.b)))&&!b.edges.some(e=>!part.edges.includes(e)&&(ids.has(e.a)||ids.has(e.b))))keys.push('line:'+l.id);
  }
  if(b.holding.links.length||b.assets.some(Telecom.node))keys.push('tel');return keys;
 }
 function assetValue(b,part){return sum(Object.values(Holding.assets({...b,...part,holding:{...b.holding,links:part.links}})),x=>x)}
 function listings(s,country='',field=''){
  const unique=a=>[...new Set(a)],family=l=>Economy.family[l.vehicle];
  return s.market.firms.map(b=>{
   const countries=unique([...b.stops,...b.assets].map(a=>Riziko.name(Riziko.code(Transport.place(a.pid)))));
   if(!countries.length)countries.push(Riziko.name(Riziko.code(M.homeOf(b))));
   const fields=unique([...b.lines.map(l=>!Demand.human(l.cargo)?'Náklad':({bus:'Autobusy',ship:'Lodě',plane:'Letectví',train:'Vlaky',tram:'Tramvaje'})[family(l)]||'Ostatní'),...sectors(b).filter(k=>k!=='transit').map(k=>Holding.branches[k][0])]);
   return {b,countries,fields,q:offer(s,b),profit:metrics(b).profit};
  }).filter(x=>(!country||x.countries.includes(country))&&(!field||x.fields.includes(field))).sort((a,b)=>a.q.cost-b.q.cost);
 }
 function offer(s,b,key='all',buyer=s){const full=key==='all',auction=s.market.auctions.includes(b),part=parts(b,key),v=metrics(b);
  const cash=full?b.cash:0,debt=full?b.debt:0,assets=assetValue(b,part),base=assets+cash-debt;
  // Žádná sleva z hotovosti. Sleva pouze z nepeněžního majetku, prémie za další integrace.
  const rate=auction?-.32:[.42,.24,-.12,-.2][v.state]+v.share*.12;
  const ask=Math.ceil(Math.max(1000,base+Math.max(assets,rate>0?base:0)*rate+(full?assets*M.rules(s).premium:0),base*(auction?.68:.85)));
  const {rival,bid}=auction||v.state>=2?auctionBid(s,b,buyer,ask,debt):{bid:0};
  const fee=full?Math.ceil(4000+Math.max(assets,base)*14*buyer.market.bought/100):0;
  const cost=(bid?bid+500:ask)+fee,after=buyer.cash+cash-cost,credit=buyer.debt+debt;
  const valid=auction?lots(b).includes(key):s.market.firms.includes(b)&&(full||sectors(b).includes(key));
  const reason=Dejiny.state(b)?'Státní podnik nelze koupit.':[...part.assets,...part.stops].some(a=>Dejiny.blocked(buyer,a))?'Převod v uzavřeném oboru není možný.':!valid||s.market.lost||buyer===b||s.month>=Economy.END?'Nabídka už neplatí.':b.safety.cases.length?'Počkej na opravu škod.':
   buyer.lines.length+(buyer.depot?.length||0)+part.lines.length+part.depot.length>500?'Vozový park je plný.':
   debt>0&&credit>Cykly.limit(buyer)?'Dluh překročí strop úvěru.':Holding.free(buyer)<cost+Math.max(0,-cash)?'Chybí volná hotovost. Uvolni rozpočet nebo si půjč.':
   ['stops','edges','lines','assets'].some(k=>buyer[k].length+part[k].length>(['lines','assets'].includes(k)?500:2000))||buyer.holding.links.length+part.links.length>500?'Příliš velká síť.':
   part.port&&buyer.port||part.links.some(a=>Telecom.sat(a)&&buyer.holding.links.some(x=>x.kind===a.kind))||part.assets.some(a=>Telecom.node(a)&&buyer.assets.some(x=>Telecom.node(x)&&Telecom.key(a)===Telecom.key(x)))?'Konflikt sítí nebo kosmodromů.':'';
  return {ok:!reason,reason,part,key,full,auction,cash,debt,assets,base,ask,fee,cost,after,credit,bid,rival};
 }
 function transfer(b,t,part){const {stops,edges,lines,assets,links,port}=structuredClone(part),ids=new Map();
  for(const x of [...stops,...edges,...lines]){ids.set(x.id,t.next);x.id=t.next++}
  // Vykreslené konce mohou být samostatné kopie zastávek, ne objekty v poli stops.
  const points=new Set([...edges,...lines].flatMap(x=>x.points||[]));
  for(const p of points)if(!stops.includes(p)&&ids.has(p.id))p.id=ids.get(p.id);
  for(const x of [...edges,...lines]){x.a=ids.get(x.a);x.b=ids.get(x.b)}
  for(const l of lines){l.edges=l.edges.map(id=>ids.get(id));delete l.pass;l.brand=b.holding.name;
   if(l.via){l.via=l.via.map(id=>ids.get(id));l.paths=l.paths.map(p=>p.map(id=>ids.get(id)));l.entries=Object.fromEntries(Object.entries(l.entries).map(([k,v])=>[ids.get(+k),v]))}
  }
  for(const v of part.depot){const l=structuredClone(v);l.id=t.next++;l.park.id=ids.get(l.park.id)||0;
   if(l.transfer)l.transfer.via=l.transfer.via.map(id=>ids.get(id)||0);
   (t.depot??=[]).push(l);b.depot.splice(b.depot.indexOf(v),1)}
  if(port){port.id=ids.get(port.id);t.port=port;b.port=null}
  for(const a of part.stops){const k='t'+a.id;if(b.stocks[k]){t.stocks['t'+ids.get(a.id)]=b.stocks[k];delete b.stocks[k]}}
  for(const [k,list] of Object.entries({stops,edges,lines,assets})){t[k].push(...list);b[k]=b[k].filter(x=>!part[k].includes(x))}
  t.holding.links.push(...links);b.holding.links=b.holding.links.filter(x=>!part.links.includes(x));
  for(const a of assets){t.holding.fund[Holding.owner(a)]??=0;if(a.farm)t.holding.fund.agro??=0}
  if(links.length)t.holding.fund.tel??=0;
  Transport.settle(t);Transport.settle(b);
 }
 function retire(s,b){const m=s.market,i=b.market.bot;m.firms.splice(m.firms.indexOf(b),1);m.retired.push(i);(m.returnAt??={})[i]=s.month+M.rules(s).wait;m.watch=m.watch.filter(x=>x!==i);if(m.incoming?.id===i)m.incoming=null}
 function acquire(s,b,cost,key='all',buyer=s,merge=false){const q=offer(s,b,key,buyer);if(!q.ok||cost!==q.cost)return false;
  const start=buyer.lines.length;transfer(b,buyer,q.part);
  if(merge)for(const l of buyer.lines.slice(start))delete l.brand;
  Economy.book(buyer,'investment',cost);
  if(q.full){buyer.debt+=b.debt;Economy.book(buyer,'credit',b.debt);Economy.book(buyer,'investment',b.debt-b.cash);buyer.market.bought++;retire(s,b)}
  else if(q.auction){if(!lots(b).length)s.market.auctions.splice(s.market.auctions.indexOf(b),1)}
  else Economy.book(b,'resale',cost);
  M.report(s,(buyer===s?'Přebíráš':buyer.holding.name+' přebírá')+' • '+b.holding.name+' · '+(q.full?'celá firma':q.auction?'dražba':Holding.branches[key][0])+'.');
  if(s===buyer)M.promote(s);return true;
 }
 function bankrupt(s,b){
  if(M.metrics(b).profit<0&&s.lines.some(l=>l.income>l.spent&&b.lines.some(k=>M.match(s,l,b,k)>.5)))s.market.wins++;
  if(lots(b).length&&!b.safety.cases.length)M.dispatch(s,b,b.holding.name+' • dražba po úpadku','Podívej se na jednotlivé položky v Konkurenci.');
  retire(s,b);if(!b.safety.cases.length&&lots(b).length)s.market.auctions.push(b);M.report(s,b.holding.name+' končí v úpadku.')}
 function validateDeals(s,check,int,list,decode,bot){const m=s.market;
  for(const k of ['watch','auctions','bought'])if(!Object.hasOwn(m,k))m[k]=M.init()[k];
  check(int(m.bought,Economy.END)&&list(m.watch,6)&&new Set(m.watch).size===m.watch.length&&m.watch.every(i=>m.firms.some(b=>b.market.bot===i)));
  check(list(m.auctions,bot?0:6));m.auctions=m.auctions.map(decode);
  check(new Set(m.auctions.map(b=>b.market.bot)).size===m.auctions.length&&m.auctions.every(b=>m.retired.includes(b.market.bot)&&b.market.lost&&b.month<=s.month));
  for(const l of s.lines)check(l.brand==null||typeof l.brand==='string'&&l.brand.length<=42);
 }
 function auctionBid(s,b,buyer,ask,debt){
  const rival=s?.market.firms.find(t=>t!==b&&t!==buyer&&Holding.free(t)>ask*1.6&&t.debt+debt<=M.rules(t).limit);
  return {rival,bid:rival?Math.ceil(ask*1.06):0};
 }
 return {listings,transferLot:transfer,auctionBid,labels,sectors,metrics,parts,lots,offer,acquire,retire,bankrupt,validateDeals};
})());
