'use strict';
// Dekorativní provoz. Nezasahuje do účetnictví ani jízdních řádů.
globalThis.makeStreet=function({scene,era,blocks,moving,material,p,pop,size,lanes=[]}){
 const T=THREE,old=era<2,rng=World.rng(p.id+' ulice'),parts=[],routes=[],wheels=[];
 const density=T.MathUtils.clamp(Math.log10(pop/20000)/2,0,1.25),cx=World.river(p,.235);
 const count=k=>scene.userData.styles[k]=(scene.userData.styles[k]||0)+1;
 function vehicle(path,tram,bus){
  const first=parts.length,axle=wheels.length,paint=old?['#245576','#e39930','#b92a19','#217052']:['#cf301a','#1679a4','#fff4d2','#ffb718','#279583','#b33e38'];
  const car=paint[Math.floor(rng()*paint.length)];
  const add=(a,b,c,w,h,d,color,finish=5)=>parts.push([a,b,c,w,h,d,Surfaces.encode(color,finish)]);
  function pair(x,z,r){for(const s of [-1,1])wheels.push([x,r,s*z,2*r,.005,2*r,Surfaces.encode('#191b22',0)])}
  if(era>=4){
   count(bus?'elektrobusy':'kapsle');
   const len=bus?.145:.084,high=bus?.052:.036,edge=era===4?'#22e2d9':era===5?'#b59aff':'#4affbb';
   const shell=['#f7fbea','#ffc55e','#9bdffc','#ffcaba'][routes.length%4];
   add(0,.016,0,len,.012,.03,shell);add(0,high*.5+.011,0,len*.81,high-.018,.029,'#113454',2);
   add(0,high,0,len*.57,.005,.026,shell);add(len*.49,.019,0,.005,.006,.02,'#fffccc');add(0,.021,0,len,.004,.033,edge);
   for(const s of [-1,1]){
    add(s*len*.44,.027,0,len*.12,.01,.024,'#174760',2);
    add(0,.01,s*.014,len*.86,.006,.005,'#153248');add(0,.008,s*.014,len*.71,.003,.006,edge);
    if(era===4)pair(s*len*.31,.014,.008);
    if(bus)for(let k=-2;k<=2;k++)add(k*.021,.037,s*.015,.002,.025,.002,edge);
   }
  }else if(tram||bus){
   count(tram?'tramvaje':'autobusy');const color=tram?'#db3224':p.name==='Londýn'?'#d82c27':era===2?'#f68e21':'#0789a1';
   const double=bus&&p.name==='Londýn',top=double?.079:.054;
   add(0,.02,0,.142,.024,.032,color);add(0,.04,0,.139,.022,.031,'#173749',2);
   if(double){add(0,.054,0,.142,.009,.032,color);add(0,.067,0,.139,.018,.031,'#24445b',2)}
   add(0,top,0,.145,.007,.034,tram?'#ffcf6a':'#ffffde');add(0,.03,0,.143,.004,.033,'#ffe395');
   for(let i=-4;i<=4;i++)add(i*.016,.03+(top-.03)/2,0,.003,top-.03,.032,tram?'#ffd790':color);
   if(tram){add(0,.061,0,.093,.008,.021,'#fff2c9');add(0,.074,0,.004,.023,.004,'#383023');add(0,.085,0,.006,.003,.035,'#47392c')}
   for(const s of [-1,1]){pair(s*.046,.014,.009);add(.072,.019,s*.011,.004,.006,.006,'#fff2ad')}
  }else if(!era||era===1&&rng()<.23){
   count('povozy');const coat=routes.length%3?'#83431c':'#d99d57';
   add(-.031,.021,0,.059,.022,.031,car);add(-.037,.041,0,.04,.021,.029,'#253744',2);add(-.038,.054,0,.048,.006,.034,car);
   add(0,.036,0,.01,.016,.014,'#433120');add(0,.047,0,.011,.01,.011,'#faba72');
   add(.033,.029,0,.042,.021,.018,coat);add(.052,.04,0,.013,.027,.014,coat);add(.06,.051,0,.021,.012,.014,coat);
   add(.069,.05,0,.006,.009,.015,'#35241c');add(.046,.044,0,.004,.024,.015,'#38241c');
   pair(-.05,.016,.013);pair(-.012,.016,.01);
   for(const s of [-1,1]){
    add(.012,.024,.01*s,.046,.004,.003,'#c78434');add(-.037,.041,.015*s,.003,.02,.003,'#f7cd73');
    for(const a of [-1,1])add(.033+a*.014,.012,.006*s,.005,.024,.005,coat);
   }
  }else{
   count('auta');
   if(era===3&&routes.length%3===0){
    add(-.013,.028,0,.052,.025,.031,'#173448',2);add(-.013,.043,0,.054,.005,.033,car);
    add(-.031,.029,0,.006,.026,.032,car);
   }
   if(era===2){add(0,.013,0,.081,.003,.032,'#c7c7b9');add(.037,.017,0,.006,.009,.017,'#363435')}
   add(0,.014,0,.078,.016,.031,car);add(-.005,.028,0,.047,old?.019:.014,.028,'#153753',2);
   add(-.005,old?.039:.036,0,.04,.004,.03,old?'#231d18':car);
   for(const s of [-1,1]){
    add(.039,.015,s*.011,.004,.006,.007,'#fff2ad',0);add(-.039,.016,s*.011,.004,.005,.007,'#e32810');
    pair(s*.024,.015,.008);add(-.006,.028,s*.014,.003,.014,.002,car);
   }
   if(old){add(.027,.022,0,.019,.011,.023,car);add(.039,.02,0,.003,.016,.017,'#c59b63')}
  }
  routes.push({...path,first,end:parts.length,axle,last:wheels.length});
 }
 // Městská osa: rozestupy v jednom směru se nemění. Most, rampy i rovina mají vlastní výšku.
 if(size>=.82)for(const dir of [-1,1]){
  const n=Math.round(4+density*7+Math.min(era,3)*2),speed=(old?.093:.16)*(dir>0?1:1.04);
  for(let i=0;i<n;i++)vehicle({dir,speed,phase:(i+.3*rng())/n},old&&pop>70000&&i%3===0,era>0&&i%4===1);
 }
 for(const [x,z] of blocks){
  const n=1+Math.floor(density*(old?1.7:2.6)+rng()),phase=rng()*4,speed=(old?.16:.29)+rng()*.035;
  for(let i=0;i<n;i++)vehicle({x,z,speed,phase:phase+(i+rng()*.23)*4/n},false,false);
 }
 for(const [a,b] of scene.userData.express||[]){
  const n=Math.floor((b-a)*3);
  for(const north of [-1,1])for(let i=0;i<n;i++)vehicle({a,b,north,phase:(i+.3*rng())/n,speed:.24},false,i%7===4);
 }
 for(const [i,lane] of lanes.entries())vehicle({lane,speed:old?.046:.088,phase:rng()},old&&i%7===0,era>0&&i%9===1);
 if(!parts.length)return;
 function layer(geo,list,name){
  const mesh=new T.InstancedMesh(geo,material(),list.length);mesh.name=name;mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);list.forEach((v,i)=>mesh.setColorAt(i,v[6]));return mesh;
 }
 // Pro kapsle místo hranolu elipsoid s plochým středem a zaoblenými konci.
 const body=era<4?new T.BoxGeometry():new T.SphereGeometry(.5,10,6);
 if(era>=4){
  const pos=body.attributes.position;
  const curve=v=>Math.sign(v)*.5*Math.pow(Math.abs(2*v),.54);
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,curve(pos.getX(i)),curve(pos.getY(i)),curve(pos.getZ(i)));
  body.computeVertexNormals();
 }
 const mesh=layer(body,parts,'Pouliční provoz'),tires=wheels.length?layer(new T.CylinderGeometry(.5,.5,1,10).rotateX(Math.PI/2),wheels,'Kola'):null;
 const corners=[[-1,-1,1,0],[1,-1,0,1],[1,1,-1,0],[-1,1,0,-1]],r=.218;
 function draw(a,list,start,end,px,py,pz,u,v,slope){
  const c=1/Math.sqrt(1+slope*slope),s=slope*c;
  for(let i=start;i<end;i++){
   const [dx,dy,dz,w,h,l]=list[i],j=i*16,x=c*dx-s*dy;
   a[j]=u*w*c;a[j+1]=s*w;a[j+2]=v*w*c;a[j+4]=-u*s*h;a[j+5]=c*h;a[j+6]=-v*s*h;a[j+8]=-v*l;a[j+10]=u*l;
   a[j+12]=px+u*x-v*dz;a[j+13]=py+s*dx+c*dy;a[j+14]=pz+v*x+u*dz;
  }
 }
 moving.push((time,d)=>{
  time*=.65;
  mesh.visible=d<9;if(tires)tires.visible=mesh.visible;if(!mesh.visible)return;
  for(const path of routes){
   let px,py=.021,pz,u,v,slope=0;
   if(path.lane){const {x,z,dx,dz,l,bridge}=path.lane,t=(time*path.speed+path.phase*l)%l;u=dx;v=dz;px=x+t*u;pz=z+t*v;py=bridge?.025:.02}
   else if(path.north){
    const {north,a,b}=path,step=(time*path.speed/(b-a)+path.phase)%1;
    v=north;u=0;px=1.645-.032*v*(p.name==='Londýn'?-1:1);py=.14;pz=a+(b-a)*(v>0?step:1-step);
   }else if(path.dir){
    u=path.dir;v=0;px=u*((time*path.speed+path.phase*4.32)%4.32-2.16);pz=.235+.018*u*(p.name==='Londýn'?-1:1);
    const dist=Math.abs(px-cx)-.59;
    py+=.048*T.MathUtils.clamp(1-dist/.26,0,1);
    if(dist>0&&dist<.26)slope=-u*Math.sign(px-cx)*.048/.26;
   }else{
    const t=(time*path.speed+path.phase)%4,[x,z,dx,dz]=corners[Math.floor(t)],s=t%1*2*r;
    u=dx;v=dz;px=path.x+x*r+u*s;pz=path.z+z*r+v*s;
   }
   draw(mesh.instanceMatrix.array,parts,path.first,path.end,px,py,pz,u,v,slope);
   if(tires)draw(tires.instanceMatrix.array,wheels,path.axle,path.last,px,py,pz,u,v,slope);
  }
  mesh.instanceMatrix.needsUpdate=true;if(tires)tires.instanceMatrix.needsUpdate=true;
 });
};
