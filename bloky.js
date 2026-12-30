'use strict';
// Parcely navazují na směry skutečných úseků, nikoli na světovou mřížku.
globalThis.bloky=function*({scene,p,year,pop,era,put,boxG,roofG,winMat,tree,icon,tower,clear,material,moving,snow,walker,lamp}){
 const m=Plany.get(p),rng=World.rng(p.id+' půdorys'),region=Chronicle.region(p),styles=scene.userData.styles={},count=k=>styles[k]=(styles[k]||0)+1;
 const style=({Praha:'pavlače',Londýn:'řadovky',Paříž:'mansardy','New York':'brownstony',Sydney:'verandy',Moskva:'moskevské bloky',Tokio:'mačija'})[p.name]||({north:'brownstony',pacific:'verandy',east:'mačija',europe:'pavlače'})[region]||'patia';
 const palettes={'pavlače':['#f4cb85','#f8e6ce','#de9577','#b2d8be'],'řadovky':['#a5573e','#804331','#c28154'],'mansardy':['#efe4c8','#f4e3bf','#d9c6ae'],'brownstony':['#934f35','#743e34','#bc6c43'],'verandy':['#ffeece','#d3f0e2','#f4bb8a'],'moskevské bloky':['#edd194','#d57355','#f0e3c9'],'mačija':['#7b5543','#d5bb90','#efe1bc'],'patia':['#fbcc83','#e5ac7d','#f3dfc5']};
 const pick=a=>a[Math.floor(rng()*a.length)],T=THREE,old=year<1950,east=style==='mačija',us=style==='brownstony',oz=style==='verandy',paris=style==='mansardy',london=style==='řadovky',prg=style==='pavlače',mos=style==='moskevské bloky';
 const box=(x,y,z,w,h,d,c,a=0)=>put(boxG,x,y,z,w,h,d,c,a);
 const used=new Set(),routes=[],lots=[],icons=Monuments.active(p,year),positions={castle:[-1.49,-.46],zizkov:[2.15,.66],opera:[.58,-1.27],empire:[-.06,-.61],liberty:[-5.01,5.98],clock:[-1.37,.82],shard:[1.26,.4],eiffel:[-3.23,-.04]};
 function reserve(x,z,r){for(let i=Math.floor((x-r)*18);i<=Math.floor((x+r)*18);i++)for(let j=Math.floor((z-r)*18);j<=Math.floor((z+r)*18);j++)used.add(i*1000+j)}
 function free(x,z){return !used.has(Math.floor(x*18)*1000+Math.floor(z*18))&&!m.wet(x,z)&&!clear(x,z,.052)}
 for(let j=0;j<icons.length;j++){
  const key=icons[j].model;if(key==='bridge'||key==='arch')continue;const [x,z]=positions[key]||[.43+j*.53,-.42];
  if(clear(x,z,.17))continue;reserve(x,z,.18);
  if(key==='castle'){for(let i=-2;i<=2;i++){box(x+i*.09,.019,z,.09,.072,.126,'#ffe2ac');put(roofG,x+i*.09,.091,z,.1,.036,.14,'#bc4e32')}for(const u of [-.08,.035])tower(x+u,z-.04,.085,.19,.044,'#3b786f')}
  else icon(key,x,z);
 }
 // Mapa pod nohama: texturovaná pláň s průhlednými koryty pro dynamickou vodu.
 const n=1536,r=3.12,k=n/(r*2),key=[p.id,snow,Math.min(year,2020)].join('/');
 const roads=m.roads.filter(s=>s.from<=year&&Math.max(Math.abs(s.x),Math.abs(s.z))<r+.25);
 let c,mask;
 if(bloky.podklad?.key===key){
  ({c,mask}=bloky.podklad);
  // Při opakování musí následovat stejná posloupnost pro domy jako po malování polí.
  for(let i=0;i<360*(snow?4:5);i++)rng();
 }else{
 c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});c.canvas.width=c.canvas.height=n;c.setTransform(k,0,0,k,n/2,n/2);
 c.fillStyle=snow?'#dae2df':'#8ba85c';c.fillRect(-r,-r,r*2,r*2);
 for(let j=0;j<360;j++){c.fillStyle=snow?'#eff4f022':pick(['#d0b05966','#a5b74d77','#698d5144']);c.fillRect(rng()*6.4-3.4,rng()*6.4-3.4,.15+rng()*.49,.14+rng()*.22)}
 const path=({v})=>{c.moveTo(...v[0]);for(let i=1;i<v.length;i++)c.lineTo(...v[i])};
 c.lineJoin=c.lineCap='round';c.beginPath();for(const s of roads)if(s.k<3)path(s);c.lineWidth=.126;c.strokeStyle=snow?'#ddd7cc':'#b8aa89';c.stroke();
 c.beginPath();for(const s of m.parks)if(s.from<=year)path(s);c.fillStyle=snow?'#cadbcb':'#56854b';c.fill('evenodd');
 c.beginPath();for(const s of m.water)path(s);c.lineWidth=.018;c.strokeStyle='#cbbd98';c.stroke();c.globalCompositeOperation='destination-out';c.fill('evenodd');c.globalCompositeOperation='source-over';
 for(const q of [0,1,2,3,4,5]){yield;c.beginPath();for(const s of roads)if(s.k===q&&!s.bridge)path(s);
  const w=[.014,.019,.027,.033,.039,.013][q];c.strokeStyle='#decdaa';c.lineWidth=w+.009;c.stroke();c.strokeStyle=q===5?'#5c4d48':old?'#938474':'#687174';c.lineWidth=w;c.stroke();
  if(q===5||q>=2&&!old){c.setLineDash([.012,.013]);c.lineWidth=.0028;c.strokeStyle='#fff0c8';c.stroke();c.setLineDash([])}
 }
 yield;
 mask=c.getImageData(0,0,n,n).data;
  bloky.podklad={key,c,mask};
 }
 const ground=(x,z)=>{let i=(Math.floor(n/2+k*z)*n+Math.floor(n/2+k*x))*4;return mask[i+3]===255&&mask[i]>150&&mask[i+1]>136};
 const tex=new T.CanvasTexture(c.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;scene.userData.planTexture=tex;
 const plane=new T.Mesh(new T.PlaneGeometry(2*r,2*r),new T.MeshStandardMaterial({map:tex,alphaTest:.49,roughness:.92}));plane.rotation.x=-Math.PI/2;plane.position.y=.018;plane.receiveShadow=true;scene.add(plane);
 let work=0;for(const s of roads)for(let i=1;i<s.v.length;i++){
  if(++work%500===0)yield;
  const [x,z]=s.v[i-1],[u,v]=s.v[i],l=Math.hypot(u-x,v-z);if(l<.003)continue;
  const a=-Math.atan2(v-z,u-x),dx=(u-x)/l,dz=(v-z)/l,cx=(u+x)/2,cz=(v+z)/2,dist=Math.hypot(cx,cz);
  if(Math.max(Math.abs(cx),Math.abs(cz))>3.08)continue;
  if(s.bridge){const w=.028+s.k*.004;box(cx,.012,cz,l+.008,.012,w,'#a79378',a);for(const h of [-1,1])box(cx+h*dz*w/2,.024,cz-h*dx*w/2,l,.007,.003,'#e1cfaa',a);count('mosty')}
  if(l>.065&&dist<1.6&&s.k<5)routes.push({x,z,dx,dz,l,bridge:s.bridge});
  if(s.k>=4||s.bridge||l<.034)continue;
  for(let j=0;j<Math.ceil(l/.073);j++)for(const side of [-1,1]){
   const t=(j+.5)/Math.ceil(l/.073),w=.043+s.k*.003;lots.push([x+(u-x)*t-dz*w*side,z+(v-z)*t+dx*w*side,a+(side<0?Math.PI:0),dist,s.from]);
  }
 }
 yield;
 for(const {x,z,from,name} of m.stations){if(from>year||Math.hypot(x,z)>3||!free(x,z))continue;reserve(x,z,.085);count('nádraží');
  const penn=name.includes('Pennsylvania')&&year<1964;
  box(x,.018,z,.165,penn?.105:.061,.095,'#ddb379');put(roofG,x,penn?.123:.079,z,.183,.043,.107,'#52706c');for(const u of [-1,1])box(x+u*.06,.019,z,.008,.075,.105,'#f8e8ce');
 }
 let built=0;
 // Střídat vzdálenosti bez závislosti na pořadí dlaždic a bez řazení každé parcely.
 for(let j=lots.length-1;j>0;j--){let i=Math.floor(rng()*(j+1));[lots[j],lots[i]]=[lots[i],lots[j]]}
 for(const [x,z,a,d,from] of lots){
  if(built>=1560)break;if(d>2.87||d>1.3&&rng()>.44||!ground(x,z)||!free(x,z))continue;
  const ruin=['Varšava','Berlín','Tokio'].includes(p.name)&&year>=1945&&year<1955&&rng()<(1955-year)*.035;
  // Pařížské haly tržnice ustoupily staveništi, později krytému fóru.
  const hall=paris&&Math.hypot(x-.57,z+.49)<.153;
  if(hall){if(year<1972){box(x,.018,z,.058,.043,.039,"#b9b29a");put(roofG,x,.061,z,.062,.025,.044,"#53786f")}else if(year>=1979)box(x,.018,z,.063,.029,.048,"#7da291");continue}
  if(london&&year>=1941&&year<1957&&d<1.2&&rng()<.12){box(x,.018,z,.057,.006,.04,"#7e7570",a);continue}
  if(ruin){box(x,.019,z,.05,.009,.038,'#746762',a);continue}
  if(++built%85===0)yield;reserve(x,z,.011);const close=d<1.18;
  const newPart=!old&&(from>=1950||rng()<(year>=2000?.24:.12)),villa=newPart&&(us||oz)&&d>.85;
  const high=!villa&&(newPart&&east||us&&d<1.12&&year>1907&&(!old||rng()<.32)||newPart&&year>=2000&&d<1&&!(paris||prg));
  const w=villa?.044:mos||paris?.078:east?.042:.06,h=villa?.033:high?(.12+rng()*.23)*(year>2050?1.32:1):newPart?mos?.153:east?.18:.092:((east||oz)?.034:london?.049:us?.08:paris?.096:.07)*(.8+rng()*.46),b=high?.052:.039;
  const color=high&&old?pick(['#edd3ae','#c29977','#cdbfa9']):high?pick(['#406979','#7195a1','#9bb9ba']):newPart&&!villa?pick(mos?['#bcb6af','#dcac85']:prg?['#e3cfb0','#e7ac78']:['#e8e2d6','#bcc8c9']):pick(palettes[style]);
  const part=(u,y,v,w,h,b,color,shape=boxG,mat)=>put(shape,x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a),w,h,b,color,a,0,mat);
  part(0,.018,0,w,h,b,color);const top=.018+h;count(high?east?'asijské věže':'věžové domy':villa?'bungalovy':newPart?'nové bloky':style);
  if(high||newPart&&!villa||us&&!villa){part(0,top,0,w+.003,.005,b+.003,high?'#c5dcd9':'#817d75');if(high)part(0,top+.005,0,w*.7,h*.14,b*.69,color)}
  else part(0,top,0,w+.005,paris?.028:east?.014:.019,b+.008,snow?'#e7e8e5':prg||oz?pick(['#ab4830','#c3603f','#9e4632']):east?'#38414b':paris?'#535c72':'#504c50',roofG);
  if(!close)continue;
  if(year>=1925&&year<1950&&built%13===0){part(0,top+.001,0,w+.006,.009,b+.007,'#f0e2c6');part(0,top+.012,0,w*.45,.011,b*.43,'#c2af93');count('moderna')}
  if(newPart&&!villa&&year>=1950&&(!high||us&&d>.7)){part(0,.018+h*.44,-b*.57,w,.005,.008,mos?'#856350':prg?'#b38053':'#abb7b9');count('sídliště')}
  if(year>=2000&&d>.82&&built%41===0){part(0,top,0,w*.57,.087,b*.59,'#829da3');count('věže')}
  if(year>=1950&&built%8===0){part(0,.036,-b*.58,w,.006,.014,london?'#85312b':paris?'#284948':'#ce6741');count('obchody')}
  if(london&&!high){for(const end of [-.38,.38])part(end*w,top,0,.006,.025,.009,"#7e4432");part(0,.018,-b*.61,w*.24,.021,.01,"#365450")}
  if(paris&&!newPart){part(0,top-.009,-b*.53,w,.004,.006,"#403d40");for(const u of [-.3,0,.3])part(u*w,top+.003,-.016,.009,.012,.008,"#f6ead7")}
  if(high&&old)part(0,top+h*.14,0,w*.45,.032,b*.42,"#d3b893");

  if(prg&&!newPart)part(w*.4,.019,b*.72,.012,h*.86,.03,color);
  if(paris||london||us||oz)part(-w*.26,top,0,.007,.027,.008,london?'#873d32':'#554641');
  if(oz||east||us&&!high)part(0,.018+h*.65,-b*.61,w,.004,.014,oz?'#f3eee1':'#574643');
  if(london||oz)for(const u of [-1,0,1])part(u*w*.32,.019,-b*.52,.002,h*.89,.003,'#f1deb6');
  for(let j=0;j<(high?5:2);j++)part(0,.018+h*(j+.45)/(high?5:2),-b*.51,w*.79,high?.009:.007,.002,high?'#6495ac':'#617786',boxG,winMat);
  if(built%15===0)lamp(x-.022*Math.sin(a),.018,z-.022*Math.cos(a));
 }
 for(let j=0;j<360;j++){const x=rng()*5-2.5,z=rng()*5-2.5;if(free(x,z)&&!ground(x,z)){
   if(old&&Math.hypot(x,z)>1.65&&rng()<.09){for(let h=0;h<3;h++){const u=x+h*.058;if(free(u,z)){box(u,.018,z,.041,.027,.035,"#f6dfb4");put(roofG,u,.045,z,.048,.019,.04,"#934d35");reserve(u,z,.014)}}}
   else tree(x,z,.55)
  }}
 const centre=v=>Math.hypot(v.x+.5*v.dx*v.l,v.z+.5*v.dz*v.l);
 // Krátké ulice jádra nesmí vytlačit dlouhé tahy na okraji.
 routes.sort((a,b)=>b.l-a.l);const core=routes.filter(v=>centre(v)<.53).slice(0,40);
 const unique=new Set(core);routes.splice(0,routes.length,...core,...routes.filter(v=>!unique.has(v)));

 for(const [j,{x,z,l,dx,dz,bridge}] of routes.slice(0,66).entries()){
  const side=(j%2?1:-1)*.018;
  walker(x+dx*l/2-dz*side,z+dz*l/2+dx*side,l*.76,(j*.618)%1,bridge?.026:.019,false,dx,dz);
 }
 makeStreet({scene,era,blocks:[],moving,material,p,pop,size:0,lanes:routes.slice(0,48)});
 scene.userData.houses=built;
};
