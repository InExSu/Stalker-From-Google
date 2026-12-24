// North arc of the original Zona Krinzha map. All geometry is procedural and
// is built in world coordinates; the stations are not independent scenes.
export function buildNorth(w) {
  const {THREE:T,scene,mat}=w, pi=Math.PI;
  const B=(x,y,z,sx,sy,sz,k,solid=false,ry=0)=>w.box(x,y,z,sx,sy,sz,k,{solid,ry});
  const C=(x,y,z,rt,rb,h,k,solid=false,rx=0,rz=0)=>w.cyl(x,y,z,rt,rb,h,k,{solid,rx,rz});
  const S=(s,x,y,z,sx,sy,ry=0,c='#ecd3a0')=>w.sign(s,x,y,z,sx,sy,ry,c);
  let seed=381722;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Real-world scale surface details use one draw call per material and shape.
  const instanceSets=new Map();
  function det(x,y,z,sx,sy,sz,k,rx=0,ry=0,rz=0) {
    if(!instanceSets.has(k))instanceSets.set(k,[]);
    instanceSets.get(k).push([x,y,z,sx,sy,sz,rx,ry,rz]);
  }
  function finishDetails(){
    const geom=new T.BoxGeometry(1,1,1), tmp=new T.Object3D();
    for(const [k,list] of instanceSets) {
      if(!mat[k]||!list.length)continue;
      const mesh=new T.InstancedMesh(geom,mat[k],list.length);
      list.forEach(([x,y,z,sx,sy,sz,rx,ry,rz],i)=>{
        tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);
        tmp.updateMatrix(); mesh.setMatrixAt(i,tmp.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;scene.add(mesh);
    }
  }
  function mesh(geo,k,x,y,z,rx=0,ry=0,rz=0){
    const m=new T.Mesh(geo,typeof k==='string'?mat[k]:k);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.receiveShadow=true;scene.add(m);return m;
  }
  function trim(x,z,sx,sz,k='concreteDark') {
    // Layered foundation just above the local flat grade.
    B(x,.035,z,sx,.07,sz,k);
    B(x,.08,z,sx-.25,.02,sz-.25,'concrete');
  }
  function column(x,z,h=4,k='concrete') {
    B(x,h/2,z,.49,h,.49,k,true);
    B(x,.17,z,.83,.34,.83,'concreteDark');
    B(x,h-.16,z,.85,.30,.85,'metal');
    for(let i=0;i<4;i++){const dx=i%2?.28:-.28,dz=i<2?.28:-.28;det(x+dx,.37,z+dz,.09,.07,.09,'rust');}
  }
  function windowPanel(x,y,z,sx,sy,ry=0) {
    // Dirty glazing and a deep reveal: even a window is recognizable at a distance.
    B(x,y,z,sx+.2,sy+.2,.19,'metal',false,ry);
    B(x,y,z+.13*Math.cos(ry),sx,sy,.06,'glass',false,ry);
    const cos=Math.cos(ry),sin=Math.sin(ry);
    for(let i=-1;i<=1;i++)det(x+i*sx/3*cos,y,z-i*sx/3*sin,.06,sy,.09,'rust',0,ry,0);
    det(x,y,z,sx,.09,.1,'rust',0,ry,0);
  }
  function cabinet(x,z,k='metal',ry=0,h=1.6){
    B(x,h/2,z,.95,h,.66,k,true,ry);
    B(x,h*.7,z+.35*Math.cos(ry),.72,.47,.04,'black',false,ry);
    B(x,h*.7,z+.375*Math.cos(ry),.56,.31,.05,'glass',false,ry);
    const c=Math.cos(ry),s=Math.sin(ry);
    det(x-.25*c,h*.4,z+.37*c+.25*s,.07,.07,.08,'amber',0,ry,0);
    det(x+.24*c,h*.4,z+.37*c-.24*s,.07,.07,.08,'red',0,ry,0);
    for(let i=0;i<5;i++)det(x,h*.23+i*.05,z+.36*c,.68,.022,.03,'concreteDark',0,ry,0);
  }
  function wallX(x,z,length,h=3.4,k='concrete') { B(x,h/2,z,.40,h,length,k,true); }
  function wallZ(x,z,length,h=3.4,k='concrete') { B(x,h/2,z,length,h,.40,k,true); }
  function overhead(x,z,wid,dep,h=4.2,k='metal') {
    B(x,h,z,wid,.22,dep,k);
    for(let k0=-wid/2+.5;k0<wid/2;k0+=2)det(x+k0,h-.19,z,.08,.19,dep,'rust');
  }
  function ring(x,y,z,r,thick,k,rx=0,ry=0){
    return mesh(new T.TorusGeometry(r,thick,10,44),k,x,y,z,rx,ry);
  }
  function pipe(x,y,z,r,len,axis='z',k='rust') {
    C(x,y,z,r,r,len,k,false,axis==='z'?pi/2:0,axis==='x'?pi/2:0);
  }
  function debris(x,z,rx,rz,n){
    for(let i=0;i<n;i++){
      const xx=x+(noise()-.5)*rx,zz=z+(noise()-.5)*rz,s=.13+noise()*.58;
      det(xx,.055+s*.13,zz,s,.10+s*.12,s*(.42+noise()),i%4?'concreteDark':'rust',noise()*.2,noise()*pi,noise()*.17);
    }
  }
  function signalLamp(x,y,z,k='amber') {
    B(x,y,z,.22,.28,.20,'black');
    B(x,y,z+.12,.14,.15,.06,k);
  }

  // ── НЕТ ВРЕМЕНИ: rail platform, inaccessible carriage terminus, time anomaly. ──
  // Main pedestrian lane at x=38, broad east-west platform at z=-24.
  trim(38,-21,34,30,'asphalt');
  // Arrival kiosk and platform canopy; side columns keep clear of the main walk.
  trim(38,-12,16,6.6);
  for(const x of [30.9,45.1])for(const z of [-8.7,-14.5])column(x,z,3.8,'metal');
  overhead(38,-11.6,15.2,6.4,4.0,'metal');
  B(38,3.25,-8.4,10.6,.52,.33,'concreteDark');
  S('НЕТ ВРЕМЕНИ  •  СТАНЦИЯ 00:00',38,3.23,-8.2,10.0,.43,0,'#e3cf9d');
  // A station clock with animated hands and tarnished brass face.
  const clockFace=mesh(new T.CircleGeometry(.87,48),'concreteDark',38,4.68,-8.26);
  ring(38,4.68,-8.2,.88,.07,'metal');
  ring(38,4.68,-8.15,.76,.018,'amber');
  for(let i=0;i<12;i++){
    const t=i*pi/6;
    det(38+Math.sin(t)*.67,4.68+Math.cos(t)*.67,-8.09,.033,.11,.025,'wood',0,0,-t);
  }
  const clockHand=(len,k)=>{
    const g=new T.Group();g.position.set(38,4.68,-8.02);
    const bar=new T.Mesh(new T.BoxGeometry(.046,len,.035),mat[k]);bar.position.y=len/2;g.add(bar);scene.add(g);return g;
  };
  const hand=clockHand(.63,'amber'),hour=clockHand(.39,'metal');
  w.anim?.(t=>{hand.rotation.z=-t*.8;hour.rotation.z=-t*.058;});
  w.npc('clockkeeper',38,-10,'worker',pi);
  S('БЮРО УТЕРЯННОГО ВРЕМЕНИ',31.6,1.95,-15.0,5.1,.42,pi/2);
  cabinet(30.8,-12.1,'rust',pi/2);
  // Ticket room to the west: a half-open masonry shell with real corner returns.
  trim(25,-15.7,8.5,12.0,'concreteDark');wallX(21.3,-15.7,12.2,3.4,'brick');
  wallZ(25,-9.6,7.8,3.4,'brick');wallZ(23.2,-21.6,4.1,3.4,'brick');
  wallX(29.1,-13.1,6.0,3.4,'brick');
  overhead(25.2,-15.4,8.0,11.8,3.65,'metal');
  windowPanel(29.4,2.0,-12.6,2.1,1.1,pi/2);S('КАССА ЗАКРЫТА. ВОЗВРАТА НЕТ.',25,1.9,-9.35,6.1,.40,0);
  B(24.6,.57,-13.7,3.0,.96,1.25,'wood',true);cabinet(23,-17,'rust',pi/2);
  w.light(25,2.8,-15.5,0xf0af6c,1.5,6);
  // Rail line and worn carriage on right. Accessible platform runs beside it.
  for(const x of [53.0,55.25]){
    B(x,.15,-21.6,.14,.13,30.4,'steel');
    B(x,.055,-21.6,.35,.08,30.4,'rust');
  }
  for(let z=-36.3;z<-6.8;z+=.78){
    det(54.1,.055,z,3.23,.12,.27,'wood');
    for(const x of [53,55.25])det(x,.14,z,.23,.05,.27,'metal');
  }
  trim(49.8,-21.5,5.2,26.8,'concreteDark');
  // Rail carriage is a stationary architectural shell, not a moving scene.
  const cx=54.1,cz=-21.8;
  B(cx,.72,cz,3.2,.7,19.5,'metal',true);
  B(cx,3.78,cz,3.3,.28,19.7,'rust');
  B(cx+.0,2.36,cz-9.75,3.24,2.78,.19,'metal',true);
  B(cx+.0,2.36,cz+9.75,3.24,2.78,.19,'metal',true);
  // Long eastern wall and western doorway intervals.
  B(cx+1.6,1.38,cz,.20,.74,19.6,'rust',true);
  B(cx+1.6,3.37,cz,.20,.67,19.6,'green');
  for(let z=cz-8.5;z<=cz+8.5;z+=2.8){
    B(cx+1.60,2.42,z,.17,1.5,.20,'metal');
    windowPanel(cx+1.64,2.58,z+1.04,1.71,1.03,pi/2);
  }
  for(const [z,len] of [[cz-7.9,3.8],[cz-1.6,3.6],[cz+4.4,4.0],[cz+8.7,1.6]]){
    B(cx-1.60,1.47,z,.22,1.0,len,'green',true);
    B(cx-1.60,3.39,z,.22,.65,len,'rust');
    for(let q=z-len/2+.35;q<z+len/2;q+=1.65)windowPanel(cx-1.59,2.55,q,1.15,.9,-pi/2);
  }
  for(const z of [cz-7.2,cz+7.0]){
    for(const x of [cx-1.34,cx+1.34]) {
      C(x,.31,z,.40,.40,.17,'black',false,0,pi/2);
      C(x,.31,z,.23,.23,.19,'steel',false,0,pi/2);
    }
  }
  B(cx-1.3,1.10,-19.8,1.1,.21,1.7,'steel');
  S('ПОЕЗД № 0000 / РЕЙС ОТМЕНЁН',cx-1.72,3.24,-20.3,5.2,.42,-pi/2,'#ffd3a0');
  // Rotating advertisements made from original typography and animated timing; static
  // plates do not disappear into another scene, they are visible along the platform.
  const ads=['ПОДПИСКА НА ПОДПИСКУ','ОПТИМИЗАЦИЯ СНА 200%','СДАЁМ ВСЕЛЕННУЮ','КРЕДИТ НА КРЕДИТ','ОЦЕНИТЕ ВЫЖИВАНИЕ','ЕЩЁ СОГЛАШЕНИЕ'];
  const boards=[];
  for(let i=0;i<6;i++) {
    const z=-10.4-i*4.15;
    B(44.6,1.44,z,.18,2.86,.18,'rust',true);
    B(44.6,2.46,z,.18,1.3,2.55,'metal');
    S(ads[i],44.46,2.5,z,2.40,.77,-pi/2,i%2?'#f6b660':'#99dece');
    const material=new T.MeshStandardMaterial({color:0x9aca9e,emissive:0x4ab5a4,emissiveIntensity:.7,roughness:.65});
    const b=mesh(new T.BoxGeometry(.035,.055,2.29),material,44.47,1.84,z);
    boards.push(b);
  }
  w.anim?.(t=>boards.forEach((b,i)=>{b.material.emissiveIntensity=.20+.8*Math.max(0,Math.sin(t*1.6-i*1.4));}));
  // An anomalous woven carpet lowered through a steel circular frame, on the platform.
  // Leave x=48,z=-23 entirely walkable from west and south.
  B(48.5,.065,-24.3,4.1,.12,3.0,'concreteDark');
  const carpet=mesh(new T.BoxGeometry(3.35,.055,1.94),'fabric',48.1,.16,-23.9);
  for(let j=0;j<12;j++){
    det(46.58+j*.28,.201,-23.9,.05,.011,1.82,j%3===0?'rust':'amber');
  }
  for(const x of [46.48,49.70])for(const z of [-24.78,-23.02])det(x,.21,z,.25,.015,.15,'metal');
  for(let j=0;j<8;j++){
    const z=-24.64+j*.21;
    det(46.46,.18,z,.12,.025,.02,'fabric');det(49.74,.18,z,.12,.025,.02,'fabric');
  }
  const portal=ring(48.3,1.74,-25.5,1.56,.13,'rust');
  ring(48.3,1.74,-25.45,1.37,.038,'cyan');
  for(const x of [46.82,49.78])B(x,.85,-25.6,.24,1.7,.3,'steel',true);
  const portalArc=ring(48.3,1.74,-25.40,.98,.028,'amber',0,0);
  w.anim?.(t=>{portalArc.rotation.y=Math.sin(t*.6)*.18;portalArc.scale.setScalar(1+.075*Math.sin(t*1.7));});
  w.light(48.3,1.8,-24.6,0x68d5dd,2.8,6.0);
  S('КОВЁР-ПОРТАЛ',48.3,3.57,-25.50,3.12,.42,0,'#9bebe9');
  w.prop('timePortal',48,-23,'artifact');
  // Archive's red button: ironic terminus, reachable from x=28 and z=-25.
  trim(28,-30,10.6,10.8,'concreteDark');
  wallX(22.9,-30,10.5,3.35,'concrete');
  wallZ(28,-35.3,10.6,3.35,'concrete');
  wallX(33.1,-32.6,5.6,3.35,'concrete');
  wallZ(25,-24.7,4.4,3.35,'concrete'); // open front entrance from x=28.7.
  overhead(28,-32.4,10.7,5.6,3.6,'metal');
  B(28,1.1,-30.8,2.8,1.15,.85,'metal',true);
  C(28,1.76,-30.8,.29,.36,.19,'red');C(28,1.63,-30.8,.45,.45,.10,'black');
  S('АРХИВ A1 / НАЖМИ СРОЧНО',28,2.44,-30.66,4.65,.53,0,'#e6b996');
  S('ВРЕМЯ ВЫШЛО',28,1.99,-34.99,5.63,.65,0,'#ffb08a');
  w.light(27,2.55,-32,0xfb8660,2,7);
  w.prop('timeButton',28,-29,'terminal');
  // A closed rail buffer is a legible genuine dead-end, with an alternate route nearby.
  B(54.15,.55,-36.8,3.6,1.1,.75,'rust',true);B(54.15,1.18,-36.8,3.6,.21,.19,'metal');
  S('ТУПИК',54.15,1.71,-36.47,2,.48,0,'#ffab70');
  debris(55,-34.7,3.4,3.2,13);debris(22.8,-23.5,2.5,2.9,11);

  // ── СКИДКА НАКИДКИ: weathered cooling apparatus / three diagnostics. ──
  // x≈0 (±2.9 metres) is reserved for a completely open north-south walkway.
  trim(0,-12.5,29.4,33.2,'concreteDark');
  for(let z=-28;z<=4;z+=2.8){
    det(0,.097,z,.16,.018,1.1,'amber');
    det(-2.87,.097,z,.08,.02,2.7,'metal');det(2.87,.097,z,.08,.02,2.7,'metal');
  }
  // Gate supports, open central approach and signage readable from south.
  for(const x of [-4.6,4.6])column(x,2.2,4.9);
  B(0,4.58,2.2,10.0,.63,.78,'concrete');
  B(0,4.27,2.2,8.8,.15,.83,'rust');
  S('СКИДКА НАКИДКИ   •   УЗЕЛ № 90',0,4.64,2.65,8.2,.47,0);
  // Cloak desk / registration on south-west side, open towards central walk.
  trim(-9.0,-1.7,9.3,8.0);
  wallX(-13.55,-1.7,8,3.2);wallZ(-9.0,2.3,9.2,3.2);
  wallZ(-11.8,-5.7,3.6,3.2);
  overhead(-9.15,-1.75,9.2,8.3,3.50,'metal');
  B(-10.0,.76,-2.0,2.8,1.52,.88,'metal',true);
  B(-10.0,1.52,-2.0,2.88,.085,.99,'wood');
  cabinet(-12.2,-3.9,'rust',pi/2,1.5);
  S('РЕГИСТРАТУРА / −90%',-9.2,2.50,1.99,5.8,.50,pi,'#f3bf85');
  // Hanging protective cape, a folded cloth silhouette under the awning.
  B(-11.5,2.72,-.3,2.45,.09,.11,'rust');
  const clothMat=mat.fabric;
  const cloakMesh=new T.Mesh(new T.PlaneGeometry(1.0,1.60,14,18),clothMat);
  const verts=cloakMesh.geometry.attributes.position;
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),y=verts.getY(i);verts.setX(i,x*(.66+.23*(.8-y)));verts.setZ(i,.1*Math.cos(x*21)+.026*Math.sin(y*17+x*11));
  }
  cloakMesh.geometry.computeVertexNormals();cloakMesh.material=clothMat;cloakMesh.position.set(-11.8,1.84,-.3);scene.add(cloakMesh);
  w.npc('cloakDesk',-7,-2,'worker',-pi/2);
  w.light(-9.0,2.8,-1.0,0xffb978,2.1,8);
  // Monumental cooling tower. Engineering-like abstract silhouette, fictional equipment.
  C(7.7,.35,-6.9,3.55,3.7,.7,'concreteDark',true);
  C(7.7,1.85,-6.9,2.35,3.2,2.3,'concrete',true);
  C(7.7,4.45,-6.9,1.80,2.35,2.9,'concrete',true);
  C(7.7,7.92,-6.9,2.7,1.8,4.05,'concrete',true);
  C(7.7,10.18,-6.9,2.9,2.9,.40,'metal');
  C(7.7,10.41,-6.9,2.53,2.53,.10,'black');
  ring(7.7,10.44,-6.9,2.12,.042,'cyan',pi/2,0);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    B(7.7+Math.sin(a)*3.05,.95,-6.9+Math.cos(a)*3.05,.24,1.9,.34,'rust',false,a);
    B(7.7+Math.sin(a)*2.46,3.01,-6.9+Math.cos(a)*2.46,.16,.13,.30,'steel',false,a);
    B(7.7+Math.sin(a)*2.64,9.85,-6.9+Math.cos(a)*2.64,.18,.18,.25,'rust',false,a);
  }
  // Exterior service ladder, bands and pipe routes, decorative only.
  for(const x of [9.44,10.04])B(x,5.22,-6.03,.095,9.10,.10,'rust');
  for(let y=.8;y<9.5;y+=.38)det(9.74,y,-5.99,.64,.065,.09,'steel');
  pipe(7.7,.58,-10.6,.32,4.0,'z','metal');
  pipe(10.2,2.7,-9.0,.22,4.5,'y','rust');
  pipe(12.6,4.80,-6.9,.22,4.9,'x','rust');
  S('ГРАНИЦА ФОНА',7.7,1.68,-3.37,3.65,.49,0,'#f6d69d');
  for(const x of [5.4,10])signalLamp(x,2.42,-3.96,'red');
  w.light(7.7,8.8,-6.9,0x54f0ca,2.8,11);
  // Two distinctive diagnostic workshops, open toward the main aisle. Horizontal
  // x=±16 access at z=-12 is unblocked; every room is visible from its inner doorway.
  function diagRoom(cx,z,side,id,label,color,k='concrete') {
    // cx = ±10. Outer wall with an interval around (-12) so side access survives.
    trim(cx,z,8.7,9.1,'concreteDark');
    const xx=cx+side*4.12;
    wallX(xx,z,9.0,3.75,k);wallZ(cx,z-4.45,8.7,3.75,k);
    wallZ(cx+side*1.6,z+4.45,5.5,3.75,k);
    // two short fronts, with a large 4.5m centre opening towards main avenue
    wallX(cx-side*4.12,z-3.40,2.1,3.75,k);
    wallX(cx-side*4.12,z+3.40,2.1,3.75,k);
    overhead(cx,z,8.9,9.3,4.03,'metal');
    for(const q of [-3.1,3.1])column(cx+side*3.2,z+q,3.65,'metal');
    const stationX=cx+side*2.35;
    cabinet(stationX,z-2.7,'rust',side>0?-pi/2:pi/2);
    C(stationX,.84,z,.58,.68,1.66,'steel',true);
    C(stationX,1.72,z,.92,.72,.24,'metal');
    const globe=mesh(new T.SphereGeometry(.44,24,16),color===0xf6a45e?'amber':'cyan',stationX,2.11,z);
    const hoop=ring(stationX,2.15,z,.84,.065,'metal',pi/2);
    ring(stationX,2.15,z,.71,.023,color===0xf6a45e?'amber':'cyan',pi/2);
    w.anim?.(t=>{globe.position.y=2.14+.09*Math.sin(t*1.6+cx);hoop.rotation.z=t*.08;});
    for(let j=-2;j<=2;j++)pipe(cx+side*2.6,.52,z+j*.44,.069,2.8,'x','rust');
    S(label,cx-side*4.35,2.62,z,4.7,.58,side>0?-pi/2:pi/2,color===0xf6a45e?'#f6c092':'#b2f3da');
    w.light(cx,3.1,z,color,3.2,8);
    w.prop(id,cx,z,'sample');
  }
  diagRoom(-10,-16,-1,'scanNorth','01  /  ТЕПЛОВОЙ МОДУЛЬ',0xf6a45e,'concreteDark');
  diagRoom(10,-16,1,'scanEast','02  /  КОНТУР ДАТЧИКА',0x66d7d0,'concrete');
  // Third open diagnostic bay. Both x±3 entrances lead to the northern lab.
  trim(0,-26,11.5,6.6);
  for(const x of [-5.0,5.0])for(const z of [-23.0,-29.0])column(x,z,4.2,'metal');
  B(0,4.16,-23,10.7,.32,.5,'steel');B(0,4.16,-29,10.7,.32,.5,'steel');
  // open roof keeps the sky and looming X-9 entrance visible.
  for(const x of [-4.89,4.89]){
    B(x,.4,-26,.33,.79,4.9,'concreteDark',true);
    for(let y=.9;y<2.8;y+=.40)pipe(x,y,-26,.07,5.3,'z','rust');
    cabinet(x- Math.sign(x)*.63,-27.9,'green',Math.sign(x)*-pi/2,1.42);
  }
  const south=ring(0,2.95,-27.0,1.36,.10,'rust');
  ring(0,2.95,-26.91,1.17,.044,'cyan');
  const flux=ring(0,2.95,-26.84,.87,.023,'amber');
  w.anim?.(t=>{flux.rotation.y=t*.32;flux.scale.setScalar(.91+.14*Math.sin(t*1.2));});
  S('03  /  СТАНЦИЯ',0,4.43,-23,4.8,.43,0,'#d7eacc');
  B(0,.11,-26,2.28,.19,1.82,'metal'); // walkable low plinth
  w.prop('scanSouth',0,-26,'sample');
  w.light(0,3.5,-26,0x5ab6f5,2.5,8);
  // Council lectern, distinct from diagnostic points: decision about the cloak.
  trim(10.3,-27.3,8.9,7.0,'concreteDark');
  wallZ(10.5,-30.7,9.0,3.9,'metal');wallX(14.9,-27.4,6.7,3.9,'concrete');
  overhead(11.9,-28.3,6.4,4.8,4.1,'metal');
  B(9.9,1.0,-27.4,3.2,2.0,.66,'metal',true);
  windowPanel(9.9,1.48,-26.95,2.4,.84,0);
  for(let q=0;q<5;q++)signalLamp(8.7+q*.58,.64,-27.03,q===2?'red':'amber');
  S('КОНСТИТУЦИЯ-7',10.1,3.0,-30.46,6.7,.63,0,'#d6e8cd');
  w.npc('council',6,-26,'worker',-pi/2);
  w.light(10.3,2.9,-28.6,0xd1e8a4,1.6,7);
  debris(-14,-10,2.4,4.6,9);debris(14.7,-21.9,1.8,4.1,12);

  // ── Х-9: monumental concrete laboratory, accessible as a single interior. ──
  // Open southern vestibule x[-4.3,4.3] and side entrances around z=-47.
  trim(0,-49.1,29.0,29.4,'concreteDark');
  // Recessed facade, broken concrete joints and a wide central airlock.
  for(const x of [-9.87,9.87]){
    B(x,2.68,-34.8,9.1,5.36,1.04,'concrete',true);
    B(x,.43,-34.17,9.4,.86,.27,'concreteDark');
    for(let u=-3.6;u<3.8;u+=2.5)B(x+u,2.52,-34.13,.14,4.5,.20,'rust');
  }
  for(const x of [-4.42,4.42])column(x,-35.08,5.5,'concreteDark');
  B(0,5.17,-34.8,10.1,.88,1.02,'concrete');
  B(0,4.64,-34.68,9.3,.22,.9,'metal');
  S('ЛАБОРАТОРИЯ Х-9   //   УРОВЕНЬ ЯДРА',0,5.32,-34.16,9.6,.53,0,'#bde6d6');
  for(const x of [-3.4,3.4])signalLamp(x,3.85,-34.08,'red');
  // Side walls segmented around the two entrances. Fixed rear wall ends the map.
  for(const x of [-14.45,14.45]){
    wallX(x,-39.90,9.3,5.4,'concrete');
    wallX(x,-56.15,13.8,5.4,'concrete');
    for(const z of [-36.5,-42.4,-51.8,-58.6,-62.2]){
      column(x-Math.sign(x)*.38,z,5.57,'concreteDark');
      B(x-Math.sign(x)*.12,2.28,z,.19,2.84,.19,'rust');
    }
    S('СЛУЖЕБНЫЙ ПРОХОД',x,3.85,-47.0,4.0,.45,x>0?pi/2:-pi/2,'#dae9cb');
  }
  wallZ(0,-63.55,29.35,5.4,'concreteDark');
  // Vault roof: elevated side sections and longitudinal supports; open central
  // skylight avoids the darkness/point-light overload of a 100% closed concrete box.
  overhead(-9.0,-49,10.7,27.7,5.55,'concreteDark');
  overhead(9.0,-49,10.7,27.7,5.55,'concreteDark');
  for(const z of [-37.0,-43.1,-51.6,-60.9]){
    B(0,5.82,z,28.7,.48,.72,'metal');
    B(0,5.49,z,27.8,.16,.58,'rust');
    for(const x of [-8.2,8.2]){
      // columns kept outside main and office access line; points at ±7 remain free.
      if(z!==-51.6&&z!==-60.9)column(x,z,5.70,'metal');
    }
  }
  // Services and cable runs below the ceiling, with strip lights.
  for(const x of [-10.4,-12.2,10.4,12.2]){
    pipe(x,4.92,-48.9,.19,27.65,'z',x%2?'rust':'steel');
    for(let z=-61;z<-36;z+=3.8)det(x,5.16,z,.49,.09,.32,'metal');
  }
  for(const x of [-4.9,4.9])for(const z of [-38.5,-44.3,-50.3,-57.2,-61.1]){
    B(x,4.98,z,.31,.10,1.42,'black');B(x,4.89,z,.23,.05,1.18,'cyan');
  }
  // Greenish guide marks and drainage in floor; center remains wide and unobstructed.
  for(let z=-61.8;z<-35;z+=2.3){
    det(-3.1,.103,z,.10,.018,2.18,'amber');det(3.1,.103,z,.10,.018,2.18,'amber');
    for(const x of [-6.0,6.0])det(x,.101,z,.38,.023,.20,'steel');
  }
  for(const x of [-10.5,10.5]){
    for(const z of [-39.4,-43.7]){
      cabinet(x,z,'metal',x<0?pi/2:-pi/2,2.10);
    }
  }
  // Central core: accessible interaction in front (0,-46), cylindrical luminous
  // enclosure behind it, an artificial lattice rather than any real dangerous device.
  C(0,.30,-49.1,2.17,2.33,.60,'concreteDark',true);
  C(0,.83,-49.1,1.93,2.05,.48,'steel',true);
  const shell=mesh(new T.CylinderGeometry(1.51,1.51,2.37,40,1,true),'glass',0,2.22,-49.1);
  shell.material=new T.MeshPhysicalMaterial({color:0x9bd5c9,metalness:.10,roughness:.16,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});shell.castShadow=false;shell.receiveShadow=false;shell.renderOrder=2;
  for(let i=0;i<8;i++){
    const a=i*pi/4;
    C(Math.sin(a)*1.69,2.27,-49.1+Math.cos(a)*1.69,.105,.105,3.0,'metal');
    B(Math.sin(a)*1.9,3.46,-49.1+Math.cos(a)*1.9,.73,.11,.11,'rust',false,-a);
  }
  C(0,3.57,-49.1,1.85,1.98,.31,'metal');
  C(0,3.86,-49.1,1.23,1.58,.26,'steel');
  ring(0,1.33,-49.1,1.57,.087,'cyan',pi/2);
  ring(0,3.35,-49.1,1.59,.055,'cyan',pi/2);
  const coreMat=new T.MeshStandardMaterial({color:0x5fcac1,emissive:0x44e7d4,emissiveIntensity:1.55,metalness:.18,roughness:.35});
  const orb=mesh(new T.IcosahedronGeometry(.80,2),coreMat,0,2.32,-49.1);
  const a1=ring(0,2.32,-49.1,1.22,.038,'amber',.7,0);
  const a2=ring(0,2.32,-49.1,1.13,.029,'cyan',1.8,.6);
  w.anim?.(t=>{orb.rotation.y=t*.30;orb.position.y=2.32+.11*Math.sin(t*.8);orb.material.emissiveIntensity=1.30+.7*(1+Math.sin(t*1.15))/2;a1.rotation.y=t*.58;a2.rotation.z=t*.46;});
  S('КОНТРОЛЁР / ЯДРО Х-9',0,4.23,-49.3,5.9,.49,0,'#99f7e6');
  w.prop('core',0,-46,'terminal');
  w.light(0,2.22,-49.1,0x59efdb,4,11);
  // The old relay dispatch room (west); extract booth (east). Both retain a wide
  // approach from the central passage and the side doors at z=-47.
  for(const side of [-1,1]){
    const x=side*10.0;
    trim(x,-56.4,8.1,9.8,'concreteDark');
    wallZ(x,-61.1,8.0,3.05,'concreteDark');
    wallX(x+side*3.92,-56.3,9.5,3.05,'concreteDark');
    wallZ(x+side*1.7,-51.6,4.5,3.05,'metal');
    B(x+side*.9,.91,-58.8,4.6,1.82,.8,'metal',true);
    B(x+side*.9,1.89,-58.8,4.75,.11,.96,'steel');
    for(let i=0;i<3;i++){
      const q=x+side*.9+(i-1)*1.30;
      B(q,2.40,-58.7,1.15,.79,.24,'black');
      B(q,2.4,-58.55,1.0,.63,.07,i===1?'amber':'cyan');
      for(let j=0;j<5;j++)signalLamp(q-.39+j*.18,1.66,-58.33,j===2?'red':'amber');
    }
    cabinet(x+side*2.65,-54.4,'rust',side<0?pi/2:-pi/2,1.6);
    S(side<0?'ДИСПЕТЧЕРСКАЯ СВЯЗИ':'ЭВАКУАЦИОННЫЙ ПОСТ',x,3.52,-51.5,6.7,.48,0,side<0?'#99e7df':'#efd2a1');
    w.light(x,3.4,-56.6,side<0?0x7bc7bd:0xe9a46e,2.4,8);
  }
  w.prop('broadcast',-7,-55,'terminal');
  w.prop('extract',7,-55,'terminal');
  // Fenced rear maintenance niche is physically closed; no invisible game boundary.
  B(0,.60,-62.75,3.6,1.2,.52,'metal',true);
  for(const x of [-1.6,1.6])B(x,1.95,-62.7,.12,1.52,.12,'rust');
  S('ДАЛЬШЕ ТОЛЬКО РЕГЛАМЕНТ',0,2.36,-62.40,3.55,.47,0,'#f4b77a');
  debris(-13.2,-50.5,1.3,3.2,13);debris(13,-61.9,1.8,1.9,12);
  w.light(0,4.38,-38.5,0xddf0d7,1.4,10);
  finishDetails();
}
