'use strict';
// Čísla kreslíme až nad scénu, bez zásahu do výběru a gest na mapě.
globalThis.makeQuietMap=function(api,project){
 const c=document.createElement('canvas'),btn=document.getElementById('quiet28'),s=api.game;
 c.id='calm28';c.hidden=true;document.getElementById('map').after(c);const g=c.getContext('2d');
 let on=false,key='',view='',samples=[];
 btn.onclick=()=>{on=!on;btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Skrýt klid':'Klid čtvrtí';view=''};
 return ()=>{
  const p=api.local?.place;
  if(!on||!p?.pop||btn.hidden){if(!c.hidden)c.hidden=true;return}
  if(c.hidden){c.hidden=false;view=''}
  const next=p.id+':'+s.month+':'+Transport.revision(s);
  if(key!==next){key=next;view='';samples=[];
   function sample(x,z,own){const y=World.height(p,x,z);if(y<0)return;
    const n=Mesto.calm(s,{pid:p.id,x,z});samples.push({x,y:y+.08,z,n,own});
   }
   for(const a of s.assets)if(a.pid===p.id&&!Telecom.node(a))sample(a.x,a.z,true);
   for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)sample(i*.55,j*.55,false);
  }
  const current=[innerWidth,innerHeight,...api.local.camera.matrixWorld.elements,api.local.camera.zoom,api.local.camera.fov].join(':');
  if(view===current)return;view=current;
  if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
  g.clearRect(0,0,c.width,c.height);g.textAlign='center';g.textBaseline='middle';g.font='bold 13px system-ui';
  const blocked=[...document.querySelectorAll('body>footer section,#zoom,#dock,#newsFlash')].map(e=>e.getBoundingClientRect());
  const top=c.width<600?205:150;
  const used=[];
  for(const a of samples){const [x,y,z]=project(a);if(z>1||z< -1||x<22||x>c.width-22||y<top||y>c.height-72||blocked.some(r=>r.width&&x>r.left-24&&x<r.right+24&&y>r.top-18&&y<r.bottom+18)||used.some(([u,v])=>Math.abs(u-x)<(a.n===50?160:76)&&Math.abs(v-y)<(a.n===50?100:52)))continue;
   used.push([x,y]);const color=a.n>52?'#82f4c9':a.n<48?'#ffab80':'#deebf7';
   g.beginPath();g.roundRect(x-18,y-12,36,24,12);g.fillStyle=a.own?color:'#071829d9';g.fill();g.strokeStyle=a.own?'#071829':color;g.stroke();g.fillStyle=a.own?'#071829':color;g.fillText(a.n,x,y);
  }
  c.dataset.count=used.length;
 };
};
