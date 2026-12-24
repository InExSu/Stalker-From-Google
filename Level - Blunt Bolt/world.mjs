import * as T from 'three';
import { spots } from './story.mjs';
const TAU=Math.PI*2;
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,180);scene.fog=new T.FogExp2(0x68706a,.023);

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
 let seed=421097;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}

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
 function installPlants(){
  for(const [kind,plants] of Object.entries(flora)){
   const map=plantMap(kind),m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.37});
   m.onBeforeCompile=shader=>{shader.uniforms.uWind=wind;shader.vertexShader='uniform float uWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>','vec3 root=instanceMatrix[3].xyz;',
    'float gust=sin(root.x*.39+root.z*.26+uWind*1.3)+.25*sin(4.*uWind+root.z);',
    'transformed.x+=.095*uv.y*uv.y*gust;','transformed.z+=.029*uv.y*sin(3.*uWind+root.x);'].join('\n'));};
   const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1,1,3),m,plants.length*2);
   plants.forEach(([x,y,z,sx,sy],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,1);for(let j=0;j<2;j++){dummy.rotation.set(kind==='crown'?(j?-.45:.2):0,i*1.48+j*1.57,0);dummy.updateMatrix();inst.setMatrixAt(i*2+j,dummy.matrix);inst.setColorAt(i*2+j,new T.Color().setScalar(.65+rand()*.31));}});
   inst.receiveShadow=true;scene.add(inst);
  }
 }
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
 function cable(x1,z1,x2,z2,y1,y2,sag,mat=dark,thick=.022){
  const pts=Array.from({length:13},(_,i)=>{const a=i/12;return new T.Vector3(x1+(x2-x1)*a,y1+(y2-y1)*a-4*sag*a*(1-a),z1+(z2-z1)*a)});
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,thick,5,false);const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=true;scene.add(mesh);
 }
 const lightSources=[],lightPool=Array.from({length:5},()=>{const l=new T.PointLight(0xffffff,0,12,2);scene.add(l);return l;});
 function lightAt(color,x,y,z,power,range){lightSources.push({color:new T.Color(color),x,y,z,power,range});}
 function lightNear(p){const v=lightSources.map((l,i)=>({i,d:(p.x-l.x)**2+(p.z-l.z)**2})).sort((a,b)=>a.d-b.d);lightPool.forEach((lamp,i)=>{const a=lightSources[v[i]?.i];if(!a){lamp.intensity=0;return;}lamp.color.copy(a.color);lamp.intensity=a.power;lamp.distance=a.range;lamp.position.set(a.x,a.y,a.z);});}
