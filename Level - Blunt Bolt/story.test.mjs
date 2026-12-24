import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,checkpoint,restore,options,act,cross,phase,stable,objective,endings} from './story.mjs';
function yard(){const s=fresh();act(s,'splint',.1);act(s,'nut',.2);return s;}
function works(){const s=yard();act(s,'spring',1.8);cross(s,13,12,2);return s;}
function office(){const s=works();act(s,'desk',2);act(s,'dial',5.5);act(s,'pendulum',5.7);cross(s,-10,-11,6);return s;}
test('initial state has only talk and observation',()=>{const s=fresh();assert.deepEqual(Object.keys(options(s)).sort(),['observe','splint']);assert.equal(act(s,'spring',1.8),null);});
test('phase accepts only green band and repeats periodically',()=>{assert.equal(stable(.2),false);assert.equal(stable(1.6),true);assert.equal(stable(3.6),false);assert.ok(Math.abs(phase(3.8+1.6)-phase(1.6))<1e-10);});
test('yard gate needs nut and good timing',()=>{const s=yard();assert.equal(cross(s,13,12,.3),false);act(s,'spring',.7);assert.equal(s.gate,false);act(s,'spring',1.8);assert.ok(cross(s,13,12,2));assert.equal(s.chapter,1);});
test('wrong phase in workshop never disables signal',()=>{const s=works();act(s,'desk',2);act(s,'dial',3.6);assert.equal(s.field,false);assert.equal(options(s).pendulum,undefined);});
test('workshop entry and terminal gate depend on the artifact',()=>{const s=works();act(s,'desk',2);act(s,'dial',5.4);assert.ok(s.field);assert.equal(cross(s,-10,-11,5.5),false);act(s,'pendulum',5.6);assert.ok(cross(s,-10,-11,5.7));});
test('third scene restores progress and no transient pulse',()=>{const s=office(),t=restore(checkpoint(s));assert.equal(t.chapter,2);assert.equal(t.signal,0);assert.ok(t.carried);});
test('mercy ending requires choosing to help',()=>{const s=office();assert.equal(act(s,'exit',7),null);act(s,'officer',8);act(s,'exit',9);assert.equal(s.end,'mercy');});
test('camp and science endings do not require rescuing officer',()=>{const a=office(),b=office();act(a,'camp',7);act(b,'science',7);assert.equal(a.end,'camp');assert.equal(b.end,'science');});
test('invalid saved chapter does not skip required progress',()=>{assert.equal(restore({v:1,chapter:2,met:true,nut:true,gate:true}),null);assert.equal(restore({v:1,chapter:1,met:false}),null);assert.equal(restore({v:2,chapter:0}),null);});
test('all endpoints are distinct and new session resets decisions',()=>{assert.equal(new Set(Object.values(endings).map(v=>v.title)).size,3);assert.equal(fresh().end,'');assert.equal(objective(fresh(),0)[1],'splint');});
