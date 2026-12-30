'use strict';
// Original score: a slow glass mallet over breathing fifths. No samples, no network.
globalThis.makeSound=function(game){
 const btn=document.getElementById('sound');let ctx,bus,mode=0,beat=0,next=0,last=0,stamp=0,version=game.version;
 function note(f,at,len,gain,wave='sine',rise=.014,end=f){
  const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=wave;
  osc.frequency.setValueAtTime(f,at);osc.frequency.exponentialRampToValueAtTime(end,at+len);
  env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(gain,at+rise);
  env.gain.exponentialRampToValueAtTime(.0001,at+len);
  osc.connect(env).connect(bus);osc.start(at);osc.stop(at+len+.01);
 }
 function score(){
  if(!mode||document.hidden||ctx.state!=='running')return;
  const t=ctx.currentTime;
  if(game.version!==version){version=game.version;note(235,t,.17,.12,'triangle',.006,83);note(410,t+.08,.19,.075)}
  if(game.income!==last){last=game.income;if(t-stamp>1.7){stamp=t;note(782,t,.34,.075);note(1174,t+.095,.5,.056)}}
  if(mode!==2)return;
  if(next<t)next=t+.015;
  while(next<t+.2){
   const bar=Math.floor(beat/8)%8,step=beat%8,root=[50,45,48,43,47,45,41,43][bar];
   const hz=n=>440*2**((n-69)/12),color=[3,3,4,4,3,3,4,4][bar];
   if(!step)for(const d of [-12,7,14])note(hz(root+d),next,4.35,.04,'sine',.51);
   const degree=[[12,null,19,14,null,12+color,null,26],[19,null,null,12,14,null,7,null],[12+color,19,null,null,26,19,null,14]][(bar+Math.floor(beat/64))%3][step];
   if(degree!==null){const f=hz(root+degree);note(f,next,1.96,.053);note(f*2.002,next,.48,.012,'triangle')}
   beat++;next+=.46;
  }
 }
 btn.onclick=async()=>{
  try{
   ctx??=new AudioContext();await ctx.resume();mode=(mode+1)%3;
   if(bus){const old=bus;old.gain.setTargetAtTime(0,ctx.currentTime,.017);setTimeout(()=>old.disconnect(),250)}
   bus=ctx.createGain();bus.gain.value=.62;bus.connect(ctx.destination);
   last=game.income;version=game.version;next=ctx.currentTime;beat=0;
   if(mode){note(492,next,.21,.08);note(738,next+.075,.36,.065)}
   btn.dataset.mode=String(mode);btn.setAttribute('aria-pressed',String(!!mode));btn.classList.toggle('active',!!mode);
   btn.querySelector('span').textContent=['Ticho','Efekty','Hudba'][mode];btn.title=['Zapnout zvuky','Přidat hudbu','Vypnout zvuk'][mode];
  }catch{btn.title='Zvuk se nepodařilo spustit'}
 };
 document.addEventListener('visibilitychange',()=>{if(ctx)document.hidden?ctx.suspend():ctx.resume()});
 return {award(){if(mode&&ctx?.state==='running')note(430,ctx.currentTime,.72,.15,'triangle',.02,1320)},update:score,get state(){return ctx?.state},get beat(){return beat}};
};
