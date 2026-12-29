'use strict';
// Portable saves never contain geometry. Rebuild the original route, not a new shortcut.
globalThis.Profiles=(()=>{
 const G=Transport,E=Economy,names=['Honza','Natálka','Domča'],prefix='tb.world.1.',limit=3000000;
 function check(ok){if(!ok)throw Error('Soubor neobsahuje platnou hru.')}
 function encode(s){return JSON.stringify({format:'TB-1',game:s},(k,v)=>k==='points'?undefined:v)}
 function decode(text){
  check(typeof text==='string'&&text.length<=limit);
  const {format,game:s}=JSON.parse(text,(k,v)=>{check(!['__proto__','constructor','prototype'].includes(k));return v});
  check(format==='TB-1'&&s&&Object.keys(G.create()).every(k=>Object.hasOwn(s,k)));
  const int=(n,max=1e15)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const list=(a,n)=>Array.isArray(a)&&a.length<=n;
  const dict=x=>!!x&&Object.getPrototypeOf(x)===Object.prototype;
  const city=id=>!!G.place(id)?.pop;
  const ledger=x=>dict(x)&&Object.keys(E.init().book).every(k=>Number.isSafeInteger(x[k]));
  const cargo=[G.people,G.mail,...Object.keys(G.recipes),...G.products];
  const bin=x=>dict(x)&&Object.entries(x).every(([k,n])=>cargo.includes(k)&&Number.isFinite(n)&&n>=0);
  check(int(s.month,E.END)&&Number.isFinite(s.time)&&s.time>=0&&Math.floor(s.time/E.MONTH)===s.month&&s.time<=E.END*E.MONTH);
  check(int(s.version)&&int(s.next)&&s.next>0&&int(s.debt,500000)&&s.debt%50000===0&&int(Math.abs(s.cash))&&typeof s.cash==='number'&&int(s.record)&&int(s.income));
  check(ledger(s.book)&&ledger(s.annual)&&list(s.past,12)&&s.past.every(ledger)&&list(s.years,251)&&s.years.length===Math.floor(s.month/12)&&s.years.every(ledger));
  for(const x of [s.service,s.growth])check(dict(x)&&Object.entries(x).every(([k,n])=>city(k)&&int(n)));
  check(bin(s.delivered)&&dict(s.stocks)&&Object.entries(s.stocks).every(([k,x])=>(G.place(k)||/^t\d+$/.test(k))&&bin(x)));
  check(typeof s.racing==='boolean'&&list(s.rivals,2)&&s.rivals.length===2&&s.rivals.every(r=>int(r.cash)&&list(r.hubs,16)&&r.hubs.every(city)));
  check(!s.last||int(s.last.value)&&cargo.includes(s.last.cargo)&&int(s.last.n)&&Number.isFinite(s.last.time));
  check(list(s.stops,2000)&&list(s.edges,2000)&&list(s.lines,500));
  const ids=new Set(),track=new Map();let total=0;
  for(const x of [...s.stops,...s.edges,...s.lines]){check(int(x.id,s.next-1)&&x.id&&!ids.has(x.id));ids.add(x.id)}
  for(const a of s.stops){check(G.place(a.pid)&&Object.hasOwn(G.stopTypes,a.kind)&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.hypot(a.x,a.z)<6);
   a.y=a.kind==='sea'?0:World.height(G.place(a.pid),a.x,a.z)+.017}
  if(s.port!==null){const r=s.port,a=G.stop(s,r.id);check(a?.kind==='air'&&city(r.pid)&&a.pid===r.pid&&typeof r.ready==='boolean'&&list(r.regions,6)&&r.regions.every(x=>typeof x==='string')&&int(r.ocel)&&int(r.palivo)&&int(r.cestující))}
  for(const e of s.edges){const a=G.stop(s,e.a),b=G.stop(s,e.b);check(a&&b&&a.pid===e.pid&&b.pid===e.pid&&['road','rail'].includes(e.kind)&&e.kind===a.kind&&a.kind===b.kind&&G.dist(a,b)>=.22);
   Object.assign(e,G.profile(G.place(e.pid),a,b,e.kind));track.set(e.id,e)}
  for(const l of s.lines){const a=G.stop(s,l.a),b=G.stop(s,l.b);
   check(a&&b&&a!==b&&G.options(a,b,l.vehicle).includes(l.cargo)&&E.allowed(s,l.vehicle,a,b)&&list(l.edges,2000));
   check(int(l.born,s.month)&&int(l.spent)&&int(l.trips)&&int(l.income)&&int(l.load,G.fleet[l.vehicle][3])&&[1,-1].includes(l.dir));
   check(Number.isFinite(l.wait)&&l.wait>=0&&l.wait<=1.6&&Number.isFinite(l.t)&&l.t>=0&&l.t<=1);
   const path=l.edges.map(id=>track.get(id));check(path.every(Boolean)&&new Set(path).size===path.length);
   for(const e of path){total+=e.points.length;check(total<500000)}
   const r=G.route({edges:path},a,b);check(!r.error&&r.edges.length===path.length);
   const [,,speed,capacity,price]=G.fleet[l.vehicle],base=Math.max(3,Math.log1p(r.km)*220/speed);
   Object.assign(l,r,{speed,capacity,cost:price+r.fee,base,duration:base*(1+Math.min(1.5,Math.max(0,E.age(s,l)/E.life(l.vehicle)-1)*.5))});
  }
  return s;
 }
 function store(storage){
  const key=i=>{check(Number.isInteger(i)&&names[i]);return prefix+i};
  return {current(){const i=Number(storage.getItem(prefix+'active'));return names[i]?i:0},
   select(i){key(i);storage.setItem(prefix+'active',String(i))},
   read(i){const text=storage.getItem(key(i));return text===null?G.create():decode(text)},
   save(i,s){const text=encode(s);check(text.length<=limit);storage.setItem(key(i),text)}};
 }
 return {names,store,encode,decode,limit};
})();
