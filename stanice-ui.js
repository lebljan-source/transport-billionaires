'use strict';
globalThis.makeStanice=function(api,project,money,actions){
 const s=api.game,G=Transport,S=Stanice,d=document.createElement('dialog');
 d.id='stanice38';d.setAttribute('aria-label','Stanice');document.body.append(d);
 const add=(p,k,text,cls)=>{const e=document.createElement(k);e.textContent=text;if(cls)e.className=cls;p.append(e);return e};
 const button=(p,id,text,fn)=>{const e=add(p,'button',text);e.id=id;e.onclick=fn;return e};
 const row=()=>add(d,'div','','radek38');
 function head(title){d.replaceChildren();const h=row();add(h,'strong',title);button(h,'zavri38','Zavřít',()=>d.close());if(!d.open)d.showModal();d.scrollTop=0}
 const names={road:'autobusů',rail:'vlaků',sea:'lodí',air:'letadel'};
 const units=(a,n)=>a.tramStop?'tramvají':n<=4?({road:'autobusy',air:'letadla',sea:'lodě'}[a.kind]||names[a.kind]):names[a.kind];
 const work={road:'stání a rampy',rail:'koleje a nástupiště',sea:'mola',air:'dráha a terminál'};
 function show(owner,a,delta=0){
  const t=S.card(owner,a),own=owner===s,unit=units(a,t.capacity),p=G.place(a.pid);
  d.dataset.stop=a.id;head(p.name+' · '+Napojeni.name(owner,a));
  add(d,'small',t.kind+' · '+(own?'Vlastní stanice':'Majitel: '+owner.holding.name+' · pouze čtení'));
  const panel=add(d,'div','','kap38');
  add(panel,'b','Stupeň '+t.level+' ze 3 · '+work[a.kind]);
  add(panel,'div',`Pojme ${t.capacity} ${unit}, nyní jich sem jezdí ${t.lines.length}.`);
  const marks=t.lines.map(l=>Obsluha.grade(owner,a.id,l.cargo).score);
  add(panel,'div',`Známka: ${marks.length?Math.min(...marks)+'/100':'bez spojů'} · ${a.kind==='road'?'Spoje':'Odbavení ve městě'}: ${+t.used.toFixed(2)} / ${t.capacity}`);
  if(t.over)add(panel,'strong',t.offer?'Přetíženo · zvětši stanici':'Přetíženo · uber spoje','pretizeno38');
  if(own&&delta){
   const q=S.preview(s,a,delta);
   if(q.error)add(d,'p',q.error,'pretizeno38');else{
    add(d,'p',`Stupeň ${q.next} · pojme ${q.capacity} ${units(a,q.capacity)} · ${q.cost>0?'zaplatíš':'vrátíme'} ${money(Math.abs(q.cost))}`);
    const pay=button(d,'potvrd38',delta>0?'Potvrdit zvětšení':'Potvrdit zmenšení',()=>{
     const r=S.resize(s,a,delta);if(r.error)return add(d,'p',r.error);show(s,r.stop);
    });pay.className='primary';
    if(q.cost>0&&!Holding.allowed(s,'transit',q.cost)){pay.disabled=true;add(d,'p','Chybí peníze.')}
   }
   button(d,'zrus38','Zrušit',()=>show(s,a));return;
  }
  if(a.yard)add(panel,"div",Zazemi.names[a.kind]+" · odstaveno: "+owner.depot.filter(l=>l.park.id===a.id&&!l.transfer).length);
  if(own){
   button(row(),"yardStation39",a.yard?Zazemi.names[a.kind]+" · Vozový park":"Postavit: "+Zazemi.names[a.kind]+" zdarma",()=>{d.close();if(a.yard)Park39.fleet(a.kind);else{a.yard=true;G.settle(s);Park39.shop(a.kind,null,a.id)}});
   const r=row();button(r,'plus38','Zvětšit',()=>show(s,a,1)).disabled=t.level===3||!!a.idle;
   r.firstChild.className='primary';button(r,'minus38','Zmenšit',()=>show(s,a,-1)).disabled=t.level===1||!!a.idle;
   const act=(id,text,fn)=>button(d,id,text,()=>{d.close();fn(a)});
   if(!a.idle){act('spoj38','Vypravit linku',actions.dispatch);act('presun38','Přemístit a otočit',actions.move)}
   button(d,'jmeno38','Přejmenovat',()=>{
    head('Přejmenovat stanici');const input=add(d,'input','');input.value=a.label38||Napojeni.name(s,a);input.maxLength=36;input.focus();input.select();
    button(d,'uloz38','Uložit název',()=>{const r=S.rename(s,a,input.value);if(r.error)return add(d,'p',r.error);show(s,r.stop)});
   });
   act('prodej38','Prodat nebo zbourat',actions.sell);
  }
  button(d,'misto38','Ukázat na mapě',()=>{d.close();api.fly({...World.offset(p,a.x,a.z),city:p},1.7)});
  add(d,'h3','Linky · '+t.lines.length);
  for(const l of t.lines)add(d,'div',`${l.id} · ${G.fleet[l.vehicle][0]} · ${Linky.ids(l).map(i=>G.place(G.stop(owner,i).pid).name).join(' → ')}`);
 }
 function point(a){
  if(api.view.d<=11){const [x,y,z]=project(a);return z<=1?[x,y]:null}
  const n=api.axes(World.offset(G.place(a.pid),a.x,a.z)).up;
  if(n.dot(api.camera.position)<=World.R)return null;
  n.multiplyScalar(World.R).project(api.camera);return n.z<=1?[(1+n.x)*innerWidth/2,(1-n.y)*innerHeight/2]:null;
 }
 function tap(e){
  const list=S.hits(s,api.view.d,api.local?.place?.id,point,e.clientX,e.clientY);
  // Zblízka bývá střecha nebo molo daleko od středu na zemi.
  if(api.view.d<=11&&api.local){
   const ray=new THREE.Raycaster(),roots=[];
   ray.setFromCamera({x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight},api.local.camera);
   api.local.scene.traverse(o=>{if(o.userData.yard39||o.userData.stop38)roots.push(o)});
   const data=ray.intersectObjects(roots,true)[0]?.object.parent.userData;
   if(data?.yard39){const {owner,id}=data.yard39,a=G.stop(owner,id);if(a){if(owner===s)Park39.fleet(a.kind);else show(owner,a);return true}}
   const hit=!list.length&&data?.stop38;
   if(hit){const a=G.stop(hit.owner,hit.id);if(a)list.push({owner:hit.owner,a})}
  }
  if(!list.length)return false;
  if(list.length===1){const {owner,a}=list[0];actions.pick(owner,a,show);return true}
  head('Vyber stanici');delete d.dataset.stop;
  for(const {owner,a} of list){const own=owner===s;
   button(d,own?'vyber38-'+a.id:`cizi38-${owner.market.bot}-${a.id}`,`${G.place(a.pid).name} · ${Napojeni.name(owner,a)} · ${own?'moje':owner.holding.name}`,()=>{d.close();actions.pick(owner,a,show)});
  }return true;
 }
 // Mimo detail nezávisíme na výběru několika viditelných jmen měst.
 const pins=add(document.body,'div','');pins.id='body38';let last='';
 function draw(enabled){
  const far=enabled&&api.view.d>11;
  if(!far){if(last){pins.replaceChildren();last=''}return}
  const key=[innerWidth,innerHeight,Cesta.rev(s),...api.camera.matrixWorld.elements].join(':');if(key===last)return;last=key;
  let i=0;const cells=new Set();
  for(const owner of [s,...Market.others(s)])for(const a of owner.stops){
   const xy=point(a);if(!xy)continue;const [x,y]=xy;if(x<0||x>innerWidth||y<0||y>innerHeight)continue;
   const cell=Math.floor(x/16)+':'+Math.floor(y/16);if(cells.has(cell))continue;cells.add(cell);
   const el=pins.children[i++]||add(pins,'span','');el.style.transform=`translate(${x-7}px,${y-7}px)`;el.style.background=owner===s?'#70f1ce':'#fbb05c';
  }
  while(pins.children.length>i)pins.lastChild.remove();
 }
 function warning(l,p){for(const id of Linky.ids(l)){
  const a=G.stop(s,id),t=S.card(s,a);if(!t.over)continue;
  const text='Přetíženo · '+G.place(a.pid).name+' · '+Napojeni.name(s,a);
  if(t.offer)button(p,'uleva38-'+l.id+'-'+id,text+' · Zvětšit',()=>show(s,a,1));else add(p,'b',text+' · uber spoje','pretizeno38');
 }}
 d.onclose=()=>{if(!d.open)actions.refresh()};
 return {show,draw,tap,warning,open:()=>d.open};
};
