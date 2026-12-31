'use strict';
// Sdílená dávka s tratí; výškový profil po 60 metrech.
globalThis.Prijezd=function(B,a){
 const G=Transport,N=Napojeni,s=a.owner,p=G.place(a.pid),start=N.front(a);
 const floor=v=>Math.max(.018,World.height(p,v.x,v.z)+.012);
 function path(from,to,type){
  const n=Math.ceil(G.dist(from,to)/.06)||1,rail=type==='rail',walk=type==='walk';
  let u={...from,y:from.y??floor(from)};
  for(let i=1;i<=n;i++){
   const v=G.point(from,to,i/n);v.y=i===n&&to.y!=null?to.y:floor(v);
   const m=G.point(u,v,.5),d=G.dist(u,v),yaw=Math.atan2(u.z-v.z,v.x-u.x),pitch=Math.atan2(v.y-u.y,d),L=Math.hypot(d,v.y-u.y);
   const beam=(z,y,w,c,len=L+.005)=>B(m.x+Math.sin(yaw)*z,m.y+y,m.z+Math.cos(yaw)*z,len,.009,w,c,yaw,pitch);
   beam(0,0,walk?.043:.089,walk?'#dfce9e':rail?'#776957':'#434e5b');
   if(rail){beam(0,.005,.08,'#75412b',.016);for(const j of [-1,1])beam(j*.024,.011,.006,'#dde3dd')}
   else if(!walk){beam(0,.006,.005,'#fff4c2',L*.43);for(const j of [-1,1])beam(.049*j,.005,.016,'#decfae')}
   u=v;
  }
 }
 if(a.access){let end=a.access;
  if(end.source==="obec"&&globalThis.Plany?.get(p)){const copy={...a};end=N.connect(s,copy)||end}
  path(start,end,"road");
  // Vjezd a zebra i v případě, že se chodník přímo dotýká ulice.
  const t={...end,y:floor(end)+.009,dir:end.dir??2},yaw=Math.PI/2-t.dir*Math.PI/4;
  path(G.exit(t,-.14),G.exit(t,.14),"road");
  for(let i=0;i<5;i++){const m=G.exit(t,.048+i*.011);B(m.x,t.y+.012,m.z,.006,.003,.073,"#fff5cf",yaw)}
  if(end.source==="obec")path(end,{x:0,z:0},"road");
  if(end.source==='obec'||end.source==='závod')path({x:-.4,z:0},{x:.4,z:0},'road');
 }
 const hub=N.group(s,G.stop(s,a.id))[0];if(hub.id!==a.id)path(start,N.front(hub),'walk');
 if(a.kind==='rail'){
  const plants=N.plants(s,a);if(!p.pop&&p.kind!=='přístav')plants.push({x:0,z:0});
  for(const t of plants){const u=G.exit({...a,dir:a.dir??2},.16);path(u,t,"rail");
   if(G.dist(u,t)>.21){const m=G.point(u,t,.43),y=floor(m),yaw=Math.atan2(u.z-t.z,t.x-u.x);
    B(m.x,y+.035,m.z,.148,.021,.065,"#22323c",yaw);B(m.x,y+.069,m.z,.134,.05,.058,"#b24b2c",yaw);
    B(m.x,y+.098,m.z,.119,.012,.05,"#403a37",yaw);
    for(const d of [-.052,.052])B(m.x+d*Math.cos(yaw),y+.02,m.z-d*Math.sin(yaw),.024,.028,.072,"#222b34",yaw);
   }
  }
 }
};
