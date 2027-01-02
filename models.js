'use strict';
// Units in km. Instanced pieces share geometry, material and shadow passes.
globalThis.makeModels=function*(scene,p,season,clock,clear,quality){
 let skip=false;
 const T=THREE,{rng,river,height,wet}=World,pick=a=>a[Math.floor(rand()*a.length)],pi=Math.PI;
 let rand=rng(p.name);
 const region=Chronicle.region(p),british=p.name==='Londýn';
 const snow=season===3,green=season===2?['#a84420','#d77720','#bc9c21','#b5341e']:snow?['#a4c4bf','#bfd2d3','#e0ecdf']:['#387744','#64953e','#78a52d','#376a39','#95b444'];
 const stone='#cfb58e',copper='#347f73',metal='#324455',gold='#e4a247',cream='#f2dcae',tile=['#bc472a','#cc5930','#ab3824','#d96a3b','#7b3b32','#475769'];
 const trunk=new T.CylinderGeometry(.5,.5,1,5,1,true),pine=new T.ConeGeometry(.5,1,5,1,true);
 const boxG=new T.BoxGeometry(),cylG=new T.CylinderGeometry(.5,.5,1,10),spireG=new T.ConeGeometry(.5,1,8),leafG=new T.DodecahedronGeometry(.5),pineG=quality.grid>144?new T.ConeGeometry(.5,1,9,1,true):pine;
 const roofG=new T.CylinderGeometry(.707,.707,1,4,1,false,Math.PI/4); // ridge along X
 const pos=roofG.attributes.position;for(let i=0;i<pos.count;i++)if(pos.getY(i)>.49){pos.setX(i,pos.getX(i)*.67);pos.setZ(i,pos.getZ(i)*.025)}roofG.computeVertexNormals();
 const windowG=new T.PlaneGeometry();
 const {material,contact}=scene.userData.surfaces;
 const crown=new T.IcosahedronGeometry(.5,1),foliage=material();foliage.flatShading=false;foliage.userData.foliage=true;
 const batches=new Map(),tmp=new T.Object3D(),modelMat=material(),paneMat=material('window'),winMat=new T.MeshBasicMaterial(),lampMat=new T.MeshBasicMaterial();
 const batchesKey=(g,m)=>g.uuid+m.uuid;
 function put(g,x,y,z,w,h,d,c,ry=0,rz=0,m=modelMat){if(skip)return;
  if(g===leafG&&green.includes(c))g=crown;
  if(g===crown||g===pineG)m=foliage;
  let key=batchesKey(g,m);if(!batches.has(key))batches.set(key,{g,m,objects:[]});
  tmp.position.set(x,y+h/2,z);tmp.rotation.set(0,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
  if(g===boxG&&y<.04&&h>.065&&w>.08&&d>.08)contact(x,z,w,d);
  if(g===trunk)contact(x,z,w*3,d*3,.32);

  const id=m===foliage?6:g===roofG?8:g===leafG?(c==='#39393b'||c==='#9c4931'||c==='#817970'?7:6):g===pineG?6:undefined;
  batches.get(key).objects.push([tmp.matrix.clone(),m===modelMat||m===foliage?Surfaces.encode(c,id):new T.Color(c)])}
 const box=(...a)=>put(boxG,...a),cyl=(x,y,z,w,h,c)=>put(cylG,x,y,z,w,h,w,c),spire=(x,y,z,w,h,c)=>put(spireG,x,y,z,w,h,w,c);
 const bulbs=[],smoke=[],moving=[];
 // Decorative foot traffic. Actual fares and vehicles belong to the simulation.
 const walkers=[],blocks=[];
 const people=rng(p.id+' chodci');
 function walker(x,z,l,phase,level=.07,vertical=false,dx=vertical?0:1,dz=vertical?1:0){
  const choose=a=>a[Math.floor(people()*a.length)],coat=choose(['#087798','#c44423','#31324a','#147055','#f1ad32','#fae2ad','#982d48']);
  const skin=choose(['#eaa478','#a16842','#f3be8a']),hat=choose([metal,'#ffdea4','#673c28']);
  const parts=[[.006,.015,.008,metal],[.006,.015,.008,metal],[.015,.019,.023,coat],[.011,.011,.036,skin],[.015,.004,.042,hat]];
  walkers.push({x,z,l,phase,parts,level,vertical,dx,dz,speed:Math.min(.025+.023*people(),.017/l)})
 }
 function pitCarts(){
  for(let i=0;i<34;i++)box(-1.16+i*.061,.022,.59,.017,.007,.13,'#503a2e');
  for(let s of [-1,1])box(-.15,.029,.59+s*.04,2.1,.008,.009,metal);
  for(let j=0;j<3;j++){
   const verts=[],colors=[];for(let [x,y,z,w,h,d,c] of [[0,.095,0,.151,.078,.099,'#a35424'],[0,.134,0,.16,.012,.105,'#603a22'],[0,.147,0,.134,.021,.079,'#21232c'],[-.05,.05,0,.038,.03,.096,metal],[.05,.05,0,.038,.03,.096,metal]]){
    const pos=boxG.attributes.position,tint=new T.Color(c);
    for(const i of boxG.index.array){verts.push(x+pos.getX(i)*w,y+pos.getY(i)*h,z+pos.getZ(i)*d);colors.push(tint.r,tint.g,tint.b)}
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   const cart=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));scene.add(cart);moving.push(t=>cart.position.set(-.34+j*.17+.68*Math.sin(t*.51),0,.59));
  }
  for(let s of [-1,1])beam(-.85,.098,-.035,.787,s*.106,.006,metal);
 }
 function lamp(x,y,z){cyl(x,y,z,.005,.056,metal);put(boxG,x,y+.056,z,.012,.014,.012,cream,0,0,lampMat);bulbs.push(x,y+.064,z)}
 function tree(x,z,size=1,conifer=false){let y=height(p,x,z)-.004,h=(.066+.078*rand())*size;if(y<0)return;
  skip=clear(x,z,.05);put(trunk,x,y,z,h*.105,h*.56,h*.105,'#604536');
  if(conifer){put(pineG,x,y+h*.14,z,h*.68,h*.77,h*.68,'#165344');put(pineG,x,y+h*.48,z,h*.57,h*.67,h*.57,snow?'#e4f4fa':'#29745c')}
  else{put(leafG,x,y+h*.32,z,h*.74,h*.79,h*.76,pick(green),rand()*6);if(quality.grid>144&&Math.abs(x)<2.7&&Math.abs(z)<2.7){
    for(let i=0;i<4;i++){const a=i*1.57+x*55;put(leafG,x+Math.cos(a)*h*.26,y+h*(.33+.069*i),z+Math.sin(a)*h*.23,h*.44,h*.48,h*.39,green[i%green.length],a)}
   }if(rand()>.55)put(leafG,x+h*.19,y+h*.61,z,h*.51,h*.6,h*.5,pick(green),rand()*3)}skip=false;
 }
 function windows(x,y,z,w,h,d){const rows=Math.max(1,Math.floor(h/.036));
  for(let f=0;f<4;f++){const along=f%2?d:w,count=Math.max(1,Math.floor(along/.036));
   for(let j=0;j<count;j++)for(let r=0;r<rows;r++){
    const u=((j+.5)/count-.5)*along,v=(f<2?1:-1)*.5;
    put(windowG,x+(f%2?v*(w+.003):u),y+(r+.52)*h/rows-.009,z+(f%2?u:v*(d+.003)),.014,.021,1,rand()>.36?pick(['#fff9ce','#ffd582','#ffdcb1']):'#111c29',f*pi/2,0,paneMat)
   }
  }
 }
 function house(x,z,w,d,h){const y=.019,c=pick(['#e4c990','#f1e4cb','#d09971','#e1b06d','#d5d0bd','#efdcc1','#c38463','#b4c5bf']);
  const style=Math.floor((1+Math.sin(75*x-51*z))*3.99),top=y+h,trim=style%2?'#e7d4b8':'#c9b398';
  const brick=british||region==='north',color=brick?pick(['#964728','#ad6d4a','#974a38','#c79471']):region==='africa'||region==='west'?pick(['#cc8857','#e8c282','#fbdbac']):region==='latin'?pick(['#e88d60','#66a9a2','#f1be5c']):region==='east'?cream:style===2?'#a85534':c;
  skip=clear(x,z,.13);box(x,y,z,w,h,d,color);windows(x,y,z,w,h,d);box(x,top-.009,z,w+.008,.012,d+.009,trim);
  const roof=snow?'#faf8ed':british||region==='east'?metal:region==='pacific'?pick(['#81a9a0','#944432','#778384']):pick(tile),rise=.038+.009*(style%4);
  if(region==='pacific'||region==='latin'){
   put(roofG,x,top,z,w+.014,.049,d+.014,roof);box(x,y+.046,z+d*.52,w,.009,.046,roof);
   for(const s of [-1,1])box(x+s*w*.41,y,z+d*.62,.006,.048,.006,cream);
  }else if(region==='east'){
   put(roofG,x,top,z,w+.035,.046,d+.031,roof);box(x,top-.015,z,w+.012,.009,d+.014,'#993523');
   for(const s of [-1,1])box(x+s*w*.48,top,z,.019,.019,d+.03,metal);
  }else if(style===4||['north','west','africa'].includes(region)){
   if(region==='north'&&style%2===0){cyl(x,top+.018,z,.052,.06,'#81503a');spire(x,top+.078,z,.061,.023,metal)}
   box(x,top,z,w+.004,.009,d+.004,metal);box(x,top+.009,z,w*.83,.015,d*.78,stone);
   for(const s of [-1,1])box(x,top+.007,z+s*d*.49,w+.006,.019,.01,cream);
  }else if(style===1||style===6){
   put(roofG,x,top,z,d+.01,rise,w+.011,roof,pi/2);
   box(x,top+.003,z+d*.49,w*.48,.023,.013,trim);
   put(roofG,x,top+.022,z+d*.49,w*.54,.021,.031,roof);
  }else{
   put(roofG,x,top,z,w+.012,rise,d+.011,roof);
   if(style===0||style===3){for(const s of [-1,1]){
    const xx=x+w*.21*s;
    box(xx,top+.008,z+d*.34,.032,.024,.044,trim);
    box(xx,top+.012,z+d*.34+.023,.016,.015,.003,'#175068');
    put(roofG,xx,top+.032,z+d*.33,.049,.015,.038,roof,pi/2);
   }}else if(style===7){const side=x+w*.36;cyl(side,y,z+d*.38,.055,h+.029,trim);spire(side,top+.026,z+d*.38,.065,.082,snow?'white':copper)}
  }
  for(const s of [-1,1])box(x+s*(w*.5-.005),y+.008,z,.012,h-.01,d+.004,trim);
  if(h>.11)box(x,y+.039,z,w+.006,.005,d+.006,trim);
  if(style===5||style===6){
   box(x,y+.047,z+d*.5+.011,w*.62,.006,.026,cream);
   for(let j=-3;j<=3;j++)box(x+j*w*.094,y+.05,z+d*.5+.022,.003,.018,.003,metal);
   box(x,y+.067,z+d*.5+.022,w*.62,.0025,.003,metal);
  }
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
   for(let i=-3;i<=3;i+=2)lamp(x+i*l/8,.067,z+s*(w/2-.007));
   if(big&&p.name==='Praha'){
    tower(x+s*.32,z-.086,.04,.169,.069,metal);
    for(let i=-4;i<=4;i+=2){const u=x+i*.061;cyl(u,.076,z+s*.059,.015,.022,stone);cyl(u,.098,z+s*.059,.01,.024,metal);put(leafG,u,.122,z+s*.059,.013,.013,.013,metal)}
   }
  }
  for(let j=-4;j<=4;j++){let xx=x+j*l/10;box(xx,-.031,z,.052,.084,w+.009,stone);for(let s of [-1,1])box(xx+s*.024,.022,z,.023,.024,w-.006,stone,0,-s*.67)}
 }
 function* town(){
  const era=Economy.era(TB.game),growth=Economy.district(TB.game,p);
  const year=scene.userData.urbanYear=Economy.year(TB.game),pop=Economy.population(TB.game,p);
  const icons=Monuments.active(p,year),has=k=>icons.some(m=>m.model===k);
  scene.userData.monuments=icons.map(m=>m.model);
  if(!pop)return;
  const size=Math.min(2.42,.51+Math.log10(Math.max(1,pop/3500))*.44+growth*.09+Monuments.stage(year)*.075),step=.47;
  const icon=makeIcons({box,cyl,spire,beam,put,leafG,roofG,windows,tower,cathedral});
  if(Plany.get(p)){yield* bloky({scene,p,year,pop,era,put,boxG,roofG,winMat,tree,icon,tower,clear,material,moving,snow,walker,lamp});return}
  const lots=icons.filter(m=>!['bridge','castle','arch','zizkov'].includes(m.model));
  const district=makeDistrict({p,era,box,cyl,spire,put,boxG,cylG,winMat,clear,tree,scene,moving});
  // Quays, stone embankments and paths following the river.
  scene.userData.blocks=0;
  const limit=Math.min(54,Math.ceil(size/.046));
  for(let i=-limit;i<=limit;i++){let z=i*.055,x=river(p,z),a=Math.atan((river(p,z+.01)-river(p,z-.01))/.02);
   for(let s of [-1,1]){box(x+s*.156,-.02,z,.035,.045,.086,'#a49d83',a);box(x+s*.191,.019,z,.054,.006,.088,stone,a);if(i%3===0)tree(x+s*.214,z,.86);if(i%5===1)lamp(x+s*.17,.025,z)}
  }
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const x=i*step,z=j*step,r=Math.hypot(x,z);if(r>size+.14)continue;
   if(Math.abs(x-river(p,z))<.55)continue;
   yield;
   rand=rng(p.id+' parcela '+i+','+j);scene.userData.blocks++;
   box(x,.017,z,.47,.003,.47,era<2||r<.95?'#8e8373':'#76726b');
   if(!clear(x,z,.29)){
    if(Math.abs(x-river(p,z))>.65&&(size<.82||j!==0&&j!==1))blocks.push([x,z]);
    for(const s of [-1,1]){
     const n=1+(pop>150000)+(pop>2000000&&r<1.2);
     for(let k=0;k<n;k++){
      walker(x,z+s*.193,.324,people(),.024);
      walker(x+s*.193,z,.324,people(),.024,true);
     }
     box(x,.02,z+s*.2,.409,.005,.006,stone);
     box(x+s*.2,.02,z,.006,.005,.409,stone);
     if(era>=2)for(let k=-1;k<=1;k++)box(x+k*.113,.02,z+s*.235,.051,.001,.002,cream);
    }
   }
   box(x,.02,z,.4,.004,.4,snow?'#ced5cf':'#c6b89a');
   if(has('castle')&&i<=-3&&i>=-4&&j===-2)continue;
   const site=i===1&&j===0?lots[0]?.model:i===2&&j===-1?(has('zizkov')?'zizkov':lots[1]?.model):null;
   if(site&&!Realty.conflict(TB.game,p,{x,z},.21)){icon(site,x,z);continue}
   if(i===1&&j===0&&pop>25000&&Chronicle.region(p)==='europe'){cathedral(x,z);continue}
   if(i===2&&j===-1&&year<1950&&!clear(x,z,.22)){
    hall(x,z+.04,.29,.166);chimney(x-.112,z-.117,.412);chimney(x+.008,z-.117,.31);continue;
   }
   if(district(i,j,x,z))continue;
   if((i===1&&j===1)||rand()<.13){box(x,.024,z,.35,.004,.34,snow?'#deedee':'#839b53');for(let k=0;k<8;k++)tree(x+rand()*.32-.16,z+rand()*.32-.16);continue}
   // Půdorys vychází jen z parcely, nemění se s rokem ani sezonou.
   const plan=Math.floor(rand()*5),sign=rand()>.5?1:-1,H=.1+.09*rand()+(region==='north'?.042:0);
   if(plan<2){
    // L či U s otevřeným zahradním dvorem a zaobleným nárožím.
    box(x,.024,z+sign*.057,.255,.002,.205,'#8d9f58');
    house(x,z-sign*.116,.326,.103,H);
    for(const s of [-1,1]){
     if(plan===0&&s!==sign){tree(x+s*.103,z+.071*sign,1.14);continue}
     house(x+s*.119,z+.053*sign,.093,.197,H*(.58+rand()*.36));
    }
    if(!clear(x,z,.24)){
     const xx=x+sign*.136,zz=z-sign*.139;
     cyl(xx,.024,zz,.082,H+.026,cream);cyl(xx,H+.05,zz,.089,.009,stone);
     spire(xx,H+.059,zz,.093,.069,snow?'white':copper);
     for(let f=0;f<3;f++)for(let k=0;k<8;k++){
      const a=k*pi/4;put(windowG,xx+.042*Math.sin(a),.04+f*H/3,zz+.042*Math.cos(a),.013,.018,1,'#ffd582',a,0,paneMat);
     }
     box(x,.026,z+.056*sign,.031,.002,.232,stone);tree(x-.034,z+.034*sign,.82);
    }
   }else if(plan===2){
    // Řadové domy a užší zadní trakt.
    for(const s of [-1,0,1])house(x+s*.114,z+sign*.091,.096,.138,H*(.68+rand()*.49));
    house(x-sign*.052,z-sign*.103,.213,.088,H*.61);tree(x+sign*.12,z-sign*.11);
   }else for(const s of [-1,1])for(const t of [-1,1]){
    if(r>1.25&&rand()<.32){tree(x+s*.108,z+t*.114);continue}
    house(x+s*.092,z+t*.09,.109+.047*rand(),.116+.037*rand(),.066+(.045+.106*(1-r/2.65))*rand());
   }
   lamp(x+.19,.024,z+.19);tree(x-.178,z+.18,.78)
  }
  makeStreet({scene,era,blocks,moving,material,p,pop,size});
  // Smaller waterfront buildings fill irregular gaps.
  for(let i=-10;i<=10;i++)for(let s of [-1,1]){let z=i*.2,x=river(p,z)+s*.361;
   if(Math.abs(z-.235)<.16||Math.abs(Math.abs(z)-1.175)<.16||Math.abs(x-river(p,Math.round(z/step)*step))>.46)continue;
   if(Math.hypot(x,z)>size+.15)continue;
   rand=rng(p.id+' nábřeží '+i+','+s);
   if(i%4===0)tree(x,z,1.25);else house(x,z,.143,.147,.08+rand()*.105)
  }
  for(const z of [.235,1.175,-1.175]){
   const main=z===.235,cx=river(p,z),end=main?.59:.455;
   if(size<.82||!main&&size<1.38)continue;
   bridge(z,main);
   if(main&&has('arch'))for(const sign of [-1,1]){
    const v=z+sign*.068,arc=t=>.105+.285*(1-t*t);
    for(let i=-10;i<10;i++){const t=i/10,u=cx+t*.46;
     beam(u,arc(t),u+.046,arc(t+.1),v,.021,metal);beam(u,arc(t)+.041,u+.046,arc(t+.1)+.041,v,.011,metal);
     beam(u,arc(t),u+.046,arc(t+.1)+.041,v,.007,metal);cyl(u,.068,v,.006,arc(t)-.068,metal)}
    box(cx+sign*.48,.02,z,.073,.206,.177,stone);
   }
   for(let s of [-1,1]){
    const from=cx+s*end,to=s*(main?2.16:1.75);
    // Sloped landings meet bridge deck and street at the same top surface.
    box(from+s*.13,.039,z,.268,.014,.078,'#908677',0,-s*.175);
    for(const side of [-1,1])box(from+s*.13,.046,z+side*.037,.271,.012,.008,cream,0,-s*.175);
    const start=from+s*.252;
    box((start+to)/2,.019,z,Math.abs(to-start),.004,.073,'#908677');
    box(to,.019,z,.118,.004,.12,'#b7a481');
    const n=main?Math.min(16,4+Math.ceil(Math.sqrt(pop/40000))):5;
    for(let i=0;i<n;i++)walker(cx,z+s*(main?.045:.023),end*1.84,people());
    if(main&&era<2&&pop>70000)for(const k of [-1,1]){
     const lane=z+s*.018+k*.01;
     box(cx,.069,lane,end*2,.0014,.0025,metal);
     box(from+s*.13,.045,lane,.266,.0014,.0025,metal,0,-s*.18);
     box((start+to)/2,.021,lane,Math.abs(to-start),.0014,.0025,metal);
    }
   }
  }
  if(has('castle')){box(-1.55,.02,-.88,.83,.09,.38,stone);for(let j=0;j<4;j++){let x=-1.85+j*.2;box(x,.11,-.83,.2,.096,.2,cream);put(roofG,x,.206,-.83,.208,.052,.21,'#b84c36')}tower(-1.61,-.94,.11,.29,.097,copper);tower(-1.39,-.94,.11,.24,.083,metal)}
 }
 function chimney(x,z,h){for(let j=0;j<7;j++)cyl(x,.019+h*j/7,z,.066-.004*j,h/7+.001,j>3&&j%2?'#f4dbc3':'#ac4932');smoke.push([x,.019+h,z])}
 function hall(x,z,w,d){box(x,.02,z,w,.16,d,'#a85534');windows(x,.02,z,w,.16,d);put(roofG,x,.18,z,w+.02,.08,d+.024,'#3b505b');for(let i=-1;i<=1;i++)box(x+i*.09,.02,z+d/2+.003,.069,.083,.01,metal)}
 function beam(x1,y1,x2,y2,z,w,c){box((x1+x2)/2,(y1+y2-w)/2,z,Math.hypot(y2-y1,x2-x1),w,w,c,0,Math.atan2(y2-y1,x2-x1))}
 function works(){const k=p.kind,port=k==='přístav';
  box(port?.47:0,.009,0,port?1.96:2.86,.013,1.87,'#a09075');box(.45,.022,.43,1.85,.004,.11,'#76726b');
  // Bezpečnostní pásy, potrubí, výztuhy stěn a střešní světlíky.
  for(let i=0;i<22;i++)box(-.39+i*.083,.026,.376,.046,.001,.005,cream);
  for(const [x,z,w,d] of [[.62,-.43,.6,.35],[.73,-.074,.44,.28],[-.14,-.58,.53,.27]]){
   for(let i=-3;i<=3;i++)box(x+w*i/6,.021,z,.012,.16,d+.018,stone);
   box(x,.238,z,w*.63,.028,.084,'#175068');
   for(let k=-3;k<=3;k++)box(x+k*w*.1,.239,z,.008,.031,.087,metal);
   for(const s of [-1,1])box(x,.175,z+d*s/2,w+.024,.012,.014,metal);
  }
  for(let j=0;j<3;j++){
   const z=-.842+j*.031;
   put(cylG,.27,.15-.68,z,.022,1.36,.022,j?metal:gold,0,pi/2);
   for(let i=-1;i<=4;i++)cyl(i*.21,.02,z,.018,.13,metal);
  }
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
   for(let j=-1;j<=1;j++){let z=j*.57;box(-.43,.02,z,.06,.5,.08,gold);box(-.51,.49,z,.75,.052,.08,gold);box(-.37,.38,z,.14,.12,.12,cream);box(-.79,.21,z,.008,.28,.009,metal);box(-.79,.19,z,.053,.029,.03,metal);
   for(const s of [-1,1]){
    const zz=z+s*.042;
    beam(-.57,.026,-.43,.47,zz,.013,gold);beam(-.29,.026,-.43,.47,zz,.013,gold);
    beam(-.84,.542,-.43,.658,zz,.007,metal);beam(-.43,.658,-.18,.542,zz,.007,metal);
    for(let b=0;b<9;b++)beam(-.87+b*.08,.492,-.79+b*.08,.54,zz,.006,metal);
   }
   cyl(-.43,.54,z,.022,.12,gold);windows(-.37,.38,z,.14,.12,.12);
  }
  }else if(['obilí','mouka','ropa'].includes(k)){
   for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){let x=i*.28-.18,z=j*.28+.045,h=k==='ropa'?.19:.37;cyl(x,.02,z,.25,h,cream);cyl(x,h,z,.261,.027,metal);spire(x,h+.027,z,.26,.06,'#94a9ab')}
   if(k==='ropa')for(let t of [-1,1])beam(-.86+t*.19,.02,-.86+t*.037,.72,-.3,.044,metal);
  }else if(k==='dřevo'){for(let i=-7;i<=7;i++)for(let j=0;j<4;j++)put(cylG,i*.067,.019+j*.059-.2,.09,.07,.45,.071,'#9b6338',pi/2,pi/2)}
  else{hall(-.17,.08,.73,.43);for(let j=0;j<3;j++)chimney(-.5+j*.29,-.16,.71)}
  for(let j=-2;j<3;j++)house(j*.24+.24,.77,.193,.165,.099);
 }
 if(p.pop){yield* town();skip=false;makeEstates({p,box,put,boxG,cylG,roofG,leafG,windowG,paneMat,snow})}else if(p.id)works();
 yield;
 if(walkers.length){
  const crowd=new T.InstancedMesh(new T.CylinderGeometry(.42,.5,1,6),modelMat,walkers.length*5);crowd.name='Chodci';crowd.frustumCulled=false;scene.add(crowd);
  walkers.forEach(({parts},i)=>parts.forEach((v,j)=>crowd.setColorAt(i*5+j,Surfaces.encode(v[3],0))));
  moving.push((t,d)=>{
   crowd.visible=d<9;if(!crowd.visible)return;
   let i=0;
   const a=crowd.instanceMatrix.array;
   for(let j=0;j<walkers.length;j++){
    const {x,z,l,phase,parts,vertical,level,speed,dx,dz}=walkers[j];
    const u=(t*speed+phase)%1,dist=(Math.abs(u-.5)*2-.5)*l,step=Math.sin(t*8+phase*37);
    for(let k=0;k<parts.length;k++){
     const [w,h,y]=parts[k],side=k<2?(k?1:-1)*.0034:0,walk=dist+step*side;
     a[i]=a[i+10]=w;a[i+5]=h;
     a[i+12]=x+dx*walk-dz*side;a[i+13]=level+y+.001*Math.abs(step);a[i+14]=z+dz*walk+dx*side;i+=16;
    }
   }crowd.instanceMatrix.needsUpdate=true;
  });
 }
 if(p.pop)rand=rng(p.id+' krajina');
 for(let i=0;i<4100;i++){
  if(i%512===0)yield;
  const x=rand()*13-6.5,z=rand()*13-6.5,r=Math.hypot(x,z);
  if(p.pop?r<2.53:p.id?Math.abs(x)<1.55&&Math.abs(z)<1.04:false)continue;
  if(Math.sin(x*3+z)+Math.cos(z*4)+rand()>.45)tree(x,z,.8+rand()*.75,r>3.1||rand()<.35)
 }
 // Skalní výchozy v horní části svahů.
 for(let j=0;j<290;j++){
  const a=rand()*pi*2,r=4+rand()*1.8,x=r*Math.sin(a),z=r*Math.cos(a),y=height(p,x,z);
  if(y<.32||clear(x,z,.13))continue;
  for(let k=0;k<3;k++)put(leafG,x+.078*k,y-.08,z+.054*k,.14+rand()*.16,.11+rand()*.18,.22,'#817970',a);
 }
 const cull=yield* makeBatches(scene,batches,windowG,modelMat,quality);
 const glow=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(bulbs,3)),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:clock.night},vertexShader:`void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(46./gl_Position.w,3.,43.);}`,fragmentShader:`uniform float night;void main(){float a=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.51,.13,.87*night*exp(-a*9.));}`}));scene.add(glow);
 makeSmoke(scene,smoke,clock);
 const halos=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{night:clock.night},vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform float night;void main(){gl_FragColor=vec4(1.,.51,.13,.43*night*pow(max(0.,1.-length(v)*2.),2.));}`}),bulbs.length/3);
 for(let j=0;j<bulbs.length;j+=3){tmp.position.set(bulbs[j],bulbs[j+1]-.06,bulbs[j+2]);tmp.scale.setScalar(.23);tmp.rotation.set(-pi/2,0,0);tmp.updateMatrix();halos.setMatrixAt(j/3,tmp.matrix)}scene.add(halos);
 const warm=new T.Color('#ffce8b'),cool=new T.Color('#586876'),lit=new T.Color('#edd6a4');
 return (time,night,camera,d,bake)=>{
  cull(camera,bake);glow.visible=halos.visible=night>.002&&bulbs.length>0&&d<14;
  for(const move of moving)move(time,d);
  winMat.color.copy(cool).lerp(warm,night);lampMat.color.copy(lit).multiplyScalar(.26+night*.53);
 };
};
