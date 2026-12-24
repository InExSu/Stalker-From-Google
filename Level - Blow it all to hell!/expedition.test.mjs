import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,checkpoint,options,act,cross,objective,endings} from './story.mjs';
import {freshExp,restoreExp,expPhase,expOptions,expTick,dropExp,atDepot,confirmExpReturn,canDeliver,surveySpots} from './expedition.mjs';
function works(){const s=fresh();act(s,'guide',1);act(s,'tag',2);cross(s,13,12,3);return s;}
function active(){const s=works();act(s,'depot',0);return s;}
function office(s){act(s,'light',8);act(s,'belt',9);assert.ok(cross(s,-10,-11,10));act(s,'terminal',11);return s;}
test('optional expedition is unavailable before the factory, existing route remains open',()=>{const s=fresh();assert.deepEqual(expOptions(s),{});assert.equal(act(s,'depot',1),null);const t=works();assert.ok(options(t).depot);office(t);act(t,'leave',12);assert.equal(t.end,'running');});
test('cache cannot be taken before accepting the field case',()=>{const s=works();assert.equal(act(s,'film',1),null);assert.equal(s.exp.pack.length,0);act(s,'depot',2);assert.ok(options(s).film);});
test('visible phase cycle wraps and warns before pulse',()=>{assert.equal(expPhase(21,0).kind,'clear');assert.equal(expPhase(24,0).kind,'warn');assert.equal(expPhase(28,0).kind,'pulse');assert.equal(expPhase(35,0).kind,'ease');assert.equal(expPhase(36,0).kind,'clear');assert.deepEqual(expPhase(35,2),expPhase(1,0));});
test('two slots only, no duplicate sample or third cache taken',()=>{const s=active();act(s,'film',1);const c=s.exp.charge;assert.equal(act(s,'film',2),null);assert.equal(s.exp.charge,c);act(s,'badge',2);const before=s.exp.charge;assert.ok(act(s,'spark',3));assert.deepEqual(s.exp.pack,['film','badge']);assert.equal(s.exp.charge,before);});
test('wrong sample combination cannot deliver a contract',()=>{const s=active();act(s,'badge',1);act(s,'spark',2);assert.equal(canDeliver(s.exp,'archive'),false);assert.equal(canDeliver(s.exp,'crew'),false);assert.equal(act(s,'archiveDesk',3),null);assert.equal(act(s,'crewDesk',3),null);});
test('drop only at the deposit station, dropped cache can be recovered again',()=>{const s=active();act(s,'badge',1);act(s,'spark',2);assert.equal(dropExp(s,'badge',{x:-10,z:2.7}),false);assert.equal(dropExp(s,'badge',{x:0,z:10.6}),true);assert.ok(options(s).badge);assert.deepEqual(s.exp.pack,['spark']);});
test('sample consumes charge and refuses inadequate charge without acquiring',()=>{const s=active();s.exp.charge=20;act(s,'spark',1);assert.equal(s.exp.charge,20);assert.equal(s.exp.pack.length,0);});
test('side bay drains charge; pulse stronger than calm; main aisle does not drain',()=>{const a=active(),b=active(),c=active();expTick(a,1,{x:-10,z:6},1);expTick(b,1,{x:-10,z:6},28);expTick(c,3,{x:0,z:5},28);assert.ok(a.exp.charge<100);assert.ok(b.exp.charge<a.exp.charge);assert.equal(c.exp.charge,100);});
test('safe recharge preserves pack and counts a new trip only once',()=>{const s=active();act(s,'film',1);expTick(s,2,{x:-10,z:6},1);assert.ok(s.exp.away);act(s,'depot',5);assert.equal(s.exp.charge,100);assert.deepEqual(s.exp.pack,['film']);assert.equal(s.exp.trips,1);act(s,'depot',6);assert.equal(s.exp.trips,1);});
test('empty battery ejects with no permanent main story loss',()=>{const s=active();act(s,'light',1);act(s,'wounded',2);act(s,'film',3);s.exp.charge=2;assert.equal(expTick(s,1,{x:9,z:-5},28),true);assert.equal(s.choice,'aid');assert.equal(s.exp.charge,45);assert.deepEqual(s.exp.pack,[]);assert.ok(options(s).film);assert.equal(s.exp.losses,1);});
test('archive and rescue are exclusive and unlock separate terminal choices',()=>{const a=active();act(a,'film',1);act(a,'spark',2);assert.ok(canDeliver(a.exp,'archive'));act(a,'archiveDesk',3);assert.equal(a.exp.contract,'archive');assert.deepEqual(a.exp.pack,[]);assert.equal(act(a,'crewDesk',4),null);office(a);assert.ok(options(a).lastLog.includes('Опубликовать'));act(a,'lastLog',12);assert.equal(a.end,'witness');
 const b=active();act(b,'film',1);act(b,'badge',2);act(b,'crewDesk',3);office(b);assert.ok(options(b).lastLog.includes('эвакуации'));act(b,'lastLog',12);assert.equal(b.end,'evacuated');assert.notEqual(endings[a.end].title,endings[b.end].title);});
