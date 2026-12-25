// Recreational NPC walks through the actual authored world occupancy. No player
// collision changes, external navigation library, mutable quest flags, or save key.
const STEP=.5,CLEAR=.08,HALF=STEP*.5;
const LEN=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const wrap=(v,m)=>((v%m)+m)%m;
// Desired stops are human-scale places to wander and then return to. A desired
// coordinate is never a waypoint until the real navigation component accepts it.
const STOPS={
 guide:[[-9,90],[7,89],[3,69],[-8,71]],
 post:[[12,87],[10,70],[-1,66],[2,81]],
 anthillGuide:[[-49,50],[-47,33],[-63,30],[-73,47]],
 operator:[[-58,32],[-49,26],[-70,29],[-68,39]],
 splint:[[52,51],[70,48],[76,37],[59,29]],
 boltov:[[71,29],[78,40],[57,46],[52,27]],
 zed:[[-57,-32],[-55,-48],[-72,-50],[-78,-29]],
 courier:[[-79,-51],[-60,-49],[-58,-32],[-70,-30]],
 clockkeeper:[[58,-31],[56,-49],[76,-52],[78,-36]],
 cloakDesk:[[-12,-15],[-10,-25],[-3,-24],[5,-14]],
 council:[[11,-42],[10,-34],[-9,-39],[-5,-44]],
 // Witnesses first appear at their original outcome anchor, then walk a
 // different loop in the appropriate part of the district.
 survivor:[[-51,52],[-46,50.5],[-58,50],[-59,53]],
 archivist:[[-73,40],[-76,49],[-61,49],[-56,37]],
 W41b:[[-50,50],[-47,46],[-55,44]],W41c:[[-63,52],[-68,48],[-60,43]],
};
// The two named people around the reactor use opposite broad wings.
 // They both explore substantial circuits but cannot meet head-on in the
 // single narrow eastern passage.
 const REGIONS={cloakDesk:[-16,16,-28.0,-10],council:[-16,16,-46,-29.4],anthillGuide:[-81,-43,23,48.25],survivor:[-81,-43,49.5,55]};
