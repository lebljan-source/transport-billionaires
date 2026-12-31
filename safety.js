'use strict';
// Pravděpodobnosti jsou herní odhady na linku a měsíc. Stejná hra = stejný hod.
globalThis.Safety=(()=>{
 const init=()=>({accidents:true,maintenance:1,vehicles:false,property:false,liability:false,resilient:false,reputation:100,next:1,cases:[],effects:{}});
 const severity=s=>[.22,.65,.85,1][s.market.difficulty],rate=s=>[.09,.55,.82,1][s.market.difficulty];
 const names={war:'Poškození infrastruktury',quake:'Zemětřesení',flood:'Povodeň',wind:'Vichřice',snow:'Sněhová kalamita',dry:'Sucho',crop:'Neúroda',rail:'Srážka vlaků',bus:'Srážka autobusů',road:'Srážka aut',cross:'Nehoda na přejezdu',derail:'Vykolejení',air:'Letecké neštěstí',sea:'Ztroskotání lodi'};
 const seismic=new Set('Tokio|Ōsaka|Nagoya|Kóbe|Sendai|Jokohama|Kjóto|San Francisco|Los Angeles|San Diego|Seattle|Vancouver|Anchorage|Wellington|Christchurch|Jakarta|Manila|Tchaj-pej|Istanbul|Izmir|Athény|Lisabon|Neapol|Santiago|Lima|Quito|Bogotá|Mexico City|Ciudad de México|Teherán|Káthmándú|Port-au-Prince|Bukurešť|Reykjavík|Alžír'.split('|'));
 function hazards(p,month){const m=(month+(p.lat<0?6:0))%12,lat=Math.abs(p.lat),a=['wind'];
  if(seismic.has(Chronicle.key(p)))a.push('quake');
  if(['Praha','Paříž','Londýn','New York','Vídeň','Drážďany','Hamburk','Bangkok','Šanghaj','Tokio','Dháka'].includes(p.name))a.push('flood');
  if(lat>=42&&(m<3||m>10))a.push('snow');
  if(lat<55&&(lat<28||m>=4&&m<=8))a.push('dry','crop');return a;
 }
 function roll(s,id,salt=0){let n=Math.imul(s.month+1,0x9e3779b1)^Math.imul(id+101,0x85ebca6b)^Math.imul((s.market.bot??-1)*31+salt+97,0xc2b2ae35);n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b);return ((n^n>>>16)>>>0)/4294967296}
 const pid=(s,l)=>Transport.stop(s,l.a).pid;
 function crossing(s,l){if(l.separated)return false;
  const turn=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  for(const e of s.edges)if(!e.remote&&l.edges.includes(e.id)&&['rail','road'].includes(e.kind))for(const d of s.edges){
   if(d.remote||e.pid!==d.pid||d.kind===(e.kind)||!['rail','road'].includes(d.kind))continue;
   for(let i=1;i<e.points.length;i++){const a=e.points[i-1],b=e.points[i];if([a,b].some(x=>['bridge','tunnel'].includes(x.form)))continue;
    for(let j=1;j<d.points.length;j++){const c=d.points[j-1],f=d.points[j];if([c,f].some(x=>['bridge','tunnel'].includes(x.form)))continue;
     if(turn(a,b,c)*turn(a,b,f)<=0&&turn(c,f,a)*turn(c,f,b)<=0&&Math.max(a.x,b.x)>=Math.min(c.x,f.x)&&Math.max(c.x,f.x)>=Math.min(a.x,b.x)&&Math.max(a.z,b.z)>=Math.min(c.z,f.z)&&Math.max(c.z,f.z)>=Math.min(a.z,b.z))return true;
    }
   }
  }return false;
 }
 function peers(s,l){return s.lines.filter(x=>x!==l&&(l.edges.some(id=>x.edges.includes(id))||[l.a,l.b].some(id=>id===x.a||id===x.b)))}
 const blocked=(s,l)=>!!(l.damage||Valky.restriction(s,l)||s.safety?.cases.length&&(l.via?.some(id=>Transport.stop(s,id)?.damage)||Transport.stop(s,l.a)?.damage||Transport.stop(s,l.b)?.damage||s.edges.some(e=>e.damage&&l.edges.includes(e.id))));
 function risk(s,l){const a=s.safety;if(!a.accidents||blocked(s,l))return 0;
  const v=Sizes.current(l),age=Economy.age(s,l)/v.life,year=Economy.year(s),id=pid(s,l),weather=a.effects[id]?.until>s.month;
  const era=year<1930?1.65:year<1960?1.25:year<1990?.8:year<2020?.5:.32;
  const kind=Economy.family[l.vehicle],factor=kind==='plane'?(year<1950?1.75:year<1980?.55:.09):kind==='ship'?.65:kind==='train'?.75:1;
  const crowd=peers(s,l).reduce((n,x)=>n+(x.frequency??1),0);
  return Math.min(.09,.00019*rate(s)*factor*era*(1+Math.min(12,age*age*2))*(1+(100-v.reliability)*.048)*[2.2,1,.43][a.maintenance]*(1+(kind==='train'?.3:.48)*crowd+.18*Kapacita.delay(s,l))*(l.frequency??1)*(l.signals?.48:1)*(1-.45*Telecom.signal(s,id))*(crossing(s,l)?2.4:1)*(weather?2.3:1));
 }
 function type(s,l){const v=Economy.family[l.vehicle];if(v==='plane')return 'air';if(v==='ship')return 'sea';if(crossing(s,l)&&roll(s,l.id,16)<.6)return 'cross';
  if(v==='train'||v==='tram')return peers(s,l).length&&roll(s,l.id,19)<.7?'rail':'derail';return v==='bus'&&peers(s,l).some(x=>Economy.family[x.vehicle]==='bus')?'bus':'road'}
 const effect=(s,id)=>s.safety?.effects[id],impact=(s,id)=>effect(s,id)?.until>s.month?effect(s,id).scale:1;
 function demand(s,l){if(!s.safety)return 1;if(blocked(s,l))return 0;return (l.fear>s.month?.54:1)*(.5+s.safety.reputation/200)*Math.min(impact(s,pid(s,l)),impact(s,Transport.stop(s,l.b).pid))}
 function claim(s,id,k,objects,vehicle,liability,loss){const a=s.safety,num=a.next++,month=s.month;
  let building=0;for(const o of objects){o.damage=num;if(!o.vehicle)building+=Math.max(120,Math.round((o.cost||Transport.stopTypes[o.kind]?.[1]||2400)*.14*severity(s)*(a.resilient?.38:1)))}
  const refund=(price,insured)=>insured?Math.floor(price*(k==='war'?.25:.8)):0;
  const compensation=liability-refund(liability,a.liability),cover=refund(vehicle,a.vehicles)+refund(building,a.property);
  if(compensation)Economy.book(s,'run',compensation);
  const c={num,pid:id,k,month,due:vehicle+building-cover,cover:cover+liability-compensation,compensation,loss};
  if(c.due)a.cases.push(c);Transport.settle(s);
  const text=k==='war'?'V oblasti je poškozená stavba. Pojištění kryje nejvýše čtvrtinu opravy.':liability?`Provoz je zastaven. Na místě zasahují záchranné složky. Dopravce poskytuje pomoc a hradí odškodné. ${loss?'Vozidlo nelze opravit.':'Vozidlo potřebuje opravu.'}`:`Oblast hlásí výpadky a dočasný pokles poptávky.${c.due?' Poškozený majetek čeká na opravu.':''} Úroda může být nižší.`;
  const story={month,pid:id,headline:names[k],text,tag:'Herní událost · tvůj holding',action:7};Press.publish(s,story);
  return c;
 }
 function crash(s,l,k=type(s,l)){
  const a=s.safety;if(!a.accidents||!s.lines.includes(l)||blocked(s,l))return false;
  const id=pid(s,l),e=s.edges.find(x=>l.edges.includes(x.id)),price=Sizes.current(l).price,loss=s.market.difficulty!==0;
  l.wreck=loss;l.load=0;Smes.clear(l);if(l.manifest)l.manifest=[];l.fear=s.month+1+Math.ceil(12*severity(s));a.reputation=Math.max(0,a.reputation-Math.ceil(35*severity(s)));
  const list=[l];if(e)list.push(e);else list.push(Transport.stop(s,l.a));
  return claim(s,id,k,list,loss?price:Math.ceil(.09*price),Math.ceil((1000+.18*price)*severity(s)),loss);
 }
 function warDamage(s,o){if(o.damage||!s.safety.accidents)return false;
  const id=[o.pid,o.to].find(id=>Valky.live(Valky.at(s,id)));
  return id?claim(s,id,'war',[o],0,0,false):false;
 }
 function disaster(s,p,k){const a=s.safety;if(!hazards(p,s.month).includes(k)||impact(s,p.id)<1)return false;
  const crop=['dry','crop'].includes(k),affected=o=>!o.damage&&(o.pid===p.id||o.to===p.id);
  const objects=crop?[]:[...s.stops,...s.edges,...s.assets,...s.holding.links.filter(o=>!Telecom.sat(o))].filter(affected);
  const items=objects.filter((o,i)=>!i||!a.resilient||roll(s,i,11)>.65);
  a.effects[p.id]={until:s.month+(crop?9:5),scale:1-.38*severity(s)*(a.resilient?.5:1),crop};
  return claim(s,p.id,k,items,0,0,false);
 }
 function repair(s,c){const a=s.safety;if(!a.cases.includes(c)||Holding.free(s)<c.due||s.market.lost)return false;
  Economy.book(s,'run',c.due);for(const o of [...s.lines,...s.stops,...s.edges,...s.assets,...s.holding.links])if(o.damage===c.num){delete o.damage;if(o.wreck){o.born=s.month;o.duration=o.base}delete o.wreck}
  a.cases.splice(a.cases.indexOf(c),1);Transport.settle(s);return true;
 }
 function premium(s){const a=s.safety;let n=0;
  for(const l of s.lines){const price=Sizes.current(l).price;n+=price*([0,0,.00062][a.maintenance]+(a.vehicles?.00049:0)+(a.liability?.00018:0)+(l.signals?.00012:0))}
  if(a.property||a.resilient)for(const o of [...s.stops,...s.edges,...s.assets,...s.holding.links])n+=(o.cost||Transport.stopTypes[o.kind]?.[1]||0)*((a.property?.00016:0)+(a.resilient?.00025:0));return Math.ceil(n)
 }
 function close(s){const a=s.safety,bot=s.market.bot!=null;
  if(bot)for(const c of [...a.cases])repair(s,c);
  a.reputation=Math.min(100,a.reputation+2+(Reklama.active(s)?Math.ceil(8*Reklama.strength(s.ad)):0));for(const [id,v] of Object.entries(a.effects))if(v.until<=s.month)delete a.effects[id];
  const n=premium(s);if(n)Economy.book(s,'run',n);
  if(!s.stops.length&&!s.assets.length&&!s.holding.links.length)return;
  if(roll(s,0,4)<.0012*rate(s)){
   const ids=[...new Set([...s.stops,...s.assets,...s.holding.links].map(x=>x.pid))],pick=(arr,i)=>arr[Math.floor(arr.length*roll(s,0,i))],p=Transport.place(pick(ids,6));
   const h=hazards(p,s.month).filter(k=>!['crop','dry'].includes(k)||s.assets.some(x=>x.pid===p.id&&x.farm));disaster(s,p,pick(h,7));
  }
  if(a.accidents)for(const l of s.lines){const r=roll(s,l.id);if(r<.09&&r<risk(s,l)){crash(s,l);break}}
 }
 function validate(s,check,int,list,dict){const a=s.safety;check(dict(a)&&int(a.maintenance,2)&&int(a.next)&&a.next>0&&int(a.reputation,100)&&list(a.cases,7000)&&dict(a.effects));
  for(const k of ['vehicles','property','liability','resilient','accidents'])check(typeof a[k]==='boolean');
  const ids=new Set();for(const c of a.cases){check(dict(c)&&int(c.num,a.next-1)&&c.num>0&&!ids.has(c.num)&&Transport.place(c.pid)&&Object.hasOwn(names,c.k)&&int(c.month,s.month)&&int(c.due)&&c.due>0&&int(c.cover)&&int(c.compensation)&&typeof c.loss==='boolean');ids.add(c.num)}
  for(const [id,v] of Object.entries(a.effects))check(Transport.place(id)&&int(v.until,s.month+9)&&typeof v.scale==='number'&&v.scale>=0&&v.scale<=1&&typeof v.crop==='boolean');
  for(const o of [...s.lines,...s.stops,...s.edges,...s.assets,...s.holding.links])if(o.damage!=null)check(ids.has(o.damage));
  for(const l of s.lines){for(const k of ['signals','separated','wreck'])check(l[k]===undefined||typeof l[k]==='boolean');check(!l.wreck||l.damage);for(const k of ['draftUntil','deliveryUntil'])if(l[k]!==undefined)check(int(l[k],s.month+3));if(l.fear!=null)check(int(l.fear,s.month+13))}
 }
 return {init,validate,close,warDamage,roll,rate,risk,impact,effect,demand,hazards,crossing,blocked,crash,disaster,repair,premium,names};
})();
