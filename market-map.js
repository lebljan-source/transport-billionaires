'use strict';
// Průhledná mapa nezasahuje do hit-testů. Překreslit jen při pohybu kamery nebo změně trhu.
globalThis.marketMap=function(api,project){
 const s=api.game,c=document.createElement('canvas'),ctx=c.getContext('2d');c.id='map19overlay';c.hidden=true;document.body.append(c);let last='';
 return ()=>{
  const m=s.market;if(!m.layer||!s.racing){if(!c.hidden)c.hidden=true;last='';return}
  const local=api.view.d<40&&api.local,city=local?.place?.id;
  const key=[innerWidth,innerHeight,s.month,m.firms.length,city,...(local||api).camera.matrixWorld.elements].join(':');if(last===key)return;last=key;
  c.hidden=false;if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}else ctx.clearRect(0,0,c.width,c.height);
  function point(a){if(local){if(a.pid!==city)return;const [x,y,z]=project(a);if(z<=1&&z>=-1)return [x,y];return}
   const v=api.axes(Transport.place(a.pid)).up;if(v.dot(api.camera.position)<6371)return;v.multiplyScalar(6371).project(api.camera);return [(v.x+1)*c.width/2,(1-v.y)*c.height/2];
  }
  for(const b of m.firms){const [label,color]=Market.names[b.market.bot],name=Dejiny.state(b)?'Státní · '+label:label;ctx.strokeStyle=ctx.fillStyle=color;ctx.lineWidth=4;ctx.shadowColor='#081932';ctx.shadowBlur=4;ctx.font='bold 14px system-ui';
   const labeled=new Set();for(const a of [...b.stops,...b.assets]){const u=point(a);if(!u)continue;const [x,y]=u;ctx.fillRect(x-5,y-5,10,10);if(!labeled.has(a.pid)){ctx.save();ctx.fillStyle='#041928ea';ctx.fillRect(x+4,y-24,ctx.measureText(name).width+11,21);ctx.fillStyle=color;ctx.fillText(name,x+9,y-9);ctx.restore();labeled.add(a.pid)}}
   ctx.setLineDash([12,5]);for(const l of b.lines){const [a,z]=Market.ends(b,l).map(point);if(!a||!z)continue;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...z);ctx.save();ctx.strokeStyle='#041928';ctx.lineWidth=7;ctx.stroke();ctx.restore();ctx.stroke()}
  }
 };
};
