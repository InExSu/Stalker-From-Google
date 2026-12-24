import {test} from 'node:test';import assert from 'node:assert/strict';import {fresh,checkpoint,restore,act,toggle,tick,cross,nodes} from './story.mjs';
function start(){let s=fresh();for(const id of ['terminal','audit','permit'])act(s,id);assert.ok(cross(s,13,12));return s;}
test('ordered entry and denied gate',()=>{let s=fresh();act(s,'permit');assert.equal(cross(s,13,12),false);assert.equal(start().chapter,1)});
test('shield and scan affect fictional exposure',()=>{let s=start();tick(s,5,{x:6,z:0},0);assert.equal(s.dose,0);toggle(s);tick(s,5,{x:6,z:0},0);assert.ok(s.dose>0);});
test('sample requires scan, all three in any order',()=>{let s=start();act(s,'north');assert.equal(s.nodes.length,0);toggle(s);for(const id of [...nodes].reverse())act(s,id);assert.equal(s.nodes.length,3);assert.ok(cross(s,-10,-11));});
test('exposure and cooldown',()=>{let s=start();toggle(s);tick(s,30,{x:6,z:0},0);assert.ok(s.failed);s=start();toggle(s);tick(s,12,{x:6,z:0},0);act(s,'well');assert.equal(s.mode,'shield');assert.equal(s.dose,0);});
test('three endings and independent checkpoint',()=>{for(const id of ['free','paradox','accept']){let s=start();toggle(s);for(const n of nodes)act(s,n);cross(s,-10,-11);act(s,'station');assert.equal(restore(checkpoint(s)).nodes.length,3);act(s,id);assert.equal(s.end,id);}});
