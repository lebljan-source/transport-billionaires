'use strict';
addEventListener('DOMContentLoaded',()=>start().catch(e=>{document.querySelector('#load').textContent='Svět se nenačetl. Zkontroluj WebGL v Chrome.';console.error(e)}));
async function start(){
 const T=THREE,V=T.Vector3,{R,rad,clamp,wrap,places,sites,get,distance,offset}=World,$=id=>document.getElementById(id);
 const canvas=$('map'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setClearColor(0x040d20);renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,1,110000),planet=await makePlanet(scene),{u}=planet;
 const homeDist=()=>R*(Math.sqrt(1+1/(Math.tan(21*rad)*.84*Math.min(1,innerWidth/innerHeight))**2)-1);
 const graphics=Graphics.setup(resize);
 function resize(){const q=graphics.current;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
  renderer.setPixelRatio(Math.min(q.ratio,devicePixelRatio,Math.sqrt(q.pixels/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 resize();addEventListener('resize',resize);
 const view={lat:28,lon:24,d:homeDist(),yaw:0,tilt:0,night:0},goal={...view};
 let season=1,selected=null,local=null,flight=null,mode='home',last=0,pending=null,departed=null;
 // Nezobrazovat rozestavěnou scénu. Během letu nad atlasem jí dáme po 3 ms.
 function prepareDestination(){
  const quality=graphics.current,year=Economy.year(api.game);
  if(pending&&(!flight||pending.place!==selected||pending.quality!==quality||pending.revision!==revision||pending.season!==season||pending.year!==year)){
   pending.ready?.dispose();pending=null;
  }
  if(!flight||!selected?.pop||goal.d>=50||view.d<50)return;
  if(!Plany.load(selected))return;
  pending??={place:selected,quality,year,revision,season,steps:prepareLocal(selected,goal,season,planet,quality)};
  const until=performance.now()+3;
  while(!pending.ready&&performance.now()<until){const s=pending.steps.next();if(s.done)pending.ready=s.value}
 }
 function arrive(p){
  if(!pending||pending.place!==p)return makeLocal(p,view,season,planet,graphics.current);
  const job=pending;pending=null;
  while(!job.ready){const s=job.steps.next();if(s.done)job.ready=s.value}
  return job.ready;
 }
 function axes({lat,lon},basis={up:new V(),east:new V(),south:new V()}){
  const a=lat*rad,b=lon*rad;
  basis.up.set(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b));
  basis.east.set(-Math.sin(b),0,-Math.cos(b));basis.south.crossVectors(basis.east,basis.up);return basis;
 }
 const basis=axes(view),back=new V(),target=new V(),projected=new V();
 const pins=[get('Praha'),...World.original.filter(p=>p.name!=='Praha'),...Evropa.large].map(p=>({p,n:axes(p).up,el:null}));
 let extra=[],cell='';
 const used=Array.from({length:16},()=>({x:0,y:0,b:0}));
 let labelKey=false,w=0,h=0,lat,lon,yaw,tiltAt,dAt,atlasYear=1900;
 function labels(){
  const year=Economy.year(api.game);
  if(view.d>19&&atlasYear!==year){planet.relight(year);atlasYear=year;labelKey=false}
  if(labelKey&&w===innerWidth&&h===innerHeight&&lat===view.lat&&lon===view.lon&&yaw===view.yaw&&tiltAt===view.tilt&&dAt===view.d)return;
  w=innerWidth;h=innerHeight;lat=view.lat;lon=view.lon;yaw=view.yaw;tiltAt=view.tilt;dAt=view.d;labelKey=true;
  let count=0;
  const range=view.d>19&&view.d<900,zone=range?Math.floor(view.lat*3)+':'+Math.floor(view.lon*3)+':'+Math.ceil(view.d/100):'';
  if(cell!==zone){cell=zone;for(const pin of extra)pin.el?.remove();extra=range?Evropa.nearby(view,Math.ceil(view.d/100)*150).filter(p=>p.pop<250000&&p.pop>=Math.max(0,(view.d-145)*260)).sort((a,b)=>b.pop-a.pop).map(p=>({p,n:axes(p).up,el:null})):[]}
  for(const pin of extra.length?pins.concat(extra):pins){const {p,n}=pin;
   let show=view.d>19&&count<(view.d>8500?7:16)&&n.dot(camera.position)>R+Math.min(700,view.d*.08)&&(!(!p.pop&&view.d>4200))&&(!p.pop||Chronicle.population(p,atlasYear)>(view.d<4000||p.name==='Praha'?0:atlasYear<1950?1200000:4500000));
   let x,y,b,display;
   if(show){display=Evropa.name(p,year);const q=projected.copy(n).multiplyScalar(R).project(camera);x=(q.x+1)*w/2;y=(1-q.y)*h/2;b=x+29+display.length*8.6;
    show=q.z<1&&x>18&&b<w-18&&y>(w<=820?175:w<=1300?139:109)&&y<h-(w<610?170:118)&&!(b>w-100&&Math.abs(y-h*.5)<100);
    for(let i=0;show&&i<count;i++){const a=used[i];if(Math.abs(y-a.y)<(view.d>8500?59:36)&&x<a.b+24&&b>a.x-24)show=false}}
   if(show){const a=used[count++];a.x=x;a.y=y;a.b=b;if(!pin.el){const e=document.createElement('button');e.dataset.city=p.id;e.className='pin'+(p.pop?'':' ind')+(p.name==='Praha'?' fav':'');e.textContent=display;e.choose=(type,event)=>{if(!ops.pin(event)&&!ops.city(p,type))fly(p)};e.onclick=ev=>e.choose(ev.pointerType);pin.el=e;$('pins').append(e)}
    if(pin.el.textContent!==display)pin.el.textContent=display;pin.el.style.left=x+'px';pin.el.style.top=y+'px';
   }else if(pin.el){pin.el.remove();pin.el=null}
  }
 }
 function fly(p,d=(p.pop?3.5:2.9)*clamp(.84*innerHeight/innerWidth,1,1.76),key=p.pop?(p.name==='Praha'?'prague':''):'works'){
  selected=p.id?p:p.city||null;mode=key;Plany.load(selected);
  const delta=distance(view,p),peak=Math.max(view.d,d,Math.min(homeDist(),delta*1.35));
  flight={start:performance.now(),from:{...view},peak,duration:clamp(530+Math.abs(Math.log(peak/Math.min(view.d,d)))*195,600,2300)};
  Object.assign(goal,{lat:p.lat,lon:p.lon,d,yaw:p.id?.48:0,tilt:0});
 }
 function cancel(){if(flight){Object.assign(goal,{...view,night:goal.night});flight=null}}
 function zoom(mult){cancel();goal.d=clamp(goal.d*mult,.54,homeDist()*1.23);mode='';
  if(goal.d<100&&!selected){let nearest=Infinity;for(const p of World.original.concat(Evropa.nearby(goal,30))){if(Evropa.start(p)>Economy.year(api.game))continue;let l=distance(goal,p);if(l<nearest){nearest=l;if(l<Math.min(24,goal.d*.4))selected=p}}
   if(selected){goal.lat=selected.lat;goal.lon=selected.lon}}
 }
 $('home').onclick=$('brand').onclick=()=>fly({lat:28,lon:24},homeDist(),'home');$('europe').onclick=()=>fly({lat:49,lon:12},4670,'europe');$('prague').onclick=()=>fly(get('Praha'));$('works').onclick=()=>fly(get('Slezsko'));
 $('north').onclick=()=>{cancel();goal.yaw=goal.tilt=0};$('plus').onclick=()=>zoom(.5);$('minus').onclick=()=>zoom(2);
 const moon=$('sun').innerHTML;
 $('sun').onclick=()=>{goal.night=1-goal.night;$('sun').innerHTML=goal.night?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>':moon};
 $('season').onclick=()=>{$('season').textContent=['Jaro','Léto','Podzim','Zima'][season=(season+1)%4]};
 const input=document.querySelector('input'),fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 function search(){const str=fold(input.value.trim()),r=$('results');r.replaceChildren();const year=Economy.year(api.game);let matches=str?places.filter(p=>Evropa.start(p)<=year&&(p.search34??=fold([p.name,p.kind,p.eu?.n,EU34.alias[p.id],...(Evropa.timeline[p.id]||[])].join(' '))).includes(str)).sort((a,b)=>Number(fold(b.name)===str)-Number(fold(a.name)===str)):[];
  if(!str)matches=['Praha','Brno','Kiruna','Rotterdam','Sydney','Tokio','New York','Texas','Káhira'].map(get);
  for(const p of matches.filter(Boolean).slice(0,70)){const e=document.createElement('button'),s=document.createElement('span');e.textContent=Evropa.name(p,year);s.textContent=p.kind+(p.eu?' · '+Evropa.country(p,year)+' · '+Evropa.area(p):'');e.append(s);e.onclick=ev=>{$('search').close();if(!ops.city(p,ev.pointerType))fly(p)};r.append(e)}
  if(!r.children.length)r.innerHTML='<i>Zkus jiné město nebo surovinu.</i>';r.scrollTop=0;
 }
 $('find').onclick=()=>{input.value='';search();$('search').showModal();input.focus()};input.oninput=search;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('results').querySelector('button')?.click()}};
 canvas.oncontextmenu=e=>e.preventDefault();canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0025,-.88,.88)))};
 $('pins').onwheel=canvas.onwheel;
 const fingers=new Map(),pair=()=>{const [a,b]=[...fingers.values()];return [Math.hypot(a.x-b.x,a.y-b.y),Math.atan2(b.y-a.y,b.x-a.x)]};
 canvas.onpointerdown=e=>{cancel();if(e.isTrusted)canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)};
 canvas.onpointermove=e=>{const prev=fingers.get(e.pointerId);if(!prev)return;const dx=e.x-prev.x,dy=e.y-prev.y,was=fingers.size===2?pair():null;fingers.set(e.pointerId,e);
  if(was){const now=pair(),angle=now[1]-was[1];zoom((was[0]+1)/(now[0]+1));goal.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle));pan(dx/2,dy/2);return}
  if(e.buttons===2||e.shiftKey){goal.yaw-=dx*.006;goal.tilt=clamp(goal.tilt+dy*.004,-.55,.49);return}
  pan(dx,dy);
 };
 function pan(dx,dy){
  const speed=goal.d*.79/innerHeight,a=goal.yaw;
  const p=offset(goal,(-dx*Math.cos(a)-dy*Math.sin(a))*speed,(dx*Math.sin(a)-dy*Math.cos(a))*speed);
  goal.lat=clamp(p.lat,-88.9,88.9);goal.lon=p.lon;mode='';
  if(selected&&distance(goal,selected)>Math.max(4,goal.d*.65))selected=null;
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
 function text(id,t){if($(id).textContent!==t)$(id).textContent=t}
 let lastP,lastMode,lastYear,lastLat,lastLon,lastYaw,lastDistance,lastGrowth;
 function ui(){const p=local?.place||selected,close=p&&view.d<120;
  const year=Economy.year(api.game),growth=p&&api.game.growth[p.id];
  if(p===lastP&&mode===lastMode&&year===lastYear&&view.lat===lastLat&&view.lon===lastLon&&view.yaw===lastYaw&&view.d===lastDistance&&growth===lastGrowth)return;
  lastP=p;lastMode=mode;lastYear=year;lastLat=view.lat;lastLon=view.lon;lastYaw=view.yaw;lastDistance=view.d;lastGrowth=growth;
  text('type',(close?(p.pop?'MĚSTO':'PRŮMYSL'):view.d>8300?'PLANETA':'MAPA')+' • '+Economy.year(api.game));
  text('location',close?Evropa.name(p,year):mode==='europe'?'Evropa':view.d>8300?'Země':'Krajina');
  Dobova.update(close?p:null,year);
  $('town28').hidden=$('quiet28').hidden=!(close&&p.pop&&local?.place===p&&Economy.population(api.game,p));
  $('past34').hidden=!(close&&p.eu);
  text('history',close&&p.pop?Monuments.note(p,year):'');
  text('info',close?(p.pop?((year>(p.eu?2026:2020)?'Scénář':growth?'Herní odhad':Chronicle.series(p).some(v=>v.year===year&&!v.estimate)?'Sčítání':'Odhad')+' · '+Economy.population(api.game,p).toLocaleString('cs-CZ')+' obyv.'):p.kind.toUpperCase()):Math.abs(view.lat).toFixed(2)+'° '+(view.lat>=0?'s. š.':'j. š.')+'   /   '+Math.abs(view.lon).toFixed(2)+'° '+(view.lon>=0?'v. d.':'z. d.'));
  $('north').firstChild.style.transform=`rotate(${view.yaw}rad)`;
  for(const b of $('dock').children)b.classList.toggle('active',b.id===mode);
 }
 const api=window.TB={track:e=>fingers.set(e.pointerId,e),axes,view,goal,fly,renderer,scene,camera,planet,get local(){return local},get stable(){return !flight&&Math.abs(view.d-goal.d)<goal.d*.005&&Math.abs(view.night-goal.night)<.005&&Math.abs(view.yaw-goal.yaw)<.003&&Math.abs(view.tilt-goal.tilt)<.003&&distance(view,goal)<view.d*.003}};
 api.game=Transport.create();const ops=makeOperations(api,canvas),company=makeCompany(api,ops);api.audio=makeSound(api.game);let revision=-1,arcs,renew=null;
 const lerp=(a,b,k)=>Math.abs(a-b)<1e-10?b:a+(b-a)*k,smooth=x=>x*x*(3-2*x);
 $('return34').onclick=()=>$('city34').close();
 $('past34').onclick=()=>{
  const p=local?.place||selected,y=Economy.year(api.game);if(!p?.eu)return;
  const body=$('story34');body.replaceChildren();
  function put(tag,v,root=body){const node=document.createElement(tag);node.textContent=v;root.append(node);return node}
  text('title34','Dějiny · '+Evropa.name(p,y));
  put('strong',y+'  /  '+Evropa.country(p,y)+'  ·  '+Evropa.area(p));
  const count=n=>n.toLocaleString('cs-CZ'),series=Chronicle.series(p),anchor=series.find(a=>a.year===y);
  put('p',count(Chronicle.population(p,y))+' obyvatel · '+(anchor?.source||'odhad mezi roky')+' · bez vlivu firmy');
  const source=EU34.series[p.id]?.[0];
  if(source==='C')put('small','Historické sčítání je přepočtené na hranice obce z roku 2015.');
  if(source?.startsWith('U'))put('small','Odhad OSN platí pro městskou oblast, ne pro správní hranici města.');
  put('small','Hranice jsou orientační. Dnešní region · '+Evropa.area(p)+' · '+(p.eu.pop<50000?'místní trh':'městský trh')+' (model)');
  if(EU34.alias[p.id])put('small',(p.eu.k==='CZ'?'Německé':'Maďarské')+' pojmenování: '+EU34.alias[p.id]);
  for(const [year,what,src] of Evropa.events(p)){
   const row=put('div','');put('b',year,row);const t=put('span',what,row);put('small',src+(year>y?' · později v dějinách':''),t)}
  const detail=put('details','');put('summary','Obyvatelstvo a státy v čase',detail);
  for(const v of series)if(v.year<=2026&&v.pop)put('p',v.year+' · '+count(v.pop)+' · '+Evropa.country(p,v.year)+' · '+v.source,detail);
  put('small','GeoNames '+p.eu.geo+' · CC BY 4.0 · hranice podle A. Ourednika · prameny a licence: LICENCE.md');
  $('city34').showModal();$('city34').scrollTop=0;
 };
 function nearby(){return World.original.concat(Evropa.nearby(view,4)).find(p=>Evropa.start(p)<=Economy.year(api.game)&&distance(p,view)<3.3)}
 function draw(t){
  graphics.frame(t);
  const dt=Math.min(.09,(t-last)*.001);last=t;const k=1-Math.exp(-dt*11);
  if(flight){const {start,from,peak,duration}=flight,a=clamp((t-start)/duration,0,1),v=smooth(a),mid=.01+.98*Math.log(peak/from.d)/Math.max(.001,Math.log(peak/from.d)+Math.log(peak/goal.d));
   // U dálkového letu přesuň střed až nad atlasem. Jinak se na obou koncích
   // na pár snímků zbytečně sestavují místní scény mezilehlé krajiny.
   const travel=peak>350?smooth(clamp((a-mid*.68)/.32,0,1)):smooth(clamp((a-mid*.56)/.44,0,1));view.lat=lerp(from.lat,goal.lat,travel);view.lon=wrap(from.lon+wrap(goal.lon-from.lon)*travel);
   view.d=a<mid?from.d*(peak/from.d)**smooth(a/mid):peak*(goal.d/peak)**smooth((a-mid)/(1-mid));view.yaw=lerp(from.yaw,goal.yaw,v);view.tilt=lerp(from.tilt,goal.tilt,v);if(a===1)flight=null;
  }else{view.lat=lerp(view.lat,goal.lat,k);view.yaw=lerp(view.yaw,goal.yaw,k);view.tilt=lerp(view.tilt,goal.tilt,k);view.d*=(goal.d/view.d)**k;view.lon=wrap(view.lon+wrap(goal.lon-view.lon)*k)}
  view.night=lerp(view.night,goal.night,k*.44);
  const {up,east,south}=axes(view,basis),a=view.yaw,tilt=clamp(.99*clamp(Math.log(58/view.d)/2.65,0,1)+view.tilt,0,1.48);back.copy(south).multiplyScalar(Math.cos(a)).addScaledVector(east,Math.sin(a));
  target.copy(up).multiplyScalar(R);camera.position.copy(target).addScaledVector(up,Math.cos(tilt)*view.d).addScaledVector(back,Math.sin(tilt)*view.d);camera.up.copy(back).negate().multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt));camera.lookAt(target);camera.near=Math.max(.006,view.d*.018);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const angle=.47+.24*Math.sin(api.game.time/74)-view.night*1.76;
  u.sunDir.value.copy(up).multiplyScalar(Math.sin(angle)).addScaledVector(east,-Math.cos(angle)*.92).addScaledVector(south,-Math.cos(angle)*.39).normalize();u.dist.value=view.d;u.time.value=t*.001;u.winter.value=season===3?1:0;
  ops.step(dt);company.update();api.audio.update();
  // Staré město zůstane vykreslené, než je hotová celá následující scéna.
  const currentYear=Economy.year(api.game),nextRevision=Cesta.rev(api.game);
  if(renew&&(renew.old!==local||renew.year!==currentYear||renew.rev!==nextRevision||renew.q!==graphics.current||renew.season!==season))renew=null;
  if(!flight&&view.d<50&&local?.place?.pop&&local.scene.userData.urbanYear!==currentYear&&revision===nextRevision){
   renew??={old:local,rev:revision,year:currentYear,q:graphics.current,season,steps:prepareLocal(local.place,view,season,planet,graphics.current)};
   const deadline=performance.now()+3;
   do{const step=renew.steps.next();if(step.done){departed?.dispose();departed=local;local=step.value;renew=null;break}}while(performance.now()<deadline);
  }
  if(revision!==Cesta.rev(api.game)){revision=Cesta.rev(api.game);arcs?.dispose();arcs=Workshop.atlas(scene,api.game,axes);local?.dispose();local=null}
  arcs.draw(view.d);prepareDestination();
  if(window.makeLocal&&view.d<50){const p=selected&&distance(view,selected)<14?selected:nearby();
   if(Plany.load(p)&&(!local||p&&p!==local.place||distance(view,local.origin)>6&&!p||local.season!==season||local.quality!==graphics.current)){local?.dispose();local=arrive(p)}
  }else if(local){
   // Při přeletu ponech programy WebGL živé do prvního vykreslení cíle.
   if(pending&&!departed)departed=local;else local.dispose();local=null;
  }
  if(!local||view.d>10){planet.lod(view.d,graphics.current);renderer.clear();renderer.render(scene,camera)}
  if(local){local.draw(renderer,view,tilt,t*.001)}
  if(departed&&(!pending&&(!local||view.d<9)||!flight)){departed.dispose();departed=null}
  if(!local||labelKey){labels();if(local&&view.d<19)labelKey=false}company.afterDraw();ui();ops.labels();if($('load').style.display!=='none')$('load').style.display='none';requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
