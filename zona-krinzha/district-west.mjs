/**
 * Three authored districts for the single continuous Zona map.
 * All dimensions are metres, floor y=0. Only wall footprints / major props block navigation.
 */
function districtKit(w){
 const {THREE:T,scene,mat}=w;
 const b=(...args)=>w.box(...args),c=(...args)=>w.cyl(...args),sign=(...args)=>w.sign(...args);
 const solid=(x,y,z,sx,sy,sz,k)=>b(x,y,z,sx,sy,sz,k,{solid:true});
 const slab=(x,z,sx,sz,k='asphalt')=>b(x,.018,z,sx,.026,sz,k);
 const beam=(x,y,z,sx,sy,sz,k='rust')=>b(x,y,z,sx,sy,sz,k);
 const door=(x,z,width,normal='x',label,accent='amber')=>{
  if(normal==='x'){for(const d of [-1,1])beam(x,1.51,z+d*width/2,.27,3.02,.16);beam(x,3.03,z,.32,.27,width+.2);beam(x,.035,z,.5,.045,width-.1,accent);if(label)sign(label,x+.18,3.37,z,Math.min(width-.15,2.4),.25,Math.PI/2);}
  else{for(const d of [-1,1])beam(x+d*width/2,1.51,z,.16,3.02,.27);beam(x,3.03,z,width+.2,.27,.32);beam(x,.035,z,width-.1,.045,.50,accent);if(label)sign(label,x,3.37,z+.18,Math.min(width-.15,2.4),.25);}
 };
 // The old walls were opaque boxes. These split masonry spans have real
 // open apertures, separate sills, mullions and missing glass; intact floor
 // collision is maintained independently of their architectural geometry.
 function wallSpan(normal,q,a,d,h,k,windowMode){
   const xdir=normal==='z',len=d-a,mid=(a+d)*.5;
   if(len<.08)return;
   const cell=(at,y,w,sy,depth,material,offset=0)=>xdir?b(at,y,q+offset,w,sy,depth,material):b(q+offset,y,at,depth,sy,w,material);
   w.block(xdir?mid:q,xdir?q:mid,xdir?len:.28,xdir?.28:len);
   const count=windowMode&&len>=3.15?Math.floor(len/3.2):0;
   if(!count){cell(mid,h*.5,len,h,.28,k);}
   else{
     const bay=len/count,sill=windowMode==='industrial'?1.68:1.04,top=Math.min(h-.42,windowMode==='industrial'?3.88:2.9),wy=top-sill;
     const pane=bay*.61;
     cell(mid,sill/2,len,sill,.28,k);cell(mid,(h+top)/2,len,h-top,.28,k);
     for(let i=0;i<count;i++){
       const at=a+bay*(i+.5),end=(bay-pane)*.5;
       for(const side of [-1,1])cell(at+side*(pane*.5+end*.5),(sill+top)/2,end,wy,.28,k);
       for(const side of [-1,1]){
         cell(at+side*(pane*.5-.035),(sill+top)/2,.07,wy,.34,'rust');
         cell(at,side===-1?sill+.04:top-.04,pane,.08,.36,'steel');
         cell(at,side===-1?sill-.06:top+.065,pane+.18,.115,.41,'concreteDark');
       }
       cell(at,(sill+top)/2,.055,wy,.31,'rust');cell(at,(sill+top)/2,pane,.055,.31,'rust');
       // Some panes are gone, and some are still dark and intact.
       for(const sx of [-1,1])for(const sy of [-1,1])if((i*3+(sx+1)+(sy+1)+Math.floor(Math.abs(q)))%5!==0)
         cell(at+sx*pane*.25,(sill+top)/2+sy*wy*.25,pane*.43,wy*.43,.022,'glass');
     }
   }
   cell(mid,.75,len,1.5,.034,'green',.159);cell(mid,.75,len,1.5,.034,'green',-.159);
   cell(mid,h-.13,len,.17,.35,'rust');
 }
 function wallX(x,z1,z2,h=4,gap=null,k='concrete',windowMode='office'){
   const intervals=gap?[[z1,gap[0]],[gap[1],z2]]:[[z1,z2]];
   for(const [a,d] of intervals)wallSpan('x',x,a,d,h,k,windowMode);
   if(gap)beam(x,(h+3.1)/2,(gap[0]+gap[1])/2,.28,Math.max(.05,h-3.1),gap[1]-gap[0],k);
 }
 function wallZ(z,x1,x2,h=4,gap=null,k='concrete',windowMode='office'){
   const intervals=gap?[[x1,gap[0]],[gap[1],x2]]:[[x1,x2]];
   for(const [a,d] of intervals)wallSpan('z',z,a,d,h,k,windowMode);
   if(gap)beam((gap[0]+gap[1])/2,(h+3.1)/2,z,gap[1]-gap[0],Math.max(.05,h-3.1),.28,k);
 }
 function hall(x1,x2,z1,z2,{west,east,north,south,h=4.2,floor='tile',roof=true,windows='industrial',profile='workshop'}={}){
  const x=(x1+x2)/2,z=(z1+z2)/2,sx=x2-x1,sz=z2-z1;
  slab(x,z,sx,sz,floor);wallX(x1,z1,z2,h,west,'concrete',windows);wallX(x2,z1,z2,h,east,'concrete',windows);wallZ(z1,x1,x2,h,south,'concrete',windows);wallZ(z2,x1,x2,h,north,'concrete',windows);
  if(west)door(x1,(west[0]+west[1])/2,west[1]-west[0]);if(east)door(x2,(east[0]+east[1])/2,east[1]-east[0]);if(north)door((north[0]+north[1])/2,z2,north[1]-north[0],'z');if(south)door((south[0]+south[1])/2,z1,south[1]-south[0],'z');
  if(roof){
   // Long roofs read as old industrial buildings rather than monolithic blocks:
   // alternating slabs, roof monitor, real empty slots and raised drainage.
   const n=Math.max(3,Math.floor(sz/2.5)),dz=sz/n;
   for(let i=0;i<n;i++)if(i!==n-2||profile==='office'){
     beam(x,h+.13,z1+(i+.5)*dz,sx+.55,.25,dz-.04,'concreteDark');
     beam(x,h+.27,z1+(i+.5)*dz,sx+.42,.065,.13,'rust');
   }
   if(profile==='workshop'){beam(x,h+.90,z,sx*.41,.18,sz*.72,'green');for(const d of [-1,1]){beam(x+d*sx*.21,h+.54,z,.12,.66,sz*.70,'steel');for(let a=z-sz*.31;a<z+sz*.31;a+=1.3)beam(x+d*sx*.21,h+.54,a,.19,.63,.1,'rust');}}
   else{beam(x,h+.35,z1+.18,sx+.24,.41,.19,'brick');beam(x,h+.35,z2-.18,sx+.24,.41,.19,'brick');}
   for(let zz=z1+1.25;zz<z2;zz+=3.0){beam(x,h-.22,zz,sx,.25,.19,'rust');beam(x,h-.43,zz,1.45,.14,.24,'black');beam(x,h-.51,zz,1.27,.065,.19,'amber');}
  }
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
 function tree(x,z,h=4.8){if(w.tree){w.tree(x,z,h);return;}
  c(x,h*.37,z,.065,.17,h*.74,'wood');c(x,h*.74,z,.025,.075,h*.52,'wood');
  const g=new T.Group();g.position.set(x,0,z);scene.add(g);
  const bark=new T.CylinderGeometry(.045,.075,1,7);
  // A leaf has a curved raised midrib, pointed outline and two sloped halves.
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-.55,0,-.38,-.04,.025,0,.60,0,.37,-.01,-.015,0,.01,.16],3));
  geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);geo.computeVertexNormals();
  const leafMats=[new T.MeshStandardMaterial({color:0x51683b,roughness:.96,side:T.DoubleSide}),new T.MeshStandardMaterial({color:0x75844a,roughness:.97,side:T.DoubleSide})];
  let seed=(Math.imul(Math.round(x*997),73856093)^Math.imul(Math.round(z*991),19349663)^Math.round(h*1009)^381173)>>>0||1;
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),matrices=[[],[]],o=new T.Object3D();
  for(let i=0;i<5;i++){
    const a=2.399*i+z,d=.45+i*.13,y=h*(.52+i*.075),end=new T.Vector3(Math.cos(a)*d,y+.55,Math.sin(a)*d),origin=new T.Vector3(0,y-.8,0);
    const branch=new T.Mesh(bark,mat.wood);branch.position.copy(origin).add(end).multiplyScalar(.5);branch.scale.y=end.distanceTo(origin);branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(origin).normalize());g.add(branch);
    for(let j=0;j<38;j++){
      const angle=r()*Math.PI*2,t=Math.sqrt(r())*(.57+i*.035),size=.15+r()*.13;
      o.position.set(end.x+Math.cos(angle)*t,end.y+(r()-.5)*1.02,end.z+Math.sin(angle)*t);
      o.rotation.set((r()-.5)*2.1,r()*Math.PI*2,(r()-.5)*2.5);
      o.scale.set(size*(.8+r()*.35),size*(.9+r()*.4),size);o.updateMatrix();
      matrices[j%4?0:1].push(o.matrix.clone());
    }
  }
  for(let i=0;i<2;i++){const m=new T.InstancedMesh(geo,leafMats[i],matrices[i].length);matrices[i].forEach((a,j)=>m.setMatrixAt(j,a));m.instanceMatrix.needsUpdate=true;m.receiveShadow=true;g.add(m);}
  g.castShadow=true;
 }
 function verge(x,z){if(w.verge){w.verge(x,z,.48);return;}
  for(let i=0;i<7;i++){const a=i*2.39+z;const xx=x+.48*Math.cos(a),zz=z+.52*Math.sin(a),h=.16+.18*(i%3);
  c(xx,h/2,zz,0,.033,h,'moss',{rx:Math.sin(a)*.23,rz:Math.cos(a)*.21});}
 }
 function junctionLight(x,z,color=0xddb06a){
  b(x,2.5,z,.115,5,.12,'rust');beam(x,4.87,z,1.2,.1,.13,'rust');beam(x+.47,4.75,z,.42,.18,.28,'black');beam(x+.47,4.63,z,.36,.065,.22,'amber');w.light(x+.47,4.48,z,color,2,10);
 }
 // Original civil vehicles from the Soviet 1980s. Each model is built
 // in the inherited compact footprint; static geometry coalesces by material.
 // No outside meshes or photo textures; model-year visual references in release notes.
 function vehicleKit(x,z,ry=0){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  const bins=new Map(),paint=(col,roughness=.74,metalness=.2)=>new T.MeshStandardMaterial({color:col,roughness,metalness});
  const oldPaint=(col)=>{const m=mat.steel.clone();m.color.set(col);m.onBeforeCompile=mat.steel.onBeforeCompile;m.customProgramCacheKey=mat.steel.customProgramCacheKey;return m;};
  const blue=oldPaint(0x75afc3),ochre=oldPaint(0xd9bd86),wine=oldPaint(0xad7565),rubber=paint(0x292a27,.98,.01),chrome=paint(0xb7b9ac,.44,.74),headlamp=paint(0xc9c9ad,.28,.36),indicator=paint(0xa66e32,.42,.12),taillamp=paint(0x743c2e,.43,.14),seat=paint(0x493d32,.94,0);
  const boxGeo=new T.BoxGeometry(1,1,1),sphereGeo=new T.SphereGeometry(1,18,12);
  const cylGeo=new T.CylinderGeometry(1,1,1,20),torusGeo=new T.TorusGeometry(1,.17,9,24);
  const tmp=new T.Object3D();
  const resolve=k=>typeof k==='string'?mat[k]:k;
  function add(geo,k,xx=0,y=0,zz=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
   const m=resolve(k);if(!m)return;
   tmp.position.set(xx,y,zz);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   const q=geo.index?geo.toNonIndexed():geo.clone();q.applyMatrix4(tmp.matrix);
   if(!q.hasAttribute('normal'))q.computeVertexNormals();
   const a=bins.get(m)||{p:[],n:[],u:[]};bins.set(m,a);
   a.p.push(...q.attributes.position.array);a.n.push(...q.attributes.normal.array);
   if(q.attributes.uv)a.u.push(...q.attributes.uv.array);else for(let i=0;i<q.attributes.position.count;i++)a.u.push(0,0);
   q.dispose();
  }
  const box=(x,y,z,sx,sy,sz,k,rx=0,ry=0,rz=0)=>add(boxGeo,k,x,y,z,sx,sy,sz,rx,ry,rz);
  const ell=(x,y,z,sx,sy,sz,k)=>add(sphereGeo,k,x,y,z,sx,sy,sz);
  const cy=(x,y,z,r,h,k,rx=0,rz=0)=>add(cylGeo,k,x,y,z,r,h,r,rx,0,rz);
  function bar(a,b,r,k){const v=new T.Vector3(...a),d=new T.Vector3(...b),mid=v.clone().lerp(d,.5),rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().sub(v).normalize()));add(cylGeo,k,mid.x,mid.y,mid.z,r,v.distanceTo(d),r,rot.x,rot.y,rot.z);}
  // Closed chamfered section hull. Cross-sections are original dimensional
  // approximations, not scanned photographs or borrowed automotive CAD.
  function loft(rows,k,dx=0){
   const verts=[],ix=[],uv=[];
   for(const [z,r,low,hi,ch=.07] of rows){
    const c=Math.min(ch,r*.45,(hi-low)*.45);
    for(const [x,y] of [[-r+c,low],[r-c,low],[r,low+c],[r,hi-c],[r-c,hi],[-r+c,hi],[-r,hi-c],[-r,low+c]]){verts.push(x+dx,y,z);uv.push(x*.7,y*.7);}
   }
   for(let j=0;j<rows.length-1;j++)for(let i=0;i<8;i++){const a=j*8+i,b=j*8+(i+1)%8,c=a+8,d=b+8;ix.push(a,b,c,b,d,c);}
   const e=(rows.length-1)*8;for(let i=1;i<7;i++){ix.push(0,i+1,i,e,e+i,e+i+1);}
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();add(geom,k);geom.dispose();
  }
  function poly(points,k){
   const n=points.length,verts=[...points.flat(),...points.flat()],idx=[],uv=[];for(let j=0;j<2;j++)for(let i=0;i<n;i++){uv.push(i%2,i<2?0:1);if(i>1){if(j===0)idx.push(0,i-1,i);else idx.push(n,n+i,n+i-1);}}
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(idx);geom.computeVertexNormals();add(geom,k);geom.dispose();
  }
  function wheel(x,z,r,thick,d,spokes=false){
   const y=r+.008;const torusR=r/1.17;
   add(torusGeo,rubber,x,y,z,torusR,torusR,thick/.34,0,Math.PI/2,0);
   if(!spokes)cy(x,y,z,r*.77,thick*.72,rubber,0,Math.PI/2);
   const surf=x+d*thick*.53;
   if(!spokes)cy(surf,y,z,r*.66,.035,chrome,0,Math.PI/2);else add(torusGeo,chrome,surf,y,z,r*.63,r*.63,.085,0,Math.PI/2,0);cy(surf+d*.021,y,z,r*.30,.055,'metal',0,Math.PI/2);
   if(spokes){
    for(let i=0;i<16;i++){const a=i*Math.PI/8,q=a+.18;bar([surf,y+Math.cos(q)*r*.19,z+Math.sin(q)*r*.19],[surf,y+Math.cos(a)*r*.59,z+Math.sin(a)*r*.59],.009,chrome);}
   }else for(let i=0;i<6;i++){const a=i*Math.PI/3;cy(surf+d*.027,y+Math.cos(a)*r*.43,z+Math.sin(a)*r*.43,r*.079,.021,'black',0,Math.PI/2);}
   for(let i=0;i<5;i++){const a=i*2*Math.PI/5;cy(surf+d*.055,y+Math.cos(a)*r*.2,z+Math.sin(a)*r*.2,r*.043,.018,chrome,0,Math.PI/2);}
  }
  function lens(x,y,z,r,k=headlamp){cy(x,y,z,r+.023,.052,'black',Math.PI/2);cy(x,y,z+.035,r+.008,.035,chrome,Math.PI/2);cy(x,y,z+.055,r,.025,k,Math.PI/2);}
  function finish(){for(const [m,a] of bins){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.u,2));geo.computeBoundingSphere();const mesh=new T.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}}
  return {box,ell,cy,bar,loft,poly,wheel,lens,finish,paint,blue,ochre,wine,chrome,headlamp,indicator,taillamp,seat,rubber};
 }
 function vehicle(x,z,kind='truck',ry=0){
  const l=kind==='truck'?4.4:3.3,wide=kind==='truck'?1.9:1.55;
  w.block(x,z,wide+.25,l+.25); // original immutable collision footprint
  const v=vehicleKit(x,z,ry),{box,ell,cy,bar,loft,poly,wheel,lens,finish,blue,ochre,wine,chrome,indicator,taillamp,seat,rubber}=v;
  if(kind==='truck'){
   // GAZ-53-12, civilian flatbed and 1985–86 radiator style.
   const k=x>0?blue:mat.green;
   box(0,.57,0,1.26,.24,4.14,'black');
   for(const d of [-1,1])for(const zz of [-1.34,1.24])wheel(d*.83,zz,.42,.25,d);
   // Front wings and long rounded bonnet separate from high cabin.
   for(const d of [-1,1]){
    ell(d*.69,.87,1.24,.28,.19,.59,k);
    box(d*.79,.58,.13,.34,.12,.62,'metal');box(d*.88,.50,.13,.11,.08,.51,'rust');
   }
   loft([[.37,.59,.65,1.35,.13],[.65,.58,.65,1.34,.14],[1.4,.51,.68,1.30,.12],[2.04,.60,.63,1.18,.11]],k);
   box(0,1.34,.96,.63,.035,1.25,chrome);
   loft([[-.62,.78,.62,1.98,.13],[-.47,.86,.63,2.14,.16],[.24,.88,.62,2.12,.15],[.66,.77,.62,1.91,.16]],k);
   // Front cab with sloped split windscreen, side window frames and door trims.
   for(const d of [-1,1]){
    poly([[d*.045,1.45,.70],[d*.62,1.45,.70],[d*.60,1.85,.70],[d*.045,1.89,.70]],'glass');
    bar([d*.045,1.45,.712],[d*.62,1.45,.712],.024,'black');bar([d*.60,1.85,.712],[d*.045,1.89,.712],.024,'black');bar([d*.62,1.45,.712],[d*.60,1.85,.712],.022,'black');
    poly([[d*.895,1.44,-.44],[d*.895,1.44,.37],[d*.891,1.84,.37],[d*.891,1.93,-.40]],'glass');
    box(d*.862,1.24,-.11,.025,.048,.22,chrome);box(d*.87,.96,-.13,.027,.41,.035,'rust');
    bar([d*.78,1.59,.48],[d*.98,1.65,.64],.025,chrome);box(d*.98,1.65,.64,.06,.20,.14,'black');
    box(d*.91,.72,-.90,.13,.30,.45,'rust');
    lens(d*.62,1.045,2.06,.14);box(d*.79,1.28,2.050,.18,.11,.055,indicator);
   }
   box(0,.99,2.065,1.0,.38,.07,chrome);box(0,.99,2.109,.77,.255,.025,'black');
   for(let i=0;i<9;i++)box(-.34+i*.085,.99,2.125,.038,.24,.021,'metal');
   box(0,.55,2.13,1.81,.16,.13,'steel');box(0,.50,2.208,.45,.12,.021,'black');
   // timber/metal sideboards, ribbing, wooden cargo deck and rear latches.
   box(0,.99,-1.37,1.85,.13,1.86,'wood');
   for(const d of [-1,1]){
    for(let j=0;j<3;j++)box(d*.89,1.11+j*.135,-1.40,.07,.124,1.86,j===1?'rust':'green');
    for(let i=0;i<4;i++)box(d*.943,1.26,-2.27+i*.54,.044,.48,.075,'rust');
   }
   for(let j=0;j<3;j++)box(0,1.11+j*.135,-2.28,1.72,.124,.063,'green');
   for(let i=0;i<8;i++)box(-.77+i*.22,1.067,-1.37,.018,.014,1.75,'black');
   box(0,.56,-2.21,1.65,.13,.10,'rust');for(const d of [-1,1]){box(d*.71,.73,-2.34,.16,.10,.03,taillamp);box(d*.65,1.26,-2.328,.065,.37,.025,'rust');}
  }else{
   // VAZ-2106 "Zhiguli": three-box sedan, four round headlights,
   // twin chrome bumper, four doors and characteristic tail-light clusters.
   const k=x>0?ochre:wine;
   const bodyRows=[[-1.60,.66,.47,.94,.07],[-1.40,.73,.47,1.00,.07],[-.70,.73,.47,1.00,.07],[.55,.73,.47,1.00,.07],[1.48,.70,.47,.94,.07],[1.61,.64,.49,.89,.06]];
   box(0,.42,0,1.03,.22,2.98,'black');loft(bodyRows,k);
   // Cabin is a separate low trapezoid; sloped windscreens and six pillars.
   loft([[-.96,.63,.96,1.04,.025],[-.52,.59,1.0,1.43,.055],[.28,.59,1.0,1.43,.055],[.76,.62,.97,1.04,.025]],k);
   poly([[-.56,1.045,.785],[.56,1.045,.785],[.52,1.37,.405],[-.52,1.37,.405]],'glass');bar([-.56,1.045,.797],[.56,1.045,.797],.012,'black');bar([-.52,1.37,.416],[.52,1.37,.416],.012,'black');
   poly([[-.56,1.045,-.98],[.56,1.045,-.98],[.52,1.37,-.66],[-.52,1.37,-.66]],'glass');
   for(const d of [-1,1]){
    const xx=d*.608;
    poly([[xx,1.04,-.87],[xx,1.04,-.18],[d*.596,1.365,-.18],[d*.589,1.36,-.51]],'glass');
    poly([[xx,1.04,-.10],[xx,1.04,.65],[d*.589,1.36,.27],[d*.596,1.365,-.10]],'glass');
    for(const zz of [-1.03,1.02])wheel(d*.64,zz,.31,.21,d);
    for(const zz of [-.90,-.12,.65])box(d*.738,.73,zz,.017,.41,.019,'black');
    for(const zz of [-.57,.18])box(d*.746,.9,zz,.023,.039,.14,chrome);
    box(d*.735,.62,0,.026,.045,2.89,chrome);
    box(d*.69,1.10,.58,.10,.15,.13,'black');box(d*.74,1.10,.58,.022,.112,.10,chrome);
    // headlamp pair on outlined square black housings, front indicators.
    box(d*.46,.79,1.616,.49,.26,.055,'black');for(const off of [-.117,.117])lens(d*.46+off,.80,1.649,.089);
    box(d*.54,.59,1.65,.23,.084,.043,indicator);
    box(d*.52,.79,-1.616,.32,.18,.035,'black');box(d*.595,.79,-1.642,.14,.13,.021,taillamp);box(d*.445,.79,-1.641,.12,.13,.021,indicator);
   }
   box(0,.79,1.64,.42,.23,.046,'black');for(let i=0;i<7;i++)box(-.17+i*.056,.79,1.669,.016,.205,.02,chrome);
   for(const d of [-1,1]){box(0,.48,d*1.65,1.44,.105,.10,chrome);box(0,.47,d*1.71,.41,.08,.025,'black');}
   box(0,1.006,1.11,.022,.016,.67,chrome);box(0,.998,-1.24,1.16,.015,.022,'black');
   // Lower worn wheel arches and naturally irregular rust marks.
   for(const d of [-1,1])for(let i=0;i<4;i++)box(d*.735,.53+(i%2)*.035,-.66+i*.38,.012,.07,.12,'rust',.14*i);
  }
  finish();
 }
 function oldMotorbike(x,z){
  w.block(x,z,1.95,2.9); // unchanged, includes sidecar
  const {box,ell,cy,bar,loft,poly,wheel,lens,finish,chrome,seat,rubber}=vehicleKit(x,z);
  // Ural M-67-36 civilian sidecar, 1976–83 production family.
  // Three spoked wheels, wide fenders, teardrop tank, low opposing cylinders.
  for(const z of [-.82,.88])wheel(-.38,z,.43,.20,1,true);
  wheel(.71,.03,.43,.20,1,true);
  for(const zz of [-.82,.88]){ell(-.38,.86,zz,.16,.10,.46,'green');bar([-.49,.44,zz],[-.49,.85,zz],.033,chrome);}
  bar([-.38,.45,-.82],[-.38,.79,-.22],.05,'black');bar([-.38,.45,.88],[-.38,1.34,.45],.055,chrome);
  bar([-.39,.79,-.22],[-.39,1.26,.46],.055,'black');bar([-.39,.60,-.65],[-.39,.53,.45],.06,'black');
  for(const d of [-1,1]){bar([-.38+d*.10,.53,.82],[-.38+d*.14,1.27,.50],.034,chrome);bar([-.38+d*.10,.51,-.82],[-.38+d*.15,.96,-.53],.035,'metal');}
  ell(-.38,1.13,.18,.25,.23,.46,'green');cy(-.38,1.35,.20,.07,.035,chrome);
  ell(-.38,1.02,-.40,.22,.11,.31,seat);ell(-.38,1.03,-.73,.19,.085,.20,seat);
  for(const d of [-1,1]){box(-.38+d*.28,.69,-.02,.30,.25,.24,'metal');for(let i=0;i<6;i++)box(-.38+d*(.18+i*.045),.69,-.02,.027,.28,.27,chrome);}
  ell(-.38,.70,-.06,.17,.22,.22,'metal');
  bar([-.38,1.36,.45],[-.84,1.48,.47],.032,chrome);bar([-.38,1.36,.45],[.08,1.48,.47],.032,chrome);
  bar([-.84,1.48,.47],[-.91,1.47,.39],.045,rubber);bar([.08,1.48,.47],[.16,1.47,.39],.045,rubber);
  lens(-.38,1.31,.69,.15);box(-.38,.85,-1.24,.13,.095,.055,'red');
  for(const d of [-1,1]){bar([-.38+d*.22,.54,-.27],[-.38+d*.25,.45,-1.07],.04,chrome);}
  // Boat-shaped open passenger pod in olive enamel; separate curved
  // mudguard, seat back, interior footwell and luggage rack.
  loft([[-1.06,.23,.50,.77,.12],[-.76,.46,.39,.87,.14],[.42,.47,.38,.84,.16],[.77,.40,.48,.78,.14],[1.10,.09,.55,.69,.06]],'green',.49);
  ell(.52,.85,-.37,.32,.084,.25,seat);ell(.52,1.00,-.62,.32,.26,.085,seat);
  box(.52,.82,-.72,.68,.07,.34,'green');ell(.71,.85,.03,.18,.12,.49,'green');
  for(const d of [-1,1])bar([.52+d*.33,.91,-.77],[.52+d*.33,.91,-.40],.024,chrome);
  bar([-.14,.51,-.52],[.45,.50,-.52],.04,'metal');bar([-.14,.52,.52],[.45,.50,.28],.04,'metal');
  finish();
 }
 // A small original environmental vocabulary, all using shared procedural
 // materials. Decorative fragments are deliberately outside interaction lanes.
 function rubble(x,z,n=7){
  for(let i=0;i<n;i++){const a=i*2.39+z,r=.2+(i%4)*.26;const sx=.18+(i%3)*.10,sz=.21+((i+2)%3)*.13;
    b(x+Math.cos(a)*r,.08+i%2*.035,z+Math.sin(a)*r,sx,.13+(i%3)*.06,sz,i%3?'brick':'stone',{ry:a});
  }verge(x+.5,z+.4);
 }
 function pipeRack(x,z,len){
  for(const s of [-1,1]){solid(x+s*1.3,1.85,z,.18,3.7,.18,'rust');b(x+s*1.3,.16,z,.52,.32,.50,'concreteDark');}
  for(let i=0;i<3;i++){pipe(x+(i-1)*.52,3.25+i*.2,z,len,'z',i===1?'metal':'rust',.18);c(x+(i-1)*.52,2.7,z-len/2+.24,.17,.17,1.9,'rust');}
  beam(x,3.95,z,3.05,.21,.23,'rust');
 }
 function chimney(x,z,h=11){
  c(x,1.03,z,.90,1.10,2.06,'concreteDark',{solid:true});c(x,2+(h-2)/2,z,.49,.79,h-2,'brick');
  c(x,h-.25,z,.58,.58,.42,'rust');c(x,h+.015,z,.52,.52,.11,'black');
  for(const y of [2.4,h*.58,h*.87])c(x,y,z,.77-(y/h)*.22,.77-(y/h)*.22,.13,'steel');
  for(let y=2.2;y<h-.7;y+=.38)b(x+.69,y,z,.38,.07,.07,'rust'); 
 }
 function barrel(x,z,k='rust',lean=0){
  c(x,.48,z,.34,.34,.91,k,{rz:lean});for(const y of [.13,.48,.84])c(x,y,z,.351,.351,.085,'steel',{rz:lean});
  c(x,.946,z,.29,.29,.035,'black');c(x+.12,.974,z+.08,.06,.06,.025,'rust');
 }
 function desk(x,z,kind='archive'){
  for(const d of [-1,1])for(const e of [-1,1])b(x+d*.65,.46,z+e*.29,.09,.92,.09,'rust');
  b(x,.96,z,1.55,.12,.75,'wood');b(x-.39,1.04,z-.12,.49,.05,.36,'fabric',{ry:.15});
  b(x+.10,1.10,z-.17,.25,.12,.18,'black');b(x+.46,1.20,z-.12,.11,.44,.11,'metal');b(x+.46,1.42,z-.12,.35,.08,.27,'amber');
  if(kind==='archive'){for(let i=0;i<5;i++)b(x-.32+i*.12,1.20,z+.15,.085,.29,.19,i%2?'wood':'fabric',{ry:i*.05});}
  else {b(x-.36,1.23,z+.09,.44,.37,.09,'black');b(x-.36,1.23,z+.15,.39,.29,.022,'glass');}
 }
 function ruin(x1,x2,z,h=2.15){
  const n=Math.ceil((x2-x1)/.7);
  for(let i=0;i<n;i++){const x=x1+(i+.5)*(x2-x1)/n,y=h*(.49+.46*Math.abs(Math.sin(i*1.51)));solid(x,y/2,z,(x2-x1)/n+.016,y,.34,i%3?'brick':'concreteDark');b(x,y,z,.40,.10,.41,'stone',{ry:i*.46});}
  rubble(x1+.4,z+.55);rubble(x2-.3,z-.55);
 }
 function frameSign(text,x,y,z,width,height,ry=0){
  const g=new T.Group();scene.add(g);g.position.set(x,y,z);g.rotation.y=ry;
  // status plaque uses a narrow solid backing rather than floating billboard.
  const plate=new T.Mesh(new T.BoxGeometry(width+.16,height+.15,.09),mat.green);g.add(plate);
  const placard=w.sign(text,x,y,z+.055,width,height,ry);
  // w.sign may return a mesh or not; parent scene owns its position independently.
  return placard;
 }
 return {T,scene,mat,b,c,sign,solid,slab,beam,door,wallX,wallZ,hall,locker,stack,console,gantry,pipe,bench,tree,verge,junctionLight,vehicle,oldMotorbike,rubble,pipeRack,chimney,barrel,desk,ruin,frameSign};
}
function buildAnthill(w) {
 const {T,scene,mat,b,c,sign,solid,slab,beam,door,wallX,wallZ,hall,locker,stack,console,gantry,pipe,bench,tree,verge,junctionLight,vehicle,oldMotorbike,rubble,pipeRack,chimney,barrel,desk,ruin,frameSign}=districtKit(w);
 // ANTHILL / industrial archive and resonator, (-38,24).
 slab(-39,23,36,29);slab(-38,22,6.6,31,'concreteDark');
 for(let z=11;z<40;z+=2.4){beam(-40.25,.04,z,.085,.025,.85,'amber');beam(-35.75,.04,z,.085,.025,.85,'amber');}
 gantry(-38,34,8,'МУРАВЕЙНИК / УЧЁТ', 'amber');gantry(-38,11.8,7.1,'МАШИННЫЙ ЗАЛ','cyan');
 // Left archive has open east doors to the central axis. Lower record annex is a genuine dead-end room.
 hall(-55.5,-44.3,21,31.8,{east:[23.1,27.0],h:4.15,windows:'office',profile:'office'});sign('АРХИВ / ЛЕНТЫ',-44.08,3.46,25,2.5,.39,Math.PI/2);
 hall(-55.5,-44.3,10.4,20.0,{east:[14,18.1],h:4.05,windows:'office',profile:'office'});sign('КАРТОТЕКА',-44.08,3.45,16,2.3,.36,Math.PI/2);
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
 // Distinct skyline: collapsed brick boilerhouse and suspended pipe bridge,
 // rails and oil tanks in the dead margin. The main corridor is untouched.
 chimney(-55.6,34.8,12.4);chimney(-52.5,33.6,9.3);
 pipeRack(-27.5,25.9,6.6);
 ruin(-57.8,-52.9,39.6,2.65);ruin(-28.5,-23.9,40.5,2.2);
 for(const [x,z] of [[-56.5,32.2],[-50.7,38.8],[-44.9,32.8],[-24.4,36.4],[-33.3,37.7]])rubble(x,z,8);
 for(const [x,z] of [[-53.3,30.5],[-53.0,12.4],[-25.9,18.3],[-24.7,20.1]])barrel(x,z);
 desk(-49.6,28.6);desk(-50.5,12.4);sign('ФОНД № 07',-50.7,2.7,31.57,1.6,.24,Math.PI);
 // Conveyor has a raised belt drive, cable drop, numbered pallets.
 c(-31.7,1.18,26.01,.31,.31,1.98,'rust',{rz:Math.PI/2});c(-30.6,1.18,26.01,.21,.21,.13,'steel',{rz:Math.PI/2});
 for(let i=0;i<4;i++){const z=27.1+i*2.0;b(-31.7,1.33,z,.91,.20,.63,'wood');b(-31.7,1.49,z,.64,.15,.45,'fabric');}
 // Consequences are persistent state reads, not extra quests or collision gates.
 const peopleFlag=new T.Group(),archiveFlag=new T.Group();
 scene.add(peopleFlag);scene.add(archiveFlag);
 peopleFlag.position.set(-35.25,2.4,11.3);archiveFlag.position.set(-40.7,2.4,11.3);
 for(const [g,col] of [[peopleFlag,mat.cyan],[archiveFlag,mat.amber]]){
   const base=new T.Mesh(new T.BoxGeometry(.52,.77,.24),mat.green);g.add(base);
   for(let i=0;i<3;i++){const strip=new T.Mesh(new T.BoxGeometry(.39,.075,.07),col);strip.position.set(0,.22-i*.22,.15);g.add(strip);}
   const lens=new T.Mesh(new T.SphereGeometry(.10,12,8),col);lens.position.set(0,.50,0);g.add(lens);
 }
 const peopleNote=w.sign('СМЕНА ВЫВЕДЕНА',-35.25,3.05,11.43,1.9,.28);
 const archiveNote=w.sign('ФОНД ПРИНЯТ · 07',-40.7,3.05,11.43,1.9,.28);
 peopleFlag.visible=archiveFlag.visible=false;if(peopleNote)peopleNote.visible=false;if(archiveNote)archiveNote.visible=false;
 w.anim?.((t,s)=>{peopleFlag.visible=s?.routes?.anthill==='people';archiveFlag.visible=s?.routes?.anthill==='archive';if(peopleNote)peopleNote.visible=peopleFlag.visible;if(archiveNote)archiveNote.visible=archiveFlag.visible;});
}
function buildBlunt(w){
 const {T,scene,mat,b,c,sign,solid,slab,beam,door,wallX,wallZ,hall,locker,stack,console,gantry,pipe,bench,tree,verge,junctionLight,vehicle,oldMotorbike,rubble,pipeRack,chimney,barrel,desk,ruin,frameSign}=districtKit(w);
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
 // A weathered open maintenance canopy: slanted corrugated roof,
 // oil drums, wheel rack, broken loading apron and abandoned pit.
 const canopy=new T.Group();scene.add(canopy);canopy.position.set(48.5,0,35.6);
 for(const x of [-3.6,3.6])for(const z of [-2.4,2.4]){
   solid(48.5+x,2.0,35.6+z,.19,4,.21,'rust');b(48.5+x,.18,35.6+z,.52,.36,.52,'concreteDark');
 }
 for(let i=0;i<4;i++){const p=new T.Mesh(new T.BoxGeometry(7.75,.12,1.45),mat.rust);p.position.set(0,4.14+(i-1.5)*.24,-2.16+i*1.43);p.rotation.x=-.166;canopy.add(p);}
 for(let i=0;i<5;i++)beam(48.5,3.87+i*.18,33.05+i*1.24,7.75,.14,.14,'steel');
 for(const [x,z] of [[45.6,37.5],[46.3,37.4],[55.2,28.0],[23.6,27.8],[34.0,38.2]])barrel(x,z,iColor(x));
 function iColor(x){return x%2>.65?'green':'rust';}
 for(let i=0;i<3;i++){c(35.9,.4+i*.23,38.9,.39,.39,.22,'black');c(35.9,.5+i*.23,38.9,.21,.21,.03,'steel');}
 ruin(22.1,27.3,39.9,1.8);ruin(43.2,48.1,40.4,1.7);
 for(const [x,z] of [[23.4,32.7],[27.3,35.6],[41.1,34.2],[53.8,20.0],[55.6,18.5]])rubble(x,z,7);
 // Old spring apparatus has distinct insulating towers and dark cable
 // segments around the imaginary pulse, with no barrier on the approach.
 for(let i=0;i<5;i++){const a=i*(Math.PI*2)/5,xx=48+2.35*Math.cos(a),zz=22+2.35*Math.sin(a);
  c(xx,.27,zz,.21,.25,.54,'concreteDark');c(xx,.62,zz,.082,.112,.55,'rust');for(let j=0;j<3;j++)c(xx,.54+j*.16,zz,.15,.15,.077,'metal');
  c(xx,.88,zz,.082,.082,.07,'cyan');
 }
 // Workshop silhouette: a raised exhaust head, pipes, closed roller
 // shutter panels beside real passage; machinery has bolts and hoses.
 chimney(55.8,10.75,8.4);pipeRack(55.2,20.5,3.1);desk(46.4,10.85,'workshop');
 for(const d of [-1,1])for(let i=0;i<6;i++)b(50.05+d*3.6,1.15+i*.39,19.69,1.42,.25,.08,'rust');
 b(52.6,.66,14.3,1.60,.13,1.6,'concreteDark');
 for(let i=0;i<4;i++)b(52.6+(i%2-.5)*1.24,.75,14.3+(Math.floor(i/2)-.5)*1.24,.11,.12,.11,'rust');
 tree(21.8,36.8,6.2);tree(57.9,34.9,4.6);
}
function buildZed(w){
 const {T,scene,mat,b,c,sign,solid,slab,beam,door,wallX,wallZ,hall,locker,stack,console,gantry,pipe,bench,tree,verge,junctionLight,vehicle,oldMotorbike,rubble,pipeRack,chimney,barrel,desk,ruin,frameSign}=districtKit(w);
 // ZED / department-store basement represented by enclosed ground-floor hall, warehouse, road.
 slab(-39,-21.5,36,31);slab(-38,-21.2,6.5,31,'concreteDark');
 gantry(-38,-8,8.0,'РАДУГА / ПОДВАЛ','red');gantry(-46,-33,7.2,'АЗС / СУМЕРКИ','amber');
 // Left warehouse has open east door and closed western end. Courier has space on all sides.
 hall(-55.6,-43.1,-25.5,-15.0,{east:[-22.8,-17.6],h:4.0,floor:'tile',profile:'office',windows:'office'});
 sign('РАДУГА / СКЛАД',-42.94,3.43,-20.3,2.6,.34,Math.PI/2);
 for(const z of [-24.3,-21.15,-17.05])locker(-54.92,z,.9,2.15,1.65);
 for(const [x,z] of [[-52,-23.7],[-52,-16.3],[-46,-24.0]])stack(x,z,1.4,1.2,.94);
 bench(-49.2,-16.6,2.2);w.npc('courier',-48,-20,'worker',.6);
 // Red-lit entrance desk, deliberate offset table and monitors.
 w.npc('zed',-38,-10,'worker',-.45);console(-40.9,-11.15);bench(-42.0,-8.8,1.5);w.light(-39.6,2.5,-10.65,0xee7455,2.9,9);
 // Case hall is traversable west to east, allowing two independent entrances.
 hall(-35.0,-23.2,-30.6,-19.2,{east:[-26.7,-22.2],west:[-27.5,-22.3],h:4.4,floor:'tile',profile:'office',windows:'office'});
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
 // Distinct civilian architecture. Glass shop-front modules with
 // empty panes, faded fascia, a second-storey ruined façade (no floor).
 for(let x=-54.8;x<-44.1;x+=2.1){
   b(x,3.15,-14.79,1.9,.32,.09,'brick');
   b(x,4.86,-14.94,1.9,1.38,.29,'brick');
   b(x,5.78,-14.89,1.92,.17,.34,'rust');
   b(x,5.08,-14.72,1.35,.93,.04,'black');
   b(x,5.08,-14.68,.06,.93,.09,'steel');
   b(x-.31,5.08,-14.66,.52,.78,.024,'glass');
   if(x<-50)b(x+.31,5.08,-14.66,.52,.78,.024,'glass');
   b(x,4.57,-14.75,1.44,.14,.28,'concreteDark');
 }
 sign('УНИВЕРМАГ · РАДУГА',-49.4,4.26,-14.62,5.3,.42);
 // Passage-side mailboxes, bench, telephone and empty notice board.
 desk(-50.7,-16.2,'workshop');desk(-33.3,-29.4,'archive');desk(-40.7,-8.7,'workshop');
 for(let i=0;i<5;i++){b(-43.26,1.18+i*.22,-18.05,.12,.18,1.12,'green');b(-43.16,1.18+i*.22,-18.05,.028,.034,.22,'steel');}
 // Petrol station beside the distinctive sidecar: freestanding canopy,
 // vintage pumps with analogue faces. Stays clear of 'zedRoad' and bike.
 for(const x of [-51.9,-41.0])for(const z of [-35.6,-34.0])solid(x,1.68,z,.18,3.36,.18,'rust');
 beam(-46.45,3.48,-34.8,11.42,.22,2.75,'green');
 beam(-46.45,3.28,-33.45,11.42,.48,.14,'rust');
 for(const x of [-51.9,-41.0]){
    solid(x,.72,-34.75,.62,1.44,.57,'green');b(x,1.24,-34.44,.5,.38,.045,'black');b(x,1.24,-34.405,.42,.29,.025,'amber');b(x,1.11,-34.36,.26,.055,.035,'black');b(x,1.38,-34.36,.31,.04,.035,'steel');
    c(x+.42,.67,-34.73,.038,.038,1.04,'black');
 }
 sign('АЗС № 7 / ЧАЯ НЕ БУДЕТ',-46.45,3.40,-33.32,5.5,.34);
 // A lived-in pizza stop: open carton with folded lid, cups and paper
 // on the existing table, conversationally scaled rather than billboard.
 b(-43.8,1.16,-30.7,.99,.08,.97,'wood');b(-43.8,1.53,-31.18,1.0,.62,.07,'wood',{ry:.04});
 for(const x of [-44.36,-43.27]){c(x,1.34,-30.36,.075,.058,.25,'fabric');c(x,1.47,-30.36,.075,.075,.018,'black');}
 for(const [x,z] of [[-56.4,-12.1],[-45.3,-14.3],[-54.9,-26.4],[-26.0,-32.2],[-22.3,-18.2]])rubble(x,z,9);
 ruin(-57.8,-52.9,-37.4,2.1);ruin(-33.6,-27.5,-35.7,1.9);
 for(const [x,z] of [[-55.6,-27.8],[-26.1,-29.3],[-53.8,-30.2]])barrel(x,z);
 tree(-58.7,-15.4,6.4);tree(-24.4,-39.2,5.5);
}
export function buildWest(w){
 buildAnthill(w.scope ? w.scope('anthill'):w);
 buildBlunt(w.scope ? w.scope('blunt'):w);
 buildZed(w.scope ? w.scope('zed'):w);
}
