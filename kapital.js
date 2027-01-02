'use strict';
globalThis.makeCapital=function(s,{desk,office,row,h,p,button,add,open,money,save,api}){
 const O=Odchod,R=Riziko,G=Transport;
 function reset(t){desk.replaceChildren();office.scrollTop=0;h(t)}
 function risk(q){const a=R.at(s,q);return `${q.name} · ${a.label} · ${a.reason}`}
 function article(q){open(0);reset(risk(q));const r=R.at(s,q);
  if(r.event)p(R.detail(s,r.event));p('Prodej dnes: '+Math.round(100*O.rate(r))+' % tržní hodnoty. '+R.rule);
  button('Můj majetek podle zemí','portfolio40',overview);invest(q);ports();
 }
 function invest(q){button('Investovat · '+q.name,'go40-'+q.id,()=>{office.close();api.fly(q)});if(!q.pop||Dejiny.blocked(s,{pid:q.id,kind:'parcel'}))return;
  // Stejný plán a nákup jako na mapě, nikdy nekupovat bez náhledu.
  const a=Realty.plan(s,q,'parcel',{x:.4,z:-.3});if(a.error)return;
  button('Půda · '+money(a.cost),'plot40-'+q.id,()=>{reset('Pozemek · '+q.name);p('Cena: '+money(a.cost)+' · po nákupu zbude '+money(s.cash-a.cost));button('Koupit pozemek','buy40',()=>{const v=G.accept(s,a);if(v.error)return p(v.error);save();overview('Koupeno · '+q.name)});button('Zpět','back40',overview)});
 }
 function ports(){h('Klid a růst');const a=R.havens(s);if(!a.length)p('Teď není žádný z vybraných trhů bez rizika.');for(const q of a){const r=row();add('b',R.name(R.code(q)),r);const i=desk.childElementCount;invest(q);while(desk.childElementCount>i)r.append(desk.children[i])}}
 function overview(msg){reset('Můj majetek podle zemí');if(typeof msg==='string')p(msg);
  const all=O.items(s);if(!all.length)p('Zatím nic nevlastníš. Vyber město k investici.');
  for(const code of new Set(all.map(a=>a.code))){const list=all.filter(a=>a.code===code),q=G.place(list[0].pid);
   h(R.name(code)+' · '+money(list.reduce((n,a)=>n+a.value,0)));button(risk(q)+' ›','risk40-'+code,()=>article(q));
   const r=row();button('Prodat vše','all40-'+code,()=>preview(code,null),r);button('Vybrat / přesunout','part40-'+code,()=>choose(code,list),r);
  }
  for(const c of s.claims40||[])p('Čeká na převod: '+money(c.amount)+' za '+(c.due-s.month)+' měs.');
  button('Jak chránit majetek?','help40',()=>{reset('Jak chránit majetek?');p('Noviny upozorní 2–3 roky předem. Napětí: plná cena. Rok předem: 72 %. Tři měsíce předem: 38 %. Krize: 6 %. Na Realitě nemusí být zpráva jistá. '+R.rule);p('Prodej stanice zahrne navazující tratě a jejich linky. Vozidla můžeš poslat do depa jinde. Po obnově sleduj půdu a dražby v Konkurenci.');button('Zpět','back40',overview)});ports();
 }
 function choose(code,list){reset(R.name(code)+' · výběr');const keys=new Set();for(const a of list){const b=button(a.label+' · '+money(a.value),'pick40-'+a.key.replace(':','-'),()=>{if(keys.has(a.key))keys.delete(a.key);else keys.add(a.key);b.classList.toggle('active',keys.has(a.key));b.setAttribute('aria-pressed',String(keys.has(a.key)))})}
  const sel=add('select','');sel.id='dest40';sel.setAttribute('aria-label','Co s vozy');add('option','Vozy prodat',sel).value='';for(const q of R.havens(s))if(R.code(q)!==code)add('option','Vozy do depa · '+q.name,sel).value=q.id;
  button('Náhled','quote40',()=>preview(code,[...keys],sel.value||null));button('Zpět','back40',overview);
 }
 function preview(code,keys,dest){reset('Prodej · '+R.name(code));const v=O.quote(s,code,keys,dest);if(v.error){p(v.error);button('Zpět','back40',overview);return}
  p('Kupující: '+(v.buyer?.holding.name||'místní investoři')+' · celkem '+money(v.price));if(v.held)p('Za 12 měsíců: '+money(v.held));if(dest)p('Přeprava do depa · '+G.place(dest).name+' · '+v.months+' měs. · '+money(v.cost));
  h('Hned na účet: '+money(v.now-v.cost));p('Včetně závislých položek: '+v.list.map(a=>a.label).join(', '));
  const r=row();button('Potvrdit prodej','confirm40',()=>{const q=O.sell(s,code,keys,dest);if(q.error)return p(q.error);save();overview('Vyřízeno · změna hotovosti '+money(q.now-q.cost))},r);button('Zrušit','cancel40',overview,r);
 }
 function single(x){const a=O.items(s).find(a=>a.x===x);if(a)preview(a.code,[a.key])}
 return {risk,article,overview,single};
};
