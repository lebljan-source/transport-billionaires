'use strict';
// All distances in kilometres. Local +X east, +Y up, +Z south.
if(typeof module!=='undefined'&&module.exports)require('./evropa');
globalThis.World=(()=>{
 const rad=Math.PI/180,R=6371,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),wrap=x=>((x+180)%360+360)%360-180;
 const sites=[
 ['Slezsko',50.22,18.95,'uhlí'],['Ostravsko',49.84,18.32,'uhlí'],['Porúří',51.52,7.08,'uhlí'],['Apalače',37.79,-81.13,'uhlí'],['Kuzbas',54.23,86.14,'uhlí'],['Mostecko',50.54,13.55,'uhlí'],['Hunter',-32.51,151.1,'uhlí'],['Kiruna',67.84,20.2,'ruda'],['Pilbara',-22.29,118.3,'ruda'],['Carajás',-6.06,-50.18,'ruda'],['Mesabi',47.42,-92.96,'ruda'],['Texas',31.9,-102.3,'ropa'],['Baku',40.34,49.8,'ropa'],['Perský záliv',25.4,49.31,'ropa'],['Alberta',56.94,-111.5,'ropa'],['Delta Nigeru',5.04,6.53,'ropa'],['Polabí',50.12,15.06,'obilí'],['Haná',49.46,17.26,'obilí'],['Kansas',38.36,-98.9,'obilí'],['Pampy',-34.64,-61.34,'obilí'],['Podolí',49.1,28.22,'obilí'],['Paňdžáb',30.7,75.8,'obilí'],['Šumava',49.04,13.57,'dřevo'],['Värmland',59.85,13.38,'dřevo'],['Britská Kolumbie',53.89,-122.58,'dřevo'],['Rotterdam',51.94,4.14,'přístav'],['Hamburské doky',53.52,9.94,'přístav'],['Singapurský terminál',1.27,103.78,'přístav'],['Jokohama',35.45,139.64,'přístav'],['Port Hedland',-20.31,118.58,'přístav'],['Santos',-23.95,-46.3,'přístav'],['Long Beach',33.75,-118.21,'přístav'],['Durban – molo',-29.87,31.04,'přístav'],['Třinec',49.69,18.66,'ocel'],['Duisburg',51.49,6.74,'ocel'],['Pittsburgh',40.4,-79.86,'ocel'],['Kladenské hutě',50.16,14.13,'ocel'],['Holešovický mlýn',50.105,14.45,'mouka'],['Plzeňské strojírny',49.74,13.35,'stroje'],['Kralupská rafinerie',50.25,14.33,'palivo'],['Houstonská rafinerie',29.73,-95.14,'palivo'],['Bystřická nábytkárna',49.4,17.67,'nábytek']
 ].map(([name,lat,lon,kind],i)=>({id:'s'+i,name,lat,lon,kind}));
 const cities=CITY_DATA.map(([name,lat,lon,pop],i)=>({id:'c'+i,name:name==='Philadelphia'?'Filadelfie':name,lat,lon,pop,kind:'město'}));
 const core=cities.slice(),original=core.concat(sites);Evropa.attach(cities);
 const places=original.concat(cities.slice(core.length)),get=name=>places.find(p=>p.name===(name==='Philadelphia'?'Filadelfie':name));
 const s=x=>Math.sin(x*rad/2)**2;
 function distance(a,b){return 2*R*Math.asin(Math.min(1,Math.sqrt(s(b.lat-a.lat)+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*s(b.lon-a.lon))))}
 function offset(p,x,z){return {lat:clamp(p.lat-z/R/rad,-89.8,89.8),lon:wrap(p.lon+x/(R*rad*Math.max(.01,Math.cos(p.lat*rad))))}}
 function rng(seed){let state=1234;for(const c of seed)state=(Math.imul(state,31)+c.charCodeAt(0))>>>0;return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)}
 // Deliberately compressed city scenery, not a street survey. The same surface is available to route builders.
 const mapped=p=>p.pop&&globalThis.BREHY?.[p.id]&&globalThis.Plany;
 const river=(p,z)=>mapped(p)?Plany.shore(p).river(z):-.52+.34*Math.sin(1.7*z+.3)+.19*Math.sin(.63*z+(p.name==='Praha'?0:p.lat));
 const wet=(p,x,z)=>p.kind==='přístav'?x<-.53:mapped(p)?Plany.shore(p).wet(x,z):p.pop&&Math.abs(x-river(p,z))<.145;
 function height(p,x,z){
  const r=Math.hypot(x,z),k=clamp((r-2.55)/3,0,1),valley=mapped(p)?1:p.pop?clamp((Math.abs(x-river(p,z))-.32)*1.3,0,1):1;
  if(wet(p,x,z))return -.04;
  return .018+valley*k*k*(.36+.14*Math.sin(x*1.6+p.lat)+.14*Math.sin(z*1.5+x)+.085*Math.sin(3*x-z*2)+.04*Math.sin(z*5.2+x*4));
 }
 return {core,original,cities,sites,places,get,rad,R,clamp,wrap,rng,offset,distance,river,wet,height};
})();