test('contract result does not remove original finale choices',()=>{const s=active();act(s,'film',1);act(s,'badge',2);act(s,'crewDesk',3);office(s);assert.ok(options(s).close&&options(s).tray&&options(s).leave);act(s,'close',12);assert.equal(s.end,'sealed');});
test('old checkpoint remains valid and optional survey defaults clean',()=>{const s=restore({v:1,chapter:1,met:true,tag:true,choice:'',light:false,empty:false,spoken:false});assert.ok(s);assert.deepEqual(s.exp,freshExp());assert.ok(options(s).depot);});
test('confirmed checkpoint round-trip preserves pack, charge, contract; invalid data sanitized',()=>{const s=active();act(s,'film',1);assert.ok(confirmExpReturn(s,{x:0,z:10.6}));const r=restore(checkpoint(s));assert.deepEqual(r.exp.pack,['film']);assert.equal(r.exp.charge,s.exp.charge);const bad=restoreExp({active:true,seed:999,charge:-1,pack:['film','film','unknown','badge','spark'],contract:'unknown'});assert.equal(bad.seed,35);assert.equal(bad.charge,45);assert.deepEqual(bad.pack,[]);act(s,'badge',2);act(s,'crewDesk',3);const n=restore(checkpoint(s));assert.equal(n.exp.contract,'crew');assert.deepEqual(n.exp.pack,[]);});
test('safe station is physical, not a remote menu',()=>{assert.ok(atDepot({x:0,z:10.6}));assert.equal(atDepot({x:4,z:10.6}),false);});

test('AUTOSAVE in the bay cannot replace the last confirmed post inventory or preserve unearned return',()=>{
 const s=active();act(s,'light',1);act(s,'wounded',2);act(s,'film',3);act(s,'badge',4);
 expTick(s,1,{x:-10,z:3},5);
 const raw=JSON.parse(JSON.stringify(checkpoint(s)));
 assert.equal(raw.exp.away,true);assert.deepEqual(raw.exp.pack,['film','badge']);assert.deepEqual(raw.exp.safe.pack,[]);
 const r=restore(raw);assert.equal(r.chapter,1);assert.equal(r.choice,'aid');assert.equal(r.exp.active,true);
 assert.equal(r.exp.charge,100);assert.deepEqual(r.exp.pack,[]);assert.equal(r.exp.trips,0);assert.equal(r.exp.away,false);
 assert.ok(options(r).film&&options(r).badge);
});
test('a physical arrival at the depot confirms the two samples and charge without recharge; drop then stays confirmed',()=>{
 const s=active();act(s,'film',1);act(s,'badge',2);expTick(s,1,{x:-10,z:3},3);
 assert.equal(confirmExpReturn(s,{x:0,z:5.2}),false);assert.equal(confirmExpReturn(s,{x:0,z:8.2}),true);
 assert.equal(confirmExpReturn(s,{x:0,z:10.6}),false);
 const r=restore(checkpoint(s));assert.deepEqual(r.exp.pack,['film','badge']);assert.equal(r.exp.charge,s.exp.charge);assert.equal(r.exp.trips,1);
 act(r,'depot',4);assert.equal(r.exp.trips,1);assert.equal(dropExp(r,'badge',{x:0,z:10.6}),true);
 const dropped=restore(checkpoint(r));assert.deepEqual(dropped.exp.pack,['film']);assert.equal(dropped.exp.charge,100);assert.equal(dropped.exp.trips,1);
});
test('second expedition reload restores exactly previously confirmed specimen, never new specimen',()=>{
 const s=active();act(s,'film',1);confirmExpReturn(s,{x:0,z:10.6});act(s,'depot',2);
 act(s,'spark',3);expTick(s,2,{x:9,z:-5},4);
 const raw=checkpoint(s);assert.deepEqual(raw.exp.pack,['film','spark']);assert.deepEqual(raw.exp.safe.pack,['film']);
 const r=restore(raw);assert.deepEqual(r.exp.pack,['film']);assert.equal(r.exp.charge,100);assert.equal(r.exp.trips,1);assert.equal(canDeliver(r.exp,'archive'),false);
});
test('legacy pre-fix unsafe saved pack is not teleported; ordinary legacy safe save retains its sample',()=>{
 const legacy={v:1,chapter:1,met:true,tag:true,choice:'register',exp:{active:true,seed:3,charge:31,pack:['film','badge'],away:true,trips:2,losses:1,contract:''}};
 const r=restore(legacy);assert.equal(r.choice,'register');assert.equal(r.exp.active,true);assert.equal(r.exp.charge,45);assert.deepEqual(r.exp.pack,[]);assert.equal(r.exp.trips,2);assert.equal(r.exp.losses,1);
 legacy.exp.away=false;const safe=restore(legacy);assert.deepEqual(safe.exp.pack,['film','badge']);assert.equal(safe.exp.charge,31);
});
test('field depletion commits penalty even when previously confirmed inventory exists',()=>{
 const s=active();act(s,'film',1);confirmExpReturn(s,{x:0,z:10.6});act(s,'depot',2);act(s,'badge',3);
 s.exp.charge=1;assert.equal(expTick(s,1,{x:-10,z:3},28),true);
 const r=restore(checkpoint(s));assert.deepEqual(r.exp.pack,[]);assert.equal(r.exp.charge,45);assert.equal(r.exp.losses,1);assert.equal(r.exp.trips,1);
});
test('delivering evidence physically at the matching desk is itself durable, not an unconfirmed return',()=>{
 const s=active();act(s,'film',1);act(s,'spark',2);assert.equal(s.exp.away,true);act(s,'archiveDesk',3);
 const r=restore(checkpoint(s));assert.equal(r.exp.contract,'archive');assert.equal(r.exp.away,false);assert.deepEqual(r.exp.pack,[]);assert.equal(r.exp.trips,1);
});