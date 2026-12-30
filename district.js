'use strict';
// The skyline uses a separate seed. Growth adds peripheral blocks without moving streets.
globalThis.makeDistrict=function({p,era,box,cyl,spire,put,boxG,cylG,winMat,clear,tree,scene,moving}){
 const T=THREE,ivory='#fff1d2',ocean='#175068',silver='#acc8cd',mint='#84fff1',amber='#ffbd60';
 if(era>=4){
  // Wind park on high ground, individual turning rotors.
  for(let i=0;i<7;i++){
   const x=-2.9+i*.89,z=-3.25-.35*Math.sin(i),y=World.height(p,x,z);if(y<0||clear(x,z,.22))continue;
   cyl(x,y,z,.022,.38,ivory);cyl(x,y+.34,z,.027,.02,'#df633e');
   const g=new T.Group();scene.add(g);g.position.set(x,y+.38,z+.025);
   for(let j=0;j<3;j++){const v=new T.Mesh(new T.BoxGeometry(.016,.166,.012),new T.MeshLambertMaterial({color:ivory}));v.rotation.z=j*Math.PI*2/3;v.position.set(-Math.sin(v.rotation.z)*.084,Math.cos(v.rotation.z)*.084,0);g.add(v)}
   moving.push(t=>g.rotation.z=t*(.72+.05*i)+i);
  }
 }
 const year=Economy.year(TB.game),region=Chronicle.region(p),styles=scene.userData.styles={};
 const count=k=>{styles[k]=(styles[k]||0)+1;return true};
 // Oddělená vozovka na východě, pod ní zůstává místo pro příčné ulice.
 if(year>=1990&&Economy.population(TB.game,p)>85000){
  for(let n=-3;n<=3;n++){
   const z=n*.47,x=1.645;
   if(clear(x,z,.25))continue;
   const spans=scene.userData.express??=[];
   if(spans.length&&Math.abs(spans.at(-1)[1]-z+.235)<.001)spans.at(-1)[1]=z+.235;
   else spans.push([z-.235,z+.235]);
   box(x,.02,z,.045,.099,.063,silver);box(x,.119,z,.141,.02,.47,'#76726b');
   for(const s of [-1,0,1])box(x+s*.068,.139,z,.004,.009,.47,silver);
   for(let j=-2;j<=2;j++)for(const s of [-1,1])box(x+s*.034,.14,z+.094*j,.003,.001,.056,ivory);
  }
 }
 return (i,j,x,z)=>{
  const r=Math.hypot(x,z);
  if(r<.95||clear(x,z,.24))return false;
  const random=World.rng(p.name+'block'+i+','+j),factor=random(),edge=j>=0;
  if(year>=1990&&i===3&&j===0){
   box(x,.024,z,.39,.005,.39,'#76726b');box(x,.028,z-.061,.33,.111,.193,ivory);
   box(x,.062,z+.037,.28,.05,.01,ocean);box(x,.114,z+.037,.337,.018,.02,'#df633e');
   for(let n=-4;n<=4;n++){box(x+n*.039,.03,z+.119,.002,.001,.087,ivory);if(n%3)box(x+n*.039+.016,.03,z+.121,.024,.021,.054,n%2?ocean:amber)}return count('obchody');
  }
  if(year<1918)return false;
  const high=j<=0&&year>=1990&&(factor<.36+(era-3)*.06||i===2&&j===-2);
  if(!high){
   if(factor>.68&&i!==2)return false;
   const panel=year>=1946&&(factor>.31||r>1.49||j===1),floors=panel?6+Math.floor(random()*4):3+Math.floor(random()*2);
   const tint={north:'#a26046',latin:'#e7b771',west:'#d9b685',east:'#c1d9d4',pacific:'#f1e7cf',europe:'#c4bcb0',africa:'#d08c53'}[region];
   const w=panel?.229+.117*random():.282,h=.038*floors;
   if(panel&&w<.295){
    const side=random()>.5?1:-1,wing=x+side*(w*.5-.05);
    box(wing,.024,z-.126,.095,h*.76,.089,tint);
    for(let k=0;k<Math.floor(floors*.76);k++)box(wing,.035+.038*k,z-.172,.077,.016,.005,ocean);
    box(wing,.024+h*.76,z-.126,.102,.008,.097,silver);
   }
   box(x,.024,z,w,h,.173,panel?tint:ivory);box(x,.024+h,z,w+.01,.013,.184,silver);
   for(let n=0;n<floors;n++)for(const s of [-1,1]){
    const y=.035+n*.038,v=z+s*.088;
    box(x,y,v,w-.024,.018,.006,ocean);
    if(panel)for(let k=-3;k<=3;k++)box(x+k*w*.126,y,v,.012,.02,.008,tint);
    box(x+w*.29,y-.008,v,.089,.009,.034,ivory);
   }
   if(panel){box(x-.089,.025,z+.09,.048,h,.026,'#ba6147');tree(x+.129,z+.14)}
   else{cyl(x-.123,.024,z+.055,.087,h+.052,ivory);box(x,.024+h,z,.127,.047,.107,ivory)}
   return count(panel?'sídliště':'moderna');
  }
  count('věže');
  const round=era>=4&&random()>.32,glass=era>=3,accent=random()>.36?mint:amber;
  const hue=glass?['#1d5e75','#468595','#275272','#487185'][Math.floor(random()*4)]:['#aa6c51','#a49683','#b5a080'][era];
  const storeys=Math.floor((edge?.6:1)*(3+era*(.85+1.6*random()))),floor=.042,top=.063+storeys*floor;
  const layer=(y,w,h,c,lit=false)=>put(round?cylG:boxG,x,y,z,w,h,w,c,0,0,...(lit?[winMat]:[]));
  box(x,.024,z,.39,.036,.39,'#9babae');layer(.06,.269,storeys*floor,hue);
  for(let n=0;n<storeys;n++){
   const y=.061+n*floor;
   layer(y,.278,.008,glass?silver:ivory);
   if(era>=4&&n%4===3){layer(y+.005,.315,.012,ivory);layer(y+.017,.307,.014,'#538742');continue}
   if(round)layer(y+.012,.27,.012,n%5?ocean:accent,n%5===0);
   else for(const s of [-1,1])for(let k=-2;k<=2;k++){
    const light=random()>.7;
    for(const axis of [0,1])put(boxG,x+(axis?k*.05:s*.135),y+.012,z+(axis?s*.135:k*.05),axis?.039:.003,.019,axis?.003:.039,light?'#ffe9b3':ocean,0,0,...(light?[winMat]:[]));
   }
  }
  layer(top,.285,.017,ivory);layer(top+.017,.23,.015,era>=4?'#64a553':silver);
  if(era>=5){layer(top+.033,.18,.046,ocean);layer(top+.074,.19,.01,accent,true);layer(top+.084,.136,.024,ivory);
   if(era===6&&!edge){spire(x,top+.1,z,.1,.132,silver);layer(top+.227,.014,.017,amber,true)}
  }else if(era>=2){box(x,top+.035,z,.146,.039,.096,silver);box(x,top+.072,z,.018,.095,.018,ocean)}
  for(let k of [-1,1])tree(x+.16*k,z+.16,.86);
  return true;
 };
};
