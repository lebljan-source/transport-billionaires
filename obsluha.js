'use strict';
globalThis.Obsluha=(()=>{
 // Čekání: polovina intervalu při náhodném příchodu, včetně pobytů na trase.
 function grade(s,id,cargo){
  let rate=0,frequency=0,age=0,risk=0,queue=0,n=0;
  for(const l of s.lines){if(!Smes.serves(l,cargo)||!(l.via||[l.a,l.b]).includes(id))continue;
   const x=Sizes.current(l),f=(l.frequency||1)*l.base/l.duration,down=Safety.blocked(s,l);
   queue+=Kapacita.delay(s,l);n++;age+=Math.min(1,Economy.age(s,l)*Market.rules(s).wear/x.life);
   risk+=down?1:Math.min(1,(100-x.reliability)/50+[.14,0,-.02][s.safety.maintenance]+(l.fear>s.month?.3:0));
   if(!down){frequency+=f;rate+=f/(l.duration+1.6*((l.via?.length||2)-1)+(l.held||0))}
  }
  if(!rate)return {score:0,why:n?'Provoz je přerušen.':'Chybí spoj.'};
  const losses=[[Math.min(40,queue*24/n),'čekání na volnou kolej'],[Math.min(30,Math.max(0,1/rate/(Demand.human(cargo)?1:4)-8)*.55),'dlouhé čekání'],[Math.max(0,22-18*frequency),'málo spojů'],[26*age/n,'stáří vozidel'],[22*risk/n,'nízká spolehlivost']];
  const score=Math.max(0,Math.round(100-losses.reduce((a,b)=>a+b[0],0)));
  return {score,why:score===100?'Bez výhrad.':'Nejvíc vadí '+losses.sort((a,b)=>b[0]-a[0])[0][1]+'.'};
 }
 // U letů se odbavení plánuje předem; dlouhý interval už zohledňuje TB-17.
 const factor=(s,id,c)=>{const score=grade(s,id,c).score;
  return Transport.stop(s,id).kind==='air'?1+(score-70)*.00125:.575+score*.005;
 };
 // Podíl v referenčním provozu; zbytek (mzdy, údržba) nezdraží při ropném šoku.
 const fuels=[['uhlí',.32,['train','ship','freighter','tanker']],['nafta',.29,['diesel','motor','lorry','coach','longbus','container']],['benzin',.25,['bus','truck']],['letecké palivo',.4,['plane','jet','rocket']],['vodík',.27,['hydrogen']]];
 function fuel(s,l){const [name,share]=fuels.find(x=>x[2].includes(l.vehicle))||['elektřina',.19];
  const y=Economy.year(s),oil=['nafta','benzin','letecké palivo'].includes(name);
  const price=Valky.fuel(s,l)*(1+Math.max(0,Math.min(2.5,(y-1918)/100))*(oil?(y<1980?-.08:.08):name==='uhlí'?.14:-.1))*(oil&&(y===1973||y===1979)?1.8:1)*(Market.event(s)===2?1.3:1);
  const mult=1-share+share*price;
  return {name,mult,price,percent:Math.round(100*share*price/mult)};
 }
 // Za půl roku porovnej i výrobu, která by se do přeplněného skladu nevešla.
 function plant(obj,key){return obj[key]??={pct:100,months:0,made:0,taken:0,rest:0,delta:0}}
 function output(obj,key,qty,whole=true){const v=plant(obj,key),n=qty*v.pct/100+v.rest,b=whole?Math.floor(n):n;
  v.rest=n-b;v.made+=b;return b;
 }
 function pick(obj,key,n){if(n)plant(obj,key).taken+=n}
 function closePlants(s){for(const v of [...Object.values(s.industry),...s.assets.map(a=>a.trend).filter(Boolean)]){
  if(++v.months<6)continue;
  const ratio=v.made?v.taken/v.made:null,before=v.pct;
  if(ratio!=null)v.pct=Math.max(60,Math.min(150,before+(ratio>=.9?3:ratio<.45?-3:0)));
  v.delta=v.pct-before;v.months=v.taken=v.made=0;
 }}
 function validatePlants(s,check,int,dict){check(dict(s.industry));
  for(const key of Object.keys(s.industry))check(Transport.place(key)||/^t\d+$/.test(key));
  for(const x of [...Object.values(s.industry),...s.assets.filter(a=>a.trend!==undefined).map(a=>a.trend)])check(dict(x)&&int(x.pct,150)&&x.pct>=60&&int(x.months,5)&&int(x.taken)&&Number.isFinite(x.made)&&x.made>=0&&x.made<1e10&&Number.isFinite(x.rest)&&x.rest>=0&&x.rest<1&&int(Math.abs(x.delta),3)&&typeof x.delta==='number');
 }
 const trend=v=>`Výroba ${v?.pct??100} % · ${v?.delta>0?'↗ roste':v?.delta<0?'↘ klesá':'→ beze změny'}`;
 const sites=(s,a)=>s.assets.filter(x=>Farms.output(x)&&Realty.near(x,a,.95)&&Realty.ready(s,x));
 function stockAt(s,a,c){const p=Transport.place(a.pid);
  if(p.pop&&Farms.cargo.includes(c))return sites(s,a).filter(x=>Farms.output(x)===c).reduce((n,x)=>n+(x.batch?.n||0),0);
  return Math.floor(s.stocks[c==='zboží'?'t'+a.id:a.pid]?.[c]??(Transport.recipes[c]&&!Transport.products.includes(c)?48:0));
 }
 function chains(s,a){const G=Transport,p=G.place(a.pid),vehicle={road:'truck',rail:'train',sea:'ship',air:'blimp'}[a.kind];
  const outputs=new Map();
  if(!p.pop&&(G.recipes[p.kind]||G.products.includes(p.kind)))outputs.set(p.kind,s.industry[a.pid]);
  if(p.pop){for(const x of sites(s,a))outputs.set(Farms.output(x),x.trend);
   if(s.stocks['t'+a.id]?.zboží!=null)outputs.set('zboží',s.industry['t'+a.id]);}
  const rows=[];for(const [cargo,v] of outputs){
   const cap=cargo==='zboží'?90:p.pop?480:180,stock=stockAt(s,a,cargo);
   const lines=s.lines.filter(l=>Smes.serves(l,cargo)&&(!l.via?l.a===a.id:l.via.includes(a.id)));
   const valid=b=>b!==a&&b.kind===a.kind&&Economy.allowed(s,vehicle,a,b)&&G.options(a,b,vehicle,s).includes(cargo)&&Demand.accepts(s,{a:a.id,b:b.id,cargo,vehicle});
   const target=lines.flatMap(l=>l.via||[l.b]).map(id=>G.stop(s,id)).find(valid),to=target||s.stops.find(valid);
   const next=to?G.place(to.pid).name:G.recipes[cargo]||'město';
   const issue=!target?'Chybí odběr':stock>=cap?'Plný sklad':stock>=cap*.6?'Málo vozů':!stock&&(!p.pop&&G.products.includes(cargo))?'Čeká na surovinu':'Odběr zajištěn';
   rows.push({cargo,vehicle,to:issue==='Odběr zajištěn'||issue==='Čeká na surovinu'?null:to,title:`${p.name} → ${next} · ${cargo}`,
    note:`${trend(v)} · sklad ${stock}/${cap} · ${issue}`+(!to?' · Postav zastávku u odběratele.':issue==='Čeká na surovinu'?' · Zkontroluj přísun.':''),action:target?'Přidat vůz':'Zavést odběr'});
  }return rows;
 }
 return {grade,factor,fuel,output,pick,closePlants,validatePlants,trend,stockAt,chains};

})();
