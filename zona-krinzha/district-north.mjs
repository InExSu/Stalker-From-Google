// North arc of the original Zona Krinzha map. All geometry is procedural and
// is built in world coordinates; the stations are not independent scenes.
function tools(w) {
  const {THREE:T,scene,mat}=w, pi=Math.PI;
  const B=(x,y,z,sx,sy,sz,k,solid=false,ry=0)=>w.box(x,y,z,sx,sy,sz,k,{solid,ry});
  const C=(x,y,z,rt,rb,h,k,solid=false,rx=0,rz=0)=>w.cyl(x,y,z,rt,rb,h,k,{solid,rx,rz});
  const S=(s,x,y,z,sx,sy,ry=0,c='#ecd3a0')=>w.sign(s,x,y,z,sx,sy,ry,c);
  let seed=381722;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Real-world scale surface details use one draw call per material and shape.
  const instanceSets=new Map(), shapeSets=new Map();
  const paperMat=new T.MeshStandardMaterial({color:0xb8ae86,roughness:.98,side:T.DoubleSide});
  const dryMat=new T.MeshStandardMaterial({color:0x95834d,roughness:.98,side:T.DoubleSide});
  const leafMat=new T.MeshStandardMaterial({color:0x475a31,roughness:1,side:T.DoubleSide});
  const leafLight=new T.MeshStandardMaterial({color:0x6a7645,roughness:.92,side:T.DoubleSide});
  const wetMat=new T.MeshStandardMaterial({color:0x283331,metalness:.31,roughness:.19,transparent:true,opacity:.77,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  const shardMat=new T.MeshStandardMaterial({color:0x698b8c,metalness:.50,roughness:.23,transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false});
  const rockGeo=new T.DodecahedronGeometry(1,0), bladeGeo=new T.BufferGeometry(), leafGeo=new T.BufferGeometry(), shardGeo=new T.BufferGeometry();
  bladeGeo.setAttribute('position',new T.Float32BufferAttribute([-.17,0,0,.17,0,0,.1,.56,.11,-.10,.58,.10,.01,1,.22,.1,.56,.11],3));
  bladeGeo.setIndex([0,1,2,0,2,3,3,2,4]);bladeGeo.computeVertexNormals();
  leafGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.52,.47,.12,0,1,0,.48,.48,.13,0,.5,.21],3));
  leafGeo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);leafGeo.computeVertexNormals();
  shardGeo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,.22,.95,0],3));shardGeo.computeVertexNormals();
  function shape(geo,k,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const material=typeof k==='string'?mat[k]:k; if(!material)return;
    const key=geo.uuid+material.uuid;
    if(!shapeSets.has(key))shapeSets.set(key,{geo,material,list:[]});
    shapeSets.get(key).list.push([x,y,z,sx,sy,sz,rx,ry,rz]);
  }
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
    for(const {geo:g,material,list} of shapeSets.values()){
      const batch=new T.InstancedMesh(g,material,list.length);
      list.forEach(([x,y,z,sx,sy,sz,rx,ry,rz],i)=>{
        tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(sx,sy,sz);
        tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix);
      });
      batch.instanceMatrix.needsUpdate=true;batch.receiveShadow=true;scene.add(batch);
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
  function windowPanel(x,y,z,sx,sy,ry=0,broken=false) {
    // Layered weathered joinery: reveal, mullions, missing and shattered glass.
    const cos=Math.cos(ry),sin=Math.sin(ry),pos=(u,v,d)=>[x+u*cos+d*sin,y+v,z-u*sin+d*cos];
    const frame=(u,v,sw,sh,k,d=.11)=>{let [a,b,c]=pos(u,v,d);det(a,b,c,sw,sh,.075,k,0,ry,0);};
    for(const d of [-1,1]){
      frame(d*(sx/2+.065),0,.13,sy+.26,'metal',.03);
      frame(0,d*(sy/2+.065),sx+.26,.12,'metal',.03);
      frame(d*sx/2,0,.06,sy,'rust');
      frame(0,d*sy/2,sx,.055,'rust');
    }
    frame(0,0,.055,sy,'rust');frame(0,.02,sx,.045,'rust');
    for(let i=0;i<4;i++){
      const u=(i%2?.25:-.25)*sx,v=(i<2?.25:-.25)*sy;
      if(!broken||i===0||i===3){let [a,b,c]=pos(u,v,.09);det(a,b,c,sx*.46,sy*.46,.023,'glass',0,ry,0);}
      else{const [a,b,c]=pos(u-sx*.21,v-sy*.21,.11);shape(shardGeo,shardMat,a,b,c,sx*.41,sy*.38,1,0,ry,0);}
    }
    frame(0,-sy/2-.16,sx+.33,.09,'concreteDark',.2);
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
      if(i%3===0)det(xx,.05+s*.13,zz,s,.10+s*.12,s*(.42+noise()),'brick',noise()*.2,noise()*pi,noise()*.17);
      else shape(rockGeo,i%5?'stone':'concreteDark',xx,.045+s*.08,zz,s*.65,s*.29,s*.44,noise()*.2,noise()*pi,noise()*.17);
    }
  }
  // Organic scraps are true geometry, not painted boxes: angular culms, ivy leaves,
  // stone fragments, thin printed-paper silhouettes, puddles.
  function grass(x,z,rx,rz,n=22){
    for(let i=0;i<n;i++){
      const a=x+(noise()-.5)*rx,b=z+(noise()-.5)*rz,h=.15+noise()*.42;
      const k=i%4?leafMat:dryMat;
      for(let j=0;j<3;j++)shape(bladeGeo,k,a+noise()*.12,.02,b+noise()*.12,.055+noise()*.05,h,.07,0,noise()*pi*2,(noise()-.5)*.49);
    }
  }
  function ivy(x,z,ry,h=2.8,wid=1.5){
    const co=Math.cos(ry),si=Math.sin(ry);
    for(let i=0;i<10;i++){
      const u=(noise()-.5)*wid,high=h*(.25+.75*noise()),bend=(noise()-.5)*.45;
      for(let j=0;j<7;j++){
        const f=j/6,du=u+f*bend+Math.sin(j*.7+i)*.15,y=.08+f*high;
        const a=x+du*co+.045*si,b=z-du*si+.045*co;
        const size=.13+noise()*.14;
        shape(leafGeo,j%3?leafMat:leafLight,a,y,b,size,size*.8,size*.25,-.2,ry,(-1)**j*(.5+noise()*.35));
      }
    }
  }
  function litter(x,z,rx=2,rz=2,n=10){
    for(let i=0;i<n;i++) {
      const a=x+(noise()-.5)*rx,b=z+(noise()-.5)*rz,s=.12+noise()*.24;
      shape(shardGeo,paperMat,a,.115,b,s,s*.8,1,-pi/2,0,noise()*pi*2);
      if(i%3===0)shape(rockGeo,'black',a+.2,.08,b,.08,.04,.06,0,noise()*pi);
    }
  }
  function puddle(x,z,sx,sz){
    const m=mesh(new T.CircleGeometry(1,36),wetMat,x,.105,z,-pi/2);
    m.scale.set(sx,sz,1);m.renderOrder=1;w.avoidWater?.(x,z,sx,sz);return m;
  }
  function jaggedWall(x,z,length,h,depth,k='brick',ry=0,solid=true,bitten=false){
    const sh=new T.Shape();sh.moveTo(-length/2,0);sh.lineTo(length/2,0);
    for(let i=0;i<=12;i++){
      const u=length/2-i*length/12;
      const v=h-(bitten?Math.sin(i*pi/12)**1.5*.85:0)-noise()*.34;
      sh.lineTo(u,v);
    }
    sh.closePath();
    const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:1});g.translate(0,0,-depth/2);
    mesh(g,k,x,0,z,0,ry);
    if(solid){const cs=Math.abs(Math.cos(ry)),sn=Math.abs(Math.sin(ry));w.block(x,z,cs*length+sn*depth,sn*length+cs*depth);}
  }
  function bench(x,z,len=2.5,ry=0){
    const c=Math.cos(ry),s=Math.sin(ry),pt=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
    for(const u of [-len*.37,len*.37]) for(const v of [-.22,.22]){const[a,b]=pt(u,v);det(a,.23,b,.10,.46,.12,'metal',0,ry);}
    for(let k=0;k<4;k++){const [a,b]=pt(0,-.24+k*.16);det(a,.48,b,len,.07,.125,'wood',0,ry);}
    for(let j=0;j<3;j++){const [a,b]=pt(0,-.30);det(a,.70+j*.14,b,len,.115,.08,'wood',-.11,ry);}
    const[a,b]=pt(0,0);w.block(a,b,Math.abs(c)*len+Math.abs(s)*.7,Math.abs(s)*len+Math.abs(c)*.7);
  }
  function ironArc(x,y,z,r,depth,k,ry=0,thick=.17){
    const geo=new T.TorusGeometry(r,thick,7,24,pi);
    const m=mesh(geo,k,x,y,z,0,ry);m.scale.z=depth;return m;
  }
  function pitchedRoof(x,z,width,depth,h,k='metal',broken=false){
    const rise=width*.16,angle=Math.atan2(rise,width/2),span=Math.hypot(width/2,rise);
    for(const side of [-1,1]){
      // individually weathered strips, a few absent at one edge
      const ry=side*angle;
      for(let v=-depth/2+.22;v<depth/2;v+=.43){
        if(broken&&side===1&&v>depth*.17&&v<depth*.40)continue;
        det(x+side*width/4,h+rise/2,z+v,span+.16,.075,.46,k,0,0,-side*angle);
        det(x+side*width/4,h+rise/2+.045,z+v-.20,span+.12,.045,.045,'rust',0,0,-side*angle);
      }
    }
    det(x,h+rise+.06,z,.18,.12,depth+.2,'rust');
    for(let q=-depth/2+.4;q<depth/2;q+=1.8){
      det(x-width/4,h+rise/2-.14,z+q,span,.13,.12,'rust',0,0,angle);
      det(x+width/4,h+rise/2-.14,z+q,span,.13,.12,'rust',0,0,-angle);
    }
  }
  function signalLamp(x,y,z,k='amber') {
    B(x,y,z,.22,.28,.20,'black');
    B(x,y,z+.12,.14,.15,.06,k);
  }

  return {T,scene,mat,pi,B,C,S,noise,det,shape,mesh,trim,column,windowPanel,cabinet,wallX,wallZ,overhead,ring,pipe,debris,grass,ivy,litter,puddle,jaggedWall,bench,ironArc,pitchedRoof,signalLamp,finishDetails};
}

