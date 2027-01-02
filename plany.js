'use strict';
// Místní kilometry, sever nahoře. Rok 1900 u odhadu znamená „už tam bylo“.
globalThis.Plany=(()=>{
 const store=new Map(),pending=new Map(),banks=new Map();
 const eras=[1900,1935,1975,2000,2020];
 function decode(text){
  const b=Uint8Array.from(atob(text),v=>v.charCodeAt(0)),d=new DataView(b.buffer),all=[];
  for(let i=0;i<b.length;){const k=b[i],n=d.getUint16(i+1,true),v=[];i+=3;
   for(let j=0;j<n;j++,i+=4)v.push([d.getInt16(i,true)/1000,d.getInt16(i+2,true)/1000]);all.push({k,v});
  }return all;
 }
 // Polygony včetně ostrovů: po pásmech uložit jen hrany protínající danou šířku.
 function shore(p){
  if(!BREHY[p.id])return {water:[],wet:(x,z)=>World.wet(p,x,z),river:z=>World.river(p,z)};
  if(banks.has(p.id))return banks.get(p.id);
  const rows=new Map(),water=decode(BREHY[p.id][3]);
  for(const {v} of water)for(let i=1;i<v.length;i++){
   let [x,z]=v[i-1],[u,w]=v[i];if(w===z)continue;
   if(w<z){[u,x]=[x,u];[w,z]=[z,w]}
   const edge={x,z,w,m:(u-x)/(w-z)};
   for(let j=Math.floor(z*20);j<=Math.floor(w*20);j++){if(!rows.has(j))rows.set(j,[]);rows.get(j).push(edge)}
  }
  const cuts=z=>(rows.get(Math.floor(z*20))||[]).filter(e=>z>=e.z&&z<e.w).map(e=>e.x+e.m*(z-e.z)).sort((a,b)=>a-b);
  const wet=(x,z)=>{let inside=false;const row=rows.get(Math.floor(z*20));if(row)for(const e of row)if(z>=e.z&&z<e.w&&x<e.x+e.m*(z-e.z))inside=!inside;return inside};
  const river=z=>{let best=-1,x=NaN,a=cuts(z);for(let j=1;j<a.length;j+=2){const mid=(a[j]+a[j-1])/2,score=Math.min(.35,a[j]-a[j-1])/(1+Math.abs(mid));if(score>best){best=score;x=mid}}return x};
  const obj={water,wet,river};banks.set(p.id,obj);return obj;
 }
 // Název, poloha středu čtvrti a přibližný poloměr, začátek vrstvy, podklad pro existenci (nikoliv hranici).
 const zones={
 c287:[['Dejvice',-2,-1.55,1,1920],['Jižní Město',5.7,7.1,2.1,1971],['Staré Město',0,0,.62,1900,'Praha 1858'],['Nové Město',.1,1,.85,1900,'Praha 1858'],['Malá Strana',-1.11,-.16,.52,1900,'Praha 1858'],['Hrad',-1.49,-.46,.4,1900,'Praha 1858'],['Vinohrady',1.8,1.4,1.12,1900],['Žižkov',2.45,.32,1,1900],['Karlín',2,-.55,.8,1900],['Smíchov',-1.2,1.8,1,1900],['Černý Most',9.4,-2.16,1,1977],['Bohnice',.6,-4.1,.94,1972],['Petřiny',-5.3,0,.93,1959]],
 c25:[['Docklands • obnova',6.05,.37,1.42,1981],['City',1,-.62,1.2,1900],['Westminster',-1.36,.98,1.31,1900],['Poplar • doky',6,-.25,1.7,1900,'Temže 1882'],['Southwark',.8,.7,1.1,1900],['Stratford',7.4,-3.6,.85,1900]],
 c19:[['La Défense',-7.35,-3.8,1.35,1960],['Île de la Cité',.68,.37,.45,1900,'Paříž 1871'],['Marais',1.6,-.25,.84,1900,'Paříž 1871'],['Montmartre',.34,-3.14,.91,1900],['Quartier latin',.58,1.04,.8,1900],['Montparnasse',-1.38,1.7,1,1900]],
 c1:[['Manhattan',-.3,-.67,2.5,1900],['Brooklyn',-.34,5.63,2.6,1900],['Queens',4,-1.3,1.1,1900],['Central Park',1.65,-4.34,1,1900],['Lower Manhattan',-.99,3.8,1.4,1900],['Battery Park City',-2.67,3.4,.48,1979]],
 c58:[['The Rocks',-.06,-.95,.68,1900],['Darling Harbour',-.76,.37,.68,1900],['Surry Hills',.51,1.84,.93,1900],['North Sydney',-.2,-3.41,.84,1900],['Barangaroo',-.65,-.69,.41,2010]],
 c93:[['Mitte',.55,-.39,1.3,1900],['Kreuzberg',1.7,2.6,1.34,1900]],c155:[['Innere Stadt',.72,-.74,1.16,1900],['Leopoldstadt',2,-1.78,1,1900]],c95:[['Trastevere',-1,1,1,1900]],c17:[['Kreml',.04,.21,.65,1900]],c0:[['Ginza',1.55,1.79,1,1900],['Asakusa',4.2,-3.05,1,1900]],c23:[['Loop',0,0,.82,1900],['River North',-.32,-1.24,.7,1900]]};
 const bridges={c287:[[-.70,.054,.11,1900,'Praha 1858 · Karlův most'],[-.589,-.282,.08,1914,'Mánesův most · náhrada lávky'],[-.32,-.64,.18,1908],[.72,-.88,.18,1951],[.55,2.47,.38,1973]],c1:[[-.99,4.08,.7,1883],[-.63,3.7,.55,1909],[2.25,3.31,.84,1903],[2.45,-1.62,.75,1909]],c58:[[.13,-1.75,.71,1932]],c25:[[2.07,.27,.25,1894,'Tower Bridge'],[.46,-.22,.13,2000]]};
 const dates={c287:[[/Masaryk/,1845],[/hlavní/,1871],[/Holešovice$/,1985],[/Libeň$/,1877]],c1:[[/Pennsylvania/,1910],[/Grand Central/,1913]],c58:[[/^Central/,1906]],c25:[[/^Waterloo$/,1848,'Network Rail'],[/^London Paddington$/,1854,'Network Rail'],[/^Liverpool Street$/,1874,'Network Rail · první vlaky']],c19:[[/du Nord|Paris-Nord/,1846],[/Lyon/,1849]]};
 function develop(p,roads,parks,points){
  const {water,wet}=shore(p),districts=(zones[p.id]||[]).map(([name,x,z,r,from,source])=>({name,x,z,r,from,source:source||'odhad'}));
  const grid=atob(globalThis.OSIDLENI?.[p.id]||''),size=Math.sqrt(grid.length);
  function settlement(x,z){const u=Math.floor(x*5+size/2),v=Math.floor(z*5+size/2);if(u<0||u>=size||v<0||v>=size)return null;
   const n=grid.charCodeAt(v*size+u);return n?1984+n:null}
  const radii=eras.map((y,i)=>Math.max(.32,Math.sqrt(Chronicle.population(p,y)/Math.PI/[27000,18000,12000,7500,5100][i])));
  const born=(x,z,k)=>{
   const area=districts.find(a=>(a.x-x)**2+(a.z-z)**2<a.r*a.r);
   const d=Math.hypot(x,z)*(1+.12*Math.sin(3*Math.atan2(x,z)+p.lat)+.07*Math.sin(x*2+z));
   let i=radii.findIndex(r=>d<r),year=area?.from??eras[i<0?4:i];
   if(p.id==='c25'&&area?.from===1981&&k===5)year=1900;
   // Vznik osídlení není datem otevření silnice. Dálkové tahy mohou předcházet domům.
   const observed=settlement(x,z);
   if(!area&&k<3&&observed){if(observed>1985)year=observed;else if(year>1985)year=1985}
   return Math.max(year,k===4?1975:k===3?1935:1900);
  };
  // Osa Concorde – Étoile ze starého plánu; odhad shody podle směru i obou konců, ne podle celého okolí.
  const avenue=([x,z])=>x>=-3.18&&x<=-1.32&&Math.abs(z-(.485*(x+1.398)-.875))<.04;
  for(const s of [...roads,...parks]){
   const [x,z]=s.v[0],[u,w]=s.v.at(-1),a=(x+u)/2,b=(z+w)/2;
   s.x=a;s.z=b;s.bridge=!!(s.k&8);s.k&=7;
   const bridge=s.bridge&&bridges[p.id]?.find(([h,j,r])=>(a-h)**2+(b-j)**2<r*r);
   s.from=bridge?bridge[3]:born(a,b,s.k);s.source=bridge?.[4]||'odhad';s.osidleni=settlement(a,b);
   if(p.id==='c19'&&s.k===2&&!s.bridge&&Math.abs(x-u)>.015&&avenue([x,z])&&avenue([u,w])&&Math.abs((w-z)/(u-x)-.485)<.16){s.from=1900;s.source='Paříž 1871 · odhad shody s osou Champs-Élysées'}
   if(s.source==='odhad')s.source=s.osidleni&&s.k<3?'odhad · osídlení WSF':'odhad · poloha a druh komunikace';
  }
  const stations=points.map(([a,b,name])=>{const x=a/1000,z=b/1000,date=dates[p.id]?.find(([re])=>re.test(name));return {x,z,name,from:date?.[1]??born(x,z,5),source:date?.[2]||'odhad'}});
  return {roads,parks,stations,water,wet,districts,settlement,real:(BREHY[p.id]?.[4]??false)};
 }
 function add(id,[r,g,s]){store.set(id,develop(World.cities[+id.slice(1)],decode(r),decode(g),s));if(store.size>7)store.delete(store.keys().next().value)}
 function load(p){if(!p?.pop||store.has(p.id))return true;
  if(!(BREHY[p.id]?.[4]??false)){fallback(p);return true}
  if(!pending.has(p.id)){
   const script=document.createElement('script');script.src='data/plany/'+p.id+'.js';pending.set(p.id,script);
   script.onload=()=>{pending.delete(p.id);script.remove()};script.onerror=()=>{pending.delete(p.id);fallback(p);store.get(p.id).real=false};document.head.append(script);
  }return false;
 }
 function fallback(p){const rand=World.rng(p.id+' ulice'),roads=[],wet=shore(p).wet,angle=rand()*1.7,c=Math.cos(angle),s=Math.sin(angle);
  const step=p.id[0]==='g'?(.22+Math.min(.11,Math.abs(p.lat-49)*.006)-Math.min(.065,p.pop/1700000)):Chronicle.region(p)==='north'?.22:.16+rand()*.12;
  for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++)for(let axis=0;axis<2;axis++){
   const v=[0,1].map(n=>{const x=(i+n*axis)*step,z=(j+n*(1-axis))*step;return [x*c-z*s,z*c+x*s]});
   const crossing=v.some(q=>wet(...q))||wet((v[0][0]+v[1][0])/2,(v[0][1]+v[1][1])/2);
   if(!crossing||!(axis?j:i))roads.push({k:((axis?j:i)%5?0:2)+(crossing?8:0),v});
  }store.set(p.id,develop(p,roads,[],[]));if(store.size>7)store.delete(store.keys().next().value)
 }
 return {add,load,shore,eras,get:p=>store.get(p.id),fallback};
})();
