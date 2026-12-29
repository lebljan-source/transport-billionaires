'use strict';
// Atlas samplers contain display colours. Custom shaders return display RGB directly.
globalThis.makePlanet=async function(scene){
 const T=THREE,{R,rng}=World;
 const load=new T.TextureLoader(), u={};
 await Promise.all(Object.entries(ATLAS).map(async ([name,src])=>{
  const tex=await load.loadAsync(src);tex.wrapS=T.RepeatWrapping;if(name==='noise')tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;u[name]={value:tex};
 }));
 // Prebake lit neighbourhoods. Keep the halos in the texture rather than 500 draw calls.
 const c=document.createElement('canvas');c.width=4096;c.height=2048;const g=c.getContext('2d');
 const rnd=rng('lumi');
 for(const p of World.cities){let x=(p.lon+180)/360*c.width,y=(90-p.lat)/180*c.height,r=2+Math.sqrt(p.pop/1e6)*2.1;
  let glow=g.createRadialGradient(x,y,0,x,y,2*r);glow.addColorStop(0,'#ffb545');glow.addColorStop(.28,'#ff8b282e');glow.addColorStop(1,'#ff8b2800');g.fillStyle=glow;g.fillRect(x-2*r,y-2*r,4*r,4*r);
  g.fillStyle='#ffeca8';for(let j=0;j<r*3;j++)g.fillRect(x+(rnd()-rnd())*r,y+(rnd()-rnd())*r,1,1);
 }
 u.lightsMap={value:new T.CanvasTexture(c)};u.sunDir={value:new T.Vector3()};u.time={value:0};u.dist={value:1};u.winter={value:0};
 const common=`uniform sampler2D earth,map,noise,lightsMap;
 uniform vec3 sunDir;uniform float dist,time,winter;
 varying vec3 vPos;varying vec2 vUV;
 float hill(vec2 p){return texture2D(map,p).b*texture2D(noise,p*75.).r;}`;
 const globe=new T.Mesh(new T.SphereGeometry(R,320,160),new T.ShaderMaterial({uniforms:u,
  vertexShader:common+`void main(){vUV=uv;float h=hill(uv)*smoothstep(80.,1600.,dist)*135.;vPos=position+normal*h;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);}`,
  fragmentShader:common+`
  void main(){
   vec2 p=vUV;vec3 n=normalize(vPos);vec3 eye=normalize(cameraPosition-vPos);
   float incidence=max(dot(n,eye),0.);float daylight=dot(n,sunDir);
   float d=smoothstep(-.16,.22,daylight);float macro=smoothstep(100.,2300.,dist);
   vec3 src=texture2D(earth,p).rgb;vec3 mask=texture2D(map,p).rgb;
   float land=smoothstep(.22,.72,mask.r);
   float f=texture2D(noise,p*64.).r;float grain=texture2D(noise,p*920.).r;
   float desert=smoothstep(-.025,.115,src.r-src.g+.045)*(1.-smoothstep(.72,.93,src.b));
   vec3 forest=mix(vec3(.073,.27,.25),vec3(.62,.75,.34),smoothstep(.42,.82,src.g+(f-.5)*.11));
   vec3 ochre=mix(vec3(.55,.29,.135),vec3(1.,.88,.63),smoothstep(.50,1.,src.r));
   vec3 ground=mix(forest,ochre,desert);
   float h=hill(p);float snow=smoothstep(.33,.75,h+src.b*.31)+smoothstep(.77,.94,src.b);
   ground=mix(ground,vec3(.92,.958,.99),clamp(snow+winter*smoothstep(.58,.8,p.y)*.71,0.,1.));
   ground*=clamp(.97+(src.g-texture2D(earth,p,2.4).g)*2.2+.65*(h-hill(p+vec2(.00033,-.00021)))+(grain-.5)*.15,.42,1.37);
   float beach=texture2D(map,p,3.8).r;
   vec3 water=mix(vec3(.018,.125,.257),vec3(.075,.43,.61),smoothstep(.29,.83,src.g)+f*.16);
   water=mix(water,vec3(.11,.77,.78),smoothstep(.02,.72,beach)*.85);
   float gloss=pow(max(0.,dot(n,normalize(sunDir+eye))),48.);
   water+=vec3(.85,.96,1.)*gloss*(.24+grain*.65);
   vec3 albedo=mix(water,ground,land);
   albedo=mix(albedo,vec3(.2,.61,.75),mask.g*(1.-macro*.58));
   vec3 col=albedo*(vec3(.08,.14,.29)+d*(.54+.52*max(0.,daylight))*vec3(1.09,1.,.87));
   col=col/(vec3(1.)+max(col-.65,vec3(0.))*.65);
   col+=vec3(.035,.078,.115)*land*(1.-d);
   col+=texture2D(lightsMap,p).rgb*vec3(.89,.82,.71)*(1.-d)*smoothstep(7.,500.,dist);
   vec2 q=vec2(p.x+sin(28.*p.y)*.021+time*.00016,p.y);
   float clouds=smoothstep(.57,.84,texture2D(noise,q*3.1).r*.68+texture2D(noise,q*14.).r*.32)*macro;
   col=mix(col,vec3(.95,.98,1.)*(.16+.86*d),clouds*.79);
   float rim=pow(1.-incidence,2.85)*macro;
   col+=vec3(.17,.55,.95)*(rim+.05)*(.27+.89*d);
   col+=vec3(1.,.32,.08)*exp(-abs(daylight)*13.)*.32;
   gl_FragColor=vec4(col,1.);
  }`}));scene.add(globe);
 const halo=new T.Mesh(new T.SphereGeometry(R*1.078,160,80),new T.ShaderMaterial({uniforms:u,transparent:true,side:T.BackSide,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 pos;uniform vec3 sunDir;uniform float dist;
 void main(){vec3 v=normalize(pos-cameraPosition);float r=length(cross(cameraPosition,v))/6371.;float a=exp(-max(0.,r-1.)*65.)*smoothstep(1700.,6500.,dist);gl_FragColor=vec4(vec3(.13,.5,1.)*(.6+.6*dot(normalize(pos),sunDir)),a);}`}));scene.add(halo);
 const stars=[];for(let i=0;i<10000;i++){let p=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(75000);stars.push(...p.toArray())}
 const sky=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({color:0x9dcbee,size:1.35,transparent:true,opacity:.58,sizeAttenuation:false}));scene.add(sky);
 return {u,globe,halo,sky};
};
