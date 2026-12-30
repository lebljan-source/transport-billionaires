'use strict';
// Vklad je převedení části společné pokladny do investiční obálky, ne náklad.
globalThis.Holding=(()=>{
 const branches={
  transit:['Doprava',1900,0,'Přiváží zákazníky a úrodu. Podél vlastních tratí a silnic jsou kabely o 35 % levnější.','#ffbf70'],
  estate:['Reality',1900,5000,'Vlastní půda šetří výkup. Elektrárna a rozvody napájejí vysílače i datová centra.','#8ebeff'],
  agro:['Zemědělství',1900,3000,'Zásobuje obchody a vytíží nákladní linky. Pole založ na vlastním pozemku.','#b4de76'],
  tel:['Telekomunikace',1900,25000,'Signál podporuje růst, nájmy, cenu půdy, sklizeň a řízení vlaků.','#52ebd4']
 };
 const keys=Object.keys(branches),owner=a=>!a?'transit':Object.hasOwn(Farms.works,a.kind)?'agro':Realty.types[a.kind]?.group===5?'tel':'estate';
 const init=()=>({name:'Billionaires Holding',fund:{transit:0},reports:[],links:[]});
 function migrate(s){s.holding=init();for(const a of s.assets){s.holding.fund[owner(a)]=0;if(a.farm)s.holding.fund.agro=0}}
 function free(s,k){return s.cash-Object.entries(s.holding.fund).reduce((n,[id,v])=>id===k?n:n+v,0)}
 function allowed(s,k,cost){return Economy.year(s)>=branches[k][1]&&free(s,k)>=Math.max(cost,s.holding.fund[k]==null?branches[k][2]:0)&&s.month<Economy.END}
 function transfer(s,k,n){const f=s.holding.fund;
  if(!keys.includes(k)||!Number.isSafeInteger(n)||s.month>=Economy.END||Economy.year(s)<branches[k][1]||
   (f[k]==null&&n<branches[k][2])||(n>0&&n>free(s))||(f[k]??0)+n<0)return false;
  f[k]=(f[k]??0)+n;Transport.settle(s);return true
 }
 function debit(s,k,n){const f=s.holding.fund,before=f[k];f[k]=Math.max(0,(before??branches[k][2])-n);return {k,before,after:f[k]}}
 function restore(s,d,redo){if(!d)return;const f=s.holding.fund;if(!redo&&d.before==null)delete f[d.k];else f[d.k]=redo?d.after:d.before}
 function assets(s){const out={transit:Economy.transportValue(s),estate:0,agro:0,tel:0};
  for(const a of s.assets){out[owner(a)]+=Realty.value(s,a);if(a.farm)out.agro+=Math.round(.5*Farms.price(a))}
  for(const l of s.holding.links)out.tel+=Telecom.value(s,l);return out
 }
 function close(s,network){const b=s.book,row={transit:[b.sales,b.run],estate:[b.rent+b.retail-network.sales,b.upkeep-network.run],agro:[0,0],tel:[network.sales,network.run]};
  for(const a of s.assets){const farm=a.farm?Math.ceil(Realty.units(a)*14*Farms.tech(Economy.year(s))[1]):0;
   if(!farm&&!(owner(a)==='agro'&&Realty.ready(s,a)))continue;
   const income=farm?a.sales:a.rent+a.sales,cost=farm||a.run;
   row.agro[0]+=income;row.agro[1]+=cost;row.estate[0]-=income;row.estate[1]-=cost;if(farm)a.sales=0;
  }
  const r=s.holding.reports;r.unshift(row);if(r.length>12)r.pop();
 }
 function validate(s,check,int,list,dict){const h=s.holding;
  check(dict(h)&&typeof h.name==='string'&&h.name.trim()&&h.name.length<=42&&dict(h.fund)&&int(h.fund.transit));
  check(Object.entries(h.fund).every(([k,n])=>keys.includes(k)&&int(n))&&s.assets.every(a=>int(h.fund[owner(a)])&&(!a.farm||int(h.fund.agro))));
  check(list(h.reports,12)&&h.reports.every(r=>dict(r)&&keys.every(k=>list(r[k],2)&&r[k].length===2&&r[k].every(n=>int(n)))));
  check(list(h.links,500));if(h.links.length)check(int(h.fund.tel));
 }
 return {branches,keys,owner,init,migrate,free,allowed,transfer,debit,restore,assets,close,validate};
})();
