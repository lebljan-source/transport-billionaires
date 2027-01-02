'use strict';
// Floating origin tangent scene. Distant landscape is composited over the same geodetic centre.
// Stejný generátor pro okamžité sestavení i přípravu během přeletu.
globalThis.makeLocal=function(...args){
 const steps=prepareLocal(...args);let step;do step=steps.next();while(!step.done);return step.value;
};
globalThis.prepareLocal=function*(place,view,season,planet,quality){
 const T=THREE,{R,rad,wrap,clamp,height}=World,origin=place||{lat:view.lat,lon:view.lon,name:'Krajina'},p=origin;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.004,125),fog=scene.fog=new T.FogExp2(0xb6dadd,.08);
 const key=new T.DirectionalLight(0xffe6c1,2.1),fill=new T.HemisphereLight(0xc8eeff,0xf5c689,1.66);key.position.set(-5,5,-2);key.castShadow=!!quality.shadow;
 Object.assign(key.shadow.camera,{left:-3.7,right:3.7,bottom:-3.7,top:3.7,near:.12,far:16});key.shadow.mapSize.set(quality.shadow,quality.shadow);key.shadow.bias=-.00014;key.shadow.normalBias=.003;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;scene.add(key,fill);
 const clock={time:{value:0},night:{value:0}},sample=document.createElement('canvas').getContext('2d',{willReadFrequently:true});sample.canvas.width=sample.canvas.height=1;
 function read(tex){const img=planet.u[tex].value.image;sample.drawImage(img,Math.floor((p.lon+180)/360*img.width),Math.floor((90-p.lat)/180*img.height),1,1,0,0,1,1);return sample.getImageData(0,0,1,1).data}
 const [land,,peak]=read('map'),[red,green]=read('earth'),ocean=!place&&land<114,desert=red>green+4&&!p.pop,snow=season===3||Math.abs(p.lat)>69;
 const terrain=new T.PlaneGeometry(1,1,quality.grid,quality.grid);terrain.rotateX(-Math.PI/2);
 const pos=terrain.attributes.position,cols=[],hill=c=>Math.sign(c)*(Math.abs(c)*10+Math.abs(c*2)**8*32);
 const colA=new T.Color(snow?'#c3d3d5':desert?'#c29659':['#74ad52','#588849','#a6933e','#dae9ef'][season]),colB=new T.Color(snow?'#fafaf5':desert?'#e7c696':'#b0bf60');
 function relief(x,z){
  if(ocean)return -.12;
  const rugged=clamp((Math.hypot(x,z)-5)/8,0,1);
  return height(p,x,z)+rugged*(1+Math.sin(.36*x+p.lon)*.39+Math.cos(.51*z+.46*x)*.36+Math.sin(z*1.3-x)*.16)*(1+peak/70);
 }
 const colTmp=new T.Color(),fieldTint=new T.Color('#d9b866'),slope=new T.Color('#426b56'),ice=new T.Color('#e3ebe9');
 for(let i=0;i<pos.count;i++){
  if(i%4096===0)yield;
  const x=hill(pos.getX(i)),z=hill(pos.getZ(i)),r=Math.hypot(x,z),rugged=clamp((r-5)/8,0,1);
  let h=relief(x,z);
  if(place?.pop&&Plany.get(place)&&Math.max(Math.abs(x),Math.abs(z))<3.12)h=-.035;
  pos.setXYZ(i,x,h,z);
  const c=colTmp.copy(colA).lerp(colB,.35+.19*Math.sin(2.5*x+z)+.14*Math.sin(z*5.2-x*3)+.09*Math.cos(23*z));
  const field=Math.floor(x*1.6)+Math.floor(z*2.7)*31;
  if(!desert&&!snow&&r>2.55&&h<.18)c.lerp(fieldTint,(.5+.5*Math.sin(field*77))*.54);
  c.lerp(slope,clamp((h-.18)*.9,0,.68));if(h>1.35)c.lerp(ice,clamp(h-1.35,0,1));cols.push(c.r,c.g,c.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(cols,3));terrain.computeVertexNormals();
 const surfaces=Surfaces.create(scene,clock,season,quality);
 const outer=key.clone();outer.intensity=0;
 if(quality.shadow){
  for(const [light,size,res] of [[key,1.76,quality.shadow],[outer,6.1,quality.shadow===2048?2048:1024]]){
   const sh=light.shadow;Object.assign(sh.camera,{left:-size,right:size,bottom:-size,top:size,far:22});sh.camera.updateProjectionMatrix();
   sh.mapSize.set(res,res);sh.normalBias=size/res*1.42;sh.autoUpdate=false;sh.needsUpdate=true;
  }
  scene.add(outer);
 }
 const ground=new T.Mesh(terrain,surfaces.material('land'));ground.receiveShadow=true;scene.add(ground);
 const game=TB.game,version=game.version,plan=Workshop.layout(game,p,relief);scene.userData.koridory=plan.edges.length;
 yield;
 const animate=ocean?()=>{}:yield* makeModels(scene,p,season,clock,plan.clear,quality);
 yield;
 const traffic=Workshop.scenery(scene,plan);
 const reflection=new T.WebGLRenderTarget(quality.mirror||1,quality.mirror*.6||1),mirror=new T.PerspectiveCamera(),screen={value:new T.Vector2()};
 const air=makeAir(scene,clock,planet.u.noise,season,quality);
 const poolGrid=quality.grid===256?192:80;
 const pool=new T.PlaneGeometry(1,1,poolGrid,poolGrid),points=pool.attributes.position;
 for(let i=0;i<points.count;i++)points.setXY(i,hill(points.getX(i)),hill(points.getY(i)));
 const water=new T.Mesh(pool,new T.ShaderMaterial({uniforms:{...clock,screen,solar:air.solar,reflection:{value:reflection.texture},noise:planet.u.noise},
 vertexShader:`varying vec3 world;uniform float time;void main(){world=(modelMatrix*vec4(position,1.)).xyz;
 world.y+=.0016*sin(27.*world.x+12.*world.z+time*1.3)+.00085*sin(37.*world.z-time*2.7);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`varying vec3 world;uniform float night,time;uniform sampler2D reflection,noise;uniform vec2 screen;uniform vec3 solar;
 void main(){vec3 v=normalize(cameraPosition-world);vec2 p=world.xz;vec2 uv=gl_FragCoord.xy/screen;
 float a=texture2D(noise,p*vec2(.65,3.)+time*.036).r;float b=texture2D(noise,p*vec2(1.7,7.)-time*.049).r;
 vec3 n=normalize(vec3((a-.5)*.4,1.,(b-.5)*.48));
 float swell=sin(72.*p.y+5.*a+time*1.7)+sin(114.*p.y+18.*p.x+time*2.3);
 vec2 ripple=vec2((a-.5)*.54+.12*sin(110.*p.x+time),b-.5+.19*swell)*.028;
 vec3 mirror=texture2D(reflection,vec2(1.-uv.x,uv.y)+ripple).rgb;
 n.xz+=ripple*3.2;n=normalize(n);
 float shine=pow(max(0.,dot(n,normalize(solar+v))),170.);
 vec3 river=mix(vec3(.014,.092,.111),vec3(.003,.018,.041),night)*(a*.47+b*.49+.5);
 float shore=${p.pop?`abs(abs(p.x+.52-.34*sin(1.7*p.y+.3)-.19*sin(.63*p.y+(${p.name==='Praha'?'0.0':p.lat.toFixed(5)})))-.139)`:p.kind==='přístav'?'abs(p.x+.539)':'1.'};
 float foam=(1.-smoothstep(.0,.014+.011*a,shore))*smoothstep(.35,.8,a*.56+b*.44+.19*swell);
 vec3 c=mix(river,mirror,${quality.hz?1:0}.*(.26+.61*pow(1.-max(v.y,0.),2.)))+shine*vec3(2.4,1.8,1.2)*(1.-night*.88);
 c+=vec3(1.,.63,.19)*night*${quality.hz?1:0}.*max(0.,mirror.r-.32)*.65;
 c+=foam*vec3(.32,.43,.42)*(1.-night*.79);
 c=mix(c,mix(vec3(.51,.68,.78),vec3(.013,.038,.09),night),smoothstep(4.,25.,length(cameraPosition-world)));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));water.rotation.x=-Math.PI/2;scene.add(water);
 const sky=new T.Color('#b6dadd'),darkSky=new T.Color('#1b3156'),tmp=new T.Vector3(),target=new T.Vector3(),sun=new T.Color('#ffdeae'),moon=new T.Color('#83afff'),day=new T.Color('#c8e8ff'),dusk=new T.Color('#96bdff'),sand=new T.Color('#e5b683'),shade=new T.Color('#697ab3');
 const blendScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),rt=new T.WebGLRenderTarget(960,600),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:rt.texture,transparent:true,depthTest:false}));blendScene.add(quad);
 // Refresh moving reflections at the selected rate; never lag behind camera motion.
 let lastMirror=-1;
 function draw(renderer,v,tilt,time){
  const d=v.d,n=v.night;clock.time.value=time;clock.night.value=n;
  const x=wrap(v.lon-p.lon)*rad*R*Math.cos(p.lat*rad),z=(p.lat-v.lat)*rad*R;
  const h=ocean?0:Math.max(.02,height(p,x,z));target.set(x,h,z);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  tmp.set(Math.sin(v.yaw),0,Math.cos(v.yaw));camera.position.copy(target).addScaledVector(tmp,d*Math.sin(tilt));camera.position.y+=d*Math.cos(tilt);
  camera.up.copy(tmp).multiplyScalar(-Math.cos(tilt));camera.up.y=Math.sin(tilt);camera.lookAt(target);
  traffic(Pohyb.clock);animate(Pohyb.clock,n,camera,d,quality.shadow&&key.userData.angle!==Math.round((.47+.24*Math.sin(game.time/74))*20)/20);fog.color.copy(sky).lerp(darkSky,n);fog.density=.092/(1+d*.087);key.intensity=2.34-1.57*n;key.color.copy(sun).lerp(moon,n);
  fill.intensity=1.71-.48*n;fill.color.copy(day).lerp(dusk,n);fill.groundColor.copy(sand).lerp(shade,n);
  const fade=d>10,bloom=!fade&&quality.hz&&n>.015&&renderer.extensions.has('EXT_color_buffer_float');renderer.setClearColor(fog.color);
  const angle=.47+.24*Math.sin(game.time/74)-n*1.76;
  air.solar.value.set(-.92*Math.cos(angle),Math.sin(angle),-.39*Math.cos(angle)).normalize();
  const elevation=Math.round((.47+.24*Math.sin(game.time/74))*20)/20;
  if(key.userData.angle!==elevation){
   key.userData.angle=elevation;key.position.set(-.92,Math.tan(elevation),-.39).setLength(9);
   outer.position.copy(key.position);key.shadow.needsUpdate=outer.shadow.needsUpdate=true;
  }
  if(season===2||season===3){key.intensity*=.58;fog.density*=1.53}
  air.visible(false);
  if(quality.hz&&(p.pop||p.kind==='přístav'||ocean)&&d<15&&(!TB.stable||time-lastMirror>1/quality.hz)){
   lastMirror=time;
   mirror.copy(camera);mirror.position.y*=-1;mirror.up.y*=-1;mirror.lookAt(target.x,-target.y,target.z);
   const u=surfaces.uniforms;u.wetMirror.value=null;u.reflecting.value=0;
   renderer.setRenderTarget(reflection);renderer.setClearColor(fog.color);renderer.clear();water.visible=false;ground.visible=false;renderer.render(scene,mirror);ground.visible=true;water.visible=true;
   u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);u.wetMirror.value=reflection.texture;u.reflecting.value=1;
  }
  air.visible(true,d,tilt);
  if(fade)screen.value.set(rt.width,rt.height);else renderer.getDrawingBufferSize(screen.value);
  renderer.setRenderTarget(fade?rt:bloom?air.target(screen.value):null);
  renderer.clear();renderer.render(scene,camera);
  if(bloom)air.bloom(renderer);
  if(fade){renderer.setRenderTarget(null);quad.material.opacity=1-clamp((d-10)/40,0,1);renderer.render(blendScene,ortho)}
  renderer.setClearColor(0x040d20);
 }
 function dispose(){scene.userData.planTexture?.dispose();air.dispose();for(const s of [scene,blendScene])s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});reflection.dispose();rt.dispose();key.shadow.dispose();outer.shadow.dispose();surfaces.dispose()}
 return {place,origin,scene,camera,ground,season,quality,draw,dispose};
};
