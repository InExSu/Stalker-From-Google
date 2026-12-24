import * as T from 'three';
import {DISTRICTS,SPOTS,FIELDS,visibleSpot,phase,roamersAt} from './story.mjs';
import {buildWest} from './district-west.mjs';
import {buildNorth} from './district-north.mjs';
const TAU=Math.PI*2;
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
export function terrainHeight(x,z){
 let d=99;for(const q of DISTRICTS){const [a,b,c,e]=q.b;d=Math.min(d,Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-e)));}
 const road=Math.min(Math.abs(x),Math.abs(z-22),Math.abs(z+24),Math.abs(x-38),Math.abs(x+38));
 const amplitude=smooth(.4,6,d)*smooth(1.65,4.7,road);
 return amplitude*(.48*Math.sin(x*.17+z*.08)+.32*Math.cos(z*.27-x*.11)+.16*Math.sin(x*.5+z*.43))+smooth(59,70,Math.max(Math.abs(x),Math.abs(z)))*1.5;
}
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.45,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,180);scene.fog=new T.FogExp2(0x687773,.0145);scene.background=new T.Color(0x687773);
 const clock={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(155,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uTime:clock},vertexShader:'varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 vRay;uniform float uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(71.3,247.9)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(vRay);float h=max(d.y,0.);vec2 p=2.3*d.xz/(h+.14)+vec2(.4,.1)+uTime*.004;float n=0.,a=.53;
 for(int i=0;i<6;i++){n+=a*noise(p);p=p*2.08+17.;a*=.5;}
 float r=distance(d,normalize(vec3(-.57,.23,-.76)));
 vec3 c=mix(vec3(.82,.66,.42),vec3(.11,.23,.27),smoothstep(.0,.68,h));c=mix(c,vec3(.12,.14,.15),smoothstep(.32,.79,n)*.9);
 c+=vec3(.67,.42,.18)*(.14/(r+.07)+2.*(1.-smoothstep(.025,.037,r)))*(1.-.83*n);
 c=mix(vec3(.20,.24,.21),c,smoothstep(-.05,.19,d.y));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 sky.frustumCulled=false;scene.add(sky);
 const hemi=new T.HemisphereLight(0xc5d5d9,0x514b38,1.15);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdfbd,2.2);sun.position.set(-59,76,45);sun.target.position.set(0,0,0);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-80,right:80,top:80,bottom:-80,near:1,far:220});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.07;sun.shadow.bias=-.0002;scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0x8db7cf,.44);fill.position.set(30,14,-42);scene.add(fill);
 let seed=991724;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 // Seamless physically scaled surfaces. Colour, roughness and height share a deterministic weathering field.
 function materialMaps(base,typ){
  const n=256,cts=['albedo','height','rough'].map(()=>{let c=document.createElement('canvas');c.width=c.height=n;return c.getContext('2d');}),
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
  mat.customProgramCacheKey=()=> 'zona-surface-v1';return mat;
 }
 // Reused and adapted original procedural surface technique, no external artwork.
 const mat={
  concrete:P('#8a8275','concrete',1.8,.065),concreteDark:P('#514f48','concrete',1.7,.06),
  rust:P('#674b3a','rust',.9,.05,.22),metal:P('#687368','panel',1.1,.035,.28),
  steel:P('#a2a19a','panel',1.0,.03,.35),wood:P('#625341','mud',.8,.045),
  asphalt:P('#4b504c','asphalt',2.4,.12),tile:P('#737c74','concrete',1.25,.04),glass:M(0x384f54,{metalness:.65,roughness:.17}),
  green:P('#445b4b','panel',1.8,.04,.22),fabric:P('#696954','cloth',.5,.016),
  stone:P('#77746a','concrete',1.1,.07),sand:P('#57513c','mud',1.9,.1),brick:P('#8d6652','concrete',.8,.035),
  black:M(0x1e2524,{roughness:.65}),amber:M(0xe4b15d,{emissive:0xd08b37,emissiveIntensity:.75}),
  cyan:M(0x81d1cb,{emissive:0x50c9ba,emissiveIntensity:2.1}),red:M(0xe57651,{emissive:0xcf4025,emissiveIntensity:1.55}),moss:M(0x566348,{roughness:1})
 };
 const skin=M(0xab8867,{roughness:.8}),coatDark=M(0x343f35),coatLight=M(0x88816a),rubber=P('#302f2a','rubber',.64,.045),warm=M(0xdac99b,{emissive:0xd99c46,emissiveIntensity:2.4}),leaf=M(0x606f47),dry=M(0x818052);
 const material=k=>typeof k==='string'?(mat[k]||mat.concrete):k;
 const boxGeo=new T.BoxGeometry(1,1,1),ballGeo=new T.SphereGeometry(1,15,12),coneGeo=new T.ConeGeometry(1,1,5),cylGeos=new Map(),batches=new Map(),dummy=new T.Object3D();
 const blocks=[],models=new Map(),npcModels=new Map(),animations=[],lightSpecs=[],lightPool=[];
 function batch(geo,k,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const m=material(k);if(!m)return;const key=geo.uuid+m.uuid;let a=batches.get(key);if(!a){a={geo,mat:m,matrix:[]};batches.set(key,a);}
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();a.matrix.push(dummy.matrix.clone());
 }
 function block(x,z,sx,sz){blocks.push([x,z,sx/2+.34,sz/2+.34]);}
 function box(x,y,z,sx,sy,sz,k,{solid=false,ry=0}={}){batch(boxGeo,k,x,y,z,sx,sy,sz,0,ry,0);if(solid){const c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry));block(x,z,c*sx+s*sz,s*sx+c*sz);}}
 function cyl(x,y,z,rt,rb,h,k,{solid=false,rx=0,rz=0}={}){
  const r=Math.max(rt,rb,.001),key=(rt/r).toFixed(3)+'/'+(rb/r).toFixed(3);if(!cylGeos.has(key))cylGeos.set(key,new T.CylinderGeometry(rt/r,rb/r,1,12));
  batch(cylGeos.get(key),k,x,y,z,r,h,r,rx,0,rz);if(solid)block(x,z,2*r,2*r);
 }
 function oval(x,y,z,sx,sy,sz,k){batch(ballGeo,k,x,y,z,sx,sy,sz);}
 function part(parent,geo,k,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,material(k));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 function sign(text,x,y,z,width,height,ry=0,color='#ecd3a0'){
  const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.fillStyle='#28322c';q.fillRect(0,0,512,128);q.strokeStyle='#827653';q.lineWidth=5;q.strokeRect(4,4,504,120);
  for(let i=0;i<130;i++){q.fillStyle='rgba(173,117,64,'+(rand()*.21)+')';q.fillRect(rand()*512,rand()*128,2+rand()*12,1+rand()*3);}
  q.fillStyle=color;q.textAlign='center';q.textBaseline='middle';q.font='bold '+Math.min(57,Math.floor(820/Math.max(1,text.length)))+'px monospace';q.fillText(text,256,64,480);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const p=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));p.position.set(x,y,z);p.rotation.y=ry;scene.add(p);return p;
 }
 function light(x,y,z,color,intensity=2,dist=12){lightSpecs.push({x,y,z,color,intensity,dist});}
 for(let i=0;i<4;i++){const l=new T.PointLight(0xffffff,0,12,1.8);scene.add(l);lightPool.push(l);}
 function anim(fn){animations.push(fn);}
 const capsule=new T.CapsuleGeometry(1,1,5,10),npcLeg=new T.CylinderGeometry(.13,.105,1,8),npcArm=new T.CylinderGeometry(.085,.065,1,8);
 function npc(id,x,z,variant='worker',ry=0){
  const g=new T.Group();scene.add(g);g.position.set(x,terrainHeight(x,z),z);g.rotation.y=ry;
  const idx=Object.keys(SPOTS).indexOf(id),outfit=idx%3===0?mat.fabric:idx%3===1?coatDark:coatLight;
  // Recognisable human proportions: independently modelled hips, boots, coat, arms, gloves, face, hood and equipment.
  const body=new T.Group();body.position.y=.95;g.add(body);
  part(body,capsule,outfit,0,.37,0,.235,.235,.165);part(body,boxGeo,outfit,0,.03,0,.38,.35,.30);
  part(body,boxGeo,rubber,0,.09,.005,.41,.075,.33);for(const d of [-1,1]){
   part(body,boxGeo,mat.black,d*.15,.04,.18,.11,.14,.085);
   part(g,npcLeg,mat.fabric,d*.115,.54,0,1,.78,1);part(g,boxGeo,rubber,d*.115,.12,.04,.16,.22,.33);
  }
  const arms=[];for(const d of [-1,1]){const a=new T.Group();a.position.set(d*.25,.50,0);a.rotation.z=d*.11;body.add(a);
    part(a,npcArm,outfit,0,-.17,0,1,.40,1);part(a,npcArm,outfit,d*.012,-.48,.055,.94,.33,.94,-.22,0,0);part(a,ballGeo,rubber,d*.014,-.66,.08,.063,.085,.065);
    arms.push(a);
  }
  part(body,ballGeo,skin,0,.80,.015,.136,.172,.12);part(body,ballGeo,outfit,0,.88,-.04,.159,.178,.14);
  part(body,ballGeo,skin,0,.80,.075,.108,.125,.095);part(body,boxGeo,mat.black,0,.821,.151,.22,.048,.048);
  for(const d of [-1,1])part(body,boxGeo,mat.glass,d*.052,.824,.174,.075,.034,.026);
  part(body,boxGeo,rubber,0,.56,-.195,.35,.42,.20);part(body,boxGeo,mat.fabric,0,.56,-.30,.27,.25,.07);for(const d of [-1,1])part(body,boxGeo,rubber,d*.13,.45,.16,.04,.52,.025);
  part(body,boxGeo,mat.amber,.14,.40,.175,.064,.07,.02);
  const shadow=new T.Mesh(new T.CircleGeometry(.45,24),new T.MeshBasicMaterial({color:0x22241b,transparent:true,opacity:.25,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;g.add(shadow);
  npcModels.set(id,{g,body,arms,ry,x,z,idx});models.set(id,g);
 }
 function prop(id,x,z,kind='generic'){
  const g=new T.Group();scene.add(g);g.position.set(x,terrainHeight(x,z),z);
  const payload=new T.Group();payload.position.y=kind==='bike'?.8:.83;g.add(payload);
  const k=kind==='spark'?'artifact':kind;
  if(['film','note','badge'].includes(k)){part(payload,boxGeo,k==='badge'?mat.steel:mat.wood,0,0,0,.34,.045,.24,0,.18,0);part(payload,boxGeo,k==='badge'?mat.amber:mat.black,0,.033,0,.23,.012,.16,0,.18,0);}
  else if(k==='case'){part(payload,boxGeo,mat.amber,0,0,0,.48,.27,.32);part(payload,boxGeo,mat.black,0,.16,0,.20,.07,.06);}
  else if(k==='terminal'||k==='button'){part(payload,boxGeo,mat.green,0,-.28,0,.50,.54,.42);part(payload,boxGeo,mat.black,0,.04,0,.52,.10,.46);part(payload,ballGeo,mat.red,0,.11,0,.12,.07,.12);}
  else if(k==='shield'){part(payload,boxGeo,mat.fabric,0,0,0,.38,.48,.10);part(payload,boxGeo,mat.amber,0,.04,.06,.10,.09,.025);}
  else if(k==='bike'){part(payload,boxGeo,mat.wood,0,-.16,0,.36,.15,.29);part(payload,boxGeo,mat.amber,0,-.07,0,.22,.035,.20);}
  else if(k==='pizza'){part(payload,boxGeo,mat.wood,0,0,0,.38,.055,.38);part(payload,ballGeo,mat.amber,0,.04,0,.16,.028,.16);}
  else{const col=k==='nut'?mat.steel:k==='clock'?mat.amber:mat.cyan;part(payload,new T.IcosahedronGeometry(.15,1),col,0,0,0,1,1.3,1);if(k!=='nut')part(payload,new T.TorusGeometry(.24,.016,8,32),mat.cyan,0,0,0,1,1,1,Math.PI/2);}
  const pedestal=part(g,boxGeo,mat.concreteDark,0,.29,0,.33,.58,.33);pedestal.castShadow=true;
  models.set(id,g);animations.push((t,s)=>{g.visible=visibleSpot(s,id);payload.position.y=.81+.055*Math.sin(t*1.7+Object.keys(SPOTS).indexOf(id));if(!['film','note','badge','case','terminal','button','bike','pizza','shield'].includes(k))payload.rotation.y=t*.27;});
 }
 const w={THREE:T,scene,mat,box,cyl,block,sign,light,npc,prop,anim};
 // Uneven ground outside building footprints; every district shares one continuous ground/camera.
 const terrain=new T.PlaneGeometry(144,144,144,144);terrain.rotateX(-Math.PI/2);const vp=terrain.attributes.position;
 for(let i=0;i<vp.count;i++)vp.setY(i,terrainHeight(vp.getX(i),vp.getZ(i))-.032);vp.needsUpdate=true;terrain.computeVertexNormals();
 const earth=new T.Mesh(terrain,mat.sand);earth.receiveShadow=true;scene.add(earth);
 function road(x1,z1,x2,z2,width=4.2,k='asphalt'){
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len,n=Math.ceil(len/1.1),verts=[],idx=[],uv=[];
  for(let i=0;i<=n;i++){const f=i/n;for(const q of [-1,1]){const x=x1+dx*f+nx*q*width/2,z=z1+dz*f+nz*q*width/2;verts.push(x,terrainHeight(x,z)+.003,z);uv.push((q+1)/2,f*len/width);}}
  for(let i=0;i<n;i++){let a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const m=new T.Mesh(geo,material(k));m.receiveShadow=true;m.material.side=T.DoubleSide;scene.add(m);
 }
 road(0,63,0,-63,5.4);road(-63,22,63,22,5.4);road(-57,-24,57,-24,4.8);
 road(-38,11,-38,-7,4.6);road(38,11,38,-7,4.6);
 road(-18,21,-18,-34,3.8,'stone');road(18,21,18,-34,3.8,'stone');
 road(-18,-35,0,-35,3.5,'stone');road(18,-35,0,-35,3.5,'stone');road(-10,22,-10,11,2.8,'asphalt');
 for(let z=59;z>=-62;z-=3.9){if(Math.abs(z+12)<20)continue;box(0,terrainHeight(0,z)+.02,z,.10,.011,1.25,mat.amber);}
 // Perimeter-9: layered military-industrial remains, inhabited camp and broken tower.
 function column(x,z,h=5){box(x,h/2,z,.30,h,.31,'rust',{solid:true});box(x,.35,z,.70,.70,.70,'concreteDark');}
 function gantry(x,z,width,label){for(const k of [-1,1])column(x+k*width/2,z,4.6);box(x,4.32,z,width+.28,.5,.5,'green');for(let i=-Math.floor(width/2)+1;i<width/2;i++)box(x+i,4.17,z+.27,.45,.12,.04,i%2?'amber':'black');sign(label,x,4.88,z+.12,width*.8,.58);}
 function fence(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),n=Math.ceil(len/2.1),ang=Math.atan2(dx,dz);
  for(let i=0;i<=n;i++){const f=i/n,x=x1+dx*f,z=z1+dz*f,y=terrainHeight(x,z);box(x,y+1.15,z,.14,2.3,.14,'rust',{solid:true});box(x,y+.13,z,.44,.28,.44,'concreteDark');}
  for(let i=0;i<n;i++){const f=(i+.5)/n,x=x1+dx*f,z=z1+dz*f,y=terrainHeight(x,z),l=len/n;for(const h of [.65,1.32,2.1])box(x,y+h,z,.047,.048,l,'rust',{ry:ang});for(let j=0;j<7;j++){const v=(-.5+(j+.5)/7)*l;box(x+Math.sin(ang)*v,y+1.28,z+Math.cos(ang)*v,.035,1.64,.035,'metal');}if(Math.abs(dx)>Math.abs(dz))block(x,z,l,.12);else block(x,z,.12,l);}
 }
 function shelter(x,z,wid=4,dep=3.8){for(const a of [-1,1])for(const b of [-1,1])column(x+a*wid/2,z+b*dep/2,2.7);box(x,2.82,z,wid+.44,.25,dep+.34,'green');for(let j=-1;j<2;j++)box(x,2.62,z+j*1.2,wid,.22,.08,'rust');box(x,1.1,z-dep/2,wid,2.2,.18,'green',{solid:true});box(x,.055,z,wid+.38,.12,dep+.2,'concreteDark');}
 function bench(x,z,len=1.7){box(x,.56,z,len,.12,.43,'wood');for(const d of [-1,1])box(x+d*len*.38,.27,z,.1,.54,.37,'rust');}
 function tower(x,z){for(const a of [-1,1])for(const b of [-1,1]){column(x+a*1.55,z+b*1.55,7.2);box(x+a*1.55,3.4,z,.12,.16,3.9,'rust',{ry:.2*b});}box(x,5.8,z,3.75,.28,3.65,'steel');box(x,6.52,z-1.6,3.6,1.22,.16,'green');box(x-1.62,6.61,z,.16,1.42,3.60,'green');box(x+1.62,6.61,z,.16,1.42,3.60,'green');box(x,7.3,z,3.9,.25,4.0,'rust');for(let y=.4;y<5.8;y+=.35)box(x+1.8,y,z+1.7,.7,.075,.08,'steel');sign('09',x,6.64,z+1.82,1.05,.52);}
 function crate(x,z,sx=1.2,sz=.9,h=.8){box(x,h/2,z,sx,h,sz,'wood',{solid:true});for(const q of [-1,1])box(x+q*sx*.39,h/2,z,.11,h+.03,sz+.03,'rust');}
 fence(-16,62,-4,62);fence(4,62,16,62);fence(-16,62,-16,46);fence(16,62,16,46);
 gantry(0,29,6.8,'ПЕРИМЕТР-9 • ДОРОГИ ОТКРЫТЫ');
 tower(-12.2,43.8);tower(13.0,41.2);shelter(-6.3,51,4.8,4.8);shelter(6.5,45.3,4.2,3.6);
 for(const d of [-1,1]){fence(d*16,38,d*16,30);box(d*13.8,.6,32,1.3,1.2,1.0,'concrete',{solid:true});}
 bench(-7.3,48.5,2.2);bench(6.8,47.5);crate(8.7,46.2);crate(-9,52.8,1.35,1.06,1.15);
 // A burnt bus with wheels, broken windows and rusted panels.
 const vx=11.2,vz=55.2;block(vx,vz,2.1,5.3);box(vx,.82,vz,2.05,.58,5.2,'rust');box(vx,1.57,vz,1.96,1.05,4.9,'green');box(vx,2.16,vz,2.08,.22,5.0,'metal');
 for(let i=0;i<4;i++)for(const d of [-1,1])box(vx+d*.993,1.73,vz-1.7+i*1.02,.04,.59,.78,i===2?'black':'glass');for(const d of [-1,1])for(const zz of [vz-1.61,vz+1.55]){cyl(vx+d*1.03,.43,zz,.42,.42,.28,'black',{rz:Math.PI/2});cyl(vx+d*1.18,.43,zz,.24,.24,.055,'steel',{rz:Math.PI/2});}
 box(vx,1.7,vz+2.49,1.7,.60,.05,'glass');box(vx,.51,vz+2.62,2.0,.18,.20,'black');
 // Actual dead end with concrete and rail blocking old road, and hand-lettered clue.
 fence(-15,31,-9,31);box(-12.2,.8,31.8,3.8,1.6,.65,'concreteDark',{solid:true});sign('КПП ЗАКРЫТ • ОБХОД',-11.2,2.28,32.2,3.4,.46);
 box(10.3,1.05,37.7,1.9,2.1,1.0,'concrete',{solid:true,ry:.2});box(11.9,.63,38.8,1.6,1.26,1.4,'rust',{solid:true,ry:-.16});sign('ВЫШКА 09',10.4,2.42,38.4,1.8,.40);
 // Camp fire is visual only, no audio. Animated embers with warm light.
 const fire=new T.Group();scene.add(fire);fire.position.set(-5.65,0,48.0);for(let i=0;i<9;i++){const a=i*TAU/9;part(fire,ballGeo,mat.stone,Math.cos(a)*.55,.09,Math.sin(a)*.55,.20,.10,.18);}
 for(let i=0;i<5;i++){const m=part(fire,coneGeo,i%2?mat.amber:mat.red,(rand()-.5)*.24,.34+rand()*.08,(rand()-.5)*.24,.15,.58,.15,0,rand()*TAU,0);anim(t=>{m.scale.y=.48+.22*Math.sin(t*4.9+i);m.rotation.z=.14*Math.sin(t*6+i);});}
 light(-5.65,.72,48,0xffa456,3.1,8);light(6.25,2.45,44.1,0xffdd9b,2.6,11);
 npc('guide',-4,49,'scout',.4);npc('post',6,43,'medic',-.2);prop('flash',8,38,'artifact');prop('deadPost',-11,34,'note');
 prop('fieldCache',8,14,'note');prop('deadRoad',-10,15,'note');
 for(let i=0;i<4;i++)box(-10+Math.sin(i)*1.2,.52,11.6+Math.cos(i)*.45,1.4,.98,.85,'concreteDark',{solid:true,ry:.2*i});
 sign('СТАРАЯ ВЕТКА • ТУПИК',-10,2.1,12.7,3.0,.44);
 // Signposts and road junctions, deliberately indicate locations not safe routes.
 function roadSign(x,z,text,angle=0){box(x,1.35,z,.13,2.7,.13,'rust');sign(text,x,2.5,z+.1,2.8,.48,angle);box(x,.12,z,.42,.24,.42,'concreteDark');}
 roadSign(-5,24.5,'← МУРАВЕЙНИК');roadSign(5,24.5,'ХИТРАЯ ГАЙКА →');roadSign(-5,-21,'← ЗЕД ЖИВ');roadSign(5,-21,'НЕТ ВРЕМЕНИ →');roadSign(2.9,7,'НАКИДКА / Х-9');roadSign(3,-34.5,'ЛАБОРАТОРИЯ Х-9');
 buildWest(w);buildNorth(w);
 // Distant pylons, branching silhouettes, dense weathered foliage at verges.
 function stick(a,b,r,k='wood'){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),mid=aa.clone().lerp(bb,.5);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bb.clone().sub(aa).normalize()),e=new T.Euler().setFromQuaternion(q);
  const geo=new T.CylinderGeometry(.7,1,1,6);batch(geo,k,mid.x,mid.y,mid.z,r,aa.distanceTo(bb),r,e.x,e.y,e.z);}
 function foliageTexture(){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');const colors=['#344b38','#5e704a','#788453','#8c8a58','#444d37','#5c6343'];
  for(let j=0;j<16;j++){const a=rand()*TAU,r=Math.sqrt(rand())*95,cx=128+Math.cos(a)*r,cy=128+Math.sin(a)*r;
   for(let i=0;i<45;i++){const t=rand()*TAU,rr=Math.sqrt(rand())*(12+rand()*40),x=cx+Math.cos(t)*rr,y=cy+Math.sin(t)*rr;if(Math.hypot(x-128,y-128)>124)continue;q.fillStyle=colors[Math.floor(rand()*colors.length)];q.beginPath();q.ellipse(x,y,1.4+rand()*4,2+rand()*6,rand()*TAU,0,TAU);q.fill();}}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:tex,alphaTest:.40,side:T.DoubleSide,roughness:1,metalness:0});}
 const leafMat=foliageTexture(),leafGeo=new T.PlaneGeometry(1,1),treeShaft=new T.CylinderGeometry(.66,1,1,7);
 function tree(x,z,h){const y=terrainHeight(x,z),lean=(rand()-.5)*1.3;batch(treeShaft,mat.wood,x+lean*.33,y+h*.35,z,.13+h*.011,h*.74,.13+h*.011,0,0,-lean*.12);
  for(let i=0;i<5;i++){const a=rand()*TAU,tx=x+Math.sin(a)*(1+rand()*1.5),tz=z+Math.cos(a)*(1+rand()*1.5),ty=y+h*(.62+rand()*.23);const from=[x,y+h*.36,z],to=[tx,ty,tz];const rr=.055+rand()*.045;
   const aa=new T.Vector3(...from),bb=new T.Vector3(...to),m=aa.clone().lerp(bb,.5),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bb.clone().sub(aa).normalize()));
   batch(treeShaft,mat.wood,m.x,m.y,m.z,rr,aa.distanceTo(bb),rr,e.x,e.y,e.z);
   for(let c=0;c<3;c++)batch(leafGeo,leafMat,tx,ty,tz,2.2+rand()*1.3,2.0+rand()*1.7,1,.1,c*Math.PI/3+a,0);
  }
  batch(leafGeo,leafMat,x+lean,y+h*.88,z,3.1,3.4,1,0,0,0);batch(leafGeo,leafMat,x+lean,y+h*.88,z,3.1,3.4,1,0,Math.PI/2,0);
  block(x,z,.25,.25);
 }
 function verge(x,z,h=.48){const y=terrainHeight(x,z);for(let i=0;i<5;i++){const a=rand()*TAU,r=rand()*.40;batch(coneGeo,i%2?dry:leaf,x+Math.cos(a)*r,y+h*.37,z+Math.sin(a)*r,.025+rand()*.017,h*(.65+rand()*.5),.035,.13*Math.sin(a),a,.24*Math.cos(a));}}
 function inDistrict(x,z){return DISTRICTS.some(q=>x>q.b[0]-1&&x<q.b[1]+1&&z>q.b[2]-1&&z<q.b[3]+1);}
 function onRoad(x,z){return Math.abs(x)<4||Math.abs(z-22)<4||Math.abs(z+24)<3.7||Math.abs(x-38)<3.5&&z>-8&&z<12||Math.abs(x+38)<3.5&&z>-8&&z<12||Math.abs(Math.abs(x)-18)<2.7;}
 for(let i=0;i<310;i++){const x=(rand()-.5)*136,z=(rand()-.5)*136;if((!inDistrict(x,z)&&!onRoad(x,z))||Math.max(Math.abs(x),Math.abs(z))>63){if(!blocks.some(([a,b,s,d])=>Math.abs(x-a)<s+.7&&Math.abs(z-b)<d+.7))tree(x,z,3.5+rand()*4.6);}}
 for(let i=0;i<1900;i++){const x=(rand()-.5)*134,z=(rand()-.5)*134;if(!inDistrict(x,z)&&!onRoad(x,z))verge(x,z,.22+rand()*.56);}
 for(let i=0;i<75;i++){const x=(rand()-.5)*135,z=(rand()-.5)*135;if(!inDistrict(x,z)&&!onRoad(x,z)){const r=.23+rand()*.65;oval(x,terrainHeight(x,z)+r*.26,z,r,r*.44,r*.72,'stone');if(r>.61)block(x,z,r,r*.72);}}
 const puddleMat=M(0x273b3b,{roughness:.16,metalness:.70,transparent:true,opacity:.79});for(let i=0;i<38;i++){const x=(rand()-.5)*112,z=(rand()-.5)*112;if(!inDistrict(x,z)&&onRoad(x,z))oval(x,terrainHeight(x,z)+.019,z,.5+rand()*1.45,.012,.22+rand()*.8,puddleMat);}
 // Weathered distant pylons frame the horizon. Lines are noninteractive scenery.
 for(const [x,z] of [[-62,3],[62,0],[-60,-49],[60,-51]]){for(const d of [-1,1])box(x+d*1.5,4.6,z,.11,9.3,.16,'rust',{ry:.15*d});box(x,9.2,z,4.6,.14,.21,'steel');box(x,6.9,z,3.1,.14,.19,'rust');for(let i=1;i<5;i++)box(x,1.5*i,z,2.7-i*.23,.11,.17,'rust',{ry:(i%2?.2:-.2)});}
 // Fictional field indicators pulse, without real-world weapon/device simulation.
 const fieldModels=[];for(const f of FIELDS){const g=new T.Group();scene.add(g);g.position.set(f.x,terrainHeight(f.x,f.z)+.025,f.z);const m=new T.MeshBasicMaterial({color:0x63c6bb,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});const ring=new T.Mesh(new T.RingGeometry(f.r*.87,f.r*.90,64),m);ring.rotation.x=-Math.PI/2;g.add(ring);const inner=new T.Mesh(new T.TorusGeometry(f.r*.19,.027,6,36),m);inner.rotation.x=Math.PI/2;inner.position.y=.24;g.add(inner);fieldModels.push({f,g,m,inner});}
 const roaming=[];for(let i=0;i<2;i++){const g=new T.Group();scene.add(g);const orb=part(g,new T.IcosahedronGeometry(.23,1),mat.cyan,0,.85,0,1,1,1);const ring=part(g,new T.TorusGeometry(.65,.015,8,40),mat.cyan,0,.07,0,1,1,1,Math.PI/2);roaming.push({g,orb,ring});}
 // Upload static geometry in batches. This keeps the open world responsive without lowering material detail.
 for(const a of batches.values()){const mesh=new T.InstancedMesh(a.geo,a.mat,a.matrix.length);a.matrix.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();scene.add(mesh);}
 function isOpen(x,z){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<64.7&&Math.abs(z)<64.7&&!blocks.some(([a,b,s,d])=>Math.abs(x-a)<s&&Math.abs(z-b)<d);}
 function resize(){const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);resize();renderer.shadowMap.needsUpdate=true;
 let lastLights=-10;
 function draw(p,s,time=s.time){
  const t=Number.isFinite(time)?time:0;clock.value=t;const h=terrainHeight(p.x,p.z);camera.position.set(p.x,h+1.66+(p.bob||0),p.z);sky.position.copy(camera.position);camera.rotation.order='YXZ';camera.rotation.set(p.pitch||0,p.yaw||0,0);
  if(t-lastLights>.3||t<lastLights){lastLights=t;const selected=lightSpecs.map(l=>({l,d:Math.hypot(l.x-p.x,l.z-p.z)})).sort((a,b)=>a.d-b.d).slice(0,4);for(let i=0;i<4;i++){let l=lightPool[i],q=selected[i];if(!q||q.d>q.l.dist*1.45){l.intensity=0;continue;}l.position.set(q.l.x,q.l.y,q.l.z);l.color.set(q.l.color);l.intensity=q.l.intensity*Math.max(.2,1-(q.d/q.l.dist)*.25);l.distance=q.l.dist;}}
  for(const {g,body,arms,ry,x,z,idx} of npcModels.values()){if(Math.hypot(x-p.x,z-p.z)>32)continue;body.position.y=.95+.012*Math.sin(t*1.6+idx);arms.forEach((a,i)=>a.rotation.x=.05*Math.sin(t*1.3+idx+i));if(Math.hypot(x-p.x,z-p.z)<4){const target=Math.atan2(p.x-x,p.z-z);g.rotation.y+=Math.atan2(Math.sin(target-g.rotation.y),Math.cos(target-g.rotation.y))*.055;}else g.rotation.y+=Math.atan2(Math.sin(ry-g.rotation.y),Math.cos(ry-g.rotation.y))*.022;}
  for(const fn of animations)fn(t,s,p);
  for(const {f,g,m,inner} of fieldModels){const ph=phase(t,f.period);m.color.set(ph.stable?0x55c5ae:0xe9a260);m.opacity=ph.stable?.13:.40;inner.rotation.z=t*.24;g.scale.setScalar(1+.025*Math.sin(t*2));}
  const ro=roamersAt(t);roaming.forEach(({g,orb,ring},i)=>{const q=ro[i];g.position.set(q.x,terrainHeight(q.x,q.z),q.z);orb.rotation.y=t*.6+i;orb.position.y=.85+.12*Math.sin(t*2+i);ring.rotation.z=t*.25;});
  renderer.render(scene,camera);
 }
 function setQuality(q){renderer.setPixelRatio(q==='cinema'?Math.min(1.45,devicePixelRatio||1):Math.min(.78,devicePixelRatio||1));renderer.shadowMap.enabled=q==='cinema';renderer.shadowMap.needsUpdate=true;resize();}
 return {scene,camera,renderer,isOpen,draw,resize,setQuality,blocks,modelIds:[...models.keys()]};
}
