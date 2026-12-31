'use strict';
globalThis.modernVehicle=function({color,id,kind,B,C,wheels,offset,kit,root,moving}){
 const navy='#193346',snow='#ecf7ef',aqua=color||'#08ab9b',gold='#ff9f31',red=color||'#ed5837',glow='#fff9b1',pi=Math.PI;
 const ball=(x,y,z,w,h,d,c)=>B(x,y,z,w,h,d,c,0,0,'ball');
 if(id==='drone'){
  B(0,37,0,49,21,35,gold);B(0,53,0,53,11,38,navy);
  for(const s of [-1,1])for(const t of [-1,1]){B(s*19,58,t*19,56,6,6,navy,-s*t*pi/4);const k=kit(root);k.part(0,0,0,55,3,6,aqua);const blade=k.finish();blade.position.set(s*36,64,t*36);moving.push(time=>blade.rotation.y=time*37*s*t)}
 }else if(id==='blimp'){
  ball(0,117,0,324,113,119,snow);B(0,54,0,107,33,45,navy);B(-118,129,0,46,91,9,red);
  for(const side of [-1,1]){B(2,118,side*54,122,14,7,aqua);B(0,54,side*24,96,23,4,gold);C(-41,64,side*38,17,37,red,pi/2)}
 }else if(kind==='plane'){
  const launch=id==='rocket';C(-5,47,0,47,168,snow,pi/2);ball(77,47,0,88,49,48,snow);B(72,66,0,32,12,35,navy);B(-80,82,0,47,62,7,launch?navy:aqua,0,-.31);
  for(const s of [-1,1]){B(-27,42,s*67,54,8,131,snow,s*.44);C(-21,27,s*76,25,48,launch?gold:aqua,pi/2);C(-94,42,s*11,21,26,navy,pi/2);if(launch)C(-115,42,s*11,14,23,glow,pi/2);for(let i=-5;i<5;i++)B(i*11,51,s*23,6,9,3,navy)}
 }else if(kind==='ship'){
  B(0,8,0,288,48,85,navy);B(0,33,0,292,8,87,aqua);ball(135,15,0,87,51,80,navy);B(-99,61,0,65,56,75,snow);B(-99,91,0,67,13,78,navy);B(-99,101,0,71,7,81,snow);
  for(let i=0;i<4;i++)for(const s of [-1,1]){const x=-37+47*i;
   if(id==='tanker'){C(x,53,s*20,34,46,snow,pi/2);B(x,73,s*20,47,5,6,red);C(x,75,s*20,9,10,gold)}
   else if(id==='freighter'){B(x,47,s*20,44,21,35,'#9b5335');B(x,60,s*20,43,4,37,gold)}
   else if(id==='hydrogen')C(x,63,s*20,36,51,snow);
   else for(let j=0;j<2;j++)B(x,51+j*29,s*20,44,27,36,[red,aqua,gold,navy][(i+j+s+4)%4]);
   if(!['freighter','tanker'].includes(id))B(x,91,s*20,31,3,16,id==='robot'?navy:aqua)}
 }else{
  if(id==='tube'||id==='auto'){
   const tube=id==='tube',l=tube?152:126,edge=tube?'#b981ff':'#16dcca';
   ball(0,37,0,l+16,53,54,snow);ball(0,48,0,l-7,37,55,navy);
   B(0,32,0,l,5,55,edge);B(0,64,0,l*.57,6,26,snow);
   for(const s of [-1,1]){
    if(tube){B(0,16,s*23,l,8,7,navy);B(0,12,s*24,l-5,3,7,edge)}
    else for(let j=-2;j<=2;j++)B(j*19,46,s*26,2,21,3,edge);
   }
   if(tube&&!offset)ball(73,35,0,93,33,45,snow);
   if(!tube){wheels([-40,40],11);B(0,70,0,15,7,22,navy);B(0,74,0,10,3,20,edge)}
   return;
  }
  const rail=kind==='train',rapid=['mag','maglev','tube','fast'].includes(id),length=rail?154:kind==='tram'||id==='longbus'?169:125,paint=id==='diesel'?red:id==='auto'?gold:aqua;
  B(0,31,0,length,32,49,snow);B(0,48,0,length+1,19,51,navy);B(0,62,0,length,10,49,snow);B(0,26,0,length+1,9,52,paint);
  if(rapid&&!offset){ball(77,33,0,108,44,51,snow);B(85,51,0,39,7,42,navy,0,-.37)}
  if(['electric','trolley','low'].includes(id)){B(0,78,0,49,4,5,navy,0,.4);B(0,96,0,49,4,5,navy,0,-.4)}
  if(rail){
   for(const s of [-1,1]){
    B(0,37,s*25,length,2,2,paint);
    for(let k=-2;k<=2;k++)B(k*21,49,s*26,13,9,1,k===1?glow:navy);
    if(!rapid)B(s*51,69,0,27,6,33,navy);
    else B(0,11,s*22,length,3,5,aqua);
   }
   if(id==='diesel')for(let j=-4;j<=4;j++)B(j*6,70,0,2,6,40,navy);
  }
  if(!rapid)wheels([-length*.33,length*.33],12);else B(0,12,0,length,9,48,navy);
  for(const s of [-1,1]){B(length/2+(rapid&&!offset?44:0),33,s*15,6,6,7,glow);for(let j=-3;j<=3;j++)B(j*length/8,48,s*26,3,20,2,snow)}
 }
};
