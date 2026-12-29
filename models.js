'use strict';
// Units in km. Instanced pieces share geometry, material and shadow passes.
globalThis.makeModels=function(scene,p,season,clock,clear){
 let skip=false;
 const T=THREE,{rng,river,height,wet}=World,rand=rng(p.name),pick=a=>a[Math.floor(rand()*a.length)],pi=Math.PI;
 const snow=season===3,green=season===2?['#a84420','#d77720','#bc9c21','#b5341e']:snow?['#a4c4bf','#bfd2d3','#e0ecdf']:['#387744','#64953e','#78a52d','#376a39','#95b444'];
 const stone='#cfb58e',copper='#347f73',metal='#324455',gold='#e4a247',cream='#f2dcae',tile=['#bc472a','#cc5930','#ab3824','#d96a3b','#7b3b32','#475769'];
 const boxG=new T.BoxGeometry(),cylG=new T.CylinderGeometry(.5,.5,1,10),spireG=new T.ConeGeometry(.5,1,8),leafG=new T.DodecahedronGeometry(.5),pineG=new T.ConeGeometry(.5,1,6);
 const roofG=new T.CylinderGeometry(.707,.707,1,4,1,false,Math.PI/4); // ridge along X
 const pos=roofG.attributes.position;for(let i=0;i<pos.count;i++)if(pos.getY(i)>.49){pos.setX(i,pos.getX(i)*.67);pos.setZ(i,pos.getZ(i)*.025)}roofG.computeVertexNormals();
 const windowG=new T.PlaneGeometry();
 const batches=new Map(),tmp=new T.Object3D(),modelMat=new T.MeshLambertMaterial({flatShading:true}),winMat=new T.MeshBasicMaterial({color:0xffffff}),lampMat=new T.MeshBasicMaterial();
 const batchesKey=(g,m)=>g.uuid+m.uuid;
 function put(g,x,y,z,w,h,d,c,ry=0,rz=0,m=modelMat){if(skip)return;let key=batchesKey(g,m);if(!batches.has(key))batches.set(key,{g,m,objects:[]});
  tmp.position.set(x,y+h/2,z);tmp.rotation.set(0,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();batches.get(key).objects.push([tmp.matrix.clone(),new T.Color(c)])}
 const box=(...a)=>put(boxG,...a),cyl=(x,y,z,w,h,c)=>put(cylG,x,y,z,w,h,w,c),spire=(x,y,z,w,h,c)=>put(spireG,x,y,z,w,h,w,c);
 const bulbs=[],smoke=[],moving=[];
 // Decorative foot traffic. Actual fares and vehicles belong to the simulation.
 const walkers=[];
 function walker(x,z,l,phase){
  const parts=[];
  for(const [w,h,y,c] of [[.012,.025,.014,pick(['#205469','#b45134','#2b2626','#295744','#b58840'])],[.01,.01,.031,'#ebb597'],[.014,.004,.037,metal]]){
   parts.push({w,h,y,c});
  }
  walkers.push({x,z,l,phase,parts})
 }
 function pitCarts(){
  for(let i=0;i<34;i++)box(-1.16+i*.061,.022,.59,.017,.007,.13,'#503a2e');
  for(let s of [-1,1])box(-.15,.029,.59+s*.04,2.1,.008,.009,metal);
  for(let j=0;j<3;j++){
   const cart=new T.Group();for(let [x,y,z,w,h,d,c] of [[0,.095,0,.151,.078,.099,'#a35424'],[0,.134,0,.16,.012,.105,'#603a22'],[0,.147,0,.134,.021,.079,'#21232c'],[-.05,.05,0,.038,.03,.096,metal],[.05,.05,0,.038,.03,.096,metal]]){
    const o=new T.Mesh(boxG,new T.MeshLambertMaterial({color:c}));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;cart.add(o)
   }scene.add(cart);moving.push(t=>cart.position.set(-.34+j*.17+.68*Math.sin(t*.51),0,.59));
  }
  for(let s of [-1,1])beam(-.85,.098,-.035,.787,s*.106,.006,metal);
 }
 function lamp(x,y,z){cyl(x,y,z,.005,.056,metal);put(boxG,x,y+.056,z,.012,.014,.012,cream,0,0,lampMat);bulbs.push(x,y+.064,z)}
 function tree(x,z,size=1,conifer=false){let y=height(p,x,z)-.004,h=(.066+.078*rand())*size;if(y<0)return;
  skip=clear(x,z,.05);cyl(x,y,z,h*.105,h*.56,'#604536');
  if(conifer){put(pineG,x,y+h*.14,z,h*.68,h*.77,h*.68,'#165344');put(pineG,x,y+h*.48,z,h*.57,h*.67,h*.57,snow?'#e4f4fa':'#29745c')}
  else{put(leafG,x,y+h*.32,z,h*.74,h*.79,h*.76,pick(green),rand()*6);if(rand()>.55)put(leafG,x+h*.19,y+h*.61,z,h*.51,h*.6,h*.5,pick(green),rand()*3)}skip=false;
 }
 function windows(x,y,z,w,h,d){const rows=Math.max(1,Math.floor(h/.036));
  for(let f=0;f<4;f++){const along=f%2?d:w,count=Math.max(1,Math.floor(along/.036));
   for(let j=0;j<count;j++)for(let r=0;r<rows;r++){
    const u=((j+.5)/count-.5)*along,v=(f<2?1:-1)*.5;
    put(windowG,x+(f%2?v*(w+.003):u),y+(r+.52)*h/rows-.009,z+(f%2?u:v*(d+.003)),.014,.021,1,rand()>.36?pick(['#fff9ce','#ffd582','#ffdcb1']):'#111c29',f*pi/2,0,winMat)
   }
  }
 }
 function house(x,z,w,d,h){const y=.019,c=pick(['#e4c990','#f1e4cb','#d09971','#e1b06d','#d5d0bd','#efdcc1','#c38463','#b4c5bf']);
  skip=clear(x,z,.13);box(x,y,z,w,h,d,c);windows(x,y,z,w,h,d);box(x,y+h-.009,z,w+.008,.012,d+.009,cream);
  put(roofG,x,y+h,z,w+.016,.052,d+.016,snow?'#faf8ed':pick(tile));
  box(x,y+.005,z,w+.003,.013,d+.003,'#97816c');
  box(x-w*.27,y+.003,z+d/2+.002,.026,.035,.006,'#594635');
  if(Math.sin(x*183+z*24)>.24){
   const awning=Math.sin(z*65)>0?'#266e69':'#ac4336';
   for(let j=-2;j<=2;j++)box(x+j*.024,y+.04,z+d/2+.012,.024,.009,.027,j%2?cream:awning);
  }
  if(rand()>.3)box(x+w*.24,y+h+.021,z-.019,.015,.05,.016,'#98543a');skip=false;
 }
 function tower(x,z,y,h,w,roof){box(x,y,z,w,h,w,cream);windows(x,y,z,w,h,w);box(x,y+h-.02,z,w*1.14,.026,w*1.14,stone);cyl(x,y+h,z,w*.88,.053,metal);spire(x,y+h+.044,z,w*1.25,w*1.65,roof);cyl(x,y+h+.037+w*1.65,z,.006,.052,gold);put(leafG,x,y+h+.078+w*1.65,z,.022,.023,.022,gold)}
 function cathedral(x,z){box(x,.02,z,.24,.214,.34,stone);windows(x,.02,z,.24,.214,.34);put(roofG,x,.23,z,.41,.136,.265,snow?'white':copper,pi/2);
  for(let s of [-1,1]){tower(x+s*.098,z+.137,.02,.326,.095,metal);for(let i=0;i<5;i++)box(x+s*.125,.023,z-.16+.072*i,.03,.225,.02,cream)}
  cyl(x,.283,z-.09,.158,.08,stone);put(leafG,x,.32,z-.09,.19,.175,.19,copper);spire(x,.472,z-.09,.051,.092,gold);
 }
 function bridge(z,big){let x=river(p,z),l=big?1.18:.91,w=big?.127:.091;
  box(x,.04,z,l,.024,w,'#ad9879');box(x,.064,z,l,.005,w,'#8e8373');
  for(let s of [-1,1]){box(x,.064,z+s*(w/2-.006),l,.012,.009,cream);
   for(let i=-3;i<=3;i++)lamp(x+i*l/8,.067,z+s*(w/2-.007));
   if(big)tower(x+s*.32,z-.037,.067,.142,.075,metal);
  }
  for(let j=-4;j<=4;j++){let xx=x+j*l/10;box(xx,-.031,z,.052,.084,w+.009,stone);for(let s of [-1,1])box(xx+s*.024,.022,z,.023,.024,w-.006,stone,0,-s*.67)}
 }
 function town(){
  const era=Economy.era(TB.game),growth=Economy.district(TB.game,p);
  const size=Math.min(2.4,1.08+Math.log10(Math.max(1,p.pop/17000))*.51+growth*.12),step=.47;
  const district=makeDistrict({p,era,box,cyl,spire,put,boxG,cylG,winMat,clear,tree,scene,moving});
  // Quays, stone embankments and paths following the river.
  for(let i=-54;i<55;i++){let z=i*.055,x=river(p,z),a=Math.atan((river(p,z+.01)-river(p,z-.01))/.02);
   for(let s of [-1,1]){box(x+s*.156,-.02,z,.035,.045,.086,'#a49d83',a);box(x+s*.191,.019,z,.054,.006,.088,stone,a);if(i%3===0)tree(x+s*.214,z,.86);if(i%5===1)lamp(x+s*.17,.025,z)}
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const x=i*step,z=j*step,r=Math.hypot(x,z);if(r>size+.14)continue;
   if(Math.abs(x-river(p,z))<.55)continue;
   box(x,.017,z,.471,.003,.471,'#8b806d');box(x,.02,z,.4,.004,.4,snow?'#ced5cf':'#c6b89a');
   if(i===1&&j===0){cathedral(x,z);continue}
   if(district(i,j,x,z))continue;
   if((i===1&&j===1)||rand()<.13){box(x,.024,z,.35,.004,.34,snow?'#deedee':'#839b53');for(let k=0;k<8;k++)tree(x+rand()*.32-.16,z+rand()*.32-.16);continue}
   for(let s of [-1,1])for(let t of [-1,1]){
    if(r>size*.69&&rand()<.4){tree(x+s*.108,z+t*.114);continue}
    house(x+s*.098,z+t*.099,.146+.04*rand(),.14+.034*rand(),.066+(.045+.106*(1-r/(size+.2)))*rand());
   }
   lamp(x+.19,.024,z+.19);tree(x-.178,z+.18,.78)
  }
  // Smaller waterfront buildings fill irregular gaps.
  for(let i=-10;i<=10;i++)for(let s of [-1,1]){let z=i*.2,x=river(p,z)+s*.361;
   if(Math.abs(z-.235)<.16||Math.abs(Math.abs(z)-1.175)<.16||Math.abs(x-river(p,Math.round(z/step)*step))>.46)continue;
   if(i%4===0)tree(x,z,1.25);else house(x,z,.143,.147,.08+rand()*.105)
  }
  for(const z of [.235,1.175,-1.175]){
   const main=z===.235,cx=river(p,z),end=main?.59:.455;
   bridge(z,main);
   for(let s of [-1,1]){
    const from=cx+s*end,to=s*(main?2.16:1.75);
    // Sloped landings meet bridge deck and street at the same top surface.
    box(from+s*.13,.039,z,.268,.014,.078,'#908677',0,-s*.175);
    for(const side of [-1,1])box(from+s*.13,.046,z+side*.037,.271,.012,.008,cream,0,-s*.175);
    const start=from+s*.252;
    box((start+to)/2,.019,z,Math.abs(to-start),.004,.073,'#908677');
    box(to,.019,z,.118,.004,.12,'#b7a481');
    for(let i=0;i<5;i++)walker(cx,z+s*.021,end*1.72,rand());
   }
  }
  if(p.name==='Praha'){box(-1.55,.02,-.88,.83,.09,.38,stone);for(let j=0;j<4;j++){let x=-1.85+j*.2;box(x,.11,-.83,.2,.096,.2,cream);put(roofG,x,.206,-.83,.208,.052,.21,'#b84c36')}tower(-1.61,-.94,.11,.29,.097,copper);tower(-1.39,-.94,.11,.24,.083,metal)}
 }
 function chimney(x,z,h){for(let j=0;j<7;j++)cyl(x,.019+h*j/7,z,.066-.004*j,h/7+.001,j>3&&j%2?'#f4dbc3':'#ac4932');smoke.push([x,.019+h,z])}
 function hall(x,z,w,d){box(x,.02,z,w,.16,d,'#a85534');windows(x,.02,z,w,.16,d);put(roofG,x,.18,z,w+.02,.08,d+.024,'#3b505b');for(let i=-1;i<=1;i++)box(x+i*.09,.02,z+d/2+.003,.069,.083,.01,metal)}
 function beam(x1,y1,x2,y2,z,w,c){box((x1+x2)/2,(y1+y2-w)/2,z,Math.hypot(y2-y1,x2-x1),w,w,c,0,Math.atan2(y2-y1,x2-x1))}
 function works(){const k=p.kind,port=k==='přístav';
  box(port?.47:0,.009,0,port?1.96:2.86,.013,1.87,'#a09075');box(.45,.022,.43,1.85,.004,.11,'#76726b');
  for(let j=-4;j<=4;j++)lamp(.47+j*.21,.022,.5);
  hall(.62,-.43,.6,.35);hall(.73,-.074,.44,.28);hall(-.14,-.58,.53,.27);
  if(k==='uhlí'||k==='ruda'){
   pitCarts();
   const ore=k==='ruda'?'#9c4931':'#39393b';
   for(let j=0;j<3;j++)for(let i=0;i<6;i++)put(leafG,-1+.16*i,.02,.09+j*.18,.29,.095+rand()*.13,.29,ore,rand()*3);
   for(let s of [-1,1]){const z=s*.106;for(let t of [-1,1])beam(t*.23,.024,t*.106,.62,z,.034,metal);
    for(let i=0;i<4;i++){let w=.202-i*.024;beam(-w,.09+i*.12,w-.023,.21+i*.12,z,.013,gold);beam(w,.09+i*.12,-w+.023,.21+i*.12,z,.013,gold)}
    const wheel=new T.Mesh(new T.TorusGeometry(.09,.012,6,24),new T.MeshStandardMaterial({color:0xd67428}));wheel.position.set(0,.723,z);scene.add(wheel);for(let a=0;a<pi;a+=pi/4)box(0,.718,z,.18,.009,.012,gold,0,a);
   }
   box(0,.61,0,.33,.041,.33,metal);beam(.03,.61,.7,.13,0,.048,metal);chimney(.32,-.35,.61);chimney(.47,-.35,.49);
  }else if(port){
   // Quay edge, moorings, cargo stacks and a coastal freighter.
   box(-.516,-.046,0,.045,.072,1.87,'#756d62');
   for(let i=-8;i<=8;i++){cyl(-.506,.024,i*.11,.025,.025,metal);box(-.54,-.007,i*.11,.012,.032,.046,'#233342')}
   for(let j=0;j<3;j++)for(let i=0;i<5;i++)for(let h=0;h<1+(j+i)%3;h++){
    const x=-.25+i*.145,z=-.2+j*.158,y=.023+h*.066;
    box(x,y,z,.139,.064,.109,(Economy.year(TB.game)<1956?['#926442','#be8f57','#dcb775','#88573d']:['#226779','#a45030','#cda767','#617771'])[(i+j+h)%4]);
    for(const dx of [-.051,.051])box(x+dx,y,z,.006,.066,.111,metal);
   }
   box(-.82,-.025,.16,.235,.093,.88,metal);box(-.82,.066,.16,.24,.017,.89,cream);
   for(let j=0;j<14;j++)box(-.82,-.018,.602+j*.011,.232-j*.016,.094,.014,metal);
   for(let j=0;j<3;j++)box(-.82,.081,.074+.174*j,.178,.038,.151,'#98543a');
   box(-.82,.081,-.166,.2,.086,.165,cream);windows(-.82,.081,-.166,.2,.086,.165);box(-.82,.167,-.166,.219,.015,.176,copper);
   cyl(-.82,.179,-.195,.059,.11,metal);cyl(-.82,.253,-.195,.06,.02,'#cb502a');smoke.push([-.82,.29,-.195]);
   for(let j=-1;j<=1;j++){let z=j*.57;box(-.43,.02,z,.06,.5,.08,gold);box(-.51,.49,z,.75,.052,.08,gold);box(-.37,.38,z,.14,.12,.12,cream);box(-.79,.21,z,.008,.28,.009,metal);box(-.79,.19,z,.053,.029,.03,metal)}
  }else if(['obilí','mouka','ropa'].includes(k)){
   for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){let x=i*.28-.18,z=j*.28+.045,h=k==='ropa'?.19:.37;cyl(x,.02,z,.25,h,cream);cyl(x,h,z,.261,.027,metal);spire(x,h+.027,z,.26,.06,'#94a9ab')}
   if(k==='ropa')for(let t of [-1,1])beam(-.86+t*.19,.02,-.86+t*.037,.72,-.3,.044,metal);
  }else if(k==='dřevo'){for(let i=-7;i<=7;i++)for(let j=0;j<4;j++)put(cylG,i*.067,.019+j*.059-.2,.09,.07,.45,.071,'#9b6338',pi/2,pi/2)}
  else{hall(-.17,.08,.73,.43);for(let j=0;j<3;j++)chimney(-.5+j*.29,-.16,.71)}
  for(let j=-2;j<3;j++)house(j*.24+.24,.77,.193,.165,.099);
 }
 if(p.pop)town();else if(p.id)works();
 if(walkers.length){
  const crowd=new T.InstancedMesh(cylG,modelMat,walkers.length*3);crowd.frustumCulled=false;scene.add(crowd);
  walkers.forEach(({parts},i)=>parts.forEach(({c},j)=>crowd.setColorAt(i*3+j,new T.Color(c))));
  moving.push(t=>{
   tmp.rotation.set(0,0,0);let i=0;
   for(const {x,z,l,phase,parts} of walkers){
    const u=(t*.028+phase)%1,px=x+(Math.abs(u-.5)*2-.5)*l,py=.07+.002*Math.abs(Math.sin(t*7+phase));
    for(const {w,h,y} of parts){tmp.position.set(px,py+y,z);tmp.scale.set(w,h,w);tmp.updateMatrix();crowd.setMatrixAt(i++,tmp.matrix)}
   }crowd.instanceMatrix.needsUpdate=true;
  });
 }
 for(let i=0;i<4100;i++){const x=rand()*13-6.5,z=rand()*13-6.5,r=Math.hypot(x,z);
  if(p.pop?r<2.53:p.id?Math.abs(x)<1.55&&Math.abs(z)<1.04:false)continue;
  if(Math.sin(x*3+z)+Math.cos(z*4)+rand()>.45)tree(x,z,.8+rand()*.75,r>3.1||rand()<.35)
 }
 for(const {g,m,objects} of batches.values()){
  const mesh=new T.InstancedMesh(g,m,objects.length);objects.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c)});mesh.castShadow=m===modelMat;mesh.receiveShadow=mesh.castShadow;scene.add(mesh);
 }
 const glow=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(bulbs,3)),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:clock.night},vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(85./gl_Position.w,4.,80.);}`,fragmentShader:`uniform float night;void main(){float a=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.51,.13,.87*night*exp(-a*9.));}`}));scene.add(glow);
 const puffs=[];for(let [x,y,z] of smoke)for(let i=0;i<11;i++){let puff=new T.Mesh(leafG,new T.MeshLambertMaterial({color:0xb1a79a,transparent:true,depthWrite:false}));scene.add(puff);puffs.push({x,y,z,puff,i})}
 const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:clock.night},vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float night;void main(){gl_FragColor=vec4(1.,.51,.13,.43*night*pow(max(0.,1.-length(v)*2.),2.));}`}),bulbs.length/3);
 for(let j=0;j<bulbs.length;j+=3){tmp.position.set(bulbs[j],bulbs[j+1]-.06,bulbs[j+2]);tmp.scale.setScalar(.23);tmp.rotation.set(-pi/2,0,0);tmp.updateMatrix();halos.setMatrixAt(j/3,tmp.matrix)}scene.add(halos);
 const warm=new T.Color('#ffce8b');
 return (time,night)=>{for(const move of moving)move(time);winMat.color.set('#586876').lerp(warm,night);lampMat.color.set('#edd6a4').multiplyScalar(1+night*1.1);
  for(const {x,y,z,puff,i} of puffs){let age=(time*.25+i/11+Math.abs(x))%1;puff.position.set(x-age*age*.68+age*.046*Math.sin(i+time),y+age*.59,z+Math.sin(age*12+i)*age*.082);puff.scale.setScalar(.061+age*.3);puff.material.opacity=.53*(1-age)**1.5}
 };
};
