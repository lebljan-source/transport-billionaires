'use strict';
// Dóm oblohy, srážky a záře světel. Čas oblohy neovládá kalendář firmy.
globalThis.makeAir=function(scene,clock,noise,season,quality){
 const T=THREE,solar={value:new T.Vector3()},snow=season===3,cloudiness=season===2?.32:snow?.21:season===0?.12:0;
 const sky=new T.Mesh(new T.SphereGeometry(77,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{...clock,noise,solar,cloudiness:{value:cloudiness}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`varying vec3 dir;uniform float night,time,cloudiness;uniform sampler2D noise;uniform vec3 solar;
  void main(){
   vec3 ray=normalize(dir);float y=max(.001,ray.y),mu=dot(solar,ray);
   float mie=.014/pow(max(.011,1.012-mu),1.27);
   vec3 extinction=exp(-vec3(.11,.18,.32)/(.05+y));
   vec3 scatter=(1.-extinction)*(.75+.25*mu*mu);
   vec3 blue=scatter*vec3(.55,.769,1.09)+vec3(.026,.13,.275)*extinction;
   vec3 color=mix(blue,vec3(.01,.026,.067)*(.33+.67*scatter),night);
   color+=vec3(1.,.72,.39)*(mie+12.*smoothstep(.99979,.99992,mu))*(1.-night);
   vec2 st=ray.xz/(y+.108)*.115+time*vec2(.004,.0008);
   float f=texture2D(noise,st).r*.52+texture2D(noise,st*3.1).r*.26+texture2D(noise,st*8.).r*.15+texture2D(noise,st*21.).r*.07;
   float cloud=smoothstep(.49,.69,f+cloudiness)*smoothstep(.017,.13,y);
   color=mix(color,mix(vec3(.39,.46,.54),vec3(1.38,1.42,1.45),smoothstep(.4,.8,f))*(1.-.96*night)*(1.-1.65*cloudiness),cloud*.86);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));sky.frustumCulled=false;sky.renderOrder=10;scene.add(sky);
 let drops;
 if(season!==1){
  const rng=World.rng('srazky'),coords=[];
  for(let i=0;i<quality.grid*(season===0?8:19);i++)coords.push(rng(),rng(),rng());
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  drops=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...clock,flake:{value:+snow}},
   vertexShader:`uniform float time,flake;varying float strength;void main(){
    vec3 a=position;float t=time*(.75+.39*a.z);
    a.x=fract(a.x-.029*t+flake*.018*cos(t*1.7+a.y*19.));a.y=fract(a.y-t*mix(.49,.069,flake));
    vec3 world=4.*(a-.25);
    world=cameraPosition+mod(world-cameraPosition+2.,4.)-2.;
    vec4 pos=viewMatrix*vec4(world,1.);gl_Position=projectionMatrix*pos;
    gl_PointSize=clamp(mix(24.,7.,flake)/(.46-pos.z),2.,36.);
    strength=(1.-smoothstep(1.32,2.,-pos.z))*smoothstep(.044,.27,-pos.z);
   }`,fragmentShader:`uniform float flake,night;varying float strength;
   void main(){vec2 a=gl_PointCoord-.5;a.x+=a.y*.21;a.x*=mix(8.,1.,flake);
    gl_FragColor=vec4(vec3(.87,.935,1.)*(1.-.46*night),strength*mix(.64,.94,flake)*(1.-smoothstep(.12,.51,length(a))));}`
  }));drops.frustumCulled=false;drops.renderOrder=12;scene.add(drops);
 }
 // Prémiový i střední režim: extrakce jasných míst a dvě velikosti rozptylu z mipmap.
 const hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:quality.grid===256?4:0});
 const halo=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),post=new T.Scene(),px={value:new T.Vector2()};
 const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const uniforms={image:{value:hdr.texture},halo:{value:halo.texture},px,night:clock.night};
 const extract=new T.ShaderMaterial({vertexShader,uniforms,fragmentShader:`varying vec2 v;uniform vec2 px;uniform sampler2D image;
   vec3 bright(vec2 d){return max(vec3(0.),texture2D(image,v+d*px).rgb-.48);}
   void main(){gl_FragColor=vec4(.25*(bright(vec2(1,1))+bright(vec2(-1,1))+bright(vec2(1,-1))+bright(vec2(-1,-1))),1.);}`});
 const mix=new T.ShaderMaterial({vertexShader,uniforms,fragmentShader:`varying vec2 v;uniform sampler2D image,halo;uniform float night;
   void main(){vec3 c=texture2D(image,v).rgb+night*(texture2D(halo,v,1.).rgb*.32+texture2D(halo,v,2.8).rgb*.19);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),extract);post.add(quad);
 return {solar,visible(on,d,tilt){sky.visible=on&&tilt>1.17;if(drops)drops.visible=on&&d<10},
  target(size){hdr.setSize(size.x,size.y);px.value.set(1/size.x,1/size.y);halo.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));return hdr},
  bloom(r){for(const m of [extract,mix]){quad.material=m;r.setRenderTarget(m===mix?null:halo);r.clear();r.render(post,ortho)}},
  dispose(){hdr.dispose();halo.dispose();quad.geometry.dispose();extract.dispose();mix.dispose()}};
};
