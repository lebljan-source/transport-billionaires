'use strict';
// Miniature workshop. +X is the nose; batch stationary parts by geometry.
globalThis.Workshop=(()=>{
 const T=THREE,G=Transport,V=T.Vector3,pi=Math.PI,ink='#233242',brass='#e9aa45',ivory='#ffedc3',steel='#84949e',wood='#784832',red='#bf382a',teal='#087568',light='#fff9b1';
 const yaw=(a,b)=>Math.atan2(a.z-b.z,b.x-a.x);
 function kit(parent){
  const tmp=new T.Object3D(),batches=new Map(),root=new T.Group();parent.add(root);root.userData.surfaces=parent.userData.surfaces;
  function part(x,y,z,w,h,d,c,ry=0,rz=0,shape='box',rx=0){
   const type=shape+(c===light?'lit':'');if(!batches.has(type))batches.set(type,{shape,lit:c===light,items:[]});
   tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YZX');tmp.scale.set(w,h,d);tmp.updateMatrix();batches.get(type).items.push([tmp.matrix.clone(),c===light?new T.Color(c):Surfaces.encode(c,c==='#434e5b'?3:c==='#244757'||c==='#18465b'?2:c===wood?0:5)]);
  }
  function finish(){for(const {shape,lit,items} of batches.values()){
   const geo=shape==='box'?new T.BoxGeometry():shape==='cyl'?new T.CylinderGeometry(.5,.5,1,16):new T.DodecahedronGeometry(.5);
   const surfaces=parent.userData.surfaces;
   root.userData.surfaces=surfaces;
   const mat=lit?new T.MeshBasicMaterial({color:new T.Color(2.4,1.95,1.12)}):surfaces.material('model');
   const mesh=new T.InstancedMesh(geo,mat,items.length);mesh.castShadow=mesh.receiveShadow=!lit;
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});root.add(mesh);
  }return root}
  return {part,finish,root};
 }
 function track(part,e){
  const rail=e.kind==='rail',w=rail?.1:.123,pts=e.points;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],m=G.point(a,b,.5),ang=yaw(a,b),l=G.dist(a,b),slope=Math.atan2(b.y-a.y,l),len=Math.hypot(l,b.y-a.y);
   const beam=(h,z,d,c,th=.007,r=slope,L=len+.002)=>part(m.x+Math.sin(ang)*z,m.y+h,m.z+Math.cos(ang)*z,L,th,d,c,ang,r);
   beam(-.011,0,w,rail?'#736352':'#434e5b',.021);
   if(rail)beam(.001,0,.088,wood,.006,slope,.017);else if(i%2)beam(.001,0,.004,ivory,.002,slope,.029);
   for(const s of [-1,1])beam(rail?.007:.001,s*(rail?.024:.055),.005,rail?'#bcc5c1':ivory,rail?.008:.002);
   if(a.form==='bridge'||b.form==='bridge'){
    const floor=World.height(G.place(e.pid),m.x,m.z),H=m.y-floor;
    if(i%4===0)part(m.x,m.y-H/2-.012,m.z,.047,H,w+.012,'#b49a7b',ang);
    for(const s of [-1,1]){
     if(i%3===0)part(m.x+Math.sin(ang)*s*w/2,m.y+.052,m.z+Math.cos(ang)*s*w/2,.006,.007,.006,light,ang);
     beam(-.015,s*w/2,.01,'#95452c',.026);beam(.046,s*w/2,.006,red,.007);
     beam(.018,s*w/2,.006,'#ec7747',.006,slope+(i%2?1:-1)*.92,len*1.72);
    }
   }
   if((a.form==='tunnel')!==(b.form==='tunnel')){
    beam(.116,0,w+.047,'#a38c77',.026,0,.058);
    for(const s of [-1,1])beam(.048,s*(w/2+.011),.025,'#b09a81',.12,0,.058);
    beam(.05,0,w,'#191a21',.105,0,.012);
   }
  }
 }
 function terminal(scene,a,ang){
  const {part:B,finish}=kit(scene),rail=a.kind==='rail',air=a.kind==='air',dock=a.kind==='sea';
  if(air){
   B(0,-.013,0,.68,.027,.136,ink);for(let i=-6;i<=6;i++)B(i*.049,.002,0,.029,.003,.006,ivory);
   for(let i=-5;i<=5;i++)for(const s of [-1,1])B(i*.059,.004,s*.066,.008,.007,.008,light);
   B(-.19,.071,-.145,.052,.15,.052,ivory);B(-.19,.148,-.145,.081,.039,.081,teal);B(-.19,.17,-.145,.09,.009,.09,red);
   B(-.19,.202,-.145,.004,.068,.004,ink);B(-.19,.233,-.145,.013,.012,.013,light);
  }else if(dock){
   B(0,.01,-.151,.25,.02,.095,wood);B(0,.014,-.226,.095,.023,.14,wood);
   for(const x of [-.11,0,.11])B(x,.012,-.11,.018,.062,.018,ink,0,0,'cyl');
   B(-.084,.093,-.159,.012,.152,.012,brass);B(-.084,.163,-.113,.016,.014,.143,brass);
   B(-.084,.121,-.055,.004,.08,.004,ink);
  }else{
   B(0,-.006,-.104,rail?.37:.157,.025,.085,'#c8af90');
   B(0,.008,-.069,rail?.36:.152,.004,.007,brass);
   const w=rail?.28:.12;
   for(const x of [-w*.42,w*.42])B(x,.048,-.109,.007,.085,.007,teal);
   B(0,.083,-.102,w,.012,.073,teal);B(0,.076,-.073,w-.01,.005,.006,light);
   B(0,.021,-.11,.084,.013,.016,wood);B(w*.55,.056,-.081,.006,.118,.006,ink);B(w*.55,.114,-.081,.039,.031,.009,brass);
  }
  if(rail||air||dock){const z=dock?-.206:-.177;
   B(0,.049,z,.182,.098,.078,'#c3744c');B(0,.1,z,.203,.016,.104,ink);
   for(let i=-2;i<=2;i++)B(i*.034,.054,z+.04,.018,.044,.004,light);
   for(const s of [-1,1])B(0,.119,z+s*.023,.21,.012,.063,teal,0,0,'box',s*.53);
  }
  if(air&&TB.game.port?.id===a.id){
   const ready=TB.game.port.ready;
   // Separate launch apron and lit service corridor behind the passenger terminal.
   B(.178,.019,-.365,.254,.041,.224,steel);
   B(.186,.042,-.365,.195,.008,.195,ink,0,0,'cyl');
   for(let i=0;i<16;i++){const a=i*pi/8;B(.186+Math.cos(a)*.09,.048,-.365+Math.sin(a)*.09,.008,.005,.008,light)}
   B(.19,.007,-.16,.093,.017,.19,steel);
   const pad=(x,y,z,...args)=>B(x,y,z-.175,...args);
   for(const s of [-1,1])pad(.08,.219,-.19+s*.03,.016,.411,.016,red);
   for(let i=0;i<7;i++)pad(.08,.06+.057*i,-.19,.014,.009,.087,ivory);
   pad(.123,.36,-.19,.102,.016,.067,red);
   for(const s of [-1,1])pad(.188,.162,-.19+s*.046,.039,.244,.039,ready?ivory:brass,0,0,'cyl');
   pad(.188,.229,-.19,.074,.372,.074,ivory,0,0,'cyl');pad(.188,.39,-.19,.076,.031,.076,teal,0,0,'cyl');
   pad(.188,.42,-.19,.073,.12,.073,ivory,0,0,'ball');pad(.08,.429,-.19,.018,.017,.018,light);
  }
  const root=finish();root.rotation.y=ang;root.position.set(a.x,a.y,a.z);
 }
 function approach(a,b){
  const p=G.place(a.pid),q=G.place(b.pid),ang=a.dir!=null?pi/2-a.dir*pi/4:Math.atan2(q.lat-p.lat,World.wrap(q.lon-p.lon)*Math.cos(p.lat*World.rad));
  const pts=[];for(let i=0;i<=72;i++){
   const t=i/72,d=t*2.7,z=a.z-Math.sin(ang)*d,x=a.kind==='sea'&&p.pop?World.river(p,z):a.x+Math.cos(ang)*d;
   const y=a.kind==='sea'?0:a.kind==='air'?a.y+Math.pow(t,1.3)*1.13:Math.max(.035,World.height(p,x,z)+.017);
   pts.push({x,y,z,form:y&&World.wet(p,x,z)?'bridge':''});
  }return pts;
 }
 function layout(s,p){
  const stops=s.stops.filter(a=>a.pid===p?.id),edges=s.edges.filter(e=>!e.remote&&e.pid===p?.id),runs=[];
  for(const e of s.edges.filter(e=>e.remote)){
   const a=G.stop(s,e.a),b=G.stop(s,e.b);
   for(const [u,v] of [[a,b],[b,a]])if(u.pid===p?.id)edges.push({a:u.id,kind:e.kind,pid:u.pid,points:approach(u,v)});
  }
  for(const l of s.lines){const a=G.stop(s,l.a),b=G.stop(s,l.b),reverse=b.pid===p?.id&&l.external;
   if(a.pid!==p?.id&&!reverse)continue;
   const points=l.external?approach(reverse?b:a,reverse?a:b):l.points;
   runs.push({l,points,reverse});if(l.external&&!l.edges.length&&['road','rail'].includes(a.kind))edges.push({a:reverse?b.id:a.id,pid:p.id,points,kind:a.kind});
  }
  const assets=s.assets.filter(a=>a.pid===p?.id);
  const clear=(x,z,r)=>assets.some(a=>Realty.covers(a,x,z,r))||stops.some(a=>Math.hypot(a.x-x,a.z-z)<r+(a.kind==='air'?(a.id===s.port?.id?.55:.36):.2))||edges.some(e=>G.segment({x,z},e.points[0],e.points.at(-1))<r+.067);
  return {stops,edges,runs,clear};
 }
 function scenery(scene,plan){
  const {part,finish}=kit(scene);for(const e of plan.edges)track(part,e);finish();
  for(const a of plan.stops){const e=plan.edges.find(e=>e.a===a.id||e.b===a.id);
   terminal(scene,a,a.dir!=null?(a.kind==='sea'?pi:pi/2)-a.dir*pi/4:a.kind==='sea'?pi/2:e?yaw(e.points[0],e.points.at(-1)):0)}
  const moves=plan.runs.map(r=>makeVehicle(scene,r,kit));return time=>{for(const move of moves)move(time)};
 }
 // Intercity paths are schematic great-circle arcs. Height scales with span.
 function atlas(scene,s,axes){
  const root=new T.Group(),moves=[];scene.add(root);
  const paths=new Map();
  for(const e of s.edges.filter(e=>e.remote)){
   const pts=[];
   for(let i=1;i<e.nodes.length;i++){
    const a=e.nodes[i-1],b=e.nodes[i],n=Math.ceil(World.distance(a,b)/4);
    for(let j=0;j<n;j++)pts.push(axes({lat:a.lat+(b.lat-a.lat)*j/n,lon:a.lon+World.wrap(b.lon-a.lon)*j/n}).up.multiplyScalar(World.R+1));
   }
   pts.push(axes(e.nodes.at(-1)).up.multiplyScalar(World.R+1));paths.set(e.id,pts);
  }
  for(const l of s.lines.filter(l=>l.external)){
   if(l.edges.some(id=>paths.has(id))){
    let cursor=l.a;const pts=[];
    for(const id of l.edges){const e=s.edges.find(e=>e.id===id),forward=e.a===cursor,path=paths.get(id);
     if(path)pts.push(...(forward?path:[...path].reverse()));cursor=forward?e.b:e.a}
    const marker=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:light,depthTest:false}));root.add(marker);marker.renderOrder=6;
    moves.push(d=>{marker.position.copy(pts[Math.round(l.t*(pts.length-1))]);marker.visible=marker.position.dot(TB.camera.position)>World.R**2;marker.scale.setScalar(Math.max(.9,d*.0037))});continue;
   }
   const a=axes(G.place(G.stop(s,l.a).pid)).up,b=axes(G.place(G.stop(s,l.b).pid)).up;
   const normal=new V().crossVectors(a,b).normalize(),angle=a.angleTo(b);
   const at=(t,out=new V())=>out.copy(a).applyAxisAngle(normal,t*angle).multiplyScalar(World.R+2+Math.sin(pi*t)*l.km*.089);
   const path=new T.BufferGeometry().setFromPoints(Array.from({length:101},(_,i)=>at(i/100)));
   root.add(new T.Line(path,new T.LineBasicMaterial({color:'#86ffcf'})));
   const marker=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:light}));root.add(marker);
   moves.push(d=>{at(l.t,marker.position);marker.scale.setScalar(Math.max(.9,d*.0037))});
  }
  return {draw:d=>{for(const move of moves)move(d)},dispose(){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}};
 }
 return {layout,scenery,atlas,kit};
})();
