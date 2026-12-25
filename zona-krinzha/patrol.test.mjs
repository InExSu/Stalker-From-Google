import test from 'node:test';
import assert from 'node:assert/strict';
import {makePatrolNavigation,makePatrols,patrolPose,patrolTime,patrolSector,separatePatrolPoses} from './patrol.mjs';
test('navigation routes around actual rectangular blockers and water, not through walls',()=>{
 const nav=makePatrolNavigation({blocks:[[0,0,.4,3]],avoid:[[2,1,.65,1.3]],limit:12}),b=[-10,10,-10,10];
 assert.equal(nav.segmentClear([-5,0],[5,0]),false);
 assert.equal(nav.segmentClear([2.0,-2],[2,4]),false);
 const a=nav.near([-5,0],b),leg=nav.path(a,[5,0],b,true);
 assert.ok(leg.points.length>2);assert.deepEqual(leg.points[0],[-5,0]);assert.deepEqual(leg.points.at(-1),[5,0]);
 for(let i=1;i<leg.points.length;i++)assert.equal(nav.segmentClear(leg.points[i-1],leg.points[i]),true);
});
test('a long loop returns to home and preserves continuity at all leg boundaries',()=>{
 const district={id:'perimeter',x:0,z:76,b:[-17,17,62,98]};
 const {routes,nav}=makePatrols({people:[{id:'guide',x:-4,z:83,ry:0,d:'perimeter'}],districts:[district],blocks:[[0,83,1.3,4]],avoid:[[7,88,1.2,1.1]],limit:106});
 const r=routes.get('guide');assert.ok(r.length>35);
 assert.deepEqual(r.steps[0].a,r.home);assert.deepEqual(r.steps.at(-1).b,r.home);
 for(const step of r.steps)assert.equal(nav.segmentClear(step.a,step.b),true);
 for(let i=1;i<r.steps.length;i++)assert.deepEqual(r.steps[i-1].b,r.steps[i].a);
 let last=patrolPose(r,0);
 for(let t=.05;t<r.duration*3;t+=.05){const p=patrolPose(r,t);assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<.08);assert.equal(nav.segmentClear([p.x,p.z],[p.x,p.z]),true);last=p;}
 assert.deepEqual(patrolPose(r,r.duration*2),patrolPose(r,0));
});
test('isolated safe home cannot teleport across a disconnected component',()=>{
 const district={id:'perimeter',x:0,z:76,b:[-17,17,62,98]};
 const home=[-4,83],walls=[[-5.7,83,.4,2],[-2.3,83,.4,2],[-4,81,1.8,.4],[-4,85,1.8,.4]];
 const {routes,nav}=makePatrols({people:[{id:'guide',x:home[0],z:home[1],ry:0,d:'perimeter'}],districts:[district],blocks:walls,limit:106});
 const r=routes.get('guide');assert.equal(r.length,0);assert.equal(patrolPose(r,500).moving,false);assert.equal(nav.segmentClear(r.home,r.home),true);
});
test('named witnesses and former crew walk from their actual story times',()=>{
 const s={time:98,anthillAt:50};assert.equal(patrolTime('guide',s),98);assert.equal(patrolTime('survivor',s),23);assert.equal(patrolTime('archivist',s),48);assert.equal(patrolTime('W41b',s),3);assert.equal(patrolTime('survivor',{time:52,anthillAt:50}),0);
});
test('map shows coarse region, never exact NPC coordinates',()=>{
 const d={x:0,z:0,b:[-20,20,-20,20]};assert.equal(patrolSector(d,{x:-14,z:-14}),'северо-запад');assert.equal(patrolSector(d,{x:2,z:5}),'середина');assert.equal(patrolSector(d,{x:11,z:1}),'восток');
});
test('pedestrians on crossing lanes anticipate and pass smoothly on open ground',()=>{
 const nav=makePatrolNavigation({blocks:[],limit:12});
 let previous=null,min=Infinity,max=0;
 for(let t=0;t<=10;t+=.05){
  const rows=[{id:'a',pose:{x:t-5,z:0,yaw:Math.PI/2,moving:true,speed:1}},{id:'b',pose:{x:0,z:t-5,yaw:0,moving:true,speed:1}}];
  const p=separatePatrolPoses(rows,nav,{previous,dt:.05}),a=p.get('a'),b=p.get('b');min=Math.min(min,Math.hypot(a.x-b.x,a.z-b.z));
  for(const [id,q] of p){if(previous){const z=previous.get(id);max=Math.max(max,Math.hypot(q.x-z.x,q.z-z.z));}assert.equal(nav.segmentClear([q.x,q.z],[q.x,q.z]),true);}
  previous=p;
 }
 assert.ok(min>.60,'distance '+min);assert.ok(max<.13,'step '+max);
});
test('local separation never enters a wall even when clearance is impossible',()=>{
 const nav=makePatrolNavigation({blocks:[[0,1.04,5,.65],[0,-1.04,5,.65]],limit:12});
 const rows=[{id:'a',pose:{x:-.12,z:0,yaw:Math.PI/2,moving:true,speed:1}},{id:'b',pose:{x:.12,z:0,yaw:-Math.PI/2,moving:true,speed:1}}];
 const p=separatePatrolPoses(rows,nav);for(const q of p.values())assert.ok(nav.segmentClear([q.x,q.z],[q.x,q.z]));
});
