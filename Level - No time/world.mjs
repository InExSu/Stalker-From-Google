import * as T from 'three';
import { PORTALS, HAZARDS } from './story.mjs';
const TAU=Math.PI*2;
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.08,160);scene.fog=new T.FogExp2(0x73706b,.022);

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
 let seed=788311;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}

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
 
 // New environments: original weathered Soviet apartment corridor ↔ impossible turbine plain ↔ metro ↔ white room.
 const floor=P('#76756a','concrete',1.8,.07),lime=P('#858d70','panel',2,.065,.09),white=P('#d0d0c3','concrete',2,.018,.02),cream=P('#b6b5a2','panel',1.1,.026),magenta=P('#783847','cloth',.46,.015),
  neonAmber=M(0xe4c49b,{emissive:0xff9d55,emissiveIntensity:2.5}),neonBlue=M(0x6fa8b5,{emissive:0x58abdc,emissiveIntensity:2.7}),
  neonPink=M(0xc36871,{emissive:0xe54671,emissiveIntensity:2.2}),whiteRoom=M(0xeeeee5,{roughness:.84}),chrome=M(0xb3baac,{metalness:.73,roughness:.18}),
  teal=P('#4c6966','panel',1.1,.033,.25),seats=P('#665147','cloth',.43,.026,.06),brick=P('#775748','concrete',1.0,.07);
 const doorDark=P('#4b382d','panel',1,.045,.11);
 // Common three lanes across a ten metre surreal floor.
 box(scene,dirt,0,-.35,-39,188,.59,192);box(scene,asphalt,0,-.12,-42,10.7,.24,100);
 function corridor(z,len){
  box(scene,floor,0,.006,z,10.7,.02,len);
  for(const s of [-1,1]){const x=s*5.2;box(scene,stone,x,2.1,z,.35,4.2,len);box(scene,lime,x-s*.205,.89,z,.065,1.78,len);box(scene,tin,x-s*.25,1.79,z,.065,.09,len);
   for(let j=0;j<Math.floor(len/3.5);j++){const zz=z-len/2+1.9+j*3.5;box(scene,dark,x-s*.208,1.18,zz,.07,2.33,1.64);
    box(scene,doorDark,x-s*.26,1.18,zz,.075,2.21,1.51);box(scene,tin,x-s*.307,1.93,zz-.3,.065,.24,.46);box(scene,rust,x-s*.343,1.1,zz+.62,.07,.07,.12);
    label('КВ. '+(j+1+(s===1?10:0)),x-s*.35,2.32,zz,1.04,.26,'#6e7461','#d6d6c6',-s*Math.PI/2);
    box(scene,stone,x-s*.24,.11,zz,.14,.21,1.95);
    if(j%2===0){for(let k=0;k<8;k++)shaft(scene,rust,x-s*.39,.63,zz+1.52+k*.125,.17,.89,.16);box(scene,tin,x-s*.38,1.14,zz+1.97,.2,.08,1.01);}
    if(j%3===0)for(let k=0;k<3;k++)for(let m=0;m<2;m++){box(scene,green,x-s*.32,1.4+k*.24,zz-1.2+m*.37,.23,.22,.35);box(scene,black,x-s*.46,1.48+k*.24,zz-1.2+m*.37,.04,.05,.22);}
   }
  }
  box(scene,stone,0,4.36,z,10.7,.25,len);
  for(let zz=z-len/2+2;zz<z+len/2;zz+=5){box(scene,dark,0,4.19,zz,2.5,.14,.29);box(scene,warm,0,4.11,zz,2.22,.07,.20);lamp(0,4.03,zz,0xfad7b0,2.25,28);box(scene,stone,0,3.98,zz+2.35,10.7,.25,.18);}
  for(const s of [-1,1])for(let i=0;i<2;i++)shaft(scene,i?rust:tin,s*(4.8+i*.19),3.7+i*.22,z,.13,len,.13,Math.PI/2,0,0);
 }
 corridor(-13.5,31);corridor(-70,31);
 // Exterior alternate strip stretches beyond the road, not a reskinned interior.
 for(let z=-31;z> -57;z-=4){for(const s of [-1,1]){const x=s*(6.1+rand()*1.7);shaft(scene,rust,x,2.9,z,.14,5.8,.14);box(scene,neonPink,x,5.6,z,.6,.16,.19);cable(x,z,x,z-3.8,5.23,5.23,.32,neonBlue,.02);}}
 for(let i=0;i<38;i++){const x=(rand()>.5?1:-1)*(10+rand()*28),z=-31-rand()*23;tree(x,z,3.7+rand()*6.0);}
 for(let i=0;i<420;i++){const x=(rand()>.5?1:-1)*(5.7+rand()*20),z=-31-rand()*24,h=.24+rand()*.65;flora.grass.push([x,h/2,z,.33+rand()*.83,h]);}
 faceBuilding(-16,-43,10,20,7.8,-1);faceBuilding(18,-45,10,23,9.3,1);
 const turbines=[];for(const [x,z,h] of [[-12,-48,8.5],[13.2,-37,10],[21,-52,12],[-22,-41,10.5]]){
  shaft(scene,tin,x,h/2,z,.32,h,.32);const g=new T.Group();scene.add(g);g.position.set(x,h,z);oval(g,rust,0,0,0,.65,.65,.50);for(let i=0;i<3;i++){const a=i*TAU/3;box(g,tin,Math.sin(a)*h*.18,Math.cos(a)*h*.18,0,.32,h*.40,.12,0,0,-a);box(g,neonBlue,Math.sin(a)*h*.34,Math.cos(a)*h*.34,0,.31,.16,.14,0,0,-a);}turbines.push(g);}
 // Abandoned small car silhouettes with axles, chrome hubcaps and glazing.
 for(const [x,z,r] of [[-7.9,-41,1.12],[8.6,-51,-.82]]){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=r;
  oval(g,rust,0,.64,0,1.77,.67,3.82);box(g,green,0,.9,-.15,1.52,.38,1.52);
  box(g,glass,0,1.10,-.1,1.45,.31,1.28);box(g,tin,0,1.28,-.16,1.58,.11,1.48);
  for(const s of [-1,1])for(const p of [-1.12,1.11]){shaft(g,rubber,s*.86,.34,p,.65,.27,.65,0,0,Math.PI/2);shaft(g,tin,s*.99,.34,p,.29,.05,.29,0,0,Math.PI/2);}
  box(g,dark,0,.66,1.78,1.38,.21,.08);for(const s of [-1,1])box(g,warm,s*.68,.66,1.86,.27,.17,.05);
 }
 // Rugs have original woven motifs and are actual marked portal interaction planes.
 const rugCanvas=document.createElement('canvas');rugCanvas.width=384;rugCanvas.height=512;const rq=rugCanvas.getContext('2d');
 rq.fillStyle='#653a31';rq.fillRect(0,0,384,512);rq.strokeStyle='#c9a46b';rq.lineWidth=9;rq.strokeRect(17,17,350,478);
 rq.strokeStyle='#183f3b';rq.lineWidth=11;rq.strokeRect(31,31,322,450);rq.fillStyle='#a4764c';
 for(let i=0;i<24;i++){let y=48+i*18;rq.beginPath();rq.moveTo(48,y);rq.lineTo(66,y+8);rq.lineTo(48,y+16);rq.lineTo(34,y+8);rq.fill();rq.beginPath();rq.moveTo(336,y);rq.lineTo(354,y+8);rq.lineTo(336,y+16);rq.lineTo(322,y+8);rq.fill();}
 for(let y=72;y<455;y+=76){rq.strokeStyle='#d3b080';rq.lineWidth=4;rq.beginPath();rq.moveTo(192,y);rq.lineTo(259,y+33);rq.lineTo(192,y+66);rq.lineTo(125,y+33);rq.closePath();rq.stroke();}
 for(let i=0;i<30000;i++){rq.fillStyle=rand()>.5?'#cebb9c25':'#15181129';rq.fillRect(rand()*384,rand()*512,1+rand()*1.8,1+rand()*2.2);}
 const rugMap=new T.CanvasTexture(rugCanvas);rugMap.colorSpace=T.SRGBColorSpace;
 const rugs=[];
 PORTALS.forEach((g,i)=>{const x=g.lane*2.7,z=-g.distance;
  const r=new T.Mesh(new T.PlaneGeometry(2.4,2.75),new T.MeshStandardMaterial({map:rugMap,roughness:.92,side:T.DoubleSide}));r.position.set(x,1.48,z);scene.add(r);
  const border=new T.Mesh(new T.TorusGeometry(1.47,.026,8,50),i===1?neonBlue:neonAmber);border.scale.set(.82,1,1);border.position.set(x,1.49,z+.08);scene.add(border);rugs.push({r,border});
  label('КОВЁР-ПОРТАЛ 0'+(i+1),x,3.06,z+.05,2.8,.34,'#34392f','#e3cdaa');
 });
 HAZARDS.forEach((h,i)=>{const x=h.lane*2.7,z=-h.distance;box(scene,dark,x,.35,z,1.62,.69,.74);box(scene,rust,x,.73,z,1.56,.075,.79);for(let j=0;j<6;j++)box(scene,j%2?neonAmber:dark,x-.65+j*.25,.41,z+.38,.18,.11,.08,0,0,-.55);label('ОТЧЁТ',x,.99,z+.03,1.0,.25,'#4e4432','#dfbb72');});
 for(let z=2;z> -88;z-=2.2)for(const x of [-1.35,1.35])box(scene,amber,x,.032,z,.043,.013,.78);
 // A huge chrome threaded silhouette tracks the runner; the thread is decorative, not a real mechanism.
 function giantBolt(){
  const g=new T.Group();scene.add(g);
  shaft(g,chrome,0,0,0,1.42,4.3,1.42,0,0,0);
  const cap=new T.CylinderGeometry(1.18,1.18,.66,6);obj(g,cap,tin,0,2.33,0,1,1,1);
  const pts=Array.from({length:145},(_,i)=>{const a=i/144*TAU*8;return new T.Vector3(.73*Math.cos(a),-2.0+4*i/144,.73*Math.sin(a));});
  const coil=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),168,.075,8,false),chrome);g.add(coil);
  box(g,black,0,2.31,.91,1.18,.36,.15);for(const s of [-1,1])oval(g,neonPink,s*.33,2.35,1.01,.22,.12,.08);
  return g;
 }
 const bigBolt=giantBolt(),player=human(0,0,false);player.rotation.y=Math.PI;
 // Pivot existing anatomical limbs about shoulder and hip, rather than translating a rigid mannequin.
 const stride=[];for(const sign of [-1,1]){for(const kind of ['leg','arm']){const pivot=new T.Group();pivot.position.set(sign*(kind==='leg'?.138:.255),kind==='leg'?.89:1.377,0);player.add(pivot);for(const mesh of [...player.children]){if(!mesh.isMesh||Math.sign(mesh.position.x)!==sign)continue;const x=Math.abs(mesh.position.x),y=mesh.position.y;const limb=kind==='leg'?(x>.08&&x<.27&&y<.88):(x>.265&&y>=.87&&y<=1.51);if(limb){mesh.position.sub(pivot.position);pivot.add(mesh);}}stride.push({pivot,kind,sign});}}
 function fridge(x,y,z){const g=new T.Group();scene.add(g);g.position.set(x,y,z);box(g,cream,0,.88,0,.93,1.63,.88);oval(g,cream,0,1.66,0,.96,.20,.91);box(g,rust,0,1.40,.454,.78,.045,.06);box(g,tin,.34,1.12,.456,.06,.36,.11);box(g,black,0,.09,0,.82,.16,.75);box(g,tin,0,1.31,.468,.62,.06,.025);return g;}
 const flyer=fridge(-3.1,0,1.6),redMan=human(-3.1,1.52,false);redMan.traverse(m=>{if(m.isMesh&&m.material===coat)m.material=magenta;});redMan.rotation.y=.35;
 // Metro cabin at x=105: separate spatial scene, worn-painted enamel, physical glass, vinyl seats and handles.
 const trainX=105,trainGlass=M(0x789fab,{transparent:true,opacity:.18,depthWrite:false,roughness:.10,metalness:.07,side:T.DoubleSide});
 box(scene,floor,trainX,-.12,-3,6.0,.24,20.0);box(scene,cream,trainX,3.36,-3,6.1,.22,20.1);
 for(const side of [-1,1]){
  const x=trainX+side*2.93;
  box(scene,teal,x,.58,-3,.18,1.15,20);box(scene,teal,x,2.93,-3,.18,.56,20);
  for(let z=-11.5;z<6.2;z+=3.1){box(scene,teal,x,1.83,z,.20,1.58,.73);
   box(scene,trainGlass,x-side*.05,1.85,z+1.37,.045,1.49,1.95);
   for(const k of [-.97,.97])box(scene,tin,x-side*.10,1.84,z+1.37+k,.07,1.55,.065);
   box(scene,cream,x-side*.13,2.61,z+1.4,.15,.08,2.22);
   box(scene,green,x-side*.13,1.10,z+1.4,.14,.10,2.22);
   box(scene,seats,trainX+side*2.27,.55,z+1,1.03,.22,2.75);oval(scene,seats,trainX+side*2.28,.88,z+1,.32,.80,2.66);
   box(scene,rust,trainX+side*2.41,.23,z+1,.55,.44,2.62);shaft(scene,tin,trainX+side*1.72,1.66,z+.16,.085,3.14,.085);
  }
  shaft(scene,tin,trainX+side*1.55,2.98,-3,.073,19.5,.073,Math.PI/2,0,0);
  for(let z=-11;z<6;z+=1.36){const m=new T.Mesh(new T.TorusGeometry(.14,.02,6,18),tin);m.position.set(trainX+side*1.55,2.79,z);m.rotation.y=Math.PI/2;scene.add(m);}
 }
 box(scene,teal,trainX,1.61,-12.97,6.1,3.23,.24);box(scene,dark,trainX,1.4,-12.79,1.34,2.46,.07);box(scene,glass,trainX,2.13,-12.739,.89,.73,.05);
 for(let z=-11;z<7;z+=3.1){box(scene,dark,trainX,3.17,z,2.4,.13,.31);box(scene,neonBlue,trainX,3.09,z,2.15,.06,.29);lamp(trainX,3.0,z,0xb7e1d9,2.3,18);}
 label('ПЕРЕХОД / Х-18',trainX,2.88,-12.74,2.1,.36,'#285047','#e2f1e4');
 // Payphone, receiver, button pad, slotted rotary motif and wire.
 box(scene,green,trainX+.95,1.53,-5.8,.48,.69,.27);
 shaft(scene,tin,trainX+.95,1.58,-5.62,.36,.055,.36,Math.PI/2,0,0);
 for(let i=0;i<10;i++){let a=i*TAU/10;shaft(scene,black,trainX+.95+.123*Math.cos(a),1.58+.123*Math.sin(a),-5.585,.049,.015,.049,Math.PI/2,0,0);}
 box(scene,black,trainX+.76,1.57,-5.59,.10,.53,.13);box(scene,tin,trainX+.95,1.24,-5.63,.26,.12,.05);label('ТАКСОФОН / 00-00',trainX+.95,2.02,-5.55,1.55,.31);
 const metroDog=dog();metroDog.g.position.set(trainX-2.0,.36,-4.8);metroDog.g.rotation.y=1.2;
 const conductor=human(trainX+2.12,-8.7,false);conductor.rotation.y=-.7;
 // Fictional window motion from textured exterior scenery, no external footage.
 const outside=[];
 for(const side of [-1,1])for(let i=0;i<16;i++){const g=new T.Group();scene.add(g);g.position.set(trainX+side*4.8,1.7,-18+i*2.5);
  box(g,i%2?neonPink:neonBlue,0,0,0,.12,2.5,.85);box(g,dark,side*.4,.65,0,.6,3.2,1.4);box(g,i%3?neonAmber:neonPink,-side*.35,.7,0,.15,.15,1.1);
  outside.push({g,z:-18+i*2.5});}
 // The white room is visually separate. Matte architectural surfaces and a simple, tangible stool.
 const roomX=205;
 box(scene,whiteRoom,roomX,-.12,0,14,.24,16);
 for(const x of [roomX-7,roomX+7])box(scene,whiteRoom,x,2.6,0,.22,5.2,16);
 box(scene,whiteRoom,roomX,2.6,-8,14,5.2,.22);box(scene,whiteRoom,roomX,5.2,0,14,.15,16);
 box(scene,cream,roomX,.78,-1.7,1.1,.17,.91);for(const x of [-.4,.4])for(const z of [-2.05,-1.35])box(scene,wood,roomX+x,.36,z,.11,.72,.10,0,0,x*.13);
 box(scene,tin,roomX+1.55,.62,-1.75,.65,1.24,.62);shaft(scene,neonPink,roomX+1.55,1.28,-1.75,.39,.09,.39);label('НЕ НАЖИМАТЬ',roomX+1.55,1.06,-1.4,1.44,.22,'#97736e','#f3e8cd');
 const tinyBolt=new T.Group();scene.add(tinyBolt);tinyBolt.position.set(roomX,2.02,-1.7);shaft(tinyBolt,chrome,0,.11,0,.20,.64,.20);obj(tinyBolt,new T.CylinderGeometry(.18,.18,.13,6),chrome,0,.48,0,1,1,1);
 const tinyNut=new T.Mesh(new T.TorusGeometry(.14,.055,7,8),tin);tinyNut.position.set(roomX,.96,-1.7);tinyNut.rotation.x=Math.PI/2;scene.add(tinyNut);
 shaft(scene,tin,roomX,3.32,-1.7,.022,2.22,.022);
 label('00:03 / ПОСЛЕДНИЙ ОТЧЁТ',roomX,3.62,-7.8,5.3,.57,'#9b9f91','#f7f5ea');
 const bol=human(roomX-3.4,-3.95,false),fMan=human(roomX+3.1,-3.82,false);bol.rotation.y=.4;fMan.rotation.y=-.56;fMan.traverse(m=>{if(m.isMesh&&m.material===coat)m.material=magenta;});
 const finalDog=dog();finalDog.g.position.set(roomX+2.3,0,-4.8);
 lamp(roomX,4.8,-1.5,0xf8f8e9,4.4,95);
 // Assemble static batches and foliage once. Shadows are cached; animated actors do not alter collision rules.
 installPlants();for(const b of batches.values()){const mesh=new T.InstancedMesh(b.geo,b.mat,b.ms.length);b.ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}resize();window.addEventListener('resize',resize);
 let laneX=0,lastStage=-1;const camTarget=new T.Vector3();
 function draw(s,active,clock){
  const t=active?s.elapsed:clock;skyClock.value=t;wind.value=t;
  if(s.stage!==lastStage){laneX=s.lane*2.7;lastStage=s.stage;}
  if(s.stage===0){
   laneX+= (s.lane*2.7-laneX)*.27;
   const introFlight=Math.max(0,1-s.elapsed/1.05),flightHeight=1.75+2.1*introFlight;
   const flying=active&&introFlight>0;
   player.position.set(laneX,flying?flightHeight:.04+Math.abs(Math.sin(t*8))*.075,-s.distance-.2);player.rotation.y=Math.PI+.08*Math.sin(t*6);
   for(const {pivot,kind,sign} of stride){const wave=Math.sin(t*(s.boost?13:9))*sign;const moving=active&&!flying;pivot.rotation.x=moving?wave*(kind==='leg'?.64:-.53):0;}
   flyer.position.set(flying?laneX:-3.1,flying?flightHeight-1.6:0,flying?-s.distance-.2:1.6);flyer.visible=s.distance<14;
   redMan.position.set(-3.05,active?Math.max(0,3.8-s.elapsed*2.7):2.4,-2.0);redMan.visible=s.distance<14;
   const field=s.distance>29&&s.distance<55;
   bigBolt.scale.set(1,field?1.5:.70,1);
   bigBolt.position.set(3.65-s.debt*.012,field?3.5:2.13+.09*Math.sin(t*1.7),-s.distance-8+s.debt*.036);bigBolt.rotation.set(.07,t*.78,.07);
   rugs.forEach(({r,border},i)=>{r.visible=i>=s.portals;border.visible=i>=s.portals;border.rotation.z=t*.42;});
   for(const [i,g] of turbines.entries())g.rotation.z=t*(.31+i*.053);
   camera.position.set(laneX*.38,3.02+(flying?introFlight*1.1:0)+.1*Math.sin(t*3),-s.distance+5.9);camTarget.set(laneX*.4,1.55+(flying?introFlight*.7:0),-s.distance-7.0);
   scene.fog.color.setHex(0x73706b);scene.fog.density=.024;hemi.intensity=.93;sun.intensity=2.3;
  }else if(s.stage===1){
   camera.position.set(trainX+.08*Math.sin(t*2.5),1.65+.045*Math.sin(t*11),4.8-.22*Math.sin(t));camTarget.set(trainX,.94,-8);
   for(const {g,z} of outside)g.position.z=-18+((z+18+t*12)%40);
   metroDog.u.rotation.y=Math.sin(t*1.7)*.09;metroDog.legs.forEach((k,i)=>k.rotation.x=.15+.03*Math.sin(t*3+i));
   scene.fog.color.setHex(0x253a37);scene.fog.density=.022;hemi.intensity=.63;sun.intensity=.22;
  }else{
   camera.position.set(roomX,2.02,5);camTarget.set(roomX,1.30,-1.5);tinyBolt.rotation.y=t*.21;tinyNut.rotation.z=t*.20;
   bol.rotation.z=.09*Math.sin(t*2);fMan.rotation.y=-.43+.06*Math.sin(t*2.5);scene.fog.color.setHex(0xb7b9b1);scene.fog.density=.006;hemi.intensity=1.75;sun.intensity=.58;
  }
  camera.lookAt(camTarget);sky.position.copy(camera.position);lightNear({x:camera.position.x,z:camera.position.z});renderer.render(scene,camera);
 }
 return {draw};
}
