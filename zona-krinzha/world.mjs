import * as T from 'three';
import {DISTRICTS,SPOTS,FIELDS,visibleSpot,phase,roamersAt,anthillActors} from './story.mjs';
import {WORLD_LIMIT,OFFSETS,worldPoint,TRACKS,trackDistance,LANDMARKS} from './layout.mjs';
import {createPerson} from './npc-art.mjs';
import {makePatrols,patrolPose,patrolTime,patrolSector,separatePatrolPoses} from './patrol.mjs';
import {buildWest} from './district-west.mjs';
import {buildNorth} from './district-north.mjs';
const TAU=Math.PI*2;
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};
export function terrainHeight(x,z){
 let d=99;for(const q of DISTRICTS){const [a,b,c,e]=q.b;d=Math.min(d,Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-e)));}
 const road=trackDistance(x,z);
 const amplitude=smooth(2,9,d)*smooth(.6,5.5,road);
 // Facilities stay level, while forest floors and the far ridge roll naturally.
 return amplitude*(.90*Math.sin(x*.095+z*.083)+.58*Math.cos(z*.12-x*.043)+.29*Math.sin(x*.32+z*.24)+.17*Math.cos(x*.61-z*.29))+smooth(100,115,Math.max(Math.abs(x),Math.abs(z)))*2.6;
}
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.45,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,180);scene.fog=new T.FogExp2(0x89958d,.013);scene.background=new T.Color(0x89958d);
 const clock={value:0};
 const sky=new T.Mesh(new T.SphereGeometry(105,48,30),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uTime:clock},vertexShader:'varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 vRay;uniform float uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(71.3,247.9)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(vRay);float h=max(d.y,0.);vec2 p=2.3*d.xz/(h+.14)+vec2(.4,.1)+uTime*.004;float n=0.,a=.53;
 for(int i=0;i<6;i++){n+=a*noise(p);p=p*2.08+17.;a*=.5;}
 float r=distance(d,normalize(vec3(-.57,.23,-.76)));
 float cloud=smoothstep(.35,.76,n);float sunGlow=exp(-r*3.4);vec3 c=mix(vec3(.82,.74,.58),vec3(.19,.34,.43),smoothstep(.0,.74,h));
 c=mix(c,vec3(.20,.235,.25)+vec3(.33,.25,.13)*sunGlow,smoothstep(.35,.78,n)*.92);
 c+=vec3(.88,.64,.34)*(.16/(r+.05)+2.4*(1.-smoothstep(.016,.036,r)))*(1.-.82*cloud);
 c=mix(vec3(.35,.43,.40),c,smoothstep(-.07,.15,d.y));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 sky.frustumCulled=false;scene.add(sky);
 const hemi=new T.HemisphereLight(0xc8d7e3,0x9b8064,1.88);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffe6be,2.85);sun.position.set(-38,49,-29);sun.target.position.set(0,0,0);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:130});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00016;scene.add(sun,sun.target);
 const fill=new T.DirectionalLight(0xa6c3dc,.82);fill.position.set(30,22,42);scene.add(fill);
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
   if(typ==='asphalt'){val=(a-.5)*32+(b-.5)*24+(c-.5)*20+(d-.5)*23+(f-.5)*19;r=.86-.35*Math.max(0,a-.48);if(f>.975)val+=34;}
   if(typ==='mud'){val*=.68;h+=(a-.5)*.24;r=.91;if(a*b>.40)val-=16;}
   if(typ==='bark'){val=(a-.5)*26+(b-.5)*20+(c-.5)*16+14*Math.sin(x*.59+8*a+Math.sin(y*.04)*2);h=.5+Math.sin(x*.72+5*b)*.15+(c-.5)*.2;r=.91;}
   if(typ==='track'){val=(a-.5)*35+(b-.5)*26+(d-.5)*24+(f-.5)*15;h=.5+(c-.5)*.24+(d-.5)*.4;r=.91;}
   if(typ==='concrete'){val*=.56;h+=c>.82?-.18:0;val+=c>.82?-22:0;val-=b<.22?17:0;val-=Math.max(0,Math.sin(x*.12+a*6)*b-.45)*45;}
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
   for(let i=0;i<(typ==='concrete'?13:27);i++){let x=rand()*n,y=rand()*n;const points=[[x,y]],angle=rand()*TAU;for(let j=0;j<5;j++){x+=Math.cos(angle+(rand()-.5)*1.6)*(10+rand()*22);y+=Math.sin(angle+(rand()-.5)*1.6)*(10+rand()*22);points.push([x,y]);}
    for(const [k,col] of [[0,'#38352c48'],[1,'#35352f69']]){let c=cts[k];c.strokeStyle=col;c.lineWidth=.45+rand()*.8;c.beginPath();points.forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.stroke();}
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
  rust:P('#624331','rust',1.25,.04,.32),metal:P('#687368','panel',1.1,.035,.28),
  steel:P('#a2a19a','panel',1.0,.03,.35),wood:P('#625341','mud',.8,.045),
  asphalt:P('#454a46','asphalt',2.2,.055),track:P('#716953','track',2.2,.05),bark:P('#665c46','bark',.8,.07),birch:P('#a79a7f','bark',.5,.04),tile:P('#737c74','concrete',1.25,.04),glass:M(0x384f54,{metalness:.65,roughness:.17}),
  green:P('#445b4b','panel',1.8,.04,.22),fabric:P('#696954','cloth',.5,.016),
  stone:P('#77746a','concrete',1.1,.07),sand:P('#64624a','mud',2.2,.065),brick:P('#8d6652','concrete',.8,.035),
  black:M(0x1e2524,{roughness:.65}),amber:M(0xe4b15d,{emissive:0xd08b37,emissiveIntensity:.75}),
  cyan:M(0x81d1cb,{emissive:0x50c9ba,emissiveIntensity:2.1}),red:M(0xe57651,{emissive:0xcf4025,emissiveIntensity:1.55}),moss:M(0x566348,{roughness:1})
 };
 const skin=M(0xab8867,{roughness:.8}),coatDark=M(0x343f35),coatLight=M(0x88816a),rubber=P('#302f2a','rubber',.64,.045),warm=M(0xdac99b,{emissive:0xd99c46,emissiveIntensity:2.4}),leaf=M(0x606f47),dry=M(0x818052);
 const material=k=>typeof k==='string'?(mat[k]||mat.concrete):k;
 const boxGeo=new T.BoxGeometry(1,1,1),ballGeo=new T.SphereGeometry(1,15,12),coneGeo=new T.ConeGeometry(1,1,5),cylGeos=new Map(),batches=new Map(),dummy=new T.Object3D();
 const blocks=[],npcWater=[],models=new Map(),animations=[],lightSpecs=[],lightPool=[];
 function batch(geo,k,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const m=material(k);if(!m)return;const tile=geo===boxGeo?64:48,key=geo.uuid+m.uuid+':'+Math.floor(x/tile)+':'+Math.floor(z/tile);let a=batches.get(key);if(!a){a={geo,mat:m,matrix:[]};batches.set(key,a);}
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();a.matrix.push(dummy.matrix.clone());
 }
 function block(x,z,sx,sz){blocks.push([x,z,sx/2+.34,sz/2+.34]);}
 function avoidWater(x,z,rx,rz){npcWater.push([x,z,rx,rz]);}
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
 const people=[];
 // Reserve each original scene/model slot immediately, but sculpt its deterministic
 // person only on the first frame when the original visibility predicate is true.
 // Keep the caller-owned group: transfer the exact authored child hierarchy and scale.
 function lazyPerson(id,variant,seed){
  const g=new T.Group();g.name='person:'+id;scene.add(g);
  return {id,g,variant,seed,person:null};
 }
 function realizePerson(item){
  if(item.person)return item.person;
  const person=createPerson(T,{variant:item.variant,id:item.id,mat,seed:item.seed});
  item.g.scale.copy(person.group.scale);item.g.add(...person.group.children.slice());
  person.group=item.g;item.person=person;return person;
 }
 function npc(id,x,z,variant='worker',ry=0){
  const t=terrainHeight(x,z),roles={guide:'scout',post:'medic',courier:'courier',zed:'guard',operator:'scientist',clockkeeper:'guard',cloakDesk:'scientist',council:'scientist',survivor:'medic',archivist:'scientist'};
  const item=lazyPerson(id,roles[id]||variant,9341+Object.keys(SPOTS).indexOf(id)*19);
  item.g.position.set(x,t,z);item.g.rotation.y=ry;Object.assign(item,{ry,x,z});
  people.push(item);models.set(id,item.g);
 }
 function prop(id,x,z,kind='generic'){
  const g=new T.Group();scene.add(g);g.position.set(x,terrainHeight(x,z),z);
  const payload=new T.Group();g.add(payload);const k=kind==='spark'?'artifact':kind,ground=['firstSignal','forestClue'].includes(id),notes=['film','note','badge'].includes(k);
  let base=ground?.08:.72;
  if(notes){
   if(!ground){part(g,boxGeo,mat.wood,0,.32,0,.68,.64,.51);for(const d of [-1,1])part(g,boxGeo,mat.rust,d*.28,.34,0,.065,.69,.54);}
   if(k==='film'){
    part(payload,boxGeo,mat.black,0,.015,0,.38,.04,.26,0,.15,0);for(let i=0;i<5;i++){part(payload,boxGeo,mat.steel,-.143+i*.073,.04,0,.048,.009,.17,0,.15,0);}
    part(payload,boxGeo,mat.amber,0,.04,-.085,.27,.005,.025,0,.15,0);
   }else{
    const paper=M(0xc1aa83,{roughness:.96});const nc= k==='badge'?mat.steel:paper;
    part(payload,boxGeo,nc,0,0,0,.31,.017,.23,0,.22,0);for(let i=0;i<4;i++)part(payload,boxGeo,mat.black,-.01,.012,-.06+i*.038,.20-i*.022,.003,.008,0,.22,0);
    if(k==='badge')part(payload,boxGeo,mat.amber,0,.015,-.09,.24,.005,.036,0,.22,0);else part(payload,boxGeo,paper,.115,.008,.072,.10,.01,.09,0,.22,.19);
   }
  }else if(k==='case'){part(g,boxGeo,mat.wood,0,.32,0,.71,.64,.57);part(payload,boxGeo,mat.rust,0,0,0,.52,.25,.34);part(payload,boxGeo,mat.steel,0,.14,0,.18,.05,.07);for(const d of [-1,1]){part(payload,boxGeo,mat.steel,d*.19,.01,.18,.045,.30,.03);part(payload,boxGeo,mat.black,d*.21,.02,-.18,.06,.12,.02);}}
  else if(k==='terminal'||k==='button'){base=.8;part(payload,boxGeo,mat.green,0,-.28,0,.55,.68,.44);part(payload,boxGeo,mat.black,0,.1,0,.56,.14,.47,0,0,.06);part(payload,ballGeo,k==='button'?mat.red:mat.amber,0,.2,0,.10,.043,.10);for(const d of [-1,1])part(payload,boxGeo,mat.steel,d*.18,.12,.12,.055,.03,.075);}
  else if(k==='shield'){part(g,boxGeo,mat.wood,0,.33,0,.65,.66,.49);part(payload,boxGeo,mat.fabric,0,0,0,.46,.075,.34);part(payload,boxGeo,mat.rust,0,.058,0,.24,.038,.18);for(const d of [-1,1])part(payload,boxGeo,mat.black,d*.17,.05,0,.055,.045,.30);}
  else if(k==='bike'||k==='pizza'){part(g,boxGeo,mat.wood,0,.33,0,.67,.66,.55);part(payload,boxGeo,mat.wood,0,0,0,.40,.05,.38);part(payload,ballGeo,mat.amber,0,.04,0,.16,.022,.16);}
  else {
   const col=k==='nut'?mat.steel:k==='clock'?mat.amber:mat.cyan;
   // Artefacts sit on a natural black rock; narrow fractured crystal vein, not UI beacon.
   base=.46;part(g,new T.DodecahedronGeometry(.39,1),mat.stone,0,.22,0,1.16,.65,.91,-.14,.2,.3);
   const geo=new T.IcosahedronGeometry(.13,1);for(let i=0;i<4;i++){const a=i*1.61;part(payload,geo,i%2?col:mat.rust,.11*Math.cos(a),.04+i*.026,.10*Math.sin(a),.69,.75+i*.14,.55,.3,a,.48);}
  }
  payload.position.y=base;models.set(id,g);
  animations.push((t,s)=>{g.visible=visibleSpot(s,id);if(id==='firstSignal'&&t<=3.1){payload.position.set(.9*Math.max(0,1-t/2.5),base+.05*Math.sin(t*5)*Math.max(0,1-t/3),-.4*Math.max(0,1-t/2.5));payload.rotation.y=.6*Math.max(0,1-t/3);}else{payload.position.set(0,base,0);payload.rotation.y=0;} });
 }
 const scopes=new Map();
 function scope(id){if(scopes.has(id))return scopes.get(id);const [dx,dz]=OFFSETS[id]||[0,0],group=new T.Group();group.position.set(dx,0,dz);scene.add(group);
  const out={THREE:T,scene:group,mat,
   box:(x,y,z,...a)=>box(x+dx,y,z+dz,...a),cyl:(x,y,z,...a)=>cyl(x+dx,y,z+dz,...a),block:(x,z,...a)=>block(x+dx,z+dz,...a),
   sign:(v,x,y,z,...a)=>sign(v,x+dx,y,z+dz,...a),light:(x,y,z,...a)=>light(x+dx,y,z+dz,...a),
   npc:(v,x,z,...a)=>npc(v,x+dx,z+dz,...a),prop:(v,x,z,...a)=>prop(v,x+dx,z+dz,...a),avoidWater:(x,z,rx,rz)=>avoidWater(x+dx,z+dz,rx,rz),tree:(x,z,h)=>tree(x+dx,z+dz,h),verge:(x,z,h)=>verge(x+dx,z+dz,h),anim};scopes.set(id,out);return out;
 }
 const w={THREE:T,scene,mat,box,cyl,block,sign,light,npc,prop,anim,scope};
 // Uneven ground outside building footprints; every district shares one continuous ground/camera.
 const terrain=new T.PlaneGeometry(230,230,184,184);terrain.rotateX(-Math.PI/2);const vp=terrain.attributes.position;
 for(let i=0;i<vp.count;i++)vp.setY(i,terrainHeight(vp.getX(i),vp.getZ(i))-.032);vp.needsUpdate=true;terrain.computeVertexNormals();
 const oldEarthShader=mat.sand.onBeforeCompile;mat.sand.onBeforeCompile=shader=>{oldEarthShader(shader);shader.fragmentShader=shader.fragmentShader.replace('diffuseColor*=surfaceTex(map);','diffuseColor*=surfaceTex(map); vec2 loc=vSurfacePosition.xz; float mossField=smoothstep(.03,.89,.52+.24*sin(loc.x*.19+sin(loc.y*.31))+.23*cos(loc.y*.23-loc.x*.08)+.12*sin(loc.x*.7+loc.y*.65)); diffuseColor.rgb*=mix(vec3(1.02,.92,.78),vec3(.69,1.03,.69),mossField);');};mat.sand.customProgramCacheKey=()=> 'zona-ground-v4';
 const earth=new T.Mesh(terrain,mat.sand);earth.receiveShadow=true;scene.add(earth);
 const origTrackShader=mat.track.onBeforeCompile;mat.track.onBeforeCompile=shader=>{origTrackShader(shader);shader.fragmentShader=shader.fragmentShader.replace('diffuseColor*=surfaceTex(map);','diffuseColor*=surfaceTex(map); float u_edge=abs(vMapUv.x-.5)*2.; float jitter=.11*sin(vSurfacePosition.x*13.8+vSurfacePosition.z*9.2)+.09*sin(vSurfacePosition.z*27.3); if(u_edge+jitter>.97) discard; diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.85,.58),smoothstep(.72,1.0,u_edge));');};mat.track.customProgramCacheKey=()=> 'zona-track-v4';
 function trail(route){
  const {points,width,kind}=route,path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
  const len=path.getLength(),n=Math.ceil(len/.8),verts=[],idx=[],uv=[];
  for(let i=0;i<=n;i++){const f=i/n,p=path.getPointAt(f),t=path.getTangentAt(f),nx=-t.z,nz=t.x,wide=width*(.87+.13*Math.cos(f*12+points[0][0])+.055*Math.sin(f*len*.8)+.035*Math.sin(f*len*2.7));for(const q of [-1,1]){const x=p.x+nx*q*wide/2,z=p.z+nz*q*wide/2;verts.push(x,terrainHeight(x,z)+.021+(kind==='asphalt'?.009:0),z);uv.push((q+1)/2,f*len/width);}}
  for(let i=0;i<n;i++){let a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const m=new T.Mesh(geo,material(kind));m.receiveShadow=true;m.material.side=T.DoubleSide;scene.add(m);
 }
 for(const r of TRACKS)trail(r);
 // Broken road paint only on the inhabited checkpoint, no yellow motorway through woodland.
 for(let z=96;z>=64;z-=4.2)if(Math.round(z)%3!==0)box(0,terrainHeight(0,z)+.037,z,.12,.012,1.15,'concreteDark');
 // Perimeter-9: a localized, layered checkpoint at the south of the expanded world.
 function buildPerimeter(){const {box,cyl,block,sign,light,npc,prop,anim,scene}=scope('perimeter');const height=(x,z)=>terrainHeight(x,z+OFFSETS.perimeter[1]);
 function column(x,z,h=5){box(x,h/2,z,.30,h,.31,'rust',{solid:true});box(x,.35,z,.70,.70,.70,'concreteDark');}
 function gantry(x,z,width,label){for(const k of [-1,1])column(x+k*width/2,z,4.6);box(x,4.32,z,width+.28,.5,.5,'green');for(let i=-Math.floor(width/2)+1;i<width/2;i++)box(x+i,4.17,z+.27,.45,.12,.04,i%2?'amber':'black');sign(label,x,4.88,z+.12,width*.8,.58);}
 function fence(x1,z1,x2,z2){const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),n=Math.ceil(len/2.1),ang=Math.atan2(dx,dz);
  for(let i=0;i<=n;i++){const f=i/n,x=x1+dx*f,z=z1+dz*f,y=height(x,z);box(x,y+1.15,z,.14,2.3,.14,'rust',{solid:true});box(x,y+.13,z,.44,.28,.44,'concreteDark');}
  for(let i=0;i<n;i++){const f=(i+.5)/n,x=x1+dx*f,z=z1+dz*f,y=height(x,z),l=len/n;for(const h of [.65,1.32,2.1])box(x,y+h,z,.047,.048,l,'rust',{ry:ang});for(let j=0;j<7;j++){const v=(-.5+(j+.5)/7)*l;box(x+Math.sin(ang)*v,y+1.28,z+Math.cos(ang)*v,.035,1.64,.035,'metal');}if(Math.abs(dx)>Math.abs(dz))block(x,z,l,.12);else block(x,z,.12,l);}
 }
 function shelter(x,z,wid=4,dep=3.8){for(const a of [-1,1])for(const b of [-1,1])column(x+a*wid/2,z+b*dep/2,2.7);box(x,2.82,z,wid+.44,.25,dep+.34,'green');for(let j=-1;j<2;j++)box(x,2.62,z+j*1.2,wid,.22,.08,'rust');box(x,1.1,z-dep/2,wid,2.2,.18,'green',{solid:true});box(x,.055,z,wid+.38,.12,dep+.2,'concreteDark');}
 function bench(x,z,len=1.7){box(x,.56,z,len,.12,.43,'wood');for(const d of [-1,1])box(x+d*len*.38,.27,z,.1,.54,.37,'rust');}
 function tower(x,z){for(const a of [-1,1])for(const b of [-1,1]){column(x+a*1.55,z+b*1.55,7.2);box(x+a*1.55,3.4,z,.12,.16,3.9,'rust',{ry:.2*b});}box(x,5.8,z,3.75,.28,3.65,'steel');box(x,6.52,z-1.6,3.6,1.22,.16,'green');box(x-1.62,6.61,z,.16,1.42,3.60,'green');box(x+1.62,6.61,z,.16,1.42,3.60,'green');box(x,7.3,z,3.9,.25,4.0,'rust');for(let y=.4;y<5.8;y+=.35)box(x+1.8,y,z+1.7,.7,.075,.08,'steel');sign('09',x,6.64,z+1.82,1.05,.52);}
 function crate(x,z,sx=1.2,sz=.9,h=.8){box(x,h/2,z,sx,h,sz,'wood',{solid:true});for(const q of [-1,1])box(x+q*sx*.39,h/2,z,.11,h+.03,sz+.03,'rust');}
 fence(-16,62,-4,62);fence(4,62,16,62);fence(-16,62,-16,46);fence(16,62,16,46);
 gantry(0,29,6.8,'ПЕРИМЕТР-9 • ДОРОГИ ОТКРЫТЫ');
 tower(-14.2,40.8);tower(15.1,39.2);shelter(-7.3,51,4.8,4.8);shelter(7.5,45.3,4.2,3.6);
 for(const d of [-1,1]){fence(d*16,38,d*16,30);box(d*13.8,.6,32,1.3,1.2,1.0,'concrete',{solid:true});}
 bench(-7.3,48.5,2.2);bench(6.8,47.5);crate(8.7,46.2);crate(-9,52.8,1.35,1.06,1.15);
 // PAZ-672M: recognisable rounded Soviet district bus in compact
 // existing footprint, faded ivory upper body / rust-red lower band.
 // All parts are original primitive geometry, no downloaded artwork.
 const vx=12.4,vz=57.6;block(vx,vz,2.1,5.3);
 const faded=(col)=>{const m=mat.steel.clone();m.color.set(col);m.onBeforeCompile=mat.steel.onBeforeCompile;m.customProgramCacheKey=mat.steel.customProgramCacheKey;return m;};
 const cream=faded(0xe4d5a5),brickRed=faded(0xaa5e4d),rim=M(0xb2ac91,{roughness:.45,metalness:.5}),lamp=M(0xcecbaa,{roughness:.32,metalness:.3}),tail=M(0x7d3529,{roughness:.51}),turn=M(0xad773d,{roughness:.5});
 const busB=(x,y,z,sx,sy,sz,k,opts)=>box(vx+x,y,vz+z,sx,sy,sz,k,opts),busC=(x,y,z,rt,rb,h,k,opts)=>cyl(vx+x,y,vz+z,rt,rb,h,k,opts);
 function busShell(rows,k){
  const p=[],uv=[],idx=[];
  for(const [z,r,y0,y1,c] of rows){for(const [x,y] of [[-r+c,y0],[r-c,y0],[r,y0+c],[r,y1-c],[r-c,y1],[-r+c,y1],[-r,y1-c],[-r,y0+c]]){p.push(x,y,z);uv.push(x,y);}}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8;idx.push(a,b,a+8,b,b+8,a+8);}
  const e=(rows.length-1)*8;for(let i=1;i<7;i++)idx.push(0,i+1,i,e,e+i,e+i+1);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();batch(geo,k,vx+OFFSETS.perimeter[0],0,vz+OFFSETS.perimeter[1],1,1,1);
 }
 busB(0,.47,0,1.63,.24,4.8,'black');
 busShell([[-2.56,.84,.54,1.30,.13],[-2.31,.99,.54,1.32,.11],[2.25,.99,.54,1.32,.11],[2.57,.85,.54,1.27,.15]],cream);
 busShell([[-2.53,.85,1.2,2.21,.17],[-2.26,.99,1.21,2.48,.22],[2.22,.99,1.21,2.48,.22],[2.53,.85,1.22,2.23,.17]],cream);
 for(const d of [-1,1]){
   // narrow painted strip and ribbed skirting, windows in rubber frames
   busB(d*1.002,1.05,0,.047,.30,4.57,brickRed);busB(d*1.007,.82,0,.045,.055,4.52,'rust');busB(d*1.0,1.35,0,.043,.045,4.5,rim);
   for(let i=0;i<5;i++){
    const zz=-1.85+i*.88;
    busB(d*1.004,1.84,zz,.051,.63,.77,'black');busB(d*1.034,1.84,zz,.012,.54,.67,i===1&&d<0?'black':'glass');busB(d*1.043,1.84,zz+.31,.024,.57,.037,rim);busB(d*1.043,1.98,zz,.022,.026,.66,'black');
   }
   for(const zz of [-1.48,1.41]){
    busC(d*.84,.425,zz,.416,.416,.26,'black',{rz:Math.PI/2});busC(d*.985,.425,zz,.282,.282,.046,rim,{rz:Math.PI/2});busC(d*1.012,.425,zz,.125,.125,.06,'rust',{rz:Math.PI/2});
    for(let i=0;i<6;i++){const a=i*TAU/6;busC(d*1.017,.425+.19*Math.cos(a),zz+.19*Math.sin(a),.045,.045,.022,'black',{rz:Math.PI/2});}
   }
   // Doors on the passenger/right side: four narrow glazed leaves.
   if(d===1)for(const center of [-1.97,1.87])for(let i=0;i<4;i++){
    const z=center+(i-1.5)*.178;
    busB(1.05,1.37,z,.028,1.45,.16,'black');
    busB(1.068,1.77,z,.018,.61,.124,'glass');busB(1.068,.92,z,.019,.50,.124,cream);
   }
   for(let i=0;i<8;i++){const zz=-2.2+i*.59;busB(d*.984,.61+(i%2)*.025,zz,.028,.075,.23,'rust',{ry:.02*i});}
   busB(d*.67,.62,-2.575,.15,.26,.046,tail);busB(d*.67,.83,-2.566,.15,.09,.04,turn);
 }
 // Cab's two tall windscreen panes, grille, circular headlights and sign.
 busB(0,1.80,2.545,1.51,.76,.045,'black');busB(0,1.80,2.61,.045,.73,.027,rim);
 for(const d of [-1,1]){
  busB(d*.385,1.80,2.575,.71,.67,.028,'glass');busB(d*.59,1.59,2.606,.35,.025,.024,'black',{ry:.025});
  busC(d*.61,.96,2.58,.15,.15,.065,'black',{rx:Math.PI/2});busC(d*.61,.96,2.62,.132,.132,.039,rim,{rx:Math.PI/2});busC(d*.61,.96,2.645,.109,.109,.025,lamp,{rx:Math.PI/2});
  busB(d*.78,1.22,2.55,.19,.12,.052,turn);
  busB(d*.94,1.69,2.40,.10,.20,.12,'black');
 }
 busB(0,1.02,2.585,.86,.37,.058,'black');for(let i=0;i<7;i++)busB(0,.875+i*.045,2.623,.77,.019,.019,rim);
 busB(0,.54,2.595,1.84,.12,.10,'rust');busB(0,.56,-2.595,1.82,.12,.10,'rust');busB(0,.49,2.65,.43,.10,.019,'black');
 busB(0,2.12,2.531,.91,.16,.045,'black');
 // Rear split glass and modest roof hatches.
 busB(0,1.84,-2.535,1.45,.63,.05,'black');busB(-.36,1.84,-2.57,.61,.54,.024,'glass');busB(.36,1.84,-2.57,.61,.54,.024,'black');
 for(const zz of [-1.19,.88]){busB(0,2.50,zz,.82,.075,.62,'rust');busB(0,2.55,zz,.69,.035,.49,cream);}
 // Actual dead end with concrete and rail blocking old road, and hand-lettered clue.
 fence(-15,31,-9,31);box(-12.2,.8,31.8,3.8,1.6,.65,'concreteDark',{solid:true});sign('КПП ЗАКРЫТ • ОБХОД',-11.2,2.28,32.2,3.4,.46);
 box(10.3,1.05,37.7,1.9,2.1,1.0,'concrete',{solid:true,ry:.2});box(11.9,.63,38.8,1.6,1.26,1.4,'rust',{solid:true,ry:-.16});sign('ВЫШКА 09',10.4,2.42,38.4,1.8,.40);
 // Camp fire is visual only, no audio. Animated embers with warm light.
 const fire=new T.Group();scene.add(fire);fire.position.set(-5.65,0,48.0);for(let i=0;i<9;i++){const a=i*TAU/9;part(fire,ballGeo,mat.stone,Math.cos(a)*.55,.09,Math.sin(a)*.55,.20,.10,.18);}
 for(let i=0;i<5;i++){const m=part(fire,coneGeo,i%2?mat.amber:mat.red,(rand()-.5)*.24,.34+rand()*.08,(rand()-.5)*.24,.15,.58,.15,0,rand()*TAU,0);anim(t=>{m.scale.y=.48+.22*Math.sin(t*4.9+i);m.rotation.z=.14*Math.sin(t*6+i);});}
 light(-5.65,.72,48,0xffa456,3.1,8);light(6.25,2.45,44.1,0xffdd9b,2.6,11);
 npc('guide',-4,49,'scout',.4);npc('post',6,43,'medic',-.2);prop('flash',8,38,'artifact');prop('deadPost',-11,34,'note');
 // A visibly broken lamp and paper slide give the opening scene an event, not merely a line of text.
 prop('firstSignal',1.25,52.7,'note');
 box(3.35,1.7,52.8,.10,3.4,.11,'rust',{solid:true});box(3.07,3.40,52.8,.7,.13,.28,'rust');
 const flick=new T.Mesh(new T.SphereGeometry(.13,12,10),new T.MeshStandardMaterial({color:0xe9c296,emissive:0xff9b54,emissiveIntensity:2}));flick.position.set(2.85,3.34,52.8);scene.add(flick);
 const gl=new T.PointLight(0xffa969,0,7,2);gl.position.set(2.85,3.25,52.8);scene.add(gl);
 anim((t,s)=>{const a=t<6&&t>1.3&&!s.flags.firstSignal?Math.max(.05,Math.sin(t*14)*.9+.3):.18;flick.material.emissiveIntensity=a*3.8;gl.intensity=a*2;});
 // Barricade wall panels, rivets, corrugated roofs, windows and a distinctive weathered tower.
 for(const [x,z,len] of [[-7.3,51,4.8],[7.5,45.3,4.2]]){
  for(let i=-Math.floor(len*4);i<=Math.floor(len*4);i++)box(x+i*.12,2.98,z,.045,.10,z===51?5.3:4.15,'metal');
  for(let i=0;i<6;i++)box(x-1.6+i*.64,.22,z-2.27,.018,.011,.99,'rust');
 }
 for(const dz of [-1,1]){box(-14.2,6.65,40.8+dz*1.75,2.7,.76,.045,'glass');for(let i=-1;i<=1;i++)box(-14.2+i*.9,6.65,40.8+dz*1.79,.075,.82,.055,'rust');}
 // Ash, abandoned supplies and photographs make the camp inhabited at human scale.
 for(let i=0;i<4;i++){box(-7.9+i*.21,.69,48.5,.16,.07,.22,i%2?'wood':'fabric');}
 for(let i=0;i<5;i++){cyl(-6.8+i*.19,.66,48.25,.045,.04,.055,'steel');}
 }
 buildPerimeter();
 prop('fieldCache',8,27,'note');prop('deadRoad',-24,24,'note');prop('forestClue',-25,44,'note');prop('warehouseClue',31,33,'note');
 for(let i=0;i<4;i++)box(-24+Math.sin(i)*1.2,terrainHeight(-24,22)+.52,21.6+Math.cos(i)*.45,1.4,.98,.85,'concreteDark',{solid:true,ry:.2*i});
 sign('СТАРАЯ ВЕТКА • ТУПИК',-24,terrainHeight(-24,23)+2.1,22.7,3.0,.44);
 // Signposts and road junctions, deliberately indicate locations not safe routes.
 function roadSign(x,z,text,angle=0){const y=terrainHeight(x,z);box(x,y+1.35,z,.13,2.7,.13,'rust');sign(text,x,y+2.5,z+.1,2.8,.48,angle);box(x,y+.12,z,.42,.24,.42,'concreteDark');}
 roadSign(-6,53,'← МУРАВЕЙНИК');roadSign(5,35,'АВТОПАРК →');roadSign(-41,-40,'← ЗЕД ЖИВ');roadSign(42,-43,'НЕТ ВРЕМЕНИ →');roadSign(3,5,'НАКИДКА / Х-9');roadSign(3,-66,'ЛАБОРАТОРИЯ Х-9');

 const anth=scope('anthill');
 anth.npc('survivor',-32.4,39.3,'medic',-.3);anth.npc('archivist',-43.0,28.7,'scientist',.9);
 const camp=new T.Group();anth.scene.add(camp);camp.position.set(-31.8,0,39.8);
 for(let i=0;i<7;i++){const a=i*TAU/7;part(camp,ballGeo,mat.stone,.32*Math.cos(a),.07,.32*Math.sin(a),.13,.09,.13);}
 part(camp,boxGeo,mat.rust,0,.09,0,.42,.10,.23,0,.2,0);
 const flame=part(camp,coneGeo,mat.amber,0,.26,0,.10,.35,.10);part(camp,boxGeo,mat.wood,-.6,.24,.9,.70,.48,.42);part(camp,boxGeo,mat.fabric,-.6,.51,.9,.46,.11,.29);
 const crew=anthillActors({time:0,routes:{},anthillAt:null}).map(a=>lazyPerson(a.id,a.variant,829390+a.id.charCodeAt(3)));
 anim((t,s,p)=>{const ready=s.routes.anthill==='people'&&s.time-(s.anthillAt??s.time)>=14;camp.visible=ready;flame.scale.y=.35+.13*Math.sin(t*5);const poses=anthillActors(s,s.time);crew.forEach((v,i)=>{const a=poses[i],g=v.g,age=s.time-(s.anthillAt??s.time),route=patrols.get(v.id);
  // Preserve the scripted evacuation from the halls before allowing the
  // two non-interactive crew members to take their own walks from camp.
  const pose=ready&&age>=45&&route?(walkingPoses(s).get(v.id)||a):a;
  g.position.set(pose.x,terrainHeight(pose.x,pose.z),pose.z);g.rotation.y+=Math.atan2(Math.sin(pose.yaw-g.rotation.y),Math.cos(pose.yaw-g.rotation.y))*.18;
  g.visible=a.visible&&Math.hypot(pose.x-p.x,pose.z-p.z)<62;
  if(g.visible)realizePerson(v).animate(t,{moving:pose.moving,speed:pose.speed??(pose.moving?1.45:0),talking:false});});});

 // Distant pylons, branching silhouettes, dense weathered foliage at verges.
 function stick(a,b,r,k='wood'){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),mid=aa.clone().lerp(bb,.5);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),bb.clone().sub(aa).normalize()),e=new T.Euler().setFromQuaternion(q);
  const geo=new T.CylinderGeometry(.7,1,1,6);batch(geo,k,mid.x,mid.y,mid.z,r,aa.distanceTo(bb),r,e.x,e.y,e.z);}
 function foliageTexture(){const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');const colors=['#304332','#546c42','#70844b','#92995b','#3e5537','#78855b'];
  for(let j=0;j<16;j++){const a=rand()*TAU,r=Math.sqrt(rand())*95,cx=128+Math.cos(a)*r,cy=128+Math.sin(a)*r;
   for(let i=0;i<60;i++){const t=rand()*TAU,rr=Math.sqrt(rand())*(12+rand()*40),x=cx+Math.cos(t)*rr,y=cy+Math.sin(t)*rr;if(Math.hypot(x-128,y-128)>124)continue;q.fillStyle=colors[Math.floor(rand()*colors.length)];q.beginPath();q.ellipse(x,y,1.0+rand()*2.9,1.5+rand()*5.6,rand()*TAU,0,TAU);q.fill();}}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:tex,alphaTest:.40,side:T.DoubleSide,roughness:1,metalness:0});}
 // Retain the old shrub texture call and all its world-RNG consumption. The
 // new tree atlases and secondary branches use a separate deterministic stream:
 // changing foliage must not move any tree, grass, landmark, field or collider.
 const leafMat=foliageTexture(),leafGeo=new T.PlaneGeometry(1,1),treeShaft=new T.CylinderGeometry(.66,1,1,7),twigGeo=new T.CylinderGeometry(.48,1,1,4);
 twigGeo.name='zona-tree-twig';
 leafGeo.name='zona-vegetation-alpha-card';
 function plantRng(seed){let n=seed>>>0||1;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
 function treeArtRng(x,z,h,salt){return plantRng((Math.imul(Math.round(x*997),73856093)^Math.imul(Math.round(z*991),19349663)^Math.imul(Math.round(h*1009),83492791)^salt)>>>0);}
 function treeFoliage(needles){
  const n=512,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),r=plantRng(needles?381173:992341);
  const broad=['#304633','#435d36','#536c3d','#638044','#73864a','#8e9652','#485933','#6e7642'],pine=['#263f35','#345144','#41614a','#536c4d','#647a52','#42614c','#2e493c'];
  const ink=needles?pine:broad;const col=()=>ink[Math.floor(r()*ink.length)];
  function twig(a,b,w=.9){q.strokeStyle='#665a3d';q.lineWidth=w;q.lineCap='round';q.beginPath();q.moveTo(a[0],a[1]);q.lineTo(b[0],b[1]);q.stroke();}
  function leaf(x,y,angle,len,width){
   q.save();q.translate(x,y);q.rotate(angle);q.fillStyle=col();q.beginPath();q.moveTo(0,0);
   q.quadraticCurveTo(-width*.94,-len*.24,-width*.88,-len*.49);
   q.quadraticCurveTo(-width*.56,-len*.79,0,-len);
   q.quadraticCurveTo(width*.64,-len*.75,width*.87,-len*.46);
   q.quadraticCurveTo(width*.70,-len*.20,0,0);q.fill();
   q.strokeStyle='rgba(190,193,111,.34)';q.lineWidth=.65;q.beginPath();q.moveTo(0,-1);q.lineTo(0,-len*.88);
   q.moveTo(0,-len*.38);q.lineTo(-width*.48,-len*.60);q.moveTo(0,-len*.53);q.lineTo(width*.44,-len*.70);q.stroke();q.restore();
  }
  if(!needles){
   // Fan-shaped branched shoots, each carrying recognisable, veined leaves.
   // Their irregular overlapping silhouettes leave small holes to the sky.
   for(let j=0;j<20;j++){
    const a=TAU*j/20+(r()-.5)*.24,rad=60+Math.sqrt(r())*150;
    const sx=256+Math.cos(a)*(9+r()*48),sy=256+Math.sin(a)*(9+r()*48);
    const ex=256+Math.cos(a)*rad,ey=256+Math.sin(a)*rad;
    twig([sx,sy],[ex,ey],1.3+r()*1.0);const dx=ex-sx,dy=ey-sy;
    for(let i=1;i<=8;i++){
     const f=(i-.4)/8,xx=sx+dx*f,yy=sy+dy*f;
     for(const side of [-1,1]){
      const th=a+side*(.66+r()*.70),l=16+r()*31*(1-f*.47),u=xx+Math.cos(th)*l,v=yy+Math.sin(th)*l;
      if(Math.hypot(u-256,v-256)>241)continue;twig([xx,yy],[u,v],.85);
      for(let k=0;k<4;k++){
       const p=(k+.55)/4,lx=xx+(u-xx)*p,ly=yy+(v-yy)*p;
       const tilt=th+(k%2?1:-1)*(.73+r()*.55),len=9+r()*17;
       leaf(lx,ly,tilt+Math.PI/2,len,3.5+r()*5.5);
      }
      leaf(u,v,th+Math.PI/2,13+r()*10,4+r()*5);
     }
    }
   }
   for(let j=0;j<108;j++){
    const a=r()*TAU,rad=Math.sqrt(r())*105,x=256+Math.cos(a)*rad,y=256+Math.sin(a)*rad;
    leaf(x,y,r()*TAU,10+r()*17,3.8+r()*5.5);
   }
  }else{
   // The atlas represents ONE elongated bough, not a rosette/crude solid
   // silhouette. A central limb fans into side shoots with thousands of distinct
   // needle strokes. The fan narrows towards the right-hand branch tip.
   for(let j=0;j<3;j++){
    const sx=24+j*10,sy=253+(j-1.5)*12,ex=480-j*31,ey=255+(j-1.5)*54;
    twig([sx,sy],[ex,ey],1.7-j*.20);
    const dx=ex-sx,dy=ey-sy,a=Math.atan2(dy,dx);
    for(let i=1;i<=15;i++){
     const f=i/16,xx=sx+dx*f,yy=sy+dy*f;
     for(const side of [-1,1]){
      const th=a+side*(.56+r()*.45),len=(48+r()*43)*(1-f*.78),u=xx+Math.cos(th)*len,v=yy+Math.sin(th)*len;
      twig([xx,yy],[u,v],.85);
      for(let k=0;k<8;k++){
       const p=(k+.3)/8,lx=xx+(u-xx)*p,ly=yy+(v-yy)*p;
       for(const d of [-1,1]){
        const theta=th+d*(.48+r()*.45),h=10+r()*17*(1-p*.40);
        q.strokeStyle=col();q.lineWidth=1.15+r()*.92;q.lineCap='round';q.beginPath();q.moveTo(lx,ly);
        q.quadraticCurveTo(lx+Math.cos(theta)*h*.58+d*.5,ly+Math.sin(theta)*h*.58,lx+Math.cos(theta)*h,ly+Math.sin(theta)*h);q.stroke();
       }
      }
     }
    }
   }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const m=new T.MeshStandardMaterial({map:tex,alphaTest:needles?.32:.39,side:T.DoubleSide,roughness:.99,metalness:0});
  m.name=needles?'zona-tree-needle-cards':'zona-tree-leaf-cards';return m;
 }
 const broadleafMat=treeFoliage(false),needleMat=treeFoliage(true);
 function treeBranch(from,to,r,k=mat.bark,geo=treeShaft){
  const aa=new T.Vector3(...from),bb=new T.Vector3(...to),delta=bb.clone().sub(aa),m=aa.clone().lerp(bb,.5);
  const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize()));
  batch(geo,k,m.x,m.y,m.z,r,delta.length(),r,e.x,e.y,e.z);
 }
 function tree(x,z,h){const y=terrainHeight(x,z),lean=(rand()-.5)*1.3,r=treeArtRng(x,z,h,172139);batch(treeShaft,rand()<.25?mat.birch:mat.bark,x+lean*.33,y+h*.35,z,.13+h*.011,h*.74,.13+h*.011,0,0,-lean*.12);
  for(let i=0;i<5;i++){const a=rand()*TAU,tx=x+Math.sin(a)*(1+rand()*1.5),tz=z+Math.cos(a)*(1+rand()*1.5),ty=y+h*(.62+rand()*.23);const from=[x,y+h*.36,z],to=[tx,ty,tz];const rr=.055+rand()*.045;
   treeBranch(from,to,rr);
   // Same world RNG calls, positions and main branch spans as before. Each
   // branch now carries three differently pitched sprays instead of a solid crown.
   for(let c=0;c<3;c++){const sw=2.2+rand()*1.3,sh=2.0+rand()*1.7;batch(leafGeo,broadleafMat,tx,ty,tz,sw,sh,1,.06+(r()-.5)*.45,c*Math.PI/3+a,(r()-.5)*.32);}
   // Small terminal twigs and a tilted outer spray break the familiar X-card outline.
   const th=a+(r()-.5)*1.65,ex=tx+Math.sin(th)*(.32+r()*.48),ez=tz+Math.cos(th)*(.32+r()*.48),ey=ty+.14+r()*.42;
   treeBranch([tx-.26*Math.sin(a),ty-.19,tz-.26*Math.cos(a)],[ex,ey,ez],rr*.38,mat.bark,twigGeo);
   batch(leafGeo,broadleafMat,ex,ey,ez,1.15+r()*.46,1.20+r()*.51,1,.42+r()*.5,th,(r()-.5)*.82);
  }
  batch(leafGeo,broadleafMat,x+lean,y+h*.88,z,3.1,3.4,1,.11,0,.1);batch(leafGeo,broadleafMat,x+lean,y+h*.88,z,3.1,3.4,1,-.16,Math.PI/2,-.12);
  block(x,z,.25,.25);
 }
 // Alpha-tested clumps have dozens of individual tapered blades but only a few triangles.
 function grassTexture(dryness){const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');const colors=dryness?['#a79c6d','#94865a','#bcb58c','#696645']:['#53613b','#65774a','#7f8749','#899755','#444d30'];for(let i=0;i<74;i++){const x=8+rand()*240,y=250+rand()*7,h=30+rand()*188,w=1.1+rand()*3.4,bend=(rand()-.5)*(45+rand()*50);ctx.fillStyle=colors[i%colors.length];ctx.beginPath();ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x+bend*.28-w*.53,y-h*.66,x+bend,y-h);ctx.quadraticCurveTo(x+bend*.39+w*.6,y-h*.40,x+w,y);ctx.fill();if(i%13===0){ctx.strokeStyle=dryness?'#bfb18a':'#9aa26a';ctx.lineWidth=1.15;ctx.beginPath();ctx.moveTo(x+bend,y-h+5);ctx.lineTo(x+bend+2,y-h-15);ctx.stroke();}}const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:tex,alphaTest:.39,roughness:.99,metalness:0,side:T.DoubleSide});}
 const grassGreen=grassTexture(false),grassDry=grassTexture(true),grassGeo=new T.PlaneGeometry(1,1);
 function verge(x,z,h=.48){const y=terrainHeight(x,z),a=rand()*TAU,wide=.65+rand()*.65,k=rand()<.32?grassDry:grassGreen;for(let i=0;i<2;i++)batch(grassGeo,k,x,y+h*.47,z,wide,h,1,0,a+i*Math.PI/2,0);}
 buildWest(w);buildNorth(w);
 function inDistrict(x,z,pad=1){return DISTRICTS.some(q=>x>q.b[0]-pad&&x<q.b[1]+pad&&z>q.b[2]-pad&&z<q.b[3]+pad);}
 function onRoad(x,z){return trackDistance(x,z)<1.8;}
 const clear=(x,z,margin=.75)=>!blocks.some(([a,b,s,d])=>Math.abs(x-a)<s+margin&&Math.abs(z-b)<d+margin)&&!Object.values(SPOTS).some(q=>Math.hypot(x-q.x,z-q.z)<2.6);
 const cluster=(x,z)=>.56+.21*Math.sin(x*.14+z*.06)+.18*Math.cos(z*.17-x*.09);
 // Uneven groves, birches at bends, pines in denser woodland, only a few silhouettes around facilities.
 function pine(x,z,h){
  const y=terrainHeight(x,z),rnd=treeArtRng(x,z,h,773391),turn=rnd()*TAU;
  // Same trunk base and collision footprint, with a slender continuation near
  // the top. All six whorls are branch-bearing individual needle sprays.
  batch(treeShaft,mat.bark,x,y+h*.37,z,.17,h*.73,.17,0,0,.03);
  batch(treeShaft,mat.bark,x,y+h*.825,z,.055,h*.31,.055,0,0,.018);
  for(let i=0;i<6;i++){
   const level=i/5,r=(1-level*.66)*(h*.23),cy=y+h*(.37+.10*i),arms=i<2?4:3;
   for(let j=0;j<arms;j++){
    const a=turn+i*2.399+j*TAU/arms+(rnd()-.5)*.29,
     reach=r*(.76+rnd()*.17),ex=x+Math.sin(a)*reach,ez=z+Math.cos(a)*reach,
     ey=cy+h*(.025+rnd()*.028);
    treeBranch([x,cy-h*.035,z],[ex,ey,ez],.024+(1-level)*.028,mat.bark,twigGeo);
    const cx=x+.58*(ex-x),cz=z+.58*(ez-z),by=cy+h*.014,dir=a-Math.PI/2;
    // Long axes of the two irregular bough cards follow the real radial branch.
    // The thin fan is nearly horizontal, with a second slightly drooping spray
    // in the vertical plane. Upper whorls have fewer arms and smaller spans.
    batch(leafGeo,needleMat,cx,by,cz,r*(1.86+rnd()*.16),r*(.94+rnd()*.15),1,1.14+rnd()*.24,dir,(rnd()-.5)*.20);
    batch(leafGeo,needleMat,x+.72*(ex-x),ey+.03,z+.72*(ez-z),r*(1.70+rnd()*.14),h*(.25+rnd()*.035),1,(rnd()-.5)*.40,dir,-.11+(rnd()-.5)*.28);
   }
  }
  // Crooked leader with two needle-bearing sprays, never a geometric cone.
  const a=turn+8.1;
  batch(leafGeo,needleMat,x+.08,y+h*.935,z,h*.23,h*.19,1,.20,a,Math.PI/2-.17);
  batch(leafGeo,needleMat,x+.08,y+h*.935,z,h*.23,h*.19,1,-.16,a+Math.PI/2,Math.PI/2+.11);
  block(x,z,.29,.29);
 }
 for(let i=0;i<680;i++){const x=(rand()-.5)*220,z=(rand()-.5)*220;if((!inDistrict(x,z,2)&&!onRoad(x,z)&&rand()<cluster(x,z))||Math.max(Math.abs(x),Math.abs(z))>103){if(clear(x,z,.93)){if(rand()<.44)pine(x,z,5+rand()*5.6);else tree(x,z,4.8+rand()*5.5);}}}
 for(let i=0;i<14700;i++){const x=(rand()-.5)*217,z=(rand()-.5)*217,td=trackDistance(x,z);if(!inDistrict(x,z,.4)&&td>.18&&rand()<cluster(x,z)*1.08)verge(x,z,.33+rand()*.62);else if(td>.25&&td<2.1&&!inDistrict(x,z,0)&&rand()<.88)verge(x,z,.24+rand()*.58);}
 // Deliberate dense clumps follow the most perceptible foreground of meandering roads.
 for(const r of TRACKS){for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;for(let f=.6;f<l;f+=.62){for(const side of [-1,1]){const spread=r.width*.5+.35+rand()*1.65,x=a[0]+dx*f/l+nx*side*spread,z=a[1]+dz*f/l+nz*side*spread;if(!inDistrict(x,z,-.2)&&clear(x,z,.17)&&trackDistance(x,z)>.2)verge(x,z,.36+rand()*.56);}}}}
 for(let i=0;i<135;i++){const z=64+rand()*32,x=(rand()<.5?-1:1)*(3.1+rand()*6.8);if(clear(x,z,.2))verge(x,z,.36+rand()*.52);}
 const shrubGeo=new T.PlaneGeometry(1,1);for(let i=0;i<390;i++){const x=(rand()-.5)*210,z=(rand()-.5)*210;if(inDistrict(x,z,1)||trackDistance(x,z)<1||!clear(x,z,.28))continue;const y=terrainHeight(x,z),r=.65+rand()*1.1;for(let j=0;j<3;j++)batch(shrubGeo,leafMat,x,y+r*.42,z,r*2,r,1,0,j*Math.PI/3,.13);}
 for(let i=0;i<160;i++){const x=(rand()-.5)*210,z=(rand()-.5)*210;if(!inDistrict(x,z)&&trackDistance(x,z)>.3&&clear(x,z,.25)){const r=.20+rand()*.74;oval(x,terrainHeight(x,z)+r*.14,z,r,r*.44,r*.72,'stone');if(r>.76)block(x,z,r,r*.72);}}
 const puddleMat=M(0x4b514a,{roughness:.16,metalness:.50,transparent:true,opacity:.83});for(let i=0;i<135;i++){const x=(rand()-.5)*200,z=(rand()-.5)*200;if(!inDistrict(x,z)&&trackDistance(x,z)<.1){const y=terrainHeight(x,z)+.038,rx=.35+rand()*.9,rz=.16+rand()*.65;oval(x,y,z,rx,.008,rz,puddleMat);avoidWater(x,z,rx,rz);}}
 // Human-scale environmental details along the wandering roads: bent signage, standing water,
 // a broken well tower, fallen wood, ruined bus stop and rail debris. No obstacles on the trail.
 function groundBox(x,z,sx,sy,sz,k,options={}){box(x,terrainHeight(x,z)+sy*.5,z,sx,sy,sz,k,options);}
 function log(x,z,len,angle){const y=terrainHeight(x,z);batch(treeShaft,mat.bark,x,y+.26,z,.24,len,.24,Math.PI/2,angle,.12);for(const d of [-1,1])oval(x+d*Math.cos(angle)*len/2,y+.25,z+d*Math.sin(angle)*len/2,.27,.25,.07,'wood');}
 for(const [x,z,l,a] of [[-22,49,3.7,.4],[-31,36,4.1,-.4],[-67,9,3.5,.8],[50,3,3.6,-.9],[14,-51,3.1,.1],[-28,-63,3.8,.5]])if(clear(x,z,.8)&&trackDistance(x,z)>.2)log(x,z,l,a);
 const yTower=terrainHeight(-43,48);for(const d of [-1,1])for(const e of [-1,1])box(-43+d*1.36,yTower+4.4,48+e*1.36,.16,8.8,.19,'rust');
 cyl(-43,yTower+9,48,1.72,1.63,2.35,'metal');cyl(-43,yTower+7.82,48,1.41,.7,.42,'rust');cyl(-43,yTower+10.42,48,.25,1.75,.54,'rust');
 for(let i=0;i<5;i++){box(-43,yTower+1.6+i*1.45,46.6,3.01,.13,.13,'rust');box(-44.4,yTower+1.6+i*1.45,48,.13,.13,3.0,'rust');}if(clear(-43,48,.7))block(-43,48,2.5,2.55);
 // Roadside shelter: half-broken roof, abandoned letter on the bench, old advertisement.
 const by=terrainHeight(31,35.8);for(const d of [-1,1])box(31+d*1.7,by+1.39,35.8,.13,2.78,.14,'rust',{solid:true});box(31,by+2.80,36.0,3.7,.19,2.7,'metal',{ry:.02});for(let i=0;i<15;i++)box(29.35+i*.24,by+2.92,36.0,.065,.08,2.75,'rust');box(31,by+1.12,37.08,3.45,2.24,.12,'metal',{solid:true});box(31,by+.51,36.50,2.8,.13,.40,'wood');sign('АВТОБУС БУДЕТ ПОЗЖЕ',31,by+2.15,37.00,2.8,.40);
 tree(-25.5,46.7,8.25);groundBox(-26.1,44.5,.63,.24,.43,'wood');
 // Broken rails and sleepers run beside, never across, the forest footpath.
 for(let i=0;i<15;i++){const zz=-4-i*.64,yy=terrainHeight(70.2,zz);box(70.2,yy+.075,zz,2.6,.14,.21,'wood',{ry:.06});}for(const d of [-1,1])box(70.2+d*.70,terrainHeight(70.2,-8.5)+.18,-8.5,.12,.12,9.3,'rust',{ry:.04});
 for(const [x,z] of [[-91,6],[91,-2],[-90,-72],[90,-75],[28,-99]]){const y=terrainHeight(x,z);for(const d of [-1,1])box(x+d*1.5,y+5.6,z,.11,11.3,.16,'rust',{ry:.15*d});box(x,y+11.2,z,4.6,.14,.21,'steel');box(x,y+8.9,z,3.1,.14,.19,'rust');for(let i=1;i<6;i++)box(x,y+1.5*i,z,2.7-i*.23,.11,.17,'rust',{ry:(i%2?.2:-.2)});}
 // Thin drifting ground mist layers in the hollows. Visual only, no obscuring white wall.
 const mistCanvas=document.createElement('canvas');mistCanvas.width=256;mistCanvas.height=64;const mistCtx=mistCanvas.getContext('2d');for(let i=0;i<10;i++){const x=35+rand()*190,y=22+rand()*20,r=16+rand()*22;const g=mistCtx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(188,202,192,.27)');g.addColorStop(1,'rgba(188,202,192,0)');mistCtx.fillStyle=g;mistCtx.fillRect(x-r,y-r,2*r,2*r);}const mistTex=new T.CanvasTexture(mistCanvas);mistTex.colorSpace=T.SRGBColorSpace;
 const fogSprites=[];for(const [x,z,r] of [[-13,41,20],[-44,34,21],[14,45,19],[-52,3,26],[46,-11,25],[-31,-62,21],[26,-57,24],[4,-56,13]]){const m=new T.SpriteMaterial({map:mistTex,color:0xb4c6b8,transparent:true,opacity:.18,depthWrite:false}),q=new T.Sprite(m);q.position.set(x,terrainHeight(x,z)+1.2,z);q.scale.set(r*1.6,2.7,1);scene.add(q);fogSprites.push({q,x,z,r});}
 // Fictional field indicators pulse, without real-world weapon/device simulation.
 const fieldModels=[];for(const f of FIELDS){const g=new T.Group();scene.add(g);g.position.set(f.x,terrainHeight(f.x,f.z)+.025,f.z);const m=new T.MeshBasicMaterial({color:0x63c6bb,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});const ring=new T.Mesh(new T.RingGeometry(f.r*.87,f.r*.90,64),m);ring.rotation.x=-Math.PI/2;g.add(ring);const inner=new T.Mesh(new T.TorusGeometry(f.r*.19,.027,6,36),m);inner.rotation.x=Math.PI/2;inner.position.y=.24;g.add(inner);fieldModels.push({f,g,m,inner});}
 const roaming=[];for(let i=0;i<3;i++){const g=new T.Group();scene.add(g);const orb=part(g,new T.IcosahedronGeometry(.23,1),mat.cyan,0,.85,0,1,1,1);const ring=part(g,new T.TorusGeometry(.65,.015,8,40),mat.cyan,0,.07,0,1,1,1,Math.PI/2);roaming.push({g,orb,ring});}
 // Upload static geometry in batches. This keeps the open world responsive without lowering material detail.
 const chunks=[];for(const a of batches.values()){const mesh=new T.InstancedMesh(a.geo,a.mat,a.matrix.length);a.matrix.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.castShadow=a.geo!==grassGeo&&a.geo!==leafGeo&&a.geo!==shrubGeo;mesh.computeBoundingSphere();mesh.updateMatrix();mesh.matrixAutoUpdate=false;scene.add(mesh);chunks.push({mesh,bound:mesh.boundingSphere,vegetation:a.geo===grassGeo||a.geo===leafGeo||a.geo===shrubGeo});}
 // Index the same final strict AABBs (including the original .34 margin).
 // Bucket coverage includes both endpoints; the exact prior predicate is still
 // evaluated on candidates, so points on an AABB boundary remain walkable.
 const BLOCK_CELL=8,BUCKET_PAD=1e-9,blockCells=new Map(),cellKey=(i,j)=>i+':'+j;
 for(const b of blocks){const [x,z,s,d]=b;
  for(let i=Math.floor((x-s-BUCKET_PAD)/BLOCK_CELL);i<=Math.floor((x+s+BUCKET_PAD)/BLOCK_CELL);i++)
  for(let j=Math.floor((z-d-BUCKET_PAD)/BLOCK_CELL);j<=Math.floor((z+d+BUCKET_PAD)/BLOCK_CELL);j++){
   const k=cellKey(i,j);let list=blockCells.get(k);if(!list){list=[];blockCells.set(k,list);}list.push(b);
  }
 }
 function isOpen(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>=WORLD_LIMIT-.35||Math.abs(z)>=WORLD_LIMIT-.35)return false;
  const candidates=blockCells.get(cellKey(Math.floor(x/BLOCK_CELL),Math.floor(z/BLOCK_CELL)));
  if(candidates)for(const [a,b,s,d] of candidates)if(Math.abs(x-a)<s&&Math.abs(z-b)<d)return false;
  return true;
 }
 // Build the named people's loops only after all facilities, tree trunks,
 // puddles and other obstacles exist. Story phases use the persisted clock.
 const campPeople=[{id:'W41b',d:'anthill',...worldPoint('anthill',-31.2,38.5),ry:0},{id:'W41c',d:'anthill',...worldPoint('anthill',-33,40.5),ry:0}];
 const {routes:patrols,nav:patrolNav}=makePatrols({people:[...people.map(v=>({...v,d:SPOTS[v.id].d})),...campPeople],districts:DISTRICTS,blocks,avoid:[...npcWater,...FIELDS.map(f=>[f.x,f.z,f.r,f.r])],limit:WORLD_LIMIT});
 let poseStamp='',poseCache=new Map(),poseClock=-1;
 function walkingPoses(s){
  const stamp=s.time+':'+(s.routes.anthill||'')+':'+s.anthillAt;
  if(stamp===poseStamp)return poseCache;
  const rows=[];
  for(const v of people){const route=patrols.get(v.id);if(route&&visibleSpot(s,v.id))rows.push({id:v.id,pose:patrolPose(route,patrolTime(v.id,s))});}
  if(s.routes.anthill==='people'&&s.time-(s.anthillAt??s.time)>=45)for(const v of campPeople){const route=patrols.get(v.id);if(route)rows.push({id:v.id,pose:patrolPose(route,patrolTime(v.id,s))});}
  const dt=s.time-poseClock,previous=dt>=0&&dt<=.25?poseCache:null;poseStamp=stamp;poseClock=s.time;poseCache=separatePatrolPoses(rows,patrolNav,{previous,dt:Math.max(0,dt)});return poseCache;
 }
 function spotPosition(id,s){
  const q=SPOTS[id],route=patrols.get(id);if(!route)return q;
  return walkingPoses(s).get(id)||patrolPose(route,patrolTime(id,s));
 }
 function routeHint(id,s){const r=patrols.get(id);if(!r)return '';const d=DISTRICTS.find(v=>v.id===r.d);return patrolSector(d,spotPosition(id,s));}
 function canTalk(id,s,p){
  if(!patrols.has(id))return true;
  const q=spotPosition(id,s),n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.15));
  for(let i=1;i<=n;i++){const f=i/n;if(!isOpen(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f))return false;}
  return true;
 }
 function resize(){const width=canvas.clientWidth||innerWidth,height=canvas.clientHeight||innerHeight;renderer.setSize(width,height,false);camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();}
 window.addEventListener('resize',resize);resize();renderer.shadowMap.needsUpdate=true;
 let lastLights=-10,lastWeather=-10,lastShadow=[1e6,1e6],lastChunks=[1e6,1e6],quality='cinema',lastNpcShadow=-10,nearWalker=false,shadowDialog='';
 function draw(p,s,time=s.time,{walking=true,dialogId=''}={}){
  const t=Number.isFinite(time)?time:0;clock.value=t;const h=terrainHeight(p.x,p.z);camera.position.set(p.x,h+1.66+(p.bob||0),p.z);sky.position.copy(camera.position);camera.rotation.order='YXZ';camera.rotation.set(p.pitch||0,p.yaw||0,0);
  if(t-lastLights>.3||t<lastLights){lastLights=t;const selected=lightSpecs.map(l=>({l,d:Math.hypot(l.x-p.x,l.z-p.z)})).sort((a,b)=>a.d-b.d).slice(0,4);for(let i=0;i<4;i++){let l=lightPool[i],q=selected[i];if(!q||q.d>q.l.dist*1.45){l.intensity=0;continue;}l.position.set(q.l.x,q.l.y,q.l.z);l.color.set(q.l.color);l.intensity=q.l.intensity*Math.max(.2,1-(q.d/q.l.dist)*.25);l.distance=q.l.dist;}}
  if(Math.abs(t-lastWeather)>.5){lastWeather=t;const q=.5+.5*Math.sin(t*.038-1.1),mist=.5+.5*Math.cos(t*.057);scene.fog.density=(quality==='cinema'?.0115:.018)+.0075*mist;scene.fog.color.setRGB(.45+.075*q,.51+.055*q,.47+.045*q,T.SRGBColorSpace);sun.intensity=2.12+.55*q;hemi.intensity=1.72+.23*q;for(const v of fogSprites){const d=Math.hypot(p.x-v.x,p.z-v.z);v.q.position.x=v.x+Math.sin(t*.046+v.z)*2.1;v.q.material.opacity=(quality==='cinema'?.34:.24)*mist*smooth(8,28,d)*(1-smooth(57,105,d));}}
  if(Math.hypot(p.x-lastChunks[0],p.z-lastChunks[1])>4){lastChunks=[p.x,p.z];const range=quality==='cinema'?123:83;for(const a of chunks){const d=Math.hypot(a.bound.center.x-p.x,a.bound.center.z-p.z)-a.bound.radius;a.mesh.visible=d<(a.vegetation?(quality==='cinema'?85:55):range);}}
  if(quality==='cinema'&&Math.hypot(p.x-lastShadow[0],p.z-lastShadow[1])>6){lastShadow=[p.x,p.z];sun.position.set(p.x-38,49,p.z-29);sun.target.position.set(p.x,0,p.z);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;lastNpcShadow=s.time;}
  let walkingNear=false;
  for(const item of people){
   const {id,g,ry}=item,pose=spotPosition(id,s),x=pose.x,z=pose.z,dist=Math.hypot(x-p.x,z-p.z);g.visible=visibleSpot(s,id)&&dist<62;
   g.position.set(x,terrainHeight(x,z),z);if(!g.visible)continue;
   const moving=walking&&pose.moving,turnToPlayer=dialogId===id||(!moving&&dist<4.2);if(moving&&dist<24)walkingNear=true;
   const target=turnToPlayer?Math.atan2(p.x-x,p.z-z):pose.yaw??ry;
   // Smooth orientation across corners; position is the deterministic path
   // sample shared with interactions and approximate directions on the map.
   g.rotation.y+=Math.atan2(Math.sin(target-g.rotation.y),Math.cos(target-g.rotation.y))*(moving?.20:.11);
   realizePerson(item).animate(t,{moving,speed:pose.speed||0,talking:turnToPlayer&&dist<3.0});
  }
  for(const fn of animations)fn(t,s,p);
  // Cached directional shadows must also follow nearby walking people when
  // the player stands still. Refresh sparingly in cinema mode, once at a
  // dialogue or movement stop, while smooth mode retains cheap contact shadows.
  if(quality==='cinema'&&((walkingNear&&(s.time-lastNpcShadow>=1.15||s.time<lastNpcShadow))||(nearWalker&&!walkingNear)||(dialogId&&shadowDialog!==dialogId))){
   renderer.shadowMap.needsUpdate=true;lastNpcShadow=s.time;
  }
  nearWalker=walkingNear;shadowDialog=dialogId;
  for(const {f,g,m,inner} of fieldModels){const ph=phase(t,f.period);m.color.set(ph.stable?0x55c5ae:0xe9a260);m.opacity=ph.stable?.13:.40;inner.rotation.z=t*.24;g.scale.setScalar(1+.025*Math.sin(t*2));}
  const ro=roamersAt(t);roaming.forEach(({g,orb,ring},i)=>{const q=ro[i];g.position.set(q.x,terrainHeight(q.x,q.z),q.z);orb.rotation.y=t*.6+i;orb.position.y=.85+.12*Math.sin(t*2+i);ring.rotation.z=t*.25;});
  renderer.render(scene,camera);
 }
 function setQuality(q){quality=q;lastNpcShadow=-10;lastShadow=[1e6,1e6];lastChunks=[1e6,1e6];camera.far=q==='cinema'?180:120;camera.updateProjectionMatrix();renderer.setPixelRatio(q==='cinema'?Math.min(1.45,devicePixelRatio||1):Math.min(.78,devicePixelRatio||1));renderer.shadowMap.enabled=q==='cinema';renderer.shadowMap.needsUpdate=true;resize();}
 return {scene,camera,renderer,isOpen,draw,resize,setQuality,spotPosition,routeHint,canTalk,patrols,patrolNav,npcWater,blocks,modelIds:[...models.keys()]};
}
