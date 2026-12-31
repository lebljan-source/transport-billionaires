'use strict';
// Jen přímé akce bez vlastního druhého kroku. Stavba, město, převzetí,
// výměna, obnova parku i prodej už mají vlastní návrh a potvrzení.
(()=>{
 const by=id=>document.getElementById(id),box=by('expense30');
 const direct=/^(startLine|expand18|start26|found16|transfer5000|repay|borrow|loan9|farm\d+|renew\d+|refit\d+|repair\d+|signals\d+|separated\d+)$/;
 let allowed=null;
 document.addEventListener('click',e=>{
  const b=e.target.closest?.('button');if(!b||b===allowed||b.disabled)return;
  if(!direct.test(b.id)&&!(/^safe-(vehicles|property|liability)$/.test(b.id)&&b.textContent.endsWith('ne')))return;
  if(b.id==='startLine'&&b.textContent.startsWith('Potvrdit'))return;
  e.preventDefault();e.stopImmediatePropagation();
  const text=b.textContent;box.querySelector('h2').textContent=['borrow','loan9'].includes(b.id)?'Potvrdit úvěr?':'Potvrdit výdaj?';by('cost30').textContent=b.id.startsWith('safe-')?'Zapnout pojištění s pravidelnou platbou? '+text.split(' · ')[0]:text;
  by('cancel30').onclick=()=>box.close();
  by('accept30').onclick=()=>{
   box.close();if(!b.isConnected||b.disabled||text!==b.textContent)return;
   allowed=b;try{b.click()}finally{allowed=null}
  };
  box.showModal();
 },true);
})();
(()=>{
 const $=id=>document.getElementById(id),info=$('offline30'),btn=$('update30'),meter=$('cache30');
 const say=s=>{info.textContent=s};
 if(location.protocol==='file:')return say('Hraješ z disku. Ikona na plochu vyžaduje web přes HTTPS.');
 if(!isSecureContext||!navigator.serviceWorker)return say('Pro uložení na plochu potřebuješ HTTPS a podporovaný prohlížeč.');
 const sw=navigator.serviceWorker;
 let applying=false,reg;
 function offer(){
  if(!reg.waiting||!sw.controller)return;
  meter.hidden=true;btn.hidden=false;say('Nová verze je připravena. Hra se uloží a otevře znovu.');$('options').classList.add('update30');
 }
 function ready(){meter.hidden=true;say('Připraveno bez připojení.');if(reg)offer()}
 function error(){meter.hidden=true;say('Stažení se nezdařilo. Zkus znovu otevřít hru při připojení.')}
 sw.addEventListener('message',({data:d})=>{
  if(d?.ready)ready();else if(d?.failed)error();else if(d?.busy){applying=false;btn.disabled=false;say('Nejdřív zavři ostatní okna hry.')}
  else if(d?.total){meter.hidden=false;meter.max=d.total;meter.value=d.done;say(`Ukládám pro hraní bez připojení · ${d.done} z ${d.total}`)}
 });
 sw.addEventListener('controllerchange',()=>{if(applying)location.reload();else ready()});
 btn.onclick=()=>{
  if(!reg.waiting)return;
  if(!dispatchEvent(new Event('tb:predObnovou',{cancelable:true})))return say('Hru nelze uložit. Nejdřív ji exportuj.');
  applying=true;btn.disabled=true;reg.waiting.postMessage('pouzit');
 };
 sw.register('sw.js',{updateViaCache:'none'}).then(r=>{
  reg=r;if(sw.controller)ready();
  const watch=()=>{const w=r.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed')offer();else if(w.state==='redundant'&&!applying)error()})};
  r.addEventListener('updatefound',watch);watch();offer();
  addEventListener('online',()=>r.update().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&navigator.onLine)r.update().catch(()=>{})});
 }).catch(error);
})();
