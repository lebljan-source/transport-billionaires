'use strict';
globalThis.showChart=function(s,{desk,office,h,p,button,add,row},k=1,nominal=false){
 desk.replaceChildren();office.scrollTop=0;h('Firmy v čase');
 const buttons=row(),labels=['Hodnota','Tržby','Zisk','Přeprava'];
 const redraw=(i,n)=>showChart(s,{desk,office,h,p,button,add,row},i,n);
 labels.forEach((v,i)=>button(v,'metric29-'+i,()=>redraw(i+1,nominal),buttons,i+1===k));
 if(k!==4)button(nominal?'Běžné ceny ⇄':'Stálé ceny ⇄','prices29',()=>redraw(k,!nominal));
 const ranks=Vyvoj.rank(s,k,nominal),all=ranks.flatMap(r=>r.points),names=['#61f1cf','#ffba58','#78bcff','#ff868e','#c3a0ff','#edf672','#ff99ee'];
 const fmt=v=>k===4?Math.round(v).toLocaleString('cs-CZ'):Ceny.kc(Math.round(v));
 const low=Math.min(0,...all.map(a=>a[1])),high=Math.max(1,...all.map(a=>a[1])),start=Math.min(...all.map(a=>a[0]));
 const legend=add('div','',desk);legend.style.cssText='display:flex;flex-wrap:wrap;gap:6px 12px;font-size:13px';
 for(const {b} of ranks)add('b','● '+(b===s?'Ty':b.holding.name),legend).style.color=names[b===s?0:b.market.bot+1];
 const canvas=add('canvas','',desk);canvas.id='plot29';canvas.setAttribute('aria-label',labels[k-1]+' firem v čase');
 canvas.style.cssText='display:block;position:static;width:100%;height:218px;background:#082234;border-radius:14px;pointer-events:none';
 const w=canvas.clientWidth||480;canvas.width=2*w;canvas.height=436;
 const g=canvas.getContext('2d');g.scale(2,2);g.font='12px system-ui';
 const x=m=>96+(m-start)/Math.max(1,s.month-start)*(w-116),y=n=>178-155*(n-low)/(high-low);
 for(let i=0;i<5;i++){const n=low+i*(high-low)/4;g.fillStyle='#bad0df';g.fillText(fmt(n),6,y(n)+4,84);g.fillStyle='#ffffff22';g.fillRect(90,y(n),w-105,1)}
 g.fillStyle='#bed2df';g.fillText(''+Ceny.rok(start),88,202);g.fillText('dnes',w-44,202);
 ranks.forEach(({b,points},i)=>{g.strokeStyle=g.fillStyle=names[b===s?0:b.market.bot+1];g.lineWidth=b===s?3:2;
  g.beginPath();for(const [m,v] of points.slice(0,-1))g.lineTo(x(m),y(v));g.stroke();
  if(points.length>1){const [m,v]=points.at(-2),[now,n]=points.at(-1);g.beginPath();g.moveTo(x(m),y(v));g.setLineDash(k===1?[]:[3,4]);g.lineTo(x(now),y(n));g.stroke();g.setLineDash([])}
  const [m,v]=points.at(-1);g.beginPath();g.arc(x(m),y(v),4,0,2*Math.PI);g.fill();
 });
 h('Pořadí dnes · '+labels[k-1]);
 ranks.forEach(({b,value},i)=>{const a=add('div','',desk,'rank19');add('b',`${i+1}. ${b.holding.name}${b===s?' · ty':''}`,a).style.color=names[b===s?0:b.market.bot+1];add('div',fmt(value)+(b.response40?' · '+b.response40:'')+(b.market.goal?' · '+Scenare.label(b.market.goal):''),a)});
 p('Body za uzavřené roky a dnešek. Čárkovaně: neúplný rok. Tržby, provozní zisk a dodané jednotky se načítají od ledna. U starší hry začne křivka po první roční uzávěrce.');
};
