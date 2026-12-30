'use strict';
// Atlas cells, not city kilometres. One byte: land height class + river flag.
globalThis.Corridor=(()=>{
 const W=6144,H=W/2,K=W/360,{distance,rad,wrap}=World;
 let cells;
 function load(){if(cells)return;const data=atob(TERRAIN);cells=new Uint8Array(W*H);
  for(let i=0,k=0;i<data.length;i+=2){const n=data.charCodeAt(i);cells.fill(data.charCodeAt(i+1),k,k+n);k+=n}}
 const at=(x,y)=>cells[y*W+(x%W+W)%W]||0;
 const grid=p=>[(180+wrap(p.lon))*K,(90-p.lat)*K],geo=(x,y)=>({lon:wrap(x/K-180),lat:90-y/K});
 function land(p){load();const [x,y]=grid(p);return !!at(Math.floor(x),Math.floor(y))}
 function penalty(v){return (v&16?1.6:0)+Math.max(0,(v&15)-3)**2*.12}
 // Trace every crossed cell, including narrow inlets missed by fixed-interval checks.
 function trace(a,b){
  let [x,y]=grid(a);const dx=wrap(b.lon-a.lon)*K,dy=(a.lat-b.lat)*K,sx=Math.sign(dx),sy=Math.sign(dy);
  let i=Math.floor(x),j=Math.floor(y),t=0,bridge=0,tunnel=0,extra=0;
  while(t<1){const v=at(i,j);if(!v)return null;
   const tx=dx?(i+(dx>0)-x)/dx:Infinity,ty=dy?(j+(dy>0)-y)/dy:Infinity,end=Math.min(tx,ty,1),dt=end-t;
   if(v&16)bridge+=dt;else if((v&15)>=10)tunnel+=dt;
   extra+=dt*penalty(v);t=end;if(tx<=ty)i+=sx;if(ty<=tx)j+=sy;
  }
  const km=distance(a,b);return {km,bridge:bridge*km,tunnel:tunnel*km,score:km*(1+extra)};
 }
 function path(a,b){
  if(!land(a)||!land(b))return null;
  const direct=trace(a,b);if(direct&&direct.score===direct.km)return [a,b];
  const [x,y]=grid(a).map(Math.floor),[u,v]=grid(b).map(Math.floor),goal=v*W+u;
  const open=[],seen=new Map();
  function offer(i,j,g,prev){const id=j*W+i;if((seen.get(id)?.g??Infinity)<=g)return;
   const dx=Math.abs(u-i),f=g+Math.hypot(Math.min(dx,W-dx)*Math.cos((90-(v+j)/2/K)*rad),j-v);
   const r={i,j,id,g,f,prev};seen.set(id,r);let n=open.length;
   while(n&&open[(n-1)>>1].f>f){open[n]=open[(n-1)>>1];n=(n-1)>>1}open[n]=r;
  }
  function take(){const r=open[0],last=open.pop();if(open.length){let i=0;
   for(let j=1;j<open.length;j=2*i+1){if(open[j+1]?.f<open[j].f)j++;if(open[j].f>=last.f)break;open[i]=open[j];i=j}open[i]=last}return r}
  offer(x,y,0,null);
  while(open.length&&seen.size<115000){const r=take();if(r!==seen.get(r.id))continue;
   if(r.id===goal){const pts=[];for(let n=r;n;n=n.prev)pts.push(geo(n.i+.5,n.j+.5));pts.reverse();pts.unshift(a);pts.push(b);
    // Replace stair steps only if the shortcut is dry and no more expensive.
    const out=[a];let k=0;
    while(k<pts.length-1){let next=k+1,cost=0;
     for(let l=k+1;l<pts.length&&l<=k+24;l++){const part=trace(pts[l-1],pts[l]);if(!part)return null;cost+=part.score;
      if(trace(pts[k],pts[l])?.score<=cost+.001)next=l}
     out.push(pts[next]);k=next}return out;
   }
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const i=(r.i+dx+W)%W,j=r.j+dy,c=at(i,j);if(!c||!dx&&!dy||dx&&dy&&(!at(i,r.j)||!at(r.i,j)))continue;
    offer(i,j,r.g+Math.hypot(dx*Math.cos((90-j/K)*rad),dy)*(1+penalty(c)),r);
   }
  }return direct?[a,b]:null;
 }
 function measure(nodes,kind){load();let km=0,bridge=0,tunnel=0;
  for(let i=1;i<nodes.length;i++){const part=trace(nodes[i-1],nodes[i]);if(!part)return null;km+=part.km;bridge+=part.bridge;tunnel+=part.tunnel}
  const rate=kind==='road'?75:kind==='fast'?230:130;
  return {km,bridge,tunnel,cost:Math.ceil(rate*(km+bridge*2+tunnel*3.2))};
 }
 const bearing=(p,q)=>(Math.round(Math.atan2(wrap(q.lon-p.lon)*Math.cos(p.lat*rad),q.lat-p.lat)*4/Math.PI)+8)%8;
 const pozice={castle:[-1.49,-.46],zizkov:[2.15,.66],opera:[.58,-1.27],empire:[-.06,-.61],liberty:[-5.01,5.98],clock:[-1.37,.82],shard:[1.26,.4],eiffel:[-3.23,-.04]};
 function plan(s,mode,via,volba={}){
  const G=Transport,kind=mode==='fast'?'rail':mode,stops=[],edges=[],cities=via.filter(p=>p.id);
  if(!['rail','road','sea','air'].includes(kind)||mode==='fast'&&Economy.year(s)<1964)return {error:'Tento druh trasy zatím není dostupný.'};
  if(!via[0]?.id||!via.at(-1)?.id||cities.length<2||new Set(cities).size!==cities.length)return {error:'Vyber různá místa.'};
  function terminal(p,q){let a=s.stops.find(x=>x.pid===p.id&&x.kind===kind);if(a)return a;
   const rok=Economy.year(s),plan=globalThis.Plany?.get(p),dir=bearing(p,q),sea=kind==="sea",air=kind==="air";
   const r=p.pop?Math.min(2.15,.42+.88*Math.sqrt(Economy.population(s,p)/1e6)+Math.min(130,rok-1900)*.005):.8;
   const m=p.pop?Monuments.active(p,rok).map(({model},j)=>pozice[model]||[.43+j*.53,-.42]):[];
   const obs=Market.others(s).flatMap(b=>b.stops.filter(t=>t.pid===p.id));
   const list=[];
   for(let i=0;i<96;i++){
    const angle=(dir+(i%2?1:-1)*Math.ceil((i%24)/2)/3)*Math.PI/4,d=(air?r+.38:r)+[0,-.17,.23,.46][Math.floor(i/24)];
    const z=sea?((i%2?-1:1)*Math.ceil(i/2)*.059):-Math.cos(angle)*d;
    const x=sea?p.pop?World.river(p,z):-.71:Math.sin(angle)*d;
    if(!Number.isFinite(x)||obs.some(v=>Math.hypot(x-v.x,z-v.z)<(air?.7:.35)))continue;
    const u={x,z,dir};if(m.some(([a,b])=>Math.hypot(a-x,b-z)<(air?.65:.47)))continue;
    if(!sea&&[-.18,0,.18].some(h=>{const v=G.exit(u,h);return [-.16,0,.1].some(w=>{const g=G.exit({...v,dir:dir+2},w);return World.wet(p,g.x,g.z)})}))continue;
    const b=G.plan(s,p,kind,u).stops?.[0];if(!b)continue;
    let score=i%24*.02+Math.abs(Math.hypot(b.x,b.z)-r)*.36;
    if(plan){let near=.5;for(const road of plan.roads)if(road.from<=rok&&Math.abs(road.x-x)<near)near=Math.min(near,Math.hypot(road.x-x,road.z-z));score+=near*.46}
    list.push({b,score});if(list.length>=24)break;
   }
   list.sort((a,b)=>a.score-b.score);if(!list.length)return;
   a=list[(volba[p.id]||0)%list.length].b;stops.push(a);return a;
  }
  if(kind==="air"||kind==="sea"){
   if(via.length!==2)return {error:"Vyber dva koncové body."};
   if(!terminal(via[0],via[1])||!terminal(via[1],via[0]))return {error:"Není vhodný prostor pro obě stanice."};
   if(!stops.length)return {error:"Obě stanice už stojí."};
   return Land.quote(s,{cost:stops.length*G.stopTypes[kind][1],stops,edges:[]});
  }
  let a=terminal(via[0],via[1]),nodes=[];
  for(let i=1;i<via.length;i++){
   const p=via[i-1],q=via[i],part=path(p,q);if(!part)return {error:'Souvislá cesta po souši nenalezena. Zkus jiné místo nebo kratší úsek.'};
   nodes.push(...part.slice(nodes.length?1:0).map(({lat,lon})=>({lat,lon})));
   if(!q.id)continue;
   const b=terminal(q,p);if(!a||!b)return {error:'Není místo pro stanici.'};
   if(a.id&&b.id&&s.edges.some(e=>[e.a,e.b].includes(a.id)&&[e.a,e.b].includes(b.id)))return {error:'Tento úsek už stojí.'};
   edges.push({a,b,pid:a.pid,kind,mode,remote:true,nodes,points:nodes,...measure(nodes,mode)});nodes=[];a=b;
  }
  const cost=edges.reduce((n,e)=>n+e.cost,stops.length*G.stopTypes[kind][1]);
  const r=Land.quote(s,{cost,stops,edges,edge:edges[0]});if(r.cost>s.cash)r.error='Chybí peníze.';return r;
 }
 return {land,plan,measure,bearing,load,path,pozice};
})();
