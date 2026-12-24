import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,checkpoint,options,act,cross,objective,endings} from './story.mjs';
function atWorks(){
 const s=fresh();act(s,'guide',1);act(s,'tag',2);assert.equal(cross(s,13,12,3),true);return s;
}
function atDesk(choice){
 const s=atWorks();act(s,'light',7);act(s,choice,9);if(choice==='wounded')act(s,'empty',10);
 assert.equal(cross(s,-10,-11,11),true);act(s,'terminal',12);return s;
}
test('starting in the yard exposes neither sample nor endings',()=>{const s=fresh();assert.equal(Object.hasOwn(options(s),'tray'),false);assert.equal(act(s,'tray',0),null);assert.equal(s.end,'');});
test('both a guide and valid entry are required to open the yard gate',()=>{const s=fresh();assert.equal(cross(s,13,12,1),false);act(s,'guide',2);assert.equal(cross(s,13,12,3),false);});
test('a gauge pulse expires, can be retriggered, and opens an ordinary crossing',()=>{const s=fresh();act(s,'guide',0);act(s,'gauge',10);assert.equal(cross(s,13,12,26),false);act(s,'gauge',27);assert.equal(cross(s,13,12,30),true);assert.equal(s.chapter,1);});
test('the service tag admits the quieter alternative',()=>assert.equal(atWorks().chapter,1));
test('the office stays locked without a moral choice, even with the sample',()=>{const s=atWorks();assert.equal(cross(s,-10,-11,6),false);act(s,'light',7);assert.equal(cross(s,-10,-11,8),false);});
test('the same sample cannot be spent twice',()=>{const s=atWorks();act(s,'light',6);act(s,'belt',7);act(s,'wounded',8);assert.equal(s.choice,'register');assert.equal(s.empty,false);assert.equal(s.light,false);});
test('aid reveals an optional collectible, not an automatic secret ending',()=>{const s=atWorks();act(s,'light',6);act(s,'wounded',7);assert.ok(Object.hasOwn(options(s),'empty'));assert.equal(s.empty,false);cross(s,-10,-11,11);act(s,'terminal',12);act(s,'tray',13);assert.equal(s.end,'');});
test('placing the collectible at the scanner gives the hollow ending',()=>{const s=atDesk('wounded');act(s,'tray',13);assert.equal(s.end,'hollow');});
test('an empty tray explains the missing object and leaves both ordinary exits open',()=>{const s=atDesk('belt');assert.ok(act(s,'tray',13));assert.equal(s.end,'');assert.ok(options(s).close);assert.ok(options(s).leave);});
test('two physical choices yield different ordinary endings',()=>{const a=atDesk('belt'),b=atDesk('belt');act(a,'close',13);act(b,'leave',13);assert.equal(a.end,'sealed');assert.equal(b.end,'running');assert.notEqual(endings[a.end].title,endings[b.end].title);});
test('saved choices survive a round trip without restoring a stale gauge pulse',()=>{const s=atDesk('wounded');s.signal=9999;const r=restore(JSON.parse(JSON.stringify(checkpoint(s))));assert.equal(r.empty,true);assert.equal(r.spoken,true);assert.equal(r.signal,0);assert.equal(r.chapter,2);});
test('unknown or implausible checkpoints never skip the gates',()=>{for(const r of [null,{v:3},{v:1,chapter:4},{v:1,chapter:1,met:false},{v:1,chapter:2,met:true,choice:''}])assert.equal(restore(r),null);assert.equal(restore({v:1,chapter:2,met:true,choice:'register',empty:true}).empty,false);});
test('field notes never change a decision or spend an inventory item',()=>{const s=atWorks();const before=checkpoint(s);assert.ok(act(s,'worksLog',8));assert.deepEqual(checkpoint(s),before);});
test('all endings have a player-facing epilogue and can restart from a clean story',()=>{for(const value of Object.values(endings))assert.ok(value.title&&value.text&&value.after);assert.deepEqual(objective(fresh(),0)[1],'guide');});
