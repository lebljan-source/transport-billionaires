'use strict';
// Hand-built vintage miniatures in metres; local track and terrain use kilometres.
globalThis.makeVehicle=function(scene,{l,points,reverse},kit){
 const T=THREE,pi=Math.PI,G=Transport,kind=Economy.family[l.vehicle],ink='#172634',coal='#232426',gold='#ecb045',rim='#b68245',white='#ffefc9',red='#c63524',glass='#244757',blue='#116271',glow='#fff9b1';
 const train=kind==='train',tram=kind==='tram',plane=kind==='plane',ship=kind==='ship',truck=kind==='truck',rail=train||tram;
 const units=[],cloud=[],moving=[];
 function unit(offset){const {part:B,finish,root}=kit(scene);root.scale.setScalar(.001);units.push({offset,root});
  const C=(x,y,z,d,h,c,r=0,rx=0)=>B(x,y,z,d,h,d,c,0,r,'cyl',rx);
  function wheels(xs,r){for(const x of xs)for(const s of [-1,1]){
   C(x,r,s*22,r*2,7,coal,0,pi/2);C(x,r,s*26,r*1.54,2,train?red:rim,0,pi/2);C(x,r,s*27,r*.58,3,white,0,pi/2);
  }}
  function coach(w,h,c){B(0,19,0,w,13,48,ink);B(0,33,0,w,26,47,c);B(0,51,0,w-2,24,46,white);
   B(0,43,0,w+2,3,49,gold);B(0,65,0,w+7,7,52,ink);B(0,70,0,w,4,43,'#49515a');
   for(let s of [-1,1]){for(let i=0;i<h;i++)B((i-(h-1)/2)*(w-9)/h,53,s*23,(w-9)/h-4,15,2,i%3?glass:glow);
    B(s*w/2,52,0,3,16,36,glass);B(w/2+2,32,s*15,4,7,7,glow)}
   wheels([-w*.32,w*.32],11);
  }
  if(!['bus','truck','train','tram','plane','ship'].includes(l.vehicle))modernVehicle({id:l.vehicle,kind,B,C,wheels,offset,kit,root,moving});
  else if(offset){
   if([G.people,G.mail].includes(l.cargo))coach(153,8,blue);
   else{B(0,20,0,141,12,51,ink);B(0,34,0,140,26,48,'#a24928');for(let i=-3;i<=3;i++)B(i*21,35,0,3,29,51,ink);wheels([-50,50],11);
    const load=kit(root);for(let i=-2;i<3;i++)load.part(i*24,46,0,36,25,44,l.cargo==='uhlí'?coal:gold,0,0,'ball');const bin=load.finish();moving.push(()=>bin.visible=!!l.load)}
  }else if(train){
   B(-2,24,0,170,13,51,ink);B(0,30,0,175,6,54,red);C(19,54,0,47,114,coal,pi/2);
   for(const x of [-29,1,33,70])C(x,54,0,49,4,x===70?rim:'#465362',pi/2);
   C(77,54,0,40,9,ink,pi/2);C(83,54,0,12,5,gold,pi/2);C(57,86,0,15,36,coal);C(57,103,0,22,6,rim);
   C(-2,79,0,21,21,rim);C(25,77,0,17,14,red);B(-56,52,0,52,47,51,'#155447');B(-56,77,0,54,7,55,gold);B(-56,83,0,65,7,62,ink);
   for(const s of [-1,1]){B(-55,63,s*26,28,21,2,glow);B(-56,63,s*28,3,22,2,ink);B(87,32,s*17,6,8,9,glow);B(87,21,s*18,16,6,7,ink)}
   wheels([-57,-19,19],18);wheels([52,72],10);
   for(const s of [-1,1]){const rod=kit(root);rod.part(-19,18,s*29,91,5,4,'#e1ccac');const bar=rod.finish();moving.push(t=>bar.position.set(Math.sin(t*12)*8,Math.cos(t*12)*8,0))}
   for(let j=0;j<13;j++){const f=new T.Mesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({transparent:true,depthWrite:false,color:'#f0e2d4'}));scene.add(f);cloud.push(f)}
  }else if(tram){coach(165,9,red);B(0,75,0,92,7,32,white);for(const s of [-1,1]){B(0,91,s*8,57,3,3,ink,0,.48);B(0,116,s*8,57,3,3,ink,0,-.48)}B(-26,129,0,6,3,45,ink)}
  else if(truck){B(0,19,0,140,10,44,ink);B(37,34,0,37,29,43,red);B(37,52,0,34,18,40,glass);B(37,63,0,42,6,47,gold);B(62,34,0,23,22,32,red);B(74,34,0,3,17,23,ink);wheels([-44,49],12);
   B(-27,32,0,85,23,46,wood());for(const x of [-66,-27,11])B(x,33,0,4,26,48,ink);
   const load=kit(root);load.part(-26,45,0,77,22,40,l.cargo==='uhlí'?coal:gold);const bin=load.finish();moving.push(()=>bin.visible=!!l.load);
  }else if(plane){C(0,47,0,38,172,white,pi/2);C(86,47,0,39,26,red,pi/2);B(10,44,0,53,7,279,gold);B(-75,47,0,29,5,95,red);B(-76,65,0,23,45,6,red);B(53,66,0,32,16,31,glass);
   for(const z of [-1,1])for(let i=-3;i<=2;i++)B(i*14,51,z*18,9,10,3,glass);
   wheels([-50,37],10);const rotor=kit(root);rotor.part(0,0,0,4,96,7,ink);rotor.part(0,0,0,4,7,96,ink);const prop=rotor.finish();prop.position.set(102,47,0);moving.push(t=>prop.rotation.x=t*28);
  }else if(ship){B(0,10,0,265,50,73,ink);B(0,2,0,266,13,74,red);B(0,34,0,269,8,76,white);
   for(let i=0;i<6;i++)B(136+5*i,13+i*2,0,8,46-i*4,68-i*11,ink);
   B(-15,54,0,171,34,57,white);B(-15,73,0,181,6,68,wood());B(35,87,0,62,25,47,white);B(35,101,0,72,5,55,ink);
   for(const s of [-1,1])for(let i=-7;i<=5;i++)B(i*12,56,s*29,7,13,3,glass);
   for(const x of [-56,-18]){C(x,101,0,23,56,red);C(x,129,0,24,12,ink)}
   B(89,88,0,4,111,4,rim);B(76,138,0,25,15,2,red);for(const s of [-1,1])B(-107,2,s*49,135,2,5,'#cce8cd',s*.19);
  }else{coach(121,6,'#df761f');B(68,31,0,22,22,37,gold);B(80,31,0,3,16,23,ink);for(const s of [-1,1])B(80,32,s*16,6,7,6,glow);B(-8,74,0,76,8,35,wood())}
  finish();
  // The key shadow is baked. Moving machines instead carry a small contact shadow.
  root.traverse(o=>{if(o.isMesh)o.castShadow=false});
  if(!plane&&!ship){
   const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x101b2c,transparent:true,opacity:.36,depthWrite:false}));
   shade.rotation.x=-pi/2;shade.position.y=2;shade.scale.set(train?94:69,34,1);root.add(shade);
  }
  if(!offset&&train){
   const beam=new T.Mesh(new T.ConeGeometry(34,158,20,1,true),new T.MeshBasicMaterial({color:0xffe6a1,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));
   beam.rotation.z=1.44;beam.position.set(165,24,0);root.add(beam);moving.push(()=>beam.material.opacity=TB.view.night*.105);
  }
 }
 function wood(){return '#955932'}
 unit(0);if(train){unit(.173);unit(.335)}
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+G.dist(points[i-1],points[i]));const size=lengths.at(-1);
 function pose(root,d,dir){let i=1;while(i<points.length-1&&lengths[i]<d)i++;
  const a=points[i-1],b=points[i],span=Math.max(1e-6,lengths[i]-lengths[i-1]),q=G.point(a,b,(d-lengths[i-1])/span);
  root.position.set(q.x,q.y+(rail?.011:0),q.z);root.rotation.set(0,Math.atan2(dir*(a.z-b.z),dir*(b.x-a.x)),dir*Math.atan2(b.y-a.y,span),'YXZ');
  root.visible=!(a.form==='tunnel'&&b.form==='tunnel');
 }
 return time=>{
  const t=(reverse?1-l.t:l.t)*(l.external?3:1),dir=(reverse?-1:1)*l.dir;
  for(const {offset,root} of units){if(t>1)root.visible=false;else pose(root,size*t-offset*dir,dir)}
  for(const update of moving)update(time);const engine=units[0].root;
  if(ship)engine.rotation.x=Math.sin(time*2)*.048;
  for(let j=0;j<cloud.length;j++){
   const f=cloud[j],age=(time*.69+j/cloud.length)%1;f.visible=engine.visible;
   f.position.set(.057-age*.26,.105+age*.16,.011*Math.sin(age*12)).applyQuaternion(engine.quaternion).add(engine.position);f.scale.setScalar(.013+age*.047);f.material.opacity=.78*(1-age);
  }
 };
};
