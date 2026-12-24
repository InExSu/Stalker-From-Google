import {gameKey} from './controls.mjs';
import {openVersionedSlot} from './persistence.mjs';
import {WORLD_LIMIT,TRACKS,LANDMARKS} from './layout.mjs';
import {makeWorld} from './world.mjs';
import {DISTRICTS,SPOTS,ENDINGS,START,SAVE_KEY,ARCHIVE_KEY,LEGACY_SAVE_KEY,LEGACY_ARCHIVE_KEY,fresh,districtAt,visit,objective,conclusions,trust,interaction,choose,visibleSpot,nearField,phase,toggleShield,advance,checkpoint,restore} from './story.mjs';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIST_NAMES={anthill:{people:'Смена вышла наружу',archive:'Имена вместо номеров'},blunt:{camp:'Маятник у путников',science:'Подарок архиву'},zed:{people:'Карта для странников',trade:'Карта для архива'},time:{thread:'След портала',wait:'Пауза, которой не было',button:'Муляж кнопки'},cape:{free:'Свободный выход',paradox:'Проверка правил',order:'Закрытый порядок'}};
const allPanels=['intro','hud','dialog','map-panel','journal','rest','confirm','epilogue'];
const controlKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift']);
export function boot(){
 // Capture progress before the costly 3D startup; old running tabs can only
 // write the legacy slots and cannot race with either new slot afterwards.
 const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
 const runSlot=openVersionedSlot({storage,currentKey:SAVE_KEY,legacyKey:LEGACY_SAVE_KEY,normalize:raw=>{const r=restore(raw);return r?checkpoint(r.s,r.p):null;}});
 const archiveSlot=openVersionedSlot({storage,currentKey:ARCHIVE_KEY,legacyKey:LEGACY_ARCHIVE_KEY,empty:[],normalize:raw=>Array.isArray(raw)?[...new Set(raw.filter(x=>Object.hasOwn(ENDINGS,x)))]:null});
 const canvas=$('view'),world=makeWorld(canvas),keys=new Set(),walkers=new Map();
 let writeFailed=runSlot.writeFailed, s=fresh(),p={...START,bob:0},mode='intro',last=0,lastHud=-5,lastSave=-5,lastDraw=0,visualTime=0,pace=0,
     dialogId='',dialogSpec=null,confirmFrom='intro',nearest='',drag=null,touchRun=false,noticeUntil=0,active=false,
     current=districtAt(p.x,p.z),quality=read('zona_krinzha.v1.quality',matchMedia('(pointer:coarse)').matches?'smooth':'cinema')==='smooth'?'smooth':'cinema',
     touch=matchMedia('(pointer:coarse)').matches||innerWidth<700,archive=archiveSlot.value;
 function storedRun(){return restore(runSlot.value);}
 function saveStatus(){
  writeFailed=runSlot.writeFailed;const messages=[];
  if(writeFailed)messages.push('Сохранение на диск недоступно. Новое продвижение хранится только в этой вкладке и может потеряться после её закрытия или обновления. Старый сейв не меняем.');
  else if(runSlot.issue==='current-invalid')messages.push('Сохранение этой версии повреждено. Оно не изменено; начать заново можно только после подтверждения.');
  else if(runSlot.issue==='current-blocked')messages.push('Не удалось прочитать сохранение этой версии. Старый сейв не подставляем.');
  else if(runSlot.issue)messages.push('Не удалось прочитать старое сохранение. Оно не изменено.');
  if(archiveSlot.writeFailed)messages.push('Архив не записан: новые исходы доступны только в этой вкладке.');
  else if(archiveSlot.issue)messages.push('Не удалось прочитать прежний или текущий архив. Его не заменяем автоматически.');
  $('save-warning').hidden=!messages.length;$('save-warning').textContent=messages.join(' ');
  $('pause-copy').textContent=writeFailed?'Сохранение осталось только в этой вкладке. Можно продолжить сейчас, но после обновления последнее продвижение может быть потеряно.':'Положение, находки и решения записаны. Ты можешь вернуться к той же точке.';
 }
 function persist(){if(active){runSlot.commit(checkpoint(s,p),{replaceUnreadable:true});saveStatus();lastSave=s.time;}}
 function notice(who,text,seconds=7){$('speaker').textContent=who;$('line').textContent=text;$('notice').style.opacity='1';noticeUntil=s.time+seconds;}
 function updateQuality(){world.setQuality(quality);const v=quality==='cinema'?'кино':'плавно';$('quality-hint').textContent='Графика: '+v;$('quality-btn').textContent='Качество: '+v;save('zona_krinzha.v1.quality',quality);}
 function flipQuality(){quality=quality==='cinema'?'smooth':'cinema';updateQuality();}
 function resetInputs(){keys.clear();walkers.clear();drag=null;touchRun=false;pace=0;$('run-touch').classList.remove('active');}
 function panel(next){
  mode=next;resetInputs();if(document.pointerLockElement===canvas&&next!=='play')document.exitPointerLock();
  for(const id of allPanels)$(id).hidden=true;
  const name={intro:'intro',play:'hud',dialog:'dialog',map:'map-panel',journal:'journal',pause:'rest',confirm:'confirm',end:'epilogue'}[next];$(name).hidden=false;
  if(next==='dialog')$('choices').querySelector('button')?.focus();if(next==='pause')$('resume').focus();if(next==='end')$('explore').focus();if(next==='map')updateMap();if(next==='journal')updateJournal();if(next==='intro')showContinue();
 }
 function showContinue(){$('continue').hidden=!storedRun();$('continue').textContent=writeFailed?'Продолжить (в этой вкладке)':'Продолжить путь';$('start').innerHTML='Начать вылазку <span>↗</span>';$('start').disabled=false;$('intro-quality').disabled=false;$('loading').textContent='Единая карта готова · никаких загрузок между районами';}
 function findOpenPosition(pos){
  if(world.isOpen(pos.x,pos.z))return pos;
  for(let r=.25;r<4;r+=.25)for(let a=0;a<Math.PI*2;a+=Math.PI/8){const x=pos.x+Math.cos(a)*r,z=pos.z+Math.sin(a)*r;if(world.isOpen(x,z))return {...pos,x,z};}
  return {...START};
 }
 function start(resume=false){
  const restored=resume?storedRun():null;
  if(restored){s=restored.s;p={...findOpenPosition(restored.p),bob:0};}
  else{s=fresh();p={...START,bob:0};}
  current=districtAt(p.x,p.z);visit(s,current);active=true;noticeUntil=0;last=0;lastHud=-5;lastSave=-5;
  if(s.end){finish(true);return;}panel('play');persist();
  const relocated=restored&&Math.hypot(p.x-restored.p.x,p.z-restored.p.z)>.1;notice('ПОЛЕВОЙ БЛОКНОТ',resume?(relocated?'Дороги изменились: ты у ближайшей свободной точки. Находки и решения сохранены.':'Продолжаем с той же точки. Все дороги и решения на карте.'):'У фонаря странный свет. Пройдись вперёд и погляди на дорогу.');
  hud();
 }
 function askNew(from){if(storedRun()||runSlot.unreadableCurrent){confirmFrom=from;panel('confirm');$('new-cancel').focus();}else start(false);}
 function pause(){if(mode!=='play')return;persist();panel('pause');}
 function finish(reloaded=false){
  const item=ENDINGS[s.end];if(!item)return;
  archive=[...new Set([...archive,s.end])];archiveSlot.commit(archive);persist();
  $('stamp').textContent=item.stamp;$('end-title').textContent=item.title;$('end-text').textContent=item.text;$('after').textContent=item.after;
  $('end-stats').innerHTML=statHtml([['Районы',s.visited.length+'/7'],['Решения',conclusions(s)+'/5'],['Исходы',archive.length+'/4']]);panel('end');
 }
 function statHtml(items){return items.map(([name,v])=>'<div><strong>'+esc(v)+'</strong>'+esc(name)+'</div>').join('');}
 function updateJournal(){
  $('journal-stats').innerHTML=statHtml([['Районы',s.visited.length+'/7'],['Решения',conclusions(s)+'/5'],['Доверие',trust(s)],['Образцы',s.pack.length+'/2'],['Диагностика',s.scans.length+'/3'],['Исходы',archive.length+'/4']]);
  const resolved=DISTRICTS.filter(d=>s.routes[d.id]).map(d=>'<li><b>'+esc(d.name)+':</b> '+esc(DIST_NAMES[d.id][s.routes[d.id]])+'</li>').join('');
  const pack=s.pack.length?s.pack.map(id=>esc(SPOTS[id].label)).join(', '):'Ранец пуст.';
  $('journal-content').innerHTML='<h3>Находки</h3><p>'+pack+(s.flags.flash?' · Вспышка':'')+(s.flags.cloak?' · Накидка':'')+'</p><h3>Решения районов</h3>'+(resolved?'<ul>'+resolved+'</ul>':'<p>Пока ни одного. Иди любой дорогой.</p>')+'<h3>Записки</h3>'+(s.log.length?'<ul>'+s.log.slice().reverse().map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p>Первую запись сделает разговор или найденная вещь.</p>');
 }
 function paintMap(c,mini=false){
  const g=c.getContext('2d'),W=c.width,H=c.height,pad=mini?5:21,R=WORLD_LIMIT+2,sx=(W-pad*2)/(R*2),sz=(H-pad*2)/(R*2),X=x=>pad+(x+R)*sx,Z=z=>pad+(z+R)*sz;
  g.clearRect(0,0,W,H);g.fillStyle='#192a22';g.fillRect(0,0,W,H);
  // Sketched woodland and contour strokes, with roads and district locations rather than safe-route arrows.
  g.strokeStyle='#76856a26';g.lineWidth=.6;for(let x=-100;x<=100;x+=20){g.beginPath();g.moveTo(X(x),Z(-R));g.lineTo(X(x),Z(R));g.stroke();}for(let z=-100;z<=100;z+=20){g.beginPath();g.moveTo(X(-R),Z(z));g.lineTo(X(R),Z(z));g.stroke();}
  for(let i=0;i<65;i++){const x=Math.sin(i*81.3)*102,z=Math.cos(i*54.2)*102;if(DISTRICTS.some(d=>x>d.b[0]-1&&x<d.b[1]+1&&z>d.b[2]-1&&z<d.b[3]+1))continue;g.strokeStyle='#8ba47733';g.beginPath();g.moveTo(X(x)-1,Z(z)+1);g.lineTo(X(x),Z(z)-3);g.lineTo(X(x)+1,Z(z)+1);g.stroke();}
  for(const r of TRACKS){g.beginPath();r.points.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.strokeStyle=r.kind==='asphalt'?'#d1c5a57f':'#a3b18a70';g.lineWidth=mini?1.2:3.1;if(r.kind!=='asphalt')g.setLineDash(mini?[2,1]:[5,3]);g.stroke();g.setLineDash([]);}
  for(const q of DISTRICTS){const [x1,x2,z1,z2]=q.b,v=s.visited.includes(q.id),r=!!s.routes[q.id];g.fillStyle=v?q.color+'3c':'#15231eab';g.strokeStyle=v?q.color+'c0':'#7b8b755c';g.lineWidth=mini?1:1.75;g.fillRect(X(x1),Z(z1),X(x2)-X(x1),Z(z2)-Z(z1));g.strokeRect(X(x1),Z(z1),X(x2)-X(x1),Z(z2)-Z(z1));g.fillStyle=v?'#f0e2bc':'#9cb19c';g.font='700 '+(mini?7:13)+'px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(q.short,X(q.x),Z(q.z),X(x2)-X(x1)-3);if(r){g.fillStyle='#a5d4af';g.beginPath();g.arc(X(x2)-5,Z(z1)+5,mini?2:4,0,Math.PI*2);g.fill();}}
  if(!mini)for(const l of LANDMARKS){const near=Math.hypot(p.x-l.x,p.z-l.z)<24||s.flags.forestClue&&l.label==='Старая берёза'||s.flags.warehouseClue&&l.label==='Сгоревшая остановка';if(!near)continue;g.strokeStyle='#d5bc80';g.fillStyle='#d5bc80';g.beginPath();g.arc(X(l.x),Z(l.z),3,0,Math.PI*2);g.fill();g.font='9px monospace';g.textAlign='left';g.fillText(l.label,X(l.x)+5,Z(l.z)-4);}
  g.save();g.translate(X(p.x),Z(p.z));g.rotate(-p.yaw);g.fillStyle='#fff0c5';g.strokeStyle='#14251e';g.lineWidth=mini?1:2;const tip=mini?5.7:10;g.beginPath();g.moveTo(0,-tip);g.lineTo(-tip*.65,tip*.65);g.lineTo(0,tip*.30);g.lineTo(tip*.65,tip*.65);g.closePath();g.fill();g.stroke();g.restore();
  g.fillStyle='#e3d9ac';g.textAlign='right';g.font='bold '+(mini?7:11)+'px monospace';g.fillText('С ↑',W-7,mini?8:12);
 }
 function updateMap(){paintMap($('big-map'));$('map-list').innerHTML=DISTRICTS.map(d=>{
  const seen=s.visited.includes(d.id),hints=seen?Object.values(SPOTS).filter(q=>q.d===d.id&&visibleSpot(s,q.id)&&world.routeHint(q.id,s)).map(q=>esc(q.label)+' — '+esc(world.routeHint(q.id,s))):[];
  return '<div class="'+(seen?'seen':'')+'"><b>'+esc(d.name)+'</b> · '+(s.routes[d.id]?'решение принято':seen?'посещён':'не исследован')+(hints.length?'<span class="npc-hint">'+hints.join(' · ')+'</span>':'')+'</div>';
 }).join('');}
 function computeNearest(){
  let best=2.45,selected='';for(const q of Object.values(SPOTS)){if(!visibleSpot(s,q.id))continue;const at=world.spotPosition(q.id,s),d=Math.hypot(p.x-at.x,p.z-at.z);if(d<best&&interaction(s,q.id,s.time)&&world.canTalk(q.id,s,p)){best=d;selected=q.id;}}
  nearest=selected;return selected;
 }
 function hud(){
  current=districtAt(p.x,p.z);const id=computeNearest(),[label,task]=objective(s);
  $('district-code').textContent=(current.id==='road'?'--':String(DISTRICTS.findIndex(x=>x.id===current.id)+1).padStart(2,'0'))+' / '+current.short;
  $('district').textContent=current.name;$('objective').textContent=label;$('task').textContent=task;
  $('fix').textContent='Х '+p.x.toFixed(1)+' · Z '+p.z.toFixed(1);
  const a=((Math.round((-p.yaw)/(Math.PI/4))%8)+8)%8;$('heading').textContent=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][a];
  $('charge').textContent=Math.floor(s.charge)+'%';$('energy').textContent=Math.floor(s.energy)+'%';$('charge-bar').style.width=s.charge+'%';$('energy-bar').style.width=s.energy+'%';
  $('mode').hidden=!s.flags.cloak;$('mode').textContent=s.shield?'ЗАЩИТА · G':'ДИАГНОСТИКА · G';
  $('use').hidden=!id;if(id)$('use').innerHTML=esc(SPOTS[id].label)+' <kbd>E</kbd>';
  $('notice').style.opacity=s.time>noticeUntil?'0':'1';$('visited-count').textContent=s.visited.length+' из 7 районов';paintMap($('mini'),true);
  const f=nearField(p.x,p.z),period=nearest==='spring'?5:nearest==='timePortal'?6:f?.period; $('phase').hidden=!period;
  if(period){const ph=phase(s.time,period);$('phase-text').textContent=ph.name;$('phase-marker').style.left=(ph.q*100)+'%';}
  $('pad').hidden=!touch;lastHud=s.time;
 }
 function actChoice(id,key){
  const out=choose(s,id,key,s.time);dialogId='';dialogSpec=null;
  if(out.end){finish();return;}if(mode!=='play')panel('play');notice(out.speaker||'БЛОКНОТ',out.text,out.ok?6:5);persist();hud();
 }
 function use(){
  if(mode==='dialog'){if(dialogSpec?.choices.length===1){actChoice(dialogId,dialogSpec.choices[0].key);}return;}
  if(mode!=='play')return;const id=computeNearest();if(!id)return;const d=interaction(s,id,s.time);if(!d)return;
  if(d.auto&&d.choices.length===1){actChoice(id,d.choices[0].key);return;}
  dialogId=id;dialogSpec=d;$('dialog-name').textContent=d.speaker;$('dialog-text').textContent=d.text;$('choices').replaceChildren();
  d.choices.forEach((v,i)=>{const b=document.createElement('button');const n=document.createElement('b');n.textContent=String(i+1).padStart(2,'0');b.append(n,document.createTextNode(v.label));b.onclick=()=>actChoice(id,v.key);$('choices').append(b);});
  panel('dialog');if(!d.choices.length)$('dialog-close').focus();
 }
 function toggleMode(){if(toggleShield(s)){notice('ДЕТЕКТОР',s.shield?'Режим защиты.':'Режим диагностики. Следи за зарядом.');persist();hud();}else notice('ДЕТЕКТОР','Для переключения нужен модуль у Конституции-7.');}
 function release(){resetInputs();if(mode==='play')persist();}
 function stepMove(x,z){if(world.isOpen(x,p.z))p.x=x;if(world.isOpen(p.x,z))p.z=z;}
 function move(dt){
  p.yaw+=((+keys.has('arrowleft'))-(+keys.has('arrowright')))*dt*1.65;
  const input=(key)=>keys.has(key)||[...walkers.values()].includes(key);
  const forward=(+(input('w')||input('arrowup')))-(+(input('s')||input('arrowdown'))),side=+input('d')-+input('a'),len=Math.hypot(forward,side);
  const sprint=len>0&&s.energy>1&&(keys.has('shift')||touchRun);
  const speed=(sprint?8.2:5.2)*(s.charge<=1?.62:1);
  if(len){pace=Math.min(speed,pace+dt*22);const a=Math.min(speed,pace)*dt,dx=(side*Math.cos(p.yaw)-forward*Math.sin(p.yaw))/len*a,dz=(-forward*Math.cos(p.yaw)-side*Math.sin(p.yaw))/len*a;
   const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));for(let i=0;i<count;i++)stepMove(p.x+dx/count,p.z+dz/count);
   p.bob=Math.sin(s.time*(sprint?12.5:9.2))*(sprint?.045:.026);
  }else{pace=0;p.bob*=.5;}
  return sprint;
 }
 function loop(ts){
  let dt=last?Math.min(.12,(ts-last)/1000):0;last=ts;visualTime+=dt;
  if(mode==='play'){
   const sprint=move(dt),r=advance(s,dt,p,sprint);
   if(r.event){notice('ПОЛЕВОЙ БЛОКНОТ',r.event);persist();}
   if(r.roam&&s.time-noticeUntil>1)notice('ДЕТЕКТОР','Блуждающее поле пересекает тропу. Можно переждать или обойти.',3);
   const district=districtAt(p.x,p.z);if(district.id!==current.id){current=district;if(visit(s,current)){notice('НОВЫЙ РАЙОН',current.name+' · '+current.desc,5);persist();}}
   if(s.time-lastSave>3)persist();if(s.time-lastHud>.12)hud();
  }
  // Frozen panels retain the current camera view, but the menu world animates.
  if(mode==='play'||mode==='intro'||ts-lastDraw>200){const q=mode==='intro'?{...START,yaw:Math.sin(visualTime*.13)*.11,pitch:-.025,bob:0}:p;world.draw(q,s,mode==='intro'?visualTime:s.time,{walking:mode==='play',dialogId:mode==='dialog'?dialogId:''});lastDraw=ts;}
  requestAnimationFrame(loop);
 }
 function closeOverlay(){if(mode==='dialog'){dialogId='';dialogSpec=null;panel('play');hud();}else if(['map','journal','pause'].includes(mode)){panel('play');hud();}else if(mode==='confirm'){panel(confirmFrom);}}
 $('start').onclick=()=>askNew('intro');$('continue').onclick=()=>start(true);$('intro-quality').onclick=flipQuality;$('quality-btn').onclick=flipQuality;
 $('new-confirm').onclick=()=>start(false);$('new-cancel').onclick=()=>panel(confirmFrom);
 $('use').onclick=use;$('dialog-close').onclick=closeOverlay;
 $('pause').onclick=pause;$('resume').onclick=()=>{panel('play');hud();};$('exit-menu').onclick=()=>{persist();active=false;panel('intro');};
 $('map-btn').onclick=()=>{persist();panel('map');};$('map-close').onclick=closeOverlay;$('journal-btn').onclick=()=>{persist();panel('journal');};$('journal-close').onclick=closeOverlay;
 $('mode').onclick=toggleMode;$('touch-btn').onclick=()=>{touch=!touch;$('touch-btn').textContent=touch?'Сенсорные кнопки: вкл.':'Сенсорные кнопки: выкл.';};
 $('lock-btn').onclick=()=>{panel('play');hud();try{canvas.requestPointerLock?.();}catch{}};
 $('explore').onclick=()=>{s.end='';panel('play');persist();notice('ПОЛЕВОЙ БЛОКНОТ','Итог записан. Можно продолжать исследование и выбрать другую развязку.');hud();};
 $('again').onclick=()=>askNew('end');
 window.addEventListener('keydown',e=>{
  const k=gameKey(e);if(controlKeys.has(k)||['e','g','m','tab','escape',' '].includes(k))e.preventDefault();
  if(controlKeys.has(k)){if(mode==='play')keys.add(k);return;}
  if(e.repeat)return;
  if(k==='escape'){if(mode==='play')pause();else closeOverlay();return;}
  if(mode==='dialog'&&/^[1-9]$/.test(k)){const q=dialogSpec?.choices[Number(k)-1];if(q)actChoice(dialogId,q.key);return;}
  if(k==='m'){if(mode==='map')closeOverlay();else if(mode==='play'){persist();panel('map');}return;}
  if(k==='tab'){if(mode==='journal')closeOverlay();else if(mode==='play'){persist();panel('journal');}return;}
  if(k==='e'){use();return;}if(k==='g'&&mode==='play')toggleMode();
 });
 window.addEventListener('keyup',e=>keys.delete(gameKey(e)));
 window.addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release();});window.addEventListener('pagehide',persist);
 canvas.addEventListener('pointerdown',e=>{if(mode!=='play'||document.pointerLockElement===canvas)return;canvas.setPointerCapture?.(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0,type:e.pointerType};});
 canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||mode!=='play')return;drag.travel+=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);p.yaw-=(e.clientX-drag.x)*.0042;p.pitch=Math.max(-1.05,Math.min(1.05,p.pitch-(e.clientY-drag.y)*.0037));drag.x=e.clientX;drag.y=e.clientY;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;const capture=type==='pointerup'&&drag.type==='mouse'&&drag.travel<5&&!touch&&mode==='play';drag=null;if(capture)try{const request=canvas.requestPointerLock?.();request?.catch?.(()=>{});}catch{}});
 document.addEventListener('pointerlockchange',()=>{$('mouse-mode').textContent=document.pointerLockElement===canvas?'Мышь: захвачена · Esc освободить':'Мышь: щёлкни по сцене';});
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==canvas||mode!=='play')return;p.yaw-=e.movementX*.00235;p.pitch=Math.max(-1.05,Math.min(1.05,p.pitch-e.movementY*.00235));});
 const dir={forward:'w',back:'s',left:'a',right:'d'};for(const b of document.querySelectorAll('[data-walk]')){
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);walkers.set(e.pointerId,dir[b.dataset.walk]);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>walkers.delete(e.pointerId));
 }
 $('run-touch').addEventListener('pointerdown',e=>{e.preventDefault();$('run-touch').setPointerCapture?.(e.pointerId);touchRun=true;});for(const type of ['pointerup','pointercancel','lostpointercapture'])$('run-touch').addEventListener(type,()=>touchRun=false);
 updateQuality();saveStatus();$('touch-btn').textContent=touch?'Сенсорные кнопки: вкл.':'Сенсорные кнопки: выкл.';world.draw(p,s,0);showContinue();requestAnimationFrame(loop);
}
