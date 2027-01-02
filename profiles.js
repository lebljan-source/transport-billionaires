'use strict';
// Portable saves never contain geometry. Rebuild the original route, not a new shortcut.
globalThis.Profiles=(()=>{
 const G=Transport,E=Economy,names=['Honza','Natálka','Domča'],prefix='tb.world.1.',limit=3000000;
 function check(ok){if(!ok)throw Error('Soubor neobsahuje platnou hru.')}
 function encode(s){return JSON.stringify({format:'TB-1',game:s},(k,v)=>k==='points'?undefined:v)}
 function decode(text,bot=false){
  check(typeof text==='string'&&text.length<=limit);
  const {format,game:s}=JSON.parse(text,(k,v)=>{check(!['__proto__','constructor','prototype'].includes(k));return v});
  if(s&&!Object.hasOwn(s,'assets')){
   s.assets=[];
   for(const b of [s.book,s.annual,...s.past,...s.years])Object.assign(b,{rent:0,retail:0,upkeep:0,resale:0});
  }
  // Dřívější TB-1 účtovala ve stálých jednotkách; nepřepočítat uložené
  // zůstatky podruhé. Nedatované stavby odpisujeme až od převzetí.
  const legacy=s&&!Object.hasOwn(s,'staleCeny');
  if(legacy)s.staleCeny=1900;
  check(s?.staleCeny===1900);
  if(s&&!Object.hasOwn(s,'holding')&&Array.isArray(s.assets))Holding.migrate(s);
  if(!Object.hasOwn(s,"safety"))s.safety=Safety.init();
  if(!Object.hasOwn(s,"press"))s.press=Press.init();
  if(!s.market){s.market=Market.init(1,true);s.racing=false;for(const b of [s.book,s.annual,...s.past,...s.years])b.tax=0}
  s.koleje23??=false;check(typeof s.koleje23==="boolean");
  s.park39??=false;s.towns??={};s.industry??={};s.ad??=null;s.depot??=[];s.plots24??=[];
  check(format==='TB-1'&&s&&Object.keys(G.create()).every(k=>Object.hasOwn(s,k)));
  const int=(n,max=1e15)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  check(s.hra33===undefined||typeof s.hra33==='boolean');
  check(s.narok33===undefined||int(s.narok33)&&s.month>=576&&s.month<1092);
  const list=(a,n)=>Array.isArray(a)&&a.length<=n;
  const dict=x=>!!x&&Object.getPrototypeOf(x)===Object.prototype;
  const city=id=>!!G.place(id)?.pop;
  check(Array.isArray(s.edges)&&s.edges.every(e=>e.double==null||e.kind==='rail'&&typeof e.double==='boolean'));
  Vyvoj.validate(s,check,int);Scenare.validate(s,check,int);check(s.market.auto29==null||Obnova.ages.includes(s.market.auto29));
  check(dict(s.towns)&&Object.entries(s.towns).every(([id,r])=>!bot&&city(id)&&dict(r)&&int(r.start,s.month)&&r.start+36<=E.END&&int(r.count,3)&&r.count>0&&int(r.gain)&&r.gain>0&&int(r.prior)&&r.gain+r.prior<=2*G.place(id).pop));
  for(const b of [s.book,s.annual,...s.past,...s.years])if(!Object.hasOwn(b,"compensation"))b.compensation=0;
  const ledger=x=>dict(x)&&x.compensation>=0&&x.compensation<=x.run&&Object.keys(E.init().book).every(k=>Number.isSafeInteger(x[k]));
  const cargo=["kontejnery",G.people,G.mail,"zboží",...Object.keys(G.recipes),...G.products,...Farms.cargo];
  const bin=x=>dict(x)&&Object.entries(x).every(([k,n])=>cargo.includes(k)&&Number.isFinite(n)&&n>=0);
  check(int(s.month,E.END)&&Number.isFinite(s.time)&&s.time>=0&&Math.floor(s.time/E.MONTH)===s.month&&s.time<=E.END*E.MONTH);
  const m=s.market;check(dict(m)&&int(m.difficulty,3)&&typeof m.classic==="boolean"&&(!m.classic||m.difficulty===1)&&int(m.distress,6)&&m.lost===(m.distress===6||!!m.sale)&&typeof m.layer==="boolean"&&[.8,1,1.25].includes(m.price));
  check(list(m.news,16)&&m.news.every(x=>int(x.month,s.month)&&typeof x.text==="string"&&x.text.length<=240));
  check(int(s.version)&&int(s.next)&&s.next>0&&int(s.debt,Market.rules(s).limit)&&s.debt%50000===0&&int(Math.abs(s.cash))&&typeof s.cash==='number'&&int(s.record)&&int(s.income));
  check(ledger(s.book)&&ledger(s.annual)&&list(s.past,12)&&s.past.every(ledger)&&list(s.years,251)&&s.years.length===Math.floor(s.month/12)&&s.years.every(ledger));
  for(const x of [s.service,s.growth])check(dict(x)&&Object.entries(x).every(([k,n])=>city(k)&&int(n)));
  check(bin(s.delivered)&&dict(s.stocks)&&Object.entries(s.stocks).every(([k,x])=>(G.place(k)||/^t\d+$/.test(k))&&bin(x)));
  check(typeof s.racing==='boolean'&&list(s.rivals,2)&&s.rivals.length===2&&s.rivals.every(r=>int(r.cash)&&list(r.hubs,16)&&r.hubs.every(city)));
  check(!s.last||int(s.last.value)&&int(s.last.total??0)&&cargo.includes(s.last.cargo)&&int(s.last.n)&&Number.isFinite(s.last.time));
  check(list(s.stops,2000)&&list(s.edges,2000)&&list(s.lines,500));
  check(list(s.assets,500));
  for(const a of [...s.stops,...s.edges,...s.lines,...(s.port?[s.port]:[])]){
   if(legacy)a.built=a.born??s.month;
   check(int(a.built,s.month));
  }
  for(const a of s.assets){
   check(dict(a)&&city(a.pid)&&Object.hasOwn(Realty.types,a.kind)&&int(a.dir,7)&&Math.hypot(a.x,a.z)<4.8&&Number.isFinite(a.x)&&Number.isFinite(a.z));
   if(a.farm!=null)check(Land.lot(a)&&!a.lease&&Farms.choices(a).includes(a.farm));
   if(a.batch!=null)check(Farms.output(a)&&int(a.batch.n,480)&&Number.isFinite(a.batch.at)&&a.batch.at>=0&&a.batch.at<=s.time);
   if(a.harvest!=null)check(int(a.harvest));
   if(Land.lot(a))check(typeof a.lease==='boolean'&&list(a.history,251)&&a.history.every(v=>int(v))&&a.ready<=s.month);
   check([a.nx,a.nz].every(v=>Land.lot(a)?int(v,6)&&v>0:a.kind==="quarter"?int(v,6)&&v>=2:v===1));
   check(int(a.ready,s.month+Realty.types[a.kind].months)&&int(a.occ,100)&&int(a.goods,3*Realty.types[a.kind].need)&&a.pop>0&&a.cost>0);
   for(const v of [a.served,a.rent,a.sales,a.run,a.pop,a.cost])check(int(v));
   a.y=World.height(G.place(a.pid),a.x,a.z)+.009;
  }
  const ids=new Set(),track=new Map();let total=0;
  for(const x of [...s.stops,...s.edges,...s.lines]){check(int(x.id,s.next-1)&&x.id&&!ids.has(x.id));ids.add(x.id)}
  for(const a of s.stops){
   check(a.third===undefined||a.third===true&&a.expanded===true);
   check(a.label38===undefined||typeof a.label38==='string'&&a.label38.length>0&&a.label38.length<=36&&!/[<>\x00-\x1f]/.test(a.label38));
   check(G.place(a.pid)&&Object.hasOwn(G.stopTypes,a.kind)&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.hypot(a.x,a.z)<6);
   check(a.dir===undefined||int(a.dir*4,31));a.y=a.kind==='sea'?0:World.height(G.place(a.pid),a.x,a.z)+.017}
  if(s.port!==null){const r=s.port,a=G.stop(s,r.id);check(a?.kind==='air'&&city(r.pid)&&a.pid===r.pid&&typeof r.ready==='boolean'&&list(r.regions,6)&&r.regions.every(x=>typeof x==='string')&&int(r.ocel)&&int(r.palivo)&&int(r.cestující))}
  for(const e of s.edges){const a=G.stop(s,e.a),b=G.stop(s,e.b);if(e.remote){check(e.lane==null||Number.isFinite(e.lane)&&Math.abs(e.lane)<2);if(s.market.bot!=null)e.lane??=.18*(1+s.market.bot);
    check(a&&b&&a.pid===e.pid&&a.pid!==b.pid&&a.kind===e.kind&&b.kind===e.kind&&['road','rail'].includes(e.kind)&&(e.mode===e.kind||e.mode==='fast'&&e.kind==='rail'));
    check(list(e.nodes,4096)&&e.nodes.length>=2&&e.nodes.every(v=>Number.isFinite(v.lat)&&Math.abs(v.lat)<=89.99&&Number.isFinite(v.lon)&&Math.abs(v.lon)<=180));
    check(World.distance(e.nodes[0],G.place(a.pid))<.001&&World.distance(e.nodes.at(-1),G.place(b.pid))<.001);
    for(let i=1;i<e.nodes.length;i++){total+=1+Math.ceil(World.distance(e.nodes[i-1],e.nodes[i])/5);check(total<500000)}
    const m=e.historic&&e.nodes.length===2?Cesta.spoj(a,b,true):e.aligned?Poloha.remote(e,a,b):Corridor.measure(e.nodes,e.mode);check(m&&m.km>0);Object.assign(e,m,{points:e.nodes});track.set(e.id,e);continue;
   }
   check(a&&b&&a.pid===e.pid&&b.pid===e.pid&&['road','rail'].includes(e.kind)&&e.kind===a.kind&&a.kind===b.kind&&G.dist(a,b)>=.22);
   Object.assign(e,G.profile(G.place(e.pid),a,b,e.kind));track.set(e.id,e)}
  for(const x of [...s.stops,...s.edges])check(x.expanded===undefined||x.expanded===true);
  Zazemi.migrate(s,check,int);
 for(const l of s.lines){const a=G.stop(s,l.a),b=G.stop(s,l.b);
   check(a&&b&&a!==b&&(l.via?list(l.via,16)&&cargo.includes(l.cargo):G.options(a,b,l.vehicle).includes(l.cargo))&&E.allowed(s,l.vehicle,a,b)&&list(l.edges,l.via?32000:2000));
   if(l.picked!=null)check(Number.isFinite(l.picked)&&l.picked>=0&&l.picked<=s.time);
   for(const k of ["volume","boardA","boardB"])if(l[k]!=null)check(int(l[k]));
   for(const k of ["fraction","tonnesRest","fareRest"])if(l[k]!=null)check(Number.isFinite(l[k])&&l[k]>=0&&l[k]<1);
   check([undefined,1,.8,1.25].includes(l.tariff)&&[undefined,1,.5].includes(l.frequency));
   delete l.comfort;delete l.transfers;
   check((l.full===undefined||typeof l.full==='boolean'&&(!l.full||!!l.mix||!Demand.human(l.cargo)))&&(l.held===undefined||int(l.held,100000)));
   if(l.spoiled!=null)check(int(l.spoiled));
   const x=Sizes.current(l);check(x&&x.year<=E.year(s));
   check(int(l.seats29??0)&&int(l.used29??0,l.seats29??0));
   check(int(l.born,s.month)&&int(l.spent)&&int(l.trips)&&int(l.income)&&int(l.load,x.capacity)&&[1,-1].includes(l.dir));
   check(Number.isFinite(l.wait)&&l.wait>=0&&l.wait<=1.6&&Number.isFinite(l.t)&&l.t>=0&&l.t<=1);
   Smes.validate(s,l,x,check,int,cargo);
   if(l.via){Linky.restore(s,l,check);l.duration*=1+Math.min(1.5,Math.max(0,E.age(s,l)*Market.rules(s).wear/x.life-1)*.5);continue}
   const path=l.edges.map(id=>track.get(id));check(path.every(Boolean)&&new Set(path).size===path.length);
   for(const e of path){total+=e.points.length;check(total<500000)}
   const r=G.route({edges:path},a,b);check(!r.error&&r.edges.length===path.length);
   check(!Sizes.needs(s,a,b,r,x).cost);Object.assign(l,r);Cesta.dopln(s,l,a,b);Sizes.setup(l,l,x);
   if(l.pass)check(dict(l.pass)&&(l.pass.owner===-1||int(l.pass.owner,5))&&int(l.pass.edge));
   l.duration=l.base*(1+Math.min(1.5,Math.max(0,E.age(s,l)*Market.rules(s).wear/x.life-1)*.5));
  }
  Safety.validate(s,check,int,list,dict);Reklama.validate(s,check,int,list,dict);
  if(s.claims40!==undefined)check(list(s.claims40,12)&&s.claims40.every(c=>c&&int(c.due,s.month+12)&&c.due>s.month&&int(c.amount)));
  Press.validate(s,check,int,list);Obsluha.validatePlants(s,check,int,dict);
  Holding.validate(s,check,int,list,dict);
  check((s.holding.color===undefined||Cesta.colors.includes(s.holding.color))&&(s.holding.mark===undefined||int(s.holding.mark,2)));Telecom.validate(s,check,int);
  if(m.local)check(bot&&G.place(m.local.pid)&&int(m.local.capital)&&typeof m.local.name==='string'&&m.local.name.length<=42);
  if(m.serial!=null)check(int(m.serial,6*E.END));
  if(m.returnAt!=null)check(dict(m.returnAt)&&Object.entries(m.returnAt).every(([i,v])=>m.retired.includes(+i)&&int(v,E.END+24)));
  if(m.trial!==undefined)check(m.trial===true&&!bot&&!s.racing&&m.difficulty===0&&!m.firms.length);
  check(list(m.firms,bot?0:Market.rules(s).count)&&list(m.retired,6));
  check(bot?int(m.bot,5)&&!s.racing:m.bot==null);
  const ids19=[...m.retired];m.firms=m.firms.map(x=>{
   const b=decode(encode(x),true);ids19.push(b.market.bot);
   check(b.month===s.month&&b.time===s.month*E.MONTH&&b.market.difficulty===m.difficulty&&b.market.classic===m.classic);return b;
  });
  check(ids19.every(i=>int(i,Market.rules(s).count-1))&&new Set(ids19).size===ids19.length);
  check(list(s.plots24||[],4000));for(const a of s.plots24||[])check(city(a.pid)&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&a.m2>0&&a.m2<=80000&&int(a.limit));
  for(const x of [...s.edges,...s.stops])check((x.idle==null||typeof x.idle==='boolean')&&(x.listed==null||int(x.listed,s.month)));
  Depo.validate(s,ids,check,int,list,cargo);
  Market.validateDeals(s,check,int,list,x=>decode(encode(x),true),bot);
  Market.validateCareer(s,check,int,list);
  Market.bind(s);if(!bot&&!s.koleje23)Cesta.oddel(s);s.koleje23=true;Napojeni.migrate(s);return s;
 }
 function store(storage){
  const key=i=>{check(Number.isInteger(i)&&names[i]);return prefix+i};
  return {current(){const i=Number(storage.getItem(prefix+'active'));return names[i]?i:0},
   select(i){key(i);storage.setItem(prefix+'active',String(i))},
   read(i){const text=storage.getItem(key(i));return text===null?G.create('trial'):decode(text)},
   save(i,s){const text=encode(s);check(text.length<=limit);storage.setItem(key(i),text)}};
 }
 return {names,store,encode,decode,limit};
})();
