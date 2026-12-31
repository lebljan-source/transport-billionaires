'use strict';
// Statická fotografie skutečných herních miniatur. Žádné RAF mimo mapu.
globalThis.fleetView=(()=>{
 let renderer,last;
 return (id,list,cargo)=>{
  const T=THREE,img=document.getElementById('fleet18'),color=Cesta.barva(TB.game),mark=Cesta.mark(TB.game),key=color+mark+id+':'+cargo+':'+list.map(x=>x.size+x.cars).join();if(last===key)return;
  renderer??=new T.WebGLRenderer({antialias:true,alpha:true});
  const W=1560,H=232,n=list.length,slot=W*.79/n;
  renderer.setSize(W,H,false);renderer.setClearColor(0,0);renderer.clear();renderer.setScissorTest(true);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,12),sun=new T.DirectionalLight(0xffefd7,2.1);
  scene.add(new T.HemisphereLight(0xe4f7ff,0xd3c2a8,1.8),sun);sun.position.set(3,5,4);
  const f=list[0].f,rail=f==='train',width=({bus:id==='bus'?.31:.41,truck:.4,ship:.62,plane:id==='blimp'?.73:.51,tram:.423})[f]||(.24+.16*list.at(-1).cars);
  const half=Math.max(width/2,slot/H*(rail?.1:f==='ship'?.16:f==='plane'?.175:.098));
  camera.left=-half;camera.right=half;camera.top=half*H/slot;camera.bottom=-camera.top;camera.updateProjectionMatrix();
  for(const [i,x] of list.entries()){
   const group=new T.Group();scene.add(group);group.userData.surfaces={material:()=>new T.MeshStandardMaterial({roughness:.48,metalness:.1})};
   const l={vehicle:id,size:x.size,cars:x.cars,cargo,t:.5,dir:1,load:1,wait:0};
   makeVehicle(group,{color,mark,l,points:[{x:-1,y:0,z:0},{x:1,y:0,z:0}]},Workshop.kit)(.3);
   group.traverse(o=>{if(o.isInstancedMesh&&o.instanceColor){const a=o.instanceColor.array;for(let j=0;j<a.length;j+=3)a[j]%=2;o.instanceColor.needsUpdate=true}});
   const center=rail?-.081*x.cars:x.size==='L'&&(f==='tram'||f==='bus'&&id!=='bus')?-.077:0;
   const height=f==='plane'&&id==='blimp'?.119:f==='ship'?.063:.054;
   camera.position.set(center+1.55,height+(f==='plane'?2.9:1.55),4);camera.lookAt(center,height,0);
   const left=W*.21+i*slot;renderer.setViewport(left,0,slot,H);renderer.setScissor(left,0,slot,H);renderer.render(scene,camera);
   group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});scene.remove(group);
  }
  renderer.setScissorTest(false);img.src=renderer.domElement.toDataURL();last=key;
 };
})();
