'use strict';
// Nabídka patří konkrétní dvojici stanic. Výměna drží původní trasu i jízdné.
globalThis.makeCatalog=function(s,ui){
 const {from,to,vehicle,cargo,policy,roster,money,km,fill}=ui,G=Transport,E=Economy,Z=Sizes,$=id=>document.getElementById(id);
 const panel=$('catalog18'),filter=$('filter18'),cars=$('cars18'),table=$('compare18'),go=$('startLine'),expand=$('expand18');
 let swap=null,key='M',chosen=null,manual=null,signature='';
 const M=Smes;
 const second=document.createElement("button");second.id="used32";second.type="button";second.hidden=true;go.before(second);

 function button(parent,text,fn){const b=document.createElement('button');b.textContent=text;b.type='button';b.onclick=fn;parent.append(b);return b}
 function controls(parent,l,plan,change){
  parent.replaceChildren();parent.classList.add('mix31');const keys=Object.keys(plan),n=M.units(l);
  const h=document.createElement('strong');h.textContent=l.cars?'Rozdělení vozů':'Rozdělení kapacity';parent.append(h);
  button(parent,'Podle poptávky',()=>change(null));
  const caps=M.split(l.capacity,Object.values(plan));
  for(const [i,c] of keys.entries()){
   const row=document.createElement('div'),label=document.createElement('span');parent.append(row);row.append(label);
   label.textContent=c+' · '+(l.cars?plan[c]+' z '+n:Math.round(plan[c]*100/n)+' %')+' · '+caps[i]+' míst';
   for(const d of [-1,1]){
    const other=keys.filter(k=>k!==c).sort((a,b)=>d*(plan[b]-plan[a]))[0];
    const b=button(row,d<0?'−':'+',()=>change({...plan,[c]:plan[c]+d,[other]:plan[other]-d}));
    b.setAttribute('aria-label',(d<0?'Ubrat: ':'Přidat: ')+c);b.disabled=d<0?!plan[c]:plan[c]===n;
   }
  }
 }
 function editor(l,row){const opts=M.choices(s,l);if(opts.length<2)return;
  const box=document.createElement('details'),head=document.createElement('summary'),part=document.createElement('div');
  head.textContent='Rozdělit kapacitu · zdarma';box.append(head,part);row.append(box);box.className='edit31';
  const draw=plan=>{plan??=M.suggestion(s,l,opts);controls(part,l,plan,draw);
   button(part,'Použít rozdělení',()=>{if(M.assign(s,l,plan)){roster();quote()}}).className='active'};
  box.ontoggle=()=>{if(box.open)draw(Object.fromEntries(opts.map(c=>[c,l.mix?l.mix.find(p=>p.cargo===c)?.units||0:c===l.cargo?M.units(l):0])))};
 }
 $('cargo').onchange=()=>{manual=$('cargo').value?'single':null;quote()};
 function mode(l){
  swap=l;ui.lock(!!l);manual=null;signature='';key='M';filter.value='';cars.value='4';
  for(const id of ['from','to','vehicle','cargo','frequency','tariff'])$(id).disabled=!!l;
  $('cancel18').hidden=!l;$('swap18').textContent=l?'Výměna na lince '+l.id:'';
 }
 function change(l){
  mode(l);$('from').value=l.a;fill('to',[[l.b,ui.name(G.stop(s,l.b))]],l.b);ui.types(from(),to(),l,l.cargo,l.vehicle);$('vehicle').disabled=false;
  for(const opt of [...$('vehicle').options])if(!M.active(l).every(c=>Z.offer(s,from(),to(),l,c,l.vehicle).includes(opt.value)))opt.remove();
  fill('cargo',[[l.cargo,l.cargo]],l.cargo);$('frequency').value=l.frequency||1;$('tariff').value=l.tariff||1;
  key=l.size==='M'?'S':'M';quote();$('dispatch').scrollTop=0;
 }
 function reset(){mode(null);ui.restart()}
 $('cancel18').onclick=reset;filter.onchange=()=>{key=filter.value||key;quote()};cars.onchange=()=>{key='L';quote()};
 function quote(){
  const a=from(),b=to(),v=vehicle(),r=swap||G.route(s,a,b),c=cargo(),y=E.year(s),q=$('quote');
  $('policy').hidden=!Demand.human(c);panel.hidden=!!r.error||!v;expand.hidden=true;go.disabled=true;
  go.textContent='Vyber vozidlo';chosen=null;second.hidden=true;
  $('future31')?.remove();
  if(panel.hidden){table.replaceChildren();$('advice18').textContent='';
   if(!r.error&&!v&&a.kind==='air'&&y<1919){
    const future=document.createElement('div');future.id='future31';
    for(const x of Z.variants(s,'plane')){const b=button(future,`${Z.words[x.size]} · od ${x.year} · ${x.capacity} míst · ${money(x.price)}`,null);b.disabled=true}
    q.before(future);
   }
   q.textContent=r.error||(a.kind==='air'&&y<1919?'První vrtulové letadlo bude od roku 1919. Do té doby zkus vlak nebo parník.':'Není vhodný vůz. Vyber jinou dvojici stanic.');return}
  const train=E.family[v]==='train';$('length18').hidden=!train;
  for(const opt of cars.options)opt.disabled=v==='motor'&&+opt.value>4;
  if(v==='motor'&&+cars.value>4)cars.value='4';
  const list=Z.variants(s,v,+cars.value),old=swap?E.prodej(s,swap):0;
  filter.querySelector('[value="L"]').disabled=list.some(x=>x.locked);
  if(!list.some(x=>x.size===key&&!x.locked)){filter.value='';key='M'}
  const unit=!swap&&G.options(a,b,v,s).length>1?'jednotku':c===G.people?'os.':c===G.mail?'zásilku':'t';
  const route={...r,vehicle:v,a:a.id,b:b.id,cargo:c,dir:1,born:s.month,...policy()},opts=G.options(a,b,v,s);
  const sig=[a.id,b.id,v].join(':');if(sig!==signature){manual=null;signature=sig}
  const rows=list.map(x=>{
   const draft=Z.setup({...route},r,x),weights=manual&&manual!=='single'?Object.values(manual):null;
   const mix=!swap&&opts.length>1&&!x.locked?(manual==='single'?{[c]:M.units(x)}:weights?Object.fromEntries(Object.keys(manual).map((k,i)=>[k,M.split(M.units(x),weights)[i]])):M.suggestion(s,draft,opts)):null;
   const plan=Z.needs(s,a,b,r,x),order={mix,vehicle:v,a:a.id,b:b.id,size:x.size,cars:x.cars,cargo:c,upgrade:!!plan.cost,replace:swap?.id,...policy()};
   const d=x.locked||plan.error?null:Demand.forecast(s,null,order),net=d?d.paid-d.cost:-Infinity;
   return {x,draft,mix,plan,d,net,price:x.price+(swap?0:r.fee)-old};
  });
  const best=rows.filter(t=>!t.x.locked).reduce((a,b)=>a.net>=b.net?a:b),shown=rows.filter(t=>!filter.value||t.x.size===filter.value);
  const {x,d,price,plan}=chosen=rows.find(t=>t.x.size===key);
  if(chosen.mix){const select=$('cargo');if(!select.querySelector('[data-mix]')){const o=new Option('Smíšená přeprava','');o.dataset.mix='';select.prepend(o)}
   if(manual!=='single')select.value='';
  }
  const box=$('allocation31');box.hidden=!chosen.mix;box.replaceChildren();
  if(chosen.mix)controls(box,chosen.draft,Object.fromEntries(opts.map(k=>[k,chosen.mix[k]||0])),next=>{manual=next;quote()});
  $('advice18').textContent=best.d?(best.net<0?'Všechny prodělají. Nejmenší ztráta: ':'Doporučení podle ročního provozu: ')+Z.words[best.x.size].toLowerCase()+' · '+money(best.net):'Počkej na vyložení.';
  $('advice18').style.color=best.net<0?'#ffc184':'';
  table.replaceChildren();const head=table.insertRow();head.insertCell().textContent='Velikost';
  for(const {x} of shown){const btn=document.createElement('button');btn.id='size'+x.size;btn.disabled=x.locked;btn.textContent=Z.words[x.size]+(x.locked?' · od '+x.year:'');btn.setAttribute('aria-pressed',String(key===x.size));btn.onclick=()=>{key=x.size;quote()};head.insertCell().append(btn)}
  function row(name,fn){const tr=table.insertRow();tr.insertCell().textContent=name;for(const t of shown){const cell=tr.insertCell();cell.textContent=fn(t);if(t.x.locked)cell.className='locked31';if(t.x===x)cell.className='chosen18';if(name==='Roční výsledek'&&t.net<0)cell.style.color='#ffad99'}}
  const exact=n=>new Intl.NumberFormat('cs-CZ',{maximumSignificantDigits:4}).format(n*Ceny.index(y))+' Kč';
  row('Provedení',t=>t.x.label);row('Kapacita',t=>t.x.capacity);row('Nákup',t=>money(t.x.price));
  row('Provoz/km',t=>t.d?exact(t.d.monthly*12*t.x.capacity/(t.d.supply*r.km*(Demand.human(c)?1:2))):'—');
  row('Náklad na '+unit,t=>t.d?.count?exact(t.d.cost/t.d.count):'—');row('Vytížení',t=>t.d?Math.min(100,Math.round(t.d.count/t.d.supply*100))+' %':'—');row('Roční výsledek',t=>t.d?money(t.net):'—');
  row('km/h · dosah km',t=>t.x.speed+' · '+t.x.range);row('Posádka · roky',t=>t.x.crew+' · '+t.x.life);row('Spolehlivost',t=>t.x.reliability+' %');
  if(globalThis.fleetView)fleetView(v,shown.map(t=>t.x),c);
  q.textContent=`Při uvedení (${x.year}${x.estimate?' odhad':''}) ${Ceny.castka(x.price,x.year)} · teď ${money(x.price)} · ${km(r.km)}${plan.stages>1?' · doplnění paliva '+(plan.stages-1)+'×':''}${!swap&&r.fee?' · pronájem '+money(r.fee):''}`;
  if(d)q.textContent+=`\nProvoz vozu ${money(d.monthly)}/měs. (mzdy ${money(Math.round(d.monthly*.35))}) · ${d.count.toLocaleString('cs-CZ')} ${chosen.mix?'jednotek':c===G.people?'cest':c===G.mail?'zásilek':'t'}/rok · tržby ${money(d.paid)} · se stanicemi náklady ${money(d.cost)} · ${d.reason}`;
  else q.textContent+='\nPočkej na vyložení ve stanici.';
  if(swap)q.textContent+=`\nVýkup starého stroje ${money(old)} · ${price<0?'vrátíme':'doplatek'} ${money(Math.abs(price))}`;
  if(plan.error){q.textContent=plan.error;const z=Zazemi.wire(s,r);if(z.cost){expand.hidden=false;expand.textContent='Elektrifikovat za '+money(z.cost);expand.disabled=!Holding.allowed(s,'transit',z.cost)}else if(z.error)q.textContent=z.error;return}
  if(!swap&&!a.yard)q.textContent+=' · v ceně i zázemí u výchozí stanice';
  if(plan.cost){expand.hidden=false;expand.textContent=plan.name+' · stupeň 2 · rozšířit '+(plan.items.filter(i=>!i.points).length===2?'oba konce':'trasu')+' za '+money(plan.cost);expand.disabled=!Holding.allowed(s,'transit',plan.cost);q.textContent+='\nNejprve rozšiř trasu. Celkem s vozidlem: '+money(price+plan.cost)}
  const enough=Holding.allowed(s,'transit',price),same=swap&&swap.vehicle===v&&swap.size===x.size&&swap.cars===x.cars;
  const used=!swap&&Valky.used(s,a,b,x);
  if(used){second.hidden=false;second.textContent=`Ojetiny · po armádě · ${used.age} let · vybrat za ${money(used.price+r.fee)}`;
   second.disabled=!!plan.cost||!Holding.allowed(s,"transit",used.price+r.fee);
   second.onclick=()=>{if(chosen.second)return quote();chosen.second=true;go.disabled=false;
    q.textContent=`Ojetý stroj · ${used.age} let. Vyšší náklady na údržbu. Tabulka srovnává nové stroje.`;
    second.textContent="Zpět k novému";go.textContent="Vypravit ojetý za "+money(used.price+r.fee)};
  }
  if(Valky.delay(s,a,b))q.textContent+=`\nDodání za ${Valky.delay(s,a,b)} měs. · do té doby vůz nejede.`;
  go.disabled=!d||!enough||!!plan.cost||!!same;
  go.textContent=same?'Stejná velikost':!enough?'Chybí peníze':swap?'Potvrdit výměnu':'Vypravit za '+money(price);
 }
 expand.onclick=()=>{if(chosen.plan.error){const q=Zazemi.wire(s,swap||G.route(s,from(),to()),true);if(q.error)$('quote').textContent=q.error;else quote();return}const {x}=chosen,r=G.expand(s,x.id,from().id,to().id,x.size,x.cars,swap);if(r.error)$('quote').textContent=r.error;else quote()};
 go.onclick=()=>{const {x}=chosen,l=swap?G.replace(s,swap,x.size,x.cars,x.id):G.launch(s,x.id,from().id,to().id,cargo(),x.size,x.cars,chosen.second);
  if(l.error){$('quote').textContent=l.error;return}if(!swap){Object.assign(l,policy());if(chosen.mix)M.assign(s,l,chosen.mix)}$('dispatch').close()};
 return {editor,change,reset,quote,mode,active:()=>swap};
};