function buildTime(w){
  const {T,scene,mat,pi,B,C,S,noise,det,shape,mesh,trim,column,windowPanel,cabinet,wallX,wallZ,overhead,ring,pipe,debris,grass,ivy,litter,puddle,jaggedWall,bench,ironArc,pitchedRoof,signalLamp,finishDetails}=tools(w);
  // ── НЕТ ВРЕМЕНИ: rail platform, inaccessible carriage terminus, time anomaly. ──
  // Main pedestrian lane at x=38, broad east-west platform at z=-24.
  // A damaged two-lane access road between station and archive, rather than a slab covering the whole district.
  trim(37.8,-19.2,5.1,26.8,'asphalt');
  trim(34,-24.3,25.8,4.0,'asphalt');
  for(let z=-30;z<-6;z+=2.6){det(38.1,.101,z,.10,.02,1.3,'amber');}
  grass(32.4,-20.3,4.0,6.0,30);grass(41.8,-31.6,4.5,6.0,34);
  grass(58,-20,2.1,20.0,48);grass(27.5,-6.8,5.5,2.4,28);
  puddle(34.1,-19.6,1.6,.57);puddle(40.9,-28.3,.83,1.8);
  // Arrival kiosk and platform canopy; side columns keep clear of the main walk.
  trim(38,-12,16,6.6);
  for(const x of [30.9,45.1])for(const z of [-8.7,-14.5])column(x,z,3.8,'metal');
  // Sloped original railway canopy, independent rafters and broken roof strips.
  pitchedRoof(38,-11.6,15.2,6.4,3.98,'metal',true);
  for(const z of [-8.7,-14.5]){det(38,4.0,z,15.2,.22,.25,'rust');for(let i=0;i<5;i++){det(32+i*3,4.51,z,2.6,.11,.14,'steel',0,0,i<2?.21:-.21);}}
  bench(32.7,-11.0,2.4,pi/2);bench(43.2,-11.4,2.1,pi/2);
  C(31.7,.37,-14.1,.27,.25,.72,'green',true);C(31.7,.75,-14.1,.31,.31,.06,'rust');
  litter(35,-12.5,2.2,2.2,13);
  B(38,3.25,-8.4,10.6,.52,.33,'concreteDark');
  S('НЕТ ВРЕМЕНИ  •  СТАНЦИЯ 00:00',38,3.23,-8.2,10.0,.43,0,'#e3cf9d');
  // The clock hangs in a real gable frame, rather than floating over the platform.
  det(38,4.52,-8.40,.17,2.52,.24,'rust');det(37.1,4.60,-8.39,1.56,.11,.14,'metal',0,0,.62);det(38.9,4.60,-8.39,1.56,.11,.14,'metal',0,0,-.62);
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
  trim(25,-15.7,8.5,12.0,'concreteDark');jaggedWall(21.3,-15.7,12.2,3.4,.46,'brick',pi/2,true,true);
  jaggedWall(25,-9.6,7.8,3.3,.43,'brick',0,true,true);jaggedWall(23.2,-21.6,4.1,2.7,.43,'brick',0,true,true);
  wallX(29.1,-13.1,6.0,3.4,'brick');
  pitchedRoof(25.2,-15.4,8.0,11.8,3.2,'rust',true);
  ivy(21.6,-14,pi/2,2.9,3.5);ivy(24,-9.34,0,2.8,3.3);
  debris(25.6,-20.8,5.1,1.2,32);grass(21.5,-22.3,2.4,4.2,24);litter(26.0,-11.2,2.5,2.6,14);
  windowPanel(29.4,2.0,-12.6,2.1,1.1,pi/2,true);S('КАССА ЗАКРЫТА. ВОЗВРАТА НЕТ.',25,1.9,-9.35,6.1,.40,0);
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
  // Curved carriage roof cross-section; corrugated seams and corroded gutters.
  const roof=new T.Shape();roof.moveTo(-1.73,0);roof.quadraticCurveTo(-1.6,.57,-.95,.68);roof.quadraticCurveTo(0,.85,.95,.68);roof.quadraticCurveTo(1.6,.57,1.73,0);roof.lineTo(1.65,-.10);roof.quadraticCurveTo(0,.64,-1.65,-.10);roof.closePath();
  const railRoof=new T.ExtrudeGeometry(roof,{depth:19.7,bevelEnabled:false,curveSegments:10});railRoof.translate(0,0,-9.85);
  mesh(railRoof,'rust',cx,3.60,cz);
  for(const d of [-1,1]){det(cx+d*1.62,3.60,cz,.13,.14,19.7,'metal');det(cx+d*1.64,1.83,cz,.06,.12,19.6,'steel');}
  for(let z=cz-9.4;z<cz+9.4;z+=1.6){const rib=ironArc(cx,3.63,z,1.68,.48,'rust',0,.034);rib.scale.y=.45;}
  for(const z of [cz-7.2,cz+7.0]){
    det(cx,.49,z,2.52,.19,1.42,'black');for(const d of [-1,1]){det(cx+d*.93,.37,z,1.1,.13,.38,'rust');}
  }
  for(const z of [cz-10.0,cz+10.0]){C(cx,.95,z,.20,.21,.65,'steel',false,pi/2);det(cx,.93,z,.78,.26,.24,'black');}
  grass(56.7,-21.1,1.7,17,45);
  B(cx+.0,2.36,cz-9.75,3.24,2.78,.19,'metal',true);
  B(cx+.0,2.36,cz+9.75,3.24,2.78,.19,'metal',true);
  // Long eastern wall and western doorway intervals.
  B(cx+1.6,1.38,cz,.20,.74,19.6,'rust',true);
  B(cx+1.6,3.37,cz,.20,.67,19.6,'green');
  for(let z=cz-8.5;z<=cz+8.5;z+=2.8){
    B(cx+1.60,2.42,z,.17,1.5,.20,'metal');
    windowPanel(cx+1.64,2.58,z+1.04,1.71,1.03,pi/2,Math.round(z*2)%3===0);
  }
  for(const [z,len] of [[cz-7.9,3.8],[cz-1.6,3.6],[cz+4.4,4.0],[cz+8.7,1.6]]){
    B(cx-1.60,1.47,z,.22,1.0,len,'green',true);
    B(cx-1.60,3.39,z,.22,.65,len,'rust');
    for(let q=z-len/2+.35;q<z+len/2;q+=1.65)windowPanel(cx-1.59,2.55,q,1.15,.9,-pi/2,Math.round(q*3)%2===0);
  }
  for(const z of [cz-7.2,cz+7.0]){
    for(const x of [cx-1.34,cx+1.34]) {
      C(x,.31,z,.40,.40,.17,'black',false,0,pi/2);
      C(x,.31,z,.23,.23,.19,'steel',false,0,pi/2);
    }
  }
  B(cx-1.3,1.10,-19.8,1.1,.21,1.7,'steel'); // step and handrail at the old doorway
  for(const z of [-20.65,-18.95]){C(cx-1.97,1.54,z,.045,.045,.89,'steel');C(cx-1.76,1.98,z,.045,.045,.40,'steel',false,0,pi/2);}
  bench(51,-11.4,2.1,pi/2);litter(50.4,-15.0,1.9,4.0,14);puddle(51.0,-28.1,.52,1.6);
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
  // Partial ruin with physical broken masonry, exposed rafters, ivy and papers.
  pitchedRoof(28,-32.4,10.7,5.6,3.35,'metal',true);
  ivy(22.69,-31.2,-pi/2,3,3.3);ivy(29.6,-35.05,0,2.6,3.9);
  debris(23.4,-33,1.8,3.4,20);litter(30.9,-33.5,2.0,3.0,18);
  cabinet(30.5,-34.0,'rust',0,1.48);
  for(let j=0;j<4;j++)det(27.1+j*.41,1.69,-30.54,.27,.022,.21,'wood',0,noise()*.3);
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

  finishDetails();
}

