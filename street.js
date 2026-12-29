'use strict';
// Dekorativní provoz po uzavřených okruzích. Nezasahuje do účetnictví linek.
globalThis.makeStreet=function({scene,era,blocks,moving,material}){
 const T=THREE,old=era<2,rng=World.rng('ulice'),parts=[],routes=[];
 for(const [x,z] of blocks){
  if(rng()>(old?.87:.99))continue;
  const first=parts.length,paint=old?['#35465b','#b07437','#9d2a19','#326b54']:['#a63121','#2c5361','#c4b998','#f1b94c','#568584'];
  const car=paint[Math.floor(rng()*paint.length)];
  // +X dopředu, počátek na povrchu vozovky
  const add=(a,b,c,w,h,d,color,finish=5)=>parts.push([a,b,c,w,h,d,Surfaces.encode(color,finish)]);
  if(era===0||era===1&&routes.length%5===1){
   const tram=routes.length%4===0&&blocks.length>=6;
   if(tram){
    add(0,.019,0,.123,.023,.033,'#ae3024');add(0,.039,0,.111,.023,.03,'#214259',2);add(0,.052,0,.124,.006,.035,'#edc576');
    for(let i=-3;i<=3;i++)add(i*.017,.04,0,.003,.022,.032,'#f8df99');
    add(0,.068,0,.004,.028,.004,'#383023');add(0,.082,0,.006,.003,.036,'#47392c');
    for(const s of [-1,1])add(s*.041,.007,0,.018,.014,.032,'#1c1e19');
   }else{
    const coat=routes.length%3?'#713a1e':'#cfa174';
    add(-.031,.02,0,.059,.022,.036,car);add(-.037,.041,0,.038,.023,.03,'#242932');add(-.038,.054,0,.047,.005,.038,'#141a20');
    add(0,.036,0,.01,.016,.014,'#433120');add(0,.047,0,.011,.01,.011,'#d7a268');
    add(.033,.029,0,.042,.021,.018,coat);add(.052,.04,0,.013,.027,.014,coat);add(.06,.051,0,.021,.012,.014,coat);
    for(const s of [-1,1]){
     add(.012,.024,.01*s,.046,.004,.003,'#8e653d');
     for(const a of [-1,1]){add(.033+a*.014,.012,.006*s,.005,.024,.005,coat);add(-.031+a*.019,.012,.018*s,.02,.021,.005,'#32291e')}
    }
   }
   const k=tram?'tramvaje':'povozy';scene.userData.styles[k]=(scene.userData.styles[k]||0)+1;
   routes.push({x,z,first,end:parts.length,phase:rng()*4,speed:tram?.15:.074});continue;
  }
  add(0,.01,0,.063,.013,.028,car);add(-.005,.022,0,.038,old?.016:.011,.026,'#345577',2);
  add(-.005,old?.031:.029,0,.043,.004,.03,old?'#231d18':car);
  for(const sign of [-1,1]){
   add(.032,.012,sign*.01,.004,.006,.006,'#fff2ad',0);
   for(const side of [-1,1])add(sign*.019,.006,side*.014,.012,.012,.005,'#181a1b',0);
   add(-.006,.022,sign*.014,.003,.014,.002,car);
  }
  if(old){add(.023,.018,0,.014,.009,.021,car);add(.031,.016,0,.003,.014,.013,'#c59b63')}
  routes.push({x,z,first,end:parts.length,phase:rng()*4,speed:(old?.096:.141)+rng()*.024});
 }
 if(!parts.length)return;
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),material(),parts.length);mesh.name='Pouliční provoz';mesh.frustumCulled=false;mesh.receiveShadow=true;scene.add(mesh);
 parts.forEach((v,i)=>mesh.setColorAt(i,v[6]));
 const corners=[[-1,-1,1,0],[1,-1,0,1],[1,1,-1,0],[-1,1,0,-1]],r=.218;
 moving.push((time,d)=>{
  mesh.visible=d<6;if(!mesh.visible)return;
  const a=mesh.instanceMatrix.array;
  for(const path of routes){
   const t=(time*path.speed+path.phase)%4,[x,z,u,v]=corners[Math.floor(t)],s=t%1*2*r;
   const px=path.x+x*r+u*s,pz=path.z+z*r+v*s;
   for(let i=path.first;i<path.end;i++){
    const [dx,dy,dz,w,h,l]=parts[i],j=i*16;
    a[j]=u*w;a[j+2]=v*w;a[j+5]=h;a[j+8]=-v*l;a[j+10]=u*l;
    a[j+12]=px+u*dx-v*dz;a[j+13]=.021+dy;a[j+14]=pz+v*dx+u*dz;
   }
  }
  mesh.instanceMatrix.needsUpdate=true;
 });
};