const SPEED={guide:1.04,post:.90,anthillGuide:1.02,operator:.84,splint:1.15,boltov:1.09,zed:1.02,courier:1.26,clockkeeper:.94,cloakDesk:.86,council:.88,survivor:.84,archivist:.90,W41b:.92,W41c:.86};
const REST={guide:13,post:9,anthillGuide:9,operator:12,splint:7,boltov:5,zed:8,courier:4,clockkeeper:11,cloakDesk:8,council:10,survivor:13,archivist:11,W41b:8,W41c:12};
// Collision fixtures are half-extents (already include the player's original
// margin). Add only a small pedestrian clearance, then conservatively cover full
// grid cells. Fictional fields and water are restricted only for NPCs.
export function makePatrolNavigation({blocks,avoid=[],limit}){
 const obstacles=[...blocks,...avoid].map(([x,z,a,b])=>[x,z,a+CLEAR,b+CLEAR]);
 const lo=-limit,n=Math.floor(limit*2/STEP)+1,total=n*n,grid=new Uint8Array(total);
 const ix=v=>Math.round((v-lo)/STEP),at=(i,j)=>i*n+j,point=v=>[lo+Math.floor(v/n)*STEP,lo+(v%n)*STEP];
 const cell=(x,z)=>at(ix(x),ix(z));
 for(const [x,z,a,b] of obstacles){
  const i0=clamp(Math.ceil((x-a-HALF-lo)/STEP),0,n-1),i1=clamp(Math.floor((x+a+HALF-lo)/STEP),0,n-1);
  const j0=clamp(Math.ceil((z-b-HALF-lo)/STEP),0,n-1),j1=clamp(Math.floor((z+b+HALF-lo)/STEP),0,n-1);
  for(let i=i0;i<=i1;i++)grid.fill(1,at(i,j0),at(i,j1)+1);
 }
 for(let i=0;i<n;i++)for(let j of [0,1,n-2,n-1]){grid[at(i,j)]=1;grid[at(j,i)]=1;}
 const inside=(p,b)=>p[0]>=b[0]&&p[0]<=b[1]&&p[1]>=b[2]&&p[1]<=b[3];
 function near(target,b,range=5){
  const si=ix(target[0]),sj=ix(target[1]),r=Math.ceil(range/STEP);let best=-1,dist=Infinity;
  for(let i=Math.max(1,si-r);i<=Math.min(n-2,si+r);i++)for(let j=Math.max(1,sj-r);j<=Math.min(n-2,sj+r);j++){
   const k=at(i,j);if(grid[k])continue;const p=point(k);if(!inside(p,b))continue;const d=LEN(p,target);if(d<dist){best=k;dist=d;}
  }return best;
 }
 // Exact segment vs. rectangles, not just endpoint sampling. A straight
 // shortened leg is accepted only if it never intersects the obstacle clearance.
 function segmentClear(a,b){
  if(Math.max(Math.abs(a[0]),Math.abs(a[1]),Math.abs(b[0]),Math.abs(b[1]))>limit-.35)return false;
  const dx=b[0]-a[0],dz=b[1]-a[1],minx=Math.min(a[0],b[0]),maxx=Math.max(a[0],b[0]),minz=Math.min(a[1],b[1]),maxz=Math.max(a[1],b[1]);
  for(const [x,z,sx,sz] of obstacles){
   if(maxx<x-sx||minx>x+sx||maxz<z-sz||minz>z+sz)continue;
   let t0=0,t1=1,hit=true;
   for(const [o,d,l,h] of [[a[0],dx,x-sx,x+sx],[a[1],dz,z-sz,z+sz]]){
    if(Math.abs(d)<1e-10){if(o<l||o>h){hit=false;break;}}
    else{let u=(l-o)/d,v=(h-o)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1){hit=false;break;}}
   }
   if(hit)return false;
  }return true;
 }
 const parent=new Int32Array(total),queue=new Int32Array(total);
 function path(from,desired,b,exact=false){
  if(from<0)return null;
  parent.fill(-2);parent[from]=-1;queue[0]=from;let head=0,tail=1,best=from,dist=Infinity,goal=exact?cell(desired[0],desired[1]):-1;
  while(head<tail){
   const u=queue[head++],p=point(u),d=LEN(p,desired);
   if(d<dist){best=u;dist=d;}if(u===goal||d<1e-9){best=u;break;}
   const i=Math.floor(u/n),j=u%n;
   for(const [a,c] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
    if(a<1||c<1||a>=n-1||c>=n-1)continue;const v=at(a,c);
    if(grid[v]||parent[v]!==-2||!inside(point(v),b))continue;
    parent[v]=u;queue[tail++]=v;
   }
  }
  if(exact&&best!==goal)return null;
  let rev=[];for(let v=best;v!==-1;v=parent[v])rev.push(point(v));rev.reverse();
  // Greedy string pulling: the visible route follows diagonal open lanes,
  // instead of jittering through the axis-aligned planning grid.
  const out=[rev[0]];for(let k=0;k<rev.length-1;){let j=rev.length-1;while(j>k+1&&!segmentClear(rev[k],rev[j]))j--;if(!segmentClear(rev[k],rev[j]))return null;out.push(rev[j]);k=j;}
  return {points:out,last:best};
 }
 return {near,path,point,segmentClear,obstacles,limit};
}
export function makePatrols({people,districts,blocks,avoid=[],limit}){
 const nav=makePatrolNavigation({blocks,avoid,limit}),routes=new Map();
 for(const p of people){
  const district=districts.find(d=>d.id===p.d);if(!district)continue;
  const bounds=REGIONS[p.id]||district.b;
  const home=nav.near([p.x,p.z],bounds,5);
  if(home<0)continue;
  const gridHome=nav.point(home),rawHome=[p.x,p.z];
  const within=rawHome[0]>=bounds[0]&&rawHome[0]<=bounds[1]&&rawHome[1]>=bounds[2]&&rawHome[1]<=bounds[3];
  // Keep the exact authored starting point when its short connection to the
  // navigation grid is clear. No 0.2 m snap from the scripted camp arrival.
  const H=within&&nav.segmentClear(rawHome,gridHome)?rawHome:gridHome,speed=SPEED[p.id]||1.02,stops=STOPS[p.id]||[];
  const steps=[];let current=home,length=0,elapsed=0;
  let lastYaw=p.ry||0;
  const rest=(a,duration)=>{steps.push({a,b:a,begin:elapsed,end:elapsed+duration,yaw:lastYaw,speed:0});elapsed+=duration;};
  const fly=(points)=>{for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=LEN(a,b);if(len<.001)continue;
    lastYaw=Math.atan2(b[0]-a[0],b[1]-a[1]);const secs=len/speed;
    steps.push({a,b,begin:elapsed,end:elapsed+secs,yaw:lastYaw,speed});elapsed+=secs;length+=len;
  }};
  rest(H,REST[p.id]||8);fly([H,gridHome]);
  let stopIndex=0;
  for(const desired of stops){
   const leg=nav.path(current,desired,bounds);if(!leg||leg.points.length<2||LEN(leg.points[0],leg.points.at(-1))<3.8)continue;
   fly(leg.points);current=leg.last;rest(nav.point(current),3.6+((stopIndex++*3+p.id.length)%7)*.7);
  }
  const back=nav.path(current,gridHome,bounds,true);if(back){fly(back.points);fly([gridHome,H]);}
  if(!back||length<8){ // safe fallback: do not teleport off a disconnected piece of terrain
   routes.set(p.id,{id:p.id,d:district.id,bounds,home:H,length:0,duration:1,steps:[{a:H,b:H,begin:0,end:1,yaw:p.ry||0,speed:0}]});continue;
  }
  routes.set(p.id,{id:p.id,d:district.id,bounds,home:H,length,duration:elapsed,steps});
 }
 return {routes,nav};
}
export function patrolPose(route,time){
 const t=wrap(Number.isFinite(time)?Math.max(0,time):0,route.duration);
 const q=route.steps.find(v=>t<v.end)||route.steps.at(-1),u=clamp((t-q.begin)/(q.end-q.begin||1),0,1);
 return {x:q.a[0]+(q.b[0]-q.a[0])*u,z:q.a[1]+(q.b[1]-q.a[1])*u,yaw:q.yaw,speed:q.speed,moving:q.speed>0,bounds:route.bounds};
}
export function patrolTime(id,s){
 const since=id==='W41b'||id==='W41c'?(s.anthillAt??s.time)+45:id==='survivor'?(s.anthillAt??s.time)+25:id==='archivist'?(s.anthillAt??s.time):0;return Math.max(0,s.time-since);
}
export function patrolSector(d,p){
 const dx=(p.x-d.x)/(Math.max(1,(d.b[1]-d.b[0])*.5)),dz=(p.z-d.z)/(Math.max(1,(d.b[3]-d.b[2])*.5));
 const z=dz<-.31?'север':dz>.31?'юг':'',x=dx<-.31?'запад':dx>.31?'восток':'';
 return z&&x?z+'о-'+x:z||x||'середина';
}

