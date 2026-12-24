import {makeWorld} from './world.mjs';
import {PORTALS,HAZARDS,ADS,conclusions,fresh,restore,checkpoint,enter,shift,ready,portal,dismiss,dial,decide,tick} from './story.mjs';
const $=id=>document.getElementById(id);
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('notime.1.'+k))??f;}catch{return f;}};
const save=(k,v)=>{try{localStorage.setItem('notime.1.'+k,JSON.stringify(v));}catch{/* local storage unavailable */}};
export function boot(){
 const game=makeWorld($('view')),buttons=['intro','hud','rest','failure','epilogue'];let s=fresh(),mode='intro',last=0,painted=-1,archive=read('archive',[]);
 if(!Array.isArray(archive))archive=[];archive=archive.filter(k=>Object.hasOwn(conclusions,k));
 function panel(n){mode=n;for(const id of buttons)$(id).hidden=id!==n;s.boost=false;painted=-1;if(n==='rest')$('resume').focus();}
 function start(loaded){s=loaded?restore(read('checkpoint',null))||fresh():fresh();save('checkpoint',checkpoint(s));last=0;panel('hud');update();}
 function renderGame(){game.draw(s,mode==='hud',performance.now()/1000);}
 function ending(){
  if(!s.end)return;const item=conclusions[s.end];if(!item)return;
  archive=[...new Set([...archive,s.end])];save('archive',archive);save('checkpoint',null);
  $('stamp').textContent=item.stamp;$('end-title').textContent=item.title;$('end-text').textContent=item.text;$('after').textContent=item.after;
  $('collection').textContent='Личные записи: '+archive.length+' из 3 исходов.';panel('epilogue');
 }
 function step(f){
  if(mode!=='hud')return;const was=s.stage;f();if(s.stage!==was){save('checkpoint',checkpoint(s));s.boost=false;}
  if(s.fail){$('fail-text').textContent=s.fail;panel('failure');return;}if(s.end){ending();return;}update();
 }
 function update(){
  const stages=['01 / ПОДЪЕЗД И РАЗРЫВЫ','02 / МЕТРО Х-18','03 / БЕЛАЯ КОМНАТА'];$('district').textContent=stages[s.stage];
  $('run-controls').hidden=s.stage!==0;$('metro-controls').hidden=s.stage!==1;$('final-controls').hidden=s.stage!==2;
  if(s.stage===0){const t=PORTALS[s.portals];if(!t)return;
   $('objective').textContent='Беги. Найди ковёр-портал и нажми E.';
   $('where').textContent='Ковёр '+['СЛЕВА','ПРЯМО','СПРАВА'][t.lane+1]+' · '+Math.max(0,Math.ceil(t.distance-s.distance))+' м';
   $('counter').textContent='Порталы '+s.portals+'/'+PORTALS.length+' · Долг '+Math.round(s.debt)+'% · Полоса '+['Л','Ц','П'][s.lane+1];
   $('meter').firstElementChild.style.width=Math.max(0,s.debt)+'%';
   $('portal').classList.toggle('ready',ready(s));$('portal').textContent=ready(s)?'ПОРТАЛ ГОТОВ [E]':'ГАЙКА / ПОРТАЛ [E]';
   $('speaker').textContent='БОЛТ / СТАТУС';$('line').textContent=s.notice||'Не тормози. Отчёт догоняет.';
  }else if(s.stage===1){
   $('objective').textContent='Закрой рекламу и набери 0000 до тупика.';
   $('where').textContent='До тупика '+Math.max(0,Math.ceil(37-s.elapsed))+' сек.';
   $('counter').textContent='Закрыто '+s.cleared+'/'+ADS.length+' · номер '+('0'.repeat(s.zeros)+'·'.repeat(4-s.zeros));
   $('meter').firstElementChild.style.width=Math.min(100,s.elapsed/37*100)+'%';
   $('digits').textContent='0'.repeat(s.zeros)+'·'.repeat(4-s.zeros);
   for(let i=0;i<3;i++){const b=$('ad'+i);b.hidden=!s.ads[i];if(s.ads[i]&&b.dataset.current!==s.ads[i]){b.dataset.current=s.ads[i];b.textContent=s.ads[i]+' ['+(i+1)+']';}}
   $('speaker').textContent='ТАКСОФОН';$('line').textContent=s.notice||'Номер — четыре нуля. Система мешает соединению.';
  }else{
   $('objective').textContent='Три секунды. Выбери или дождись нуля.';
   $('where').textContent='Последний отчёт';$('counter').textContent='Время: '+Math.ceil(s.finalTime);
   $('meter').firstElementChild.style.width=(s.finalTime/3*100)+'%';$('countdown').textContent='00:0'+Math.ceil(s.finalTime);
   $('speaker').textContent='БОЛТОВ';$('line').textContent='Стой! Это кнопка. Или не кнопка?';
  }
 }
 function pause(){if(mode==='hud'&&s.stage!==2)panel('rest');}
 $('start').onclick=()=>start(false);$('continue').onclick=()=>start(true);$('continue').hidden=!restore(read('checkpoint',null));
 $('pause').onclick=pause;$('resume').onclick=()=>{last=0;panel('hud');update();};$('again').onclick=()=>start(false);
 $('retry').onclick=()=>start(true);
 $('left').onclick=()=>step(()=>shift(s,-1));$('right').onclick=()=>step(()=>shift(s,1));$('portal').onclick=()=>step(()=>portal(s));
 for(let k=0;k<3;k++)$('ad'+k).onclick=()=>step(()=>dismiss(s,k));
 $('zero').onclick=()=>step(()=>dial(s));$('thread').onclick=()=>step(()=>decide(s,'thread'));$('button').onclick=()=>step(()=>decide(s,'button'));
 $('boost').addEventListener('pointerdown',e=>{if(mode==='hud'&&s.stage===0){s.boost=true;$('boost').setPointerCapture(e.pointerId);}});
 for(const c of ['pointerup','pointercancel','lostpointercapture'])$('boost').addEventListener(c,()=>{s.boost=false;});
 addEventListener('keydown',e=>{
  if(mode==='rest'&&e.code==='Escape'&&!e.repeat){last=0;panel('hud');update();return;}
  if(mode!=='hud')return;
  if(['KeyW','ArrowUp'].includes(e.code)){e.preventDefault();if(s.stage===0)s.boost=true;return;}
  if(['ArrowLeft','ArrowRight','KeyA','KeyD','KeyE','Space','Digit0','Digit1','Digit2','Digit3','Escape'].includes(e.code))e.preventDefault();
  if(e.repeat)return;if(e.code==='Escape'){pause();return;}
  if(s.stage===0){
   if(['ArrowLeft','KeyA'].includes(e.code))step(()=>shift(s,-1));else if(['ArrowRight','KeyD'].includes(e.code))step(()=>shift(s,1));else if(['KeyE','Space'].includes(e.code))step(()=>portal(s));
  }else if(s.stage===1){if(e.code==='Digit0')step(()=>dial(s));else if(['Digit1','Digit2','Digit3'].includes(e.code))step(()=>dismiss(s,Number(e.code.slice(-1))-1));}
  else if(s.stage===2){if(e.code==='Digit1')step(()=>decide(s,'thread'));else if(e.code==='Digit2')step(()=>decide(s,'button'));}
 });
 addEventListener('keyup',e=>{if(['ArrowUp','KeyW'].includes(e.code))s.boost=false;});
 addEventListener('blur',()=>{s.boost=false;pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden){s.boost=false;pause();}});
 $('load').textContent=archive.length?'В блокноте '+archive.length+' из 3 исходов.':'';$('start').disabled=false;
 function frame(now){let dt=last?Math.min(.25,(now-last)/1000):0;last=now;
  if(mode==='hud'&&dt>0){const was=s.stage;tick(s,dt);if(s.stage!==was){save('checkpoint',checkpoint(s));painted=-1;}if(s.fail){$('fail-text').textContent=s.fail;panel('failure');}else if(s.end)ending();else if(now-painted>60){update();painted=now;}}
  if(mode==='hud'||now-painted>140){renderGame();if(mode!=='hud')painted=now;}
  requestAnimationFrame(frame);
 }
 renderGame();requestAnimationFrame(frame);
}
