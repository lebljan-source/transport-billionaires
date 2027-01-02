'use strict';
// Panely uvnitř již pozastavené správy linek. Všechny návrhy jsou nezávazné.
globalThis.makeLinky24=function(s,refresh,swap,build){
 const G=Transport,L=Linky,D=Depo,E=Economy,O=Odprodej;
 const put=(parent,tag,text,cls)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;parent.append(a);return a};
 const btn=(p,t,act,id)=>{const b=put(p,'button',t);b.type='button';b.onclick=act;if(id)b.id=id;return b};
 const bar=p=>put(p,'div',null,'bar24'),card=p=>put(p,'div',null,'box24'),note=(p,t)=>put(p,'small',t),msg=(p,t)=>put(p,'div',t,'quote24');
 const select=(p,rows,id)=>{const el=put(p,'select');el.id=id;for(const [v,t] of rows)el.add(new Option(t,v));return el};
 const place=a=>G.place(a.pid).name,station=(id,t=s)=>{const a=G.stop(t,id);return a?place(a)+' · '+id:'zrušeno'},line=l=>L.ids(l).map(i=>station(i)).join(' → ');
 const title=(x,t=s)=>x.a?(x.kind==='rail'?'Koleje':'Silnice')+' · '+station(x.a,t)+' → '+station(x.b,t):G.stopTypes[x.kind][0]+' · '+station(x.id,t);
 const cash=n=>Ceny.castka(n,E.year(s))+(E.year(s)===1900?'':' ('+Ceny.kc(n)+' stálých)'),delta=n=>(n>0?'+':'')+cash(n);
 const panel=put(document.body,'dialog',null,'panel24');panel.id='sprava24';
 function open(text,back){panel.replaceChildren();const h=put(panel,'header');put(h,'span',text);btn(h,back?'Zpět':'Zavřít',back||(()=>panel.close()),'close24');
  const box=put(panel,'section');if(!panel.open)panel.showModal();panel.scrollTop=0;return box}
 function done(r,then){if(r?.error){msg(panel.lastChild,r.error);return}panel.close();refresh();if(then)then()}
 function confirm(p,fn,text='Potvrdit'){btn(p,text,fn,'confirm24').className='ok24'}
 function editor(l,extend){const v=[...L.ids(l)],kind=D.kind(l);let pos=v.length;
  function draw(){const p=open((extend?'Prodloužit':'Upravit zastávky')+' · '+l.id);
   const names=v.map(x=>typeof x==='number'?station(x):G.place(x).name+' · nová');
   v.forEach((x,i)=>{const r=put(p,'div',null,'node24');put(r,'b',(i+1)+'   '+names[i]);
    for(const [d,t] of [[-1,'↑'],[1,'↓'],[0,'×']]){const b=btn(r,t,()=>{if(d)[v[i],v[i+d]]=[v[i+d],v[i]];else v.splice(i,1);pos=v.length;draw()});b.disabled=d?!v[i+d]:v.length<=2;b.setAttribute('aria-label',(d===1?'Dolů':d?'Nahoru':'Vyjmout')+' '+names[i])}
   });
   const add=card(p);put(add,'b','Další zastávka');const row=bar(add),where=select(row,[...names.map((n,i)=>[i,i?'Před '+n:'Na začátek']),[v.length,'Na konec']],'pos24');where.value=pos;
   const input=put(row,'input');input.placeholder='Hledat místo';input.id='filter24';const target=bar(add),to=select(target,[],'target24');
   const choices=[...s.stops.filter(a=>a.kind===kind&&!a.idle&&!v.includes(a.id)).map(a=>[a.id,station(a.id)]),...World.places.filter(q=>Evropa.start(q)<=Economy.year(s)&&!v.includes(q.id)&&!s.stops.some(a=>a.kind===kind&&a.pid===q.id)).map(q=>[q.id,Evropa.name(q,Economy.year(s))+' · '+q.kind+(q.eu?' · '+q.eu.k:'')]).sort((a,b)=>a[1].localeCompare(b[1],'cs'))];
   const plain=x=>x.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
   function fill(){to.replaceChildren();for(const [key,n] of choices)if(plain(n).includes(plain(input.value))){to.add(new Option(n,key));if(to.length>=90)break}}
   input.oninput=fill;fill();btn(target,'Přidat',()=>{if(to.value&&v.length<16){v.splice(+where.value,0,Number(to.value)||to.value);pos=v.length;draw()}},'add24');
   if(v.join()===L.ids(l).join())return note(p,'Přidej město nebo změň pořadí šipkami. Zaplatíš jen to, co chybí.');
   const q=L.plan(s,l,v);if(q.error)return msg(p,q.error);
   const endpoint=id=>place(G.stop(s,id)||q.stops.find(a=>a.id===id));
   const decimal=n=>n.toLocaleString('cs-CZ',{maximumFractionDigits:1});
   const text=q.edges.map(e=>`${endpoint(e.a)} → ${endpoint(e.b)} · ${decimal(e.km)} km · ${cash(e.cost)}`).concat(q.stops.map(a=>place(a)+' · '+G.stopTypes[a.kind][0]+' · '+cash(G.stopTypes[a.kind][1])));
   msg(p,`Dostavba celkem: ${cash(q.cost)}\n${text.join('\n')}${text.length?'\n':''}Půda ${cash(q.land)} · křížení ${cash(q.crossing)}\nOdhad za rok: tržby ${delta(q.revenue)} · náklady ${delta(q.expenses)}\nOběh ${decimal(L.cycle(q.line))} s (${q.seconds>0?'+':''}${decimal(q.seconds)} s)`);
   note(p,'Stejný vůz pokračuje. Při odebrání právě projížděného úseku začne od první stanice. Za zrušené cesty nic nedostaneš. Případná smlouva o průjezdu končí.');
   confirm(p,()=>done(L.edit(s,l,v)),q.cost?'Potvrdit dostavbu':'Potvrdit úpravu');
  }draw();
 }
 function park(list){const p=open('Stáhnout z provozu');for(const l of list)msg(p,`${l.id} · ${D.name(l)} · ${place(D.where(s,l))} · ${cash(D.fee(l))} za měsíc`);
  note(p,'Linka skončí, trať zůstane. Nedokončená jízda se neproplatí.');confirm(p,()=>done(D.store(s,list),fleet),'Do depa')}
 function picker(parent,l,r,picks,refresh,keep=false){
  const el=select(parent,[],'pick31-'+l.id);el.setAttribute('aria-label','Typ a velikost vozu '+l.id);
  if(keep)el.add(new Option('Ponechat · '+D.name(l)+' · '+l.capacity+' míst',''));
  for(const x of Obnova.offer(s,l,r)){
   const o=new Option(`${x.name} · ${Sizes.words[x.size]} · ${x.capacity} míst · ${cash(x.price)}${x.reason?' · '+x.reason:x.recommended?' · doporučeno':''}`,Obnova.key(x));
   o.disabled=!!x.reason;el.add(o);
  }
  el.value=picks.get(l.id)||'';el.onchange=()=>{picks.set(l.id,el.value);refresh()};return el;
 }
 function move(list){const p=open('Přesunout · '+list.map(l=>l.id).join(', '),fleet),k=D.kind(list[0]);
  const routes=s.lines.filter(l=>D.kind(l)===k&&!list.includes(l));
  const route=select(bar(p),[['','Nová linka po hotové trase'],...routes.map(l=>[l.id,line(l)])],'line24');
  const a=s.stops.filter(x=>x.kind===k&&!x.idle).map(x=>[x.id,station(x.id)]),row=bar(p),from=select(row,a,'from24'),to=select(row,a,'to24');to.selectedIndex=1;
  const payload=bar(p),info=put(p,'div');function update(){const l=routes.find(v=>v.id===+route.value);row.hidden=!!l;row.style.display=l?'none':'';
   const via=l?L.ids(l):[+from.value,+to.value];payload.replaceChildren();
   const opts=l?[l.cargo]:G.options(G.stop(s,via[0]),G.stop(s,via[1]),list[0].vehicle,s);
   const cargo=select(payload,opts.map(x=>[x,x]),'cargo24');if(opts.includes(list[0].cargo))cargo.value=list[0].cargo;
   const picks=new Map();function render(){info.replaceChildren();const r=L.route(s,via);
    if(!r.error&&k==='rail')ui.wires(info,r,()=>move(list));
    if(!r.error)for(const v of list)picker(info,{...v,cargo:cargo.value||v.cargo},r,picks,render,true);
    const q=D.quote(s,list,via,cargo.value,picks);if(q.error)return msg(info,q.error);
    for(const v of q.moves)msg(info,`Vůz ${v.l.id} · ${v.ship?'lodí':'po síti'} · ${Math.round(v.km)} km · ${v.months} měs. · ${cash(v.price)}`);
    note(info,'Z dostupných vozidel vzniknou samostatné spoje. Původní jízdy končí hned.');confirm(info,()=>done(D.move(s,list,via,cargo.value,picks),fleet),'Přesunout za '+cash(q.cost))}
   cargo.onchange=()=>{picks.clear();render()};render()}
  route.onchange=from.onchange=to.onchange=update;update();
 }
 function renewal(){const picks=new Map(),p=open('Obnova vozidel',fleet),r=bar(p);put(r,'span','Starší než');
  const age=select(r,Obnova.ages.map(y=>[y,y+' let']),'age29'),auto=btn(r,'',()=>{on=!on;draw()},'auto29'),box=put(p,'div');let on=!!s.market.auto29;age.value=s.market.auto29||10;
  function draw(){const y=+age.value,q=Obnova.quote(s,y,null,picks);box.replaceChildren();auto.textContent='Automaticky: '+(on?'ano':'ne');
   msg(box,`${q.items.length} vozidel · nákup ${cash(q.price)} − prodej ${cash(q.sale)} = ${cash(q.net)}`);
   note(box,`Nejnovější vhodný typ stejné velikosti, jinak nový kus. Oprava či přesun: ${q.skip}. Automat při uzávěrce nechá rezervu ${cash(10000)}.`);
   const can=q.items.length&&Holding.allowed(s,'transit',Math.max(0,q.net));if(q.items.length&&!can)msg(box,'Na celou výměnu teď nestačí peníze.');
   confirm(box,()=>{s.market.auto29=on?y:null;if(can)Obnova.buy(s,y,null,picks);s.version++;done({},fleet)},can?'Potvrdit výměnu a nastavení':'Uložit nastavení');
   for(const {l,x} of q.items){const entry=card(box);put(entry,'div',`#${l.id} · ${E.age(s,l)} let · ${D.name(l)}`);
    picker(entry,l,l,picks,draw).value=Obnova.key(x)}
  }age.onchange=draw;draw();
 }
 const ui=makePark39(s,{open,btn,put,bar,card,note,msg,confirm,done,select,station,cash,move,park,renewal,fleet,build});
 globalThis.Park39={...ui,fleet,renewal,build};
 function fleet(kind,focus){if(!Object.hasOwn(Zazemi.names,kind))kind="all";
  const p=open("Vozový park"),draw=ui.controls(p,kind,focus);
  const hubs=s.stops.filter(a=>Market.capacity(a)&&Napojeni.hub(s,a));
  if(hubs.length){const list=put(p,'details');put(list,'summary','Uzly firmy · '+hubs.length);
   note(list,'Přestupy a svoz fungují jako u ostatních stanic. Rozšíření zdvojnásobí odbavení této stanice, nikoli vozidla.');
   for(const a of hubs){const box=card(list),cap=Market.capacity(a);put(box,'b',place(a)+' · '+Napojeni.name(s,a)+' · kapacita '+cap);
    if(!a.expanded)btn(box,'Rozšířit na '+cap*2+' · '+cash(Sizes.requirements[a.kind][1]),()=>{
     const q=open('Rozšíření · '+place(a),fleet);msg(q,Sizes.requirements[a.kind][0]+' · '+cash(Sizes.requirements[a.kind][1]));confirm(q,()=>done(G.enlarge(s,a),fleet));
    },'hub26-'+a.id);
   }
  }
  draw((p,v,selected,update)=>{const l=v.l;
   const box=card(p),h=put(box,"label"),c=put(h,"input");box.id="machine39-"+l.id;c.type="checkbox";c.disabled=!!l.transfer;c.onchange=()=>{if(c.checked)selected.add(l);else selected.delete(l);update()};
   put(h,"span",({train:"🚆",tram:"🚋",bus:"🚌",truck:"🚛",ship:"🚢",plane:"✈️"})[E.family[l.vehicle]],"pic39");
   put(h,'b',` ${l.id} · ${G.fleet[l.vehicle][0]} · ${Sizes.current(l).label}`);
   put(box,'div',l.transfer?`${l.transfer.ship?'Lodí':'Přesun'} · ${l.transfer.via.map(i=>station(i)).join(' → ')} · zbývá ${l.transfer.until-s.month} měs.`:l.park?`${D.name(l)} · ${place(l.park)} · ${cash(D.fee(l))}/měs.`:line(l),'route24');
   note(box,`Výroba ${v.made} · ${v.age} let · ${l.wreck?"vrak":l.damage?"poškozený":E.age(s,l)>Sizes.current(l).life?"opotřebený":"v pořádku"} · spolehlivost ${v.reliability} %`);
   put(box,"div",`${v.months} uzavřených měsíců · tržby ${cash(v.sales)} · náklady ${cash(v.cost)} · hodnota ${cash(v.value)}`);
   if(c.disabled)return;const actions=bar(box);if(l.damage){btn(actions,"Opravit",()=>ui.batch([l],"Opravit"));return}
   btn(actions,"Přidělit na linku",()=>move([l]),"move24-"+l.id);
   btn(actions,'Vyměnit',()=>{
    if(!l.park){panel.close();if(!document.getElementById('dispatch').open)document.getElementById('lines').click();swap(l);return}
    const pane=open('Výměna v depu',fleet),picks=new Map(),sum=put(pane,'div');
    const draw=()=>{sum.replaceChildren();const q=Obnova.quote(s,0,l,picks);if(!q.items.length)return;
     msg(sum,`Po výkupu: ${cash(q.net)}`);confirm(sum,()=>done(Obnova.buy(s,0,l,picks)?{}:{error:'Na výměnu chybí peníze.'},fleet),'Potvrdit výměnu')};
    const el=picker(pane,l,l,picks,draw);el.value=Obnova.key(Sizes.current(l));el.onchange();
   },'swap31-'+l.id);
   if(!l.park)btn(actions,'Do depa',()=>park([l]),'park24-'+l.id);
   btn(actions,'Prodat',()=>{const p=open('Prodej vozu '+l.id,fleet);msg(p,`${G.fleet[l.vehicle][0]} · dostaneš ${cash(E.prodej(s,l))}. ${l.park?'':'Linka skončí.'}`);confirm(p,()=>done(D.sell(s,l),fleet))});
  });
 }
 function sell(x){const p=open('Trať a stavby'),objects=[...s.edges,...s.stops];
  if(objects.length){const el=select(bar(p),objects.map(a=>[a.id,(a.idle?'Odstaveno · ':'')+title(a)]),'asset24');if(x)el.value=x.id;
   const row=bar(p),result=put(p,'div');function choose(){const a=objects.find(v=>v.id===+el.value);row.replaceChildren();result.replaceChildren();
    if(a.a&&a.kind==='rail'){const {n,cap,extra,price}=Kapacita.info(s,a);
     msg(result,`Automatické zabezpečení · ${a.double?2:1} × kolej · trať unese ${cap} ${cap===1?'vlak':cap<5?'vlaky':'vlaků'}. V provozu: ${n}. ${extra?'Vlaky čekají!':''}`);
     if(!a.double&&!a.idle&&!a.damage)btn(row,'Druhá kolej · '+cash(price),()=>{result.replaceChildren();msg(result,`Zvýšit kapacitu na ${2*cap} za ${cash(price)}?`);confirm(result,()=>done(Kapacita.double(s,a)?{}:{error:'Nedostatek peněz.'},()=>sell(a)))},'double29');
    }
    const offer=(mode,buyer)=>{result.replaceChildren();review(result,s,a,mode,buyer)};
    for(const b of s.market.firms)btn(row,'Nabídnout: '+b.holding.name,()=>offer('offer',b),'offer24-'+b.market.bot);
    btn(row,'Dražba na trhu',()=>offer('market'),'auction24');btn(row,'Rozebrat na šrot',()=>offer('scrap'),'scrap24');btn(row,a.idle?'Obnovit':'Bez provozu',()=>offer(a.idle?'open':'idle'),'idle24')}
   el.onchange=choose;choose();
  }else note(p,'Zatím nevlastníš stavby.');
  for(const {b,x} of O.offers(s))btn(bar(p),'Koupit · '+b.holding.name+' · '+title(x,b),()=>{const q=open('Dražba · '+b.holding.name,()=>sell());review(q,b,x,'market',s)});
  for(const a of s.plots24||[])btn(bar(p),'Prodat půdu · '+place(a)+' · '+Math.round(a.m2)+' m² · '+cash(O.value(s,a)),()=>{const q=open('Pozemek · '+place(a),()=>sell());msg(q,'Za volnou půdu dostaneš '+cash(O.value(s,a)));confirm(q,()=>done(O.land(s,a),()=>sell()))});
 }
 function review(p,t,x,mode,buyer){const q=O.quote(t,x,mode,buyer);if(q.error)return msg(p,q.error);
  const buy=t!==s;let text=buy?'Zaplatíš '+cash(q.price+q.extra):mode==='idle'?'Údržba '+cash(q.fee)+'/měs.':mode==='open'?'Obnovení zdarma':(mode==='offer'&&q.price<q.ask?'Proticena místo '+cash(q.ask)+' · ':'')+'Dostaneš '+cash(q.price);
  if(q.buyer)text+=' · '+q.buyer.holding.name;
  text+='\n'+[...q.edges,...q.stops].map(a=>title(a,t)).join('\n');
  text+=q.lines.length?'\nSkončí linky: '+q.lines.map(l=>`${l.id} → ${D.name(l)} · ${place(D.where(t,l))}`).join(', '):'\nŽádná linka nekončí.';
  if(q.plots?.length)text+='\nPůda zůstane tobě. Prodej ji zvlášť.';
  msg(p,text);note(p,'Krok zpět je dostupný před dalším pohybem času.');confirm(p,()=>done(O.transact(t,x,mode,buyer)),buy?'Koupit':'Potvrdit');
 }
 function nav(p){const r=put(p,'div',null,'nav24');btn(r,'Vozový park',fleet,'fleet24');btn(r,'Trať a stavby',()=>sell(),'sale24');
  for(const [t,f,redo] of [['Zpět',G.undo,false],['Znovu',G.redo,true]]){const q=G.preview(s,redo);if(!q.error)btn(r,t+' · '+q.name,()=>done(f(s)),redo?'redo24':'undo24')}
  btn(r,'Jak na to',()=>{const b=open('Linky · nápověda');for(const t of ['Mimo stavbu klepni na stanici nebo její bod (zelený vlastní, oranžový cizí). Při překryvu vyber ze seznamu. Zvětšit ukáže cenu, Zmenšit vrátí 45 % ceny stupně. Dlouhé vlaky a velká letadla potřebují stupeň 2 na celé trase. Přetížení závisí i na četnosti a sdíleném provozu. Zpět najdeš ve Stavět před posunem času.','Prodloužit: vyber město a kam ho vložit. Šipkami měň pořadí, křížkem vynech zastávku. Koleje zůstanou. Vůz obsluhuje i mezilehlé cíle.','Po šesti ztrátových měsících zkus menší vůz nebo jiné zastávky. Ve Vozovém parku můžeš dát vůz do depa a vybrat novou trasu. Nejdřív ji postav. Přes moře a mezi oddělenými sítěmi platíš i loď.','Prodat trať: porovnej nabídku kupce, dražbu, šrot a odstavení. Samostatně lze zpeněžit půdu. Tady také najdeš trasy soupeřů. Před potvrzením zkontroluj dotčené linky.','Ceny jsou v korunách aktuálního roku, v závorce v cenách roku 1900. Oběh je v sekundách při základní rychlosti. Zpět použij hned, než pustíš čas.'])msg(b,t)});
 }
 function actions(l,row,buttons){const lost=l.loss>=6;
  const text=put(row,'div',line(l)+(l.via?' · tržby po úsecích: '+l.paths.map((_,i)=>cash(l.segments[i]||0)).join(' / '):''),'route24');row.insertBefore(text,buttons);
  if(lost){const warn=put(row,'div',`Linka prodělává ${l.loss} měsíců v řadě. Zkus jiné zastávky nebo menší vůz.`,'warn24');row.insertBefore(warn,buttons)}
  const r=put(row,'div',null,'nav24');row.insertBefore(r,buttons);btn(r,'Prodloužit',()=>editor(l,true),'extend24-'+l.id);btn(r,'Upravit zastávky',()=>editor(l,false),'edit24-'+l.id);btn(r,'Do depa',()=>park([l]));
  if(D.kind(l)==='rail')ui.wires(r,l,refresh);
  if(lost){btn(r,'Změnit velikost',()=>swap(l));btn(r,'Zrušit linku',()=>park([l]));btn(r,'Prodat trať',()=>sell(s.edges.find(e=>l.edges.includes(e.id))||G.stop(s,l.a)),'loss24-'+l.id)}
 }
 return {nav,actions,sell};
};
