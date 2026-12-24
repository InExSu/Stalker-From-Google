import test from 'node:test';
import assert from 'node:assert/strict';
import {PORTALS,HAZARDS,ADS,conclusions,fresh,checkpoint,restore,shift,ready,portal,dismiss,dial,decide,tick} from './story.mjs';
function advance(s,seconds,step=.1){for(let t=0;t<seconds;t+=step)tick(s,Math.min(step,seconds-t));}
test('first portal cannot be used at spawn or wrong lane',()=>{let s=fresh();assert.equal(portal(s),false);advance(s,5);assert.equal(portal(s),false);shift(s,-1);assert.ok(ready(s));});
test('all lanes are bounded and automatic distance advances',()=>{let s=fresh();for(let i=0;i<5;i++)shift(s,-1);assert.equal(s.lane,-1);advance(s,1);assert.ok(s.distance>5);});
test('waiting at a blocked portal eventually fails',()=>{let s=fresh();advance(s,19);assert.ok(s.fail);});
test('obstacle collision applies debt only in occupied lane',()=>{let s=fresh(),b=fresh();shift(b,-1);advance(s,2.1);advance(b,2.1);assert.ok(s.debt>b.debt);});
test('all three properly chosen portals admit the metro',()=>{let s=fresh();for(const t of PORTALS){while(s.lane!==t.lane)shift(s,t.lane-s.lane);while(s.distance<t.distance-.8)tick(s,.1);assert.ok(ready(s));assert.ok(portal(s));}assert.equal(s.stage,1);});
test('advertisements are scheduled and a closed ad cannot score again',()=>{let s=fresh(1);advance(s,1.3);assert.ok(dismiss(s,0));assert.equal(dismiss(s,0),false);assert.equal(s.cleared,1);});
test('four zeroes alone are not enough',()=>{let s=fresh(1);for(let i=0;i<4;i++)dial(s);assert.equal(s.stage,1);});
test('ads and four zeros together enter final room',()=>{let s=fresh(1);for(let i=0;i<4;i++)dial(s);for(let t=0;t<16;t+=.25){tick(s,.25);for(let i=0;i<3;i++)dismiss(s,i);if(s.stage===2)break;}assert.equal(s.stage,2);});
test('metro deadline failure can restart from its checkpoint',()=>{let s=fresh(1);advance(s,38);assert.ok(s.fail);let r=restore(checkpoint(s));assert.equal(r.stage,1);assert.equal(r.fail,'');assert.equal(r.cleared,0);});
test('each ending is distinct, waiting three seconds is also an ending',()=>{let a=fresh(2),b=fresh(2),c=fresh(2);assert.ok(decide(a,'thread'));assert.ok(decide(b,'button'));advance(c,3.2);assert.equal(c.end,'wait');assert.equal(new Set([a.end,b.end,c.end]).size,3);});
test('invalid checkpoint cannot skip to arbitrary states',()=>{assert.equal(restore({v:2,stage:2}),null);assert.equal(restore({v:1,stage:8}),null);assert.equal(restore({v:1,stage:1}).distance,0);});
