'use strict';
globalThis.makePlanner=function(api,project,hint,complete){
 const s=api.game,G=Transport,$=id=>document.getElementById(id),panel=$('estimate'),ghost=$('ghost');
 const money=n=>Ceny.castka(n,Economy.year(s)),km=n=>n.toLocaleString('cs-CZ',{maximumFractionDigits:2})+' km';
 const names=['Sever','SV','Východ','JV','Jih','JZ','Západ','SZ'];
 let draft,via=[],mode,adding=false,key='',cash,quotedYear,orient=0;
 try{$('instant').checked=localStorage.getItem('tb.instant')==='1'}catch{}
 $('instant').onchange=()=>{try{localStorage.setItem('tb.instant',+$('instant').checked)}catch{}};
 const far=()=>api.view.d>19,drawn=()=>!!draft;
 function clear(){$('moveNote').textContent='';for(const el of document.querySelectorAll('.routePin'))el.classList.remove('routePin');via=[];draft=null;adding=false;orient=0;key='';panel.hidden=true;ghost.replaceChildren();document.body.classList.remove('quoting')}
 function cancel(){clear();complete(null,'Návrh zrušen bez placení.')}
 function accept(){
  if(!draft||draft.invalid)return;const {r,erase,space,version}=draft;
  if(version!==G.revision(s)||r.asset&&r.month!==s.month){clear();return hint('Síť se změnila. Vyber místo znovu.')}
  if(s.cash<r.cost)return price();
  for(const a of r.stops)delete a.suggested;
  const err=erase?G.remove(s,erase):space?(Economy.space(s,space.id)?null:'Kosmodrom teď nelze postavit.'):G.accept(s,{...r,error:null}).error;
  clear();if(err)return hint(err);complete(erase||space?null:r,space?'Kosmodrom založen.':'Zbouráno.');
 }
 function show(r,data={}){
  if(!r.stops)return hint(r.error);
  if(r.edge&&!r.edge.remote)for(const a of r.stops){
   const b=r.edge.a===a?r.edge.b:r.edge.a;
   a.suggested=(Math.round(Math.atan2(b.x-a.x,a.z-b.z)*4/Math.PI)+8)%8;
  }
  draft={r,version:G.revision(s),...data};key='';orient=0;adding=false;
  if(!r.asset&&!r.link&&!data.erase&&!data.space){for(const [i,t] of r.stops.entries()){
   const issue=r.repairDraft?r.error:Napojeni.collision(s,G.place(t.pid),{...t,dir:t.dir??t.suggested??0});
   if(issue){draft.invalid=t;draft.reason=issue;orient=i;break}
  }}
  if(!r.stops.length&&!r.asset&&!r.link&&$('instant').checked&&s.cash>=r.cost&&data.touch===false)return accept();
  $('moveNote').textContent=draft.reason||'';panel.hidden=false;document.body.classList.add('quoting');$('costDetail').open=false;price();placePanel();panel.scrollTop=0;
  hint(r.link?'Zkontroluj cenu a potvrď objednávku.':r.asset&&Land.lot(r.asset)?'Zkontroluj výměru a cenu.':r.asset?"Otoč průčelí tlačítkem R nebo šipkou a potvrď cenu.":via.length?'Táhni středem stanice nebo otáčej za žlutý bod. Klepnutí nabídne další místo.':r.stops.length?'Táhni za značku. Otoč tlačítkem nebo klávesou R.':'Potvrď cenu nebo návrh zruš.');
 }
 // Uvolni vybrané místo bez změny měřítka nebo polohy kamery.
 function placePanel(){
  const r=draft?.r,a=r?.asset||r?.stops[orient]||r?.edge?.a;
  const local=a&&a.pid===api.local?.place?.id&&!far()&&!via.length;
  const [x,y]=local?project(a):[innerWidth,0];
  panel.classList.toggle('opposite',!!local&&(innerWidth<=740&&innerHeight>540?y>innerHeight*.56:x<innerWidth*.42));
 }
 addEventListener('resize',()=>{if(draft)requestAnimationFrame(placePanel)});
 let volba={};const skica=document.createElement("div");skica.id="skica23";$("proposal").after(skica);
 function mapky(r){
  skica.replaceChildren();if(!via.length||r.link)return;
  for(const [i,p] of [via[0],via.at(-1)].entries()){
   const a=r.stops.find(x=>x.pid===p.id)||s.stops.find(x=>x.pid===p.id&&x.kind===(mode==="fast"?"rail":mode));if(!a)continue;
   const b=document.createElement("button"),c=document.createElement("canvas");c.width=192;c.height=128;
   const ctx=c.getContext("2d"),h=Math.max(2,Math.abs(a.x)*.8,Math.abs(a.z)+.37),k=64/h;
   ctx.translate(96,64);ctx.scale(k,k);ctx.fillStyle="#235447";ctx.fillRect(-2*h,-h,4*h,2*h);
   ctx.fillStyle="#8e9878";ctx.beginPath();ctx.arc(0,0,Math.min(2.15,.42+.88*Math.sqrt(Economy.population(s,p)/1e6)),0,Math.PI*2);ctx.fill();
   ctx.fillStyle="#216696";for(let x=-1.5*h;x<1.5*h;x+=.083)for(let z=-h;z<h;z+=.083)if(World.wet(p,x,z))ctx.fillRect(x,z,.09,.09);
   ctx.beginPath();for(const t of Plany.get(p)?.roads||[])if(t.from<=Economy.year(s)){ctx.moveTo(...t.v[0]);ctx.lineTo(...t.v.at(-1))}
   ctx.strokeStyle="#ffffff68";ctx.lineWidth=.016;ctx.stroke();
   ctx.fillStyle="#fff";ctx.fillRect(-.06,-.06,.12,.12);ctx.beginPath();ctx.arc(a.x,a.z,6/k,0,Math.PI*2);ctx.fillStyle="#56ffcf";ctx.fill();ctx.strokeStyle="#072332";ctx.lineWidth=3/k;ctx.stroke();
   b.id="posun23-"+i;b.dataset.x=a.x;b.dataset.z=a.z;b.append(c,p.name+(a.id?" • stojí":" ↻"));b.disabled=!!a.id;b.title="Posunout stanici • bílý střed města, sever nahoře";
   const d=a.dir??2,tip=G.exit({...a,dir:d},23/k),err=draft.invalid?.pid===a.pid;
   const road=a.access,door=Napojeni.front(a);
   if(road){ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(door.x,door.z);ctx.lineTo(road.x,road.z);ctx.strokeStyle='#fff4bc';ctx.lineWidth=3/k;ctx.stroke()}
   ctx.beginPath();ctx.moveTo(a.x,a.z);ctx.lineTo(tip.x,tip.z);ctx.strokeStyle=err?'#ff3e47':'#ffce54';ctx.lineWidth=3/k;ctx.stroke();
   ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(tip.x,tip.z,5/k,0,Math.PI*2);ctx.fill();
   if(err){const q=draft.invalid;ctx.fillStyle='#ff3e47';ctx.fillRect(q.x-5/k,q.z-5/k,10/k,10/k)}
   b.style.touchAction='none';b.onpointerdown=e=>{
    if(a.id||e.button!==0)return;const rect=c.getBoundingClientRect(),scale=192/rect.width/k;
    const pos=e=>({x:(e.clientX-rect.left-rect.width/2)*scale,z:(e.clientY-rect.top-rect.height/2)*scale});
    const start=pos(e),turn=G.dist(start,tip)<12/k,session=draft;let moved=false;
    const drag=v=>{if(v.pointerId!==e.pointerId||session!==draft)return;const t=pos(v);if(!moved&&G.dist(t,start)<3*scale)return;moved=true;
     edit(r,a,turn?angle(a,t):{x:a.x+t.x-start.x,z:a.z+t.z-start.z,dir:d});
    };
    const end=v=>{if(v.pointerId!==e.pointerId)return;removeEventListener('pointermove',drag);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
     if(v.type==='pointerup'&&!moved&&draft===session){for(let attempt=0;attempt<12;attempt++){
      volba[p.id]=(volba[p.id]||0)+1;const target=Corridor.plan(s,mode,via,volba).stops?.find(t=>t.pid===a.pid);
      if(target&&G.dist(a,target)>.01&&edit(r,a,target))break;
     }}
    };addEventListener('pointermove',drag);addEventListener('pointerup',end);addEventListener('pointercancel',end);
   };skica.append(b);
  }
 }
 function price(){
  const {r,erase,space}=draft,edges=r.edges||(r.edge?[r.edge]:[]),item=erase||r.edge||r.stops[0];cash=s.cash;quotedYear=Economy.year(s);$('loan9').textContent='Úvěr +'+money(50000);
  const total=k=>edges.reduce((n,e)=>n+e[k],0),sum=total('km'),dept=r.link?'tel':Holding.owner(r.asset),deposit=s.holding.fund[dept]==null?Holding.branches[dept][2]:0,balance=erase?s.cash:Holding.free(s,dept)-Math.max(r.cost,deposit);
  $('sum12').textContent=money(r.cost)+(deposit?' · založí se '+Holding.branches[dept][0]:'');
  $('subject').textContent=r.link?Telecom.tech[r.link.kind][0]+' · '+(via.length?via.map(x=>x.name).join(' → '):G.place(r.link.pid).name):r.asset&&Land.lot(r.asset)?Land.soil(G.place(r.asset.pid),r.asset)+' · '+Land.area(r.asset).toLocaleString('cs-CZ')+' m²':r.asset?Realty.types[r.asset.kind].name+" · "+Realty.types[r.asset.kind].months+" měs.":space?'Kosmodrom · '+G.place(space.pid).name:via.length?via.map(x=>x.name||'bod').join(' → '):(erase?'Bourání · ':'')+(item.points?(item.kind==='rail'?'Koleje':'Silnice'):G.stopTypes[item.kind][0]);
  mapky(r);
  const list=$('items');list.replaceChildren();
  function row(title,n){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=title;dd.textContent=money(n);list.append(dt,dd)}
  if(r.access!=null&&r.stops.length)row('Příjezd · '+km(r.stops.reduce((n,a)=>n+(a.access?.km||0),0)),r.access);
  if(r.works)row('Přeložka trati',r.works);
  if(r.crossing)row("Křížení cizí trasy",r.crossing);
  if(edges.length){let bridges=0,tunnels=0;
   for(const e of edges){const rate=e.remote?(e.mode==='fast'?230:e.kind==='road'?75:130):e.kind==='rail'?4400:1900;bridges+=Math.round(2*rate*e.bridge);tunnels+=Math.round(3.2*rate*e.tunnel)}
   row((item.kind==='road'?'Silnice':'Trať')+' · '+km(sum),total('cost')-bridges-tunnels);row('Mosty · '+km(total('bridge')),bridges);row('Tunely · '+km(total('tunnel')),tunnels);
  }
  const parcel=r.asset&&Land.lot(r.asset);
  if(parcel){const a=r.asset;row('Cena za m²',0);list.lastChild.textContent=(r.cost*Ceny.index(Economy.year(s))/Land.area(a)).toLocaleString('cs-CZ',{maximumSignificantDigits:4})+' Kč';row('Daň / rok',Land.tax(s,a));row('S nádražím a linkou',Land.value(s,a,true))}
  else if(r.land!=null){row('Pozemek',r.market);row('Výkup +20 %',r.land-r.market);if(r.saving)row('Ušetříš',r.saving)}
  if(r.link){row(r.link.km?km(r.link.km):'Start',r.link.cost);if(r.added.length)row('Ústředny včetně půdy × '+r.added.length,r.cost-r.link.cost);if(r.discount)row('Úspora podél trasy',r.discount)}
  else if(r.asset&&!parcel){row(r.asset.kind==="quarter"?Realty.units(r.asset)+" domů a ulice":"Výstavba",r.cost-r.land)}else if(!parcel)row(erase?'Odstranění':space?'Startovací plocha':r.move?'Přestavba':'Stanice · '+r.stops.length+'×',r.cost-(r.access||0)-(r.works||0)-total('cost')-(r.land||0)-(r.crossing||0));
  const box17=$("catchment"),offer=!r.move&&!erase&&!space&&!r.asset&&!r.link&&Demand.forecast(s,r);
  box17.hidden=!offer;
  if(offer){const empty=offer.zones.some(x=>!x.home),num=n=>n.toLocaleString("cs-CZ");
   box17.classList.toggle("empty",empty);box17.textContent=(empty?"Pozor, tady nikdo nebydlí!\n":"")+offer.zones.map((x,i)=>`${i?"B":"A"} · ${km(x.r)} · ${num(x.home)} lidí · ${num(x.job)} prac. míst`).join("\n")+
    `\n${offer.vehicle?G.fleet[offer.vehicle][0]:"Bez linky"} · ${num(offer.count)} cest/rok\nTržby ${money(offer.paid)} · provoz ${money(offer.cost)}`;
  }
  row('Celkem',r.cost);if(deposit){row('Vklad do dcery',deposit);row('Zbude v rezervě',Math.max(0,deposit-r.cost))}row('Volné po nákupu',balance);
  $('pay').disabled=balance<0||!!draft.invalid;$('pay').textContent=parcel?'Koupit':r.asset?"Postavit":erase?'Zbourat OK':r.stops.length?'Potvrdit umístění':'Postavit';$('pay').dataset.cost=r.cost;
  $('loan9').hidden=balance>=0||s.debt>=500000;$('short').textContent=balance<0?'Chybí '+money(-balance)+(s.debt>=500000?' · úvěr vyčerpán':''):'';
  $('via9').hidden=!via.length||!!r.link||!r.edges?.length;$('less9').hidden=via.length<3;
  const a=r.asset||r.stops[orient],box=$('angles');box.replaceChildren();$('turn9').hidden=!a||Land.lot(a);if(!a||Land.lot(a))return;
  $('which9').textContent=G.place(a.pid).name+' · '+(names[a.dir??a.suggested??0]||String(a.dir*45).replace('.',',')+'°')+(r.stops.length>1?'  ⇄':'');$('which9').disabled=r.stops.length<2;
  if(!r.asset)for(const step of [-.25,.25]){const b=document.createElement('button');b.textContent=step<0?'↶':'↷';b.id=step<0?'left25':'right25';b.onclick=()=>rotate(Napojeni.step((a.dir??a.suggested??0)+step));box.append(b)}
  for(const d of G.directions(G.place(a.pid),a)){const b=document.createElement('button');b.textContent=names[d];b.id='dir'+d;b.title=['Sever','Severovýchod','Východ','Jihovýchod','Jih','Jihozápad','Západ','Severozápad'][d];b.classList.toggle('chosen',d===(a.dir??a.suggested));b.onclick=()=>rotate(d);box.append(b)}
 }
 function rotate(d){const r=draft?.r,a=r?.asset||r?.stops[orient];if(!a)return;
  if(!r.asset){const t=draft.invalid?.pid===a.pid?draft.invalid:a;return edit(r,a,{...t,dir:d??Napojeni.step((t.dir??a.suggested??0)+.25)})};
  const dirs=G.directions(G.place(a.pid),a);if(d==null)d=dirs[(dirs.indexOf(a.dir??a.suggested)+1)%dirs.length];if(!dirs.includes(d))return;
  if(Land.lot(a))return;a.dir=d;const e=r.edge;if(e&&!e.remote){const cost=r.cost-r.land-e.cost;Object.assign(e,G.profile(G.place(e.pid),e.a,e.b,e.kind));Object.assign(r,Land.quote(s,{...r,cost:cost+e.cost}))}
  key='';price();
 }
 $('pay').onclick=accept;$('discard').onclick=cancel;$('which9').onclick=()=>{orient=(orient+1)%draft.r.stops.length;key='';price()};
 $('loan9').onclick=()=>{Economy.loan(s,50000);draft.version=G.revision(s);price()};
 $('via9').onclick=()=>{adding=true;hint('Klikni na souš nebo na město před cílem.')};
 $('less9').onclick=()=>propose(via.toSpliced(-2,1),true);
 function propose(next,touch){const r=Telecom.wires[mode]?Telecom.plan(s,mode,next):Corridor.plan(s,mode,next,volba);if(!r.stops)return hint(r.error);for(const el of document.querySelectorAll('.routePin'))el.classList.remove('routePin');via=next;show(r,{touch});
  // Hledání lupou může vybrat i město mimo současný záběr.
  if(draft&&via.some(p=>{const [x,y]=pixel(p);return x<260||x>innerWidth-60||y<85||y>innerHeight-180})){
   const a=via[0],lat=via.reduce((sum,p)=>sum+p.lat,0)/via.length,lon=a.lon+via.reduce((sum,p)=>sum+World.wrap(p.lon-a.lon),0)/via.length;
   const d=Math.max(140,...via.map(p=>World.distance({lat,lon},p)*4*Math.max(1,innerHeight/innerWidth)));
   api.fly({lat,lon:World.wrap(lon)},Math.min(19000,d),'region');
  }}
 function city(p,k,touch=false){
  if(!Telecom.wires[k]&&!['road','rail','fast','air','sea'].includes(k))return false;
  if(draft&&!adding){hint('Nejdřív přidej bod, potvrď nebo zruš návrh.');return true}
  Plany.load(p);if(!via.length){volba={};key='';mode=k;via=[p];hint('Z '+p.name+' · vyber cíl na mapě nebo lupou.');if(api.view.d>2500)api.fly(p,1350,'region')}
  else {const active=via,next=adding?via.toSpliced(-1,0,p):[...via,p];let frames=0;
   function loaded(){if(active!==via)return;if(frames++<90&&next.some(t=>t.id&&!Plany.load(t)))return requestAnimationFrame(loaded);propose(next,touch)}loaded();
  }
  return true;
 }
 function pixel(p){const v=api.axes(p).up.multiplyScalar(World.R);if(v.dot(api.camera.position)<World.R**2)return [-9999,-9999];v.project(api.camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}
 function mapTap(e,k){const x=e.clientX,y=e.clientY;
  if(k==='erase'){
   const edge=s.edges.find(l=>l.remote&&l.nodes.some((p,i)=>{if(!i)return false;const [ax,az]=pixel(l.nodes[i-1]),[bx,bz]=pixel(p);return G.segment({x,z:y},{x:ax,z:az},{x:bx,z:bz})<16}));return erase(edge,e.pointerType!=='mouse');
  }
  let nearest,r=23;for(const p of World.places){if(Evropa.start(p)>Economy.year(s))continue;const [u,v]=pixel(p),len=Math.hypot(u-x,v-y);if(len<r){r=len;nearest=p}}
  if(nearest)return city(nearest,k,e.pointerType!=='mouse');
  if(adding){const ray=new THREE.Raycaster();ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},api.camera);
   const v=ray.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(),World.R),new THREE.Vector3());
   if(v)return city({lat:Math.asin(v.y/World.R)/World.rad,lon:Math.atan2(-v.z,v.x)/World.rad},k,true);
  }hint('Klikni na město nebo ho vyber lupou.');
 }
 function erase(obj,touch){if(!obj)return hint('Vyber vlastní stavbu.');show({stops:[],cost:0},{erase:obj,touch})}
 // Přesouváme pouze návrh. Starý rozpočet přežije neplatné místo i druhý prst.
 function angle(a,t){return {...a,dir:Napojeni.step(Math.atan2(t.x-a.x,a.z-t.z)*4/Math.PI)}}
 function edit(r,a,q){
  const next=Poloha.adjust(s,r,a,q),ok=!!next.stops;
  orient=r.stops.indexOf(a);draft.r=ok?next:r;draft.invalid=ok?null:{...a,x:q.x,z:q.z,dir:q.dir??a.dir};
  let reason=ok?"":next.error;
  if(ok)for(const [i,t] of next.stops.entries())if(i!==orient){
   const issue=Napojeni.collision(s,G.place(t.pid),{...t,dir:t.dir??t.suggested??0});if(issue){orient=i;draft.invalid=t;reason=issue;break}
  }
  $("moveNote").textContent=reason;key="";price();return ok;
 }
 function tip25(a){return G.exit({...a,dir:a.dir??a.suggested??0},a.kind==='air'?.42:.28)}
 function handle(e){
  if(!draft||via.length||draft.erase||draft.space)return;
  const {r}=draft;
  for(const a of r.asset?[r.asset]:r.stops){
   if(a.pid!==api.local?.place.id)continue;
   if(!r.asset){const [u,v]=project(tip25(a));if(Math.hypot(e.clientX-u,e.clientY-v)<20)return {a,r,draft,turn:true}}
   const [x,y]=project(a);if(Math.hypot(e.clientX-x,e.clientY-y)<=32)return {a,r,draft};
  }
 }
 function shift(h,start,end,finish=false){
  if(draft!==h.draft)return;
  const {a,r}=h,p=G.place(a.pid),t=Realty.types[a.kind];let next;
  if(end){
   const at={x:a.x+end.x-start.x,z:a.z+end.z-start.z,dir:a.dir};
   if(!r.asset){if(edit(r,a,h.turn?angle(a,end):at)&&finish)placePanel();return}
   if(r.asset){const dx=t.size*a.nx/2,dz=t.size*a.nz/2;
    next=a.kind==='quarter'||Land.lot(a)?Realty.plan(s,p,a.kind,{x:at.x-dx,z:at.z-dz},{x:at.x+dx,z:at.z+dz},a.dir):Realty.plan(s,p,a.kind,at,at,a.dir);
   }else if(r.edge){const {a:u,b:v}=r.edge;
    next=G.plan(s,p,a.kind,u===a?at:u,v===a?at:v);
   }else next=G.plan(s,p,a.kind,at);
  }
  const ok=!!next?.stops;
  draft.r=ok?next:r;orient=0;key='';price();
  $('moveNote').textContent=ok||!end?'':next.error+' Ponecháno původní místo.';
  if(finish&&ok)placePanel();
 }
 let networkKey='',revision='',remote=[];
 function network(){
  if(!s.edges.length&&!remote.length&&!s.market.firms.length)return;
  if(revision!==Cesta.rev(s)){revision=Cesta.rev(s);networkKey='';remote=Cesta.firmy(s).flatMap(b=>b.edges.filter(e=>e.remote).map(e=>({...e,nodes:Teleso.osa(b,e),color:Cesta.barva(b)})));$('tracks9').replaceChildren()}
  if(!remote.length)return;
  const v=api.view,k=far()?[v.lat,v.lon,v.d,v.tilt,v.yaw,innerWidth,innerHeight].join('/'):'local';
  if(networkKey===k)return;networkKey=k;const box=$('tracks9');box.replaceChildren();if(!far())return;
  for(const e of remote){let points='';
   for(const p of e.nodes){const [x,y]=pixel(p);points+=x===-9999?'|':`${x},${y} `}
   for(const seg of points.split('|'))if(seg.trim().includes(' ')){
    const path=document.createElementNS(box.namespaceURI,'polyline');path.setAttribute('points',seg);path.style.stroke=e.color;if(e.lane)path.style.strokeDasharray="8 4";box.append(path);
   }
  }
 }
 let mapKey;
 const layer=$("heat17"),toggle=$("demandMap");
 toggle.onclick=()=>{toggle.setAttribute("aria-pressed",toggle.getAttribute("aria-pressed")!=="true");mapKey=null};
 function demandMap(){
  const p=api.local?.place,v=api.view,enabled=toggle.getAttribute("aria-pressed")==="true";
  const k=enabled&&p&&!far()?[p.id,s.month,s.version,v.lat,v.lon,v.d,v.tilt,v.yaw,innerWidth,innerHeight].join(":"):"";
  if(k===mapKey)return;mapKey=k;layer.replaceChildren();$("legend17").hidden=!k;
  if(!k)return;
  const data=Demand.grid(s,p);
  for(const [field,color,dx] of [["home","#76e4ff",-8],["job","#ffcb60",0],["goal","#ff8ebc",8]]){
   const max=Math.max(1,...data.map(a=>a[field]));let path="";
   for(const a of data){if(!a[field])continue;
    const [x,y,z]=project({...a,y:World.height(p,a.x,a.z)+.04});if(z>1||x<0||y<0||x>innerWidth||y>innerHeight)continue;
    const r=Math.max(1,Math.round(6*Math.sqrt(a[field]/max)));
    path+=`M${Math.round(x)+dx-r} ${Math.round(y)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
   }
   const node=document.createElementNS(ghost.namespaceURI,"path");node.setAttribute("d",path);node.setAttribute("fill",color);node.setAttribute("opacity",.96);layer.append(node);
  }
 }
 function paint(){network();demandMap();if(!draft&&!via.length)return;
  if(draft&&(cash!==s.cash||quotedYear!==Economy.year(s)))price();
  const {view:v}=api,id=[v.lat,v.lon,v.d,v.tilt,v.yaw,innerWidth,innerHeight].join('/');if(id===key)return;key=id;
  ghost.replaceChildren();const {r,erase,space}=draft||{},color=draft?.invalid?'#ff4054':erase?'#ff8b67':'#75ffdb';
  function add(tag,attrs){const o=document.createElementNS(ghost.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))o.setAttribute(k,v);ghost.append(o)}
  function line(pts){add('polyline',{points:pts.map(p=>p.slice(0,2).join(',')).join(' '),style:'stroke:'+color})}
  function mark([x,y],d){add('circle',{cx:x,cy:y,r:10,fill:color,stroke:'#053048','stroke-width':3});if(d!=null)arrow(x,y,d*Math.PI/4+v.yaw)}
  function arrow(x,y,angle){add('path',{d:'M-10 26V-22H-17L0-44 17-22H10V26Z',transform:`translate(${x} ${y}) rotate(${angle*180/Math.PI}) scale(${far()?.62:1})`,fill:color,stroke:'#052239','stroke-width':2})}
  if(!far()&&api.local&&!erase&&!space&&!r?.asset&&!r?.link){
   for(const a of new Set([...(r?.stops||[]),r?.edge?.a,r?.edge?.b]))if(a?.pid===api.local.place.id){
    const area=Demand.area(s,a),ring=[];
    for(let i=0;i<64;i++){const u=i*Math.PI/32,x=a.x+area.r*Math.cos(u),z=a.z+area.r*Math.sin(u);
     ring.push(project({x,z,y:World.height(api.local.place,x,z)+.018}).slice(0,2).join(","))}
    const ink=area.home?"#59ffdb":"#ffc25b";
    add("polygon",{points:ring.join(" "),fill:ink,"fill-opacity":.15,stroke:ink,"stroke-width":2,"stroke-dasharray":"8 4"});
   }
  }
  if(r?.link?.km){if(far())line(via.map(pixel));else if(api.local?.place){const pts=Telecom.endpoints({assets:[...s.assets,...r.added]},r.link).map(project);line(pts);pts.forEach(pt=>mark(pt))}}
  if(far()){
   const edges=erase?.remote?[erase]:r?.edges||[];if(edges.length)line(edges.flatMap(e=>e.nodes.map(pixel)));
   for(const p of via){const a=r?.stops[orient];mark(pixel(p),a&&p.id===a.pid?a.dir:undefined);
    if(p.id)document.querySelector(`[data-city="${p.id}"]`)?.classList.add('routePin');
   }
  }else if(api.local?.place){const e=erase||r?.edge;if(e?.points&&!e.remote&&e.pid===api.local.place.id)line(e.points.map(project));
   if(r?.asset&&r.asset.pid===api.local.place.id){const a=r.asset,d=Realty.types[a.kind].size;
    for(const u of Realty.plots(a)){
     const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>project({x:u.x+i*d*.44,y:u.y,z:u.z+j*d*.44}).slice(0,2).join(","));
     add("polygon",{points:corners.join(" "),fill:color,"fill-opacity":.46,stroke:"white","stroke-width":1.5});
     if(a.kind==="quarter")for(const [i,j] of [[1,0],[0,1]])line([-1,1].map(n=>project({x:u.x+d*.5*(i+j*n),z:u.z+d*.5*(j+i*n),y:u.y})));
    }
    const [x,y]=project(a),[u,w]=project(G.exit(a,.2));arrow(x,y,Math.atan2(u-x,y-w));
   }
   for(const orig of space?[space]:erase&&!erase.points?[erase]:r?.stops||[]){const a=orig===r?.stops[orient]&&draft.invalid?draft.invalid:orig;if(a.pid!==api.local.place.id)continue;
    if(!erase&&!space){const [cx,cy]=project(tip25(a));add('circle',{class:'grip25',cx,cy,r:10,fill:'#ffce54',stroke:'#182f40','stroke-width':3});
     const v=Napojeni.front(a),u=a.access;if(u)line([a,v,{...u,y:World.height(G.place(a.pid),u.x,u.z)+.018}].map(project));
     if(a.kind==='rail')for(const dz of [-.028,.028])line([-.18,.27].map(d=>project(G.exit({...G.exit({...a,dir:a.dir??a.suggested??0},d),dir:(a.dir??a.suggested??0)+2},dz))));
    }
    const [x,y]=project(a),dir=a.dir??a.suggested??0,length=a.kind==='air'?.34:a.kind==='rail'?.17:.12,width=a.kind==='air'?.07:.05;
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>project(G.exit({...G.exit({...a,dir},length*u),dir:dir+2},width*w)).slice(0,2).join(','));
    add('polygon',{points:corners.join(' '),fill:color,'fill-opacity':.53,stroke:'#e8ffff','stroke-width':2});mark([x,y]);if(!erase&&!space){const [u,v]=project(G.exit({...a,dir:a.dir??a.suggested??0},.2));arrow(x,y,Math.atan2(u-x,y-v))}
   }
  }
 }
 return {property:()=>!!(draft?.r.asset||draft?.r.link),show,clear,drawn,cancel,city,rotate,paint,handle,shift,erase,mapTap,far,pending:()=>!!draft||via.length>0};
};
