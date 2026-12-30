'use strict';
// Sdílené geometrie i materiály města, včetně nočních oken.
globalThis.makeEstates=function({p,box,put,boxG,cylG,roofG,leafG,windowG,paneMat,snow}){
 const s=TB.game,R=Realty,region=Chronicle.region(p),year=Economy.year(s),pi=Math.PI;
 const red='#bb5138',glass='#396b82',slate='#354952',gold='#efac34',stone='#d6d3bf',white='#f5ecd4',green='#4f9550';
 const tile=snow?'#e7ebea':({north:slate,east:'#304858',latin:'#b54929',west:'#bf935b',africa:'#c3814a',pacific:'#567272'})[region]||red;
 for(const a of s.assets){if(a.pid!==p.id)continue;
  if(Land.lot(a)){
   const x=a.x,z=a.z,w=R.width(a),b=R.depth(a),y=a.y+.009,edge=a.lease?'#ffbf43':'#2aeec9';
   const block=(dx,h,dz,sx,sy,sz,col,g=boxG)=>put(g,x+dx,y+h,z+dz,sx,sy,sz,col,0,0);
   for(const i of [-1,1]){block(0,0,i*b/2,w,.01,.006,edge);block(i*w/2,0,0,.006,.01,b,edge);for(const j of [-1,1])block(i*w/2,0,j*b/2,.01,.027,.01,white)}
   if(!a.farm)continue;
   const pasture=['milk','beef','hens'].includes(a.farm);
   block(0,-.015,0,w-.008,.018,b-.008,snow?'#e7e2d5':pasture?'#90b54f':'#a66c36');
   for(let j=0;j<w/.014-1;j++)block(-w/2+.014+j*.014,.003,0,.008,.004,b-.025,snow?white:pasture?'#93bd55':a.farm==='grain'?'#ffca4b':'#68963b');
   block(-.04,.006,-.04,.076,.042,.054,red);block(-.04,.048,-.04,.086,.029,.064,snow?white:slate,roofG);
   block(-.04,.006,-.012,.03,.032,.003,white);block(-.04,.006,-.01,.024,.029,.003,'#663322');
   block(.025,.006,-.05,.031,.067,.031,stone,cylG);block(.025,.073,-.05,.034,.007,.034,slate,cylG);
   if(pasture)for(let j=0;j<4;j++){
    const u=-.066+.043*j,v=.036+j%2*.027,hide=j%2?'#743a22':'#302a25';
    block(u,.017,v,.024,.013,.012,white);block(u+.012,.023,v,.01,.011,.011,hide);block(u-.004,.018,v,.008,.013,.013,hide);
    for(const i of [-1,1])for(const k of [-1,1])block(u+i*.009,.007,v+k*.004,.003,.011,.003,hide);
   }
   continue;
  }
  const t=R.types[a.kind],d=t.size,k=a.kind,theta=-a.dir*pi/4,c=Math.cos(theta),sn=Math.sin(theta),Y=a.y;
  const old=a.ready-t.months<720,modern=year>=2030;
  const wall=({north:'#b97454',east:'#e5d8c3',africa:'#eebe8d',latin:'#f6c575',west:'#e8c995',pacific:'#d2e6e2'})[region]||'#e9c18c';
  for(const [idx,u] of R.plots(a).entries()){
   const piece=(g,x,y,z,w,h,b,col,r=0,m)=>put(g,u.x+x*c+z*sn,Y+y,u.z+z*c-x*sn,w,h,b,col,theta+r,0,m);
   const B=(...v)=>piece(boxG,...v),C=(x,y,z,w,h,col)=>piece(cylG,x,y,z,w,h,w,col);
   function tree(x,z,h=.055){C(x,0,z,.006,h,'#7c5235');piece(leafG,x,h*.45,z,h*.6,h*.82,h*.63,snow?'#c3d6c3':idx%2?'#628742':'#397655')}
   function house(x,z,w,b,h,col,roof=false){
    B(x,0,z,w,h,b,col);B(x,h,z,w+.005,.005,b+.005,stone);
    if(roof){piece(roofG,x,h+.004,z,w+.009,.032,b+.01,tile);B(x+w*.29,h+.012,z,.009,.031,.009,red)}
    else{B(x,h+.005,z,w*.89,.003,b*.88,k==='garden'?green:slate);B(x+w*.17,h+.008,z,.023,.012,.02,stone)}
    const levels=Math.max(1,Math.floor(h/.031)),cols=Math.max(2,Math.floor(w/.025));
    for(const sign of [-1,1])for(let i=0;i<levels;i++)for(let j=0;j<cols;j++)piece(windowG,x+w*((j+.5)/cols-.5),(i+.5)*h/levels-.008,z+sign*(b/2+.001),.012,.017,1,(i+j+idx)%4?'#ffe89a':'#5f7485',sign===1?0:pi,paneMat);
    B(x,0,z-b/2,.016,.027,.005,slate);B(x,.026,z-b/2-.006,.028,.004,.014,gold);
   }
   box(u.x,Y-.037,u.z,d-.001,.037,d-.001,snow?'#deeceb':t.group===1||k==='park'?'#81a760':'#aca99c');
   if(t.group===5){
    const centre=k==='dataCentre',low=k==='exchange',h=centre?.086:low?.068:.035;
    house(0,0,d*.76,d*.63,h,centre?'#63829a':wall,low&&old);
    if(centre)for(let i=-1;i<2;i++)for(const j of [-1,1]){B(i*.042,h+.009,j*.023,.034,.014,.032,white);C(i*.042,h+.024,j*.023,.012,.004,slate)}
    const top=low?.18:centre?.17:k==='mobile'?.29:.38;
    for(let i=0;i<8;i++){const y=h+(top-h)*i/8;C(0,y,0,.013-i*.001,(top-h)/8+.001,i%2?white:red);
     if(i===4||i===6){C(0,y,0,.024,.004,slate);for(const j of [-1,1])B(j*.018,y+.004,0,.008,.032,.011,white)}}
    C(0,top,0,.004,.03,stone);C(0,top+.03,0,.007,.008,'#ff5534');continue;
   }
   if(k==='quarter')for(const [x,z,w,b] of [[d/2,0,.027,d],[0,d/2,d,.027]]){
    box(u.x+x,Y,u.z+z,w,.003,b,stone);box(u.x+x,Y+.003,u.z+z,w===d?d:.019,.002,b===d?d:.019,slate);
   }
   B(0,.001,-d*.34,.022,.003,d*.27,stone);
   if(!R.ready(s,a)){
    B(0,0,0,d*.63,.019,d*.6,stone);C(-d*.31,0,0,.009,.18,gold);B(0,.17,0,d*.96,.011,.01,gold);B(-d*.42,.16,0,.029,.024,.021,slate);C(d*.26,.08,0,.002,.091,slate);continue
   }
   if(['house','quarter','row'].includes(k)){
    const n=k==='row'?3:1;
    for(let i=0;i<n;i++)house((i-(n-1)/2)*.037,0,n===1?.075:.035,.06,.062+(idx%3)*.008,[wall,white,'#c38b63'][idx%3],true);
    if(k==="quarter"){
     for(const side of [-1,1])B(side*.056,0,.009,.005,.011,.078,green);
     B(0,0,.056,.11,.013,.005,green);B(.028,0,.044,.025,.008,.009,idx%2?gold:red);
     B(-.023,.001,-.043,.022,.003,.026,stone);B(-.023,.004,-.043,.013,.011,.021,idx%2?red:glass);
    }
    tree(-.041,.039);B(.032,.002,-.04,.018,.012,.009,green);continue
   }
   if(k==='tower'||k==='garden'||k==='high'){
    house(0,0,.143,.117,.072,stone);const levels=k==='tower'?17:11;
    for(let i=0;i<levels;i++){
     const w=.103-(old?Math.floor(i/5)*.014:i*.0013),y=.08+i*.033;
     B(0,y,0,w,.031,w*.8,old?wall:glass);B(0,y+.031,0,w+.011,.003,w*.8+.01,k==='garden'&&i%2?green:white);
     for(const sign of [-1,1])for(let j=-2;j<=2;j++)piece(windowG,j*w*.18,y+.006,sign*(w*.4+.001),w*.14,.021,1,(i+j)%3?'#ffc873':'#1f4557',sign>0?0:pi,paneMat);
    }
    const top=.08+levels*.033;B(0,top,0,.055,.034,.05,stone);C(0,top+.03,0,.006,.078,gold);continue
   }
   if(k==='park'||k==='square'){
    for(const r of [0,pi/2])B(0,0,0,.024,.003,d,stone,r);C(0,.003,0,.068,.011,white);C(0,.014,0,.059,.004,'#55bdcc');C(0,.018,0,.009,.037,stone);
    for(const sign of [-1,1])for(const j of [-1,1])tree(sign*.055,j*.058,.085);continue
   }
   if(k==='stadium'){B(0,0,0,.16,.006,.21,green);for(const j of [-1,1]){B(j*.105,0,0,.047,.061,.215,red);B(j*.105,.061,0,.06,.008,.23,white);B(0,0,j*.115,.18,.039,.028,glass)}continue}
   if(k==='water'){C(0,0,0,.045,.093,stone);C(0,.093,0,.087,.06,glass);C(0,.153,0,.095,.009,white);continue}
   if(k==='grid'){for(const i of [-1,1]){C(i*.04,0,0,.008,.112,slate);B(i*.04,.094,0,.012,.007,.08,slate)}for(const j of [-1,1])B(0,.104,j*.028,.085,.003,.003,slate);continue}
   if(k==='market'){for(let i=-1;i<=1;i++)for(const j of [-1,1]){B(i*.045,0,j*.028,.034,.021,.022,wall);B(i*.045,.026,j*.028,.04,.008,.036,(i+j)%2?red:stone)}continue}
   if(k==='estate'){for(const j of [-1,0,1])house(j*.094,0,.059,.182,.182,[white,wall,stone][j+1]);continue}
   if(['plant','depot','power','hub'].includes(k)){
    house(0,0,d*.69,d*.51,.081,old?'#ae6341':'#879da3',old);for(const i of [-1,0,1])B(d*i*.19,0,-d*.26,.031,.042,.005,slate);
    if(k==='power'||k==='plant')for(const i of [-1,1]){C(i*.041,0,d*.26,.023,.167,red);C(i*.041,.146,d*.26,.024,.012,white)}
    if(k==='hub')C(0,.096,0,.103,.009,gold);continue
   }
   const h=({mall:.096,office:.235,hotel:.202,shop:.05,school:.081,store:.13,tenement:.135})[k]||.166;
   house(0,0,d*.69,d*.54,h,old?wall:k==='office'?glass:white,old);
   if(t.need){B(0,h*.68,-d*.28,d*.71,.018,.016,red);B(0,h*.68+.018,-d*.28,d*.36,.009,.016,gold)}
   if(k==='mall'){B(0,.001,-.105,.091,.068,.049,glass);B(0,.069,-.11,.12,.008,.056,white);for(let i=-3;i<=3;i++)B(i*.026,h+.009,0,.023,.016,.075,'#527687')}
   if(k==='hospital')for(const [w,b] of [[.039,.012],[.012,.039]])B(0,h*.65,-d*.28,w,b,.008,red);
   if(modern&&!old)B(-.022,h+.01,0,.034,.009,.06,glass);tree(-d*.38,-d*.35);
  }
 }
};