// A small local passing-space adjustment on crossing paths. It is calculated
// from the same clock as the base routes; camera proximity and save/reload
// cannot change it. Candidate offsets must themselves stay in safe space.
export function separatePatrolPoses(rows,nav,{previous=null,dt=.1}={}){
 const base=new Map(rows.map(({id,pose})=>[id,{...pose}]));
 const out=new Map([...base].map(([id,p])=>[id,{...p}]));
 const ids=[...out.keys()].sort(),point=p=>[p.x,p.z];
 const inside=(p,x,z)=>!p.bounds||(x>=p.bounds[0]&&x<=p.bounds[1]&&z>=p.bounds[2]&&z<=p.bounds[3]);
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const a=out.get(ids[i]),b=out.get(ids[j]),dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
  // Start the adjustment a full stride before body contact, so there is time
  // to make the visible sidestep at an ordinary walking pace.
  if(d>=1.8)continue;
  const vx=Math.sin(a.yaw)*a.speed-Math.sin(b.yaw)*b.speed,vz=Math.cos(a.yaw)*a.speed-Math.cos(b.yaw)*b.speed;
  const v=Math.hypot(vx,vz),nx=v>.07?-vz/v:Math.cos(a.yaw),nz=v>.07?vx/v:-Math.sin(a.yaw);
  const shove=Math.min(.57,(1.8-d)*.62),oldA=previous?.get(ids[i]),oldB=previous?.get(ids[j]);
  const priorProjection=((oldB?.ox||0)-(oldA?.ox||0))*nx+((oldB?.oz||0)-(oldA?.oz||0))*nz;
  // Do not exchange sides half way through an encounter. Prefer the
  // previously chosen passing side, or the side of initial separation.
  const side=Math.abs(priorProjection)>.025?Math.sign(priorProjection):(dx*nx+dz*nz<-.04?-1:1);
  const preferred=[nx*side,nz*side],opposite=[-nx*side,-nz*side];
  const continuity=(id,p)=>{const prev=previous?.get(id),q=base.get(id);return prev?Math.hypot(p.x-q.x-prev.ox,p.z-q.z-prev.oz):0;};
  let best=[a,b],score=d-.24*(continuity(ids[i],a)+continuity(ids[j],b));
  for(const [x,z] of [preferred,opposite]){
   let feasible=false;
   for(const [sa,sb] of [[shove,shove],[0,Math.min(.94,2*shove)],[Math.min(.94,2*shove),0]]){
    const pa={...a,x:a.x-x*sa,z:a.z-z*sa},pb={...b,x:b.x+x*sb,z:b.z+z*sb};
    if(!inside(a,pa.x,pa.z)||!inside(b,pb.x,pb.z)||(sa&&!nav.segmentClear(point(a),point(pa)))||(sb&&!nav.segmentClear(point(b),point(pb))))continue;
    feasible=true;const gap=Math.hypot(pa.x-pb.x,pa.z-pb.z),quality=gap-(sa+sb)*.045-.24*(continuity(ids[i],pa)+continuity(ids[j],pb));
    if(quality>score+.002){best=[pa,pb];score=quality;}
   }
   if(feasible)break;
  }
  out.set(ids[i],best[0]);out.set(ids[j],best[1]);
 }
 const maxStep=Math.max(0,dt)*1.12;
 for(const [id,p] of out){
  const q=base.get(id),old=previous?.get(id);let ox=p.x-q.x,oz=p.z-q.z;
  if(old){const x=ox-old.ox,z=oz-old.oz,d=Math.hypot(x,z),f=d>maxStep?maxStep/d:1;ox=old.ox+x*f;oz=old.oz+z*f;}
  // Near a wall, shorten the offset rather than allowing a body to enter it.
  for(let i=0;i<8&&(!inside(q,q.x+ox,q.z+oz)||!nav.segmentClear(point(q),[q.x+ox,q.z+oz]));i++){ox*=.65;oz*=.65;}
  if(!inside(q,q.x+ox,q.z+oz)||!nav.segmentClear(point(q),[q.x+ox,q.z+oz])){ox=0;oz=0;}
  let x=q.x+ox,z=q.z+oz;
  if(old){
   // Cap the *actual* body motion rather than only the lateral offset. Even
   // if a wall invalidates a previous sidestep, there is no one-frame snap.
   const step=Math.max(0,dt)*(Math.max(.35,q.speed)+1.12),from=point(old),target=[x,z];
   const clipped=(to)=>{const a=to[0]-from[0],b=to[1]-from[1],d=Math.hypot(a,b),f=d>step?step/d:1;return [from[0]+a*f,from[1]+b*f];};
   let next=clipped(target);
   if(!nav.segmentClear(from,next)){
    // Return toward the underlying safe route point if visible, otherwise
    // use the same local navigation component to round the corner.
    const options=[clipped(point(q)),clipped([old.baseX??old.x,old.baseZ??old.z])];
    next=options.find(v=>nav.segmentClear(from,v)&&LEN(v,from)>.0005)||from;
    if(next===from&&step>0){
     const b=q.bounds||[-nav.limit+1,nav.limit-1,-nav.limit+1,nav.limit-1],start=nav.near(from,b,2),leg=nav.path(start,point(q),b);
     if(leg){for(const v of leg.points){const r=clipped(v);if(LEN(r,from)>.0005&&nav.segmentClear(from,r)){next=r;break;}}}
    }
   }
   [x,z]=next;ox=x-q.x;oz=z-q.z;
   const d=Math.hypot(x-old.x,z-old.z);
   if(dt>0){q.moving=d>.005;q.speed=q.moving?Math.min(2.1,d/dt):0;if(q.moving)q.yaw=Math.atan2(x-old.x,z-old.z);}
  }
  out.set(id,{...q,x,z,ox,oz,baseX:q.x,baseZ:q.z});
 }
 return out;
}
