'use strict';
// Jediný seznam na společném trhu. Přeprava se připisuje až po vyložení.
globalThis.Zakazky=(()=>{
 const root=s=>s.market.bot==null?s:Market.others(s)[0]||s;
 const owner=s=>s.market.bot??-1;
 const cargoes=['cestující','pošta','uhlí','ocel','palivo','mouka','obilí','stroje'];
 const target=j=>Demand.human(j.cargo)?10000:500;
 const prize=j=>(Demand.human(j.cargo)?1200:2000)*(j.state==='army'?2:j.state==='rebuild'?1.5:1);
 function label(j){if(!j.state)return j.cargo;
  const name=j.cargo===Transport.people?(j.state==='army'?'vojáci · cestující':'pracovníci · cestující'):['obilí','mouka'].includes(j.cargo)?'zásoby · '+j.cargo:j.cargo;
  return (j.state==='army'?'Armáda':'Obnova')+' · '+name;
 }
 function kind(s,pid){const z=Valky.at(s,pid);return !s.safety.accidents||!z.level?null:z.after?(z.level===2?'rebuild':null):'army'}
 function offer(s,jobs){if(!Valky.active(s)||!s.safety.accidents)return;
  const due=s.month+12-s.month%12;
  let free=3-jobs.filter(j=>j.state).length;
  function add(pid,cargo){if(free<=0||!cargoes.includes(cargo))return;
   const state=kind(s,pid);if(!state||jobs.some(j=>j.state&&j.pid===pid&&j.cargo===cargo))return;
   jobs.splice(jobs.filter(j=>j.state).length,0,{state,pid,cargo,from:s.month,due,n:0,owner:null});free--;
  }
  for(const t of [s,...s.market.firms])for(const l of t.lines){if(!free)return;
   for(const c of Smes.active(l))add(Transport.stop(t,l.a).pid,c);
  }
  add(Press.current(s).id,Transport.people);
  for(const a of s.stops)add(a.pid,Transport.mail);
  for(const p of World.sites){if(!free)break;add(p.id,p.kind)}
 }
 function decline(s,j){if(!s.press.jobs?.includes(j)||!j.state||j.owner!==null)return false;j.declined=true;return true}
 const active=(s,id)=>s.press.jobs.filter(j=>j.owner===id).length;
 const date=j=>`${(j.due-1)%12+1}/${1900+Math.floor((j.due-1)/12)}`;
 function list(s){if(s.market.bot!=null)return [];
  const jobs=s.press.jobs??=[];
  if(!s.safety.accidents)for(let i=jobs.length-1;i>=0;i--)if(jobs[i].state)jobs.splice(i,1);
  if(s.press.offerMonth!==s.month&&(s.month%12===0||s.press.offerMonth==null))offer(s,jobs);
  if(s.month+12>Economy.END||s.press.offerMonth===s.month)return jobs;
  s.press.offerMonth=s.month;
  const pairs=[['Praha',Transport.people],['Polabí','obilí'],['Slezsko','uhlí'],['Holešovický mlýn','mouka']].map(([n,c])=>[World.get(n).id,c]);
  for(const t of [s,...s.market.firms])for(const l of t.lines){const pid=Transport.stop(t,l.a).pid;if(l.cargo===Transport.people||Transport.recipes[l.cargo]||Transport.products.includes(l.cargo))pairs.push([pid,l.cargo])}
  // Při obměně dej příležitost i novým městům a již obsluhovaným místům.
  for(let i=0;i<pairs.length&&jobs.filter(j=>!j.state).length<4;i++){
   const [pid,cargo]=pairs[(i+Math.floor(s.month/3))%pairs.length];if(jobs.some(j=>!j.state&&j.pid===pid&&j.cargo===cargo))continue;
   jobs.push({pid,cargo,from:s.month,due:s.month+12,owner:null,n:0});
  }return jobs;
 }
 function take(t,j){const s=root(t);if(!s.press.jobs?.includes(j)||j.owner!==null||j.declined&&t===s||j.state&&kind(s,j.pid)!==j.state||s.month>=j.due||active(s,owner(t))>=3||t.market.lost)return false;
  j.owner=owner(t);return true;
 }
 function finish(t,j,ok){const s=root(t),amount=ok?prize(j):prize(j)/10;
  s.press.jobs.splice(s.press.jobs.indexOf(j),1);Economy.book(t,ok?'sales':'run',amount);
  Press.publish(s,{rival:t!==s,month:s.month,pid:j.pid,tag:'Zakázky',headline:(ok?'Splněno':'Po termínu')+' · '+Transport.place(j.pid).name,
   text:`${t.holding.name} · ${label(j)} · ${ok?'odměna':'pokuta'} ${Press.money(Ceny.nominal(amount,Economy.year(t)))}.`,action:1});
 }
 function delivery(t,pid,cargo,n){const j=root(t).press.jobs?.find(x=>x.owner===owner(t)&&x.pid===pid&&x.cargo===cargo);
  if(j&&(!j.state||t.safety.accidents)&&t.month<j.due&&(j.n+=n)>=target(j))finish(t,j,true);
 }
 function settle(t){const s=root(t);for(const j of [...s.press.jobs||[]])if((!j.state||s.safety.accidents)&&j.owner===owner(t)&&j.due<=t.month+1)finish(t,j,false)}
 function close(s){if(s.market.bot!=null)return;
  s.press.jobs=(s.press.jobs||[]).filter(j=>(!j.state||s.safety.accidents)&&s.month<j.due&&(j.owner==null||j.owner===-1||s.market.firms.some(b=>owner(b)===j.owner)));
  if(s.month===1||s.month%3===0)list(s);
  if(!s.racing)return;
  for(const b of s.market.firms){
   // Zemědělský soupeř smí pro volnou zakázku investovat, nikoliv obdržet trať zdarma.
   if(owner(b)===2&&b.cash>80000&&!b.lines.some(l=>l.cargo==='obilí')){
    const grain=s.press.jobs.find(x=>x.owner==null&&x.pid===World.get('Polabí').id&&x.cargo==='obilí'&&s.month>x.from&&x.due-s.month>=6);
    if(grain&&active(s,owner(b))<3){const q={x:.4,z:.3},l=Market.buildRoute(b,Transport.place(grain.pid),q,World.get('Holešovický mlýn'),q,'truck','obilí');
     if(l)l.full=true;
    }
   }
   for(const l of b.lines)if(l.held>=Economy.MONTH){l.full=false;l.held=0}
   const j=s.press.jobs.find(x=>x.owner==null&&(s.month>x.from||x.declined)&&x.due-s.month>=5&&b.lines.some(l=>Smes.serves(l,x.cargo)&&Transport.stop(b,l.a).pid===x.pid&&!Safety.blocked(b,l)));
   if(j&&take(b,j))Press.publish(s,{rival:true,pid:j.pid,month:s.month,tag:'Zakázky',headline:Transport.place(j.pid).name+' vybírá dopravce',text:`Zakázku na přepravu (${label(j)}) získává ${b.holding.name}.`,action:0});
  }
 }
 function validate(s,check,int,arr){check(s.press.offerMonth===undefined||int(s.press.offerMonth,s.month));const a=s.press.jobs;if(a===undefined)return;
  check(arr(a,7)&&a.filter(j=>j.state).length<=3&&a.filter(j=>!j.state).length<=4&&new Set(a.map(j=>[!!j.state,j.pid,j.cargo].join(":"))).size===a.length);
  for(const j of a){
   check(Transport.place(j.pid)&&int(j.from,s.month)&&j.due>s.month&&j.due<=Economy.END&&int(j.n,target(j)-1)&&(j.owner===null?!j.n:(j.owner===-1||int(j.owner,5))&&active(s,j.owner)<=3));
   if(j.state!==undefined)check(j.state&&j.state===kind(s,j.pid)&&j.due===j.from+12-j.from%12&&cargoes.includes(j.cargo)&&(j.declined===undefined||j.declined===true));
   else check([Transport.people,...Object.keys(Transport.recipes),...Transport.products].includes(j.cargo)&&j.due===j.from+12);
  }
 }
 return {list,take,label,decline,target,prize,active,date,delivery,settle,close,validate};
})();
