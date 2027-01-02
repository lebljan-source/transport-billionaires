'use strict';
// Jedna společná objednávka. U linky se kupují místa, ne proměnlivá čísla stanic.
globalThis.Reklama=(()=>{
 const scopes=['Místní','Regionální','Na lince'],lengths=[1,3,6,12];
 const active=s=>s.ad?.until>s.month?s.ad:null;
 const media=y=>y<1923?'Inzerát v městském listu':y<1955?'Rozhlas':y<1995?'Televize':'Internet';
 const stops=(s,l)=>(l.via||[l.a,l.b]).map(i=>Transport.stop(s,i).pid);
 function quote(s,pid,scope,months,line){
  const p=Transport.place(pid),E=Economy;
  if(!p||!Object.hasOwn(scopes,scope)||!Number.isInteger(scope)||!lengths.includes(months)||scope===2&&!s.lines.includes(line))return;
  const ids=scope===2?[...new Set(stops(s,line))]:scope===1?World.places.filter(q=>World.distance(p,q)<=250).map(q=>q.id):[pid];
  const people=ids.reduce((n,id)=>n+E.population(s,Transport.place(id)),0);
  const cost=months*Math.ceil([65,210,135][scope]+Math.sqrt(people/10)+ids.length*9);
  const old=s.ad,repeat=old&&s.month-old.until<12&&old.ids.some(id=>ids.includes(id))?Math.min(5,old.repeat+1):0;
  return {ids,scope,cost,repeat,months,until:s.month+months,nominal:Ceny.nominal(cost,E.year(s))};
 }
 const strength=a=>.45/(1+a.repeat*.75);
 function boost(s,pid){const a=active(s);return a?.ids.includes(pid)?strength(a):0}
 function lineBoost(s,l){return active(s)?Math.max(...stops(s,l).map(id=>boost(s,id))):0}
 function label(a){return scopes[a.scope]+' · '+Transport.place(a.ids[0]).name+(a.scope===2&&a.ids.length>1?' → '+Transport.place(a.ids.at(-1)).name:'')}
 function start(s,pid,scope,months,line,root=s){
  const a=quote(s,pid,scope,months,line);
  if(!a||active(s)||s.market.lost||a.until>Economy.END||Holding.free(s)<a.cost)return false;
  Economy.book(s,'upkeep',a.cost);s.ad=a;s.version++;
  if(s!==root)root.version++;
  Press.publish(root,{rival:s!==root,cost:a.cost,month:root.month,pid:a.ids[0],tag:'Reklama · '+media(Economy.year(s)),headline:s.holding.name+' se představuje',text:label(a)+' · '+months+' měs. „Vyzkoušejte naše služby!“',action:0});
  return true;
 }
 function rival(root,b){
  const period=Market.rules(root).ads;if(!period||active(b)||b.market.lost||(root.month-b.market.since)%period!==0)return;
  const sites=[...b.stops,...b.assets];if(!sites.length)return;
  const city=sites.find(a=>[...root.stops,...root.assets].some(x=>x.pid===a.pid));
  if(!city)return;
  if(Holding.free(b)>quote(b,city.pid,0,3).cost*6)start(b,city.pid,0,3,null,root);
 }
 function validate(s,check,int,list,dict){const a=s.ad;if(a==null)return;
  check(dict(a)&&int(a.scope,2)&&int(a.cost)&&int(a.repeat,5)&&lengths.includes(a.months)&&int(a.until,Economy.END)&&a.until>=a.months&&a.until-a.months<=s.month&&list(a.ids,World.places.length)&&a.ids.length&&a.ids.every(id=>typeof id==='string'&&Transport.place(id)));
 }
 return {active,quote,boost,lineBoost,media,start,scopes,lengths,label,rival,strength,validate};
})();