// Old incandescent dust-filtered light, with physical lamp housings. Transparent aureoles are purely visual.
 const lc=document.createElement('canvas');lc.width=lc.height=128;
 const lq=lc.getContext('2d'),lg=lq.createRadialGradient(64,64,1,64,64,64);lg.addColorStop(0,'rgba(255,244,204,.68)');lg.addColorStop(.15,'rgba(255,226,162,.23)');lg.addColorStop(1,'rgba(255,210,137,0)');lq.fillStyle=lg;lq.fillRect(0,0,128,128);
 const lampMap=new T.CanvasTexture(lc);lampMap.colorSpace=T.SRGBColorSpace;
 function lamp(x,y,z,color,scale,power){
  const sp=new T.Sprite(new T.SpriteMaterial({map:lampMap,color,transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}));sp.position.set(x,y,z);sp.scale.set(scale,scale,1);scene.add(sp);
  lightAt(color,x,y-.18,z,power,12);}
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
 function dog(){const g=new T.Group(),legs=[];scene.add(g);const u=new T.Group();g.add(u);
  oval(u,ivory,0,.76,0,.78,.56,1.56);box(u,green,0,1,0,.54,.17,.99);for(const s of [-1,1]){box(u,tin,s*.32,.84,0,.19,.31,.89);for(let j=0;j<6;j++)box(u,black,s*.418,.87,-.33+j*.119,.018,.12,.058);box(u,rust,s*.27,.53,-.01,.17,.15,1.14);}box(u,rust,.32,.79,.04,.18,.34,.65);box(u,moss,-.34,.83,-.18,.08,.17,.34);
  oval(u,ivory,0,.95,.77,.48,.43,.63);box(u,rubber,0,.96,1.04,.34,.19,.15);for(const s of [-1,1]){oval(u,glass,s*.095,1.03,1.127,.11,.10,.063);oval(u,glow,s*.095,1.03,1.164,.030,.026,.022);}shaft(u,tin,0,.95,-.55,.38,.30,.38,Math.PI/2,0,0);
  for(const z of [-.47,.48])for(const x of [-.32,.32]){const k=new T.Group();k.position.set(x,.67,z);u.add(k);legs.push(k);oval(k,rust,0,0,0,.29,.28,.27);shaft(k,tin,.033,-.18,.034,.052,.34,.062,-.25);shaft(k,dark,0,-.18,0,.13,.36,.15,-.28);oval(k,rust,0,-.31,-.03,.17,.17,.17);shaft(k,tin,0,-.44,-.03,.095,.34,.095,.3);box(k,rubber,0,-.59,.035,.15,.1,.29);}
  shadow(-5.4,15.9,1.3,2.3);return {g,u,legs};}
 
 // Autopark RМZ, not the institute: broken bays, derelict heavy vehicles and a wet yard.
 box(scene,dirt,0,-.34,1,188,.59,192);box(scene,asphalt,0,-.12,2,15.8,.24,72);
 for(let z=-27;z<35;z+=2.6){box(scene,dark,0,.002,z,15.5,.006,.025);}
 faceBuilding(-13.5,23,9.3,25.2,5.4,-1);faceBuilding(15.7,21,13.3,27,5.8,1);
 faceBuilding(-19,-3,14,25,11,-1);faceBuilding(19.2,-4,14,23,13.7,1);
 for(let i=0;i<51;i++){const x=(rand()>.5?1:-1)*(10+rand()*43),z=rand()*112-45;tree(z< -8?Math.sign(x)*Math.max(Math.abs(x),17.2):x,z,4.7+rand()*8);}
 for(let i=0;i<920;i++){const x=(rand()>.5?1:-1)*(7.75+Math.pow(rand(),1.7)*25),z=rand()*91-43,h=.23+rand()*.82;flora.grass.push([x,h/2,z,.33+rand()*.9,h]);if(i%8===0)flora.bush.push([x,.69,z,1.8,1.4]);}
 for(let z=12;z<33;z+=.53)for(const sg of [-1,1])if(rand()>.15){const x=sg*(6.6+rand()*.78),h=.14+rand()*.48;flora.grass.push([x,h/2,z,.31+rand()*.57,h]);}
 for(const s of [-1,1])for(const z of [35,24,13]){
  const x=s*8.15;stick([x,0,z],[x+.09,8.2,z],.13,wood);box(scene,dark,x,7.44,z,2.4,.13,.16);
  for(const off of [-.9,0,.9]){shaft(scene,tin,x+off,7.67,z,.18,.33,.16);if(z!==13)cable(x+off,z,x+off,z-11,7.76,7.76,.81,dark,.020);}
 }
 for(let z=12;z<35;z+=1.55)for(const s of [-1,1])box(scene,stone,s*7.42,.09,z,.20,.17,1.46,0,(rand()-.5)*.032,0);
 for(let i=0;i<330;i++){const z=12+rand()*22,x=(rand()>.56?1:-1)*(4.7+Math.pow(rand(),.8)*2.8),r=.045+rand()*.19;oval(scene,rand()>.7?rust:stone,x,.018,z,r,.034+rand()*.085,r*(.5+rand()),0,rand()*TAU,rand()*.3);}
 for(let i=0;i<28;i++){const x=rand()*13-6.5,z=rand()*20+12.6,rx=.35+rand()*.78,rz=.20+rand()*.49,ph=rand()*TAU;const pts=Array.from({length:30},(_,j)=>{let a=j/30*TAU,rr=.75+.14*Math.sin(a*3+ph)+.08*Math.sin(a*5-ph);return new T.Vector2(Math.cos(a)*rr*rx,Math.sin(a)*rr*rz);});const g=new T.ShapeGeometry(new T.Shape(pts));g.rotateX(-Math.PI/2);const mesh=new T.Mesh(g,water);mesh.position.set(x,.012,z);scene.add(mesh);}
 // Sheds have full openings and moulded door frames facing the road.
 for(const sign of [-1,1])for(let z=17;z<32;z+=5.2){const x=sign*9.05;
  box(scene,dark,x,1.43,z,.12,2.85,4.56);box(scene,green,x-sign*.09,2.53,z,.18,.55,4.58);
  for(const k of [-2.2,2.2])box(scene,stone,x-sign*.19,1.57,z+k,.34,3.14,.28);
  box(scene,rust,x-sign*.25,2.88,z,.47,.23,4.88);
  for(let i=0;i<13;i++)box(scene,rust,x-sign*.13,.13+i*.19,z,.13,.05,4.4);
 }
 label('АВТОБАЗА / РМЗ',-7.9,3.62,29.3,4.2,.72,'#393b32','#ded3aa');
 const tire=P('#252823','rubber',.65,.032,.05);
 // Derelict heavy truck, unbranded original geometry, chassis, axle, stamped vent ribs, half-flat tires and glazing.
 function truck(x,z,rot,length=5.8,variant=0){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=rot;
  const m=variant?rust:green;
  for(const side of [-1,1]){
   box(g,dark,side*.57,.53,0,.18,.26,length);for(const dz of [1.73,-1.62]){const xx=side*1.03;
    shaft(g,tire,xx,.48,dz,.97,.34,.97,0,0,Math.PI/2);shaft(g,rust,xx+side*.185,.48,dz,.52,.06,.52,0,0,Math.PI/2);
    shaft(g,tin,xx+side*.22,.48,dz,.245,.07,.245,0,0,Math.PI/2);
    for(let i=0;i<7;i++){const a=i/7*TAU;box(g,rust,xx+side*.228,.48+.17*Math.cos(a),dz+.17*Math.sin(a),.04,.04,.04);}
    for(let i=0;i<20;i++){const a=i/20*TAU;box(g,tire,xx,.48+.461*Math.cos(a),dz+.461*Math.sin(a),.35,.055,.10,a,0,0);}
    oval(g,m,xx,.95,dz,.39,.39,1.28);
   }
   box(g,m,side*1.04,.73,.75,.30,.15,1.1);box(g,dark,side*.83,.69,.1,.20,.29,.80);
  }
  box(g,m,0,1.53,1.32,1.85,1.35,1.95);oval(g,m,0,2.29,1.35,1.86,.24,1.83);
  box(g,glass,0,1.91,2.28,1.67,.65,.045);box(g,tin,0,1.93,2.315,.06,.659,.055);
  for(const s of [-1,1]){box(g,glass,s*.943,1.91,1.40,.035,.61,.92);box(g,tin,s*.962,1.92,1.55,.045,.67,.055);box(g,rust,s*.967,1.39,1.31,.048,.045,.20);}
  box(g,m,0,1.1,2.54,1.67,.66,1.05);oval(g,m,0,1.48,2.55,1.74,.19,1.07);
  box(g,black,0,1.17,3.09,1.34,.40,.05);for(let i=0;i<11;i++)box(g,tin,-.59+i*.119,1.16,3.123,.042,.38,.04);
  for(const s of [-1,1]){shaft(g,tin,s*.79,1.19,3.085,.30,.074,.30,Math.PI/2,0,0);shaft(g,glass,s*.79,1.19,3.135,.24,.036,.24,Math.PI/2,0,0);}
  box(g,rust,0,.62,3.18,2.06,.20,.19);
  box(g,wood,0,.86,-1.30,1.99,.25,2.83);for(let side of [-1,1]){box(g,m,side*.99,1.17,-1.30,.10,.55,2.84);
    for(let i=0;i<5;i++)box(g,rust,side*1.055,1.17,-2.61+i*.63,.075,.65,.10);}
  box(g,m,0,1.19,-2.71,1.96,.54,.11);box(g,dark,0,.59,-2.8,2.01,.12,.17);
  for(const s of [-1,1])box(g,warn,s*.82,.78,-2.785,.15,.09,.04);
  return g;
 }
 truck(-5.3,22.9,Math.PI,5.8,1);truck(5.2,25.0,Math.PI*.98,5.8,0);
 obstacles.push([-5.3,22.9,1.25,3.1],[5.2,25,1.25,3.1]);
 // Shelter, cans and small fire; keep the approach to the wanderer unobstructed.
 box(scene,green,-4.75,2.69,29,5.2,.16,5.4,0,0,-.03);
 for(const z of [26.4,31.6])for(const x of [-7,-2.6])shaft(scene,rust,x,1.33,z,.13,2.66,.13);
 box(scene,wood,-5.7,.45,29.3,1.5,.24,2.1);
 const fireX=-3.6,fireZ=29.4;
 for(let i=0;i<14;i++){const a=i/14*TAU;oval(scene,stone,fireX+.59*Math.cos(a),.084,fireZ+.59*Math.sin(a),.23,.17,.28,0,a,0);}
 for(let i=0;i<4;i++){const a=i*TAU/4;shaft(scene,wood,fireX,.09+i*.021,fireZ,.13,.93,.14,Math.PI/2,a,0);}
 lamp(fireX,.42,fireZ,0xff9b58,2.1,45);
 const fire=new T.Group();scene.add(fire);fire.position.set(fireX,.10,fireZ);
 for(let i=0;i<8;i++){const f=new T.Mesh(new T.ConeGeometry(.20+rand()*.13,.52+rand()*.40,7,1),new T.MeshBasicMaterial({color:[0xb54918,0xed8a32,0xffcf70][i%3],transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending}));f.position.set((rand()-.5)*.34,.27,(rand()-.5)*.34);fire.add(f);}
 const smokeGeo=new T.BufferGeometry(),smokeArray=new Float32Array(95*3);
 for(let i=0;i<95;i++){smokeArray[3*i]=fireX+(rand()-.5)*.39;smokeArray[i*3+1]=.5+rand()*3.2;smokeArray[i*3+2]=fireZ+(rand()-.5)*.45;}
 smokeGeo.setAttribute('position',new T.BufferAttribute(smokeArray,3));const smoke=new T.Points(smokeGeo,new T.PointsMaterial({color:0xb7aa8b,size:.073,transparent:true,opacity:.26,depthWrite:false}));scene.add(smoke);
 function note(id,caption){const [x,z]=spots[id];box(scene,green,x,.55,z,.66,1.02,.52);box(scene,tin,x,.99,z,.76,.10,.58);label(caption,x,1.25,z+.02,1.75,.31);}
 note('nut','ГАЙКА');label('ШПЛИНТ',-1.6,1.98,27.22,.95,.26,'#35392b','#cfc8a0');
 // Anomalous field is fantastical. No weapon targeting or physical equipment operation.
 const [sx,sz]=spots.spring;const [dx,dz]=spots.dial;note('spring','ТРАМПЛИН');note('dial','СОГЛАСОВАНИЕ');
 for(const [x,z] of [[sx,sz],[dx,dz]])for(let k=0;k<8;k++){const a=k*TAU/8;box(scene,yellowPaint,x+Math.cos(a)*.89,.018,z+Math.sin(a)*.89,.26,.02,.08,0,-a,0);}
 const fields=[];
 for(const [x,z] of [[sx,sz],[dx,dz]]){const g=new T.Group();scene.add(g);g.position.set(x,1.16,z);for(let i=0;i<3;i++){const ring=new T.Mesh(new T.TorusGeometry(.36+i*.13,.015,8,42),i===1?warn:glow);ring.rotation.set(i*.72,i*1.28,.6);g.add(ring);}
   oval(g,glow,0,0,0,.15,.15,.15);fields.push(g);lightAt(0x69c3a9,x,1.3,z,16,6);}
 // Pens are beyond the traversable corridor, separated from the walking space by a concrete curb and rails.
 for(const x of [-7.7,7.7])for(let z=13;z<21;z+=1.8){
  box(scene,stone,x,.24,z,.24,.48,1.80);shaft(scene,rust,x,1.04,z,.10,1.7,.1);
  box(scene,tin,x,1.47,z,.08,.07,1.82);box(scene,tin,x,.75,z,.08,.07,1.82);}
 gantry(12.5,'01 / КОРДОН РМЗ');gantry(-10.5,'03 / КОМНАТА СВЯЗИ');
 const gatebeam=new T.Mesh(new T.BoxGeometry(14,.03,.042),glow);scene.add(gatebeam);gatebeam.position.set(0,1.45,12.5);
 const gatebeam2=new T.Mesh(new T.BoxGeometry(14,.03,.042),warn);scene.add(gatebeam2);gatebeam2.position.set(0,1.45,-10.5);
 // Workshop: brick and concrete industrial architecture, old roof, columns, steel pipework, overhead apparatus.
 for(const x of [-7.65,7.65]){
  box(scene,stone,x,2.75,.2,.4,5.5,21.5);
  for(let z=-9;z<=10;z+=3.8){box(scene,stone,x,2.9,z,.61,5.8,.54);box(scene,rust,x,4.84,z,.15,.12,3.5);
   for(let j=0;j<4;j++){const zz=z-1.42+j*.88;box(scene,dark,x*.97,3.72,zz,.12,1.8,.69);if(rand()>.15)box(scene,glass,x*.958,3.72,zz,.045,1.64,.60);}}
 }
 for(let z=-8;z<=10;z+=4.4){box(scene,rust,0,6.65,z,15.6,.29,.39);box(scene,tin,-3.6,6.94,z,8.5,.21,4);box(scene,tin,5.1,6.94,z,4.3,.21,4);for(let x=-6;x<7;x+=2.4)box(scene,rust,x,6.3,z,2.35,.13,.21,0,0,(x>0?.2:-.2));}
 for(const s of [-1,1])for(let i=0;i<3;i++)shaft(scene,i%2?tin:rust,s*(6.55+i*.24),4.4+i*.45,-.55,.18+i*.06,21.4,.18+i*.06,Math.PI/2,0,0);
 for(let z=-10;z<12;z+=.72)for(const x of [-.67,.67])box(scene,stone,x,.018,z,.61,.037,.24);
 for(const x of [-.68,.68]){box(scene,rust,x,.028,.5,.068,.039,23);box(scene,tin,x,.053,.5,.087,.025,23);}
 label('ЦЕХ РМЗ / №4',0,4.85,10.05,4.8,.82);
 // Control cabin and analogue panels inside factory; clear aisle on approach.
 solid(green,-3.65,6.8,2.25,1.32,1.0);box(scene,tin,-3.65,1.07,6.8,2.31,.13,1.40);
 for(let j=0;j<5;j++){box(scene,black,-4.43+j*.37,1.40,6.57,.30,.51,.10);box(scene,glow,-4.43+j*.37,1.4,6.635,.24,.10,.05);}
 for(let j=0;j<8;j++)box(scene,j%3?rust:amber,-4.46+j*.225,1.16,7.19,.095,.03,.12);
 label('ДИСПЕТЧЕРСКАЯ',-3.65,2.0,6.67,2.55,.42);
 solid(rust,4.35,3.5,1.36,2.1,1.72);solid(green,-5.35,-1.2,1.75,4.6,1.8);
 for(let y=.36;y<1.6;y+=.4)for(let z=-3;z<1;z+=.7){box(scene,tin,-4.44,y,z,.05,.19,.56);box(scene,black,-4.40,y,z,.025,.12,.42);}
 for(let y=.46;y<1.6;y+=.33){box(scene,dark,3.66,y,3.5,.045,.21,1.9);for(let j=0;j<7;j++)box(scene,green,3.617,y,2.74+j*.23,.022,.14,.12);}
 // Fictional levitating mass and large bridge gantry. It is atmospheric scenery, not a practical crane model.
 box(scene,yellowPaint,0,5.78,-2.3,14.2,.40,.72);for(const x of [-5.7,5.7])box(scene,rust,x,5.37,-2.3,.85,.39,2.55);
 box(scene,dark,0,5.38,-2.3,1.66,.43,.98);label('РМЗ / 04',0,5.76,-1.9,2.1,.37,'#83734c','#e4dfc6');
 const levitator=new T.Group();scene.add(levitator);levitator.position.set(0,3.5,-2.5);
 box(levitator,dark,0,0,0,1.53,.67,1.14);for(const x of [-.63,.63])box(levitator,rust,x,0,0,.13,.69,1.15);
 const airCore=new T.Mesh(new T.TorusGeometry(.75,.025,6,40),glow);airCore.rotation.x=Math.PI/2;levitator.add(airCore);
 // Centre console and the Centurion's industrial server cage.
 solid(green,0,-8.0,1.65,1.1,.91);box(scene,tin,0,1.0,-8.0,1.68,.1,1.14);label('МАЯТНИК',0,1.57,-7.42,1.5,.29);
 for(const x of [-1.22,1.22]){solid(dark,x,-9.6,1.0,.62,2.4);for(let y=.4;y<2.2;y+=.28){box(scene,tin,x,y,-9.25,.84,.075,.069);box(scene,warn,x+.25,y,-9.20,.06,.04,.03);}}
 const pendant=new T.Group();scene.add(pendant);pendant.position.set(0,1.4,-7.2);
 const gem=new T.Mesh(new T.OctahedronGeometry(.20),new T.MeshStandardMaterial({color:0x769db1,metalness:.7,roughness:.25,emissive:0x618b9e,emissiveIntensity:2}));pendant.add(gem);
 for(let i=0;i<3;i++){const tor=new T.Mesh(new T.TorusGeometry(.27+i*.035,.017,8,32),i===1?glow:tin);tor.rotation.set(i*.6,i*1.4,0);pendant.add(tor);}
 // Separate room of communications and old equipment; two routes and a human choice.
 box(scene,green,0,2.9,-27,15.8,5.8,.4);box(scene,stone,0,5.55,-18.96,15.8,.3,16);
 for(const x of [-7.7,7.7]){box(scene,stone,x,2.7,-19,.4,5.5,16);for(let z=-25;z<=-13;z+=2){
  box(scene,dark,x*.83,1.32,z,.95,2.62,1.58);
  for(let j=0;j<7;j++){box(scene,tin,x*.752,.35+j*.32,z,.065,.09,1.27);box(scene,j%3===0?amber:glow,x*.746,.41+j*.32,z-.38,.07,.05,.085);}
 }}
 for(const x of [-3.65,3.65]){shaft(scene,rust,x,4.9,-19.2,.43,15.2,.43,Math.PI/2,0,0);for(let z=-25;z<-12;z+=3.1)shaft(scene,tin,x,4.9,z,.50,.1,.50,Math.PI/2,0,0);}
 for(const [x,t] of [[-4.1,'АВТОПАРК / ШПЛИНТ'],[3.9,'НАУЧНАЯ ЭКСПЕДИЦИЯ']]){solid(stone,x,-23.55,1.75,1.23,.95);box(scene,tin,x,1.01,-23.55,1.77,.10,1.26);label(t,x,1.5,-23.36,2.25,.39);}
 note('log','РАПОРТ');box(scene,green,6,1.19,-14.45,1.05,2.38,.15);label('ВЫХОД',6,2.56,-14.33,1.55,.39);
 // Wrecked crate pile near the colonel: purely decorative and harmless.
 for(let i=0;i<4;i++){box(scene,wood,-4.75+i*.15,.22+i*.28,-18.7+(i%2)*.18,1.0,.43,.76,0,.23*i,.12*i);box(scene,tin,-4.75+i*.15,.34+i*.28,-18.3,.87,.065,.065);}
 for(let z=-24;z<-11;z+=3.7){box(scene,dark,0,5.39,z,2.85,.16,.41);box(scene,glow,0,5.27,z,2.50,.045,.30);lamp(0,5.22,z,0xb1e5d7,3.4,50);}
 for(let z=-6;z<9;z+=4.4){box(scene,dark,-2.0,6.28,z,.29,.12,1.4);box(scene,warm,-2.0,6.19,z,.24,.055,1.25);lamp(-2,6.13,z,0xffcb95,2.1,28);}
 lightAt(0x76cebe,0,2.7,-7.7,29,10);
 // A small herd of original, articulated animals. They only run clear when the fictional field rings.
 const hide=P('#4f4636','cloth',.42,.026,.00),snout=M(0x51483e),bristle=M(0x252720);
 function boar(scale=1){
  const g=new T.Group(),legs=[];scene.add(g);g.scale.setScalar(scale);
  oval(g,hide,0,.65,0,.54,.64,1.19);oval(g,hide,0,.74,.36,.45,.56,.58);oval(g,hide,0,.63,.70,.41,.42,.49);
  oval(g,snout,0,.52,1.00,.31,.23,.44);oval(g,bristle,0,.51,1.20,.26,.16,.09);
  for(const x of [-.155,.155]){oval(g,hide,x,.88,.69,.14,.22,.11,0,0,x*2);oval(g,black,x,.72,.87,.05,.053,.05);}
  for(let j=0;j<13;j++){const z=-.43+j*.069;obj(g,twigGeo,bristle,0,.962,z,.13,.24+rand()*.09,.13,-.25);}
  for(const z of [-.34,.36])for(const x of [-.19,.19]){const k=new T.Group();g.add(k);k.position.set(x,.43,z);legs.push(k);oval(k,hide,0,-.14,0,.17,.35,.17);oval(k,boots,0,-.34,.04,.14,.16,.23);}
  oval(g,hide,0,.68,-.60,.075,.075,.23);
  return {g,legs};
 }
 const herd=[boar(1.05),boar(.95),boar(.83)];
 const d1=dog(),d2=dog();d2.g.scale.setScalar(.87);
 const splint=human(-1.6,26.95,false),officer=human(-3.8,-18.25,true);
 const wanderers=[human(-5.4,27.75,false),human(-5.2,30.7,false)];
 splint.rotation.y=.72;wanderers[0].rotation.y=1.2;wanderers[1].rotation.y=-1.9;
 const [nx,nz]=spots.nut;const nut=new T.Mesh(new T.TorusGeometry(.12,.052,6,8),tin);nut.position.set(nx,1.18,nz);scene.add(nut);
 installPlants();
 for(const b of batches.values()){const mesh=new T.InstancedMesh(b.geo,b.mat,b.ms.length);b.ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}resize();window.addEventListener('resize',resize);
 function open(x,z){return Math.abs(x)<7.46&&z<32.3&&z>-26.4&&!obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);}
 let pulse=-10,pulseLocation='spring',gateStart=-1,fieldStart=-1;
 function toss(p,t,id){pulse=t;pulseLocation=id;}
 function draw(p,s,t,active){
  camera.position.set(p.x,1.59+(active?p.bob:0),p.z);sky.position.copy(camera.position);skyClock.value=t;wind.value=t;camera.rotation.order='YXZ';camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  if(!s.gate)gateStart=-1;else if(gateStart<0)gateStart=t;
  if(!s.field)fieldStart=-1;else if(fieldStart<0)fieldStart=t;
  gatebeam.visible=!s.gate;gatebeam2.visible=!s.carried;
  const transit=s.gate?Math.min(1,Math.max(0,(t-gateStart)/3.3)):0;
  herd.forEach((b,i)=>{const a=t*.3+i*1.9;if(s.gate){b.g.position.set(6.3+i*.24+transit*2.7,0,18.3-i*1.35-transit*4.8);b.g.rotation.y=2.63;}
   else{b.g.position.set(6.3+i*.28+.18*Math.sin(a),0,18.3-i*1.35+.24*Math.cos(a));b.g.rotation.y=-.55+Math.sin(a)*.38;}
   b.legs.forEach((l,k)=>l.rotation.x=(s.gate&&transit<1?Math.sin(t*12+(k%2?Math.PI:0))*.44:.04*Math.sin(t*2+k)));});
  [d1,d2].forEach((d,i)=>{const q=t*.52+i;d.g.position.set(i?5.8:-5.6,0,i?14.1+Math.cos(q)*1.6:16.5+Math.cos(q)*2.1);
   d.g.rotation.y=s.gate?Math.PI*.5:q;d.u.position.y=s.gate?-.3:.025*Math.sin(t*5);d.legs.forEach((l,k)=>l.rotation.x=s.gate?.5:Math.sin(t*5+(k%2?0:Math.PI))*.34);});
  fields.forEach((f,i)=>{const on=(i===0?s.gate:s.field),ampl=(t-pulse<2&&pulseLocation===(i?'dial':'spring'))?1+.48*Math.sin((t-pulse)*Math.PI*2):1;
   f.rotation.y=t*(i?.84:1.04);f.rotation.z=Math.sin(t*.7)*.22;f.scale.setScalar(on?.38:ampl);f.visible=!on||t-pulse<2;});
  const f=s.field?Math.min(1,Math.max(0,(t-fieldStart)/4)):0;
  levitator.position.set(4.3*f,3.5-.8*f+.07*Math.sin(t*.8),-2.5-2.0*f);levitator.rotation.y=.2*Math.sin(t*.6)+f*.9;
  airCore.rotation.z=t*.8;airCore.visible=!s.field;pendant.visible=s.field&&!s.carried;pendant.rotation.y=t*.66;pendant.position.y=1.4+.08*Math.sin(t*1.8);
  nut.visible=!s.nut;nut.rotation.x=t*.62;
  fire.children.forEach((m,i)=>{m.scale.set(.74+.32*Math.sin(t*7+i),.64+.51*Math.abs(Math.sin(t*6+i)),.83+.18*Math.cos(t*9+i));m.rotation.z=.13*Math.sin(t*3+i);});
  for(let i=0;i<95;i++){let b=i*3;smokeArray[b+1]+=.008+(.01*((i%5)/5));if(smokeArray[b+1]>3.4)smokeArray[b+1]=.6;smokeArray[b]+=0.003*Math.sin(t+i*.3);}
  smokeGeo.attributes.position.needsUpdate=true;
  splint.rotation.y=.48+.08*Math.sin(t*.48);splint.position.y=.008*Math.sin(t*1.65);
  officer.rotation.z=s.helped?0:-1.24;officer.position.y=s.helped?0:.12;
  const indoor=p.z< -10.5;scene.fog.color.setHex(indoor?0x263936:0x68706a);scene.fog.density=indoor?.030:.021;hemi.intensity=indoor?.65:.92;lightNear(p);renderer.render(scene,camera);
 }
 return {draw,open,toss};
}
