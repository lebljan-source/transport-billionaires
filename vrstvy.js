'use strict';
globalThis.makeLayers=function(api,project){
 const s=api.game,$=id=>document.getElementById(id),G=Transport,menu=$('menu29'),legend=$('key29');
 const c=document.createElement('canvas'),g=c.getContext('2d');c.id='overlay29';c.hidden=true;$('map').after(c);
 let mode='',last='',rows=[],cache='';const old=['demandMap','coverage','quiet28'];
 function clear(){last=cache=mode='';legend.hidden=c.hidden=true;$('layers29').setAttribute('aria-pressed','false')}
 for(const id of old)$(id).addEventListener('click',clear);
 const legends={risk:'Riziko · článek ›',load:'Vytížení · vlaky / kapacita',net:'Výsledek úseku · stálé Kč',grade:'Známka stanice / 100'};
 $('layers29').onclick=()=>{$('quietChoice29').disabled=$('quiet28').hidden;menu.showModal()};
 menu.onclick=e=>{const k=e.target.dataset.layer;if(!k)return;menu.close();clear();
  for(const id of old)if(($(id).getAttribute('aria-pressed')==='true')!==(k===id))$(id).click();
  if(!legends[k])return;mode=k;$('layers29').setAttribute('aria-pressed','true');legend.hidden=false;
  legend.firstElementChild.textContent=legends[k];legend.style.pointerEvents=k==='risk'?'auto':'';legend.onclick=k==='risk'?()=>Capital40.article(api.local?.place||Press.current(s)):null;legend.lastElementChild.textContent=k==='risk'?'klidno · napětí · hrozí · krize':k==='net'?'ztráta · nula · zisk':k==='grade'?'0–39 · 40–69 · 70–100':'< 40 % nebo čekání · 40–69 · ≥ 70 %';
 };
 const colors=['#ff826e','#ffd978','#5ff8cd'];
 function data(){const out=[];if(mode==='risk'){const towns=new Set([api.local?.place,...s.stops.map(a=>G.place(a.pid)),...s.assets.map(a=>G.place(a.pid)),...World.original]);for(const p of towns)if(p?.pop){const r=Riziko.at(s,p),a={pid:p.id,x:0,z:0};out.push({a,z:a,i:[2,1,0,3][r.level],text:p.name+' · '+r.label+(r.level?' · '+r.reason:'')})}return out}
  for(const b of Cesta.firmy(s)){
   if(mode==='grade'){
    for(const a of b.stops){const cargo=new Set(b.lines.filter(l=>Linky.ids(l).includes(a.id)).map(l=>l.cargo));
     if(cargo.size){const v=Math.min(...Array.from(cargo,k=>Obsluha.grade(b,a.id,k).score));out.push({a,z:a,text:String(v),i:v<40?0:v<70?1:2})}}
    continue;
   }
   function segment(a,z,lines,e){let profit=0,n=0,d=0;
    for(const l of lines){profit+=(l.income-l.spent)*(e?e.km/l.km:1);n+=l.used29||0;d+=l.seats29||0}
    const v=Math.min(100,Math.round(100*n/Math.max(1,d))),q=e?.kind==='rail'&&Kapacita.info(b,e);
    out.push({a,z,e,text:mode==='net'?Ceny.kc(Math.round(profit)):`${v} %`+(q?` · ${q.n}/${q.cap}${q.extra?' !':''}`:''),i:mode==='net'?profit<0?0:profit>0?2:1:q?.extra||v<40?0:v<70?1:2});
   }
   for(const e of b.edges)segment(G.stop(b,e.a),G.stop(b,e.b),Kapacita.users(b,e),e);
   for(const l of b.lines)if(!l.edges.length&&!Cesta.host(b,l))segment(G.stop(b,l.a),G.stop(b,l.b),[l]);
  }return out;
 }
 return ()=>{
  if(!mode)return;const local=api.view.d<40&&api.local,city=local?.place.id,w=innerWidth,h=innerHeight;
  const key=mode==='risk'?[mode,city,s.month,s.version,s.safety.accidents].join('/'):[mode,Cesta.rev(s),s.month,Math.floor(s.time/2)].join('/');
  if(cache!==key){cache=key;rows=data();last=''}
  const camera=(local||api).camera,view=[w,h,city,...camera.matrixWorld.elements,...camera.projectionMatrix.elements].join(',');if(last===view)return;last=view;
  c.hidden=false;if(c.width!==w||c.height!==h){c.width=w;c.height=h}else g.clearRect(0,0,w,h);
  function point(a){if(local){if(a.pid!==city)return;const [x,y,z]=project(a);if(Math.abs(z)<=1)return [x,y];return}
   const v=api.axes(G.place(a.pid)).up;if(v.dot(api.camera.position)<6371)return;v.multiplyScalar(6371).project(api.camera);return [(1+v.x)*w/2,(1-v.y)*h/2]}
  const labels=[];g.font='bold 13px system-ui';g.textAlign='center';g.lineJoin='round';
  for(const r of rows){let a=point(r.a),z=r.a===r.z?a:point(r.z);if(!a&&!z)continue;
   a??=z;z??=a;const color=colors[r.i]||'#ff5081';let x=(a[0]+z[0])/2,y=(a[1]+z[1])/2;
   if(a!==z){g.beginPath();g.moveTo(...a);if(local&&r.e&&!r.e.remote)for(const p of r.e.points){const [u,v]=project(p);g.lineTo(u,v)}g.lineTo(...z);
    g.lineWidth=9;g.strokeStyle='#04121bcc';g.stroke();g.lineWidth=5;g.strokeStyle=color;g.stroke()}
   const half=g.measureText(r.text).width/2+9;if(x<half||x>w-half||y<130||y>h-100)continue;
   const origin=y;for(let j=0;j<5;j++){y-=33;if(!labels.some(l=>Math.abs(l.x-x)<half+l.half&&Math.abs(l.y-y)<28))break}
   if(y>118&&y<h-110&&!labels.some(l=>Math.abs(l.x-x)<half+l.half&&Math.abs(l.y-y)<28)){g.beginPath();g.moveTo(x,y);g.lineTo(x,origin);g.lineWidth=1.5;g.strokeStyle=color;g.stroke();labels.push({x,y,half,color,text:r.text})}
  }
  for(const {x,y,half,color,text} of labels){g.fillStyle='#061d2ef5';g.strokeStyle=color;g.lineWidth=1.5;g.beginPath();g.roundRect(x-half,y-13,2*half,26,10);g.fill();g.stroke();g.fillStyle=color;g.fillText(text,x,y+5)}
  c.dataset.count=labels.length;
 };
};
