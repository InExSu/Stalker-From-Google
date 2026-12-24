import * as T from 'three';
import { spots } from './story.mjs';
const TAU=Math.PI*2;
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,180);scene.fog=new T.FogExp2(0x6d7368,.015);

 const skyClock={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(110,40,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{uTime:skyClock},
 vertexShader:'varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 // Cloud field follows the technique of the existing Perimeter-9 sky, with a different seed and palette.
 fragmentShader:`
 varying vec3 vRay;uniform float uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(71.3,247.9)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(vRay);float h=max(d.y,0.);
 vec2 p=2.3*d.xz/(h+.14)+vec2(.4,.1)+uTime*.004;float n=0.,a=.53;
 for(int i=0;i<6;i++){n+=a*noise(p);p=p*2.08+17.;a*=.5;}
 float r=distance(d,normalize(vec3(-.57,.23,-.76)));
 vec3 c=mix(vec3(.80,.66,.42),vec3(.12,.22,.26),smoothstep(.0,.68,h));
 c=mix(c,vec3(.103,.116,.116),smoothstep(.29,.77,n)*.93);
 c+=vec3(.65,.40,.19)*(.13/(r+.07)+2.*(1.-smoothstep(.025,.037,r)))*(1.-.87*n);
 c=mix(vec3(.19,.21,.186),c,smoothstep(-.04,.21,d.y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 sky.frustumCulled=false;scene.add(sky);
 const hemi=new T.HemisphereLight(0xc4d2cb,0x444437,.95);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdbad,2.4);sun.position.set(-30,44,12);sun.target.position.set(0,0,2);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-43,right:43,top:45,bottom:-45,near:.5,far:115});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.0002;
 scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0x93bdce,.35);fill.position.set(15,9,-20);scene.add(fill);
 let seed=413009;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}

 // Seamless physically scaled surfaces. Colour, roughness and height share a deterministic weathering field.
 function materialMaps(base,typ){
  const n=384,cts=['albedo','height','rough'].map(()=>{let c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d');}),
   images=cts.map(c=>c.createImageData(n,n)),rgbs=new T.Color(base);
  // Canvas colour channels are sRGB, not Three's internal linear values.
  const rgb=rgbs.getRGB(new T.Color(),T.SRGBColorSpace),clamp=e=>Math.max(0,Math.min(255,e));
  const layers=[8,31,96,256].map(size=>({size,grid:Float32Array.from({length:size*size},()=>rand())}));
  function noise(l,x,y){
   const {size,grid}=l,p=x/n*size,q=y/n*size,xx=Math.floor(p),yy=Math.floor(q);
   const get=(i,j)=>grid[(i%size)+(j%size)*size],u=p-xx,v=q-yy,a=u*u*(3-2*u),b=v*v*(3-2*v);
   return (get(xx,yy)*(1-a)+get(xx+1,yy)*a)*(1-b)+(get(xx,yy+1)*(1-a)+get(xx+1,yy+1)*a)*b;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=noise(layers[0],x,y),b=noise(layers[1],x,y),c=noise(layers[2],x,y),d=noise(layers[3],x,y),f=rand();
   let val=(a-.5)*43+(b-.5)*32+(c-.5)*25+(d-.5)*26+(f-.5)*22,h=.45+(c-.5)*.33+(d-.5)*.45,r=.83,oxide=0;
   if(typ==='asphalt'){val=(a-.5)*53+(b-.5)*31+(c-.5)*38+(d-.5)*44+(f-.5)*45;r=.79-.3*Math.max(0,a-.57);if(f>.985)val+=38;}
   if(typ==='mud'){val*=1.24;h+=(a-.5)*.24;r=.88;if(a*b>.40)val-=24;}
   if(typ==='concrete'){h+=c>.82?-.18:0;val+=c>.82?-29:0;val-=b<.22?22:0;}
   if(typ==='panel'||typ==='rust'){
    oxide=Math.max(0,Math.min(1,((a*.55+b*.30+c*.15)-(typ==='rust'?.30:.60))*4));
    val=(a-.5)*40+(c-.5)*22+(f-.5)*14-Math.max(0,Math.sin(x*.15+a)*b-.51)*20;r=.52+oxide*.36;h=.5+oxide*.27+(d-.5)*.18;
   } else if(typ==='rubber'){r=.79;val*=.48;} else if(typ==='cloth'){r=.98;val+=(Math.cos(x*2.6)+Math.cos(y*2.6))*8;h=.5+(Math.cos(x*2.6)+Math.cos(y*2.6))*.07;}
   const q=(y*n+x)*4,al=images[0].data,be=images[1].data,ro=images[2].data;
   [rgb.r,rgb.g,rgb.b].forEach((v,k)=>al[q+k]=clamp(v*255*(1-oxide)+[119,66,34][k]*oxide+val));
   for(let k=0;k<3;k++){be[q+k]=clamp(h*255);ro[q+k]=clamp(r*255);}al[q+3]=be[q+3]=ro[q+3]=255;
  }
  cts.forEach((c,i)=>c.putImageData(images[i],0,0));
  if(typ==='asphalt'||typ==='concrete'){
   // Randomly branched, fine hairline cracks, not stretched flat across the entire road.
   for(let i=0;i<45;i++){let x=rand()*n,y=rand()*n;const points=[[x,y]];for(let j=0;j<7;j++){x+=(rand()-.5)*43;y+=(rand()-.5)*54;points.push([x,y]);}
    for(const [k,col] of [[0,'#2a2a2578'],[1,'#1818189c']]){let c=cts[k];c.strokeStyle=col;c.lineWidth=.6+rand()*1.7;c.beginPath();points.forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.stroke();}
   }
  }
  return cts.map(({canvas},i)=>{const tex=new T.CanvasTexture(canvas);if(!i)tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return tex;});
 }
 const M=(color,opt={})=>new T.MeshStandardMaterial({color,roughness:.82,metalness:.1,...opt});
 // Triplanar world metres make the same concrete flecks stay the same size on a wall,
 // a support or a 72 m floor. Scale and repeat do not depend on the size of the box.
 function P(base,typ,scale=1.5,depth=.055,metalness=.06){
  const [map,bumpMap,roughnessMap]=materialMaps(base,typ);
  const mat=M(0xffffff,{map,bumpMap,roughnessMap,roughness:1,bumpScale:depth,metalness});
  mat.onBeforeCompile=shader=>{
   shader.uniforms.surfaceScale={value:1/scale};
   shader.vertexShader='varying vec3 vSurfacePosition;\n'+shader.vertexShader.replace('#include <project_vertex>',[
    '#include <project_vertex>',
    'vec4 surfacePos=vec4(transformed,1.);',
    '#ifdef USE_INSTANCING','surfacePos=instanceMatrix*surfacePos;','#endif',
    'vSurfacePosition=(modelMatrix*surfacePos).xyz;'
   ].join('\n'));
   shader.fragmentShader='varying vec3 vSurfacePosition; uniform float surfaceScale;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',[
    '#include <map_pars_fragment>',
    'vec4 surfaceTex(sampler2D t){',
    'vec3 n=abs(normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition))));',
    'vec3 w=pow(n,vec3(6.));w/=max(.0001,w.x+w.y+w.z);',
    'vec3 p=vSurfacePosition*surfaceScale;',
    'if(w.x>.98)return texture2D(t,p.zy); if(w.y>.98)return texture2D(t,p.xz); if(w.z>.98)return texture2D(t,p.xy);',
    'return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}'
   ].join('\n'));
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor*=surfaceTex(map);')
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*surfaceTex(roughnessMap).g;')
    .replace('#include <normal_fragment_maps>','float heightSample=surfaceTex(bumpMap).x*bumpScale;normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(heightSample),dFdy(heightSample)),faceDirection);');
  };
  mat.customProgramCacheKey=()=> 'anthill-surface-v2';return mat;
 }
 const dirt=P('#4b4c39','mud',2.2,.12),stone=P('#79776c','concrete',1.8,.065),asphalt=P('#535550','asphalt',2.5,.14),
 rust=P('#624638','rust',.9,.05,.22),green=P('#4a5146','panel',2,.045,.32),tin=P('#a7a69a','panel',1.1,.035,.28),dark=P('#242b29','panel',1,.022,.1),
 amber=M(0xbb9660),ivory=P('#adb4af','panel',.84,.022,.30),moss=M(0x5c6643),rubber=P('#242622','rubber',.64,.045),leaf=M(0x65664b),dry=M(0x84724a),
 coat=P('#656752','cloth',.50,.016),skin=M(0x9b785d),boots=P('#35312a','rubber',.45,.026),strap=M(0x423e32),fabricDark=P('#4f5040','cloth',.47,.012),
 black=M(0x111919,{roughness:.65}),glass=M(0x34484b,{roughness:.12,metalness:.36}),yellowPaint=P('#a59152','panel',1.1,.024,.10),
 glow=M(0x9dc3b8,{emissive:0x50cbb1,emissiveIntensity:2.1}),warn=M(0xe6a45a,{emissive:0xf68b32,emissiveIntensity:2.3}),warm=M(0xcdbb91,{emissive:0xd9a96f,emissiveIntensity:3.0}),
 water=new T.ShaderMaterial({transparent:true,opacity:.93,depthWrite:false,uniforms:{},vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',fragmentShader:`
 varying vec3 wp;
 float h(vec2 p){return fract(sin(dot(p,vec2(71.3,247.9)))*43758.54);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){vec3 v=normalize(cameraPosition-wp),r=reflect(-v,vec3(0.,1.,0.));float a=pow(1.-max(v.y,0.),3.42);vec2 p=r.xz/(r.y+.22)*3.+vec2(.4,.1);float c=.56*n(p)+.28*n(p*2.08+17.)+.13*n(p*5.2);
 vec3 sk=mix(vec3(.113,.14,.132),vec3(.39,.40,.34),smoothstep(.20,.80,c));vec3 col=mix(vec3(.050,.065,.060),sk,.57+.42*a);col+=pow(max(dot(r,normalize(vec3(-.57,.23,-.76))),0.),50.)*.4;gl_FragColor=vec4(col,.80+.18*a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(.5,.5,1,12),ballGeo=new T.SphereGeometry(.5,20,13),twigGeo=new T.ConeGeometry(.5,1,5), batches=new Map(), dummy=new T.Object3D();
 function obj(parent,geo,mat,x,y,z,sx,sy,sz,ax=0,ay=0,az=0){
  if(parent===scene){const key=geo.uuid+mat.uuid;let b=batches.get(key);if(!b){b={geo,mat,ms:[]};batches.set(key,b)}dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(ax,ay,az);dummy.updateMatrix();b.ms.push(dummy.matrix.clone());return;}
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(ax,ay,az);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
 }
 const box=(...a)=>obj(a[0],boxGeo,...a.slice(1)),shaft=(...a)=>obj(a[0],cylGeo,...a.slice(1)),oval=(...a)=>obj(a[0],ballGeo,...a.slice(1));
 function label(txt,x,y,z,w,h,bg='#27352f',fg='#e8dfb8',angle=0){
  const c=document.createElement('canvas');c.width=512;c.height=100;const q=c.getContext('2d');q.fillStyle=bg;q.fillRect(0,0,512,100);q.strokeStyle=fg;q.lineWidth=2;q.strokeRect(7,7,498,86);
  q.fillStyle=fg;q.textAlign='center';q.textBaseline='middle';q.font='bold '+Math.min(49,Math.floor(640/Math.max(1,txt.length)))+'px monospace';q.fillText(txt,256,51,474);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);
 }
 function shadow(x,z,rx,rz){oval(scene,dark,x,.028,z,rx,.01,rz);}
 function posts(x,z,y=0){shaft(scene,dark,x,.67+y,z,.09,1.4,.09);box(scene,amber,x,1.33+y,z,.28,.13,.23);}
 // All substantial solid props on the walking floor use the same footprint for collision.
 const obstacles=[];
 function solid(m,x,z,w,d,h,y=0){box(scene,m,x,h/2+y,z,w,h,d);obstacles.push([x,z,w/2+.24,d/2+.24]);}
 function gantry(z,sign){
  box(scene,rust,-7.2,2.6,z,.36,5.2,.48);box(scene,rust,7.2,2.6,z,.36,5.2,.48);box(scene,green,0,4.62,z,14.7,.58,.52);
  for(let i=-6;i<=6;i++)box(scene,i%2?dark:amber,i,4.47,z+.29,.48,.18,.04,0,0,-.32);
  label(sign,0,5.15,z+.13,5.2,.75);
 }
 box(scene,dirt,0,-.34,1,188,.59,192);box(scene,asphalt,0,-.12,2,15.8,.24,72);
 for(let z=-27;z<33;z+=2.6){box(scene,dark,0,.002,z,15.5,.006,.025);for(const x of [-4.3,4.3])box(scene,amber,x,.015,z,.075,.015,.95);}

 // Dense fragmented foliage cards, irregular branching and a moving wind field; no round toy canopies.
 const wind={value:0};
 function plantMap(kind){
  const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');
  if(kind==='crown'){
   const palette=['#3c4630','#5b6140','#788055','#8e8553','#474e34','#686b42','#444a33'];
   for(let k=0;k<33;k++){const a=rand()*TAU,r=Math.sqrt(rand())*205,cx=256+Math.cos(a)*r,cy=252+Math.sin(a)*r;
    for(let i=0;i<80;i++){const t=rand()*TAU,rr=Math.sqrt(rand())*(33+rand()*70),x=cx+Math.cos(t)*rr,y=cy+Math.sin(t)*rr;
     if(Math.hypot((x-256),y-252)>247)continue;q.fillStyle=palette[Math.floor(rand()*palette.length)];q.beginPath();q.ellipse(x,y,2+rand()*5,3+rand()*9,rand()*TAU,0,TAU);q.fill();}
   }
  }else{
   const bush=kind==='bush';
   for(let i=0;i<(bush?45:85);i++){
    const x=256+(rand()-.5)*(bush?100:350),w=(rand()-.5)*410,h=140+rand()*350;
    const pos=t=>[x+w*t*t,515-h*t+Math.abs(w)*.63*t*t*t];
    const g=q.createLinearGradient(0,512,0,10);g.addColorStop(0,'#2a2e20');g.addColorStop(.52,bush?'#636d3b':'#8c8757');g.addColorStop(1,bush?'#9b955a':'#d0b779');
    q.lineWidth=bush?2.2:1.75;q.strokeStyle=g;q.beginPath();q.moveTo(x,515);for(let j=1;j<=16;j++)q.lineTo(...pos(j/16));q.stroke();
    if(bush||i%4===0)for(let j=0;j<(bush?13:7);j++){const t=(bush?.27:.78)+j*(bush?.049:.025);const [sx,sy]=pos(t);const side=j%2?1:-1;
     q.fillStyle=bush?['#6c6d3d','#75794c','#99915a','#484f32'][j%4]:g;q.beginPath();q.ellipse(sx+7*side,sy,bush?5.5:2.1,bush?12:7,side*.8+w*.002,0,TAU);q.fill();}
   }
  }
  const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m;
 }
 const flora={grass:[],bush:[],crown:[]};
 function stick(a,b,r,material=rust){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),mid=aa.clone().lerp(bb,.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bb.clone().sub(aa).normalize()),e=new T.Euler().setFromQuaternion(q);
  shaft(scene,material,mid.x,mid.y,mid.z,r*2,aa.distanceTo(bb),r*2,e.x,e.y,e.z);}
 function tree(x,z,h){
  const top=[x+(rand()-.5)*1.5,h,z+(rand()-.5)*1.4];stick([x,0,z],top,.11+h*.009,wood);
  const a=new T.Vector3(x,0,z),b=new T.Vector3(...top);
  const bare=rand()<.22;
  for(let j=0;j<13;j++){const t=.32+j*.048,c=a.clone().lerp(b,t),phi=j*2.39+rand()*.45,r=(.7+rand()*2.9)*(1-t*.54),end=[c.x+Math.cos(phi)*r,c.y+.3+rand()*1.20,c.z+Math.sin(phi)*r];stick(c.toArray(),end,.055*(1-t*.65),wood);
   for(let k=0;k<2;k++){const v=c.clone().lerp(new T.Vector3(...end),.55+k*.24);stick(v.toArray(),[v.x+Math.cos(phi+k*.57)*.8,v.y+.8+rand(),v.z+Math.sin(phi+k*.57)*.84],.023,wood);}
   if(!bare)flora.crown.push([end[0],end[1],end[2],2.7+rand()*2.5,2.4+rand()*1.9]);
  }
 }
 const wood=P('#5b5443','rust',.7,.07,.00);
 for(let i=0;i<54;i++){const x=(rand()>.5?1:-1)*(10+rand()*43),z=rand()*114-45;tree((x<0&&x>-14&&z>-.5&&z<9.5)?-14.2:(x>0&&x<14&&z>-9.4&&z<.4)?14.2:x,z,4.7+rand()*8);}
 for(let i=0;i<1050;i++){const sign=rand()>.5?1:-1,z=rand()*92-43,x=sign*(7.9+Math.pow(rand(),1.7)*24);const h=.23+rand()*.89;
  flora.grass.push([x,h/2,z,.33+rand()*.85,h]);if(i%8===0){const bh=.7+rand()*1.4;flora.bush.push([x,bh/2,z,bh*1.35,bh]);}}
 for(let z=12;z<33;z+=.45)for(const sg of [-1,1])if(rand()>.15){const x=sg*(6.65+rand()*.75),h=.14+rand()*.47;flora.grass.push([x,h/2,z,.21+rand()*.52,h]);}
 for(let z=-10;z<11;z+=.7)if(rand()>.45){const h=.16+rand()*.34;flora.grass.push([-6.75-rand()*.51,h/2,z,.4,h]);}
 function installPlants(){
  for(const [kind,rawPlants] of Object.entries(flora)){const keep=([x,y,z,sx,sy])=>!inAnnex(x,z,kind==='crown'?Math.max(sx,sy)*.42:.45),plants=rawPlants.filter(keep);
   const map=plantMap(kind),m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.37});
   m.onBeforeCompile=shader=>{shader.uniforms.uWind=wind;shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>','vec3 root=instanceMatrix[3].xyz;',
    'float gust=sin(root.x*.39+root.z*.26+uWind*1.3)+.25*sin(4.*uWind+root.z);',
    'transformed.x+=.095*uv.y*uv.y*gust;','transformed.z+=.029*uv.y*sin(3.*uWind+root.x);'].join('\n'));};
   const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1,1,3),m,plants.length*2);
   let out=0;rawPlants.forEach((v,i)=>{const [x,y,z,sx,sy]=v,show=keep(v);dummy.position.set(x,y,z);dummy.scale.set(sx,sy,1);for(let j=0;j<2;j++){const color=.65+rand()*.31;if(!show)continue;dummy.rotation.set(kind==='crown'?(j?-.45:.2):0,i*1.48+j*1.57,0);dummy.updateMatrix();inst.setMatrixAt(out,dummy.matrix);inst.setColorAt(out++,new T.Color().setScalar(color));}});
   inst.receiveShadow=true;scene.add(inst);
  }
 }
 // Side-room cuts preserve all geometry outside the two annex footprints.
 const annexes=[{minX:-11.6,maxX:-7.45,minZ:1,maxZ:8.2,door:[4.2,6.2]},{minX:7.45,maxX:11.1,minZ:-8,maxZ:-.9,door:[-5,-2.8]}];
 const annexFor=x=>annexes[x<0?0:1];
 function cutSpan(z,length,a,b,fn){const lo=z-length/2,hi=z+length/2;for(const [l,h] of [[lo,Math.min(hi,a)],[Math.max(lo,b),hi]])if(h-l>.015)fn((l+h)/2,h-l);}
 function inAnnex(x,z,pad=0){return annexes.some(a=>x>a.minX-pad&&x<a.maxX+pad&&z>a.minZ-pad&&z<a.maxZ+pad);}
 for(let z=-27;z<35;z+=2.5){for(const x of [-8,8]){const a=annexFor(x);if(z<a.minZ||z>a.maxZ)box(scene,green,x,.85,z,.13,1.7,.17);cutSpan(z,2.55,a.minZ,a.maxZ,(zz,len)=>{box(scene,rust,x,.88,zz,.09,.07,len);box(scene,tin,x,1.36,zz,.07,.045,len);});}}
 // Silhouettes: water tower, cooling stacks, shuttered administration building.
 for(const [x,z,r,h] of [[-18,-25,2.4,16],[-22,-31,1,18],[21,-16,1.7,12],[26,-26,1.4,15]]){
  shaft(scene,stone,x,h/2,z,r,h,r);shaft(scene,rust,x,h-.75,z,r*1.04,.42,r*1.04);shaft(scene,tin,x,h*.64,z,r*1.05,.36,r*1.05);
 }
 box(scene,stone,-16,4,-10,11,8,15);for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(scene,dark,-10.46,2+j*2,-16+i*3.2,.03,.87,1.6);

 // A full industrial frontage outside the collision corridor, with depth and broken window recesses.
 function faceBuilding(x,z,w,d,h,side){
  box(scene,stone,x,h/2,z,w,h,d);
  const fx=x-side*(w/2+.025);const floors=Math.floor(h/2.65);
  for(let k=0;k<floors;k++){
   const y=1.6+k*2.65;
   box(scene,tin,fx,y-1.11,z,.13,.14,d+.28);
   for(let zz=z-d/2+1.23;zz<z+d/2-.55;zz+=2.25){
    box(scene,dark,fx-side*.027,y,zz,.07,1.53,1.6);
    box(scene,stone,fx-side*.11,y-.81,zz,.30,.15,1.78);box(scene,rust,fx-side*.105,y+.79,zz,.19,.09,1.65);
    for(const delta of [-.77,0,.77])box(scene,tin,fx-side*.15,y,zz+delta,.065,1.51,.045);
    box(scene,tin,fx-side*.14,y+.05,zz,.06,.045,1.52);
    for(const delta of [-.37,.37])if(rand()>.40)box(scene,glass,fx-side*.09,y+.04,zz+delta,.035,1.39,.67);
   }
  }
  box(scene,stone,x,h+.13,z,w+.45,.26,d+.55);
  for(let j=0;j<7;j++){const yy=rand()*h,zz=z+(rand()-.5)*d;box(scene,moss,fx-side*.1,yy,zz,.04,.32+rand()*1.9,.05+rand()*.25,0,0,(rand()-.5)*.12);}
 }
 faceBuilding(-13.8,23,9.5,20,7.8,-1);faceBuilding(15.6,20,10.8,24,8.3,1);
 faceBuilding(-18,1,12,16,11,-1);faceBuilding(19,-3,15,20,13.4,1);
 // Some power lines run across the exterior; cables follow a sagging curve.
 function cable(x1,z1,x2,z2,y1,y2,sag,mat=dark,thick=.022){
  const pts=Array.from({length:13},(_,i)=>{const a=i/12;return new T.Vector3(x1+(x2-x1)*a,y1+(y2-y1)*a-4*sag*a*(1-a),z1+(z2-z1)*a)});
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,thick,5,false);const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;scene.add(mesh);
 }
 for(const s of [-1,1])for(const z of [35,24,13]){
  const x=s*8.15;stick([x,0,z],[x+.09,8.3,z],.13,wood);box(scene,dark,x,7.64,z,2.55,.13,.16);
  for(const off of [-.92,0,.92]){shaft(scene,tin,x+off,7.86,z,.18,.33,.16);if(z!==13)cable(x+off,z,x+off, z-11,7.95,7.95,.8,dark,.020);}
 }
 // Broken drainage curb, cast manhole rings and scattered aggregate.
 for(let z=12;z<34;z+=1.53)for(const s of [-1,1]){box(scene,stone,s*7.42,.09,z,.20,.17,1.45,0,(rand()-.5)*.025,0);}
 for(let i=0;i<380;i++){const z=12+rand()*22,x=(rand()>.56?1:-1)*(4.7+Math.pow(rand(),.8)*2.8),r=.045+rand()*.19;
  obj(scene,ballGeo,rand()>.7?rust:stone,x,.018,z,r,.034+rand()*.085,r*(.5+rand()),0,rand()*TAU,rand()*.3);}
 for(const [x,z] of [[-2.0,28.5],[1.45,19.5],[-4.5,13.3],[-1.3,-4.5]]){
  shaft(scene,dark,x,.021,z,.61,.038,.61);shaft(scene,rust,x,.044,z,.52,.011,.52);
  for(let i=0;i<8;i++){const a=i/8*TAU;box(scene,tin,x+Math.cos(a)*.23,.055,z+Math.sin(a)*.23,.10,.01,.024,0,-a,0);}
 }
 // Bus shed at post 04-B, warped nickel panels, needles and water.
 solid(green,-6.8,27.3,.35,6.6,2.6);box(scene,rust,-5.7,2.63,27.3,2.8,.22,6.7,0,0,-.065);
 solid(dark,-6,26.8,1.1,3.8,.52);label('ОСТАНОВКА · НИИ',-5.8,2.3,30.54,2.5,.54);
 for(let i=0;i<24;i++){const x=rand()*13-6.5,z=rand()*18+13.2;const rx=.35+rand()*.78,rz=.20+rand()*.49,phase=rand()*TAU;const pts=Array.from({length:30},(_,j)=>{let a=j/30*TAU;let rr=.75+.14*Math.sin(a*3+phase)+.08*Math.sin(a*5-phase);return new T.Vector2(Math.cos(a)*rr*rx,Math.sin(a)*rr*rz);});const g=new T.ShapeGeometry(new T.Shape(pts));g.rotateX(-Math.PI/2);const mesh=new T.Mesh(g,water);mesh.position.set(x,.012,z);mesh.receiveShadow=true;scene.add(mesh);}
 for(let z=9;z<26;z+=2.2)for(const x of [-5,5])posts(x,z);gantry(12.5,'01 / СВАЛКА ВЕРИФИКАЦИИ');gantry(-10.5,'03 / МАШИННЫЙ ЗАЛ');
 const trayGeo=new T.TorusGeometry(.61,.034,6,36);
 // Gauge and disabled sweeper: distinct physical interactions.
 solid(stone,-2.7,17.4,.92,1.1,.68);oval(scene,glow,-2.7,.82,17.4,1.15,.22,1.12);label('ГРАНИЦА НЕ ТОЧНА',-2.7,1.32,17.35,1.9,.34);
 solid(green,4.8,21.5,1.45,1.15,.85);box(scene,ivory,4.8,1.01,21.5,1.32,.42,.8);box(scene,warn,4.8,1.27,21.6,.48,.06,.24);
 const archLight=new T.Mesh(new T.BoxGeometry(14,.05,.07),glow.clone());archLight.position.set(0,2.7,12.5);scene.add(archLight);
 // Roof trusses and production line; concrete clerestories let in the dusk.
 for(const x of [-7.65,7.65]){
  const [doorLo,doorHi]=annexFor(x).door;cutSpan(0,22,doorLo,doorHi,(zz,len)=>box(scene,stone,x,1,zz,.4,2,len));box(scene,stone,x,2.48,(doorLo+doorHi)/2,.4,.96,doorHi-doorLo);
  for(let z=-9;z<=10;z+=3.8){const zcol=x<0&&Math.abs(z-6.2)<.01?6.48:z;box(scene,green,x,3,zcol,.43,6,.45);box(scene,tin,x,4.7,z+.9,.14,1.15,1.55);}
 }
 for(let z=-8;z<=10;z+=4.4){box(scene,rust,0,5.94,z,15.6,.27,.39);box(scene,tin,-3.6,6.16,z,8.5,.22,4);box(scene,tin,5.1,6.16,z,4.3,.22,4);for(let x=-6;x<7;x+=2.4)box(scene,rust,x,5.57,z,2.35,.13,.21,0,0,(x>0?.2:-.2));}
 solid(green,4.1,-.8,2.15,7.1,1);box(scene,rubber,4.1,1.07,-.8,2.28,.19,7.26);for(let z=-4;z<2.8;z+=.52)shaft(scene,tin,4.1,1.18,z,.14,2.18,.14,0,0,Math.PI/2);
 solid(stone,2.5,6.45,1.28,1.19,.88);solid(dark,-2.5,-1.7,1,.96,.58);solid(rust,-4.75,3.3,1.9,1.8,1.2);
 for(let z=-6;z<10;z+=4){if(z<3.6||z>6.8){box(scene,moss,-7.14,1.1,z,.23,.61,1.15,0,0,.2);shaft(scene,rust,-6.9,2.8,z,.37,4.15,.37,Math.PI/2,0,0);}}
 label('ЦЕХ 02 / ЭТАК',0,4.45,10.05,4.8,.8);label('ПРИЁМ ОБРАЗЦОВ',4.05,1.75,.65,2.2,.43);
 // Operator's chamber: amber/patina stripes, dense cabinets and fluorescent runs.
 box(scene,green,0,2.85,-27,15.8,5.7,.4);box(scene,stone,0,5.55,-18.96,15.8,.3,16);
 for(const x of [-7.7,7.7]){box(scene,stone,x,2.7,-19,.4,5.5,16);for(let z=-25;z<=-13;z+=2){
  box(scene,dark,x*.83,1.32,z,.95,2.62,1.58);for(let j=0;j<6;j++){box(scene,tin,x*.752,.35+j*.36,z,.065,.09,1.27);box(scene,j%3===0?amber:glow,x*.746,.41+j*.36,z-.38,.07,.05,.085);}
 }}
 for(let z=-24;z< -11;z+=3.7){box(scene,warm,0,5.34,z,2.6,.08,.28);box(scene,rust,0,5.45,z+.3,15,.13,.07);}
 solid(green,0,-19.05,1.85,.99,.97);box(scene,dark,0,1.47,-19.09,1.26,.86,.41);label('ОПЕРАТОР-7',0,1.49,-18.825,1.08,.57,'#153f39','#b6f0ca');
 for(const [x,m,t] of [[-4.1,warn,'ПЕЧАТЬ / ЗАКРЫТЬ'],[3.9,glow,'ЛОТОК / ОБРАЗЕЦ']]){solid(stone,x,-23.55,1.7,1.22,.95);box(scene,m,x,1.005,-23.55,.96,.08,.57);label(t,x,1.47,-23.59,2,.34);}
 box(scene,green,6,1.19,-14.45,1.05,2.38,.15);label('ВЫХОД',6,2.56,-14.33,1.55,.39);
 const lightSources=[],lightPool=Array.from({length:5},()=>{const l=new T.PointLight(0xffffff,0,12,2);scene.add(l);return l;});
 function lightAt(color,x,y,z,power,range){lightSources.push({color:new T.Color(color),x,y,z,power,range});}
 function lightNear(p){const v=lightSources.map((l,i)=>({i,d:(p.x-l.x)**2+(p.z-l.z)**2})).sort((a,b)=>a.d-b.d);lightPool.forEach((lamp,i)=>{const a=lightSources[v[i]?.i];if(!a){lamp.intensity=0;return;}lamp.color.copy(a.color);lamp.intensity=a.power;lamp.distance=a.range;lamp.position.set(a.x,a.y,a.z);});}
 lightAt(0x79ffcc,-2.7,1.4,17.4,13,6);lightAt(0xffbb66,2.5,2.1,6.5,24,8);lightAt(0x62e3cd,0,2.7,-19,32,12);lightAt(0xf5bd77,-4,3.6,-21,34,13);
 function noteSpot(id,title){const [x,z]=spots[id];box(scene,green,x,.69,z,.69,.97,.45);box(scene,warm,x,1.21,z,.5,.045,.36);label(title,x,1.48,z+.04,1.55,.29);}
 noteSpot('yardLog','ПОЛЕВОЙ ЖУРНАЛ');noteSpot('worksLog','СМЕНА 19');noteSpot('lastLog','ПОЧТА / НЕТ СВЯЗИ');

 // The original puzzle footprints are unchanged. Mechanical detail stays inside them or at the boundaries.
 function panelMesh(x,y,z,w,h,ang=0,lamp=false,mat=tin){box(scene,mat,x,y,z,w,h,.065,0,ang,0);
  for(const off of [-1,1])box(scene,black,x+Math.cos(ang)*off*w*.38,y,z-Math.sin(ang)*off*w*.38,.065,h*.72,.07,0,ang,0);
  if(lamp)box(scene,warn,x,y+h*.33,z+.047,w*.16,.063,.029,0,ang,0);}
 // Old bus and broken glass at the shelter; additional structural fittings to the stationary platforms.
 for(let z=25;z<=30.3;z+=1.2){box(scene,tin,-6.54,1.66,z,.055,1.24,.055);box(scene,glass,-6.5,1.8,z+.5,.028,.84,.83);}
 box(scene,green,-6.5,2.38,27.3,.09,.18,6.45);box(scene,rust,-4.43,2.46,27.3,.10,.10,6.66);
 for(const z of [24.1,30.43])box(scene,rust,-4.4,1.23,z,.09,2.46,.09);
 for(let i=0;i<5;i++){box(scene,stone,-6.40,.75,25.15+i*.8,.15,.07,.63);box(scene,tin,-6.40,.67,25.15+i*.8,.15,.07,.63);}
 // Commission reader and tagging station: actual machine housings, ceramic isolators and service panels.
 for(let s of [-1,1]){
  shaft(scene,rust,-2.7+s*.33,.56,17.4,.15,.74,.15);
  shaft(scene,tin,-2.7+s*.33,.98,17.4,.17,.13,.17);
  box(scene,glass,4.8+s*.36,1.12,21.94,.39,.19,.04);
 }
 panelMesh(-2.7,.45,17.96,.68,.44,0,true);panelMesh(4.8,.47,22.09,1.23,.56,0,true,green);
 // Workshop facades show frosted clerestories, chipped paint, side ribs and pipes.
 for(const s of [-1,1])for(let z=-9;z<10;z+=3.8){const x=s*7.42;
  box(scene,rust,x,2.49,z,.13,.16,3.55);box(scene,tin,x,4.84,z,.14,.12,3.56);
  for(let j=0;j<4;j++){const zz=z-1.42+j*.88;box(scene,dark,x,3.65,zz,.10,1.98,.70);
   if(rand()>.15)box(scene,glass,x-s*.04,3.65,zz,.05,1.83,.65);}
  const [lo,hi]=annexFor(x).door;cutSpan(z,3.64,lo,hi,(zz,len)=>box(scene,stone,x,1.48,zz,.12,.17,len));
  for(let i=0;i<4;i++){const y=2.15+i*.63;const [lo,hi]=annexFor(x).door;if(y>2.65||z+1.6<lo||z+1.6>hi)box(scene,rust,x-s*.07,y,z+1.6,.18,.08,.09);}
 }
 for(const s of [-1,1])for(let i=0;i<3;i++){const x=s*(6.55+i*.24),y=4.28+i*.38;shaft(scene,i%2?tin:rust,x,y,-.55,.18+i*.06,21.4,.18+i*.06,Math.PI/2,0,0);
  for(let z=-10;z<10;z+=4.4)shaft(scene,dark,x,y,z,.30+i*.06,.13,.30+i*.06,Math.PI/2,0,0);}
 // Rails and worn raised sleepers, only centimetres high.
 for(let z=-10;z<12;z+=.72)for(const x of [-.67,.67])box(scene,stone,x,.018,z,.61,.037,.24);
 for(const x of [-.68,.68]){box(scene,rust,x,.028,.5,.068,.039,23);box(scene,tin,x,.053,.5,.087,.025,23);}
 // Hollow steel conveyor base, side motor, cable housing, individual ribs, mechanical roller ends.
 for(const z of [-3.9,-1.7,.5,2.5])for(const x of [3.15,5.05]){box(scene,rust,x,.43,z,.18,.86,.16);box(scene,tin,x,.18,z,.32,.12,.34);}
 for(let z=-4;z<3.2;z+=.30)for(const x of [2.98,5.22])shaft(scene,rust,x,1.12,z,.10,.13,.10,0,0,Math.PI/2);
 for(const x of [3.01,5.18])box(scene,yellowPaint,x,1.11,-.8,.12,.12,7.40);
 for(let z=-3.9;z<2.8;z+=2.1){panelMesh(3.008,.54,z,.73,.60,Math.PI/2,true,green);}
 shaft(scene,tin,5.16,.65,-2.4,.63,.61,.63,0,0,Math.PI/2);
 for(let j=0;j<8;j++)box(scene,rust,5.39,.65+Math.cos(j*TAU/8)*.22,-2.4+Math.sin(j*TAU/8)*.22,.13,.08,.06,0,0,j*TAU/8);
 // Storage crates in the existing pile, strapping, worn painted numbers and hinges.
 for(let i=0;i<3;i++){const y=.25+i*.42;box(scene,rust,-4.75,y,3.3,1.88,.36,1.76);
  for(const x of [-5.45,-4.05])box(scene,tin,x,y,4.19,.13,.36,.06);}
 label('04-Б',-4.77,.91,4.23,1.3,.39,'#655447','#d4c397');
 for(const id of ['yardLog','worksLog','lastLog']){const [x,z]=spots[id];for(let i=0;i<6;i++)box(scene,i%2?tin:green,x,.14+i*.14,z+.237,.56,.11,.025);}
 // Server racks: actual perforated chassis, wiring looms and recessed CRT glass.
 for(const s of [-1,1])for(let z=-25;z<-11;z+=2){
  const x=s*6.38;box(scene,tin,x,2.68,z,1.03,.095,1.66);
  for(const zz of [z-.75,z+.75])box(scene,rust,s*5.89,1.38,zz,.08,2.68,.06);
  for(let yy=.44;yy<=2.4;yy+=.43){
   box(scene,black,s*5.86,yy,z,.07,.30,1.39);
   for(let j=0;j<12;j++)box(scene,j%3===0?green:dark,s*5.814,yy,z-.57+j*.101,.023,.20,.048);
   box(scene,tin,s*5.8,yy+.115,z-.49,.025,.038,.18);box(scene,glow,s*5.785,yy+.08,z+.55,.027,.035,.035);
  }
  cable(x,z-.6,x,z+.6,2.74,2.74,.19,dark,.027);
 }
 for(const s of [-1,1])for(let z=-25;z< -11;z+=3.3){box(scene,stone,s*7.3,2.73,z,.52,5.46,.35);shaft(scene,s===1?rust:tin,s*6.65,4.52,z,.29,3.34,.29,Math.PI/2,0,0);}
 for(const x of [-3.65,3.65]){
  shaft(scene,rust,x,4.9,-19.2,.43,15.2,.43,Math.PI/2,0,0);
  for(let z=-25;z<-12;z+=3.1){shaft(scene,tin,x,4.90,z,.50,.10,.50,Math.PI/2,0,0);box(scene,dark,x,5.21,z,.10,.48,.10);}
 }
 // Operator console: CRT glass with thick moulded case and a physical keyboard plane.
 box(scene,stone,0,.98,-19.05,1.85,.10,1.01);box(scene,tin,0,1.16,-19.03,.54,.25,.41);
 box(scene,green,0,1.44,-19.30,1.23,.82,.39);box(scene,black,0,1.48,-18.865,1.15,.70,.04);
 // Recessed keyboard with individual keys, indicator strip and knobs.
 box(scene,dark,0,1.055,-18.72,.92,.05,.22,-.13,0,0);
 for(let r=0;r<3;r++)for(let c=0;c<12;c++)box(scene,c%6===0?tin:rubber,-.39+c*.066,1.09+r*.009,-18.8+r*.062,.052,.025,.045,-.13,0,0);
 for(const x of [-4.1,3.9]){box(scene,tin,x,1,-23.55,1.72,.075,1.24);panelMesh(x,.55,-22.926,1.43,.44,0,true,green);for(const off of [-.72,.72])box(scene,rust,x+off,.46,-23.55,.13,.92,1.24);}
 // Old incandescent dust-filtered light, with physical lamp housings. Transparent aureoles are purely visual.
 const lc=document.createElement('canvas');lc.width=lc.height=128;
 const lq=lc.getContext('2d'),lg=lq.createRadialGradient(64,64,1,64,64,64);lg.addColorStop(0,'rgba(255,244,204,.68)');lg.addColorStop(.15,'rgba(255,226,162,.23)');lg.addColorStop(1,'rgba(255,210,137,0)');lq.fillStyle=lg;lq.fillRect(0,0,128,128);
 const lampMap=new T.CanvasTexture(lc);lampMap.colorSpace=T.SRGBColorSpace;
 function lamp(x,y,z,color,scale,power){
  const sp=new T.Sprite(new T.SpriteMaterial({map:lampMap,color,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(scale,scale,1);scene.add(sp);
  lightAt(color,x,y-.18,z,power,12);}
 for(let z=-24;z< -11;z+=3.7){box(scene,dark,0,5.39,z,2.85,.16,.41);box(scene,glow,0,5.273,z,2.5,.045,.30);lamp(0,5.22,z,0xb1e5d7,3.4,53);}
 for(let z=-6;z<9;z+=4.4){box(scene,dark,-2.0,5.31,z,.29,.12,1.4);box(scene,warm,-2.0,5.20,z,.24,.055,1.25);lamp(-2,5.18,z,0xffd5a5,2.1,23);}
 lamp(-3.2,2.1,27.5,0xffc984,1.2,12);

 // Clothing is built as an articulated silhouette rather than a stack of coloured spheres.
 function human(x,z,down){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);
  const limb=(parent,a,b,rx,rz,mat)=>{const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize()),e=new T.Euler().setFromQuaternion(q);
   const length=u.distanceTo(v);oval(parent,mat,mid.x,mid.y,mid.z,rx,length+rx*.31,rz,e.x,e.y,e.z);};
  // Boot soles, heels, gaiters, reinforced knees, pants with seams and pockets.
  for(const s of [-1,1]){
   const hip=[s*.138,.89,0],knee=[s*.155,.48,.008],ank=[s*.166,.14,-.024];
   limb(g,hip,knee,.249,.258,coat);limb(g,knee,ank,.194,.206,fabricDark);
   oval(g,boots,s*.164,.13,-.004,.225,.21,.34);box(g,black,s*.164,.044,.091,.222,.074,.39);oval(g,boots,s*.164,.10,.19,.219,.147,.30);
   oval(g,fabricDark,s*.157,.47,.108,.190,.21,.072);box(g,strap,s*.16,.443,.113,.176,.025,.069);
   box(g,coat,s*.224,.72,.041,.105,.23,.15,0,0,-s*.10);box(g,strap,s*.23,.79,.05,.10,.036,.16);
  }
  // Organic fitted torso, high collar, layered olive expedition vest.
  oval(g,fabricDark,0,.9,0,.49,.30,.32);oval(g,coat,0,1.18,0,.49,.64,.34);oval(g,coat,0,1.33,.012,.55,.37,.31);
  oval(g,strap,0,.94,.04,.48,.102,.35);
  box(g,black,0,.955,.216,.12,.065,.022);
  for(const s of [-1,1]){
   box(g,fabricDark,s*.157,1.16,.15,.245,.37,.12,0,s*.14,s*.05);
   box(g,strap,s*.135,1.31,.184,.070,.30,.043,0,0,s*.07);
   box(g,coat,s*.148,1.102,.22,.187,.178,.081,0,s*.18,s*.02);box(g,strap,s*.148,1.16,.26,.178,.028,.045);
   box(g,coat,s*.128,.98,.18,.17,.13,.10,0,s*.15,0);
   const shoulder=[s*.255,1.377,.003],elbow=[s*.323,1.15,.018],wrist=[s*.341,.96,.095];
   oval(g,coat,...shoulder,.218,.204,.234);
   limb(g,shoulder,elbow,.187,.198,coat);limb(g,elbow,wrist,.153,.157,fabricDark);
   oval(g,strap,s*.337,.995,.080,.139,.105,.146);oval(g,boots,s*.338,.925,.107,.116,.153,.102);
   for(let k=0;k<4;k++)oval(g,boots,s*.339+(k-1.5)*.021,.878,.132,.029,.067,.039);
  }
  // Backpack seams, straps, buckle loops and a rolled blanket.
  oval(g,coat,0,1.16,-.238,.41,.54,.28);box(g,fabricDark,0,1.05,-.381,.32,.17,.065);
  for(const x of [-.133,.133])box(g,strap,x,1.19,-.386,.044,.42,.033);
  shaft(g,coat,0,.90,-.29,.17,.43,.175,0,0,Math.PI/2);
  // Hood, respirator with glass lenses and ribbed filter: a plausible protected industrial worker.
  oval(g,fabricDark,0,1.49,-.008,.265,.19,.254);oval(g,coat,0,1.64,-.006,.334,.382,.310);
  oval(g,skin,0,1.625,.110,.247,.302,.163);
  oval(g,rubber,0,1.585,.182,.230,.177,.142);oval(g,black,0,1.595,.239,.168,.104,.081);
  shaft(g,tin,0,1.56,.272,.106,.10,.106,Math.PI/2,0,0);
  for(const s of [-1,1]){oval(g,black,s*.078,1.69,.195,.120,.082,.054,0,s*.17,0);oval(g,glass,s*.078,1.69,.217,.092,.057,.032,0,s*.17,0);}
  oval(g,coat,0,1.763,-.032,.367,.183,.327);
  box(g,strap,0,1.739,.151,.22,.038,.046);
  if(down){g.scale.setScalar(.94);g.rotation.z=-1.24;g.position.y=.12;}
  return g;
 }
 const guide=human(-1.6,26.95,false),wounded=human(-2.51,3.57,true);shadow(-1.6,26.95,.72,.62);shadow(-2.51,3.57,1.7,.67);
 function dog(){const g=new T.Group(),legs=[];scene.add(g);const u=new T.Group();g.add(u);
  oval(u,ivory,0,.76,0,.78,.56,1.56);box(u,green,0,1,0,.54,.17,.99);for(const s of [-1,1]){box(u,tin,s*.32,.84,0,.19,.31,.89);for(let j=0;j<6;j++)box(u,black,s*.418,.87,-.33+j*.119,.018,.12,.058);box(u,rust,s*.27,.53,-.01,.17,.15,1.14);}box(u,rust,.32,.79,.04,.18,.34,.65);box(u,moss,-.34,.83,-.18,.08,.17,.34);
  oval(u,ivory,0,.95,.77,.48,.43,.63);box(u,rubber,0,.96,1.04,.34,.19,.15);for(const s of [-1,1]){oval(u,glass,s*.095,1.03,1.127,.11,.10,.063);oval(u,glow,s*.095,1.03,1.164,.030,.026,.022);}shaft(u,tin,0,.95,-.55,.38,.30,.38,Math.PI/2,0,0);
  for(const z of [-.47,.48])for(const x of [-.32,.32]){const k=new T.Group();k.position.set(x,.67,z);u.add(k);legs.push(k);oval(k,rust,0,0,0,.29,.28,.27);shaft(k,tin,.033,-.18,.034,.052,.34,.062,-.25);shaft(k,dark,0,-.18,0,.13,.36,.15,-.28);oval(k,rust,0,-.31,-.03,.17,.17,.17);shaft(k,tin,0,-.44,-.03,.095,.34,.095,.3);box(k,rubber,0,-.59,.035,.15,.1,.29);}
  shadow(-5.4,15.9,1.3,2.3);return {g,u,legs};}
 const d1=dog(),d2=dog();d2.g.scale.setScalar(.88);
 const orb=new T.Group(),plates=new T.Group();scene.add(orb,plates);
 const artifactM=new T.MeshStandardMaterial({color:0xc38b39,emissive:0xd97122,emissiveIntensity:1.55,roughness:.27,metalness:.63});
 oval(orb,artifactM,0,0,0,.26,.23,.29);const seedRing=new T.TorusGeometry(.133,.026,8,24);
 for(let i=0;i<5;i++){const a=i/5*TAU;obj(orb,seedRing,i%2?tin:artifactM,Math.cos(a)*.075,.02*Math.sin(a),Math.sin(a)*.075,1,1,1,a*.62,a,.52);oval(orb,warn,Math.cos(a)*.135,.045*Math.sin(a*2),Math.sin(a)*.135,.044,.047,.044);}
 const halo=new T.Sprite(new T.SpriteMaterial({map:lampMap,color:0xffae51,opacity:.23,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));halo.scale.set(.76,.76,1);orb.add(halo);

 for(const y of [.05,.25])shaft(plates,amber,0,y,0,.48,.035,.48);
 const ring=new T.Mesh(trayGeo,glow);ring.rotation.x=Math.PI/2;ring.position.set(-2.7,.85,17.4);scene.add(ring);
 const bolt=new T.Mesh(new T.TorusGeometry(.075,.032,5,6),ivory);bolt.visible=false;scene.add(bolt);let boltStart=-10,origin=new T.Vector3();

 // Annexes: archive with cassette reels and resonator with an invented luminous field.
 // No real-world device operation is represented; all props are static fictional scenery.
 const preAnnexSeed=seed;
 const paper=P('#b3aa89','cloth',.45,.02,.02),ceramic=P('#9ba8a4','concrete',.38,.025,.02);
 function roomShell(a,colour){
  const cx=(a.minX+a.maxX)/2,cz=(a.minZ+a.maxZ)/2,w=a.maxX-a.minX,d=a.maxZ-a.minZ,outer=cx<0?a.minX:a.maxX;
  box(scene,stone,cx,-.12,cz,w+.12,.24,d+.12);
  box(scene,stone,cx,3.35,cz,w+.15,.25,d+.18);
  box(scene,stone,outer,1.6,cz,.27,3.2,d+.20);
  for(const z of [a.minZ,a.maxZ])box(scene,stone,cx,1.6,z,w+.14,3.2,.27);
  box(scene,colour,outer+(cx<0?.16:-.16),.65,cz,.06,1.3,d-.22);
  for(const z of [a.minZ+.15,a.maxZ-.15])box(scene,colour,cx,.65,z,w-.19,1.30,.05);
  for(const z of [a.minZ+.45,a.maxZ-.45]){shaft(scene,rust,outer+(cx<0?.29:-.29),1.52,z,.11,3.03,.11);}
  for(let z=a.minZ+.42;z<a.maxZ;z+=.91)box(scene,dark,cx,.006,z,w,.012,.02);
  for(let x=a.minX+.45;x<a.maxX;x+=.95)box(scene,dark,x,.006,cz,.021,.012,d);
  const x=cx<0?-7.66:7.66,mid=(a.door[0]+a.door[1])/2;
  for(const z of a.door){box(scene,rust,x,1.24,z,.46,2.48,.13);box(scene,tin,x,1.24,z,.48,.12,.15);}
  box(scene,rust,x,2.54,mid,.47,.19,a.door[1]-a.door[0]+.13);
  box(scene,amber,x,0.015,mid,.65,.025,a.door[1]-a.door[0]-.13);
  box(scene,dark,cx,3.19,cz,.31,.16,2.2);box(scene,colour,cx,3.07,cz,.25,.10,1.9);
 }
 roomShell(annexes[0],green);roomShell(annexes[1],green);
 label('АРХИВ',-7.40,2.82,5.2,.94,.22,'#4e4133','#e5c788',Math.PI/2);
 label('РЕЗОНАТОРНАЯ',7.4,2.82,-3.9,1.36,.22,'#233d3b','#b6efda',-Math.PI/2);
 // Archive's cabinets have doors, paper boxes, open shelves, and a dirty inspection desk.
 for(const z of [1.65,3.95,7.53]){
  const x=-11.13;
  solid(green,x,z,.64,1.08,1.98);
  for(let y=.4;y<1.88;y+=.38){box(scene,dark,x+.33,y,z,.04,.32,.94);box(scene,tin,x+.36,y+.09,z,.045,.045,.66);box(scene,amber,x+.39,y+.052,z+.26,.035,.075,.09);}
 }
 for(let z=1.5;z<8;z+=1.3){box(scene,rust,-11.23,2.60,z,.15,.13,1.2);shaft(scene,tin,-11.24,2.78,z,.12,1.28,.12,Math.PI/2);}
 for(const y of [.94,1.55]){box(scene,wood,-11.17,y,5.75,.65,.075,1.36);for(let i=0;i<5;i++){const z=5.19+i*.25;box(scene,i%2?paper:dark,-11.15,y+.18,z,.50,.29,.19,0,0,(i%3-1)*.025);box(scene,paper,-10.88,y+.20,z,.025,.11,.13);}}
 box(scene,dark,-11.23,.51,5.75,.46,.12,1.35);box(scene,tin,-10.89,.51,5.75,.09,.13,1.35);
 // two compact pedestals, their collectible props visible above, route between clear
 function pedestal(x,z,m){
  solid(m,x,z,.69,.66,.68);
  box(scene,tin,x,.71,z,.73,.07,.70);box(scene,dark,x,.28,z+.36,.53,.28,.05);
 }
 pedestal(-10.0,6.3,green);pedestal(-10.0,2.7,rust);
 const caches={};for(const id of ['film','badge','spark'])caches[id]=new T.Group();
 for(const g of Object.values(caches))scene.add(g);
 caches.film.position.set(-10,.85,6.3);box(caches.film,black,0,0,0,.28,.13,.18);for(const x of [-.08,.08]){shaft(caches.film,tin,x,.077,0,.105,.032,.105);shaft(caches.film,dark,x,.098,0,.043,.013,.043);}box(caches.film,paper,0,.08,.065,.23,.017,.07);
 caches.badge.position.set(-10,.84,2.7);box(caches.badge,amber,0,.005,0,.24,.036,.16);box(caches.badge,paper,0,.032,0,.20,.014,.12);box(caches.badge,dark,-.056,.042,0,.053,.015,.082);for(let z=-.04;z<=.05;z+=.03)box(caches.badge,green,.031,.042,z,.077,.014,.006);
 // Resonator cabinet and luminous core; decorative fictional apparatus.
 pedestal(9.9,-6.2,green);caches.spark.position.set(9.9,.87,-6.2);oval(caches.spark,ceramic,0,.015,0,.29,.2,.3);const sparkRing=new T.Mesh(new T.TorusGeometry(.117,.024,8,24),glow);sparkRing.rotation.x=Math.PI/2;caches.spark.add(sparkRing);
 solid(dark,10.66,-1.7,.49,1.1,2.07);for(let i=0;i<7;i++){box(scene,tin,10.39,.33+i*.26,-1.7,.04,.09,.9);box(scene,i%2?glow:amber,10.37,.33+i*.26,-1.98,.04,.045,.045);}
 const fieldRing=new T.Group();scene.add(fieldRing);fieldRing.position.set(10.47,1.8,-4.6);
 const fieldM=glow.clone();for(let i=0;i<3;i++){const m=new T.Mesh(new T.TorusGeometry(.48+i*.16,.025,7,48),fieldM);m.rotation.set(0,i*.8,i*.57);fieldRing.add(m);}
 const fieldHalo=new T.Sprite(new T.SpriteMaterial({map:lampMap,color:0x8ce3c7,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}));fieldHalo.scale.set(1.7,1.7,1);fieldRing.add(fieldHalo);
 // Three minimally-sized contract stations, with flat boxes and illuminated displays.
 // Their plinths are outside the old colliders, and no new central blocking geometry is introduced.
 function expeditionPost(x,z,title,mat){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);
  box(g,green,0,.19,0,.51,.38,.43);box(g,tin,0,.42,0,.55,.06,.47);box(g,mat,0,.468,0,.31,.036,.25);
  // Wall-height labels are intentionally narrow and low to keep the workshop visible.
  const c=document.createElement('canvas');c.width=256;c.height=64;const q=c.getContext('2d');q.fillStyle='#283631';q.fillRect(0,0,256,64);q.fillStyle='#e7d4a3';q.font='bold 22px monospace';q.textAlign='center';q.textBaseline='middle';q.fillText(title,128,32,244);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const panel=new T.Mesh(new T.PlaneGeometry(.82,.22),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));panel.position.set(0,.71,0.18);g.add(panel);return g;
 }
 // Safe marker is a flush floor strip, so the existing central rail path remains completely clear.
 const depot=expeditionPost(0,10.6,'ДЕПО',glow);depot.scale.y=.25;
 const archivePost=expeditionPost(-4.2,9.3,'АРХИВ',warm),shiftPost=expeditionPost(4.7,9.3,'СМЕНА',glow);
 lamp(-9.45,3.06,5.45,0xffc28f,1.8,25);lamp(-9.55,3.06,2.3,0xf5cda0,1.4,16);lamp(9.55,3.06,-4.1,0x68f0d7,1.8,30);
 seed=preAnnexSeed;installPlants();
 for(const b of batches.values()){const mesh=new T.InstancedMesh(b.geo,b.mat,b.ms.length);b.ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}resize();window.addEventListener('resize',resize);
 function open(x,z){const core=Math.abs(x)<7.46&&z<32.3&&z> -26.4;const a=annexFor(x),[lo,hi]=a.door;const room=(Math.abs(x)>8.06&&x>a.minX+.27&&x<a.maxX-.27&&z>a.minZ+.27&&z<a.maxZ-.27);const connector=(Math.abs(x)>=7.44&&Math.abs(x)<=8.15&&z>lo+.22&&z<hi-.22);return (core||room||connector)&&!obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);}
 function draw(p,s,t,active){
  camera.position.set(p.x,1.59+(active?p.bob:0),p.z);sky.position.copy(camera.position);skyClock.value=t;wind.value=t;camera.rotation.order='YXZ';camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  for(const [i,d] of [d1,d2].entries()){const phase=t*(i?.54:.38)+i;const dead=s.end==='sealed',sit=s.end==='hollow',busy=s.signal>t&&!i;
   if(!dead&&!sit){d.g.position.set(i?5.75:-5.5+Math.sin(phase)*.73,0,i?Math.cos(phase)*4.3:16.5+Math.cos(phase)*(busy?.7:2.9));d.g.rotation.y=i?(Math.sin(phase)>0?Math.PI:0):Math.atan2(.73*Math.cos(phase),-(busy?.7:2.9)*Math.sin(phase));}
   d.u.rotation.x=sit?-.2:0;d.u.position.y=dead?-.44:sit?-.28:.035*Math.sin(t*5);
   d.legs.forEach((l,k)=>{l.rotation.x=(dead?.83:sit?.48:Math.sin(t*5+([0,3].includes(k)?0:Math.PI))*.38);});}
  guide.rotation.y=.72+Math.sin(t*.5)*.08;guide.position.y=.009*Math.sin(t*1.6);wounded.rotation.z=s.choice==='aid'?-.62:-1.24;
  orb.visible=!s.light&&!s.choice;orb.position.set(2.5,1.36+Math.sin(t*2)*.08,6.45);orb.rotation.y=t;
  plates.visible=s.choice==='aid'&&!s.empty;plates.position.set(-2.5,.7+Math.sin(t)*.04,-1.7);plates.rotation.y=t*.66;
  ring.rotation.z=t*.6;archLight.position.y=1.8+Math.sin(t*1.5)*.8;archLight.visible=s.chapter===0&&s.signal<=t&&!s.tag;
  if(t-boltStart<.77){let a=(t-boltStart)/.77;bolt.visible=true;bolt.position.set(origin.x+(-2.7-origin.x)*a,origin.y+(1-origin.y)*a+Math.sin(a*Math.PI)*1.3,origin.z+(17.4-origin.z)*a);bolt.rotation.x=t*13;}else bolt.visible=false;
  const exp=s.exp,pack=exp?.pack,done=!!exp?.contract;
  for(const [id,g] of Object.entries(caches)){const has=Array.isArray(pack)?pack.some(v=>v===id||v?.id===id):!!pack?.[id];g.visible=!!exp?.active&&!has&&!done;g.rotation.y=.12*Math.sin(t*.7);}
  const fieldPhase=((t+(Number(exp?.seed)||0))%36+36)%36;const strength=exp?.active?(fieldPhase<22?.28:fieldPhase<26?.65:fieldPhase<32?1.8:.55):.22;
  fieldM.emissiveIntensity=strength*2.0;fieldHalo.material.opacity=strength*.20;fieldRing.rotation.y=t*.27;fieldRing.rotation.z=.08*Math.sin(t);
  depot.visible=s.chapter===1&&!done;archivePost.visible=shiftPost.visible=!!exp?.active&&!done;
  const indoors=p.z< -10.5;scene.fog.color.setHex(indoors?0x263936:0x6d7368);scene.fog.density=indoors?.033:.015;hemi.intensity=indoors?.64:.95;lightNear(p);renderer.render(scene,camera);
 }
 function toss(p,t){origin.set(p.x,1.4,p.z);boltStart=t;}
 return {draw,open,toss};
}