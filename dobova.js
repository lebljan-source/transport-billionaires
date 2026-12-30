'use strict';
// Kreslíme tatáž data jako v prostorové scéně. Současný stav není historická předloha.
globalThis.Dobova=(()=>{
 const $=id=>document.getElementById(id),button=$('dobova'),panel=$('listMapy');let place,year;
 function paint(canvas,p,y,reference=false,r=BREHY[p.id][2]/1000){
  const m=Plany.get(p),c=canvas.getContext('2d'),n=canvas.width,k=n/(2*r),modern=reference||y>=1975;
  c.setTransform(k,0,0,k,n/2,n/2);c.fillStyle=reference?'#efeee9':modern?'#ede5d0':'#f1dfb6';c.fillRect(-r,-r,r*2,r*2);
  function path({v}){c.moveTo(...v[0]);for(let i=1;i<v.length;i++)c.lineTo(...v[i])}
  c.lineJoin=c.lineCap='round';
  if(!reference){c.strokeStyle='#ad925831';c.lineWidth=.6/k;for(let i=-Math.floor(r);i<=r;i++){c.beginPath();c.moveTo(i,-r);c.lineTo(i,r);c.moveTo(-r,i);c.lineTo(r,i);c.stroke()}}
  const roads=m.roads.filter(q=>reference||q.from<=y);
  c.beginPath();for(const q of roads)if(q.k<3&&!q.bridge)path(q);c.lineWidth=.145;c.strokeStyle=reference?'#dcd7d0':modern?'#d4b8a0':'#d7ad79';c.stroke();
  for(const [items,color] of [[m.parks,reference?'#b7dca8':'#93b576'],[m.water,reference?'#8dc6df':'#65aaba']]){
   c.beginPath();for(const q of items)if(reference||!q.from||q.from<=y)path(q);c.fillStyle=color;c.fill('evenodd');
   if(items===m.water){c.strokeStyle='#407e88';c.lineWidth=.65/k;c.stroke()}
  }
  for(const q of [0,1,2,3,4,5,6]){
   c.beginPath();for(const s of roads)if((s.bridge?6:s.k)===q)path(s);
   c.strokeStyle=q===5?'#705758':q===6?'#664d3d':reference?'#999993':'#986642';c.lineWidth=[1.05,1.42,2,2.4,2.8,1.2,2.8][q]/k;c.stroke();
   if(q>0&&q!==5){c.strokeStyle=q>=3&&q<5?'#f8bc52':'#fff8dc';c.lineWidth*=.6;c.stroke()}
  }
  c.fillStyle='#653a43';for(const s of m.stations)if(reference||s.from<=y)c.fillRect(s.x-2/k,s.z-2/k,4/k,4/k);
  c.resetTransform();c.textAlign='center';c.font='bold 17px Georgia';c.lineWidth=4;c.strokeStyle='#fff9e2';c.fillStyle='#41332b';let used=[];
  for(const a of m.districts){if(!reference&&a.from>y)continue;
   const x=n/2+k*a.x,z=n/2+k*a.z,w=c.measureText(a.name).width/2;
   if(x<w||x>n-w||z<20||z>n-12||used.some(([u,v,b])=>Math.abs(u-x)<w+b+5&&Math.abs(v-z)<19))continue;
   used.push([x,z,w]);c.strokeText(a.name,x,z);c.fillText(a.name,x,z);
  }
  c.fillStyle='#fff9e2';c.fillRect(10,n-39,k+40,30);c.fillStyle='#302e27';c.fillRect(19,n-21,k,3);c.font='bold 13px sans-serif';c.fillText('1 km',25+k/2,n-24);
 }
 function refresh(){if(!place||!Plany.get(place))return;
  const m=Plany.get(place),y=+$('rezRok').value||year;
  $('nadpisMapy').textContent=place.name+' · '+y;paint($('planMesta'),place,y);
  $('puvodMapy').textContent=(m.real?'Ulice a voda: OSM. ':'Ulice: model, voda: OSM. ')+(y>2020?'Scénář. ':'')+'Období zástavby je odhad. ■ stanice'+({c287:' · předloha jádra 1858',c19:' · předloha okolí 1871',c25:' · předloha doků 1882'}[place.id]||'');
 }
 button.onclick=()=>{if(!place||!Plany.load(place))return;$('rezRok').value='';refresh();panel.showModal()};$('rezRok').onchange=refresh;
 function update(p,y){button.hidden=!p?.pop;place=p;year=y;if(panel.open)refresh()}
 return {update,paint};
})();
