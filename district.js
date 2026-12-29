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
 return (i,j,x,z)=>{
  if(!era||j>1||i===0&&j===0||clear(x,z,.24))return false;
  const random=World.rng(p.name+'block'+i+','+j),factor=random(),edge=j===1||j===0;
  if(factor>(edge?.15:.27)+era*.033||era===1&&factor>.09)return false;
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
