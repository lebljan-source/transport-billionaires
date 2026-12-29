'use strict';
addEventListener('DOMContentLoaded',()=>start().catch(e=>{document.querySelector('#load').textContent='Svět se nenačetl. Zkontroluj WebGL v Chrome.';console.error(e)}));
async function start(){
 const T=THREE,V=T.Vector3,{R,rad,clamp,wrap,places,sites,get,distance,offset}=World,$=id=>document.getElementById(id);
 const canvas=$('map'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setClearColor(0x040d20);renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,1,110000),planet=await makePlanet(scene),{u}=planet;
 const homeDist=()=>R*(Math.sqrt(1+1/(Math.tan(21*rad)*.84*Math.min(1,innerWidth/innerHeight))**2)-1);
 function resize(){renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,Math.sqrt(2350000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 resize();addEventListener('resize',resize);
 const view={lat:28,lon:24,d:homeDist(),yaw:0,tilt:0,night:0},goal={...view};
 let season=1,selected=null,local=null,flight=null,mode='home',last=0;
 function axes({lat,lon}){const a=lat*rad,b=lon*rad,up=new V(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b)),east=new V(-Math.sin(b),0,-Math.cos(b));return {up,east,south:new V().crossVectors(east,up)}}
 const pins=[get('Praha'),...places.filter(p=>p.name!=='Praha')].map(p=>({p,n:axes(p).up,el:null}));
 let labelKey='';
 function labels(){
  const key=[innerWidth,innerHeight,...['lat','lon','yaw','tilt','d'].map(k=>view[k].toFixed(6))].join(':');
  if(key===labelKey)return;labelKey=key;
  const used=[],w=innerWidth,h=innerHeight;
  for(const pin of pins){const {p,n}=pin;
   let show=view.d>19&&used.length<(view.d>8500?7:16)&&n.dot(camera.position)>R+Math.min(700,view.d*.08)&&(!(!p.pop&&view.d>4200))&&(view.d<4000||p.pop>4500000||p.name==='Praha');
   let x,y,b;
   if(show){const q=n.clone().multiplyScalar(R).project(camera);x=(q.x+1)*w/2;y=(1-q.y)*h/2;b=x+29+p.name.length*8.6;
    show=q.z<1&&x>18&&b<w-18&&y>(w<=820?175:w<=1300?139:109)&&y<h-(w<610?170:118)&&!(b>w-100&&Math.abs(y-h*.5)<100)&&!used.some(a=>Math.abs(y-a.y)<(view.d>8500?59:36)&&x<a.b+24&&b>a.x-24)}
   if(show){used.push({x,y,b});if(!pin.el){const e=document.createElement('button');e.className='pin'+(p.pop?'':' ind')+(p.name==='Praha'?' fav':'');e.textContent=p.name;e.onclick=()=>fly(p);pin.el=e;$('pins').append(e)}
    pin.el.style.left=x+'px';pin.el.style.top=y+'px';
   }else if(pin.el){pin.el.remove();pin.el=null}
  }
 }
 function fly(p,d=(p.pop?3.5:2.9)*clamp(.84*innerHeight/innerWidth,1,1.76),key=p.pop?(p.name==='Praha'?'prague':''):'works'){
  selected=p.id?p:null;mode=key;
  const delta=distance(view,p),peak=Math.max(view.d,d,Math.min(homeDist(),delta*1.35));
  flight={start:performance.now(),from:{...view},peak,duration:clamp(530+Math.abs(Math.log(peak/Math.min(view.d,d)))*195,600,2300)};
  Object.assign(goal,{lat:p.lat,lon:p.lon,d,yaw:p.id?.48:0,tilt:0});
 }
 function cancel(){if(flight){Object.assign(goal,{...view,night:goal.night});flight=null}}
 function zoom(mult){cancel();goal.d=clamp(goal.d*mult,.54,homeDist()*1.23);mode='';
  if(goal.d<100&&!selected){let nearest=Infinity;for(const p of places){let l=distance(goal,p);if(l<nearest){nearest=l;if(l<Math.min(24,goal.d*.4))selected=p}}
   if(selected){goal.lat=selected.lat;goal.lon=selected.lon}}
 }
 $('home').onclick=$('brand').onclick=()=>fly({lat:28,lon:24},homeDist(),'home');$('europe').onclick=()=>fly({lat:49,lon:12},4670,'europe');$('prague').onclick=()=>fly(get('Praha'));$('works').onclick=()=>fly(get('Slezsko'));
 $('north').onclick=()=>{cancel();goal.yaw=goal.tilt=0};$('plus').onclick=()=>zoom(.5);$('minus').onclick=()=>zoom(2);
 const moon=$('sun').innerHTML;
 $('sun').onclick=()=>{goal.night=1-goal.night;$('sun').innerHTML=goal.night?'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>':moon};
 $('season').onclick=()=>{$('season').textContent=['Jaro','Léto','Podzim','Zima'][season=(season+1)%4]};
 const input=document.querySelector('input'),fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 function search(){const str=fold(input.value.trim()),r=$('results');r.replaceChildren();let matches=places.filter(p=>fold(p.name+' '+p.kind).includes(str));
  if(!str)matches=['Praha','Brno','Kiruna','Rotterdam','Sydney','Tokio','New York','Texas','Káhira'].map(get);
  for(const p of matches.filter(Boolean).slice(0,70)){const e=document.createElement('button'),s=document.createElement('span');e.textContent=p.name;s.textContent=p.kind;e.append(s);e.onclick=()=>{$('search').close();fly(p)};r.append(e)}
  if(!r.children.length)r.innerHTML='<i>Zkus jiné město nebo surovinu.</i>';r.scrollTop=0;
 }
 $('find').onclick=()=>{input.value='';search();$('search').showModal();input.focus()};input.oninput=search;input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('results').querySelector('button')?.click()}};
 canvas.oncontextmenu=e=>e.preventDefault();canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0025,-.88,.88)))};
 const fingers=new Map(),pair=()=>{const [a,b]=[...fingers.values()];return [Math.hypot(a.x-b.x,a.y-b.y),Math.atan2(b.y-a.y,b.x-a.x)]};
 canvas.onpointerdown=e=>{cancel();canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)};
 canvas.onpointermove=e=>{const prev=fingers.get(e.pointerId);if(!prev)return;const dx=e.x-prev.x,dy=e.y-prev.y,was=fingers.size===2?pair():null;fingers.set(e.pointerId,e);
  if(was){const now=pair();zoom((was[0]+1)/(now[0]+1));goal.yaw+=now[1]-was[1];return}
  if(e.buttons===2||e.shiftKey){goal.yaw-=dx*.006;goal.tilt=clamp(goal.tilt+dy*.004,-.55,.28);return}
  const speed=goal.d*.79/innerHeight,a=goal.yaw;
  const p=offset(goal,(-dx*Math.cos(a)-dy*Math.sin(a))*speed,(dx*Math.sin(a)-dy*Math.cos(a))*speed);
  goal.lat=clamp(p.lat,-88.9,88.9);goal.lon=p.lon;mode='';
  if(selected&&distance(goal,selected)>Math.max(4,goal.d*.65))selected=null;
 };
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
 function text(id,t){if($(id).textContent!==t)$(id).textContent=t}
 function ui(){const p=local?.place||selected,close=p&&view.d<120;
  text('type',(close?(p.pop?'MĚSTO':'PRŮMYSL'):view.d>8300?'PLANETA':'MAPA')+' • '+Economy.year(api.game));
  text('location',close?p.name:mode==='europe'?'Evropa':view.d>8300?'Země':'Krajina');
  text('info',close?(p.pop?'Obyvatel · '+Economy.population(api.game,p).toLocaleString('cs-CZ'):p.kind.toUpperCase()):Math.abs(view.lat).toFixed(2)+'° '+(view.lat>=0?'s. š.':'j. š.')+'   /   '+Math.abs(view.lon).toFixed(2)+'° '+(view.lon>=0?'v. d.':'z. d.'));
  $('north').firstChild.style.transform=`rotate(${view.yaw}rad)`;
  for(const b of $('dock').children)b.classList.toggle('active',b.id===mode);
 }
 const api=window.TB={view,goal,fly,renderer,scene,camera,planet,get local(){return local},get stable(){return !flight&&Math.abs(view.d-goal.d)<goal.d*.005&&Math.abs(view.night-goal.night)<.005&&Math.abs(view.yaw-goal.yaw)<.003&&Math.abs(view.tilt-goal.tilt)<.003&&distance(view,goal)<view.d*.003}};
 api.game=Transport.create();const ops=makeOperations(api,canvas),company=makeCompany(api,ops);api.audio=makeSound(api.game);let revision=-1,arcs;
 function draw(t){
  const dt=Math.min(.09,(t-last)*.001);last=t;const lerp=(a,b,k)=>a+(b-a)*k,k=1-Math.exp(-dt*11);
  if(flight){const {start,from,peak,duration}=flight,a=clamp((t-start)/duration,0,1),smooth=x=>x*x*(3-2*x),v=smooth(a),mid=.01+.98*Math.log(peak/from.d)/Math.max(.001,Math.log(peak/from.d)+Math.log(peak/goal.d));
   const travel=smooth(clamp((a-mid*.56)/.44,0,1));view.lat=lerp(from.lat,goal.lat,travel);view.lon=wrap(from.lon+wrap(goal.lon-from.lon)*travel);
   view.d=a<mid?from.d*(peak/from.d)**smooth(a/mid):peak*(goal.d/peak)**smooth((a-mid)/(1-mid));view.yaw=lerp(from.yaw,goal.yaw,v);view.tilt=lerp(from.tilt,goal.tilt,v);if(a===1)flight=null;
  }else{for(let key of ['lat','yaw','tilt'])view[key]=lerp(view[key],goal[key],k);view.d*=(goal.d/view.d)**k;view.lon=wrap(view.lon+wrap(goal.lon-view.lon)*k)}
  view.night=lerp(view.night,goal.night,k*.44);
  const {up,east,south}=axes(view),a=view.yaw,tilt=clamp(.99*clamp(Math.log(58/view.d)/2.65,0,1)+view.tilt,0,1.26),back=south.clone().multiplyScalar(Math.cos(a)).addScaledVector(east,Math.sin(a));
  const target=up.clone().multiplyScalar(R);camera.position.copy(target).addScaledVector(up,Math.cos(tilt)*view.d).addScaledVector(back,Math.sin(tilt)*view.d);camera.up.copy(back).negate().multiplyScalar(Math.cos(tilt)).addScaledVector(up,Math.sin(tilt));camera.lookAt(target);camera.near=Math.max(.006,view.d*.018);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const angle=.76-view.night*2.13;
  u.sunDir.value.copy(up).multiplyScalar(Math.sin(angle)).addScaledVector(east,-Math.cos(angle)*.92).addScaledVector(south,-Math.cos(angle)*.39).normalize();u.dist.value=view.d;u.time.value=t*.001;u.winter.value=season===3?1:0;
  ops.step(dt);company.update();api.audio.update();
  if(revision!==api.game.version){revision=api.game.version;arcs?.dispose();arcs=Workshop.atlas(scene,api.game,axes);local?.dispose();local=null}
  arcs.draw(view.d);renderer.clear();
  if(window.makeLocal&&view.d<50){const p=selected&&distance(view,selected)<14?selected:places.find(p=>distance(p,view)<3.3);
   if(!local||p&&p!==local.place||distance(view,local.origin)>6&&!p||local.season!==season){local?.dispose();local=makeLocal(p,view,season,planet)}
  }else if(local){local.dispose();local=null}
  if(!local||view.d>10)renderer.render(scene,camera);
  if(local){renderer.clearDepth();local.draw(renderer,view,tilt,t*.001)}
  if(!local||labelKey){labels();if(local&&view.d<19)labelKey=""}ui();ops.labels();if($('load').style.display!=='none')$('load').style.display='none';requestAnimationFrame(draw);
 }
 requestAnimationFrame(draw);
}
