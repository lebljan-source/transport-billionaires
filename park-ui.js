'use strict';
// TB-39: společné ovládání z mapy, novin i z Linky → Vozový park.
globalThis.makePark39=function(s,{open,btn,put,bar,card,note,msg,confirm,done,select,station,cash,move,park,renewal,fleet,build}){
 const Z=Zazemi,G=Transport,D=Depo,E=Economy,all=()=>D.all(s),names=Z.names;
 function wires(p,r,again){const q=Z.wire(s,r);if(q.cost)btn(p,'Elektrifikovat za '+cash(q.cost),()=>done(Z.wire(s,r,true),again),'wire39-'+(r.id||0));else if(!q.error)note(p,'⚡ Elektrifikováno')}
 function shop(kind,id,stop){
  const p=open(names[kind]+' · nový stroj',()=>fleet(kind)),sites=s.stops.filter(a=>a.kind===kind&&!a.idle);
  if(!sites.length){msg(p,'Nejdřív potřebuješ stanici. Zvol na mapě místo pro stavbu.');btn(p,'Stavět',()=>{panelClose();build(({rail:'station',road:'busStop'})[kind]||kind)},'build39');return}
  const at=select(bar(p),sites.map(a=>[a.id,station(a.id)+(a.yard?' · '+names[kind]:' · bez zázemí')]),'site39');if(stop)at.value=stop;
  const model=select(bar(p),Object.keys(E.fleet).filter(k=>E.fleet[k][1]===kind&&E.since[k]<=E.year(s)).map(k=>[k,E.fleet[k][0]]),'model39');if(id)model.value=id;
  const v=put(p,'div');function render(){v.replaceChildren();const a=G.stop(s,+at.value);
   if(!a.yard){msg(v,'Na parcele stanice je místo. Základní hala je v ceně stanice.');btn(v,'Postavit · '+names[kind]+' zdarma',()=>{a.yard=true;G.settle(s);shop(kind,model.value,a.id)},'yard39');return}
   if(!model.value)return msg(v,'Zatím není v nabídce žádný stroj.');
   if(model.value==='electric')note(v,'Lokomotivu můžeš odstavit i bez troleje. Před vypravením elektrifikuj trať.');
   for(const x of Sizes.list(s,model.value).sort((a,b)=>Number(b.size==='M')-Number(a.size==='M'))){const c=card(v);put(c,'b',`${x.size} · ${x.label}`);put(c,'div',`Kapacita ${x.capacity} · ${x.speed} km/h · stání ${cash(D.fee({vehicle:x.id,size:x.size,cars:x.cars}))}/měs.`);
    btn(bar(c),'Koupit za '+cash(x.price),()=>{const l=Z.buy(s,a,x.id,x.size,x.cars);done(l,()=>fleet(kind,l.id))},'buy39-'+x.size).disabled=!Holding.allowed(s,'transit',x.price);
   }
  }at.onchange=model.onchange=render;render();
 }
 function panelClose(){for(const id of ['sprava24','dispatch','office'])document.getElementById(id)?.close()}
 function batch(list,mode,target){const p=open(mode+' · '+list.length,()=>fleet()),q=Z.batch(s,list,mode,false,target);
  if(target==='electric')for(const l of list)wires(p,l,()=>batch(list,mode,target));
  if(q.error)return msg(p,q.error);msg(p,q.detail+'\n'+(q.cost<0?'Dostaneš ':'Zaplatíš ')+cash(Math.abs(q.cost)));
  confirm(p,()=>done(Z.batch(s,list,mode,true,target),fleet),mode)
 }
 function controls(p,kind,focus){
  const tabs=bar(p);tabs.classList.add('tabs39');for(const [k,t] of Object.entries({all:'Vše',...names}))btn(tabs,t+' · '+all().filter(l=>k==='all'||D.kind(l)===k).length,()=>fleet(k),'kind39-'+k).setAttribute('aria-pressed',String(k===kind));
  const tools=bar(p);btn(tools,'+ Nový stroj',()=>kind==='all'?choose():shop(kind),'new39').className='ok24';btn(tools,'Obnovit staré',renewal,'renew29');
  if(E.year(s)>=2040&&!s.robot39)btn(tools,'Robotizace',robots,'robots39');
  const box=put(p,'details');box.open=innerWidth>=650;put(box,'summary','Řazení a filtry');
  const filters=bar(box),ls=all().filter(l=>kind==='all'||D.kind(l)===kind),sort=select(filters,[['id','Podle čísla'],['age','Od nejstaršího'],['net','Od nejztrátovějšího'],['value','Podle hodnoty']],'sort39'),route=select(filters,[['','Všechny linky'],['park','Odstavené'],...ls.filter(l=>!l.park).map(l=>[l.id,l.id+' · '+station(l.a)+' → '+station(l.b)])],'route39'),age=select(filters,[[0,'Všechny ročníky'],[5,'5 let a více'],[10,'10 let a více'],[20,'20 let a více']],'age39');
  const label=put(filters,'label'),loss=put(label,'input');loss.type='checkbox';loss.id='loss39';label.append(' Ztrátové');
  const selected=new Set(),r=bar(p),buttons=[['Přidělit na linku',move,'bulk24'],['Do depa',park],...['Vyměnit','Opravit','Prodat','Sešrotovat'].map(m=>[m,l=>batch(l,m)])].map(([m,fn,id])=>btn(r,m,()=>fn([...selected]),id));
  const body=put(p,'div');
  function update(){const list=[...selected];r.style.display=list.length?'flex':'none';for(const b of buttons)b.disabled=!list.length;buttons[0].disabled||=list.some(l=>l.damage||D.kind(l)!==D.kind(list[0]));buttons[1].disabled||=list.some(l=>l.park||l.damage)}
  function draw(row){selected.clear();update();body.replaceChildren();const rows=ls.map(l=>Z.row(s,l)).filter(v=>v.age>=+age.value&&(!loss.checked||v.net<0)&&(!route.value||(route.value==='park'?v.l.park:v.l.id===+route.value)));
   rows.sort((a,b)=>(b.l.id===focus)-(a.l.id===focus)||(sort.value==='id'?a.l.id-b.l.id:sort.value==='net'?a.net-b.net:b[sort.value]-a[sort.value]));
   if(!rows.length)msg(body,'Výběru neodpovídá žádný stroj.');for(const v of rows)row(body,v,selected,update);
   for(const f of [sort,route,age,loss])f.onchange=()=>draw(row);
  }return draw;
 }
 function choose(){const p=open('Vyber zázemí',fleet);for(const [k,t] of Object.entries(names))btn(bar(p),t,()=>shop(k))}
 function robots(){const p=open('Robotizace dep a překladišť',fleet);msg(p,'Pro celou firmu: provoz vozidel −15 %, spolehlivost +3 body (nejvýše 99 %).');confirm(p,()=>done(Z.robot(s),fleet),'Investovat '+cash(Z.robotPrice))}
 return {shop,controls,wires,batch,robots};
};
