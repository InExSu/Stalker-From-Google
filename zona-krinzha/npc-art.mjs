// Original procedural character geometry for Zona Krinzha. Metres, +Y up, +Z forward.
// A person is a joint hierarchy; each rigid clothing/body part batches geometry into
// a handful of material meshes rather than creating a draw call for every seam.
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let n=seed>>>0||1;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function hash(s){let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n;}
const cache=new WeakMap();
function artKit(T){
 if(cache.has(T))return cache.get(T);
 const rand=rng(219421),n=128,bytes=new Uint8Array(n*n*4),height=new Uint8Array(n*n*4);
 const grid=Array.from({length:16*16},()=>rand());
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,v=grid[(x>>3)+(y>>3)*16],weave=Math.cos(x*Math.PI*.5)*Math.cos(y*Math.PI*.5);
  const c=Math.floor(231+10*(v-.5)+9*weave+15*(rand()-.5));
  bytes[i]=bytes[i+1]=bytes[i+2]=c;bytes[i+3]=255;
  height[i]=height[i+1]=height[i+2]=Math.floor(128+17*weave+24*(v-.5)+14*(rand()-.5));height[i+3]=255;
 }
 function tex(a,linear=false){const t=new T.DataTexture(a,n,n,T.RGBAFormat);t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:.015,map:tex(bytes),bumpMap:tex(height,true),bumpScale:.0019});
 const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:0});
 const hard=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.27});
 const sphere=new T.SphereGeometry(1,14,10),smallSphere=new T.SphereGeometry(1,9,7),box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,10);
 const k={cloth,skin,hard,sphere,smallSphere,box,cyl};cache.set(T,k);return k;
}
// Sculpted elliptical cross-sections, with a different front and back radius.
// profile entries: [height, half width, forward depth, rear depth, z centre=0].
function sculpt(T,profile,segments=16,begin=0,end=TAU,caps=true){
 const pos=[],uv=[],indices=[],span=end-begin,full=Math.abs(span-TAU)<.001;
 const rows=profile.length,cols=segments+1;
 for(let j=0;j<rows;j++){
  const [y,rx,front,back,z0=0]=profile[j];
  for(let i=0;i<cols;i++){
   const a=begin+span*i/segments,c=Math.cos(a),s=Math.sin(a);
   pos.push(s*rx,y,(c>=0?front:back)*c+z0);uv.push(i/segments,j/(rows-1));
  }
 }
 for(let j=0;j<rows-1;j++)for(let i=0;i<segments;i++){
  const a=j*cols+i,b=a+1,c=a+cols,d=c+1;indices.push(a,b,d,a,d,c);
 }
 if(full&&caps){for(const [row,order] of [[0,0],[rows-1,1]]){
  const i0=pos.length/3;pos.push(0,profile[row][0],profile[row][4]||0);uv.push(.5,.5);
  for(let i=0;i<segments;i++){const a=row*cols+i;indices.push(i0,order?a:a+1,order?a+1:a);}
 }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 // The seam vertices are duplicated for UV continuity; average their normals.
 if(full){const a=g.attributes.normal;for(let j=0;j<rows;j++){const i=j*cols,k=i+segments,v=new T.Vector3(a.getX(i)+a.getX(k),a.getY(i)+a.getY(k),a.getZ(i)+a.getZ(k)).normalize();a.setXYZ(i,v.x,v.y,v.z);a.setXYZ(k,v.x,v.y,v.z);}}
 return g;
}
function palette(id,variant,random){
 const key=String(id||'').toLowerCase(),v=String(variant||'worker');
 const roles={scout:['#49503c','#3a4034','#555b48','#3c3930','hood','#a88c69'],medic:['#7a806c','#424e44','#9b9f82','#565345','cap','#bc9271'],courier:['#634c3b','#4a4640','#87705a','#554737','beanie','#c39872'],guard:['#3b4542','#373c3c','#52605a','#3b3e31','mask','#a88b70'],scientist:['#8e9385','#555d56','#a1a395','#626657','cap','#c3997d'],worker:['#656a53','#4d5147','#777c61','#504a3c','beanie','#b38b70']};
 let role=roles[v]?v:'worker';if(/guide|escort|scout/.test(key))role='scout';else if(/post|medic|doctor/.test(key))role='medic';else if(/courier|dispatch/.test(key))role='courier';else if(/zed|guard|boltov|watch/.test(key))role='guard';else if(/operator|clock|council|cloak|scient/.test(key))role='scientist';
 const [coat,trousers,patch,pack,hat,skin]=roles[role];return {role,coat,trousers,patch,pack,hat,skin,leather:'#383630',rubber:'#282b29',tape:'#bcb195',stitch:'#958c73',eye:'#333a36',hair:['#43372c','#56504a','#494039'][Math.floor(random()*3)]};
}
export function createPerson(T,{variant='worker',id='person',mat,seed=0}={}){
 const kit=artKit(T),random=rng((typeof seed==='number'?seed:hash(seed))^hash(id)),p=palette(id,variant,random);
 // The two established guard characters retain their scene roles and rigs. Give
 // them two coexisting Soviet field clothing cuts seen in the mid-1980s.
 // Historical visual references: USSR MoD Order 250 (1973), art.60; A. Pecheykin,
 // military history journal 12/2013 on field clothing introduced in 1984.
 // No weapons, armour, or other equipment are attached to either character.
 const uniform=p.role==='guard'?(/boltov/i.test(String(id))?'m73':'m84'):null;
 const oldCut=uniform==='m73';
 if(uniform)Object.assign(p,oldCut?{coat:'#797049',trousers:'#766c46',patch:'#887e55',leather:'#614731',rubber:'#282722',skin:'#bd9979'}:{coat:'#998762',trousers:'#8c7c56',patch:'#a28d63',leather:'#604b35',rubber:'#282722',skin:'#af9170'});
 const root=new T.Group();root.name='person:'+id;const hips=new T.Group();root.add(hips);
 const ground=.116,Hip=.973,L1=.425,L2=.425;
 const heightScale=.955+random()*.075;root.scale.setScalar(heightScale);
 // MeshBuilder: merge all pieces on a pivot, by the three cached materials.
 function builder(parent){
  const sets=new Map();const m4=new T.Matrix4(),normalM=new T.Matrix3(),posv=new T.Vector3(),nv=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler();
  function mesh(geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,type='cloth',uvScale=1){
   let a=sets.get(type);if(!a){a={pos:[],norm:[],uv:[],col:[]};sets.set(type,a);}
   const cc=new T.Color(color);q.setFromEuler(e.set(rx,ry,rz));m4.compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy,sz));normalM.getNormalMatrix(m4);
   const at=geo.attributes,idx=geo.index,count=idx?idx.count:at.position.count;
   for(let j=0;j<count;j++){
    const i=idx?idx.getX(j):j;posv.fromBufferAttribute(at.position,i).applyMatrix4(m4);nv.fromBufferAttribute(at.normal,i).applyMatrix3(normalM).normalize();
    const shade=1; // physically lit; no per-triangle random noise.
    a.pos.push(posv.x,posv.y,posv.z);a.norm.push(nv.x,nv.y,nv.z);a.uv.push((at.uv?.getX(i)||0)*uvScale,(at.uv?.getY(i)||0)*uvScale);
    a.col.push(cc.r*shade,cc.g*shade,cc.b*shade);
   }
  }
  const ell=(color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,type='cloth')=>mesh(kit.sphere,color,x,y,z,sx,sy,sz,rx,ry,rz,type);
  const small=(color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,type='cloth')=>mesh(kit.smallSphere,color,x,y,z,sx,sy,sz,rx,ry,rz,type);
  const bx=(color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,type='cloth')=>mesh(kit.box,color,x,y,z,sx,sy,sz,rx,ry,rz,type);
  function profile(color,points,x=0,y=0,z=0,segments=14,type='cloth',begin=0,end=TAU){const g=sculpt(T,points,segments,begin,end);mesh(g,color,x,y,z,1,1,1,0,0,0,type);g.dispose();}
  function tube(color,points,r=.006,type='cloth'){
   const curve=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));const g=new T.TubeGeometry(curve,Math.max(3,points.length*2),r,5,false);mesh(g,color,0,0,0,1,1,1,0,0,0,type);g.dispose();
  }
  function pouch(color,x,y,z,width,height,depth=.025,ry=0,rz=0){
   const w=width/2,h=height/2,r=Math.min(.012,w*.42,h*.34),path=new T.Shape();
   path.moveTo(-w+r,-h);path.lineTo(w-r,-h);path.quadraticCurveTo(w,-h,w,-h+r);path.lineTo(w,h-r);path.quadraticCurveTo(w,h,w-r,h);path.lineTo(-w+r,h);path.quadraticCurveTo(-w,h,-w,h-r);path.lineTo(-w,-h+r);path.quadraticCurveTo(-w,-h,-w+r,-h);
   const geo=new T.ExtrudeGeometry(path,{depth:Math.max(.007,depth-.008),bevelEnabled:true,bevelSegments:1,bevelSize:.005,bevelThickness:.004,curveSegments:2});
   mesh(geo,color,x,y,z,1,1,1,0,ry,rz,'cloth',5);geo.dispose();
  }
  // Thin original solid badge/garment panel, authored as a simple polygon.
  function panel(color,pts,depth=.003,type='cloth'){
   const shape=new T.Shape();pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
   const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});
   return {g,place:(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{mesh(g,color,x,y,z,1,1,1,rx,ry,rz,type);g.dispose();}};
  }
  function star(color,x,y,z,r,ry=0){const pts=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,v=i%2?r*.41:r;pts.push([v*Math.cos(a),v*Math.sin(a)]);}panel(color,pts,.0015,'hard').place(x,y,z,0,ry);}
  function finish(){
   for(const [type,a] of sets){const g=new T.BufferGeometry();for(const [k,v,n] of [['position',a.pos,3],['normal',a.norm,3],['uv',a.uv,2],['color',a.col,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));g.computeBoundingSphere();const m=new T.Mesh(g,kit[type]);m.castShadow=true;m.receiveShadow=true;parent.add(m);}
  }
  return {ell,small,bx,pouch,profile,tube,panel,star,mesh,finish};
 }
 const torso=builder(hips);
 torso.profile(p.trousers,[[-.12,.13,.096,.095],[-.07,.175,.125,.11],[.015,.169,.126,.118],[.075,.151,.093,.092]],0,0,0,16);
 if(uniform){
  // Longer, unarmoured closed tunic (old cut), and the loose 1984 field jacket.
  // The cut, placket, lapels and fabric shoulder straps sit on the same torso rig.
  const seam=oldCut?'#615a3b':'#776744',edge=oldCut?'#88805a':'#aa9670',button=oldCut?'#927948':'#85734d';
  const profile=oldCut?[[-.145,.218,.159,.140],[-.10,.207,.153,.134],[-.008,.175,.131,.116],[.075,.158,.113,.103],[.16,.155,.109,.102],[.25,.182,.123,.114],[.35,.201,.135,.11],[.429,.216,.12,.099],[.471,.183,.103,.096],[.52,.092,.081,.078]]:[[-.15,.209,.154,.139],[-.085,.204,.149,.132],[.015,.181,.133,.119],[.075,.169,.116,.112],[.156,.178,.124,.114],[.25,.194,.134,.121],[.35,.20,.137,.117],[.43,.217,.124,.106],[.475,.19,.107,.099],[.523,.093,.083,.080]];
  torso.profile(p.coat,profile,0,0,0,24);
  torso.profile(p.skin,[[.497,.061,.049,.048],[.585,.067,.053,.054]],0,0,0,14,'skin');
  // Turn-down collar and its physically overlapping leaves, not a modern high neck.
  torso.profile(edge,[[.475,.091,.085,.081],[.51,.091,.085,.080],[.54,.078,.073,.071]],0,0,0,20);
  for(const d of [-1,1]){
   torso.panel(p.patch,[[0,.013],[d*.039,.049],[d*.101,-.010],[d*.065,-.064],[d*.012,-.023]],.003).place(0,.485,.090,0,-d*.20,0);
   torso.panel(oldCut?'#575e3e':'#8c7c53',[[0,0],[d*.037,.028],[d*.064,-.002],[d*.038,-.020]],.002).place(d*.025,.475,.119,0,d*.12,0);
   // Low-profile fabric shoulder boards; old cut uses subdued olive cloth,
   // 1984 outfit uses the same khaki fabric as the jacket. No invented rank.
   const sx=d*.142,rz=-d*.19;
   torso.bx(oldCut?'#626747':p.patch,sx,.495,-.001,.117,.014,.047,0,0,rz);
   torso.small(button,d*.090,.506,.002,.006,.003,.006,0,0,0,'hard');
   torso.tube(seam,[[d*.087,.507,.024],[d*.141,.496,.025],[d*.191,.481,.023]],.0019);
   // Pockets have shallow fabric folds; they are not removable pouches or gear.
   torso.pouch(p.coat,d*.111,.309,.116,.123,.106,.010,d*.12,0);
   torso.panel(edge,[[-.064,.014],[.064,.014],[.061,-.012],[0,-.027],[-.061,-.012]],.004).place(d*.111,.359,.133,0,d*.12);
   torso.small(button,d*.111,.344,.14,.006,.006,.003,0,0,0,'hard');
   if(!oldCut){torso.pouch(p.coat,d*.123,-.053,.135,.122,.114,.011,d*.16,0);torso.panel(edge,[[-.066,.015],[.066,.015],[.063,-.017],[-.063,-.017]],.0035).place(d*.123,.005,.133,0,d*.15);torso.small(button,d*.123,-.005,.143,.005,.005,.002,0,0,0,'hard');}
   torso.tube(seam,[[d*.167,-.12,.064],[d*.165,-.035,.069],[d*.153,.07,.064],[d*.169,.206,.078],[d*.197,.367,.065],[d*.20,.424,.044]],.0021);
   torso.tube(edge,[[d*.11,-.14,-.07],[d*.112,-.04,-.086],[d*.09,.10,-.099],[d*.093,.25,-.107],[d*.112,.40,-.095]],.0022);
   // Cloth creases near waist, underarms and shoulder seams.
   for(let i=0;i<3;i++){const y=.15+i*.023;torso.tube(i%2?edge:seam,[[d*.14,y,.054],[d*.112,y-.016,.093],[d*.059,y-.01,.109]],.0016);}
  }
  // The cotton tunic has front buttons; the newer jacket has a covered closure.
  torso.tube(seam,[[0,-.142,.159],[0,-.08,.150],[0,.045,.12],[0,.19,.126],[0,.35,.139],[0,.48,.102]],oldCut?.003:.0028);
  if(oldCut){for(let i=0;i<5;i++){const y=.435-i*.079;const z=y>.39?.122:y>.2?.136:.124;torso.small(button,0,y,z,.009,.009,.004,0,0,0,'hard');torso.small('#b39b60',0,y,z+.004,.004,.004,.0015,0,0,0,'hard');}}
  else{torso.tube(edge,[[.017,-.14,.153],[.017,-.08,.151],[.017,.07,.121],[.017,.24,.135],[.016,.375,.138],[.015,.47,.108]],.0027);torso.small(button,0,.465,.118,.007,.007,.003,0,0,0,'hard');}
  // Brown leather waist belt over cloth, restrained rectangular dull buckle.
  torso.profile(p.leather,[[.058,.170,.128,.119],[.106,.169,.126,.117]],0,0,0,20);
  torso.tube('#8e7150',[[-.161,.100,.037],[-.121,.101,.091],[0,.101,.127],[.121,.101,.091],[.161,.100,.037]],.002);
  torso.bx(oldCut?'#a98c53':'#8d805a',0,.082,.135,.057,.044,.010,0,0,0,'hard');
  torso.bx('#5f5137',0,.082,.141,.043,.031,.003,0,0,0,'hard');
  torso.star('#b6a170',0,.082,.144,.012);
 }else{
 // Broad shoulders, tucked waist, abdomen, collar. Small irregular ring shifts give natural fabric drape.
 torso.profile(p.coat,[[-.025,.177,.118,.111],[.065,.169,.115,.106],[.155,.157,.111,.104],[.25,.182,.128,.113],[.37,.202,.136,.114],[.435,.222,.123,.105],[.472,.19,.104,.096],[.52,.092,.082,.08]],0,0,0,18);
 torso.profile(p.patch,[[-.035,.176,.118,.115],[.008,.179,.12,.117],[.033,.174,.117,.11]],0,0,0,18);
 torso.profile(p.leather,[[.073,.164,.119,.113],[.121,.164,.117,.114]],0,0,0,16);
 torso.bx('#a0997f',0,.096,.122,.040,.035,.012,0,0,0,'hard');torso.bx('#34372e',0,.096,.13,.020,.023,.004,0,0,0,'hard');
 torso.tube('#393e34',[[0,.03,.118],[0,.16,.118],[0,.31,.137],[0,.44,.126],[0,.515,.084]],.006);
 torso.tube('#b1a58b',[[0,.11,.123],[0,.21,.122],[0,.34,.140],[0,.46,.12]],.0022,'hard');
 torso.bx('#a09a80',0,.395,.144,.012,.028,.006,0,0,0,'hard');
 torso.profile(p.skin,[[.50,.061,.049,.048],[.585,.067,.053,.054]],0,0,0,14,'skin');
 torso.profile(p.patch,[[.466,.102,.083,.086],[.53,.1,.081,.084],[.548,.081,.066,.069]],0,0,0,16);
 for(const d of [-1,1]){
  // Sewn pockets and flaps; sculpted pouch rather than a flat rectangle.
  torso.pouch(p.patch,d*.115,.267,.115,.118,.145,.024,d*.13,d*.035);
  torso.pouch(p.coat,d*.115,.327,.137,.121,.027,.014,d*.13,d*.035);
  torso.small('#83745c',d*.115,.312,.157,.009,.009,.004,0,0,0,'hard');
  torso.pouch(p.patch,d*.117,.065,.099,.100,.105,.025,d*.16,0);
  torso.tube('#464838',[[d*.155,.04,.08],[d*.167,.15,.075],[d*.192,.29,.085],[d*.21,.417,.052]],.0033);
  torso.tube(p.patch,[[d*.113,.09,-.109],[d*.142,.255,-.12],[d*.137,.445,-.097],[d*.116,.45,.065],[d*.111,.32,.151],[d*.116,.195,.143],[d*.14,.12,.122]],.012);
  torso.bx(p.leather,d*.114,.27,.15,.035,.047,.012,0,d*.09,0);torso.bx('#b0a68d',d*.114,.275,.16,.018,.018,.004,0,0,0,'hard');
 }
 // Distinct utilitarian non-weapon packs, med pouch, weathered fabric and exposed buckles.
 if(p.role==='medic'){
  torso.ell('#9a9985',0,.28,-.175,.17,.23,.10);torso.bx('#cdc7ab',0,.32,-.277,.13,.11,.012);torso.bx('#934c48',0,.32,-.287,.09,.026,.004);torso.bx('#934c48',0,.32,-.288,.026,.09,.004);
  torso.bx('#c3c1a8',-.126,.39,.148,.073,.052,.007);torso.bx('#934c48',-.126,.39,.154,.05,.014,.005);torso.bx('#934c48',-.126,.39,.154,.014,.04,.005);
 }else if(p.role==='courier'){
  torso.ell('#75634c',.015,.225,-.16,.19,.245,.125);torso.bx('#949077',.015,.33,-.267,.32,.10,.045);torso.tube('#393a32',[[-.12,.06,-.22],[-.13,.37,-.26],[-.07,.44,-.22]],.014);
  torso.pouch('#947d51',.08,.12,.163,.22,.17,.050,-.035,.035);torso.bx('#504b38',.08,.15,.22,.21,.042,.01);torso.tube('#766147',[[-.14,.47,.09],[-.057,.25,.16],[.09,.12,.2]],.022);
 }else{
  torso.ell(p.pack,0,.285,-.177,.172,.24,.135);torso.ell(p.patch,0,.27,-.28,.133,.16,.047);
  torso.ell(p.pack,0,.49,-.16,.168,.075,.097);torso.tube(p.leather,[[-.13,.07,-.20],[-.144,.3,-.24],[-.124,.46,-.20]],.015);torso.tube(p.leather,[[.13,.07,-.20],[.144,.3,-.24],[.124,.46,-.20]],.015);
  torso.bx('#aaa389',0,.406,-.304,.065,.024,.008,0,0,0,'hard');
  if(p.role==='scout')torso.ell('#746d55',0,.035,-.19,.18,.07,.088,0,.05,.02);
  if(p.role==='guard')torso.bx('#73806f',.125,.36,.151,.063,.029,.008);
 }
 }
 torso.finish();
 // Each leg's geometry points down the local Y axis. Foot orientation stays approximately planted.
 function makeLeg(d){
  const thigh=new T.Group(),shin=new T.Group(),foot=new T.Group();thigh.position.set(d*.108,-.023,0);hips.add(thigh);shin.position.y=-L1;thigh.add(shin);foot.position.y=-L2;shin.add(foot);
  const A=builder(thigh);
  if(uniform){
   const seam=oldCut?'#625a3c':'#716442',edge=oldCut?'#8a8058':'#a08d62';
   const cut=oldCut?[[-L1,.063,.071,.068],[-.36,.083,.087,.083],[-.27,.1,.095,.092],[-.17,.111,.10,.10],[-.055,.099,.098,.092],[.018,.088,.091,.087]]:[[-L1,.067,.075,.070],[-.36,.077,.084,.08],[-.24,.088,.09,.087],[-.13,.098,.099,.090],[-.055,.098,.1,.093],[.018,.091,.092,.088]];
   A.profile(p.trousers,cut,0,0,0,20);A.tube(seam,[[d*.095,-.07,0],[d*.101,-.17,.003],[d*.088,-.28,0],[d*.072,-.393,0]],.0022);
   for(let i=0;i<3;i++){let y=-.35+i*.028;A.tube(i%2?edge:seam,[[-.045,y,.058],[.006,y-.012,.079],[.054,y+.004,.053]],.0018);}
   if(!oldCut){A.pouch(p.trousers,d*.059,-.19,.069,.086,.117,.009,d*.45,0);A.pouch(p.patch,d*.059,-.137,.085,.088,.026,.008,d*.45,0);A.small('#88754b',d*.059,-.151,.097,.005,.005,.002,0,0,0,'hard');}
  }else{A.profile(p.trousers,[[-L1,.063,.072,.07],[-.37,.077,.083,.081],[-.27,.086,.084,.085],[-.18,.094,.093,.087],[-.065,.096,.098,.093],[.018,.088,.091,.087]],0,0,0,14);
  A.tube('#3e4538',[[d*.095,-.07,0],[d*.093,-.17,.003],[d*.083,-.3,0],[d*.07,-.393,0]],.003);
  A.pouch(p.patch,d*.037,-.245,.071,.074,.13,.018,d*.18,d*.06);A.pouch(p.trousers,d*.037,-.19,.093,.076,.025,.01,d*.18,d*.06);}
  A.finish();
  const B=builder(shin);
  if(uniform){
   B.profile(p.trousers,[[-.14,.067,.067,.066],[-.10,.073,.077,.071],[-.045,.074,.075,.066],[.027,.065,.071,.062]],0,0,0,18);
   // Tall black kirza-style boot shaft, flared calf and narrow ankle.
   B.profile('#33322b',[[-L2,.052,.054,.052],[-.372,.055,.061,.054],[-.304,.058,.065,.057],[-.21,.074,.075,.075],[-.12,.078,.076,.075],[-.083,.076,.076,.074]],0,0,0,20);
   B.profile('#414035',[[-.105,.078,.078,.076],[-.078,.078,.078,.076]],0,0,0,20);
   B.tube('#514b3d',[[0,-.404,-.054],[0,-.30,-.064],[0,-.2,-.075],[0,-.10,-.076]],.002);
   for(let i=0;i<3;i++){let y=-.36+i*.035;B.tube('#454239',[[-.041,y,.039],[.002,y-.007,.061],[.046,y+.006,.04]],.0018);}
  }else{B.profile(p.trousers,[[-L2,.052,.054,.052],[-.36,.055,.063,.056],[-.23,.068,.07,.076],[-.16,.078,.073,.083],[-.07,.072,.073,.067],[.023,.064,.071,.061]],0,0,0,14);
  B.ell(p.patch,0,-.045,.061,.048,.057,.018);for(let n=0;n<3;n++)B.tube('#515341',[[-.045,-.11-n*.013,.064],[0,-.105-n*.012,.076],[.043,-.114-n*.013,.060]],.0028);
  B.profile(p.leather,[[-L2,.055,.056,.055],[-.304,.063,.067,.061],[-.285,.059,.063,.057]],0,0,0,12);}
  B.finish();
  const C=builder(foot);
  if(uniform){
   C.ell('#1c1e19',0,-.095,.055,.077,.022,.143);C.ell('#34332b',0,-.071,.053,.076,.025,.137);C.ell('#414035',0,-.029,.056,.071,.058,.129);C.ell('#39382e',0,.027,-.004,.060,.086,.077);C.ell('#4b483c',0,-.036,.15,.062,.047,.045);
   C.tube('#24251f',[[-.062,-.058,.133],[-.041,-.044,.178],[0,-.04,.191],[.041,-.044,.178],[.062,-.058,.133]],.0023);
   for(let n=0;n<4;n++)C.bx('#1e2120',0,-.113,.002+n*.035,.118,.008,.015);
  }else{
  C.ell(p.rubber,0,-.094,.054,.076,.022,.139);C.ell('#46453c',0,-.072,.053,.076,.026,.137);C.ell(p.leather,0,-.035,.054,.071,.055,.124);
  C.ell(p.leather,0,.032,-.005,.061,.090,.076);C.ell('#514b3d',0,-.038,.145,.061,.043,.039);
  for(let n=0;n<4;n++)C.tube('#87816b',[[-.025,.048-n*.021,.066+n*.012],[.00,.052-n*.02,.074+n*.013],[.025,.048-n*.021,.066+n*.012]],.0024);
  for(let n=0;n<4;n++)C.bx('#1e2120',0,-.113,.002+n*.035,.118,.008,.015);
  }
  C.finish();return {thigh,shin,foot,d};
 }
 const legs=[makeLeg(-1),makeLeg(1)];
 function makeArm(d){
  const upper=new T.Group(),lower=new T.Group();hips.add(upper);upper.position.set(d*.214,.423,0);upper.add(lower);lower.position.y=-.292;
  const A=builder(upper);A.profile(p.coat,[[-.31,.058,.061,.059],[-.23,.067,.069,.066],[-.13,.079,.077,.075],[-.04,.086,.080,.076],[.053,.066,.061,.058]],0,0,0,14);
  A.ell(p.coat,d*.004,-.027,.007,.077,.064,.067);A.tube(p.patch,[[d*.074,-.07,.01],[d*.069,-.145,.009],[d*.062,-.25,.014]],.003);
  if(uniform){if(!oldCut){A.pouch(p.coat,d*.062,-.138,.025,.083,.115,.01,d*Math.PI/2,0);A.pouch(p.patch,d*.075,-.087,.025,.087,.024,.007,d*Math.PI/2,0);}for(let n=0;n<2;n++)A.tube(oldCut?'#6c6341':'#88744d',[[d*.022,-.22-n*.027,.06],[0,-.229-n*.027,.067],[-d*.038,-.213-n*.027,.049]],.0017);}
  else if(d<0){A.ell(p.role==='medic'?'#d1cdad':'#8c876a',d*.073,-.112,.015,.006,.043,.037,0,d*Math.PI/2,0);A.bx(p.role==='medic'?'#994d45':'#4c5447',d*.08,-.112,.014,.008,.014,.042);}
  A.finish();const B=builder(lower);
  B.profile(p.coat,[[-.267,.041,.046,.039],[-.211,.045,.05,.045],[-.13,.054,.056,.05],[-.04,.061,.066,.060],[.02,.054,.059,.055]],0,0,0,13);
  B.ell(p.coat,0,-.048,-.045,.045,.057,.018);
  if(uniform){B.profile(p.patch,[[-.275,.044,.049,.043],[-.247,.047,.052,.045],[-.217,.049,.055,.048]],0,0,0,18);B.small(oldCut?'#957e51':'#7d6a45',d*.036,-.236,.015,.006,.006,.0025,0,d*Math.PI/2,0,'hard');for(let n=0;n<3;n++)B.tube(oldCut?'#6c6341':'#83734f',[[-.035,-.095-n*.024,.041],[0,-.108-n*.024,.058],[.032,-.092-n*.024,.04]],.0017);}
  else B.profile(p.rubber,[[-.27,.041,.044,.040],[-.228,.045,.047,.044]],0,0,0,12);
  const gloves=p.role==='scout'||(p.role==='guard'&&!uniform);const hand=gloves?p.rubber:p.skin,kind=gloves?'cloth':'skin';
  B.ell(hand,0,-.302,.008,.039,.056,.024,0,0,-d*.06,kind);B.ell(hand,-d*.029,-.286,.019,.016,.034,.018,0,0,-d*.34,kind);
  for(let k=0;k<4;k++)B.small(hand,-.025+k*.016,-.347+Math.abs(k-1.5)*.004,.013,.011,.021,.014,.1,0,0,kind);
  B.finish();return {upper,lower,d};
 }
 const arms=[makeArm(-1),makeArm(1)];
 // Face with jaw, temples, cheeks, chin, five-ring projecting nose, eyes and a crown.
 const head=new T.Group();head.scale.set(.93+random()*.11,.96+random()*.065,.94+random()*.09);head.position.set(0,.554,0);hips.add(head);const F=builder(head);
 F.profile(p.skin,[[.005,.047,.038,.045,.008],[.038,.069,.061,.058,.005],[.069,.078,.073,.074,.003],[.112,.085,.090,.079,0],[.151,.084,.083,.083,0],[.205,.078,.077,.082,-.004],[.241,.065,.064,.071,-.009],[.267,.031,.034,.039,-.012],[.274,.003,.003,.003,-.012]],0,0,0,22,'skin');
 for(const d of [-1,1]){
  F.ell(p.skin,d*.083,.119,-.007,.019,.039,.018,0,d*.19,d*.06,'skin');F.ell('#a77e66',d*.093,.118,.003,.009,.023,.009,0,0,d*.06,'skin');
  // Eyes are narrow, inset and shaded; no spherical bug-eyes or full-width visor.
  F.ell('#8c7564',d*.038,.153,.075,.020,.010,.009,0,d*.2,0,'skin');
  F.ell('#aca69b',d*.038,.154,.082,.016,.0052,.0045,0,d*.22,d*.035,'skin');
  F.ell(p.eye,d*.038,.154,.086,.0065,.0059,.0025,0,d*.23,0,'skin');F.small('#191f20',d*.038,.154,.088,.0035,.004,.0015,0,0,0,'skin');
  F.small('#c5cabd',d*.037,.156,.090,.0013,.0013,.0009,0,0,0,'skin');
  F.tube(p.hair,[[d*.017,.165,.084],[d*.037,.169,.079],[d*.054,.165,.066]],.0030,'skin');
  F.tube('#8e6e5a',[[d*.023,.147,.083],[d*.038,.146,.090],[d*.052,.148,.078]],.0014,'skin');
 }
 F.profile(p.skin,[[.098,.009,.003,.009,.092],[.108,.014,.010,.012,.099],[.127,.011,.008,.015,.101],[.149,.009,.004,.013,.085],[.169,.007,.003,.008,.076]],0,0,0,12,'skin');
 for(const d of [-1,1])F.small('#6b5749',d*.008,.103,.102,.0035,.002,.003,0,d*.15,0,'skin');
 F.ell('#a07f6d',0,.072,.073,.022,.005,.010,0,0,0,'skin');F.tube('#5b443b',[[-.017,.072,.077],[0,.071,.084],[.017,.072,.077]],.0013,'skin');
 if(uniform){
  // Distinct heads retain original character face and joint proportions.
  // 1973 pilotka: folding wedge-shaped olive cap with thin centre seam and red star.
  // Newer 1984 kepi: flat rising fabric crown, brown-olive bill, subdued badge.
  F.profile(p.hair,[[.185,.08,.079,.089,-.005],[.207,.083,.077,.087,-.008],[.235,.072,.062,.074,-.012]],0,0,0,18,'skin');
  if(oldCut){
   F.profile(p.coat,[[.193,.086,.098,.099,-.005],[.214,.088,.104,.103,-.006],[.244,.071,.102,.107,-.008],[.273,.041,.087,.092,-.008],[.299,.009,.061,.064,-.006],[.306,.002,.033,.036,-.004]],0,0,0,24);
   F.profile('#867b52',[[.196,.087,.101,.102,-.005],[.219,.090,.105,.106,-.006],[.229,.088,.105,.104,-.007]],0,0,0,24);
   for(const d of [-1,1]){F.tube('#5b5539',[[d*.084,.206,-.07],[d*.09,.219,-.016],[d*.085,.222,.06],[d*.043,.230,.094],[0,.223,.101]],.0025);F.tube('#92835b',[[d*.043,.261,-.080],[d*.024,.294,-.032],[d*.015,.301,.02],[d*.038,.267,.071]],.0018);}
   F.star('#8c4036',0,.233,.104,.015);F.star('#b4a071',0,.233,.106,.0065);
  }else{
   F.profile(p.coat,[[.196,.086,.091,.095,-.004],[.213,.094,.093,.10,-.005],[.243,.096,.096,.10,-.007],[.278,.092,.092,.099,-.009],[.287,.073,.077,.085,-.009],[.291,.006,.009,.01,-.009]],0,0,0,24);
   F.profile('#a18c61',[[.197,.088,.091,.096,-.003],[.217,.095,.095,.102,-.006]],0,0,0,20);
   // Short visor clearly distinguishable from the high folded cap.
   F.ell('#817052',0,.199,.085,.091,.011,.078,-.16);F.tube('#63553e',[[-.074,.190,.102],[-.042,.178,.150],[0,.175,.162],[.042,.178,.15],[.074,.190,.102]],.0024);
   for(const d of [-1,1]){F.tube('#756345',[[d*.093,.225,-.056],[d*.094,.22,-.017],[d*.093,.218,.048]],.0026);F.small('#88764d',d*.094,.245,-.022,.0025,.004,.004,0,d*Math.PI/2,0,'hard');}
   F.star('#7d704c',0,.249,.090,.012);
  }
 }else if(p.hat==='hood'){
  F.profile(p.coat,[[.002,.087,.075,.104,-.010],[.05,.111,.092,.105,-.010],[.13,.115,.112,.106,-.014],[.21,.107,.106,.112,-.017],[.28,.07,.068,.075,-.02],[.30,.01,.01,.01,-.02]],0,0,0,20,'cloth',.60,TAU-.60);
  for(const d of [-1,1])F.tube(p.patch,[[d*.048,.02,.055],[d*.074,.076,.072],[d*.087,.15,.08],[d*.073,.215,.073],[d*.043,.269,.040],[0,.295,.00]],.009);
 }else if(p.hat==='cap'||p.hat==='beanie'){
  const hcol=p.hat==='cap'?p.patch:p.pack;
  F.profile(hcol,[[.202,.083,.089,.086,-.002],[.215,.090,.091,.089,-.005],[.251,.077,.079,.086,-.008],[.279,.049,.055,.056,-.014],[.290,.004,.005,.006,-.013]],0,0,0,18);
  F.profile(p.coat,[[.193,.084,.090,.085,-.002],[.219,.090,.092,.091,-.003]],0,0,0,18);
  if(p.hat==='cap')F.ell(hcol,0,.199,.088,.086,.012,.070,-.14);else for(let k=0;k<5;k++)F.tube(p.patch,[[Math.sin(k*TAU/5)*.076,.22,Math.cos(k*TAU/5)*.07],[Math.sin(k*TAU/5)*.049,.264,Math.cos(k*TAU/5)*.05],[0,.284,-.014]],.0028);
 }else{
  F.profile(p.hair,[[.190,.083,.081,.09,-.005],[.221,.084,.077,.087,-.008],[.250,.067,.063,.071,-.012],[.275,.033,.031,.033,-.012],[.279,.002,.003,.004,-.012]],0,0,0,18);
  F.ell('#42504c',0,.080,.082,.063,.052,.045,0,0,0,'cloth');F.ell('#555b53',0,.075,.12,.037,.039,.026,0,0,0,'hard');
  for(const d of [-1,1]){F.ell('#343b36',d*.044,.068,.101,.027,.032,.019,0,d*.22,0,'hard');F.tube('#494b43',[[d*.006,.10,.115],[d*.055,.13,.086],[d*.085,.15,-.015]],.006);}
 }
 F.finish();
 const shadowGeo=new T.CircleGeometry(.38,20),shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({color:0x151b16,transparent:true,opacity:.18,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;root.add(shadow);
 // Gait uses sagittal two-segment IK: a planted foot passes backward during stance,
 // then lifts and swings forward. No sliding shin/rotating shoe rigidly with thigh.
 function animate(time,{moving=false,speed=1.2,talking=false,idle=true,look=0,lookPitch=0}={}){
  const t=Number.isFinite(time)?time:0,v=clamp(Number.isFinite(speed)?Math.abs(speed):1.2,.35,2.1),f=.90+.26*v,gait=t*f+randomPhase;
  const m=!!moving;
  hips.position.y=Hip-(m?.055:0)+(m?.018*Math.cos(gait*TAU*2):.0025*Math.sin(t*2.15+randomPhase));
  hips.position.x=m?.013*Math.sin(gait*TAU):0;hips.rotation.z=m?.024*Math.sin(gait*TAU):.004*Math.sin(t*1.35+randomPhase);
  hips.rotation.y=m?.032*Math.sin(gait*TAU):0;
  for(const L of legs){
   const c=((gait+(L.d>0?.5:0))%1+1)%1,stance=.61,half=clamp(v*stance/(2*f),.10,.31);let z=.014,y=ground,toe=0;
   if(m){if(c<stance){z=mix(half,-half,c/stance);toe=mix(-.045,.18,Math.max(0,(c/stance-.72)/.28));}else{const u=(c-stance)/(1-stance);z=mix(-half,half,u*u*(3-2*u));y+=.114*Math.sin(Math.PI*u);toe=.18*Math.cos(Math.PI*u);}}
   const dy=hips.position.y+L.thigh.position.y-y,dist=clamp(Math.hypot(dy,z),.12,L1+L2-.001),theta=Math.atan2(-z,dy);
   const alpha=Math.acos(clamp((L1*L1+dist*dist-L2*L2)/(2*L1*dist),-1,1)),beta=Math.acos(clamp((dist*dist-L1*L1-L2*L2)/(2*L1*L2),-1,1));
   L.thigh.rotation.x=theta-alpha;L.thigh.rotation.z=L.d*.022;L.shin.rotation.x=beta;L.foot.rotation.x=-(L.thigh.rotation.x+beta)+toe;
  }
  for(const A of arms){
   const d=A.d,swing=Math.sin(gait*TAU+(d>0?Math.PI:0));A.upper.rotation.z=d*(m?.12:.08);A.upper.rotation.x=m?-.32*swing:-.04+.024*Math.sin(t*1.4+d);
   A.lower.rotation.x=m?-.24-.085*swing:-.14+.025*Math.cos(t*1.1+d);
   if(!m&&talking){const g=.5+.5*Math.sin(t*2.2+d*.8);A.upper.rotation.x-=.20+.22*g;A.upper.rotation.z+=d*.10*g;A.lower.rotation.x-=.40+.25*g;}
  }
  head.rotation.y=clamp(Number(look)||0,-.55,.55)+.035*Math.sin(t*.68+randomPhase);head.rotation.x=clamp(Number(lookPitch)||0,-.22,.25)+(talking?.025*Math.sin(t*3.1):.012*Math.sin(t*1.4));
  // Shadow is independent of rig bob. Character world position/yaw remains caller-owned.
 }
 const randomPhase=random();animate(0);
 return {group:root,animate,role:p.role};
}
