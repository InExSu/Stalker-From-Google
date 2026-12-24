import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,act,options,cross,checkpoint,restore,stable} from './story.mjs';
function reach(){let s=fresh();for(let i=0;i<3;i++)act(s,'chair',2);act(s,'courier',2);act(s,'nut',2);cross(s,13,12);for(let i=1;i<=3;i++)act(s,'dog'+i,2);cross(s,-10,-11);act(s,'case',2);return s;}
test('phase timing',()=>{assert.equal(stable(.1),false);assert.equal(stable(2),true);let s=fresh();act(s,'chair',.1);assert.equal(s.calm,0);});
test('ordered delivery',()=>{let s=fresh();act(s,'nut',2);assert.equal(s.nut,false);for(let i=0;i<3;i++)act(s,'chair',2);assert.equal(Object.keys(options(s))[0],'courier')});
test('first and second gates',()=>{let s=fresh();assert.equal(cross(s,13,12),false);for(let i=0;i<3;i++)act(s,'chair',2);act(s,'courier',2);act(s,'nut',2);assert.ok(cross(s,13,12));assert.equal(cross(s,-10,-11),false);act(s,'dog2',2);assert.equal(s.robots,0);});
test('each ending requires case and own route',()=>{for(const id of ['bike','pizza','road']){let s=reach();act(s,id,2);assert.equal(s.end,id);}});
test('save resumes or rejects invalid chapter',()=>{let s=reach();assert.equal(restore(checkpoint(s)).robots,3);assert.equal(restore({v:1,chapter:2,calm:0,robots:0}),null)});
