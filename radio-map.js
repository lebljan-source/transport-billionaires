'use strict';
// Transparentní projekce přes obě kamery, mimo síť se nic nepřekresluje.
globalThis.makeRadioMap=(api,project)=>{
 const s=api.game,button=document.getElementById('coverage'),layer=document.createElement('canvas'),c=layer.getContext('2d');
 layer.id='signals16';layer.style.cssText='position:fixed;inset:0;pointer-events:none;width:100%;height:100%';document.getElementById('map').after(layer);
 button.onclick=()=>button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true');
 let prev='',profile;
 function dot(x,y,r,alpha){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(97,255,225,${alpha})`);g.addColorStop(1,'#23b8ff00');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
 return ()=>{
  const on=button.getAttribute('aria-pressed')==='true',v=api.view,T=Telecom,local=v.d<15&&api.local?.place;
  if(s.holding.fund.tel==null){layer.hidden=true;prev='';return}
  const sats=local?[]:s.holding.links.filter(T.sat),w=innerWidth,h=innerHeight;
  const time=sats.length?Math.floor(performance.now()/48):0,id=[Transport.revision(s),s.month,local?.id,on,w,h,time,...[v.d,v.lat,v.lon,v.yaw,v.tilt,v.night].map(n=>n.toFixed(5))].join(':');
  if(id===prev&&profile===s.holding)return;prev=id;profile=s.holding;layer.hidden=false;
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}else c.clearRect(0,0,w,h);
  function atlas(p){const a=api.axes(p).up.multiplyScalar(World.R);if(a.dot(api.camera.position)<World.R**2)return null;a.project(api.camera);return [(1+a.x)*w/2,(1-a.y)*h/2]}
  const net=T.stats(s),points=new Map();c.lineCap='round';
  function lamp(pt,r,signal){if(!pt||pt[2]>1)return;const [x,y]=pt;
   if(on||v.night>.1)dot(x,y,r,(on?.23:0)+v.night*.32*signal);
   if(on){c.shadowBlur=4;c.shadowColor='#002038';c.strokeStyle=signal?'#61f5d6':'#ffb468';c.lineWidth=1.5;for(const size of [5,10,15]){c.beginPath();c.arc(x,y,size,3.8,5.64);c.stroke()}c.fillStyle=c.strokeStyle;c.beginPath();c.arc(x,y,3,0,7);c.fill();c.shadowBlur=0}
  }
  if(local){for(const a of s.assets)if(T.node(a)&&a.pid===local.id){const pt=project({...a,y:a.y+({exchange:.18,mobile:.29,dataCentre:.17}[a.kind]||.38)});points.set(T.key(a),pt);lamp(pt,Math.min(290,h*.38/v.d),T.powered(s,a)?1:0)}}
  else for(const [pid,m] of Object.entries(net.cities)){const pt=atlas(Transport.place(pid));points.set(pid,pt);lamp(pt,Math.min(125,14+34000*m.cover/v.d),m.signal)}
  for(const a of s.holding.links){if(T.sat(a))continue;
   const u=points.get(local?a.a:a.pid),b=points.get(local?a.b:a.to);if(!u||!b||u[2]>1||b[2]>1)continue;
   c.beginPath();c.moveTo(...u.slice(0,2));c.lineTo(...b.slice(0,2));c.strokeStyle='#082936aa';c.lineWidth=on?6:2;c.stroke();c.lineWidth=on?3:1;c.strokeStyle=on?'#63ffeb':'#89c9e6';c.stroke();
  }
  if(v.d>6200)sats.forEach((a,i)=>{const radius=Math.min(h*.45,World.R/Math.sqrt((World.R+v.d)**2-World.R**2)*h/(2*Math.tan(21*World.rad))*(1.06+i*.04)),angle=time*.003+1.6*i;
   c.save();c.translate(w/2,h/2);c.rotate(-.43+i*.5);c.strokeStyle='#b9eaff75';c.lineWidth=1;c.beginPath();c.ellipse(0,0,radius,radius*.96,0,0,7);c.stroke();c.translate(radius*Math.cos(angle),radius*.96*Math.sin(angle));c.rotate(angle);dot(0,0,29,.48);
   for(const x of [-23,6]){c.fillStyle='#2c71b8';c.fillRect(x,-6,17,12);c.strokeStyle='#9bdfff';c.strokeRect(x,-6,17,12);for(let j=1;j<4;j++)c.fillRect(x+j*4,-6,1,12),c.strokeRect(x+j*4,-6,.3,12)}
   c.fillStyle='#ffd994';c.fillRect(-6,-8,12,16);c.fillStyle='white';c.beginPath();c.arc(0,13,7,Math.PI,2*Math.PI);c.fill();c.restore()});
 };
};
