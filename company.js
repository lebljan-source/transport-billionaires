'use strict';
globalThis.makeCompany=function(api,ops){
 const s=api.game,G=Transport,E=Economy,P=Profiles,$=id=>document.getElementById(id),office=$('office'),desk=$('desk');
 const money=n=>(n||0).toLocaleString('cs-CZ')+' Kč',date=m=>`${m%12+1} / ${1900+Math.floor(m/12)}`;
 let profile=0,store,failed=false,locked=false,tab=0,stamp=0,version=-1,coach=false,lastTask='',finished=false;
 const note=t=>$('notice').textContent=t;
 function save(){try{if(locked||!store)throw Error();store.save(profile,s);stamp=performance.now();version=s.version;failed=false;return true}
  catch{failed=true;note('Neuloženo. Stáhni si zálohu přes Export.');return false}}
 try{store=P.store(localStorage);profile=store.current();Object.assign(s,store.read(profile))}catch{locked=failed=true}
 addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
 function replace(next,i){const v=s.version;Object.assign(s,next,{version:v+1});profile=i;$('player').textContent=P.names[i];ops.reset();coach=false;finished=false;lastTask='';save();open(3)}
 function select(i){if(i===profile||!save())return;
  try{const next=store.read(i);store.select(i);replace(next,i)}catch{note('Profil nejde načíst. Původní hra zůstala otevřená.')}}
 function add(type,t,parent=desk,cls=''){const e=document.createElement(type);e.textContent=t;e.className=cls;parent.append(e);return e}
 function button(t,id,fn,parent=desk,active=false){const e=add('button',t,parent,active?'active':'');e.id=id;e.onclick=fn;return e}
 const row=()=>add('div','',desk,'row'),p=t=>add('p',t),h=t=>add('h3',t);
 function pair(label,n){const r=row();add('span',label,r);add('b',typeof n==='number'?money(n):n,r)}
 function action(t,id,fn,parent,disabled=false){const b=button(t,id,()=>{fn();save();open(tab)},parent);b.disabled=disabled;return b}
 function finance(){
  if(s.month>=E.END){h('Prosinec 2150 · konec hry');p('Svět si můžeš dál prohlížet. V Profilech si výsledek ulož přes Export. Novou firmu můžeš založit i v jiném profilu.');button('Přejít do profilů','finishGame',()=>open(3))}
  const val=E.value(s),goal=E.targets.find(n=>s.record<n);
  pair('Hodnota firmy',val);const bar=add('progress','');bar.max=goal||1e9;bar.value=s.record;
  pair(goal?'Další cíl':'Miliardář! Nejlepší výsledek',goal||s.record);
  p('Hotovost + hodnota staveb a vozů − dluh. Půjčka sama ti k cíli nepomůže.');
  const r=row();for(const n of E.targets)add('span',(s.record>=n?'✓ ':'')+(n===1e9?'1 mld.':(n/1000000).toLocaleString('cs-CZ')+' mil.'),r,n<=s.record?'won':'');
  if(s.month>=E.END)return;
  h('Banka · 0,5 % měsíčně');pair('Dluh',s.debt);const bank=row();
  action('Půjčit 50 tisíc','borrow',()=>E.loan(s,50000),bank,s.debt>=500000);action('Splatit 50 tisíc','repay',()=>E.loan(s,-50000),bank,!s.debt||s.cash<50000);
  h('Soupeři');button(s.racing?'Vypnout soupeře':'Zapnout dva soupeře','race',()=>{s.racing=!s.racing;save();open(0)},desk,s.racing);
  p('Rivalové otevírají pobočky ve velkých nebo rušných městech. Každý tam získá 14 % tržeb z odjezdů. Vypnutím soutěž pozastavíš.');
  if(s.racing)for(const [i,r] of s.rivals.entries()){pair(['Jantar','Modrá šipka'][i],r.cash+r.hubs.length*40000);p(r.hubs.map(id=>G.place(id).name).join(' · ')||'Hledá první město…')}
  if(Object.keys(s.growth).length){h('Noví obyvatelé díky dopravě');for(const [id,n] of Object.entries(s.growth).sort((a,b)=>b[1]-a[1]).slice(0,8))pair(G.place(id).name,'+ '+n.toLocaleString('cs-CZ'))}
 }
 function accounts(){pair('Na účtu',s.cash);h('Přehled peněz');
  const choices=[],box=add('select','');box.id='period';
  function offer(t,b){box.add(new Option(t,choices.length));choices.push(b)}
  if(s.month<E.END){offer('Tento měsíc · '+date(s.month),s.book);offer('Letos · '+E.year(s),s.annual)}
  s.past.forEach((b,i)=>offer('Měsíc · '+date(s.month-1-i),b));s.years.forEach((b,i)=>offer('Rok · '+(1899+s.years.length-i),b));
  const out=add('div','');box.onchange=()=>{out.replaceChildren();const b=choices[box.selectedIndex];
   for(const [label,n] of [['Tržby',b.sales],['Provoz',-b.run],['Úroky',-b.interest],['Výsledek provozu po úroku',b.sales-b.run-b.interest],['Stavby a nákupy',-b.investment],['Úvěr / splátky',b.credit],['Změna hotovosti',E.net(b)]]){const r=add('div','',out,'row');add('span',label,r);add('b',money(n),r,n<0?'minus':'won')}};box.onchange();
  if(s.past.length){
   h('Provoz po úroku · poslední měsíce');const chart=add('div','',desk,'bars');
   const net=s.past.map(b=>b.sales-b.run-b.interest),scale=Math.max(1,...net.map(Math.abs));
   net.reverse().forEach((value,i)=>{const label=date(s.month-net.length+i)+' · '+money(value),bar=add('div','',chart,value<0?'loss':'');bar.title=label;bar.setAttribute('aria-label',label);bar.style.height=Math.max(2,Math.abs(value)*48/scale)+'%'});
  }
  p('Provoz a úroky platíš na konci měsíce. Ve volbě nahoře najdeš posledních 12 měsíců a všechny uzavřené roky.');
 }
 function timeline(){const y=E.year(s),r=s.port;
  pair(E.eras[E.era(s)][1],s.month===E.END?'Konec roku 2150':date(s.month));
  p('Posun propočítá jízdy i účty. Rok sám o sobě vozidla nevymění. Ve starých vozech jezdíš pomaleji a dráž.');
  const jump=row();for(const n of [1,5,20])action('+'+n+(n===1?' rok':' let'),'skip'+n,()=>G.step(s,n*12*E.MONTH),jump,s.month>=E.END);
  h('Kosmodrom · od roku 2120');
  if(!r){p('Vyber městské letiště. Základna stojí '+money(E.launchCost)+'. Pak bude potřebovat ocel, palivo a lidi ze dvou světadílů.');
   if(y>=2120)for(const a of s.stops.filter(a=>a.kind==='air'&&G.place(a.pid).pop))action('Založit · '+G.place(a.pid).name+' '+a.id,'space'+a.id,()=>E.space(s,a.id),desk,s.cash<E.launchCost);
  }else{button('Ukázat · '+G.place(r.pid).name,'locate',()=>{office.close();api.fly(G.place(r.pid))});
   p(r.ready?'Připraveno! Spoj letiště '+r.id+' s jiným městem raketoplánem.':'Doruč do města libovolnou linkou. Zkus uhlí → Třinec → město a ropa → rafinerie → město. Přidej zámořský let.');
   pair('Ocel · palivo · lidé',`${r.ocel}/100 · ${r.palivo}/100 · ${r.cestující}/250`);p('Odkud: '+(r.regions.join(', ')||'čekáme na první zásilku'))}
  h('Vozidla · rok uvedení');p('Maglev a tubus vyber u nádraží, tubus jen mezi místy. Dron a vzducholoď startují na letišti. Od roku 2070 automatické přístavy sleví provoz lodí o 35 %.');
  for(const [id,n] of Object.entries(E.since))pair((n<=y?'✓ ':'')+n+' · '+G.fleet[id][0],G.fleet[id][4]);
 }
 function profiles(){const group=row();P.names.forEach((name,i)=>button(name,'slot'+i,()=>select(i),group,i===profile));
  p(failed?'Automatické ukládání selhalo. Použij Export.':'Ukládám každých 5 sekund, při stavbě a odchodu. Každý profil má svou vlastní firmu.');
  pair('Aktivní hra',P.names[profile]+' · '+E.year(s));pair('Hotovost',s.cash);
  const io=row();button('Export hry','exportGame',()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([P.encode(s)],{type:'application/json'}));a.href=url;a.download=`TB-${P.names[profile]}-${E.year(s)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)},io);
  const file=add('input','');file.type='file';file.accept='.json';file.id='importFile';file.hidden=true;
  button('Import hry','importGame',()=>file.click(),io);
  function confirmGame(next){const i=profile;desk.replaceChildren();h(`Nahradit hru: ${P.names[i]}?`);p(`Nová hra: ${E.year(next)} · ${money(next.cash)} · linek: ${next.lines.length}. Původní hru můžeš předtím exportovat.`);
   button('Zpět','back',()=>open(3));button('Ano, nahradit','accept',()=>{try{store.save(i,next);locked=false;replace(next,i);note('Hra načtena.')}catch{note('Nelze uložit, hra zůstala beze změny.')}},desk,true)}
  file.onchange=async()=>{const f=file.files[0];if(!f)return;try{if(f.size>P.limit*3)throw Error();const next=P.decode(await f.text());if(file.isConnected&&office.open)confirmGame(next)}catch{note('Neplatný soubor. Hra zůstala beze změny.')}file.value=''};
  p('Na jiném zařízení, po přesunu souboru nebo změně adresy použij export a import.');button('Začít znovu v roce 1900','newGame',()=>confirmGame(G.create()));
 }
 function open(i){tab=i;note('');$('heading').textContent=P.names[profile]+' · '+E.year(s);desk.replaceChildren();$('tabs').replaceChildren();
  ['Firma','Bilance','Éry','Profily'].forEach((t,j)=>button(t,'tab'+j,()=>open(j),$('tabs'),i===j));[finance,accounts,timeline,profiles][i]();if(s.month>=E.END&&i===2)for(const b of desk.querySelectorAll('button'))b.disabled=true;if(!office.open)office.showModal();office.scrollTop=0}
 $('company').onclick=()=>open(0);$('calendar').onclick=()=>open(2);$('player').onclick=()=>open(3);$('closeOffice').onclick=()=>office.close();
 $('learn').onclick=()=>{coach=true;lastTask='';if(!s.lines.length&&!s.edges.length){api.fly(World.get('Praha'));ops.road()}};
 $('dismiss').onclick=()=>coach=false;
 function guide(){const road=s.edges.find(e=>e.kind==='road');
  const stage=s.income?3:s.lines.length?2:road?1:0,key=stage+':'+s.version+ops.paused;if(key===lastTask)return;lastTask=key;
  const instructions=[['1 · Táhni silnici přes řeku. Nebo ti pomůžu postavit most.', 'Postavit most',()=>{const r=G.build(s,World.get('Praha'),'road',{x:-1.38,z:-.55},{x:.69,z:-.55});if(r.error)$('task').textContent=r.error}],
   ['2 · Máš dvě zastávky! Otevři Linky a stiskni Vypravit.','Linky',()=>ops.dispatch(road)],
   ['3 · Až autobus dojede, lidé zaplatí. '+(ops.paused?'Spusť čas.':'Zkus čas zrychlit.'),ops.paused?'Spustit':'Zrychlit',()=>$(ops.paused?'pause':'pace').click()],
   ['Výborně! Už vyděláváš. Teď zkus vézt poštu.','Hotovo',()=>coach=false]];
  const [msg,label,fn]=instructions[stage];$('task').textContent=msg;$('assist').textContent=label;$('assist').onclick=fn;
 }
 const controls=['build','lines','learn','pace','pause'];let prevMonth=-1;
 function update(){if(!failed&&(version!==s.version||performance.now()-stamp>5000))save();
  const done=s.month>=E.END,name=P.names[profile]+(failed?' ⚠':'');
  if(prevMonth!==s.month){prevMonth=s.month;$('calendar').textContent=done?'Cíl · 2150':date(s.month)}
  if($('player').textContent!==name)$('player').textContent=name;
  for(const id of controls)if($(id).disabled!==done)$(id).disabled=done;
  if(done&&!finished){finished=true;coach=false;ops.reset();save();if(!office.open||tab!==3)open(0)}
  if($('coach').hidden===coach)$('coach').hidden=!coach;if(coach)guide();
 }
 return {update};
};
