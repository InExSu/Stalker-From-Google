import * as T from 'three';
import { spots } from './story.mjs';
const TAU=Math.PI*2;
export function makeWorld(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(67,1,.08,132);scene.fog=new T.FogExp2(0x89938c,.019);
 const sky=new T.Mesh(new T.SphereGeometry(114,36,22),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(0x61797c)},low:{value:new T.Color(0xdac6a0)}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 top,low;void main(){vec3 v=normalize(d);float h=smoothstep(-.05,.82,v.y);vec3 c=mix(low,top,h);float sun=max(dot(v,normalize(vec3(-.72,.23,-.53))),0.);c+=vec3(.65,.39,.14)*pow(sun,60.)+vec3(1.,.82,.48)*smoothstep(.9988,.9997,sun);float band=sin(v.z*47.+v.x*19.+sin(v.x*33.))*sin(v.z*13.+v.y*17.);c+=.035*band*(1.-h);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));scene.add(sky);
 const hemi=new T.HemisphereLight(0xffe6bd,0x59665b,1.8);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdb9a,2.1);sun.position.set(-16,21,-14);scene.add(sun);
 const fill=new T.DirectionalLight(0x94bbca,.8);fill.position.set(13,9,20);scene.add(fill);
 let seed=413009;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 function grain(base,mode){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
  for(let i=0;i<5800;i++){const value=rand()>.54?245:14;ctx.fillStyle='rgba('+value+','+value+','+value+','+(.04+rand()*.21)+')';ctx.fillRect(rand()*128,rand()*128,rand()*2+1,rand()*2+1);}
  if(mode==='sheet'){for(let x=0;x<128;x+=16){ctx.fillStyle='#141b173d';ctx.fillRect(x,0,3,128);ctx.fillStyle='#eed2a04b';ctx.fillRect(x+4,0,1.5,128);}}
  if(mode==='stone'){for(let i=0;i<12;i++){let x=rand()*128,y=rand()*128;ctx.strokeStyle='#151a1743';ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=rand()*14-3;y+=rand()*8-4;ctx.lineTo(x,y)}ctx.stroke()}}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;return map;
 }
 const M=(color,opt={})=>new T.MeshStandardMaterial({color,roughness:.82,metalness:.1,...opt});
 const dirt=M(0xada595,{map:grain('#878576','stone')}), stone=M(0xa6a598,{map:grain('#b0ac99','stone')}),rust=M(0x845939,{map:grain('#b7a48a','sheet'),metalness:.28}),
 green=M(0x43594e,{map:grain('#a3a99a','sheet')}), tin=M(0xc0c1ad,{map:grain('#c8c0ab','sheet'),metalness:.34}),dark=M(0x282e2a),
 amber=M(0xca8b43),ivory=M(0xc4c3ae,{roughness:.6,metalness:.22}),moss=M(0xa14d2c),rubber=M(0x262b29),leaf=M(0x606a4c),dry=M(0x887b50),coat=M(0x596457),skin=M(0xae8b68),
 glow=M(0xaedace,{emissive:0x74ebcd,emissiveIntensity:1.75}),warn=M(0xffbb60,{emissive:0xff9a34,emissiveIntensity:1.5}),warm=M(0xd4a15b,{emissive:0xdfa145,emissiveIntensity:.75}),
 water=M(0x637975,{roughness:.14,metalness:.52});
 const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(.5,.5,1,9),ballGeo=new T.SphereGeometry(.5,12,8),twigGeo=new T.ConeGeometry(.5,1,5), batches=new Map(), dummy=new T.Object3D();
 function obj(parent,geo,mat,x,y,z,sx,sy,sz,ax=0,ay=0,az=0){
  if(parent===scene){const key=geo.uuid+mat.uuid;let b=batches.get(key);if(!b){b={geo,mat,ms:[]};batches.set(key,b)}dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(ax,ay,az);dummy.updateMatrix();b.ms.push(dummy.matrix.clone());return;}
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(ax,ay,az);parent.add(m);return m;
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
 box(scene,dirt,0,-.34,1,188,.59,192);box(scene,stone,0,-.12,2,15.8,.24,72);
 for(let z=-27;z<33;z+=2.6){box(scene,dirt,0,.006,z,15.5,.015,.055);for(const x of [-4.3,4.3])box(scene,amber,x,.015,z,.075,.015,.95);}
 // The reed lot and a long broken fence frame the low sky.
 for(let i=0;i<270;i++){const x=(rand()>.5?1:-1)*(8+rand()*39),z=rand()*109-52;const h=.26+rand()*1.15;obj(scene,twigGeo,rand()>.55?dry:leaf,x,h/2,z,.17+rand()*.34,h,.18,0,rand()*TAU,.2-rand()*.4);}
 for(let i=0;i<45;i++){const x=(rand()>.5?1:-1)*(12+rand()*37),z=rand()*105-50,h=4+rand()*7;shaft(scene,rust,x,h/2,z,.29,h,.3,.04,0,.07);oval(scene,leaf,x,h,z,2.5,h*.45,2.3);oval(scene,dry,x+.9,h-.9,z,1.8,h*.29,1.8);}
 for(let z=-27;z<35;z+=2.5){for(const x of [-8,8]){box(scene,green,x,.85,z,.13,1.7,.17);box(scene,rust,x,.88,z,.09,.07,2.55);box(scene,tin,x,1.36,z,.07,.045,2.55);}}
 // Silhouettes: water tower, cooling stacks, shuttered administration building.
 for(const [x,z,r,h] of [[-18,-25,2.4,16],[-22,-31,1,18],[21,-16,1.7,12],[26,-26,1.4,15]]){
  shaft(scene,stone,x,h/2,z,r,h,r);shaft(scene,rust,x,h-.75,z,r*1.04,.42,r*1.04);shaft(scene,tin,x,h*.64,z,r*1.05,.36,r*1.05);
 }
 box(scene,stone,-16,4,-10,11,8,15);for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(scene,dark,-10.46,2+j*2,-16+i*3.2,.03,.87,1.6);
 // Bus shed at post 04-B, warped nickel panels, needles and water.
 solid(green,-6.8,27.3,.35,6.6,2.6);box(scene,rust,-5.7,2.63,27.3,2.8,.22,6.7,0,0,-.065);
 solid(dark,-6,26.8,1.1,3.8,.52);label('ОСТАНОВКА · НИИ',-5.8,2.3,30.54,2.5,.54);
 for(let i=0;i<18;i++){const x=rand()*13-6.5,z=rand()*17+12.6;oval(scene,water,x,.026,z,.34+rand()*1.6,.01,.3+rand()*.7);}
 for(let z=9;z<26;z+=2.2)for(const x of [-5,5])posts(x,z);gantry(12.5,'01 / СВАЛКА ВЕРИФИКАЦИИ');gantry(-10.5,'03 / МАШИННЫЙ ЗАЛ');
 const trayGeo=new T.TorusGeometry(.61,.034,6,36);
 // Gauge and disabled sweeper: distinct physical interactions.
 solid(stone,-2.7,17.4,.92,1.1,.68);oval(scene,glow,-2.7,.82,17.4,1.15,.22,1.12);label('ГРАНИЦА НЕ ТОЧНА',-2.7,1.32,17.35,1.9,.34);
 solid(green,4.8,21.5,1.45,1.15,.85);box(scene,ivory,4.8,1.01,21.5,1.32,.42,.8);box(scene,warn,4.8,1.27,21.6,.48,.06,.24);
 const archLight=new T.Mesh(new T.BoxGeometry(14,.05,.07),glow.clone());archLight.position.set(0,2.7,12.5);scene.add(archLight);
 // Roof trusses and production line; concrete clerestories let in the dusk.
 for(const x of [-7.65,7.65]){
  box(scene,stone,x,1,0,.4,2,22);
  for(let z=-9;z<=10;z+=3.8){box(scene,green,x,3,z,.43,6,.45);box(scene,tin,x,4.7,z+.9,.14,1.15,1.55);}
 }
 for(let z=-8;z<=10;z+=4.4){box(scene,rust,0,5.94,z,15.6,.27,.39);box(scene,tin,-3.6,6.16,z,8.5,.22,4);box(scene,tin,5.1,6.16,z,4.3,.22,4);for(let x=-6;x<7;x+=2.4)box(scene,rust,x,5.57,z,2.35,.13,.21,0,0,(x>0?.2:-.2));}
 solid(green,4.1,-.8,2.15,7.1,1);box(scene,rubber,4.1,1.07,-.8,2.28,.19,7.26);for(let z=-4;z<2.8;z+=.52)shaft(scene,tin,4.1,1.18,z,.14,2.18,.14,0,0,Math.PI/2);
 solid(stone,2.5,6.45,1.28,1.19,.88);solid(dark,-2.5,-1.7,1,.96,.58);solid(rust,-4.75,3.3,1.9,1.8,1.2);
 for(let z=-6;z<10;z+=4){box(scene,moss,-7.14,1.1,z,.23,.61,1.15,0,0,.2);shaft(scene,rust,-6.9,2.8,z,.37,4.15,.37,Math.PI/2,0,0);}
 label('ЦЕХ 02 / ЭТАК',0,4.45,10.05,4.8,.8);label('ПРИЁМ ОБРАЗЦОВ',4.05,1.75,.65,2.2,.43);
 // Operator's chamber: amber/patina stripes, dense cabinets and fluorescent runs.
 box(scene,green,0,2.85,-27,15.8,5.7,.4);box(scene,stone,0,5.55,-18.96,15.8,.3,16);
 for(const x of [-7.7,7.7]){box(scene,stone,x,2.7,-19,.4,5.5,16);for(let z=-25;z<=-13;z+=2){
  box(scene,dark,x*.83,1.32,z,.95,2.62,1.58);for(let j=0;j<6;j++){box(scene,tin,x*.752,.35+j*.36,z,.065,.09,1.27);box(scene,j%3===0?amber:glow,x*.746,.41+j*.36,z-.38,.07,.05,.085);}
 }}
 for(let z=-24;z< -11;z+=3.7){box(scene,warm,0,5.34,z,2.6,.08,.28);box(scene,rust,0,5.45,z+.3,15,.13,.07);}
 solid(green,0,-19.05,1.85,.99,.97);box(scene,dark,0,1.47,-19.09,1.26,.86,.41);label('ОПЕРАТОР-7',0,1.49,-18.875,1.08,.57,'#153f39','#b6f0ca');
 for(const [x,m,t] of [[-4.1,warn,'ПЕЧАТЬ / ЗАКРЫТЬ'],[3.9,glow,'ЛОТОК / ОБРАЗЕЦ']]){solid(stone,x,-23.55,1.7,1.22,.95);box(scene,m,x,1.005,-23.55,.96,.08,.57);label(t,x,1.47,-23.59,2,.34);}
 box(scene,green,6,1.19,-14.45,1.05,2.38,.15);label('ВЫХОД',6,2.56,-14.33,1.55,.39);
 function lightAt(color,x,y,z,power,range){const l=new T.PointLight(color,power,range,2);l.position.set(x,y,z);scene.add(l);}
 lightAt(0x79ffcc,-2.7,1.4,17.4,13,6);lightAt(0xffbb66,2.5,2.1,6.5,24,8);lightAt(0x62e3cd,0,2.7,-19,32,12);lightAt(0xf5bd77,-4,3.6,-21,34,13);
 function noteSpot(id,title){const [x,z]=spots[id];box(scene,green,x,.69,z,.69,.97,.45);box(scene,warm,x,1.21,z,.5,.045,.36);label(title,x,1.48,z+.04,1.55,.29);}
 noteSpot('yardLog','ПОЛЕВОЙ ЖУРНАЛ');noteSpot('worksLog','СМЕНА 19');noteSpot('lastLog','ПОЧТА / НЕТ СВЯЗИ');
 function human(x,z,down){
  const g=new T.Group();scene.add(g);g.position.set(x,0,z);
  for(const s of [-1,1]){oval(g,rubber,s*.15,.105,.1,.22,.21,.42);shaft(g,coat,s*.14,.48,0,.21,.86,.22);oval(g,coat,s*.28,1.12,.025,.19,.59,.22,0,0,-s*.2);}
  oval(g,coat,0,1.07,0,.61,.8,.42);oval(g,skin,0,1.59,.05,.33,.41,.29);oval(g,coat,0,1.69,-.02,.41,.32,.38);box(g,dark,0,1.54,.18,.23,.065,.025);
  box(g,rust,.12,1.07,.23,.13,.17,.08);box(g,green,0,1.12,-.22,.44,.47,.23);
  if(down){g.scale.setScalar(.91);g.rotation.z=-1.24;g.position.y=.12;}
  return g;
 }
 const guide=human(-1.6,26.95,false),wounded=human(-2.51,3.57,true);
 function dog(){const g=new T.Group(),legs=[];scene.add(g);const u=new T.Group();g.add(u);
  oval(u,ivory,0,.76,0,.78,.56,1.56);box(u,green,0,1,0,.54,.17,.99);box(u,rust,.32,.79,.04,.18,.34,.65);box(u,moss,-.34,.83,-.18,.08,.17,.34);
  oval(u,ivory,0,.95,.77,.48,.43,.63);oval(u,glow,0,1.01,1.035,.25,.12,.08);
  for(const z of [-.47,.48])for(const x of [-.32,.32]){const k=new T.Group();k.position.set(x,.67,z);u.add(k);legs.push(k);shaft(k,dark,0,-.18,0,.13,.36,.15,-.28);shaft(k,tin,0,-.44,-.03,.095,.34,.095,.3);box(k,rubber,0,-.59,.035,.15,.1,.29);}
  shadow(-5.4,15.9,1.3,2.3);return {g,u,legs};}
 const d1=dog(),d2=dog();d2.g.scale.setScalar(.88);
 const orb=new T.Mesh(new T.IcosahedronGeometry(.23,1),warn),plates=new T.Group();scene.add(orb,plates);
 for(const y of [.05,.25])shaft(plates,amber,0,y,0,.48,.035,.48);
 const ring=new T.Mesh(trayGeo,glow);ring.rotation.x=Math.PI/2;ring.position.set(-2.7,.85,17.4);scene.add(ring);
 const bolt=new T.Mesh(new T.TorusGeometry(.075,.032,5,6),ivory);bolt.visible=false;scene.add(bolt);let boltStart=-10,origin=new T.Vector3();
 for(const b of batches.values()){const mesh=new T.InstancedMesh(b.geo,b.mat,b.ms.length);b.ms.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingSphere();scene.add(mesh);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}resize();window.addEventListener('resize',resize);
 function open(x,z){return Math.abs(x)<7.46&&z<32.3&&z> -26.4&&!obstacles.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);}
 function draw(p,s,t,active){
  camera.position.set(p.x,1.59+(active?p.bob:0),p.z);camera.rotation.order='YXZ';camera.rotation.set(p.pitch,p.yaw,0,'YXZ');
  for(const [i,d] of [d1,d2].entries()){const phase=t*(i?.54:.38)+i;const dead=s.end==='sealed',sit=s.end==='hollow',busy=s.signal>t&&!i;
   if(!dead&&!sit){d.g.position.set(i?5.75:-5.5+Math.sin(phase)*.73,0,i?Math.cos(phase)*4.3:16.5+Math.cos(phase)*(busy?.7:2.9));d.g.rotation.y=i?(Math.sin(phase)>0?Math.PI:0):Math.atan2(.73*Math.cos(phase),-(busy?.7:2.9)*Math.sin(phase));}
   d.u.rotation.x=sit?-.2:0;d.u.position.y=dead?-.44:sit?-.28:.035*Math.sin(t*5);
   d.legs.forEach((l,k)=>{l.rotation.x=(dead?.83:sit?.48:Math.sin(t*5+([0,3].includes(k)?0:Math.PI))*.38);});}
  guide.rotation.y=Math.sin(t*.6)*.04;wounded.rotation.z=s.choice==='aid'?-.62:-1.24;
  orb.visible=!s.light&&!s.choice;orb.position.set(2.5,1.36+Math.sin(t*2)*.08,6.45);orb.rotation.y=t;
  plates.visible=s.choice==='aid'&&!s.empty;plates.position.set(-2.5,.7+Math.sin(t)*.04,-1.7);plates.rotation.y=t*.66;
  ring.rotation.z=t*.6;archLight.position.y=1.8+Math.sin(t*1.5)*.8;archLight.visible=s.chapter===0&&s.signal<=t&&!s.tag;
  if(t-boltStart<.77){let a=(t-boltStart)/.77;bolt.visible=true;bolt.position.set(origin.x+(-2.7-origin.x)*a,origin.y+(1-origin.y)*a+Math.sin(a*Math.PI)*1.3,origin.z+(17.4-origin.z)*a);bolt.rotation.x=t*13;}else bolt.visible=false;
  renderer.render(scene,camera);
 }
 function toss(p,t){origin.set(p.x,1.4,p.z);boltStart=t;}
 return {draw,open,toss};
}