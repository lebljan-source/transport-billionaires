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
   if(i%4===1)beam(.002,w/2-.003,.009,e.color,.006,slope,.032);
   if(a.h!=null&&a.form!=="bridge"&&a.form!=="tunnel"){
    const h=Math.max(.018,m.y-(a.h+b.h)*.5);beam(-h*.5-.011,0,w+.022,"#8d8272",h);
   }
   if(rail)beam(.001,0,.088,wood,.006,slope,.017);else if(i%2)beam(.001,0,.004,ivory,.002,slope,.029);
   for(const s of [-1,1])beam(rail?.007:.001,s*(rail?.024:.055),.005,rail?'#bcc5c1':ivory,rail?.008:.002);
   if(a.form==='bridge'||b.form==='bridge'){
    const floor=Math.min(m.y-.016,a.h??World.height(e.origin,m.x,m.z)),H=m.y-floor;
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
  const stage=Stanice.level(a);
  for(let i=1;i<stage;i++){
   if(air){
    for(const dir of [-1,1]){
     const x=dir*(.32+i*.04);B(x,-.013,0,.041,.027,.136,ink);B(x,.002,0,.008,.003,.085,ivory);
    }
    const x=.11+i*.09;B(x,.041,-.196,.09,.082,.08,steel);B(x,.087,-.196,.097,.012,.09,teal);B(x,.06,-.154,.07,.018,.006,light);
   }else if(dock){
    const x=(i===1?-1:1)*.172;B(x,.01,.093,.077,.022,.286,wood);B(x,.028,.22,.07,.018,.012,brass);B(x,.015,.14,.123,.02,.055,wood);
   }else{
    const z=.101*i;B(0,.006,z,rail?.365:.178,.014,.078,rail?wood:ink);
    if(rail)for(const dz of [-.018,.018])B(0,.016,z+dz,.36,.008,.006,steel);
    else for(const x of [-.075,0,.075])B(x,.014,z,.004,.004,.074,ivory);
    B(0,.018,z+.046,rail?.336:.18,.035,.025,'#d9b685');B(0,.039,z+.046,.15,.007,.024,a.color);
   }
  }
  if(air){
   B(0,-.013,0,.68,.027,.136,ink);for(let i=-6;i<=6;i++)B(i*.049,.002,0,.029,.003,.006,ivory);
   for(let i=-5;i<=5;i++)for(const s of [-1,1])B(i*.059,.004,s*.066,.008,.007,.008,light);
   B(-.19,.071,-.145,.052,.15,.052,ivory);B(-.19,.148,-.145,.081,.039,.081,teal);B(-.19,.17,-.145,.09,.009,.09,red);
   B(-.19,.202,-.145,.004,.068,.004,ink);B(-.19,.233,-.145,.013,.012,.013,light);
  }else if(dock){
   B(0,.01,0,.098,.02,.294,wood);
   B(0,.01,.151,.25,.02,.095,wood);B(0,.014,.226,.095,.023,.14,wood);
   for(const x of [-.11,0,.11])B(x,.012,.11,.018,.062,.018,ink,0,0,'cyl');
   B(-.084,.093,.159,.012,.152,.012,brass);B(-.084,.163,.113,.016,.014,.143,brass);
   B(-.084,.121,.055,.004,.08,.004,ink);
  }else{
   B(0,-.006,-.104,rail?.37:.157,.025,.085,'#c8af90');
   B(0,.008,-.069,rail?.36:.152,.004,.007,brass);
   const w=rail?.28:.12;
   for(const x of [-w*.42,w*.42])B(x,.048,-.109,.007,.085,.007,teal);
   B(0,.083,-.102,w,.012,.073,teal);B(0,.076,-.073,w-.01,.005,.006,light);
   B(0,.021,-.11,.084,.013,.016,wood);B(w*.55,.056,-.081,.006,.118,.006,ink);B(w*.55,.114,-.081,.039,.031,.009,brass);
  }
  const city=G.place(a.pid),year=Economy.year(a.owner),region=Chronicle.region(city),modern=year>=1960;
  const wall=modern?"#9dbbc5":({north:"#aa533d",europe:"#e6bb7c",east:"#e8ddd0",pacific:"#cb9371"})[region]||"#e3bd89";
  const tile=modern?ink:region==="europe"?"#a44632":teal,z=dock?-.206:air?-.196:-.177;
  const w=rail?.235:air?.26:.158;
  B(0,.049,z,w,.098,.078,wall);B(0,.1,z,w+.023,.016,.104,ink);
  for(let i=-2;i<=2;i++)B(i*w*.18,.054,z+.04,w*.113,.044,.004,light);
  B(0,.089,z+.043,w,.009,.006,a.color);
  if(modern){B(0,.119,z,w+.039,.02,.122,a.color);B(0,.133,z,w*.68,.011,.078,steel)}
  else{
   for(const s of [-1,1])B(0,.119,z+s*.023,w+.03,.012,.063,tile,0,0,"box",s*.53);
   if(rail){B(0,.134,z,.054,.072,.054,wall);B(0,.173,z,.071,.016,.071,tile);B(0,.143,z+.029,.03,.03,.004,ivory);B(.003,.149,z+.032,.004,.014,.003,ink,.0,.42)}
  }
  // Souběžná odstavná kolej, odbočná výhybka a hrana nástupiště.
  if(rail){
   B(-.112,-.011,0,.225,.02,.099,"#746356");
   B(-.025,-.011,.127,.403,.02,.098,"#746356");
   const sw=Math.atan2(.127,.158),span=Math.hypot(.127,.158);
   B(.246,-.012,.0635,span+.006,.018,.089,"#746356",sw);
   for(let j=1;j<5;j++)B(.167+.158*j/5,.001,.127*(1-j/5),.016,.005,.083,wood,sw);
   for(let i=-5;i<=4;i++)for(const dz of [0,.127])if(dz||i<0)B(i*.04,.001,dz,.017,.007,.084,wood);
   for(const d of [-.024,.024]){B(-.112,.007,d,.225,.008,.005,steel);B(-.025,.007,.127+d,.403,.008,.005,steel);B(.246,.007,.0635+d,span+.006,.008,.005,steel,sw)}
   B(-.215,.018,.127,.015,.035,.071,red);B(.203,.041,.19,.007,.09,.007,ink);B(.203,.089,.19,.02,.022,.021,a.color);
   B(-.038,0,.211,.375,.026,.076,"#c8af90");B(-.038,.014,.181,.365,.003,.006,brass);
  }else if(!air&&!dock){
   B(-.093,-.011,0,.188,.021,.123,"#434e5b");B(0,.003,.095,.265,.013,.064,ivory);
   for(const x of [-.1,0,.1]){B(x,.032,.09,.008,.068,.008,teal);B(x,.065,.09,.093,.008,.059,a.color)}
  }
  const load=a.owner.lines.filter(l=>Linky.ids(l).includes(a.id)).reduce((n,l)=>n+2+Math.round(6*l.load/l.capacity),0);
  const freight=Napojeni.cargo(a.owner,a),crowd=freight?2:Math.min(17,6+load);
  B(0,-.004,z-.1,.37,.025,.146,"#9c9b8e");B(0,.011,z-.074,.37,.007,.044,"#eee3bb");
  for(let i=0;i<crowd;i++){
   const x=(Math.floor(i/2)-Math.floor(crowd/4))*.032,v=i%2?z-.07:-.067,y=dock?.024:.014;
   for(const u of [-1,1])B(x+u*.005,y+.009,v,.007,.018,.009,ink);
   B(x,y+.028,v,.019,.023,.014,[teal,red,brass,ivory,"#227ccd"][i%5]);B(x,y+.048,v,.017,.017,.017,"#ffca91",0,0,"ball");
   if(!(i%3))B(x+.013,y+.009,v,.009,.017,.012,wood);
  }
  B(w*.58,.071,z,.005,.143,.005,steel);B(w*.58+.024,.128,z,.048,.03,.006,a.color);
  for(const side of [-1,1])Cesta.badge(B,Cesta.mark(a.owner),w*.58+.024,.128,z+.004*side,.026);
  if(freight){B(.12,.019,z-.092,.115,.038,.071,steel);for(let i=0;i<3;i++)B(.083+i*.032,.057,z-.092,.029,.037,.034,wood)}
  for(const bus of [false,true]){const x=bus?-.082:.072,v=z-.129,L=bus?.109:.066;
   B(x,.027,v,L,.025,.039,bus?red:teal);B(x,.049,v,L-.023,.022,.037,ink);B(x,.062,v,L-.018,.006,.04,ivory);
   if(freight)B(x+.011,.052,v,L-.031,.043,.041,brass);
   for(const side of [-1,1])for(const u of [-1,1])B(x+u*L*.31,.018,v+side*.02,.021,.021,.007,ink,0,0,"ball");
  }
  if(air&&a.owner===TB.game&&TB.game.port?.id===a.id){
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
  if(a.yard&&a.owner){
   const {part:H,finish:end}=kit(scene),parked=a.owner.depot.filter(l=>l.park.id===a.id&&!l.transfer),n=parked.length;
   const bays=Math.min(6,stage+Math.floor((n+Stanice.lines(a.owner,a).length)/3)),w=.047*bays+.018;
   const trim=air?teal:dock?brass:rail?red:"#307aa2";
   H(0,-.004,0,w+.022,.014,.19,dock?wood:steel);H(0,.026,-.036,w,.056,.103,ivory);
   H(0,.058,-.036,w+.008,.009,.112,trim);H(0,.064,-.048,w*.8,.005,.028,steel);
   for(let j=0;j<bays;j++){const x=.047*(j-(bays-1)/2);H(x,.022,.017,.038,.043,.005,ink);H(x,.048,.018,.032,.004,.006,light)}
   for(let j=0;j<Math.min(n,4);j++){
    const x=(j-(Math.min(n,4)-1)/2)*(air?.054:.035),color=j%2?brass:trim;
    H(x,.013,.06,air?.011:.022,.016,.063,dock?ink:color);H(x,.024,.051,.016,.009,.023,ivory);
    H(x,.022,.075,.016,.006,.009,ink);if(air){H(x,.018,.058,.052,.004,.011,ivory);H(x,.023,.032,.022,.006,.008,color)}
   }
   const hall=end();hall.userData.yard39={owner:a.owner,id:a.id};hall.rotation.y=ang;hall.position.set(a.x,a.y,a.z);hall.translateZ(air?.26:dock?.19:.161);hall.translateX(air?-.18:.07);
  }
  const root=finish();root.userData.stop38={owner:a.owner,id:a.id};root.rotation.y=ang;root.position.set(a.x,a.y,a.z);
 }
 function approach(a,b){
  const p=G.place(a.pid),q=G.place(b.pid),ang=a.dir!=null?pi/2-a.dir*pi/4:Math.atan2(q.lat-p.lat,World.wrap(q.lon-p.lon)*Math.cos(p.lat*World.rad));
  const pts=[];for(let i=0;i<=72;i++){
   const t=i/72,d=t*2.7,z=a.z-Math.sin(ang)*d,x=a.kind==='sea'&&p.pop?World.river(p,z):a.x+Math.cos(ang)*d;
   const y=a.kind==='sea'?0:a.kind==='air'?a.y+Math.pow(Math.max(0,(d-.32)/2.38),1.45)*1.13:Math.max(.035,World.height(p,x,z)+.017);
   pts.push({x,y,z,form:y&&World.wet(p,x,z)?'bridge':''});
  }return pts;
 }
 function scenery(scene,plan){
  const {part,finish}=kit(scene);for(const e of plan.edges)track(part,e);
  for(const a of plan.stops){Prijezd(part,a);const e=plan.edges.find(e=>e.owner===a.owner&&(e.a===a.id||e.b===a.id));
   terminal(scene,a,a.dir!=null?(a.kind==='sea'?pi:pi/2)-a.dir*pi/4:a.face!=null?pi/2-a.face*pi/4:a.kind==='sea'?pi/2:e?e.a===a.id?yaw(e.points[0],e.points[1]):yaw(e.points.at(-1),e.points.at(-2)):0)}
  finish();const seen=new Set();
  const moves=plan.runs.map(r=>{
   const a=Pohyb.state(r.l);if(!seen.has(a)){a.bends.length=0;seen.add(a)}
   const start=r.progress?r.progress(0):0,span=r.progress?r.progress(1)-start:1;
   Pohyb.bends(a,r.points,-start/span,(1-start)/span);return makeVehicle(scene,r,kit);
  });return time=>{for(const move of moves)move(time)};
 }
 // Intercity paths are schematic great-circle arcs. Height scales with span.
 function atlas(scene,s,axes){
  const root=new T.Group(),moves=[];scene.add(root);
  const paths=new Map();
  for(const owner of Cesta.firmy(s))for(const route of owner.edges.filter(e=>e.remote)){const e={nodes:Teleso.osa(owner,route)};
   const pts=[];
   for(let i=1;i<e.nodes.length;i++){
    const a=e.nodes[i-1],b=e.nodes[i],n=Math.ceil(World.distance(a,b)/4);
    for(let j=0;j<n;j++)pts.push(axes({lat:a.lat+(b.lat-a.lat)*j/n,lon:a.lon+World.wrap(b.lon-a.lon)*j/n}).up.multiplyScalar(World.R+1));
   }
   pts.push(axes(e.nodes.at(-1)).up.multiplyScalar(World.R+1));paths.set(route,pts);
  }
  for(const owner of Cesta.firmy(s))for(const l of owner.lines.filter(l=>l.external)){
   if(l.edges.length){
    let cursor=l.a;const pts=[];
    for(const {e,forward} of Teleso.useky(owner,l)){const path=paths.get(e);
     if(path)pts.push(...(forward?path:[...path].reverse()));cursor=forward?e.b:e.a}
    const marker=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:Cesta.barva(owner),depthTest:false}));root.add(marker);marker.renderOrder=6;
    const sum=[0];for(let j=1;j<pts.length;j++)sum.push(sum[j-1]+pts[j].distanceTo(pts[j-1]));
    const ride=Pohyb.state(l);let i=1;
    moves.push(d=>{
     const x=ride.t*sum.at(-1);while(i<pts.length-1&&sum[i]<x)i++;while(i>1&&sum[i-1]>x)i--;
     marker.position.lerpVectors(pts[i-1],pts[i],(x-sum[i-1])/(sum[i]-sum[i-1]||1));
     marker.visible=marker.position.dot(TB.camera.position)>World.R**2;marker.scale.setScalar(Math.max(.9,d*.0037))});continue;
   }
   const points=(l.via||[l.a,l.b]).map(id=>axes(G.place(G.stop(owner,id).pid)).up),marks=l.marks||[0,1];
   const legs=points.slice(1).map((b,i)=>{const a=points[i],normal=new V().crossVectors(a,b).normalize(),angle=a.angleTo(b);
    const at=(t,out=new V())=>out.copy(a).applyAxisAngle(normal,t*angle).multiplyScalar(World.R+2+Math.sin(pi*t)*l.km*(marks[i+1]-marks[i])*.089);
    const path=new T.BufferGeometry().setFromPoints(Array.from({length:101},(_,j)=>at(j/100)));
    root.add(new T.Line(path,new T.LineBasicMaterial({color:'#86ffcf'})));return at;
   });
   const marker=new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:light}));root.add(marker);
   const ride=Pohyb.state(l);moves.push(d=>{const i=Math.min(legs.length-1,marks.findLastIndex(v=>v<=ride.t));legs[i]((ride.t-marks[i])/(marks[i+1]-marks[i]),marker.position);marker.scale.setScalar(Math.max(.9,d*.0037))});
  }
  return {draw:d=>{for(const move of moves)move(d)},dispose(){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}};
 }
 return {layout:Teleso.layout,approach,scenery,atlas,kit};
})();
