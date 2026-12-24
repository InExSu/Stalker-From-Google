/**
 * Three authored districts for the single continuous Zona map.
 * All dimensions are metres, floor y=0. Only wall footprints / major props block navigation.
 */
export function buildWest(w){
 const {THREE:T,scene,mat}=w;
 const b=(...args)=>w.box(...args),c=(...args)=>w.cyl(...args),sign=(...args)=>w.sign(...args);
 const solid=(x,y,z,sx,sy,sz,k)=>b(x,y,z,sx,sy,sz,k,{solid:true});
 const slab=(x,z,sx,sz,k='asphalt')=>b(x,.018,z,sx,.026,sz,k);
 const beam=(x,y,z,sx,sy,sz,k='rust')=>b(x,y,z,sx,sy,sz,k);
 const door=(x,z,width,normal='x',label,accent='amber')=>{
  if(normal==='x'){for(const d of [-1,1])beam(x,1.51,z+d*width/2,.27,3.02,.16);beam(x,3.03,z,.32,.27,width+.2);beam(x,.035,z,.5,.045,width-.1,accent);if(label)sign(label,x+.18,3.37,z,Math.min(width-.15,2.4),.25,Math.PI/2);}
  else{for(const d of [-1,1])beam(x+d*width/2,1.51,z,.16,3.02,.27);beam(x,3.03,z,width+.2,.27,.32);beam(x,.035,z,width-.1,.045,.50,accent);if(label)sign(label,x,3.37,z+.18,Math.min(width-.15,2.4),.25);}
 };
 function wallX(x,z1,z2,h=4,gap=null,k='concrete'){
  const intervals=gap?[[z1,gap[0]],[gap[1],z2]]:[[z1,z2]];
  for(const [a,d] of intervals){if(d-a<.08)continue;solid(x,h/2,(a+d)/2,.28,h,d-a,k);beam(x+(x<0?.16:-.16),.75,(a+d)/2,.055,1.5,d-a,'green');beam(x,h-.16,(a+d)/2,.35,.15,d-a,'rust');}
  if(gap)beam(x,(h+3.1)/2,(gap[0]+gap[1])/2,.28,Math.max(.05,h-3.1),gap[1]-gap[0],k);
 }
 function wallZ(z,x1,x2,h=4,gap=null,k='concrete'){
  const intervals=gap?[[x1,gap[0]],[gap[1],x2]]:[[x1,x2]];
  for(const [a,d] of intervals){if(d-a<.08)continue;solid((a+d)/2,h/2,z,d-a,h,.28,k);beam((a+d)/2,.75,z+.16,d-a,1.5,.055,'green');beam((a+d)/2,h-.16,z,d-a,.15,.35,'rust');}
  if(gap)beam((gap[0]+gap[1])/2,(h+3.1)/2,z,gap[1]-gap[0],Math.max(.05,h-3.1),.28,k);
 }
 function hall(x1,x2,z1,z2,{west,east,north,south,h=4.2,floor='tile',roof=true}={}){
  const x=(x1+x2)/2,z=(z1+z2)/2,sx=x2-x1,sz=z2-z1;
  slab(x,z,sx,sz,floor);wallX(x1,z1,z2,h,west);wallX(x2,z1,z2,h,east);wallZ(z1,x1,x2,h,south);wallZ(z2,x1,x2,h,north);
  if(west)door(x1,(west[0]+west[1])/2,west[1]-west[0]);if(east)door(x2,(east[0]+east[1])/2,east[1]-east[0]);if(north)door((north[0]+north[1])/2,z2,north[1]-north[0],'z');if(south)door((south[0]+south[1])/2,z1,south[1]-south[0],'z');
  if(roof){beam(x,h+.12,z,sx+.35,.24,sz+.35,'concreteDark');for(let zz=z1+1.25;zz<z2;zz+=3.0){beam(x,h-.22,zz,sx,.25,.19,'rust');beam(x,h-.43,zz,1.45,.14,.24,'black');beam(x,h-.51,zz,1.27,.065,.19,'amber');}}
  for(let zz=z1+.6;zz<z2;zz+=2.7){beam(x1+.18,h-.72,zz,.17,.22,2.52,'metal');beam(x2-.18,h-.72,zz,.17,.22,2.52,'metal');}
 }
 // Footprint covers the visible prop body; all interactive coordinates remain outside.
 function locker(x,z,wid=.75,h=1.98,depth=1.10,face=1){
  solid(x,h/2,z,wid,h,depth,'green');for(let yy=.36;yy<h-.12;yy+=.43){b(x+face*(wid/2+.01),yy,z,.035,.32,depth-.08,'black');b(x+face*(wid/2+.04),yy+.08,z,.06,.045,depth-.22,'steel');b(x+face*(wid/2+.07),yy+.01,z+.25,.045,.08,.08,'amber');}
 }
 function stack(x,z,sx=1.3,sz=1.0,h=1.0){
  solid(x,h/2,z,sx,h,sz,'wood');for(const off of [-.35,.35])beam(x+off*sx,h/2,z,sx*.055,h+.05,sz+.055,'rust');beam(x,h-.11,z,sx+.02,.08,sz+.02,'metal');
 }
 function console(x,z,face=0){
  // low-profile, no collision exactly on objective positions
  const dx=Math.sin(face),dz=Math.cos(face);solid(x,.52,z,.76,1.04,.60,'green');
  b(x+dx*.23,1.15,z+dz*.23,.53,.26,.18,'black',{ry:face});b(x+dx*.32,1.16,z+dz*.32,.46,.17,.035,'cyan',{ry:face});b(x,.97,z,.8,.075,.65,'steel');
 }
 function gantry(x,z,width,label,accent='amber'){
  for(const d of [-1,1]){solid(x+d*width*.5,2.5,z,.28,5,.34,'rust');beam(x+d*width*.5,.34,z,.64,.68,.64,'concreteDark');}
  beam(x,4.65,z,width+.3,.45,.44,'green');for(let i=-Math.floor(width/2)+1;i<width/2;i++)beam(x+i,4.48,z+.24,.44,.12,.06,i%2?accent:'black');sign(label,x,5.08,z+.13,width*.65,.46);
 }
 function pipe(x,y,z,len,axis='z',k='rust',rad=.13){
  c(x,y,z,rad,rad,len,k,{rx:axis==='z'?Math.PI/2:0,rz:axis==='x'?Math.PI/2:0});
  const n=Math.floor(len/2);for(let i=0;i<n;i++){const q=-len/2+.65+i*2;c(x+(axis==='x'?q:0),y,z+(axis==='z'?q:0),rad*1.35,rad*1.35,.14,'steel',{rx:axis==='z'?Math.PI/2:0,rz:axis==='x'?Math.PI/2:0});}
 }
 function bench(x,z,len=1.8){
  b(x,.58,z,len,.14,.58,'wood');for(const q of [-1,1])b(x+q*(len/2-.16),.27,z,.10,.53,.51,'rust');
 }
 function tree(x,z,h=4.8){
  c(x,h*.40,z,.11,.21,h*.8,'wood');c(x,h*.75,z,.06,0.12,h*.52,'wood');
  // Three low-poly, layered irregular crowns, use shared preexisting mottled moss material.
  for(const [dx,dz,dy,r] of [[-.5,.2,.1,.76],[.54,-.27,.52,.65],[.05,.15,1.05,.46]]){c(x+dx,h*.67+dy,z+dz,.10,r,1.39,'moss');}
 }
 function verge(x,z){
  for(let i=0;i<7;i++){const a=i*2.39+z;const xx=x+.48*Math.cos(a),zz=z+.52*Math.sin(a),h=.16+.18*(i%3);
  c(xx,h/2,zz,0,.033,h,'moss',{rx:Math.sin(a)*.23,rz:Math.cos(a)*.21});}
 }
 function junctionLight(x,z,color=0xddb06a){
  b(x,2.5,z,.115,5,.12,'rust');beam(x,4.87,z,1.2,.1,.13,'rust');beam(x+.47,4.75,z,.42,.18,.28,'black');beam(x+.47,4.63,z,.36,.065,.22,'amber');w.light(x+.47,4.48,z,color,2,10);
 }
 function vehicle(x,z,kind='truck',ry=0){
  const l=kind==='truck'?4.4:3.3,wide=kind==='truck'?1.9:1.55;
  // Axis-aligned footprints are used by design; caller leaves free bypass. 
  w.block(x,z,wide+.25,l+.25);const k=kind==='truck'?'green':'rust';
  beam(x,.71,z,wide,.42,l,k);beam(x,1.04,z+.91,wide-.13,.68,1.63,k);
  beam(x,1.62,z+.89,wide-.18,.48,1.38,k);
  beam(x,1.63,z+1.51,wide-.30,.37,.045,'glass');for(const d of [-1,1]){beam(x+d*(wide/2-.035),1.60,z+.9,.05,.38,.96,'glass');for(const zz of [z-l*.30,z+l*.33]){c(x+d*wide*.5,.43,zz,.43,.43,.26,'black',{rz:Math.PI/2});c(x+d*(wide*.5+.15),.43,zz,.25,.25,.055,'steel',{rz:Math.PI/2});}}
  if(kind==='truck'){beam(x,1.14,z-1.10,wide,.18,2.08,'wood');for(const d of [-1,1]){beam(x+d*(wide/2-.07),1.49,z-1.1,.12,.52,2.10,'rust');for(let i=0;i<3;i++)beam(x+d*wide/2,1.30,z-1.85+i*.71,.15,.64,.06,'metal');}}
  else beam(x,1.14,z-.64,wide-.17,.46,1.73,'rust');
  beam(x,.62,z+l/2,wide,.18,.20,'black');for(const d of [-1,1])beam(x+d*(wide/2-.22),1.06,z+l/2,.25,.19,.075,'amber');
 }
 function oldMotorbike(x,z){
  w.block(x,z,1.95,2.9);
  c(x,.50,z-1.0,.48,.48,.23,'black',{rz:Math.PI/2});c(x,.50,z+1.0,.48,.48,.23,'black',{rz:Math.PI/2});c(x+1.0,.50,z+.25,.48,.48,.23,'black',{rz:Math.PI/2});
  for(const zz of [z-1,z+1])c(x+.13,.50,zz,.34,.34,.07,'steel',{rz:Math.PI/2});c(x+1.14,.50,z+.25,.32,.32,.07,'steel',{rz:Math.PI/2});
  beam(x,.73,z,.26,.22,2.0,'rust');beam(x,1.13,z+.25,.62,.45,.86,'green');beam(x,1.09,z-.53,.50,.16,.71,'fabric');c(x,1.04,z+1.03,.055,.055,1.04,'steel',{rx:-.24});beam(x,1.59,z+.86,.98,.085,.11,'steel');c(x,1.28,z+1.17,.23,.23,.19,'amber',{rx:Math.PI/2});
  beam(x+.90,.81,z-.10,.78,.49,1.48,'green');beam(x+.90,1.10,z-.35,.67,.20,.71,'fabric');beam(x+.90,1.06,z+.45,.70,.18,.36,'steel');
 }
 // ANTHILL / industrial archive and resonator, (-38,24).
 slab(-39,23,36,29);slab(-38,22,6.6,31,'concreteDark');
 for(let z=11;z<40;z+=2.4){beam(-40.25,.04,z,.085,.025,.85,'amber');beam(-35.75,.04,z,.085,.025,.85,'amber');}
 gantry(-38,34,8,'МУРАВЕЙНИК / УЧЁТ', 'amber');gantry(-38,11.8,7.1,'МАШИННЫЙ ЗАЛ','cyan');
 // Left archive has open east doors to the central axis. Lower record annex is a genuine dead-end room.
 hall(-55.5,-44.3,21,31.8,{east:[23.1,27.0],h:4.15});sign('АРХИВ / ЛЕНТЫ',-44.08,3.46,25,2.5,.39,Math.PI/2);
 hall(-55.5,-44.3,10.4,20.0,{east:[14,18.1],h:4.05});sign('КАРТОТЕКА',-44.08,3.45,16,2.3,.36,Math.PI/2);
 for(const z of [22.2,24.5,29.8,11.8,14.2,18.6])locker(-54.88,z,1.02,2.35,1.58);
 for(const z of [22,30.7,11.6,19.1]){stack(-51.5,z,1.6,.9,.9);stack(-53.1,z,1.0,.9,.62);}
 bench(-48.9,29.0,2.45);beam(-50.0,1.35,29.0,1.3,.12,.24,'metal');for(let i=0;i<5;i++)beam(-50.5+i*.22,1.52,29.0,.17,.24,.31,i%2?'wood':'fabric');
 w.light(-49.3,3.35,25,0xffcb9a,2.5,9);w.light(-49.4,3.35,16,0xe9b585,2.2,9);
 w.prop('film',-48,25,'film');w.prop('badge',-49,16,'badge');
 // East resonator: north-facing wide doorway, contrasting green light.
 hall(-34.2,-24.4,12.0,21.1,{north:[-32.0,-27.5],h:4.85});sign('РЕЗОНАТОР',-29.75,3.58,21.26,2.8,.4);
 locker(-25.05,14.0,.75,2.1,1.33,-1);locker(-25.05,16.3,.75,2.1,1.33,-1);
 const rX=-32.7,rZ=14.6;
 solid(rX,.30,rZ,1.50,.6,1.5,'metal');c(rX,1.38,rZ,.47,.74,1.50,'glass');c(rX,1.36,rZ,.27,.27,1.36,'cyan');
 for(let y=.65;y<2.10;y+=.42)c(rX,y,rZ,.75,.75,.075,'steel');w.light(rX,1.58,rZ,0x68dccc,2.7,10);
 const field=new T.Group();scene.add(field);field.position.set(rX,1.6,rZ);for(let i=0;i<3;i++){const m=new T.Mesh(new T.TorusGeometry(.86+i*.15,.021,7,30),mat.cyan);m.rotation.set(Math.PI/2,i*.47,i*.65);field.add(m);}w.anim?.(t=>{field.rotation.y=t*.27;field.rotation.z=.12*Math.sin(t*.8);});
 w.prop('spark',-30,18,'spark');
 // Long three-part conveyor and numbered workshop rack. Side lane remains >3m.
 const convX=-31.7,convZ=30.3;solid(convX,.53,convZ,1.65,1.06,9.1,'green');
 beam(convX,1.1,convZ,1.78,.11,9.25,'black');for(let z=26.0;z<34.9;z+=.44)c(convX,1.17,z,.105,.105,1.79,'steel',{rz:Math.PI/2});
 for(const d of [-1,1]){beam(convX+d*.89,1.17,convZ,.14,.15,9.3,'amber');for(let z=26.2;z<35;z+=2.8)beam(convX+d*.82,.28,z,.19,.56,.27,'rust');}
 sign('ЦЕХ 02 / ЭТАК',-31.7,2.65,35.6,3,.43);
 stack(-29.1,37.7,2.1,1.4,1.1);vehicle(-25.9,32.0,'truck');stack(-52.3,36.3,1.8,1.25,.95);stack(-48.9,36.3,1.4,1.1,.7);
 console(-35.5,10.7);w.npc('anthillGuide',-38,30,'worker',.4);w.npc('operator',-38,10.5,'worker',0);
 for(const [x,z] of [[-56,37],[-21.9,37.6],[-57,14],[-22,13.7]]){tree(x,z,5.2);verge(x,z+.6);}
 junctionLight(-42.3,34.8);junctionLight(-35.7,19.8,0x9fe0c3);junctionLight(-22.8,24);
 // BLUNT BOLT / open motor depot, high gantry and closed machine hall.
 slab(39,23,36,29);slab(38,23,6.6,28,'concreteDark');
 gantry(38,35.7,8.2,'АВТОБАЗА / РМЗ','amber');gantry(38,11.8,7.8,'КОРДОН / ВОЗВРАТ','cyan');
 // Garages on the northern perimeter of the motor pool.
 hall(22.7,35.1,33.3,40.1,{south:[27.5,32.6],h:4.45,floor:'concreteDark'});
 sign('АВТОПАРК № 4',30.0,3.65,33.12,3,.39,Math.PI);
 vehicle(25.0,36.6,'truck');vehicle(33.0,36.7,'car');bench(27.5,32.1,2.2);
 w.light(30.2,3.26,35.,0xe9bd81,2.3,10);
 // Central splint position in open gravel, adjacent to non-blocking inspection table.
 bench(27.7,30.7,2.1);stack(26.0,28.5,1.4,1.1,.72);w.npc('splint',30,30,'worker',-.4);
 // Open east anomaly, bounded by visibly broken fence; route around the disk is open.
 const anomaly=new T.Group();scene.add(anomaly);anomaly.position.set(48,0.13,22);
 c(48,.045,22,2.0,2.0,.06,'concreteDark');for(let i=0;i<8;i++){const a=i*Math.PI/4;b(48+2.03*Math.cos(a),.12,22+2.03*Math.sin(a),.36,.18,.22,'amber',{ry:-a});}
 for(let i=0;i<3;i++){const ring=new T.Mesh(new T.TorusGeometry(1.0+i*.24,.026,7,42),mat.cyan);ring.rotation.set(Math.PI/2,0,i);ring.position.y=.2+i*.33;anomaly.add(ring);}w.anim?.(t=>{anomaly.rotation.y=t*.16;const f=.94+.055*Math.sin(t*2);anomaly.scale.set(f,1,f);});
 w.light(48,1.4,22,0x6fdad5,2.8,9);w.prop('spring',48,22,'artifact');
 stack(54.9,26.8,1.6,1.4,.85);vehicle(54.9,32.7,'truck');stack(44.0,35.8,1.65,1.2,.8);
 // Pendulum workshop: wide northern door, secondary western door permits loop.
 hall(44.0,56.2,10.0,19.5,{north:[47.4,52.7],west:[13.0,16.5],h:5.7,floor:'concrete'});
 sign('ЦЕХ / ЦЕНТУРИОН',50.05,3.53,19.67,3.2,.42);
 locker(55.48,12.2,1.0,2.5,1.8,-1);locker(55.48,16.9,1.0,2.5,1.8,-1);
 const penX=52.6,penZ=14.3;
 solid(penX,.3,penZ,1.5,.6,1.5,'steel');for(const d of [-1,1])solid(penX+d*.73,2.16,penZ,.13,3.4,.17,'rust');beam(penX,3.85,penZ,1.65,.18,.26,'rust');
 const pendulum=new T.Group();scene.add(pendulum);pendulum.position.set(penX,3.65,penZ);
 const rod=new T.Mesh(new T.CylinderGeometry(.042,.042,2.2,9),mat.steel);rod.position.y=-1.1;pendulum.add(rod);
 const bob=new T.Mesh(new T.IcosahedronGeometry(.28,1),mat.cyan);bob.position.y=-2.2;pendulum.add(bob);w.anim?.(t=>pendulum.rotation.z=Math.sin(t*1.35)*.21);
 w.light(52.6,2.3,14.3,0x6fced6,2.8,9);w.prop('pendulum',50,14,'artifact');
 console(46.1,11.2);w.npc('boltov',38,12,'worker',0);console(40.2,13.2);
 junctionLight(21.9,25);junctionLight(38.4,30.3);junctionLight(42.4,22.9,0xc3ebd2);tree(56.3,39.0,5.3);tree(24.4,12.1,4.7);verge(22.0,12.9);verge(55.4,22.7);
 // ZED / department-store basement represented by enclosed ground-floor hall, warehouse, road.
 slab(-39,-21.5,36,31);slab(-38,-21.2,6.5,31,'concreteDark');
 gantry(-38,-8,8.0,'РАДУГА / ПОДВАЛ','red');gantry(-46,-33,7.2,'АЗС / СУМЕРКИ','amber');
 // Left warehouse has open east door and closed western end. Courier has space on all sides.
 hall(-55.6,-43.1,-25.5,-15.0,{east:[-22.8,-17.6],h:4.0,floor:'tile'});
 sign('РАДУГА / СКЛАД',-42.94,3.43,-20.3,2.6,.34,Math.PI/2);
 for(const z of [-24.3,-21.15,-17.05])locker(-54.92,z,.9,2.15,1.65);
 for(const [x,z] of [[-52,-23.7],[-52,-16.3],[-46,-24.0]])stack(x,z,1.4,1.2,.94);
 bench(-49.2,-16.6,2.2);w.npc('courier',-48,-20,'worker',.6);
 // Red-lit entrance desk, deliberate offset table and monitors.
 w.npc('zed',-38,-10,'worker',-.45);console(-40.9,-11.15);bench(-42.0,-8.8,1.5);w.light(-39.6,2.5,-10.65,0xee7455,2.9,9);
 // Case hall is traversable west to east, allowing two independent entrances.
 hall(-35.0,-23.2,-30.6,-19.2,{east:[-26.7,-22.2],west:[-27.5,-22.3],h:4.4,floor:'tile'});
 sign('ЗОЛОТОЙ КЕЙС',-29.3,3.65,-19.04,2.6,.35);
 for(const x of [-33.2,-30.3,-26.4]){stack(x,-29.3,1.18,1.06,.87);beam(x,2.7,-29.85,1.27,.15,.17,'rust');}
 locker(-24.0,-21.0,.8,2.05,1.14,-1);w.light(-30,2.8,-25,0xffc66c,3.0,8);w.prop('zedCase',-30,-25,'case');
 // Pizza table and sidecar beside the dusk road; interaction point stays on walkway.
 oldMotorbike(-48.3,-30.1);
 solid(-43.8,.55,-30.7,1.50,1.1,1.07,'wood');beam(-43.8,1.13,-30.7,1.57,.10,1.15,'wood');
 c(-43.8,1.21,-30.7,.45,.45,.08,'amber');for(let i=0;i<6;i++){const a=i*Math.PI/3;c(-43.8+.26*Math.cos(a),1.26,-30.7+.26*Math.sin(a),.065,.065,.024,'red');}
 bench(-43.8,-32.0,1.6);w.prop('zedRoad',-46,-29,'bike');
 stack(-54.5,-31.2,1.6,1.25,.85);vehicle(-52.8,-12.1,'car');stack(-25.7,-9.6,1.3,.96,.8);
 junctionLight(-42.5,-13.7,0xfbb17b);junctionLight(-37.1,-33.5,0xe5c389);junctionLight(-21.7,-24.5,0xe6a16c);w.light(-44.1,3.4,-20.5,0xc5ddc8,2.5,10);
 for(const [x,z] of [[-56.5,-9],[-55.6,-33.8],[-22.3,-36.0],[-21.7,-8.7]]){tree(x,z,5);verge(x,z+.7);}
}
