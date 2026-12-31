'use strict';
// Majitel je určen příslušností ke grafu, nikoli číslem stanice (to je jen místní).
if(typeof module!=='undefined'&&module.exports){require('./data/terrain');require('./corridor')}
globalThis.Cesta=(()=>{
 const firmy=s=>[s,...Market.others(s)],barva=s=>Market.names[s.market.bot]?.[1]||s.holding.color||'#35e5b3';
 const colors=['#35e5b3','#e32d45','#2677ed','#ff941f','#a449e9','#ffdd29'],marks=['◆','✚','▮▮'];
 const mark=s=>s.market.bot??s.holding.mark??0;
 function paint(s,color,m){if(!colors.includes(color)||!marks.includes(m)||s.market.bot!=null||s.market.lost)return false;
  s.holding.color=color;s.holding.mark=marks.indexOf(m);s.version++;return true}
 // Stejné tři značky ve 3D z kvádrů, ve stejné dávce jako karoserie.
 function badge(B,m,x,y,z,w){const stroke=(a,b,u=0,r=0)=>B(x+w*u,y,z,w*a,w*b,w*.1,'#fffced',0,r);
  if(m%3===0)stroke(.64,.64,0,Math.PI/4);else if(m%3===1){stroke(.9,.28);stroke(.28,.9)}else{stroke(.23,.82,-.21);stroke(.23,.82,.21)}}
 const rev=s=>firmy(s).map(b=>`${b.market.bot}:${Transport.revision(b)}`).join('/');
 function krizeni(s,e){
  const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);
  function protina(a,b,c,d){
   const u=orient(a,b,c),v=orient(a,b,d),w=orient(c,d,a),x=orient(c,d,b);
   return u*v<=0&&w*x<=0&&Math.abs(u-v)>1e-10;
  }
  const xy=p=>({x:World.wrap(p.lon-e.nodes[0].lon),z:p.lat});let n=0;
  for(const t of Market.others(s))for(const k of t.edges){
   if(!!k.remote!==!!e.remote||!e.remote&&k.pid!==e.pid)continue;
   const a=e.remote?e.nodes.map(xy):e.points,b=k.remote?k.nodes.map(xy):k.points;
   if(a.some((u,i)=>i&&b.some((v,j)=>j&&protina(a[i-1],u,b[j-1],v))))n++;
  }return n*1200;
 }
 function spoj(a,b,stary=false){
  const p=Transport.place(a.pid),q=Transport.place(b.pid),kind=a.kind;
  const trasa=Corridor.path(p,q),nodes=(trasa||[p,q]).map(({lat,lon})=>({lat,lon}));
  if(!trasa&&!stary)return null;
  const km=World.distance(p,q),m=Corridor.measure(nodes,kind)||{km,cost:Math.ceil(km*(kind==='road'?75:130)),bridge:0,tunnel:0};
  return {a:a.id,b:b.id,pid:a.pid,kind,mode:kind,remote:true,nodes,points:nodes,...m,...(!trasa?{historic:true}:{})};
 }
 function dopln(s,l,a,b){
  if(!l.external||l.edges.length||!['rail','road'].includes(a.kind))return;
  let e=s.edges.find(e=>e.remote&&[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(b.id));
  if(!e){e=spoj(a,b,true);e.id=s.next++;e.built=l.built;if(l.size==="L"&&a.kind==="road")e.expanded=true;s.edges.push(e);
   // Paušál TB-19 už byl uhrazen. Neúčtovat stejnou částku dvakrát.
   if(s.market.bot!=null)Economy.book(s,'investment',Math.max(0,e.cost-Math.ceil(World.distance(Transport.place(a.pid),Transport.place(b.pid))*(a.kind==='rail'?130:75))));
  }
  l.edges=[e.id];l.km=e.km;l.fee=0;
 }
 // TB-19 mohla položit tutéž stanici do obou grafů. Posunout jen kopii,
 // zachovat ID (včetně škod a účetnictví) a znovu spočítat místní profil.
 function oddel(s){const G=Transport,taken=[...s.stops];
  for(const b of s.market.firms){let changed=false;
   for(const a of b.stops){const p=G.place(a.pid),local=taken.filter(x=>x.pid===p.id);
    if(local.some(x=>G.dist(a,x)<.12)){
     const trial={...b,stops:b.stops.filter(x=>x!==a)};
     for(const z of [.29,-.29,.53,-.53,.81,-.81]){
      const pos={x:a.x,z:a.z+z,dir:a.dir},v=G.plan(trial,p,a.kind,pos).stops?.[0];
      if(!v||local.some(x=>G.dist(v,x)<.22)||b.edges.some(e=>!e.remote&&[e.a,e.b].includes(a.id)&&G.dist(v,G.stop(b,e.a===a.id?e.b:e.a))<.22))continue;
      Object.assign(a,v);changed=true;break;
     }
    }taken.push(a);
   }
   if(changed){for(const e of b.edges)if(!e.remote)Object.assign(e,G.profile(G.place(e.pid),G.stop(b,e.a),G.stop(b,e.b),e.kind));
    for(const l of b.lines)if(!l.external){const [a,z]=Market.ends(b,l),r=G.route({edges:b.edges.filter(e=>l.edges.includes(e.id))},a,z);if(!r.error){Object.assign(l,r);Sizes.setup(l,r,Sizes.current(l))}}
   }
  }
 }
 // Smlouva je na konkrétní vlak a jednokolejný úsek ve stejné relaci.
 const id=s=>s.market.bot??-1;
 function shoda(b,l,t,e){
  if(l.via||l.transfer||e.idle||!b.lines.includes(l)||!t.edges.includes(e)||e.kind!=='rail'||Economy.family[l.vehicle]!=='train')return false;
  const [a,z]=Market.ends(b,l),u=Transport.stop(t,e.a),v=Transport.stop(t,e.b);
  const blizko=(x,y)=>x.pid===y.pid&&Transport.dist(x,y)<1.2;
  return blizko(a,u)&&blizko(z,v)||blizko(a,v)&&blizko(z,u);
 }
 function najem(b,l,t,e){
  if(b.market.bot!=null&&t.market.bot!=null||!Market.others(b).includes(t)||!shoda(b,l,t,e))return false;
  if(l.pass?.owner===id(t)&&l.pass.edge===e.id)delete l.pass;
  else l.pass={owner:id(t),edge:e.id};b.version++;return true;
 }
 function host(b,l){if(!l.pass)return;
  const t=Market.others(b).find(t=>id(t)===l.pass.owner),e=t?.edges.find(e=>e.id===l.pass.edge);
  if(e&&shoda(b,l,t,e))return {t,e};
 }
 function plat(b,l){const h=host(b,l);if(!h)return 0;
  const n=Math.ceil(h.e.km*3);Economy.book(b,'run',n);Economy.book(h.t,'rent',n);l.spent+=n;return n;
 }
 return {colors,marks,paint,mark,badge,firmy,barva,rev,oddel,krizeni,spoj,dopln,shoda,najem,host,plat};
})();
