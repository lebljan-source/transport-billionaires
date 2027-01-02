'use strict';
// Místní km, směry TB-9 (1 = 45°). Přístup je součástí stanice, nikoli nová placená hrana.
globalThis.Napojeni=(()=>{
 const step=d=>((Math.round(d*4)%32+32)%32)/4;
 const side=a=>a.kind==='sea'?4:-2;
 const front=a=>Transport.exit({...a,dir:(a.dir??a.face??2)+side(a)},a.kind==='sea'?.33:a.kind==='air'?.31:.28);
 const xy=([x,z])=>({x,z});
 const group=(s,a)=>{
  const G=Transport,local=s.stops.filter(b=>b.pid===a.pid&&!b.idle);
  const feeder=b=>b.kind==='road'||b.kind==='rail'&&b.tramStop===true;
  function main(b){if(!feeder(b))return b;
   let best=b,d=.61;for(const c of local)if(!feeder(c)&&G.dist(b,c)<d){best=c;d=G.dist(b,c)}return best}
  const m=main(a);return [m,...local.filter(b=>b!==m&&main(b)===m)];
 };
 function hub(s,a){const g=group(s,a);return g[0].kind!=='road'&&s.lines.filter(l=>(l.via||[l.a,l.b]).some(i=>g.some(b=>b.id===i))).length>1}
 function name(s,a){if(a.label38)return a.label38;const g=group(s,a);return (hub(s,a)?'Uzel '+g[0].id+' · ':g.length>1?'Přestup '+g[0].id+' · ':'')+(a.repair?'⚠ upravit · ':'')+(a.tramStop?'Tramvajová zastávka':a.kind==='rail'&&cargo(s,a)?'Nákladové nádraží':Transport.stopTypes[a.kind][0])+' '+a.id}
 const plants=(s,a)=>s.assets.filter(b=>b.pid===a.pid&&(Realty.producer(b)||b.farm)&&Transport.dist(a,b)<=.95);
 function cargo(s,a){return !Transport.place(a.pid).pop||plants(s,a).length>0||s.lines.some(l=>!Demand.human(l.cargo)&&(l.via||[l.a,l.b]).includes(a.id))}
 function sites(s,p){return p.pop?Monuments.active(p,Economy.year(s)).map(({model},j)=>{const [x,z]=Corridor.pozice[model]||[.43+j*.53,-.42];return {x,z}}):[]}
 function collision(s,p,a){
  const G=Transport,landmarks=sites(s,p),others=Market.others(s),sea=a.kind==='sea';
  if(!G.directions(p,a,[a.dir]).length)return sea?'Molo musí směřovat do vody.':'Dráha potřebuje rovnou souš.';
  const length=a.kind==='air'?.35:a.kind==='rail'?.17:.11;
  for(let i=-3;i<=3;i++)for(const dz of [-.055,.055,.17,.24]){
   const q=G.exit({...G.exit(a,length*i/3),dir:a.dir+side(a)},dz);
   if(!sea&&World.wet(p,q.x,q.z))return 'Obrys zasahuje do vody.';
   if(landmarks.some(t=>G.dist(q,t)<.125))return 'Překáží městská dominanta.';
   if(Realty.conflict(s,p,q,.03))return 'Překáží budova.';
   if(others.some(t=>t.assets.some(b=>b.pid===p.id&&Realty.covers(b,q.x,q.z,.03))||t.stops.some(b=>b.pid===p.id&&G.dist(q,b)<.12)))return 'Cizí pozemek nebo stanice.';
  }
 }
 function streets(s,p,q){
  const G=Transport,year=Economy.year(s),list=[];
  function segment(a,b,source){const d=G.dist(a,b);if(!d)return;
   const t=World.clamp(((q.x-a.x)*(b.x-a.x)+(q.z-a.z)*(b.z-a.z))/(d*d),0,1),v=G.point(a,b,t);
   list.push({x:v.x,z:v.z,d:G.dist(q,v),source,dir:step(Math.atan2(b.x-a.x,a.z-b.z)*4/Math.PI)})}
  for(const e of s.edges)if(!e.remote&&e.pid===p.id&&e.kind==='road')for(let i=1;i<e.points.length;i++)segment(e.points[i-1],e.points[i],'silnice');
  const map=p.pop&&globalThis.Plany?.get(p);
  if(map)for(const r of map.roads){if(r.bridge||r.from>year||Math.max(Math.abs(r.x),Math.abs(r.z))>3.37)continue;
   for(let i=1;i<r.v.length;i++)segment(xy(r.v[i-1]),xy(r.v[i]),'ulice')}
  // Podniková brána, případně obecní páteř v sídle bez dostupného plánku.
  if(!map||!list.length){
   if(p.pop){for(let i=-8;i<=8;i++)for(const d of [0,1]){
    const v=h=>d?{x:h,z:i*.24}:{x:i*.24,z:h};segment(v(-2),v(2),"obec");
   }}else for(const z of [-.1,0,.1])segment({x:-.4,z},{x:.4,z},"závod");
  }
  return list.sort((a,b)=>a.d-b.d);
 }
 function link(s,p,a){
  const G=Transport,q=front(a),others=Market.others(s);
  const forbidden=v=>Realty.conflict(s,p,v,.018)||others.some(b=>b.assets.some(t=>t.pid===p.id&&Realty.covers(t,v.x,v.z,.018)));
  for(const t of streets(s,p,q).slice(0,40)){
   if(t.d>4.5||World.wet(p,t.x,t.z))continue;
   const n=Math.ceil(t.d/.04)||1;let bridge=0,blocked=false;
   for(let i=0;i<=n;i++){const u=G.point(q,t,i/n);if(forbidden(u)){blocked=true;break}if(World.wet(p,u.x,u.z))bridge+=t.d/n}
   if(blocked||bridge>.68)continue;
   const km=Math.max(0,t.d-.12),cost=Math.ceil(km*320+bridge*740);
   return {x:t.x,z:t.z,source:t.source,dir:t.dir,km,cost,bridge};
  }
 }
 function connect(s,a){const p=Transport.place(a.pid);let v=link(s,p,a);
  if(!v&&a.dir==null)for(const dir of [6,4,0]){v=link(s,p,{...a,dir});if(v){a.face=dir;break}}
  if(v){a.access=v;delete a.repair}else{delete a.access;a.repair=true}return v}
 function migrate(s){for(const a of s.stops){const v=a.access;
   if(!v||![v.x,v.z,v.cost,v.km,v.bridge].every(Number.isFinite)||Math.hypot(v.x,v.z)>6||v.cost<0||!["silnice","ulice","obec","závod"].includes(v.source))connect(s,a);
  }}
 return {hub,group,front,side,step,name,cargo,plants,collision,streets,connect,migrate};
})();
