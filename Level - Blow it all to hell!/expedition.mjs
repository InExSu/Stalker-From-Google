// Optional survey expedition. Pure rules (no DOM, randomness, time I/O or external effects).
export const surveySpots={depot:[0,10.6],archiveDesk:[-4.2,9.3],crewDesk:[4.7,9.3],film:[-10.0,6.3],badge:[-10.0,2.7],spark:[9.9,-6.2]};
export const samples={
 film:{name:'Плёнка смены',cost:21,hint:'В мокром архиве остались кадры с именами пропавших.'},
 badge:{name:'Бирка выхода',cost:27,hint:'В глубине архива — список тех, кому закрыт выход.'},
 spark:{name:'Резонатор',cost:32,hint:'В правом отсеке прибор помнит, когда были закрыты ворота.'}
};
const ids=Object.keys(samples);
const contracts={archive:['film','spark'],crew:['film','badge']};
export const EXP_RANGE=2.65, EXP_CAPACITY=2;
export const freshExp=()=>({active:false,seed:0,charge:100,pack:[],contract:'',trips:0,losses:0,away:false,safe:null});
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
// Only a physical return or accepted delivery confirms the expedition state.
// The live observation is retained with away=true for compatibility/debugging,
// but restore never promotes unconfirmed samples into the safe post.
const safeSnapshot=e=>({active:e.active,seed:e.seed,charge:e.charge,pack:[...e.pack],contract:e.contract,trips:e.trips,losses:e.losses,away:false});
function seal(e){e.safe=safeSnapshot(e);}
function closeTrip(e){if(e.away){e.trips=Math.min(999,e.trips+1);e.away=false;}}
export function checkpointExp(e){
 return {...safeSnapshot(e),away:e.away,safe:e.safe?{...e.safe,pack:[...e.safe.pack]}:null};
}
export function restoreExp(raw){
 const e=freshExp();
 if(!raw||raw.active!==true)return e;
 // Old preview saves may have away=true, but no confirmed snapshot. In that case
 // conservatively return to the post without their unconfirmed samples.
 const stranded=raw.away===true&&!['archive','crew'].includes(raw.contract);
 const src=stranded?(raw.safe?.active===true?{...raw.safe,contract:''}:{...raw,pack:[],charge:45,contract:''}):raw;
 e.active=true;e.seed=Number.isFinite(src.seed)?clamp(Math.floor(src.seed),0,35):0;
 e.charge=Number.isFinite(src.charge)?clamp(src.charge,0,100):100;
 e.contract=['archive','crew'].includes(src.contract)?src.contract:'';
 e.pack=e.contract?[]:Array.isArray(src.pack)?[...new Set(src.pack.filter(x=>ids.includes(x)))].slice(0,EXP_CAPACITY):[];
 e.trips=Number.isInteger(src.trips)?clamp(src.trips,0,999):0;e.losses=Number.isInteger(src.losses)?clamp(src.losses,0,999):0;
 e.away=false;
 if(e.charge<=0){e.charge=45;e.pack=[];}
 seal(e);return e;
}
export function expPhase(t,seed=0){
 const n=((t+seed)%36+36)%36;
 if(n<22)return {kind:'clear',name:'ТИХОЕ ПОЛЕ',remaining:22-n};
 if(n<26)return {kind:'warn',name:'ПОЛЕ РАСТЁТ',remaining:26-n};
 if(n<32)return {kind:'pulse',name:'ИМПУЛЬС',remaining:32-n};
 return {kind:'ease',name:'СПАД',remaining:36-n};
}
export function canDeliver(e,id){return !!e.active&&!e.contract&&!!contracts[id]&&contracts[id].every(x=>e.pack.includes(x));}
export function expOptions(s){
 const e=s.exp;if(s.chapter!==1||!e)return {};
 if(!e.active)return {depot:'Принять дело 41-Б (необязательно)'};
 if(e.contract)return {};
 const o={depot:'Обновить заряд'};
 for(const id of ids)if(!e.pack.includes(id))o[id]='Взять: '+samples[id].name;
 if(canDeliver(e,'archive'))o.archiveDesk='Передать плёнку и резонатор в архив';
 if(canDeliver(e,'crew'))o.crewDesk='Передать плёнку и бирку Кандидату';
 return o;
}
export function expAction(s,id,t){
 const e=s.exp;
 if(!Object.hasOwn(expOptions(s),id))return null;
 if(id==='depot'){
  if(!e.active){e.active=true;e.seed=((Math.floor(t*9)%36)+36)%36;e.charge=100;seal(e);
   return ['ПОЛЕВОЙ ПОСТ','Дело 41-Б: плёнка в левом архиве. С резонатором из правого отсека её можно опубликовать. С биркой выхода — помочь смене уйти. Ранец на два образца. Находки записываются при возвращении на пост или сдаче дела.'];}
  closeTrip(e);e.charge=100;seal(e);return ['ПОЛЕВОЙ ПОСТ','Заряд восстановлен. Образцы остались в ранце. Возьми только то, что нужно твоему решению.'];
 }
 if(Object.hasOwn(samples,id)){
  if(e.pack.length>=EXP_CAPACITY)return ['ДЕТЕКТОР','Две ячейки заняты. На полевом посту можно вернуть ненужный образец в тайник.'];
  const cost=samples[id].cost;
  if(e.charge<cost+4)return ['ДЕТЕКТОР','Не хватает заряда для записи. Вернись к полевому посту.'];
  e.away=true;e.charge-=cost;e.pack.push(id);
  return ['ТАЙНИК',samples[id].hint+' Образец в ранце.'];
 }
 const dest=id==='archiveDesk'?'archive':'crew';
 if(!canDeliver(e,dest))return null;
 e.contract=dest;e.pack=[];e.charge=100;
 closeTrip(e);seal(e);
 return dest==='archive'
  ? ['АРХИВИСТ','Плёнка и резонатор доказывают, что смена была здесь. Оператору нужна твоя подпись. Передай запись у черновика после разговора.']
  : ['КАНДИДАТ','Имена совпали с биркой. Теперь можно вывести людей без номера в реестре. После разговора с Оператором подай знак у черновика.'];
}
export function atDepot(p){return Math.hypot(p.x-surveySpots.depot[0],p.z-surveySpots.depot[1])<=EXP_RANGE;}
export function confirmExpReturn(s,p){
 const e=s.exp;if(s.chapter!==1||!e?.active||e.contract||!e.away||!atDepot(p))return false;
 closeTrip(e);seal(e);return true;
}
export function dropExp(s,id,p){
 const e=s.exp;if(s.chapter!==1||!e?.active||e.contract||!atDepot(p)||!e.pack.includes(id))return false;
 confirmExpReturn(s,p);e.pack=e.pack.filter(x=>x!==id);seal(e);return true;
}
export function expTick(s,dt,p,t){
 const e=s.exp;if(s.chapter!==1||!e?.active||e.contract||!Number.isFinite(dt)||dt<=0)return false;
 const inBay=Math.abs(p.x)>7.35;
 if(!inBay)return false;
 e.away=true;
 const phase=expPhase(t,e.seed).kind;
 const drain={clear:1.55,warn:3.0,pulse:8.6,ease:2.4}[phase]*(1+e.pack.length*.11);
 e.charge=Math.max(0,e.charge-drain*dt);
 if(e.charge>0)return false;
 // Fictional field ejects the visitor to the safe entrance. No permanent story loss.
 e.charge=45;e.pack=[];e.losses=Math.min(999,e.losses+1);e.away=false;seal(e);return true;
}
export function expHint(e){
 if(!e.active)return 'Вход в архив слева, резонаторный отсек справа. Полевой пост у рамы.';
 if(e.contract)return e.contract==='archive'?'Доказательства переданы. У черновика Оператора появится новый выбор.':'Смена предупреждена. У черновика Оператора появится новый выбор.';
 if(canDeliver(e,'archive'))return 'Верни плёнку и резонатор в архив у входа.';
 if(canDeliver(e,'crew'))return 'Верни плёнку и бирку Кандидату у входа.';
 if(e.pack.length===EXP_CAPACITY&&!e.pack.includes('film'))return 'Для обоих решений нужна плёнка. На посту освободи одну ячейку.';
 if(e.charge<35)return 'Заряд низкий. Вернись на пост, пока поле тихое.';
 if(e.pack.includes('film'))return 'Резонатор — справа; бирка — в глубине левого архива. Выбери один.';
 return 'Плёнка в левом архиве. Следы смены видны на полках.';
}
