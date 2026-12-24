import { makeWorld } from './world.mjs';
import {samples,expPhase,expHint,expTick,dropExp,atDepot,confirmExpReturn} from './expedition.mjs';
import { spots, endings, fresh, restore, checkpoint, spawns, options, objective, act, cross } from './story.mjs';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('anthill.1.'+key))??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem('anthill.1.'+key,JSON.stringify(value));}catch{/* Private browsing may disable persistence. */}};
const districts=['01 / Свалка верификации','02 / Конвейер «Этак»','03 / Кабинет Директора'];
export function boot(){
 const view=$('view'),game=makeWorld(view),keys=new Set(),walkers=new Map();
 let state=fresh(),p={x:.4,z:29.4,yaw:.3,pitch:-.027,bob:0},mode='intro',time=0,last=0,
     radioUntil=0,lastBump=-8,nearest='',lastDraw=0,lastHud=-1,drag=null,lastExpSave=-1;
 // A separate optional field expedition panel; no changes to index.html or the primary menu.
 const field=document.createElement('aside');field.id='field-kit';field.hidden=true;field.setAttribute('aria-label','Полевой ранец и детектор');
 field.innerHTML='<header><b>ДЕЛО 41-Б</b><span id="kit-state">необязательно</span></header><div id="kit-meter" hidden><span id="kit-phase"></span><b id="kit-charge"></b><div class="kit-bar"><i></i></div></div><div id="kit-pack" hidden><button id="kit-slot0"></button><button id="kit-slot1"></button></div><div id="kit-hint"></div>';
 $('hud').appendChild(field);
 for(let i=0;i<2;i++)$('kit-slot'+i).onclick=()=>{if(mode!=='play')return;const item=state.exp.pack[i];if(item&&dropExp(state,item,p)){say('ПОЛЕВОЙ ПОСТ','Образец возвращён в тайник. Ячейка свободна.');persist();hud();}};
 function kitHud(){const e=state.exp;field.hidden=state.chapter!==1;if(field.hidden)return;
  const active=e.active&&!e.contract;const ph=expPhase(time,e.seed);$('kit-state').textContent=e.contract==='archive'?'АРХИВ ПРИНЯЛ':e.contract==='crew'?'СМЕНА ГОТОВА':e.active?'РАНЕЦ '+e.pack.length+'/2':'НЕОБЯЗАТЕЛЬНО';
  $('kit-meter').hidden=!active;$('kit-pack').hidden=!active;field.dataset.phase=active?ph.kind:'clear';
  if(active){$('kit-phase').textContent=ph.name+' · '+Math.ceil(ph.remaining)+' с';$('kit-charge').textContent='Заряд '+Math.floor(e.charge)+'%';field.querySelector('.kit-bar i').style.width=e.charge+'%';
   for(let i=0;i<2;i++){const slot=$('kit-slot'+i),id=e.pack[i];slot.textContent=id?samples[id].name+(atDepot(p)?' ×':''):'Пустая ячейка';slot.disabled=!id||!atDepot(p);slot.title=id&&atDepot(p)?'Вернуть образец в тайник':'Выкладывать образцы можно на полевом посту';}}
  $('kit-hint').textContent=expHint(e)+(e.away?' Находки ещё не записаны.':'');
 }
 let shelf=read('archive',[]);if(!Array.isArray(shelf))shelf=[];shelf=shelf.filter(x=>Object.hasOwn(endings,x));
 function persist(){save('checkpoint',checkpoint(state));}
 function say(who,what,duration=8){$('speaker').textContent=who;$('line').textContent=what;radioUntil=time+duration;$('radio').style.opacity='1';}
 function resetInputs(){keys.clear();walkers.clear();drag=null;}
 function panel(next){
  mode=next;resetInputs();
  for(const [id,m] of [['intro','intro'],['hud','play'],['rest','pause'],['epilogue','end']])$(id).hidden=next!==m;
  if(next==='pause')$('resume').focus();if(next==='end')$('again').focus();
 }
 function start(resume=false){
  state=resume?restore(read('checkpoint',null))||fresh():fresh();const pos=spawns[state.chapter];
  p={x:pos[0],z:pos[1],yaw:0,pitch:-.035,bob:0};time=0;last=0;lastHud=-1;lastBump=-8;lastExpSave=-1;
  panel('play');persist();say('ПОЛЕВОЙ БЛОКНОТ',resume?'Запись найдена. Смотри задачу в левом верхнем углу.':'Впереди Кандидат, у жестяной остановки. Подойди и нажми E.');hud();
 }
 function finish(){
  const item=endings[state.end];if(!item)return;
  save('checkpoint',null);shelf=[...new Set([...shelf,state.end])];save('archive',shelf);
  $('stamp').textContent=item.stamp;$('end-title').textContent=item.title;$('end-text').textContent=item.text;
  $('after').textContent=item.after+' '+(state.choice==='aid'?'На твоём блокноте остался рыжий след от ладони спасённого.':'На твоём блокноте остался номер сданного Светляка.')+(state.exp.contract&& !['witness','evacuated'].includes(state.end)?(state.exp.contract==='archive'?' Копия дела осталась в архиве.':' Бирка выхода осталась у Кандидата.'):'');
  $('collection').textContent='Личные записи: '+shelf.length+' из '+Object.keys(endings).length+' исходов.';panel('end');
 }
 function use(onlyGauge=false){
  if(mode!=='play')return;hud();if(!nearest||onlyGauge&&nearest!=='gauge')return;
  const id=nearest,msg=act(state,id,time);
  if(id==='gauge')game.toss(p,time);
  if(state.end){finish();return;}
  if(msg)say(...msg);persist();hud();
 }
 function hud(){
  const actions=options(state);
  nearest='';let best=2.65;
  for(const id of Object.keys(actions)){const [x,z]=spots[id],d=Math.hypot(p.x-x,p.z-z);if(d<best){nearest=id;best=d;}}
  const btn=$('use');btn.hidden=!nearest;
  if(nearest)btn.textContent=actions[nearest]+' [E]';
  $('district').textContent=districts[state.chapter];
  const [task,waypoint]=objective(state,time),[tx,tz]=Array.isArray(waypoint)?waypoint:spots[waypoint];
  const dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz),angle=Math.atan2(dx,-dz)+p.yaw;
  const bearing=((angle+Math.PI*3)%(Math.PI*2))-Math.PI;
  const direction=dist<2.8?'Рядом':Math.abs(bearing)>2.35?'Позади':bearing>.48?'Правее':bearing<-.48?'Левее':'Прямо';
  $('objective').textContent=task;$('where').textContent=direction+' · '+Math.round(dist)+' м';
  $('fix').textContent='Х '+p.x.toFixed(1)+' · Z '+p.z.toFixed(1);$('radio').style.opacity=time>radioUntil?'0':'1';lastHud=time;kitHud();
 }
 function tryMove(x,z){
  if(!game.open(x,z))return;
  const c=state.chapter;
  if(!cross(state,p.z,z,time)){
   if(time-lastBump>3){say('ПОСТ КОНТРОЛЯ',c===0?'Рама закрыта. Поговори с Кандидатом и отвлеки счётчик или возьми бирку.':'Выдача не завершена. Светляк ждут раненый и конвейер.');lastBump=time;}return;
  }
  p.x=x;p.z=z;
  if(c!==state.chapter){persist();say(c===0?'МУРАВЕЙ-4':'ОПЕРАТОР-7',c===0?'Цех открыт. Светляк на столе справа. А человек слева почему-то не числится в описи.':'Вход зарегистрирован. Ты принёс ответ или ещё один вопрос?');hud();}
 }
 function move(dt){
  const directions=new Set(walkers.values());
  const forward=(+(keys.has('KeyW')||keys.has('ArrowUp')||directions.has('forward')))- +(keys.has('KeyS')||keys.has('ArrowDown')||directions.has('back'));
  const side=(+(keys.has('KeyD')||directions.has('right')))- +(keys.has('KeyA')||directions.has('left'));
  p.yaw+=((+keys.has('ArrowLeft'))-(+keys.has('ArrowRight')))*1.6*dt;
  const len=Math.hypot(side,forward),step=Math.min(5.2*dt,.5);p.bob=len?Math.sin(time*8)*.026:0;if(!len)return;
  const x=step*(side*Math.cos(p.yaw)-forward*Math.sin(p.yaw))/len;
  const z=step*(-forward*Math.cos(p.yaw)-side*Math.sin(p.yaw))/len;
  tryMove(p.x+x,p.z);tryMove(p.x,p.z+z);
 }
 function loop(ts){
  const dt=last?Math.min(.11,(ts-last)*.001):0;last=ts;
  if(mode==='play'){time+=dt;move(dt);if(confirmExpReturn(state,p)){persist();hud();}if(expTick(state,dt,p,time)){p.x=0;p.z=9.3;p.bob=0;resetInputs();say('ПОЛЕВОЙ ПОСТ','Импульс погасил детектор. Ты снова у входа; незаписанные образцы вернулись в тайники. Сюжетный прогресс сохранён.');persist();hud();}if(state.chapter===1&&state.exp.active&&!state.exp.contract&&state.exp.away&&time-lastExpSave>2){persist();lastExpSave=time;}if(time-lastHud>.10)hud();}
  if(mode==='play'||ts-lastDraw>(mode==='intro'?70:210)){
   const anim=mode==='intro'?ts/1000:time;
   game.draw(p,state,anim,mode==='play');lastDraw=ts;
  }
  requestAnimationFrame(loop);
 }
 const continuous=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 addEventListener('keydown',e=>{
  if(mode==='pause'&&e.code==='Escape'&&!e.repeat){panel('play');hud();return;}
  if(mode!=='play')return;
  if(continuous.includes(e.code)){e.preventDefault();keys.add(e.code);return;}
  if(e.code==='Escape'&&!e.repeat){e.preventDefault();panel('pause');return;}
  if(!e.repeat&&['KeyE','KeyG'].includes(e.code)){e.preventDefault();use(e.code==='KeyG');}
 });
 addEventListener('keyup',e=>keys.delete(e.code));
 const pause=()=>{if(mode==='play')panel('pause');};addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 view.addEventListener('pointerdown',e=>{if(mode!=='play'||drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId);});
 view.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId||mode!=='play')return;p.yaw-=(e.clientX-drag.x)*.0042;p.pitch=Math.max(-1.08,Math.min(1.05,p.pitch-(e.clientY-drag.y)*.0035));drag.x=e.clientX;drag.y=e.clientY;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
 for(const b of document.querySelectorAll('[data-walk]')){
  b.addEventListener('pointerdown',e=>{if(mode!=='play')return;e.preventDefault();walkers.set(e.pointerId,b.dataset.walk);b.setPointerCapture(e.pointerId);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>walkers.delete(e.pointerId));
 }
 $('pause').onclick=pause;$('resume').onclick=()=>{panel('play');hud();};$('use').onclick=()=>use();$('again').onclick=()=>start();
 $('start').onclick=()=>start();$('continue').onclick=()=>start(true);$('continue').hidden=!restore(read('checkpoint',null));
 $('load').textContent=shelf.length?'В блокноте: '+shelf.length+' из '+Object.keys(endings).length+' исходов.':'';$('start').disabled=false;
 requestAnimationFrame(loop);
}