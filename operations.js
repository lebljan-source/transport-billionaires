'use strict';
globalThis.makeOperations=function(api,canvas){
 const G=Transport,s=api.game,$=id=>document.getElementById(id),money=v=>v.toLocaleString('cs-CZ')+' Kč',km=v=>v.toLocaleString('cs-CZ',{maximumFractionDigits:2})+' km';
 const ray=new THREE.Raycaster(),svg=$('guide').firstElementChild,dialog=$('dispatch');
 const tools={road:'Silnice',rail:'Koleje',busStop:'Zastávka',station:'Nádraží',sea:'Přístav',air:'Letiště',erase:'Bourat',done:'Hotovo'};
 const kind=()=>({busStop:'road',station:'rail'}[tool]||tool),drag=()=>['road','rail'].includes(tool),active=()=>!$('builder').hidden;
 let tool='road',gesture=null,preferred=[],speed=1,paused=false,tagKey='',lastStat=-1;
 function hint(t){$('hint').textContent=t}
 function cancel(){gesture=null;svg.removeAttribute('points')}
 function choose(k){cancel();if(k==='done')return toggle(false);tool=k;
  for(const b of $('tools').children)b.classList.toggle('active',b.id===k);
  hint(drag()?'Táhni ze souše na souš. Na koncích vzniknou stanice. Potom otevři Linky.':tool==='erase'?'Klikni na úsek nebo volnou stanici. Peníze se nevrací.':(tool==='sea'?'Klikni do řeky nebo na pobřeží v docích.':'Klikni na volnou plochu.')+' Cena '+money(G.stopTypes[kind()][1]));
 }
 for(const [id,title] of Object.entries(tools)){const b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=()=>choose(id);$('tools').append(b)}
 function toggle(open){cancel();$('builder').hidden=!open;document.body.classList.toggle('construction',open);$('build').textContent=open?'× Zavřít':'＋ Stavět';if(open){if(!api.local?.place||api.view.d>10)api.fly(World.get('Praha'));choose(tool)}}
 $('build').onclick=()=>toggle(!active());$('pause').onclick=()=>{$('pause').textContent=(paused=!paused)?'▶':'Ⅱ'};
 $('pace').onclick=()=>{$('pace').textContent=(speed=speed===1?3:speed===3?8:speed===8?32:1)+'×'};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))toggle(false)});
 function pick(e){const l=api.local;if(!l?.place||api.view.d>11||!api.stable)return null;
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},l.camera);
  return ray.intersectObject(l.ground,false)[0]?.point;
 }
 function project(a){const v=new THREE.Vector3(a.x,a.y,a.z).project(api.local.camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,v.z]}
 function describe(r){if(r.error)return r.error;const e=r.edge;return [e&&km(e.km),e?.bridge&&'most '+km(e.bridge),e?.tunnel&&'tunel '+km(e.tunnel),money(r.cost)].filter(Boolean).join(' · ')}
 // Keep the camera's pointer map alive, but consume single-finger moves while laying track.
 const down=canvas.onpointerdown,move=canvas.onpointermove,up=canvas.onpointerup,held=new Set();
 canvas.onpointerdown=e=>{const a=active()&&e.button===0&&!e.shiftKey;const start=a&&pick(e);down(e);held.add(e.pointerId);
  if(held.size>1||!a)return cancel();if(!start)return hint('Přibliž město či průmysl a počkej, až se pohled zastaví.');
  gesture={start,p:api.local.place,id:e.pointerId};
 };
 canvas.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return move(e);if(!drag())return;
  const end=pick(e);if(!end)return cancel();const {p,start}=gesture,r=G.plan(s,p,kind(),start,end);hint(describe(r));
  svg.style.stroke=r.error?'#ff8a64':'var(--mint)';svg.setAttribute('points',(r.edge?.points||[start,end]).map(q=>project(q).slice(0,2).join(',')).join(' '));
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  held.delete(e.pointerId);up(e);if(!gesture||gesture.id!==e.pointerId)return;
  const {p,start}=gesture;cancel();if(e.type!=='pointerup'||p!==api.local?.place)return;const q=pick(e);if(!q)return;
  if(tool==='erase'){const err=G.remove(s,G.hit(s,p,q));hint(err||'Zbouráno.');preferred=[];return}
  const r=G.build(s,p,kind(),start,drag()?q:undefined);if(r.error)return hint(r.error);
  if(r.edge)preferred=[r.edge.a,r.edge.b];else{const b=r.stops[0],a=s.stops.filter(x=>x.kind===b.kind&&x!==b).at(-1);preferred=[a?.id||b.id,b.id]}
  hint(describe(r)+' · '+(preferred[0]===preferred[1]?'Přidej druhou stanici.':'Otevři Linky a vyprav vůz.'));
 };
 const name=a=>`${G.place(a.pid).name} · ${G.stopTypes[a.kind][0]} ${a.id}`;
 function fill(id,items,sel){const box=$(id);box.replaceChildren();for(const [v,t] of items)box.add(new Option(t,v,false,String(v)===String(sel)))}
 const from=()=>G.stop(s,+$('from').value),to=()=>G.stop(s,+$('to').value),vehicle=()=>$('vehicle').value,cargo=()=>$('cargo').value;
 function destinations(){const a=from();fill('to',s.stops.filter(b=>b!==a&&a?.kind===b.kind).map(b=>[b.id,name(b)]),preferred[1]);vehicles()}
 function vehicles(){const a=from(),b=to(),available=Object.keys(G.fleet).filter(k=>G.options(a,b,k).length&&Economy.allowed(s,k,a,b));
  const best=available.find(k=>G.options(a,b,k).some(c=>G.recipes[c]||G.products.includes(c)));
  fill('vehicle',available.map(k=>[k,G.fleet[k][0]]),best||(available.includes('train')?'train':available[0]));goods()}
 function goods(){const opts=G.options(from(),to(),vehicle());fill('cargo',opts.map(c=>[c,c]),opts.at(-1)===G.mail?G.people:opts.at(-1));quote()}
 function quote(){const r=G.route(s,from(),to()),v=G.fleet[vehicle()],cost=(v?.[4]||0)+(r.fee||0);
  $('quote').textContent=r.error||(v?`${km(r.km)} · ${v[2]} km/h · kapacita ${v[3]} · provoz ${money(Economy.running(s,{born:s.month,vehicle:vehicle()}))}/měs.${r.fee?' · včetně spojení za '+money(r.fee):''}`:'Není vhodný vůz.');
  $('startLine').disabled=!!r.error||!v||cost>s.cash;$('startLine').textContent=cost>s.cash?'Chybí peníze':v?'Vypravit za '+money(cost):'Nejdřív postav dvě stanice';
 }
 $('from').onchange=destinations;$('to').onchange=vehicles;$('vehicle').onchange=goods;
 function roster(){const box=$('roster');box.replaceChildren();for(const l of [...s.lines].reverse()){
  const a=G.stop(s,l.a),b=G.stop(s,l.b),row=document.createElement('article');box.append(row);
  const title=document.createElement('b'),info=document.createElement('div'),buttons=document.createElement('div');buttons.className='row';
  title.textContent=`${G.fleet[l.vehicle][0]} ${l.id} · ${name(a)} → ${name(b)}`;info.id='stat'+l.id;row.append(title,info,buttons);
  for(const [t,fn] of [['Ukázat',()=>{dialog.close();api.fly(G.place(a.pid))}],['Zrušit linku',()=>{G.remove(s,l);roster();quote()}]]){const el=document.createElement('button');el.textContent=t;el.onclick=fn;if(t.startsWith('Z'))el.className='cancel';buttons.append(el)}
  const renew=document.createElement('button');renew.id='renew'+l.id;renew.textContent='Obnovit · '+money(G.fleet[l.vehicle][4]);renew.disabled=!Economy.age(s,l)||s.cash<G.fleet[l.vehicle][4];renew.onclick=()=>{Economy.renew(s,l);roster();quote()};buttons.append(renew);
 }stats()}
 function stats(){for(const l of s.lines){const freight=![G.people,G.mail].includes(l.cargo),back=freight&&l.dir<0;
  const desc=l.wait?'ve stanici':back?'návrat':!l.load?'prázdný vůz':'na cestě';
  $('stat'+l.id).textContent=`${l.cargo} ${l.load}/${l.capacity} · ${desc} · +${money(l.income)} · stáří ${Economy.age(s,l)} z ${Economy.life(l.vehicle)} let · provoz ${money(Economy.running(s,l))}/měs.`+(freight?' · sklad: '+Math.floor(G.stock(s,G.stop(s,l.a),l.cargo))+(G.products.includes(l.cargo)&&!l.load&&!back?' (dovez surovinu)':''):'');
 }}
 $('lines').onclick=()=>{toggle(false);fill('from',s.stops.map(a=>[a.id,name(a)]),preferred[0]);destinations();roster();dialog.showModal()};$('closeLines').onclick=()=>dialog.close();
 $('startLine').onclick=()=>{const l=G.launch(s,vehicle(),from().id,to().id,cargo());if(l.error){$('quote').textContent=l.error;return}dialog.close()};
 let prevCash,prevReceipt;
 function step(dt){if(!paused&&!$('office').open&&!dialog.open)G.step(s,dt*speed);if(prevCash!==s.cash){prevCash=s.cash;$('cash').textContent=money(s.cash)}
  const r=s.last;$('receipt').hidden=s.month>=Economy.END||!r||s.time-r.time>3*speed;if(r&&r!==prevReceipt&&!$('receipt').hidden){prevReceipt=r;const text=(s.income===r.value?'První tržba! ':'')+`+${money(r.value)} · ${r.cargo} × ${r.n}`;if($('receipt').textContent!==text)$('receipt').textContent=text}
  if(dialog.open&&s.time-lastStat>.3){lastStat=s.time;stats();quote()}
 }
 function labels(){const p=api.local?.place,key=active()&&p&&api.view.d<11?p.id+'-'+s.version:'';
  if(key!==tagKey){tagKey=key;$('tags').replaceChildren();if(key)for(const a of s.stops.filter(a=>a.pid===p.id)){const tag=document.createElement('span');tag.textContent=G.stopTypes[a.kind][0]+' '+a.id;tag.stop=a;$('tags').append(tag)}}
  for(const tag of $('tags').children){const [x,y,z]=project(tag.stop);tag.hidden=z>1||y<110||y>innerHeight-110;tag.style.left=x+'px';tag.style.top=y-23+'px'}
 }
 return {step,labels,get paused(){return paused},road(){toggle(true);choose('road')},dispatch(e){preferred=[e.a,e.b];$('lines').click()},
  reset(){toggle(false);preferred=[];lastStat=-1;speed=1;paused=false;$('pace').textContent='1×';$('pause').textContent='Ⅱ'}};
};
