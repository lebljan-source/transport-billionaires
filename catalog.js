'use strict';
// Nabídka patří konkrétní dvojici stanic. Výměna drží původní trasu i jízdné.
globalThis.makeCatalog=function(s,ui){
 const {from,to,vehicle,cargo,policy,roster,money,km,fill}=ui,G=Transport,E=Economy,Z=Sizes,$=id=>document.getElementById(id);
 const panel=$('catalog18'),filter=$('filter18'),cars=$('cars18'),table=$('compare18'),go=$('startLine'),expand=$('expand18');
 let swap=null,key='M',chosen=null;
 function mode(l){
  swap=l;key='M';filter.value='';cars.value='4';
  for(const id of ['from','to','vehicle','cargo','frequency','tariff'])$(id).disabled=!!l;
  $('cancel18').hidden=!l;$('swap18').textContent=l?'Výměna na lince '+l.id:'';
 }
 function change(l){
  mode(l);$('from').value=l.a;fill('to',[[l.b,ui.name(G.stop(s,l.b))]],l.b);fill('vehicle',[[l.vehicle,G.fleet[l.vehicle][0]]],l.vehicle);
  fill('cargo',[[l.cargo,l.cargo]],l.cargo);$('frequency').value=l.frequency||1;$('tariff').value=l.tariff||1;
  key=l.size==='M'?'S':'M';quote();$('dispatch').scrollTop=0;
 }
 function reset(){mode(null);ui.destinations()}
 $('cancel18').onclick=reset;filter.onchange=()=>{key=filter.value||key;quote()};cars.onchange=()=>{key='L';quote()};
 function quote(){
  const a=from(),b=to(),v=vehicle(),r=swap||G.route(s,a,b),c=cargo(),y=E.year(s),q=$('quote');
  $('policy').hidden=!Demand.human(c);panel.hidden=!!r.error||!v;expand.hidden=true;go.disabled=true;
  go.textContent='Vyber vozidlo';chosen=null;
  if(panel.hidden){q.textContent=r.error||'Není vhodný vůz.';return}
  const train=E.family[v]==='train';$('length18').hidden=!train;
  for(const opt of cars.options)opt.disabled=v==='motor'&&+opt.value>4;
  if(v==='motor'&&+cars.value>4)cars.value='4';
  const list=Z.list(s,v,+cars.value),old=swap?E.prodej(s,swap):0;
  filter.querySelector('[value="L"]').disabled=list.length<3;
  if(!list.some(x=>x.size===key)){filter.value='';key='M'}
  const unit=c===G.people?'os.':c===G.mail?'zásilku':'t';
  const rows=list.map(x=>{
   const plan=Z.needs(s,a,b,r,x),order={vehicle:v,a:a.id,b:b.id,size:x.size,cars:x.cars,cargo:c,upgrade:!!plan.cost,replace:swap?.id,...policy()};
   const d=Demand.forecast(s,null,order),net=d?d.paid-d.cost:-Infinity;
   return {x,plan,d,net,price:x.price+(swap?0:r.fee)-old};
  });
  const best=rows.reduce((a,b)=>a.net>=b.net?a:b),shown=rows.filter(t=>!filter.value||t.x.size===filter.value);
  const {x,d,price,plan}=chosen=rows.find(t=>t.x.size===key);
  $('advice18').textContent=best.d?(best.net<0?'Všechny prodělají. Nejmenší ztráta: ':'Doporučení podle ročního provozu: ')+Z.words[best.x.size].toLowerCase()+' · '+money(best.net):'Počkej na vyložení.';
  $('advice18').style.color=best.net<0?'#ffc184':'';
  table.replaceChildren();const head=table.insertRow();head.insertCell().textContent='Velikost';
  for(const {x} of shown){const btn=document.createElement('button');btn.id='size'+x.size;btn.textContent=Z.words[x.size];btn.setAttribute('aria-pressed',String(key===x.size));btn.onclick=()=>{key=x.size;quote()};head.insertCell().append(btn)}
  function row(name,fn){const tr=table.insertRow();tr.insertCell().textContent=name;for(const t of shown){const cell=tr.insertCell();cell.textContent=fn(t);if(t.x===x)cell.className='chosen18';if(name==='Roční výsledek'&&t.net<0)cell.style.color='#ffad99'}}
  const exact=n=>new Intl.NumberFormat('cs-CZ',{maximumSignificantDigits:4}).format(n*Ceny.index(y))+' Kč';
  row('Provedení',t=>t.x.label);row('Kapacita',t=>t.x.capacity);row('Nákup',t=>money(t.x.price));
  row('Provoz/km',t=>t.d?exact(t.d.monthly*12*t.x.capacity/(t.d.supply*r.km*(Demand.human(c)?1:2))):'—');
  row('Náklad na '+unit,t=>t.d?.count?exact(t.d.cost/t.d.count):'—');row('Vytížení',t=>t.d?Math.min(100,Math.round(t.d.count/t.d.supply*100))+' %':'—');row('Roční výsledek',t=>t.d?money(t.net):'—');
  row('km/h · dosah km',t=>t.x.speed+' · '+t.x.range);row('Posádka · roky',t=>t.x.crew+' · '+t.x.life);row('Spolehlivost',t=>t.x.reliability+' %');
  if(globalThis.fleetView)fleetView(v,shown.map(t=>t.x),c);
  q.textContent=`Při uvedení (${x.year}${x.estimate?' odhad':''}) ${Ceny.castka(x.price,x.year)} · teď ${money(x.price)} · ${km(r.km)}${plan.stages>1?' · doplnění paliva '+(plan.stages-1)+'×':''}${!swap&&r.fee?' · pronájem '+money(r.fee):''}`;
  if(d)q.textContent+=`\nProvoz vozu ${money(d.monthly)}/měs. (mzdy ${money(Math.round(d.monthly*.35))}) · ${d.count.toLocaleString('cs-CZ')} ${c===G.people?'cest':c===G.mail?'zásilek':'t'}/rok · tržby ${money(d.paid)} · se stanicemi náklady ${money(d.cost)} · ${d.reason}`;
  else q.textContent+='\nPočkej na vyložení ve stanici.';
  if(swap)q.textContent+=`\nVýkup starého stroje ${money(old)} · ${price<0?'vrátíme':'doplatek'} ${money(Math.abs(price))}`;
  if(plan.cost){expand.hidden=false;expand.textContent=plan.name+' · rozšířit za '+money(plan.cost);expand.disabled=!Holding.allowed(s,'transit',plan.cost);q.textContent+='\nNejprve rozšiř trasu. Celkem s vozidlem: '+money(price+plan.cost)}
  const enough=Holding.allowed(s,'transit',price),same=swap&&swap.size===x.size&&swap.cars===x.cars;
  go.disabled=!d||!enough||!!plan.cost||!!same;
  go.textContent=same?'Stejná velikost':!enough?'Chybí peníze':swap?'Potvrdit výměnu':'Vypravit za '+money(price);
 }
 expand.onclick=()=>{const {x}=chosen,r=G.expand(s,x.id,from().id,to().id,x.size,x.cars,swap);if(r.error)$('quote').textContent=r.error;else quote()};
 go.onclick=()=>{const {x}=chosen,l=swap?G.replace(s,swap,x.size,x.cars):G.launch(s,x.id,from().id,to().id,cargo(),x.size,x.cars);
  if(l.error){$('quote').textContent=l.error;return}if(!swap)Object.assign(l,policy());$('dispatch').close()};
 return {change,reset,quote,mode,active:()=>swap};
};
