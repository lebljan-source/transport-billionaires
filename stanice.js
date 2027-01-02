'use strict';
// TB-38. Stupeň II má pořád význam příznaku z TB-18, i ve starých profilech.
globalThis.Stanice=(()=>{
 const level=a=>a.third?3:a.expanded?2:1;
 const base={road:4,rail:6,air:3,sea:4};
 const cap=(a,n=level(a))=>base[a.kind]*n;
 const lines=(s,a)=>s.lines.filter(l=>(l.via||[l.a,l.b]).includes(a.id));
 const weight=ls=>ls.reduce((sum,l)=>sum+(l.frequency??1),0);
 const kind=(s,a)=>a.tramStop?'Tramvajová zastávka':a.kind==='rail'&&Napojeni.cargo(s,a)?'Nákladové nádraží':Transport.stopTypes[a.kind][0];
 const large=l=>l.size==='L'&&!['bus','tram'].includes(Economy.family[l.vehicle]);
 function load(s,a){
  if(a.kind==='road')return weight(lines(s,a));
  let used=0;
  for(const t of [s,...Market.others(s)])for(const k of t.lines)if((k.via||[k.a,k.b]).some(i=>{const x=Transport.stop(t,i);return x.pid===a.pid&&x.kind===a.kind}))used+=k.frequency??1;
  return used;
 }
 function card(s,a){
  const ls=lines(s,a),used=load(s,a),capacity=cap(a),over=used>capacity;
  return {a,kind:kind(s,a),level:level(a),capacity,lines:ls,used,over,offer:over&&level(a)<3};
 }
 // Přidávaná plocha v osách modelu, ne celý starý obrys (starým stavbám zůstává výjimka).
 function conflict(s,a,n){
  const G=Transport,p=G.place(a.pid),dir=a.dir??a.face??0,sea=a.kind==='sea',air=a.kind==='air',rail=a.kind==='rail';
  const others=Market.others(s),step=n-1;
  const monuments=p.pop?Monuments.active(p,Economy.year(s)).map(({model},j)=>{const [x,z]=Corridor.pozice[model]||[.43+j*.53,-.42];return {x,z}}):[];
  for(const sign of [-1,1])for(let i=-4;i<=4;i++){
   const u=air?sign*(.34+step*.04):sea?i*.034:i*(rail?.044:.024),v=air?i*.015:sea?sign*step*.115:-step*.10;
   const q=G.exit({...G.exit({...a,dir},u),dir:dir+2},v);
   if(!sea&&World.wet(p,q.x,q.z))return 'Rozšíření zasahuje do vody.';
   if(monuments.some(t=>G.dist(q,t)<.105))return 'Překáží městská dominanta.';
   if(Realty.conflict(s,p,q,.03))return 'Překáží budova.';
   if(s.stops.some(t=>t.id!==a.id&&t.pid===a.pid&&G.dist(t,q)<.105))return 'Překáží jiná stanice.';
   if(others.some(t=>t.assets.some(b=>b.pid===a.pid&&Realty.covers(b,q.x,q.z,.03))||t.stops.some(b=>b.pid===a.pid&&G.dist(q,b)<.12)))return 'Cizí pozemek nebo stanice.';
  }
 }
 function preview(s,a,delta){
  if(!s.stops.includes(a)||a.idle||s.market.lost||s.month>=Economy.END)return {error:'Stanici nelze upravit.'};
  const next=level(a)+delta,ls=lines(s,a);
  if(Math.abs(delta)!==1||next<1||next>3)return {error:'Stanice má tři stupně.'};
  const capacity=cap(a,next);
  if(delta<0){
   if(Math.max(ls.length,weight(ls))>capacity)return {error:'Nejdřív uber linky nebo spoje.'};
   if(next<2&&ls.some(large))return {error:'Velké vozidlo vyžaduje alespoň stupeň 2.'};
  }else{const error=conflict(s,a,next);if(error)return {error}}
  const price=Sizes.requirements[a.kind][1]*(Math.max(next,level(a))-1);
  return {next,capacity,cost:delta>0?price:-Math.floor(price*.45)};
 }
 function change(s,a,name,cost,fn){
  const b={...a};fn(b);
  Linky.change(s,name,cost,()=>{
   s.stops[s.stops.indexOf(a)]=b;
   if(cost>0){Holding.debit(s,'transit',cost);Economy.book(s,'investment',cost)}
   if(cost<0)Economy.book(s,'resale',-cost);
  });return {stop:b,cost};
 }
 function resize(s,a,delta){
  const r=preview(s,a,delta);if(r.error)return r;
  if(r.cost>0&&!Holding.allowed(s,'transit',r.cost))return {error:'Chybí peníze.'};
  return change(s,a,delta>0?'Zvětšit stanici':'Zmenšit stanici',r.cost,b=>{
   if(r.next>1)b.expanded=true;else delete b.expanded;
   if(r.next===3)b.third=true;else delete b.third;
  });
 }
 function rename(s,a,text){
  const label=text.trim();if(!s.stops.includes(a)||!label||label.length>36||/[<>\x00-\x1f]/.test(label))return {error:'Zadej název do 36 znaků bez < a >.'};
  return change(s,a,'Přejmenování',0,b=>b.label38=label);
 }
 function bot(s){
  if(s.market.bot==null)return;
  for(const a of s.stops){if(level(a)===3||load(s,a)<cap(a)*.8)continue;
   const r=preview(s,a,1);if(!r.error&&s.cash>2*r.cost&&!resize(s,a,1).error)return;
  }
 }
 // Průmět dodá kamera. Blízké značky nabídneme společně, nikoli první podle ID.
 function hits(s,d,city,project,x,y){
  const found=[];
  for(const owner of [s,...Market.others(s)])for(const a of owner.stops){
   if(d<=11&&a.pid!==city)continue;
   const point=project(a);if(!point)continue;
   const dist=Math.hypot(point[0]-x,point[1]-y);
   if(dist<=25)found.push({owner,a,dist});
  }
  return found.sort((a,b)=>a.dist-b.dist);
 }
 return {level,cap,card,conflict,preview,resize,rename,bot,lines,weight,hits,load};
})();
