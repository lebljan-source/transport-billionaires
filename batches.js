'use strict';
// Keep one draw per geometry/material. Spatial tiles are contiguous ranges,
// not separate meshes. Only upload new buffers if the visible tile set changes.
globalThis.makeBatches=function*(scene,batches,windowG,modelMat,quality){
 const T=THREE,frustum=new T.Frustum(),vp=new T.Matrix4(),center=new T.Vector3(),sets=[];
 for(const {g,m,objects} of batches.values()){
  yield;
  const mesh=new T.InstancedMesh(g,m,objects.length),tiles=new Map();
  mesh.castShadow=mesh.receiveShadow=m===modelMat||m.userData.foliage===true;
  mesh.frustumCulled=false;scene.add(mesh);
  for(const [mat,color] of objects){
   const e=mat.elements,x=Math.floor(e[12]/.8),z=Math.floor(e[14]/.8),key=x*1024+z;
   if(!tiles.has(key))tiles.set(key,{items:[],bounds:new T.Box3(),visible:true});
   const tile=tiles.get(key);tile.items.push([mat,color]);
   center.setFromMatrixPosition(mat);
   const r=.55*Math.hypot(e[0],e[1],e[2],e[4],e[5],e[6],...(g===windowG?[]:[e[8],e[9],e[10]]));
   tile.bounds.expandByPoint(center.addScalar(-r));tile.bounds.expandByPoint(center.addScalar(2*r));
  }
  let i=0;
  for(const tile of tiles.values()){
   tile.start=i;tile.bounds.expandByScalar(.24);
   for(const [mat,color] of tile.items){mesh.setMatrixAt(i,mat);mesh.setColorAt(i++,color)}
   tile.end=i;delete tile.items;
  }
  const matrices=mesh.instanceMatrix.array,colors=mesh.instanceColor.array;
  sets.push({mesh,tiles:Array.from(tiles.values()),src:matrices.slice(),rgb:colors.slice(),matrices,colors,windows:g===windowG});
 }
 // Let the first shadow bake see the whole scene. The guard band allows
 // small camera movements without any reclassification or GPU uploads.
 let first=true,aspect=0;const pos=new T.Vector3(),rot=new T.Quaternion();
 return (camera,bake)=>{
  if(first){first=false;return}
  if(bake){
   // Rebuild both sun maps from every caster, not only the current view.
   for(const set of sets){
    if(!set.mesh.castShadow)continue;
    set.matrices.set(set.src);set.colors.set(set.rgb);
    for(const tile of set.tiles)tile.visible=true;
    set.mesh.count=set.rgb.length/3;set.mesh.visible=true;
    set.mesh.instanceMatrix.needsUpdate=set.mesh.instanceColor.needsUpdate=true;
   }
   aspect=0;return;
  }
  if(camera.aspect===aspect&&pos.distanceToSquared(camera.position)<.001&&Math.abs(rot.dot(camera.quaternion))>.99999)return;
  aspect=camera.aspect;pos.copy(camera.position);rot.copy(camera.quaternion);
  camera.updateMatrixWorld();frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const set of sets){
   const {mesh,tiles,matrices,colors,src,rgb}=set;let changed=false;
   for(const tile of tiles){
    const visible=frustum.intersectsBox(tile.bounds)&&(!set.windows||tile.bounds.distanceToPoint(pos)<quality.grid*.055);
    if(tile.visible!==visible){tile.visible=visible;changed=true}
   }
   if(!changed)continue;
   let n=0;
   for(const t of tiles)if(t.visible){
    for(let k=t.start*16;k<t.end*16;k++)matrices[n*16+k-t.start*16]=src[k];
    for(let k=t.start*3;k<t.end*3;k++)colors[n*3+k-t.start*3]=rgb[k];
    n+=t.end-t.start;
   }
   mesh.visible=n>0;mesh.count=n;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
  }
 };
};
// One soft billboard per puff. Animation and fading stay on the GPU.
globalThis.makeSmoke=function(scene,smoke,clock){
 if(!smoke.length)return;
 const T=THREE,geo=new T.PlaneGeometry(),phases=[],tmp=new T.Matrix4();
 const mat=new T.ShaderMaterial({uniforms:clock,transparent:true,depthWrite:false,
  vertexShader:`uniform float time;attribute float phase;varying vec2 v;varying float age;
  void main(){vec3 p=instanceMatrix[3].xyz;age=fract(time*.25+phase/11.+abs(p.x));v=uv*2.-1.;
   p+=vec3(-age*age*.68+age*.046*sin(phase+time),age*.59,sin(age*12.+phase)*age*.082);
   vec4 eye=modelViewMatrix*vec4(p,1.);eye.xy+=position.xy*(.075+age*.34);gl_Position=projectionMatrix*eye;}`,
  fragmentShader:`uniform float night;varying vec2 v;varying float age;
  void main(){float a=1.-smoothstep(.05,1.,dot(v,v));gl_FragColor=vec4(mix(vec3(.58,.52,.45),vec3(.17,.22,.35),night),a*.62*pow(1.-age,1.5));
   #include <colorspace_fragment>
  }`});
 const clouds=new T.InstancedMesh(geo,mat,smoke.length*11);
 for(const [x,y,z] of smoke)for(let i=0;i<11;i++){clouds.setMatrixAt(phases.length,tmp.makeTranslation(x,y,z));phases.push(i)}
 geo.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(phases),1));
 clouds.computeBoundingSphere();clouds.boundingSphere.radius+=1;scene.add(clouds);
};
