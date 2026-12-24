import { makeWorld } from './world.mjs';
import { spots, endings, fresh, restore, checkpoint, spawns, options, objective, act, cross, toggle, tick } from './story.mjs';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('discountcape.1.'+key))??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem('discountcape.1.'+key,JSON.stringify(value));}catch{/* Private browsing may disable persistence. */}};
const districts=['01 / ГРАДИРНЯ-4','02 / РЕАКТОР','03 / ДИСПЕТЧЕРСКАЯ'];
export function boot(){
 const view=$('view'),game=makeWorld(view),keys=new Set(),walkers=new Map();
 let state=fresh(),p={x:.4,z:29.4,yaw:.3,pitch:-.027,bob:0},mode='intro',time=0,last=0,
     radioUntil=0,lastBump=-8,nearest='',lastDraw=0,lastHud=-1,drag=null;
 let shelf=read('archive',[]);if(!Array.isArray(shelf))shelf=[];shelf=shelf.filter(x=>Object.hasOwn(endings,x));
 function persist(){save('checkpoint',checkpoint(state));}
 function say(who,what,duration=8){$('speaker').textContent=who;$('line').textContent=what;radioUntil=time+duration;$('radio').style.opacity='1';}
 function resetInputs(){keys.clear();walkers.clear();drag=null;}
 function panel(next){
  mode=next;resetInputs();
  for(const [id,m] of [['intro','intro'],['hud','play'],['rest','pause'],['epilogue','end'],['failed','fail']])$(id).hidden=next!==m;
  if(next==='pause')$('resume').focus();if(next==='end')$('again').focus();
 }
 function start(resume=false){
  state=resume?restore(read('checkpoint',null))||fresh():fresh();const pos=spawns[state.chapter];
  p={x:pos[0],z:pos[1],yaw:0,pitch:-.035,bob:0};time=0;last=0;lastHud=-1;lastBump=-8;
  panel('play');persist();say('ПОЛЕВОЙ БЛОКНОТ',resume?'Запись найдена. Смотри задачу в левом верхнем углу.':'Терминал предлагает скидку 90%. Прочти задачу.');hud();
 }
 function finish(){
  const item=endings[state.end];if(!item)return;
  save('checkpoint',null);shelf=[...new Set([...shelf,state.end])];save('archive',shelf);
  $('stamp').textContent=item.stamp;$('end-title').textContent=item.title;$('end-text').textContent=item.text;
  $('after').textContent=item.after;
  $('collection').textContent='Личные записи: '+shelf.length+' из 3 исходов.';panel('end');
 }
 function use(onlyGauge=false){
  if(mode!=='play')return;if(onlyGauge){if(toggle(state))say('НАКИДКА',state.mode==='scan'?'Диагностика: фон растёт.':'Защита: датчик закрыт.');hud();return;}hud();if(!nearest)return;
  const id=nearest,msg=act(state,id,time);

  if(state.end){finish();return;}
  if(msg)say(...msg);persist();hud();
 }
 function hud(){
  const actions=options(state,time);
  nearest='';let best=2.65;
  for(const id of Object.keys(actions)){const [x,z]=spots[id],d=Math.hypot(p.x-x,p.z-z);if(d<best){nearest=id;best=d;}}
  const btn=$('use');btn.hidden=!nearest;
  if(nearest)btn.textContent=actions[nearest]+' [E]';
  const meter=$('phase');meter.hidden=false;meter.classList.toggle('ready',state.mode==='shield');$('needle').style.left=Math.min(100,state.dose)+'%';$('phase-value').textContent='УСЛОВНЫЙ ФОН '+Math.round(state.dose)+'%';$('phase-label').textContent=state.cloak?(state.mode==='shield'?'ЗАЩИТА':'ДИАГНОСТИКА'):'БЕЗ НАКИДКИ';$('cape').disabled=!state.cloak||state.chapter===2;$('cape').textContent=state.mode==='shield'?'Включить диагностику [G]':'Включить защиту [G]';
  $('district').textContent=districts[state.chapter];
  const [task,waypoint]=objective(state,time),[tx,tz]=Array.isArray(waypoint)?waypoint:spots[waypoint];
  const dx=tx-p.x,dz=tz-p.z,dist=Math.hypot(dx,dz),angle=Math.atan2(dx,-dz)+p.yaw;
  const bearing=((angle+Math.PI*3)%(Math.PI*2))-Math.PI;
  const direction=dist<2.8?'Рядом':Math.abs(bearing)>2.35?'Позади':bearing>.48?'Правее':bearing<-.48?'Левее':'Прямо';
  $('objective').textContent=task;$('where').textContent=direction+' · '+Math.round(dist)+' м';
  $('fix').textContent='Х '+p.x.toFixed(1)+' · Z '+p.z.toFixed(1);$('radio').style.opacity=time>radioUntil?'0':'1';lastHud=time;
 }
 function tryMove(x,z){
  if(!game.open(x,z))return;
  const c=state.chapter;
  if(!cross(state,p.z,z,time)){
   if(time-lastBump>3){say('ПОСТ КОНТРОЛЯ',c===0?'Шлюз требует талон.':'Нужны три диагностических образца.');lastBump=time;}return;
  }
  p.x=x;p.z=z;
  if(c!==state.chapter){persist();say(c===0?'КОНСТИТУЦИЯ-7':'ПОЛЕВОЙ БЛОКНОТ',c===0?'Реактор открыт. Три образца и защитный режим.':'Диспетчерская. Поговори с Конституцией-7.');hud();}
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
  if(mode==='play'){time+=dt;move(dt);tick(state,dt,p,time);if(state.failed){$('fail-text').textContent='Игровой фон достиг 100%. Вернись к контрольной точке.';panel('fail');}else if(time-lastHud>.10)hud();}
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
 $('cape').onclick=()=>use(true);$('retry').onclick=()=>start(true);$('pause').onclick=pause;$('resume').onclick=()=>{panel('play');hud();};$('use').onclick=()=>use();$('again').onclick=()=>start();
 $('start').onclick=()=>start();$('continue').onclick=()=>start(true);$('continue').hidden=!restore(read('checkpoint',null));
 $('load').textContent=shelf.length?'В блокноте: '+shelf.length+' из 3 исходов.':'';$('start').disabled=false;
 requestAnimationFrame(loop);
}