function buildCape(w){
  const {T,scene,mat,pi,B,C,S,noise,det,shape,mesh,trim,column,windowPanel,cabinet,wallX,wallZ,overhead,ring,pipe,debris,grass,ivy,litter,puddle,jaggedWall,bench,ironArc,pitchedRoof,signalLamp,finishDetails}=tools(w);
  // ── СКИДКА НАКИДКИ: weathered cooling apparatus / three diagnostics. ──
  // x≈0 (±2.9 metres) is reserved for a completely open north-south walkway.
  trim(0,-12.5,6.9,33.2,'concreteDark');
  trim(0,-12.3,29.1,3.4,'asphalt');
  // Coolant tower yard and workshop islands are separated by grass/drainage lanes.
  trim(7.7,-6.9,8.5,8.4,'concreteDark');
  grass(-8.1,-8.6,5.5,3.0,40);grass(14.8,-3.3,2.1,5.0,34);
  grass(-13.8,-25.5,2.4,6.1,34);grass(-4.2,-8.4,1.2,3.8,20);
  puddle(-3.76,-13.1,.63,.94);puddle(4.0,-19.6,.8,1.25);puddle(11.9,-9.7,.78,.54);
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
  pitchedRoof(-9.15,-1.75,9.2,8.3,3.32,'metal',true);
  windowPanel(-13.31,1.96,-1.55,2.00,1.07,pi/2,true);
  ivy(-13.31,1.3,pi/2,2.75,2.0);
  litter(-9.4,-3.4,2.3,1.5,16);bench(-11.8,1.1,1.8,0);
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
  // Smooth, original hyperboloid silhouette with circumferential banding. A single
  // explicit physical footprint replaces overlapping cylinder approximations.
  C(7.7,.35,-6.9,3.55,3.7,.7,'concreteDark',true);
  const towerProfile=[];
  for(let i=0;i<=24;i++){let y=.63+i*9.58/24;const v=(y-5.3)/5.3;let r=1.78+(v*v)*(.95+(v<0?.85:0));towerProfile.push(new T.Vector2(r,y));}
  mesh(new T.LatheGeometry(towerProfile,72),'concrete',7.7,0,-6.9);
  for(const y of [1.0,2.45,4.2,6.45,8.65,10.10]){
    const v=(y-5.3)/5.3,r=1.78+v*v*(.95+(v<0?.85:0));
    ring(7.7,y,-6.9,r+.02,.029,'concreteDark',pi/2);
  }
  for(let i=0;i<10;i++){
    const a=i*pi/5;
    for(let y=.78;y<2.0;y+=.38){const v=(y-5.3)/5.3,r=1.78+v*v*1.8;det(7.7+Math.sin(a)*r,y,-6.9+Math.cos(a)*r,.11,.22,.045,'moss',0,a,.13);}
  }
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
  // A damaged auxiliary pipe rack and low pressure manifold visually separate tower and workshops.
  for(const x of [12.4,14.4])column(x,-7.0,3.25,'metal');
  for(const y of [2.4,2.9]){pipe(13.45,y,-7.0,.13,2.18,'x','steel');ring(12.55,y,-7,.24,.055,'rust',0,pi/2);}
  C(13.5,.57,-9.2,.55,.63,1.13,'rust',true);C(13.5,1.2,-9.2,.29,.45,.21,'metal');
  ring(13.5,1.45,-9.2,.27,.035,'amber',0,0);
  grass(11.3,-2.5,3.3,1.5,22);debris(14.9,-9.2,1.4,2.8,17);
  for(const x of [5.4,10])signalLamp(x,2.42,-3.96,'red');
  w.light(7.7,8.8,-6.9,0x54f0ca,2.8,11);
  // Two distinctive diagnostic workshops, open toward the main aisle. Horizontal
  // x=±16 access at z=-12 is unblocked; every room is visible from its inner doorway.
  function diagRoom(cx,z,side,id,label,color,k='concrete') {
    // cx = ±10. Outer wall with an interval around (-12) so side access survives.
    trim(cx,z,8.7,9.1,'concreteDark');
    const xx=cx+side*4.12;
    jaggedWall(xx,z,9.0,3.75,.42,k,pi/2,true,false);
    wallZ(cx,z-4.45,8.7,3.75,k);
    windowPanel(xx-side*.25,2.4,z+.9,2.65,1.28,-side*pi/2,true);
    ivy(xx-side*.25,z-2.0,-side*pi/2,3.2,2.4);
    wallZ(cx+side*1.6,z+4.45,5.5,3.75,k);
    // two short fronts, with a large 4.5m centre opening towards main avenue
    wallX(cx-side*4.12,z-3.40,2.1,3.75,k);
    wallX(cx-side*4.12,z+3.40,2.1,3.75,k);
    // Distinct roofs: thermal lab old industrial pitched roof, sensor lab skeletal glazed shed.
    if(side<0)pitchedRoof(cx,z,8.9,9.3,3.9,'rust',true);
    else{
      for(let q=-4.15;q<=4.16;q+=1.7){
        det(cx-2.3,4.48,z+q,4.75,.13,.14,'metal',0,0,.28);
        det(cx+2.3,4.48,z+q,4.75,.13,.14,'metal',0,0,-.28);
      }
      for(let q=-4.2;q<4.2;q+=.78){
        if(Math.round(q*10)%3===0)continue;
        det(cx-2.15,4.45,z+q,4.53,.042,.70,'glass',0,0,.28);
      }
      det(cx,5.20,z,.15,.13,9.4,'rust');
    }
    litter(cx+side*1.2,z+2.7,3.1,1.9,13);debris(xx-side*.6,z+3.4,1.0,2.0,13);
    for(const q of [-3.1,3.1])column(cx+side*3.2,z+q,3.65,'metal');
    const stationX=cx+side*2.35;
    cabinet(stationX,z-2.7,'rust',side>0?-pi/2:pi/2);
    C(stationX,.84,z,.58,.68,1.66,'steel',true);
    C(stationX,1.72,z,.92,.72,.24,'metal');
    const globe=mesh(new T.SphereGeometry(.44,24,16),color===0xf6a45e?'amber':'cyan',stationX,2.11,z);
    const hoop=ring(stationX,2.15,z,.84,.065,'metal',pi/2);
    // Diagnostic cage: concentric rings, interlocking dielectric rods and thin coolant coils.
    for(const a of [-1,1]){
      ring(stationX,2.15,z+a*.28,.69,.031,'rust');
      for(let j=0;j<4;j++){const th=j*pi/2;C(stationX+Math.cos(th)*.67,1.97,z+Math.sin(th)*.67,.04,.04,.86,'steel');}
    }
    const standX=cx+side*2.85;
    for(let y=.45;y<1.6;y+=.23)pipe(standX,y,z-1.16,.045,1.25,'z','metal');
    C(standX,.46,z+2.35,.35,.40,.91,'green',true);C(standX,.96,z+2.35,.22,.31,.15,'steel');
    puddle(cx-side*1.4,z+2.5,.72,.44);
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
  // Open lattice overhead with damaged translucent panels rather than blank box.
  for(const z of [-23.0,-29.0]){
    ironArc(0,3.65,z,3.05,.8,'rust',0,.10);
    for(let k=-2;k<=2;k++)det(k*1.45,4.60,z,.08,.12,.38,'steel');
  }
  for(const x of [-3.6,3.6])det(x,4.15,-26,.10,.14,5.5,'metal');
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
  pitchedRoof(11.9,-28.3,6.4,4.8,3.95,'metal',true);
  bench(13.3,-25.9,1.7,pi/2);litter(10,-25.2,2.5,1.7,15);ivy(14.64,-29.0,-pi/2,3.3,2.3);
  B(9.9,1.0,-27.4,3.2,2.0,.66,'metal',true);
  windowPanel(9.9,1.48,-26.95,2.4,.84,0);
  for(let q=0;q<5;q++)signalLamp(8.7+q*.58,.64,-27.03,q===2?'red':'amber');
  S('КОНСТИТУЦИЯ-7',10.1,3.0,-30.46,6.7,.63,0,'#d6e8cd');
  w.npc('council',6,-26,'worker',-pi/2);
  w.light(10.3,2.9,-28.6,0xd1e8a4,1.6,7);
  debris(-14,-10,2.4,4.6,9);debris(14.7,-21.9,1.8,4.1,12);

  finishDetails();
}

function buildX9(w){
  const {T,scene,mat,pi,B,C,S,noise,det,shape,mesh,trim,column,windowPanel,cabinet,wallX,wallZ,overhead,ring,pipe,debris,grass,ivy,litter,puddle,jaggedWall,bench,ironArc,pitchedRoof,signalLamp,finishDetails}=tools(w);
  // ── Х-9: monumental concrete laboratory, accessible as a single interior. ──
  // Open southern vestibule x[-4.3,4.3] and side entrances around z=-47.
  // Solid bunker ground, separate approach apron and lateral service meadows.
  trim(0,-49.1,29.0,29.4,'concreteDark');trim(0,-32.2,10.8,5.4,'concrete');
  grass(-13.6,-32.8,3.2,2.7,36);grass(13.5,-32.8,3.2,2.7,36);
  grass(-16,-52.6,2.2,9.2,42);grass(16,-40.2,2.2,7.0,35);
  puddle(-7.3,-38.7,1.3,.64);puddle(6.6,-50.5,.73,1.6);
  // Recessed facade, broken concrete joints and a wide central airlock.
  for(const x of [-9.87,9.87]){
    jaggedWall(x,-34.8,9.1,5.36,1.04,'concrete',0,true,false);
    // Cut concrete armour buttresses, louvres and weathered retaining seams in scale.
    for(const dx of [-3.35,3.35]){
      const sh=new T.Shape();sh.moveTo(-.55,0);sh.lineTo(.55,0);sh.lineTo(.30,4.55);sh.lineTo(-.27,4.55);sh.closePath();
      const ge=new T.ExtrudeGeometry(sh,{depth:.91,bevelEnabled:false});ge.translate(0,0,-.45);
      mesh(ge,'concreteDark',x+dx,0,-33.87);
      w.block(x+dx,-33.87,1.2,.91);
    }
    for(let i=0;i<5;i++){det(x,2.3+i*.16,-34.19,3.3,.10,.13,'rust');}
    ivy(x-2.1,-34.11,0,3.4,3.0);debris(x,-33.0,5.4,1.2,20);
    B(x,.43,-34.17,9.4,.86,.27,'concreteDark');
    for(let u=-3.6;u<3.8;u+=2.5)B(x+u,2.52,-34.13,.14,4.5,.20,'rust');
  }
  for(const x of [-4.42,4.42])column(x,-35.08,5.5,'concreteDark');
  B(0,5.17,-34.8,10.1,.88,1.02,'concrete');
  ironArc(0,2.15,-34.1,3.95,.65,'metal',0,.25);
  for(const x of [-3.6,3.6]){
    for(let y=.35;y<4.2;y+=.57)det(x,y,-34.02,.16,.19,.18,'rust');
    B(x,1.72,-35.40,.19,3.03,.22,'steel'); // rolled door track
  }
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
  // Broken roof strata with daylight apertures and structurally plausible arches.
  for(const x of [-9.0,9.0]){
    for(const [z,d] of [[-38.4,6.5],[-45.9,4.9],[-56.3,9.2],[-61.8,2.8]])overhead(x,z,10.7,d,5.55,'concreteDark');
    for(let z=-61.7;z<-36.2;z+=2.2)det(x,5.68,z,10.6,.17,.22,'rust');
    for(const z of [-41.8,-49.0,-52.0]){det(x-3,5.62,z,.19,.14,3.5,'steel');det(x+2,5.52,z,.19,.14,3.4,'steel');}
  }
  for(const z of [-39.4,-45.5,-52.8,-60.0])ironArc(0,2.72,z,5.07,.65,'metal',0,.18);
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
      // Rounded blower ducts next to ruined switchgear.
      C(x+Math.sign(x)*1.8,.65,z,.40,.47,1.30,'rust',true);
      ring(x+Math.sign(x)*1.8,1.30,z,.44,.036,'steel',pi/2);
      for(let i=0;i<5;i++){det(x+Math.sign(x)*1.8,.31+i*.18,z,.88,.045,.14,'steel');}
    }
    litter(x,-42.2,1.8,3.3,16);debris(x+Math.sign(x)*2.8,-42.0,1.2,5.0,21);
  }
  // Central core: accessible interaction in front (0,-46), cylindrical luminous
  // enclosure behind it, an artificial lattice rather than any real dangerous device.
  C(0,.30,-49.1,2.17,2.33,.60,'concreteDark',true);
  C(0,.83,-49.1,1.93,2.05,.48,'steel',true);
  const casingMat=new T.MeshStandardMaterial({color:0x476d69,metalness:.45,roughness:.24,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false});
  const shell=mesh(new T.CylinderGeometry(1.51,1.51,2.37,48,1,true),casingMat,0,2.22,-49.1);
  // Clamped transparent chamber lets the fictional holographic core read through.
  for(let i=0;i<4;i++){const a=i*pi/2;ironArc(Math.sin(a)*1.45,2.15,-49.1+Math.cos(a)*1.45,.62,.45,'steel',a,.031);}
  for(const y of [1.83,2.77])ring(0,y,-49.1,1.53,.022,'steel',pi/2);
  for(let j=0;j<3;j++)ring(0,2.22,-49.1,.55+j*.25,.018,j===1?'amber':'cyan',pi/2+.35*j);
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
    // Handwritten logs, mugs, office chair, battered intercoms: clues of occupied rooms.
    for(let j=0;j<4;j++){
      const q=x+side*.9-1.70+j*.41;
      det(q,1.97,-58.39,.30,.021,.22,'wood',0,(j-1)*.12);C(q+.1,2.05,-58.17,.055,.05,.16,'metal');
    }
    C(x,.25,-57.2,.08,.11,.50,'steel',true);C(x,.49,-57.2,.31,.32,.11,'fabric');det(x,.88,-57.43,.46,.54,.07,'fabric',-.10,0);
    windowPanel(x+side*3.67,2.2,-55.1,2.2,1.15,-side*pi/2,true);
    litter(x-side*.8,-60.0,2.4,1.3,20);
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
  ivy(-14.18,-43.5,pi/2,3.9,2.1);ivy(14.18,-38.4,-pi/2,3.6,2.0);
  grass(-13.4,-44.1,1.5,2.0,18);grass(13.5,-53.8,1.2,2.0,16);
  finishDetails();
}

export function buildNorth(root){
  buildTime(root.scope('time'));
  buildCape(root.scope('cape'));
  buildX9(root.scope('x9'));
}
