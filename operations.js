'use strict';
globalThis.makeOperations=function(api,canvas){
 const G=Transport,s=api.game,$=id=>document.getElementById(id),money=v=>Ceny.castka(v,Economy.year(s)),km=v=>v.toLocaleString('cs-CZ',{maximumFractionDigits:2})+' km';
 const ray=new THREE.Raycaster(),svg=$('guide').firstElementChild,dialog=$('dispatch');
 const tools={road:'Silnice',rail:'Koleje',fast:'Rychlotrať',busStop:'Zastávka',station:'Nádraží',sea:'Přístav',air:'Letiště',erase:'Bourat',done:'Hotovo'};
 const kind=()=>({busStop:'road',station:'rail'}[tool]||tool),wire=()=>Object.hasOwn(Telecom.wires,tool),drag=()=>wire()||['road','rail'].includes(tool),active=()=>!$('builder').hidden;
 let tool='road',gesture=null,preferred=[],speed=1,paused=false,tagKey='',lastStat=-1;
 function hint(t){$('hint').textContent=t}
 function cancel(){if(gesture?.handle)planner.shift(gesture.handle,gesture.start,null);gesture=null;svg.removeAttribute('points')}
 const R=Realty,prop=()=>R.types[tool],buttons={},tabs=$("sectors");let group=0,lastOffer="";
 const branch=()=>$('branch').value,visible=k=>!branch()||branch()===k;
 for(const k of Holding.keys)$('branch').add(new Option(Holding.branches[k][0],k));
 const first=()=>({estate:'house',tel:planner.far()?'phone':'exchange',agro:'dairy'}[branch()]||'road');
 $('branch').onchange=()=>{const open=active();toggle(false);tool=first();lastOffer=toolbar='';$('lines').hidden=$('learn').hidden=!visible('transit');if(open)toggle(true)};
 function offer(){const p=api.local?.place,year=Economy.year(s),key=p?.id+":"+year+":"+group;
  if(key===lastOffer)return;lastOffer=key;
  for(const [k,t] of Object.entries(Telecom.wires)){const b=$(k);b.hidden=group!==5;b.disabled=year<t[1];b.textContent=t[0]+(b.disabled?' · '+t[1]:'')}
  for(const b of tabs.children)b.hidden=![!branch()||branch()==='transit',visible('estate'),visible('estate')||visible('agro'),visible('estate'),visible('estate'),visible('tel')][+b.dataset.group];
  for(const [k,b] of Object.entries(buttons)){const t=R.types[k],from=R.since(k,p?.pop?p:null);b.hidden=group!==t.group||!visible(Holding.owner({kind:k}))||planner.far()&&group===5;b.disabled=year<from;b.textContent=t.name+(b.disabled?" · "+from:"");b.title=k==='parcel'?'Klepni na parcelu nebo zapni Kreslit a táhni.':money(t.price)+" + pozemek · "+t.months+" měs."}
 }
 function choose(k){cancel();planner.clear();if(k==='done')return toggle(false);tool=k;setMode('build');group=wire()?5:prop()?.group||0;offer();
  for(const b of tabs.children)b.setAttribute("aria-pressed",Number(b.dataset.group)===group);
  for(const id in tools)$(id).classList.toggle("outside",!!group);
  for(const [id,b] of Object.entries(buttons))b.classList.toggle("active",id===k);
  for(const id in Telecom.wires)$(id).classList.toggle('active',id===k);
  if(wire())return hint(planner.far()?'Vyber dvě města na mapě nebo lupou. Ústředny doplníme.':'Klepni na dva body nebo zapni Kreslit. Nová ústředna vznikne na volné souši.');
  if(k==='parcel')return hint('Klepni pro 4 ha nebo zapni Kreslit a táhni. Správa: Firma → Reality → Pozemky.');
  if(group===5)return hint(k==='exchange'?'Ústředna má vlastní napájení. Propoj ji vedením.':'Potřebuje elektrárnu i rozvody do 1,8 km. Na vlastní půdě ušetříš.');
  if(group)return hint(planner.far()?"Přibliž město a vyber pozemek.":(k==="quarter"?"Vyber dva rohy nebo zapni Kreslit. 300–900 m. Ulice a rodinné domy za ":"Klepni na souš. ")+money(prop().price)+(k==="quarter"?" za parcelu":"")+" + pozemek");
  for(const b of $('tools').children)b.classList.toggle('active',b.id===k);
  hint(planner.far()&&tool!=='erase'?'Vyber dvě města. Na plánku táhni středem nebo otáčej za žlutý bod. Potvrď cenu včetně příjezdu.':drag()?'Klepni na začátek a konec. Pro tah zapni Kreslit.':tool==='erase'?'Klikni na úsek nebo volnou stanici. Peníze se nevrací.':(tool==="sea"?"Molo miř do vody. ":"")+"Klepni na volné místo nebo na svou stanici pro přestavbu. Zastávka do 610 m vytvoří uzel.");
 }
 for(const [id,title] of Object.entries(tools)){const b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=()=>choose(id);$('tools').append(b)}
 for(const t of Object.values(R.types)){const b=document.createElement("button");b.id="lot-"+t.key;b.onclick=()=>choose(t.key);buttons[t.key]=b;$("tools").append(b)}
 for(const k in Telecom.wires){const b=document.createElement('button');b.id=k;b.onclick=()=>choose(k);$('tools').append(b)}
 R.groups.forEach((name,i)=>{const b=document.createElement("button");b.textContent=name;b.dataset.group=i;b.id="sector"+i;b.onclick=()=>choose(i===5&&planner.far()?'phone':i?Object.values(R.types).find(t=>t.group===i&&visible(Holding.owner({kind:t.key}))).key:"road");tabs.append(b)});
 function toggle(open){cancel();resetPoint();canvas.style.cursor='';if($('builder').classList.contains('folded'))$('fold').click();planner.clear();$('builder').hidden=!open;document.body.classList.toggle('construction',open);$('build').textContent=open?'× Zavřít':'＋ Stavět';if(open)choose(planner.far()&&!wire()&&!['rail','road','erase'].includes(tool)?first():tool)}
 $('build').onclick=()=>toggle(!active());$('pause').onclick=()=>{$('pause').textContent=(paused=!paused)?'▶':'Ⅱ'};
 $('pace').onclick=()=>{$('pace').textContent=(speed=speed===1?3:speed===3?8:speed===8?32:1)+'×'};
 let historyKey='';
 function refreshHistory(){
  if(!active())return;
  const key=G.revision(s)+':'+s.month+':'+s.cash+':'+innerWidth;
  if(key===historyKey)return;historyKey=key;
  const back=G.preview(s),again=G.preview(s,true);
  for(const [id,title,r,sign] of [['undo','Zpět',back,'+'],['redo','Znovu',again,'−']]){
   const b=$(id);b.disabled=!!r.error;
   const detail=r.error?'':` · ${r.name} · ${r.cost?sign:''}${money(r.cost)}`;
   b.textContent=title+(innerWidth<941?'':detail);b.setAttribute('aria-label',title+detail);
   b.title=r.error||`${r.city} · ${id==='undo'?'Ctrl/Cmd+Z':'Ctrl/Cmd+Shift+Z'}`;
  }
  $('why').textContent=back.reason?(back.error?'':'Přeskočeno: ')+back.reason:again.reason||'';
 }
 function restore(redo){
  planner.clear();cancel();resetPoint();const r=redo?G.redo(s):G.undo(s);
  if(r.error)return hint(r.error);
  preferred=[];refreshHistory();
  hint(`${r.city} · ${r.name} · `+(r.cost?(redo?'Zaplaceno ':'Vráceno ')+money(r.cost):redo?'Zbouráno zdarma.':'Obnoveno zdarma.'));
 }
 $('undo').onclick=()=>restore(false);$('redo').onclick=()=>restore(true);
 function abort(){up({pointerId:gesture.id});resetPoint();hint('Tah zrušen bez placení.')}
 addEventListener('keydown',e=>{
  if(!active()||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
  if(e.key==='Escape'){if(gesture)abort();else if(anchor)choose(tool);else if(planner.pending())planner.cancel();else toggle(false)}
  if(e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey)planner.rotate();
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='z'){
   e.preventDefault();if(!e.repeat)restore(e.shiftKey);
  }
 });
 // A second mouse button during a drag is not another pointerdown in Chrome.
 canvas.addEventListener('mousedown',e=>{if(gesture&&e.button===2){e.preventDefault();abort()}});
 canvas.addEventListener('contextmenu',()=>{if(gesture)abort()});
 function pick(e){const l=api.local;if(!l?.place||api.view.d>11||!api.stable)return null;
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},l.camera);
  return ray.intersectObject(l.ground,false)[0]?.point;
 }
 function project(a){const v=new THREE.Vector3(a.x,a.y,a.z).project(api.local.camera);return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2,v.z]}
 function describe(r){if(r.error)return r.error;const e=r.edge;return [e&&km(e.km),e?.bridge&&'most '+km(e.bridge),e?.tunnel&&'tunel '+km(e.tunnel),money(r.cost)].filter(Boolean).join(' · ')}
 let mode='build',anchor=null;
 const pathTool=()=>drag()||tool==='quarter'||tool==='parcel';
 function resetPoint(){anchor=null;$('origin12').removeAttribute('cx')}
 function setMode(next){
  mode=next;cancel();resetPoint();
  for(const name of ['build','pan','draw'])$(name+'Mode').setAttribute('aria-pressed',mode===name);
  $('drawMode').hidden=planner.far()||!pathTool();
  canvas.style.cursor=mode==='pan'?'grab':'';
 }
 $('panMode').onclick=()=>{setMode('pan');hint('Posun mapy · stavění je vypnuté.')};
 $('buildMode').onclick=()=>choose(tool);
 $('drawMode').onclick=()=>{if(mode==='draw')return choose(tool);setMode('draw');hint('Kreslení · táhni mezi dvěma body. Dva prsty ovládají mapu.')};
 $('fold').onclick=()=>{const folded=$('builder').classList.toggle('folded');$('fold').textContent=folded?'Rozbalit':'Sbalit';$('fold').setAttribute('aria-expanded',!folded)};
 function begin(e){
  if(!active()||mode==='pan')return;
  if(planner.far())return prop()?null:'tap';
  const start=pick(e);if(!start)return;
  if(planner.drawn()){const handle=planner.handle(e);if(!handle)return;gesture={start,handle,id:e.pointerId};return 'draw'}
  gesture={start,p:api.local.place,id:e.pointerId};
  return mode==='draw'&&pathTool()?'draw':'tap';
 }
 function draw(e){
  if(!gesture)return;
  if(gesture.handle)return planner.shift(gesture.handle,gesture.start,pick(e));
  if(tool==='quarter'||tool==='parcel'){
   const end=pick(e);if(!end)return;const {start,p}=gesture,r=R.plan(s,p,tool,start,end);
   hint(r.error||(tool==='parcel'?Land.area(r.asset)+" m² · ":R.units(r.asset)+" domů · ")+money(r.cost));svg.style.stroke=r.error?"#ff8a64":"var(--mint)";
   svg.setAttribute("points",[start,{...start,x:end.x,y:start.y,z:start.z},end,{x:start.x,y:end.y,z:end.z},start].map(u=>project(u).slice(0,2).join(",")).join(" "));return
  }if(!drag())return;
  const end=pick(e);if(!end)return cancel();const {p,start}=gesture,r=wire()?Telecom.plan(s,tool,[p],start,end):G.plan(s,p,kind(),start,end);hint(wire()?r.error||money(r.cost):describe(r));
  svg.style.stroke=r.error?'#ff8a64':'var(--mint)';svg.setAttribute('points',(r.edge?.points||[start,end]).map(q=>project(q).slice(0,2).join(',')).join(' '));
 };
 function end(e,tap){
  const touch=e.pointerType!=='mouse';
  if(planner.far())return planner.mapTap(e,tool);
  if(!gesture)return;
  if(gesture.handle){if(!tap)planner.shift(gesture.handle,gesture.start,pick(e),true);gesture=null;return}
  const {p,start}=gesture;cancel();const q=pick(e);if(!q||p!==api.local?.place)return;
  let first=start;
  if(tool==='parcel'&&tap)first=q;
  if(pathTool()&&tap&&tool!=='parcel'){
   if(anchor?.p!==p){anchor={p,q,touch};hint(tool==='quarter'?'Klepni na protější roh.':'Začátek vybrán · klepni na konec úseku.');return}
   first=anchor.q;
  }
  if(tool==='erase')return planner.erase(G.hit(s,p,q),touch);
  if(!prop()&&!wire()&&!drag()){
   const old=G.hit(s,p,first);if(old&&!old.points&&old.kind===kind()){
    const r=Poloha.rebuild(s,old);return planner.show(r.stops?r:{move:old,stops:[{...old}],cost:0,error:r.error,repairDraft:true},{touch:true});
   }
   if(kind()!=="sea"){const near=Napojeni.streets(s,p,first)[0];if(near)first={x:first.x,z:first.z,dir:near.dir}}
  }
  const r=wire()?Telecom.plan(s,tool,[p],first,q):prop()?R.plan(s,p,tool,first,q):G.plan(s,p,kind(),first,drag()?q:undefined);
  const confirm=touch||!tap||!!anchor?.touch;
  if(r.stops)resetPoint();
  planner.show(r,{touch:confirm});
 }
 const up=mapGestures(canvas,api,{begin,draw,end,stop:cancel});
 const planner=makePlanner(api,project,hint,(r,msg)=>{
  if(!r){preferred=[];refreshHistory();return hint(msg)}
  if(r.link||r.asset&&Telecom.node(r.asset)){refreshHistory();$('coverage').setAttribute('aria-pressed','true');return hint('Hotovo · Firma → Sítě · '+Telecom.stats(s).subs.toLocaleString('cs-CZ')+' předplatitelů')}
  if(r.asset){refreshHistory();if(Land.lot(r.asset))return hint('Pozemek koupen · Firma → Reality → Pozemky');return hint(R.types[r.asset.kind].name+" · stavba potrvá "+R.types[r.asset.kind].months+" měs. · Firma → Reality")}
  if(r.edge)preferred=[r.edge.a,r.edges?.at(-1).b||r.edge.b];else{const b=r.stops.at(-1),a=s.stops.filter(x=>x.kind===b.kind&&x!==b).at(-1);preferred=[a?.id||b.id,b.id]}
  refreshHistory();hint(describe(r)+' · '+(preferred[0]===preferred[1]?'Přidej druhou stanici.':'Otevři Linky a vyprav vůz.'));
 });
 const name=a=>`${G.place(a.pid).name} · ${Napojeni.name(s,a)}`;
 function fill(id,items,sel){const box=$(id);box.replaceChildren();for(const [v,t] of items)box.add(new Option(t,v,false,String(v)===String(sel)))}
 const from=()=>G.stop(s,+$('from').value),to=()=>G.stop(s,+$('to').value),vehicle=()=>$('vehicle').value,cargo=()=>$('cargo').value||$('cargo').querySelector('option:not([data-mix])')?.value||'';
 function destinations(){const a=from();fill('to',s.stops.filter(b=>b!==a&&a?.kind===b.kind).map(b=>[b.id,name(b)]),preferred[1]);vehicles()}
 function types(a,b,r,cargo,old){
  const all=Sizes.offer(s,a,b,r,cargo,old),available=all.filter(k=>Economy.allowed(s,k,a,b));
  const best=available.find(k=>G.options(a,b,k,s).some(c=>G.recipes[c]||G.products.includes(c)));
  fill('vehicle',all.map(k=>[k,G.fleet[k][0]+(available.includes(k)?'':' · od '+Economy.since[k])]),old||best||(available.includes('train')?'train':available[0]));
  for(const opt of $('vehicle').options)opt.disabled=!available.includes(opt.value);
  if(!available.length)$('vehicle').selectedIndex=-1;
 }
 function vehicles(){const a=from(),b=to();types(a,b,G.route(s,a,b));goods()}
 function goods(){const opts=G.options(from(),to(),vehicle(),s);fill('cargo',opts.map(c=>[c,c]),opts.at(-1)===G.mail?G.people:opts.at(-1));quote()}
 const num17=n=>n.toLocaleString("cs-CZ"),policy=()=>Demand.human(cargo())?{frequency:+$("frequency").value,tariff:+$("tariff").value}:{};
 $("tariff").onchange=$("frequency").onchange=$("cargo").onchange=quote;
 const catalog=makeCatalog(s,{from,to,vehicle,cargo,policy,roster,money,km,fill,name,destinations,types});
 function quote(){catalog.quote()}
 $('from').onchange=destinations;$('to').onchange=vehicles;$('vehicle').onchange=()=>catalog.active()?quote():goods();
 const manage24=makeLinky24(s,()=>{fill('from',s.stops.map(a=>[a.id,name(a)]),preferred[0]);catalog.reset();roster()},l=>catalog.change(l));
 function roster(){const box=$('roster');box.replaceChildren();manage24.nav(box);for(const l of [...s.lines].reverse()){
  const a=G.stop(s,l.a),b=G.stop(s,l.b),row=document.createElement('article');box.append(row);
  const title=document.createElement('b'),info=document.createElement('div'),buttons=document.createElement('div');buttons.className='row';
  title.textContent=`${l.brand?l.brand+' · ':''}${G.fleet[l.vehicle][0]} · ${Sizes.current(l).label} · ${l.id} · ${name(a)} → ${name(b)}`;info.id='stat'+l.id;row.append(title,info,buttons);const warning=document.createElement("small");warning.textContent=Safety.blocked(s,l)?"Uzavřeno · Firma → Bezpečnost":riskLabel(s,l);row.insertBefore(warning,buttons);
  for(const [t,fn] of [['Ukázat',()=>{dialog.close();api.fly(G.place(a.pid))}],['Zrušit a prodat za '+money(Economy.prodej(s,l)),()=>{Depo.sell(s,l);roster();catalog.reset()}]]){const el=document.createElement('button');el.textContent=t;el.onclick=fn;if(t.startsWith('Z'))el.className='cancel';buttons.append(el)}
  const renew=document.createElement('button');renew.id='renew'+l.id;renew.textContent='Obnovit · '+money(Sizes.current(l).price);renew.disabled=!Economy.age(s,l)||!Holding.allowed(s,"transit",Sizes.current(l).price);renew.onclick=()=>{Economy.renew(s,l);roster();quote()};buttons.append(renew);
  catalog.editor(l,row);
  if(l.mix||!Demand.human(l.cargo)){
   const b=document.createElement('button');b.id='full27-'+l.id;row.insertBefore(b,buttons);
   const label=()=>{b.setAttribute('aria-pressed',!!l.full);b.textContent='Čekat na plné naložení · '+(l.full?'ano':'ne')};
   b.onclick=()=>{s.version++;l.full=!l.full;if(!l.full)l.held=0;label();stats()};label();
  }
  manage24.actions(l,row,buttons);
  const swap=document.createElement('button');swap.id='swap'+l.id;swap.textContent='Vyměnit';swap.onclick=()=>catalog.change(l);buttons.append(swap);
 }
 const details=document.createElement('details');details.className='area17 stops27';const title=document.createElement("summary");title.id='znamky27';title.textContent="Stanice · známky, spád a nástupy";details.append(title);
 for(const a of s.stops){const x=Demand.area(s,a),ls=s.lines.filter(l=>Linky.ids(l).includes(a.id)),n=ls.reduce((sum,l)=>sum+((l.via?l.entries[a.id]:l[l.a===a.id?"boardA":"boardB"])||0),0);
  const row=document.createElement("div"),why=ls.filter(l=>Smes.serves(l,G.people)).map(l=>Demand.pair(s,l).reason);
  row.textContent=`${name(a)} · ${km(x.r)} · ${num17(x.home)} lidí · ${num17(x.job)} pracovních míst\nNastoupilo ${num17(n)} · ${why.join(", ")||"bez osobní linky"} · údržba ${money(Demand.fixed(s,a))}/měs.`;
  for(const c of new Set([G.people,G.mail,...ls.flatMap(Smes.active),...(!G.place(a.pid).pop?[G.place(a.pid).kind]:[])])){
   const g=Obsluha.grade(s,a.id,c),line=document.createElement('div'),mark=document.createElement('strong');
   mark.textContent=`${c} · ${g.score}/100`;mark.className=g.score>=75?'good27':g.score?'poor27':'none27';
   line.append(mark,' · '+g.why);row.append(line);
  }details.append(row)}
 box.insertBefore(details,box.children[1]||null);
 const panel=document.createElement('div');panel.id='chain27';box.insertBefore(panel,details.nextSibling);
 for(const a of s.stops)for(const x of Obsluha.chains(s,a)){
  const card=document.createElement('article'),title=document.createElement('b'),note=document.createElement('div');
  title.textContent=x.title;note.textContent=x.note;card.append(title,note);if(x.to)note.className='poor27';panel.append(card);
  if(x.to){const b=document.createElement('button');b.textContent=x.action;b.onclick=()=>{
    catalog.mode(null);$('from').value=a.id;destinations();$('to').value=x.to.id;vehicles();$('vehicle').value=x.vehicle;goods();$('cargo').value=x.cargo;quote();dialog.scrollTop=0;
   };card.append(b)}
 }
 stats()}
 function stats(){for(const l of s.lines){const freight=![G.people,G.mail].includes(l.cargo),back=freight&&!l.mix&&l.dir<0;
  const desc=l.held>=Economy.MONTH?'⚠ Dlouhé čekání · zkontroluj přísun':l.held?'čeká na plný vůz':l.wait?'ve stanici':back?'návrat':!l.load?'prázdný vůz':'na cestě';
  $('stat'+l.id).textContent=`${l.cargo}${Farms.fresh[l.cargo]?(Farms.chilled(l)?" · chlazení":" · čerstvé")+" · zkaženo "+(l.spoiled||0):""} ${l.load}/${l.capacity} · ${desc} · tržby ve stálých cenách 1900: ${Ceny.kc(l.income)} · stáří ${Economy.age(s,l)} z ${Sizes.current(l).life} let · provoz ${money(Economy.running(s,l))}/měs.`+(freight?' · sklad: '+Obsluha.stockAt(s,G.stop(s,l.a),l.cargo)+(G.products.includes(l.cargo)&&!l.load&&!back?' (dovez surovinu)':''):'');
  if(l.mix){const caps=Smes.caps(l),el=$('stat'+l.id);el.classList.add('area17');
    const fuel=Obsluha.fuel(s,l);el.textContent=`${desc} · tržby ${money(l.income)} · stáří ${Economy.age(s,l)} z ${Sizes.current(l).life} let · provoz ${money(Economy.running(s,l))}/měs. · ${fuel.name} ${fuel.percent} %`;
    for(const [i,p] of l.mix.entries())if(p.units||p.load||p.income)el.textContent+=`\n${p.cargo} ${p.load}/${caps[i]} · tržby ${money(p.income)} · přepraveno ${num17(p.volume||0)}`+(p.segments?.length?' · úseky: '+l.via.slice(1).map((_,j)=>money(p.segments[j]||0)).join(' / '):'');
    continue}
  const d=Demand.pair(s,l),stat=$("stat"+l.id),fuel=Obsluha.fuel(s,l);stat.classList.add("area17");
  const stop32=Valky.restriction(s,l);if(stop32)stat.textContent+='\n'+stop32;else if(Valky.ration(s,l)<1)stat.textContent+='\nPalivo na příděl · méně jízd';
   stat.textContent+=`\nPalivo: ${fuel.name} · ${fuel.percent} % provozu · cena ${Math.round(fuel.price*100)} % základu`;
  stat.textContent+=d.goods?`\nDodáno ${num17(l.volume||0)} t · ${Demand.accepts(s,l)?"dle zásob a odběru":"mimo dosah zdroje či odběru"}`:
   `\nSpád A/B ${num17(d.A.home)} / ${num17(d.B.home)} lidí · ${d.purpose}\n${l.cargo===G.people?"Nastoupilo celkem A/B "+num17(l.boardA||0)+" / "+num17(l.boardB||0):"Zásilek "+num17(l.volume||0)} · ${d.reason}`;
 }}
 $('lines').onclick=()=>{toggle(false);catalog.mode(null);fill('from',s.stops.map(a=>[a.id,name(a)]),preferred[0]);destinations();roster();dialog.showModal();dialog.scrollTop=0};$('closeLines').onclick=()=>dialog.close();
 let prevCash,prevReceipt,prevYear;
 function step(dt){if(!paused&&!$('expense30').open&&!document.querySelector('.award21[open]')&&!$("edition").open&&!planner.property()&&!$('office').open&&!dialog.open)G.step(s,dt*speed);if(prevCash!==s.cash||prevYear!==Economy.year(s)){prevCash=s.cash;prevYear=Economy.year(s);$('cash').title=Ceny.nominal(s.cash,prevYear).toLocaleString('cs-CZ')+' Kč';$('cash').textContent=money(s.cash)}
  const r=s.last;$('receipt').hidden=s.month>=Economy.END||!visible('transit')||!r||s.time-r.time>3*speed;if(r&&r!==prevReceipt&&!$('receipt').hidden){prevReceipt=r;const text=(s.income===(r.total||r.value)?'První tržba! ':'')+`+${Ceny.castka(r.total||r.value,Ceny.rok(Math.floor(r.time/Economy.MONTH)))} · `+(r.total>r.value?'smíšená přeprava':`${r.cargo} × ${r.n}`);if($('receipt').textContent!==text)$('receipt').textContent=text}
  if(dialog.open&&s.time-lastStat>.3){lastStat=s.time;stats();quote()}
 }
 let toolbar='';
 const radioMap=makeRadioMap(api,project);
 const rivals19=marketMap(api,project);
 const quietMap=makeQuietMap(api,project),layers=makeLayers(api,project);
 function labels(){radioMap();rivals19();quietMap();layers();refreshHistory();if(active())offer();planner.paint();
  if(anchor){if(api.local?.place!==anchor.p||planner.far())resetPoint();else{
   const [x,y]=project(anchor.q);$('origin12').setAttribute('cx',x);$('origin12').setAttribute('cy',y);
  }}
  const far=planner.far(),fast=Economy.year(s)>=1964,layout=far+':'+fast;
  if(active()&&layout!==toolbar){toolbar=layout;if(far&&mode==='draw')setMode('build');$('drawMode').hidden=far||!pathTool();$("builder").classList.toggle("atlasOnly",far);lastOffer='';if(far&&prop()&&visible('tel')&&group===5)choose('phone');else if(far&&prop()&&!branch())choose('road');
   for(const id of ['busStop','station'])$(id).hidden=far;
   $('fast').hidden=!far||!fast;if(!prop()&&!wire()&&$(tool).hidden)choose('road');
  }
  const p=api.local?.place,key=active()&&visible('transit')&&p&&api.view.d<11?p.id+'-'+G.revision(s):'';
  if(key!==tagKey){tagKey=key;$('tags').replaceChildren();if(key)for(const a of s.stops.filter(a=>a.pid===p.id)){const tag=document.createElement('span');tag.style.borderBottom='3px solid '+Cesta.barva(s);tag.textContent=Cesta.marks[Cesta.mark(s)]+' '+Napojeni.name(s,a);tag.stop=a;$('tags').append(tag)}}
  for(const tag of $('tags').children){const [x,y,z]=project(tag.stop);tag.hidden=z>1||y<110||y>innerHeight-110;tag.style.left=x+'px';tag.style.top=y-23+'px'}
 }
 return {step,labels,satellite(r){toggle(true);planner.show(r,{touch:true})},city:(p,type)=>active()&&(mode==='pan'||!prop()&&planner.far()&&planner.city(p,tool,type!=='mouse')),
  develop(a,k){const p=G.place(a.pid),r=R.plan(s,p,k,a);toggle(true);choose(k);api.fly({...World.offset(p,a.x,a.z),city:p},1.6,'city');planner.show(r,{touch:true})},
  bridge(){toggle(true);choose('road');planner.show(G.plan(s,World.get('Praha'),'road',{x:-1.38,z:.7},{x:.69,z:.7}),{touch:true})},
  space(a){toggle(true);api.fly(G.place(a.pid));planner.show({stops:[],cost:Economy.launchCost},{space:a,touch:true})},get paused(){return paused},road(){toggle(true);choose('road')},dispatch(e){preferred=[e.a,e.b];$('lines').click()},
  reset(){toggle(false);$('branch').value='';$('branch').onchange();preferred=[];lastStat=-1;speed=1;paused=false;$('pace').textContent='1×';$('pause').textContent='Ⅱ'}};
};
