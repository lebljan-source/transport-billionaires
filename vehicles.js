'use strict';
// Hand-built vintage miniatures in metres; local track and terrain use kilometres.
globalThis.makeVehicle=function(scene,{l,points,reverse,progress,color,mark=0},kit){
 const T=THREE,pi=Math.PI,G=Transport,kind=Economy.family[l.vehicle],ink='#172634',coal='#232426',gold='#ecb045',rim='#b68245',white='#ffefc9',red=color||'#c63524',glass='#244757',blue=color||'#116271',glow='#fff9b1';
 const train=kind==='train',tram=kind==='tram',plane=kind==='plane',ship=kind==='ship',truck=kind==='truck',rail=train||tram;
 const units=[],moving=[],large=l.size==='L',small=l.size==='S';
 const coupled=large&&(tram||kind==='bus'&&l.vehicle!=='bus');
 function unit(offset){const {part:B,finish,root}=kit(scene);const k=train?1:small?.75:large&&!coupled?1.18:1;
  root.scale.set(.001*k*(train||coupled?1:small?.81:large?1.26:1),.001*k,.001*k);units.push({offset,root});
  const C=(x,y,z,d,h,c,r=0,rx=0)=>B(x,y,z,d,h,d,c,0,r,'cyl',rx);
  function wheels(xs,r){for(const x of xs)for(const s of [-1,1]){
   C(x,r,s*22,r*2,7,coal,0,pi/2);C(x,r,s*26,r*1.54,2,train?red:rim,0,pi/2);C(x,r,s*27,r*.58,3,white,0,pi/2);
  }}
  function coach(w,h,c){B(0,19,0,w,13,48,ink);B(0,33,0,w,26,47,c);B(0,51,0,w-2,24,46,white);
   B(0,43,0,w+2,3,49,gold);B(0,65,0,w+7,7,52,ink);B(0,70,0,w,4,43,'#49515a');
   for(let s of [-1,1]){for(let i=0;i<h;i++)B((i-(h-1)/2)*(w-9)/h,53,s*23,(w-9)/h-4,15,2,i%3?glass:glow);
    B(s*w/2,52,0,3,16,36,glass);B(w/2+2,32,s*15,4,7,7,glow)}
   for(const s of [-1,1]){
    B(0,39,s*24,w,2,2,rim);B(0,61,s*24,w,2,2,rim);
    B(s*(w/2-9),35,0,2,27,51,ink);B(s*(w/2+3),21,0,9,5,12,coal);
    for(let i=0;i<h;i++)B((i-(h-1)/2)*(w-9)/h,56,s*24,(w-9)/h-3,1.3,1,rim);
   }
   for(let j=-2;j<=2;j++)C(j*19,73,0,7,5,rim);
   wheels([-w*.32,w*.32],11);
  }
  if(truck&&large){
   B(52,18,0,94,10,46,ink);B(66,40,0,47,37,48,red);B(69,58,0,43,20,45,glass);B(65,70,0,48,6,51,white);
   B(-35,45,0,139,47,49,blue);B(-35,69,0,140,4,50,white);B(-35,21,0,143,6,48,ink);
   for(const s of [-1,1]){B(-35,36,25*s,139,4,2,gold);for(let i=-5;i<=5;i++)B(-35+i*12,49,25*s,2,34,2,glass);B(90,30,s*14,3,7,9,glow)}wheels([-86,-60,18,70],12);
  }else if(!['bus','truck','lorry','train','tram','plane','ship'].includes(l.vehicle))modernVehicle({color,id:l.vehicle,kind,B,C,wheels,offset,kit,root,moving});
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
   for(const s of [-1,1]){
    B(19,63,s*24,109,2,2,rim);B(-56,43,s*27,31,9,2,ink);
    for(let j=-1;j<2;j++)B(-56+j*6,43,s*28,3,5,1,gold);
    for(let j=0;j<7;j++)C(-25+j*15,62,s*23,2,10,rim);
    for(let j=0;j<3;j++)B(-78,15+j*6,s*29,12,2,6,rim);
    B(46,27,s*24,24,10,8,ink);B(24,22,s*29,38,3,3,white);
   }
   C(74,77,0,14,15,ink,pi/2);C(82,77,0,10,2,glow,pi/2);
   for(let i=0;i<12;i++){const a=i*pi/6;C(82,54+16*Math.sin(a),16*Math.cos(a),2.6,3,rim,pi/2)}
   wheels([-57,-19,19],18);wheels([52,72],10);
   for(const s of [-1,1]){const rod=kit(root);rod.part(-19,18,s*29,91,5,4,'#e1ccac');const bar=rod.finish();moving.push(t=>bar.position.set(Math.sin(t*12)*8,Math.cos(t*12)*8,0))}
   // Světlá pára a tmavší saze místo samostatných hranatých obláčků.
   const steam=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{night:{value:0}},
    vertexShader:`varying vec2 p;varying float age;void main(){p=uv*2.-1.;age=instanceColor.r;vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*(.046+age*.154);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 p;varying float age;uniform float night;void main(){float f=length(p)+.08*sin(p.x*11.+age*15.)*cos(p.y*8.);vec3 c=mix(vec3(.29,.27,.25),vec3(.93,.88,.79),smoothstep(.0,.54,age));gl_FragColor=vec4(c*(1.-.71*night),(1.-smoothstep(.14,1.,f))*.59*(1.-age));
     #include <colorspace_fragment>
    }`});
   const plume=new T.InstancedMesh(new T.PlaneGeometry(),steam,25);plume.frustumCulled=false;scene.add(plume);
   const mat=new T.Matrix4(),col=new T.Color(),origin=new T.Vector3();
   moving.push(time=>{
    plume.visible=root.visible;steam.uniforms.night.value=TB.view.night;
    for(let j=0;j<plume.count;j++){
     const a=(time*.76+j/plume.count)%1;
     origin.set(.057-a*.29+.013*Math.sin(a*16+j),.106+a*.19,.018*Math.sin(a*12+j)).applyQuaternion(root.quaternion).add(root.position);
     plume.setMatrixAt(j,mat.makeTranslation(origin.x,origin.y,origin.z));plume.setColorAt(j,col.setRGB(a,0,0));
    }
    plume.instanceMatrix.needsUpdate=plume.instanceColor.needsUpdate=true;
   });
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
  if(large&&l.vehicle==='bus'){
   B(0,84,0,117,25,48,white);B(0,74,0,122,5,50,red);B(0,100,0,125,7,51,ink);
   for(const s of [-1,1]){B(s*58,86,0,3,15,37,glass);for(let j=-3;j<=3;j++)B(j*16,86,24*s,12,16,2,glass);B(0,96,24*s,119,2,2,gold)}
  }
  if(large&&l.vehicle==='jet')for(const s of [-1,1]){C(-33,26,s*109,19,38,blue,pi/2);B(-49,49,s*122,14,18,3,gold)}
  if(large&&l.vehicle==='ship')for(const s of [-1,1]){B(-29,78,s*30,116,7,5,white);for(let j=-6;j<=1;j++)B(j*13,71,s*30,2,12,2,rim)}
  if(coupled&&!offset)for(let i=0;i<5;i++)B(-72-i*4,40,0,3,49,43,i%2?ink:'#566370');
  if(color){
   const [x,y,z,w]=plane?[-74,66,5,20]:ship?[50,21,39,26]:truck?[40,30,27,17]:[-29,30,29,17];
   for(const side of [-1,1]){B(x,y,side*z,w*1.35,w,3,color);Cesta.badge(B,mark,x,y,side*(z+2),w*.84)}
  }
  finish();
  // The key shadow is baked. Moving machines instead carry a small contact shadow.
  root.traverse(o=>{if(o.isMesh)o.castShadow=false});
  if(!plane&&!ship){
   const shade=new T.Mesh(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x101b2c,transparent:true,opacity:.36,depthWrite:false}));
   shade.rotation.x=-pi/2;shade.position.y=2;shade.scale.set(train?94:69,34,1);root.add(shade);
  }
  if(!offset&&!ship&&!plane){
   const beam=new T.Mesh(new T.ConeGeometry(34,158,20,1,true),new T.MeshBasicMaterial({color:0xffe6a1,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));
   beam.rotation.z=1.44;beam.position.set(165,24,0);root.add(beam);moving.push(()=>beam.material.opacity=TB.view.night*.105);
  }
 }
 function wood(){return '#955932'}
 unit(0);if(train)for(let i=0;i<(l.cars||2);i++)unit(.173+.162*i);
 if(coupled)unit(tram?.173:.156);
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+G.dist(points[i-1],points[i]));const size=lengths.at(-1);
 function pose(root,d,dir){let i=1;while(i<points.length-1&&lengths[i]<d)i++;
  const a=points[i-1],b=points[i],span=Math.max(1e-6,lengths[i]-lengths[i-1]),q=(d-lengths[i-1])/span;
  root.position.set(a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q+(rail?.011:0),a.z+(b.z-a.z)*q);root.rotation.set(0,Math.atan2(dir*(a.z-b.z),dir*(b.x-a.x)),dir*Math.atan2(b.y-a.y,span),'YXZ');
  root.visible=!(a.form==='tunnel'&&b.form==='tunnel');
 }
 // Zásah je součástí 3D scény jen po dobu uzavírky. Žádné postavy ani oběti.
 let rescue;
 if(l.damage){const {part:B,finish,root}=kit(scene);rescue=root;root.name='Zásah';
  for(const z of [-.082,.082]){B(0,.026,z,.107,.041,.045,red);B(.031,.043,z,.041,.024,.041,glass);B(.025,.058,z,.013,.008,.035,glow);
   for(const x of [-.034,.034])for(const side of [-.023,.023])B(x,.012,z+side,.022,.023,.009,ink,0,0,'ball');
   B(-.023,.043,z,.052,.009,.048,white)}finish();
  const smoke=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0x5c6366,transparent:true,opacity:.43,depthWrite:false}));
  for(let i=0;i<5;i++){const puff=smoke.clone();root.add(puff);moving.push(t=>{const f=(i/5+t*.23)%1;puff.position.set(f*.084,.05+f*.23,0);puff.scale.setScalar(.012+.048*f)})}
 }
 return time=>{
  const a=l.km?Pohyb.state(l):l;
  const t=rescue?.5:progress?progress(a.t):(reverse?1-a.t:a.t),dir=(reverse?-1:1)*a.dir;
  if(rescue)pose(rescue,size*t,dir);
  const tail=units.at(-1).offset,spacing=Math.min(1,(size+.26)/(tail||1));
  for(const {offset,root} of units){
   // Poloha jednotlivých vozů nezávisí na obrácení směru v konečné.
   const pad=Math.max(0,(tail*spacing-.26)/2);
   const d=(train||coupled)?pad+(size-2*pad)*t+(tail/2-offset)*spacing:size*t;
   if(t>1||t<0)root.visible=false;else pose(root,d,dir);
  }
  for(const update of moving)update(time);const engine=units[0].root;
  if(rescue){engine.rotation.x=.38;engine.rotation.y+=.21}else if(ship)engine.rotation.x=Math.sin(time*2)*.048;
 };
};
