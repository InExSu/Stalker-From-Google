import test from 'node:test';
import assert from 'node:assert/strict';
import {gameKey} from './controls.mjs';
test('all seven physical letter commands are identical under EN and RU layouts',()=>{
 for(const [code,en,ru] of [['KeyW','w','ц'],['KeyA','a','ф'],['KeyS','s','ы'],['KeyD','d','в'],['KeyE','e','у'],['KeyG','g','п'],['KeyM','m','ь']]){
  assert.equal(gameKey({code,key:en}),en);assert.equal(gameKey({code,key:ru}),en);assert.equal(gameKey({code,key:ru.toUpperCase()}),en);
 }
});
test('a change from EN to RU while holding W releases the same key identity',()=>{
 const keys=new Set();keys.add(gameKey({code:'KeyW',key:'w'}));keys.delete(gameKey({code:'KeyW',key:'ц'}));assert.equal(keys.size,0);
 keys.add(gameKey({code:'KeyW',key:'ц'}));keys.delete(gameKey({code:'KeyW',key:'w'}));assert.equal(keys.size,0);
});
test('arrows, Escape, Tab, numeric dialogue shortcuts and Shift remain unchanged',()=>{
 for(const [code,key,n] of [['ArrowUp','ArrowUp','arrowup'],['ArrowDown','ArrowDown','arrowdown'],['ArrowLeft','ArrowLeft','arrowleft'],['ArrowRight','ArrowRight','arrowright'],['Escape','Escape','escape'],['Tab','Tab','tab'],['Digit1','1','1'],['Numpad3','3','3'],['ShiftLeft','Shift','shift']])assert.equal(gameKey({code,key}),n);
});
test('fallback for incomplete/older synthetic events supports EN and RU without guessing physical keys',()=>{
 assert.equal(gameKey({key:'W'}),'w');assert.equal(gameKey({key:'Ц'}),'w');assert.equal(gameKey({code:'Unidentified',key:'у'}),'e');assert.equal(gameKey({key:'ArrowUp'}),'arrowup');assert.equal(gameKey({key:'M'}),'m');assert.equal(gameKey({}),'');
});
test('unmapped physical letters do not accidentally trigger a positional command',()=>{
 assert.equal(gameKey({code:'KeyQ',key:'w'}),'');assert.equal(gameKey({code:'KeyZ',key:'ь'}),'');assert.equal(gameKey({code:'KeyR',key:'r'}),'');
});
