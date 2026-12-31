'use strict';
globalThis.makePress=function(api,{open,office,save,deals}){
 const s=api.game,d=document.getElementById('edition'),n=document.getElementById('newsFlash');
 const el=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e};
 function button(parent,text,id,fn){const b=el(parent,'button',text);b.id=id;b.onclick=fn;return b}
 function go(a){d.close();const k=document.getElementById('branch');k.value='';k.onchange();if(a.action===-1)document.getElementById('lines').click();else{open(a.action);if(a.action===6)deals.card(a.firm)}}
 let frame,seen,source,until=0;
 function show(article,archive=false){
  office.close();const list=Press.issue(s),a=article||list[0],p=Transport.place(a.pid),year=1900+Math.floor(a.month/12);
  d.replaceChildren();d.className=Press.style(year);const top=el(d,'header');
  button(top,archive?'Dnešní list':'Archiv · '+s.press.archive.length,'archive20',()=>show(null,!archive));
  const freq=el(top,'select');freq.id='frequency20';freq.setAttribute('aria-label','Upozornění na zprávy');
  for(const name of ['Jen archiv','Důležité','Všechny'])freq.add(new Option(name));freq.selectedIndex=s.press.frequency;freq.onchange=()=>{s.press.frequency=freq.selectedIndex;save()};
  button(top,'Zavřít','close20',()=>d.close());
  el(d,'h1',Press.title(p));el(d,'div',`${p.name}   ◆   ${a.month%12+1} / ${year}   ◆   ${archive?'Archiv':year>=2050?'Přenos ze sítě':year>=2000?'Zpravodajský web':'Městské vydání'}`,'dateline');
  frame=null;
  if(archive){if(!s.press.archive.length)el(d,'p','Zatím nevyšlo žádné mimořádné vydání.');s.press.archive.forEach((v,i)=>button(d,`${v.month%12+1}/${1900+Math.floor(v.month/12)} · ${Transport.place(v.pid).name} · ${v.headline}`,'edition'+i,()=>show(v)).className='backIssue')}
  else{
   if(!article||['Zakázky','Doprava'].includes(a.tag)){
    const jobs=Zakazky.list(s).filter(j=>!j.declined||j.owner!==null),count=Zakazky.active(s,-1);
    if(jobs.length){const board=el(d,'div','','jobs27');el(board,'strong',`Zakázky · přijaté ${count}/3`);
     for(const [i,j] of jobs.entries()){
      const r=el(board,'div'),left=el(r,'div'),reward=Zakazky.prize(j),price=n=>Ceny.castka(n,Economy.year(s));
      el(left,'b',`${Transport.place(j.pid).name} · ${Zakazky.label(j)} · ${j.n.toLocaleString('cs-CZ')} / ${Zakazky.target(j).toLocaleString('cs-CZ')}${Demand.human(j.cargo)?'':' t'}`);
      el(left,'small',`${j.state?'Platí stát · ':''}Odvézt do ${Zakazky.date(j)} · +${price(reward)} · pokuta ${price(reward/10)}`);
      if(j.owner==null){const choices=el(r,'span','','choice32');const b=button(choices,'Přijmout','job27-'+i,()=>{if(Zakazky.take(s,j))save();show()});b.disabled=count>=3;if(j.state)button(choices,'Odmítnout','no32-'+i,()=>{if(Zakazky.decline(s,j))save();show()})}
      else el(r,'strong',j.owner===-1?'Tvoje':Market.names[j.owner][0]);
     }
    }
   }
   const main=el(d,'section');el(main,'strong',a.tag);el(main,'h2',a.headline);
   if(year>=1925&&api.local?.place===p&&year===Economy.year(s)){frame=el(main,'canvas');frame.width=784;frame.height=300;el(main,'small','Pohled do města · snímek ze hry')}
   el(main,'p',a.text);button(main,({'-1':'Vybrat linku',1:'Bilance',2:'Éry',5:'Otevřít sítě',6:'Karta firmy',7:'Bezpečnost a opravy'})[a.action]||'Do firmy','action20',()=>go(a));
   if(!article)for(const other of list.slice(1))button(d,other.headline,'more20-'+list.indexOf(other),()=>show(other)).className='backIssue';
   if(article)button(d,'Dnešní list','today20',()=>show());
  }
  if(!d.open)d.showModal();d.scrollTop=0;n.hidden=true;
 }
 function afterDraw(){if(!frame||!d.open)return;const c=api.renderer.domElement,h=Math.min(c.height,c.width*frame.height/frame.width),w=h*frame.width/frame.height;
  frame.getContext('2d').drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,frame.width,frame.height);frame=null}
 function update(){Press.focus.set(s,api.local?.place);const a=s.press.archive[0];
  if(source!==s.press){source=s.press;seen=a;n.hidden=true}
  if(a!==seen){seen=a;if(a&&s.press.frequency&&(s.press.frequency===2||a.action===7||a.action===6||a.tag.startsWith('Technika')||a.tag==='Doprava'||a.tag==='Hospodářství'||a.tag==='Historie'||a.tag==='Provoz')){
    n.textContent=Press.title(Transport.place(a.pid))+'   /   '+a.headline;n.onclick=()=>show(a);n.hidden=false;until=performance.now()+14000;
  }}if(!n.hidden&&performance.now()>until)n.hidden=true;
 }
 return {show,update,afterDraw};
};
