'use strict';
globalThis.makePress=function(api,{ops,open,office,save,deals}){
 const s=api.game,d=document.getElementById('edition'),n=document.getElementById('newsFlash');
 const el=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
 function button(parent,text,id,fn){const b=el(parent,'button',text);b.id=id;b.onclick=fn;return b}
 function techIndex(){
  const p=Press.current(s);d.replaceChildren();const h=el(d,"header");button(h,"Dnešní list","today20",()=>show());button(h,"Zavřít","close20",()=>d.close());
  el(d,"h2","Technika · dostupná do roku "+Economy.year(s));
  for(const t of Technika.list(s,p))button(d,t.year+" · "+t.title,"read39-"+t.id,()=>show(Technika.article(s,p,t))).className="backIssue";
  d.scrollTop=0;
 }
 function technical(a){const id=a.tech39;if(!id)return;
  const t=Technika.list(s,Transport.place(a.pid)).find(t=>t.id===id);
  const [op,key]=(t?.target||(typeof id==="string"&&id.startsWith("old-")?"renew:"+id.slice(4):"lines")).split(":");
  const label={buy:"Koupit do zázemí",fleet:"Vozový park",renew:"Vyměnit starší stroje",robots:"Robotizovat",build:"Stavět",orbit:"Vybrat start",ads:"Objednat reklamu",lines:"Vybrat trať",space:"Vybrat letiště"}[op];
  return {label,run(){
   if(op==="buy")return Park39.shop(Economy.fleet[key][1],key);
   if(op==="renew"){const ls=s.lines.filter(l=>Technika.successor(s,l,key));return ls.length?Park39.batch(ls,"Vyměnit",key):Park39.fleet()}
   if(op==="robots")return s.robot39?Park39.fleet():Park39.robots();
   if(op==="fleet")return Park39.fleet(key);
   if(op==="build"){if(Realty.types[key])api.fly(Transport.place(a.pid),3);return Park39.build(key)};
   if(op==="ads"){open(0);return document.getElementById("ads26").click()}
   if(op==="orbit"){open(5);return document.getElementById("launch-"+key)?.scrollIntoView({block:"center"})}
   if(op==="space")return open(2);
   document.getElementById("lines").click();
  }};
 }
 function go(a){d.close();const k=document.getElementById('branch');k.value='';k.onchange();if(a.risk40)return Capital40.article(Transport.place(a.pid));if(a.tech39)return technical(a).run();if(a.action===-1)document.getElementById('lines').click();else{open(a.action);if(a.action===6&&!a.former&&a.firm!=null)deals.card(a.firm)}}
 let frame,seen,source,until=0,flash,filter=0,resume=false,swipe;
 const pause=document.getElementById('pause');
 const archive=()=>s.press.archive;
 function paint(){
  const count=archive().filter(x=>!x.read).length;
  n.classList.toggle('hot',!!flash);
  n.textContent='📰 '+(flash?flash.headline:(!count?'Noviny':(innerWidth>700?'Noviny · ':'')+count));
  n.title='Noviny · nepřečtené: '+count+(flash?' · '+flash.headline:'');n.setAttribute('aria-label',n.title);
 }
 n.onclick=()=>show(flash||archive().find(a=>!a.read)||null);
 pause.addEventListener('click',()=>{resume=false});
 function finish(){
  if(resume&&ops.paused)pause.click();resume=false;
  if(history.state?.edition35)history.back();
 }
 d.addEventListener('close',()=>{if(!d.open)finish()});
 addEventListener('popstate',()=>{if(d.open)d.close()});
 d.addEventListener('click',e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
 d.addEventListener('touchstart',e=>{swipe=e.touches.length===1?e.touches[0]:null},{passive:true});
 d.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(swipe&&t.clientX-swipe.clientX>86&&Math.abs(t.clientY-swipe.clientY)<42)d.close();swipe=null},{passive:true});
 function selector(parent,label,id,options,index,change){const l=el(parent,'label',label+' '),b=el(l,'select');b.id=id;
  for(const name of options)b.add(new Option(name));b.selectedIndex=index;b.onchange=()=>change(b.selectedIndex);return b}
 function show(article,archive=false){
  office.close();const list=Press.issue(s),a=article||list[0],p=Transport.place(a.pid),year=1900+Math.floor(a.month/12);
  d.replaceChildren();d.className=Press.style(year);const top=el(d,'header');
  button(top,archive?'Dnešní list':'Archiv · '+s.press.archive.length,'archive20',()=>show(null,!archive));
  button(top,'Zavřít','close20',()=>d.close());
  button(d,'Technika · všechny ročníky','index39',techIndex).className='backIssue';
  if(!archive){const item=s.press.archive.find(x=>x===a||!article&&x.pid===a.pid&&x.headline===a.headline&&Math.floor(x.month/12)===Math.floor(a.month/12));if(item&&!item.read){item.read=true;save()}}
  const options=el(d,'div','','options35');
  if(archive){
   selector(options,'Filtr','filter35',Press.filters,filter,i=>{filter=i;show(null,true)});
   button(options,'Označit vše jako přečtené','all35',()=>{for(const x of s.press.archive)x.read=true;save();show(null,true)});
  }else if(!article){
   selector(options,'Zprávy','frequency20',['Jen archiv','Důležité','Všechny'],s.press.frequency,i=>{s.press.frequency=i;save()});
   selector(options,'Pauza','pause35',['Nikdy','Můj majetek','Vše důležité'],s.press.pause,i=>{s.press.pause=i;save()});
  }
  el(d,'h1',Press.title(p));el(d,'div',`${p.eu?Evropa.name(p,year):p.name}   ◆   ${a.month%12+1} / ${year}   ◆   ${archive?'Archiv':year>=2050?'Přenos ze sítě':year>=2000?'Zpravodajský web':'Městské vydání'}`,'dateline');
  frame=null;
  if(archive){const rows=s.press.archive.filter(v=>Press.matches(v,filter));
   if(!rows.length)el(d,'p','Žádné zprávy v tomto výběru.');
   rows.forEach(v=>button(d,`${v.read?'✓':'●'} ${v.month%12+1}/${1900+Math.floor(v.month/12)} · ${Transport.place(v.pid).name} · ${v.headline}`,'edition'+s.press.archive.indexOf(v),()=>show(v)).className='backIssue '+(v.read?'read':'unread'))}
  else{
   if(!article){
    const jobs=Zakazky.list(s).filter(j=>!j.declined||j.owner!==null),count=Zakazky.active(s,-1);
    if(jobs.length){const board=el(d,'div','','jobs27');el(board,'strong',`Zakázky · přijaté ${count}/3`);
     for(const [i,j] of jobs.entries()){
      const r=el(board,'div'),left=el(r,'div'),reward=Zakazky.prize(j),price=n=>Ceny.castka(n,Economy.year(s));
      el(left,'b',`${Transport.place(j.pid).name} · ${Zakazky.label(j)} · ${j.n.toLocaleString('cs-CZ')} / ${Zakazky.target(j).toLocaleString('cs-CZ')}${Demand.human(j.cargo)?'':' t'}`);
      el(left,'small',`${j.state?'Platí stát · ':''}Odvézt do ${Zakazky.date(j)} · +${price(reward)} · pokuta ${price(reward/10)}`);
      if(j.owner==null){const choices=el(r,'span','','choice32');const b=button(choices,'Přijmout','job27-'+i,()=>{if(Zakazky.take(s,j))save();show()});b.disabled=count>=3;if(j.state)button(choices,'Odmítnout','no32-'+i,()=>{if(Zakazky.decline(s,j))save();show()})}
      else el(r,'strong',j.owner===-1?'Tvoje':s.market.firms.find(b=>b.market.bot===j.owner)?.holding.name||'Bývalý dopravce');
     }
    }
   }
   const main=el(d,'section');el(main,'strong',a.tag);el(main,'h2',a.headline);
   if(year>=1925&&api.local?.place===p&&year===Economy.year(s)){frame=el(main,'canvas');frame.width=784;frame.height=300;el(main,'small','Pohled do města · snímek ze hry')}
   el(main,'p',Press.paragraph(s,a).join(' \n\n'));const bar=el(main,'div','','actions35');button(bar,a.risk40?'Riziko a majetek':technical(a)?.label||({'-1':'Vybrat linku',1:'Bilance',2:'Éry',5:'Otevřít sítě',6:'Karta firmy',7:'Bezpečnost a opravy'})[a.action]||'Do firmy','action20',()=>go(a));
   button(bar,'Přejít na místo','place35',()=>{d.close();api.fly(p)});
   if(a.action!==6)button(bar,'Karta firmy','firm35',()=>go({action:0}));
   if(a.action===7)button(bar,'Sjednat pojištění','insurance35',()=>{go(a);document.getElementById('safe-liability')?.scrollIntoView({block:'center'})});
   if(!article)for(const other of list.slice(1))button(d,other.headline,'more20-'+list.indexOf(other),()=>show(other)).className='backIssue';
   if(article)top.insertBefore(button(top,'Dnešní list','today20',()=>show()),top.children[1]);
  }
  if(!d.open){d.showModal();if(!history.state?.edition35)history.pushState({edition35:true},'')}d.scrollTop=0;flash=null;paint();
 }
 function afterDraw(){if(!frame||!d.open)return;const c=api.renderer.domElement,h=Math.min(c.height,c.width*frame.height/frame.width),w=h*frame.width/frame.height;
  frame.getContext('2d').drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,frame.width,frame.height);frame=null}
 function update(){Press.focus.set(s,api.local?.place);const a=s.press.archive[0];
  if(source!==s.press){source=s.press;seen=a;flash=null;filter=0;resume=false;paint()}
  if(a!==seen){
   const event=Press.arrival(s.press,seen);seen=a;
   if(event.flash){flash=event.flash;until=performance.now()+5500}
   if(event.stop&&!ops.paused&&!d.open){pause.click();resume=true}
   paint();
  }
  if(flash&&performance.now()>=until){flash=null;paint()}
 }
 return {show,update,afterDraw};
};
