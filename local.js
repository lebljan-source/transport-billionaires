'use strict';
// Floating origin tangent scene. Distant landscape is composited over the same geodetic centre.
globalThis.makeLocal=function(place,view,season,planet){
 const T=THREE,{R,rad,wrap,clamp,height}=World,origin=place||{lat:view.lat,lon:view.lon,name:'Krajina'},p=origin;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.004,125),fog=scene.fog=new T.FogExp2(0xb6dadd,.08);
 const key=new T.DirectionalLight(0xffe6c1,2.1),fill=new T.HemisphereLight(0xc8eeff,0xf5c689,1.66);key.position.set(-5,5,-2);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-3.7,right:3.7,bottom:-3.7,top:3.7,near:.12,far:16});key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00014;key.shadow.normalBias=.003;key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;scene.add(key,fill);
 const clock={time:{value:0},night:{value:0}},sample=document.createElement('canvas').getContext('2d',{willReadFrequently:true});sample.canvas.width=sample.canvas.height=1;
 function read(tex){const img=planet.u[tex].value.image;sample.drawImage(img,Math.floor((p.lon+180)/360*img.width),Math.floor((90-p.lat)/180*img.height),1,1,0,0,1,1);return sample.getImageData(0,0,1,1).data}
 const [land,,peak]=read('map'),[red,green]=read('earth'),ocean=!place&&land<114,desert=red>green+4&&!p.pop,snow=season===3||Math.abs(p.lat)>69;
 const terrain=new T.PlaneGeometry(1,1,256,256);terrain.rotateX(-Math.PI/2);
 const pos=terrain.attributes.position,cols=[],hill=c=>Math.sign(c)*(Math.abs(c)*10+Math.abs(c*2)**8*32);
 const colA=new T.Color(snow?'#c3d3d5':desert?'#c29659':['#74ad52','#588849','#a6933e','#dae9ef'][season]),colB=new T.Color(snow?'#fafaf5':desert?'#e7c696':'#b0bf60');
 for(let i=0;i<pos.count;i++){
  const x=hill(pos.getX(i)),z=hill(pos.getZ(i)),r=Math.hypot(x,z),rugged=clamp((r-5)/8,0,1);
  let h=height(p,x,z);
  h+=rugged*(1+Math.sin(.36*x+p.lon)*.39+Math.cos(.51*z+.46*x)*.36+Math.sin(z*1.3-x)*.16)*(1+peak/70);
  if(ocean)h=-.12;
  pos.setXYZ(i,x,h,z);
  const c=colA.clone().lerp(colB,.35+.19*Math.sin(2.5*x+z)+.14*Math.sin(z*5.2-x*3)+.09*Math.cos(23*z));
  const field=Math.floor(x*1.6)+Math.floor(z*2.7)*31;
  if(!desert&&!snow&&r>2.55&&h<.18)c.lerp(new T.Color('#d9b866'),(.5+.5*Math.sin(field*77))*.54);
  c.lerp(new T.Color('#426b56'),clamp((h-.18)*.9,0,.68));if(h>1.35)c.lerp(new T.Color('#e3ebe9'),clamp(h-1.35,0,1));cols.push(c.r,c.g,c.b);
 }
 terrain.setAttribute('color',new T.Float32BufferAttribute(cols,3));terrain.computeVertexNormals();
 const ground=new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));ground.receiveShadow=true;scene.add(ground);
 const game=TB.game,version=game.version,plan=Workshop.layout(game,place);
 const animate=ocean?()=>{}:makeModels(scene,p,season,clock,plan.clear),traffic=Workshop.scenery(scene,plan);
 const reflection=new T.WebGLRenderTarget(640,384),mirror=new T.PerspectiveCamera(),screen={value:new T.Vector2()};
 const water=new T.Mesh(new T.PlaneGeometry(74,74),new T.ShaderMaterial({uniforms:{...clock,screen,reflection:{value:reflection.texture},noise:planet.u.noise},
 vertexShader:`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`varying vec3 world;uniform float night,time;uniform sampler2D reflection,noise;uniform vec2 screen;
 void main(){vec3 v=normalize(cameraPosition-world);vec2 p=world.xz;vec2 uv=gl_FragCoord.xy/screen;
 float a=texture2D(noise,p*vec2(.65,3.)+time*.036).r;float b=texture2D(noise,p*vec2(1.7,7.)-time*.049).r;
 vec3 n=normalize(vec3((a-.5)*.4,1.,(b-.5)*.48));
 float swell=sin(72.*p.y+5.*a+time*1.7)+sin(114.*p.y+18.*p.x+time*2.3);
 vec3 mirror=texture2D(reflection,vec2(1.-uv.x,uv.y)+vec2((a-.5)*.54,b-.5+.15*swell)*.018).rgb;
 float shine=pow(max(0.,dot(n,normalize(vec3(-.69,.67,-.29)+v))),100.);
 vec3 river=mix(vec3(.016,.175,.217),vec3(.001,.013,.043),night)*(a*.35+b*.35+.7);
 river+=vec3(.013,.035,.041)*smoothstep(1.22,1.96,swell)*(.93-.8*night);
 vec3 c=mix(river,mirror,.32+.44*pow(1.-max(v.y,0.),2.))+shine*vec3(.69,.61,.41)*(1.-night*.88);
 c+=vec3(1.,.63,.19)*night*max(0.,mirror.r-.32)*.65;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}));water.rotation.x=-Math.PI/2;scene.add(water);
 const sky=new T.Color('#b6dadd'),darkSky=new T.Color('#1b3156'),tmp=new T.Vector3(),target=new T.Vector3(),c0=new T.Color();
 const blendScene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),rt=new T.WebGLRenderTarget(960,600),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:rt.texture,transparent:true,depthTest:false}));blendScene.add(quad);
 // Refresh moving reflections at 12 Hz; never lag behind camera motion.
 let lastMirror=-1;
 function draw(renderer,v,tilt,time){
  const d=v.d,n=v.night;clock.time.value=time;clock.night.value=n;
  const x=wrap(v.lon-p.lon)*rad*R*Math.cos(p.lat*rad),z=(p.lat-v.lat)*rad*R;
  const h=ocean?0:Math.max(.02,height(p,x,z));target.set(x,h,z);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  tmp.set(Math.sin(v.yaw),0,Math.cos(v.yaw));camera.position.copy(target).addScaledVector(tmp,d*Math.sin(tilt));camera.position.y+=d*Math.cos(tilt);
  camera.up.copy(tmp).multiplyScalar(-Math.cos(tilt));camera.up.y=Math.sin(tilt);camera.lookAt(target);
  traffic(game.time);animate(time,n);fog.color.copy(sky).lerp(darkSky,n);fog.density=.092/(1+d*.087);key.intensity=2.34-1.57*n;key.color.set('#ffdeae').lerp(c0.set('#83afff'),n);
  fill.intensity=1.47-.5*n;fill.color.set('#c8e8ff').lerp(c0.set('#96bdff'),n);fill.groundColor.set('#e5b683').lerp(c0.set('#697ab3'),n);
  const fade=d>10;renderer.setClearColor(fog.color);
  if((p.pop||p.kind==='přístav'||ocean)&&d<15&&(!TB.stable||time-lastMirror>1/12)){
   lastMirror=time;
   mirror.copy(camera);mirror.position.y*=-1;mirror.up.y*=-1;mirror.lookAt(target.x,-target.y,target.z);
   renderer.setRenderTarget(reflection);renderer.setClearColor(fog.color);renderer.clear();water.visible=false;ground.visible=false;renderer.render(scene,mirror);ground.visible=true;water.visible=true;
  }
  renderer.setRenderTarget(fade?rt:null);if(fade)screen.value.set(rt.width,rt.height);else renderer.getDrawingBufferSize(screen.value);
  renderer.clear();renderer.render(scene,camera);
  if(fade){renderer.setRenderTarget(null);quad.material.opacity=1-clamp((d-10)/40,0,1);renderer.render(blendScene,ortho)}
  renderer.setClearColor(0x040d20);
 }
 function dispose(){for(const s of [scene,blendScene])s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()});reflection.dispose();rt.dispose();key.shadow.dispose()}
 return {place,origin,scene,camera,ground,season,draw,dispose};
};
