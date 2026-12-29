'use strict';
// One repeating RGBA layer per finish. R = linear albedo factor, GB = normal XY, A = roughness.
// Derive the normals from the same periodic height field as the joints; no image files.
globalThis.Surfaces=(()=>{
 const T=THREE,N=128,clamp=x=>Math.min(1,Math.max(0,x));let texture;
 function makeMaps(){
  const data=new Uint8Array(N*N*9*4),height=new Float32Array(N*N),rand=World.rng('povrchy'),grain=()=>rand()-.5;
  for(let k=0;k<9;k++){
   const start=k*N*N*4;
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=x+y*N,j=start+i*4,u=x*Math.PI/64,v=y*Math.PI/64;
    const coarse=Math.sin(3*u+Math.cos(v*4))*Math.sin(v*2)+.5*Math.sin(7*u+v*5)+.26*Math.sin(19*v-u*4),g=grain();
    let a=.9+.07*coarse+.25*g,h=.13*g+.05*coarse,r=.83;
    if(k===1||k===4||k===8){ // cihla, dlažba, pálené tašky
     const row=k===1?8:16,b=Math.floor(y/row),xx=x+(b%2)*8,X=xx%16,Y=y%row;
     const edge=Math.min(X,16-X,Y,row-Y),block=Math.sin(121*Math.floor(xx/16)+41*b);
     h+=Math.min(1,edge*.6)*.58;a+=block*.15;
     if(edge===0)a=k===1?1.32:.47;
     if(k===8){h+=Y*.039+.25*Math.sin(X*.39);a+=.16*Math.sin(X*.39)-.2*Y/row}
     r=k===4?.65:.78;
    }else if(k===2){a=.95+coarse*.04;h=.073*Math.sin(u*3+v)+.03*g;r=.13+.022*coarse} // sklo
    else if(k===3){a=.74+g*.58+.12*coarse;h=.27*g;r=.86+.19*g} // kamenivo
    else if(k===5){a=.94+grain()*.09+.06*Math.sin(v*31);h=g*.05+.054*Math.sin(v*31);r=.28+.16*g} // kov
    else if(k===6){a=.77+g*.69+.17*coarse;h=.34*g+.23*coarse;r=.93} // tráva
    else if(k===7){const s=Math.abs(coarse);a=.62+.29*s+.35*g;h=.81*s+.21*g;r=.9} // skála
    height[i]=h;data[j]=255*clamp(a*.68);data[j+3]=255*clamp(r);
   }
   const sample=(x,y)=>height[(x&127)+128*(y&127)];
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=start+4*(x+y*N),a=sample(x-1,y)-sample(x+1,y),b=sample(x,y-1)-sample(x,y+1),f=127/Math.hypot(a,b,1);
    data[i+1]=128+a*f;data[i+2]=128+b*f;
   }
  }
  const t=new T.DataArrayTexture(data,N,N,9);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=t.needsUpdate=true;return t;
 }
 // Store the integer finish index above the colour range so culling can copy a single RGB buffer.
 const paving=new Set(['#a09075','#c6b89a','#8e8373','#908677','#b7a481','#a49d83','#ad9879','#cfb58e']);
 const steel=new Set(['#324455','#347f73','#e4a247','#475769','#233342','#acc8cd','#3b505b']);
 function encode(c,id){const tint=new T.Color(c);tint.r+=2*(id??(paving.has(c)?4:steel.has(c)?5:
  ['#ac4932','#a85534','#98543a'].includes(c)?1:['#76726b','#8b806d','#434e5b'].includes(c)?3:
  ['#175068','#1d5e75','#468595','#275272','#487185'].includes(c)?2:0));return tint}
 // Local top-down contact occlusion baked from actual foundations and crowns.
 function create(scene,clock,season,quality){
  const canvas=document.createElement('canvas'),s=canvas.width=canvas.height=quality.grid===256?1536:1024;
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,s,s);ctx.translate(s/2,s/2);ctx.scale(s/10,s/10);
  function contact(x,z,w,d,a=.56){
   if(Math.abs(x)>5||Math.abs(z)>5)return;
   for(let i=1;i<=5;i++){ctx.fillStyle=`rgba(0,0,0,${a*.23})`;const r=i*.007;ctx.fillRect(x-w*.5-r,z-d*.5-r,w+r*2,d+r*2)}
  }
  const occlusion=new T.CanvasTexture(canvas);occlusion.flipY=false;
  const uniforms={finishes:{value:texture??=makeMaps()},occlusion:{value:occlusion},darkness:clock.night,wetness:{value:season===2?.86:season===0?.37:0},wetMirror:{value:null},mirrorVP:{value:new T.Matrix4()},reflecting:{value:0}};
  function material(mode='model'){
   const terrain=mode==='land',mat=new T.MeshStandardMaterial({vertexColors:terrain,flatShading:mode==='model'});
   mat.customProgramCacheKey=()=>mode+'-finish';
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    const varying='varying vec3 site;varying float finish;varying vec2 pane;\n'; // stejné atributy i při vykreslení do zrcadla
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
     pane=uv;
     #ifdef USE_INSTANCING
      site=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      ${mode==='model'?'finish=floor(vColor.r*.5);vColor.r-=2.*finish;':mode==='window'?'finish=2.;':'finish=5.;'}
     #else
      site=transformed;finish=6.;
     #endif`);
    // Two nested orthographic sun maps. Blend in the overlap before direct BRDF evaluation.
    let direct=T.ShaderChunk.lights_fragment_begin;
    if(quality.shadow)direct=direct.replace(/directLight.color \*= \( directLight.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/,`
     #if NUM_DIR_LIGHT_SHADOWS == 2
      #if UNROLLED_LOOP_INDEX == 0
       if(receiveShadow){
        vec2 st=abs(vDirectionalShadowCoord[0].xy-.5);
        float fadeMap=smoothstep(.43,.495,max(st.x,st.y));
        float cs=0.;
        if(fadeMap<1.)cs+=(1.-fadeMap)*getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,1.,vDirectionalShadowCoord[0]);
        if(fadeMap>0.)cs+=fadeMap*getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,1.,vDirectionalShadowCoord[1]);
        directLight.color*=cs;
       }
      #endif
     #endif`);
    shader.fragmentShader=varying+`uniform highp sampler2DArray finishes;
     uniform sampler2D occlusion,wetMirror;uniform mat4 mirrorVP;uniform float darkness,wetness,reflecting;\n`+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',`
     vec3 wn=inverseTransformDirection(normal,viewMatrix),axis=abs(wn);
     vec3 U=axis.x>max(axis.y,axis.z)?vec3(0,0,1):vec3(1,0,0),V=axis.y>max(axis.x,axis.z)?vec3(0,0,1):vec3(0,1,0);
     float idx=${terrain?'(axis.y<.89||site.y>.51)?7.:6.':'finish'};
     vec2 q=vec2(dot(site,U),dot(site,V));
     float scale=idx==6.?4.:idx==7.?2.2:idx==1.?7.8:idx==8.?9.:5.5;
     vec4 tex=texture(finishes,vec3(q*scale,idx));
     vec2 slope=(tex.gb-.502)*1.6;
     vec3 pert=U*slope.x+V*slope.y;
     wn=normalize(wn+pert-wn*dot(pert,wn));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);
     float ao=mix(texture2D(occlusion,site.xz*.1+.5,1.3).r,1.,smoothstep(.025,.16,site.y));
     float wet=(idx==4.||idx==3.)?wetness*smoothstep(.91,1.,axis.y):0.;
     diffuseColor.rgb*=tex.r*1.47*(1.-wet*.41)*mix(.56,1.,ao);
     roughnessFactor=mix(tex.a,.15,wet);metalnessFactor=idx==5.?.57:0.;
     ${terrain?`
      vec2 plot=mat2(.91,.42,-.42,.91)*site.xz*vec2(1.31,3.5);
      plot+=vec2(.21*sin(site.z*1.6)+.19*sin(site.x*2.7),.38*cos(site.x*.93)+.32*sin(site.z*2.2));
      plot.x=plot.x*(1.+.37*sin(floor(plot.y)*37.5))+.31*floor(plot.y);
      float crop=fract(sin(dot(floor(plot),vec2(72.5,31.8)))*413.1);
      vec2 line=abs(fract(plot)-.5);
      vec3 field=mix(vec3(.095,.175,.038),vec3(.56,.36,.106),crop)*(.92+.08*sin(plot.y*118.));
      field*=1.-.49*smoothstep(.46,.51,max(line.x,line.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,field,${season===3?'0.':'smoothstep(2.42,2.85,length(site.xz))*(1.-smoothstep(.09,.26,site.y))*.81'});
      if(idx==7.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.234,.203)*tex.r,.67*(1.-smoothstep(.88,1.47,site.y)));
     `:''}
     ${mode==='window'?`
      vec2 edge=abs(pane-.5);float frame=max(smoothstep(.39,.48,max(edge.x,edge.y)),1.-smoothstep(.014,.054,min(edge.x,abs(pane.y-.65))));
      float blind=.78+.22*smoothstep(.09,.36,edge.x)+.07*sin(46.*pane.x);
      totalEmissiveRadiance=darkness*diffuseColor.rgb*vec3(2.32,1.43,.93)*blind*(1.-frame);
      diffuseColor.rgb=mix(vec3(.034,.079,.12),vec3(.21,.173,.123),frame);
      roughnessFactor+=.52*frame;
     `:''}`)
    .replace('#include <lights_fragment_begin>',direct)
    .replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=ao;`)
    .replace('#include <opaque_fragment>',`
      vec3 ray=reflect(normalize(site-cameraPosition),wn);
      float fres=pow(1.-saturate(dot(normal,geometryViewDir)),4.);
      vec3 sky=mix(vec3(.048,.06,.082),vec3(.46,.69,1.),smoothstep(-.28,.34,ray.y))*(1.-.81*darkness);
      outgoingLight+=sky*(idx==5.?.34:idx==2.?.24:.012)*(.28+1.6*fres)*(1.-roughnessFactor);
      if(wet>.01&&reflecting>.5){vec4 clip=mirrorVP*vec4(site.x,0.,site.z,1.);vec2 st=clip.xy/clip.w*.5+.5;
       outgoingLight+=texture2D(wetMirror,st+slope*.045).rgb*wet*(.21+.53*fres);}
      #include <opaque_fragment>`);
   };
   return mat;
  }
  scene.userData.surfaces={material,uniforms,contact,dispose:()=>occlusion.dispose()};return scene.userData.surfaces;
 }
 return {create,encode};
})();
