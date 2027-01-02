'use strict';
// Atlas, plovoucí místní scéna a vozy sdílejí osu. Uzly A* zůstávají v původním exportu.
globalThis.Teleso=(()=>{
 const G=Transport,{offset,distance,R,rad,wrap,clamp}=World;
 function osa(s,e){
  const a=G.stop(s,e.a),b=G.stop(s,e.b),u=G.place(a.pid),v=G.place(b.pid);
  function zhlavi(p,q,t){
   const st=offset(p,t.x,t.z),dir=t.dir??Corridor.bearing(p,q),o=G.exit({...t,dir},.37);
   return [st,offset(p,o.x,o.z)];
  }
  const body=e.nodes.slice(1,-1),left=zhlavi(u,e.nodes[1],a),right=zhlavi(v,e.nodes.at(-2),b);
  // Souběh má pevnou stranu i při jízdě v opačném směru a po koupi firmy.
  const d=e.lane||0,akce=[left[1],...body,right[1]],out=[...left];
  for(let i=1;i<akce.length;i++){
   const p=akce[i-1],q=akce[i],x=wrap(q.lon-p.lon)*Math.cos(p.lat*rad),z=p.lat-q.lat,k=d/(Math.hypot(x,z)||1),n=Math.min(.33,3/Math.max(.1,distance(p,q)));
   function vedle(t){return offset({lat:p.lat+(q.lat-p.lat)*t,lon:p.lon+wrap(q.lon-p.lon)*t},-z*k,x*k)}
   if(d&&i===1)out.push(vedle(n));
   if(i<akce.length-1)out.push(d?vedle(1):q);else if(d)out.push(vedle(1-n));
  }
  out.push(right[1],right[0]);return out;
 }
 function merit(nodes){const sum=[0];for(let i=1;i<nodes.length;i++)sum.push(sum[i-1]+distance(nodes[i-1],nodes[i]));return sum}
 function vyrez(owner,e,p,ground){
  const nodes=osa(owner,e),d=merit(nodes),scale=R*rad,part=[],full=d.at(-1);
  const xy=u=>({x:wrap(u.lon-p.lon)*Math.cos(p.lat*rad)*scale,z:(p.lat-u.lat)*scale});
  // Oříznutí po úsečkách. Nepropojit vzdušnou čarou dva návraty do výřezu.
  let points;
  for(let i=1;i<nodes.length;i++){
   const a=xy(nodes[i-1]),b=xy(nodes[i]),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
   if(!l||Math.abs(wrap(nodes[i].lon-nodes[i-1].lon))*scale*Math.cos(p.lat*rad)<Math.abs(dx)-1)continue;
   const t0=clamp(-(a.x*dx+a.z*dz)/(l*l),0,1),lo=Math.max(0,t0-19/l),hi=Math.min(1,t0+19/l);
   if(Math.hypot(a.x+t0*dx,a.z+t0*dz)>19){points=null;continue}
   if(!points||lo>0){points=[];part.push(points)}
   for(let t=lo;t<=hi;){
    const x=a.x+dx*t,z=a.z+dz*t,h=ground(x,z),r=Math.hypot(x,z),f=(d[i-1]+(d[i]-d[i-1])*t)/full;
    if(!points.length||G.dist(points.at(-1),{x,z})>1e-6)points.push({x,z,y:h+.017,h,f});
    if(t===hi)break;t=Math.min(hi,t+(r<3?.043:r<6?.085:.23)/l);
   }
   if(hi<1)points=null;
  }
  for(const pts of part){
   for(let i=0;i<pts.length;i++){
    const a=pts[i],h=a.h;if(a.f<.0000001||a.f>.9999999)continue;
    const j=Math.min(9,i,pts.length-1-i),base=(pts[i-j].h+pts[i+j].h)*.5;
    if(h<0||base-h>.095){a.y=Math.max(.086,base+.02);a.form='bridge'}
    else if(h-base>.115){a.y=base+.033;a.form='tunnel'}
    else a.y=Math.max(.035,h+.017);
   }
   for(const a of [pts,[...pts].reverse()])for(let i=1;i<a.length;i++){
    const v=a[i],u=a[i-1];if(v.f>1e-7&&v.f<.9999999&&v.form!=='tunnel')v.y=Math.max(v.y,u.y-.23*G.dist(u,v));
   }
  }return part.filter(a=>a.length>1);
 }
 function useky(s,l){
  const h=Cesta.host(s,l);let cursor=l.a,km=0;
  if(h){const [a]=Market.ends(s,l),v=G.stop(h.t,h.e.a),u=G.stop(h.t,h.e.b);cursor=a.pid===v.pid&&(a.pid!==u.pid||G.dist(a,v)<G.dist(a,u))?v.id:u.id}
  return (h?[h.e]:l.edges.map(id=>s.edges.find(e=>e.id===id))).map(e=>{
   const forward=cursor===e.a,start=km;km+=e.km;cursor=forward?e.b:e.a;
   return {owner:h?.t||s,e,forward,start,total:h?e.km:l.km};
  });
 }
 function layout(s,p,ground=(x,z)=>World.height(p,x,z)){
  const stops=[],edges=[],runs=[],assets=[],parts=new Map();
  for(const b of Cesta.firmy(s)){
   const color=Cesta.barva(b);
   for(const a of b.stops)if(a.pid===p.id)stops.push({...a,color,owner:b});
   assets.push(...b.assets.filter(a=>a.pid===p.id));
   for(const e of b.edges){
    const list=e.remote?vyrez(b,e,p,ground):e.pid===p.id?[e.points]:[];
    parts.set(e,list);for(const points of list)edges.push({...e,pid:p.id,points,origin:p,owner:b,color});
   }
  }
  for(const b of Cesta.firmy(s))for(const l of b.lines){
   const [a,z]=Market.ends(b,l),h=Cesta.host(b,l);
   if(!l.external&&!h){if(a.pid===p.id)runs.push({owner:b,color:Cesta.barva(b),mark:Cesta.mark(b),l,points:l.points});continue}
   if(!l.edges.length){const via=l.via||[l.a,l.b],marks=l.marks||[0,1];
    for(let i=1;i<via.length;i++){const u=G.stop(b,via[i-1]),v=G.stop(b,via[i]);if(u.pid!==p.id&&v.pid!==p.id)continue;
     const reverse=v.pid===p.id,points=Workshop.approach(reverse?v:u,reverse?u:v);
     // Délka říčního koryta není přímá vzdálenost od mola.
     const reach=points.reduce((d,q,k)=>k?d+G.dist(points[k-1],q):0,0);
     const progress=(pos=l.t)=>{const t=(pos-marks[i-1])/(marks[i]-marks[i-1]);return (reverse?1-t:t)*Math.max(2,l.km*(marks[i]-marks[i-1])/reach)};
     runs.push({owner:b,color:Cesta.barva(b),mark:Cesta.mark(b),l,points,reverse,progress});
    }continue}
   for(const {e,forward,start,total} of useky(b,l))for(const points of parts.get(e)||[]){
    const from=points[0].f??0,to=points.at(-1).f??1;
    const progress=(pos=l.t)=>{const f=(pos*total-start)/e.km;return ((forward?f:1-f)-from)/(to-from)};
    runs.push({owner:b,color:Cesta.barva(b),mark:Cesta.mark(b),l,points,reverse:!forward,progress});
   }
  }
  // Index krátkých částí pro tisíce dotazů při rozmísťování domů a stromů.
  const cells=new Map();for(const e of edges)for(const v of e.points){const k=Math.floor(v.x*2)*4096+Math.floor(v.z*2);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(v)}
  function clear(x,z,r=.05){
   if(assets.some(a=>Realty.covers(a,x,z,r))||stops.some(a=>Math.hypot(a.x-x,a.z-z)<r+(a.kind==='air'?.46:.28)))return true;
   if(stops.some(a=>a.access&&G.segment({x,z},Napojeni.front(a),a.access)<r+.066))return true;
   for(let i=Math.floor((x-r-.09)*2);i<=Math.floor((x+r+.09)*2);i++)for(let j=Math.floor((z-r-.09)*2);j<=Math.floor((z+r+.09)*2);j++){
    const list=cells.get(i*4096+j);if(list&&list.some(v=>Math.hypot(x-v.x,z-v.z)<r+.084))return true;
   }return false;
  }
  return {stops,edges,runs,clear};
 }
 return {osa,merit,vyrez,layout,useky};
})();
