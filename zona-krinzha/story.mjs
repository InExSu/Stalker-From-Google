import {WORLD_LIMIT,worldPoint,moveDistrict,migrateLegacyPosition} from './layout.mjs';
// One persistent, continuous fictional world. Narrative and resource rules are independent of Three.js/DOM.
const OLD_DISTRICTS = [
 {id:'perimeter',name:'Периметр-9',short:'ПЕРИМЕТР',x:0,z:42,b:[-17,17,28,64],color:'#c7ac72',desc:'КПП, костёр, разбитая вышка'},
 {id:'anthill',name:'Муравейник',short:'МУРАВЕЙНИК',x:-39,z:24,b:[-58,-20,9,41],color:'#d9a06b',desc:'Архив и институт при Посещении'},
 {id:'blunt',name:'Хитрая гайка',short:'ГАЙКА',x:39,z:24,b:[20,58,9,41],color:'#b5b79b',desc:'Автопарк, трамплин и маятник'},
 {id:'zed',name:'Зед жив',short:'ЗЕД ЖИВ',x:-39,z:-21,b:[-58,-20,-38,-5],color:'#b7a09c',desc:'Склад, сторожа и загадочный кейс'},
 {id:'time',name:'Нет времени',short:'НЕТ ВРЕМЕНИ',x:39,z:-21,b:[20,58,-38,-5],color:'#96b7cc',desc:'Поезд без расписания, порталы и часы'},
 {id:'cape',name:'Скидка накидки',short:'НАКИДКА',x:0,z:-12,b:[-16,16,-31,5],color:'#95c5b6',desc:'Контрольный реактор и Конституция-7'},
 {id:'x9',name:'Лаборатория Х-9',short:'Х-9',x:0,z:-49,b:[-16,16,-64,-34],color:'#c5a7d7',desc:'Подземное ядро и судьба Зоны'}
];
export const DISTRICTS=OLD_DISTRICTS.map(moveDistrict);
export const CROSS={id:'road',name:'Между районами',short:'ПЕРЕХОД',desc:'Заброшенные дороги и аномальные поля',color:'#b2b7a0'};
const S=(id,d,x,z,label,kind='npc')=>({id,d,x,z,label,kind});
export const SPOTS=Object.fromEntries([
 S('guide','perimeter',-4,49,'Проводник'),S('post','perimeter',6,43,'Полевой пост'),S('flash','perimeter',8,38,'Вспышка','item'),S('deadPost','perimeter',-11,34,'Закрытый КПП','note'),
 S('anthillGuide','anthill',-38,30,'Кандидат'),S('film','anthill',-48,25,'Плёнка смены','item'),S('badge','anthill',-49,16,'Бирка выхода','item'),S('spark','anthill',-30,18,'Резонатор','item'),S('operator','anthill',-38,10.5,'Оператор-7'),
 S('splint','blunt',30,30,'Шплинт'),S('spring','blunt',48,22,'Трамплин','field'),S('pendulum','blunt',50,14,'Маятник','item'),S('boltov','blunt',38,12,'Болтов'),
 S('zed','zed',-38,-10,'Зед'),S('courier','zed',-48,-20,'Курьер'),S('zedCase','zed',-30,-25,'Золотой кейс','item'),S('zedRoad','zed',-46,-29,'Сторож и чоппер'),
 S('clockkeeper','time',38,-10,'Диспетчер времени'),S('timePortal','time',48,-23,'Ковёр-портал','field'),S('timeButton','time',28,-29,'Красная кнопка','terminal'),
 S('cloakDesk','cape',-7,-2,'Конституция-7'),S('scanNorth','cape',-10,-16,'Образец С','field'),S('scanEast','cape',10,-16,'Образец В','field'),S('scanSouth','cape',0,-26,'Образец Ю','field'),S('council','cape',6,-26,'Совет'),
 S('core','x9',0,-46,'Ядро Х-9','core'),S('broadcast','x9',-7,-55,'Передатчик','terminal'),S('extract','x9',7,-55,'Выход к заброшенной дороге','terminal'),
 S('fieldCache','road',8,27,'Потерянный полевой журнал','item'),S('deadRoad','road',-24,24,'Тупик старой дороги','note'),
 S('firstSignal','perimeter',1.25,52.7,'Смятый пропуск 41-Б','item'),S('forestClue','road',-25,44,'Следы под берёзой','item'),S('warehouseClue','road',31,33,'Письмо на остановке','item'),
 S('survivor','anthill',-32.4,39.3,'Вера — смена 41-Б'),S('archivist','anthill',-43.0,28.7,'Марк — архивист')
].map(s=>[s.id,{...s,...worldPoint(s.d,s.x,s.z)}]));
export const ENDINGS={
 truth:{title:'Имена вместо номеров',stamp:'АРХИВ ОТКРЫТ',text:'Записи смены уходят по антенне Х-9. Люди узнают, почему Зона стала таблицей. Никто больше не должен исчезать только потому, что его имени не было в графе.',after:'На перекрёстке появляются записки настоящих путешественников. В дверях Муравейника больше нет таблички «доступ запрещён».'},
 free:{title:'Зона остаётся свободной',stamp:'ВЫХОД ОТКРЫТ',text:'Ты не отдаёшь Х-9 власть над картой. Выводишь людей с территории, а сторожа остаются наблюдать поля. На перекрёстке впервые слышен разговор без приказа.',after:'Зед заводит чоппер, Кандидат ведёт смену к костру. Путешествие не закончилось: теперь дорога принадлежит тебе.'},
 beacon:{title:'Маяк для странников',stamp:'РЕЖИМ МАЯКА',text:'Вместо очередного отчёта ядро начинает предупреждать путников о перемене поля. Шплинт получает понятную карту. Никто не знает, надолго ли, но наконец есть повод вернуться.',after:'Ты оставляешь пути открытыми и записываешь собственные наблюдения.'},
 order:{title:'Идеально закрытая Зона',stamp:'ОТЧЁТ ПРИНЯТ',text:'Кураторы одобряют итог. В отчёте больше нет противоречий. Строки ровные, ворота закрыты, а по пустому периметру некому пройти.',after:'На карте достигнут порядок. На дороге — тишина. Какую цену ты согласился заплатить?'}
};
const routes=['anthill','blunt','zed','time','cape'],items=['film','badge','spark'],scanIds=['scanNorth','scanEast','scanSouth'];
const choicesAllowed={anthill:['people','archive'],blunt:['camp','science'],zed:['people','trade'],time:['thread','wait','button'],cape:['free','paradox','order']};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const SAVE_KEY='zona_krinzha.v2.save',ARCHIVE_KEY='zona_krinzha.v2.archive';
export const LEGACY_SAVE_KEY='zona_krinzha.v1.save',LEGACY_ARCHIVE_KEY='zona_krinzha.v1.archive';
export const START={...worldPoint('perimeter',0,56),yaw:0,pitch:-.025};
export function fresh(){return {v:1,visited:['perimeter'],flags:{},routes:{},pack:[],scans:[],charge:100,energy:100,shield:true,time:0,waiting:null,log:[],anthillAt:null,end:''};}
export function districtAt(x,z){return DISTRICTS.find(d=>x>=d.b[0]&&x<=d.b[1]&&z>=d.b[2]&&z<=d.b[3])||CROSS;}
export function visit(s,d){if(d.id==='road'||s.visited.includes(d.id))return false;s.visited.push(d.id);return true;}
export function phase(t,period=5){let q=((t%period)+period)%period/period;return {q,stable:q>=.23&&q<=.73,name:q<.23?'НАРАСТАЕТ':q<=.73?'ТИХОЕ ПОЛЕ':'ИМПУЛЬС'};}
export function conclusions(s){return Object.keys(s.routes).length;}
export function trust(s){return (s.routes.anthill==='people'?2:0)+(s.routes.blunt==='camp'?1:0)+(s.routes.zed==='people'?2:0)+(s.routes.time==='wait'?1:0)+(s.routes.cape==='free'?1:0)+(s.flags.boltovHelp?1:0)+(s.flags.pizzaShared?1:0);}
export function canCore(s){return conclusions(s)>=3 && (s.flags.flash||s.routes.blunt||s.routes.cape||trust(s)>=3);}
export function readyFinal(s){return !!s.flags.coreReady&&canCore(s);}
export const canTruth=s=>readyFinal(s)&&(s.routes.anthill==='archive'||s.routes.blunt==='science'||s.routes.time==='thread'||s.routes.zed==='trade'||s.routes.cape==='paradox');
export const canFree=s=>readyFinal(s)&&trust(s)>=3;
const C=(key,label)=>({key,label}), D=(speaker,text,choices=[],auto=false)=>({speaker,text,choices,auto});
const take=(speaker,text,label='Взять')=>D(speaker,text,[C('take',label)],true);
const note=(speaker,text)=>D(speaker,text,[]);
const f=(s,k)=>!!s.flags[k];
const resolved=(s,k)=>!!s.routes[k];
const have=(s,k)=>s.pack.includes(k);
const add=(s,text)=>{if(!s.log.includes(text))s.log=[...s.log.slice(-39),text];};
const lock=(s,d,choice,text)=>{if(!resolved(s,d)){s.routes[d]=choice;add(s,text);}};
export function visibleSpot(s,id){
 if(items.includes(id))return !resolved(s,'anthill')&&!have(s,id);
 if(['flash','fieldCache','firstSignal','forestClue','warehouseClue'].includes(id))return !f(s,id);
 if(id==='survivor')return s.routes.anthill==='people'&&s.time-(s.anthillAt??s.time)>=25;
 if(id==='archivist')return s.routes.anthill==='archive';
 if(id==='pendulum')return !resolved(s,'blunt');
 if(id==='zedCase')return !resolved(s,'zed');
 if(scanIds.includes(id))return !resolved(s,'cape')&&!s.scans.includes(id);
 return !!SPOTS[id];
}
export function interaction(s,id,t=s.time){
 if(!SPOTS[id]||s.end||!visibleSpot(s,id))return null;
 switch(id){
 case 'guide':return f(s,'guide')?D('ПРОВОДНИК',s.routes.anthill==='people'?'От смены 41-Б пришла весть: люди нашли дорогу наружу. Теперь ищи другие независимые свидетельства.':s.routes.anthill==='archive'?'Из архива наконец пришли настоящие имена. Не все рады тому, что ты сделал.':s.flags.intent==='people'?'В Муравейнике за западной просекой ждут Кандидат и смена 41-Б. Плёнка с выходной биркой поможет людям уйти.':'Периметр принимает странный сигнал. Следы у старой берёзы и письма на остановке иногда рассказывают больше отчётов. Три разных свидетельства помогут спорить с Х-9.',[C('rumor','Расскажи о тупиках'),C('charge','Попросить заряд')]):D('ПРОВОДНИК','Смотри на фонарь у ворот. Он снова мигнул, а в рацию пробилась фраза «Смена 41-Б. Нас вычеркнули». Из Муравейника должны выйти трое, но в отчёте уже стоит ноль. За старой берёзой начинается западная просека. Можно помочь им или продолжить собственный путь.',[C('people','Сначала помогу людям'),C('research','Сначала соберу доказательства'),C('wander','Не даю обещаний; пойду сам')]);
 case 'post':return D('ПОЛЕВОЙ ПОСТ','Здесь можно отдохнуть и восстановить условный заряд детектора. Следы на карте показывают районы, но не гарантируют безопасный путь.',[C('charge','Отдохнуть и восстановить заряд'),C('rumor','Прочитать ориентиры')]);
 case 'firstSignal':return take('СМЯТЫЙ ПРОПУСК','На обратной стороне: 41-Б, Вера и ещё двое. Время выхода зачёркнуто. Неизвестный оставил его у погасшего фонаря.','Поднять пропуск');
 case 'forestClue':return take('СТАРАЯ БЕРЁЗА','На коре две свежие риски, под корнями — лента с тремя именами смены. Кто-то возвращается этой тропой даже после закрытия прохода.','Записать следы');
 case 'warehouseClue':return take('ПИСЬМО','«Зед, пицца у курьера, а адрес опять пропал из списка. Оставь нам хоть одну дорогу». На обороте нарисована старая развилка.','Забрать письмо');
 case 'survivor':return D('ВЕРА','Ты действительно вывел нас. Дальше мы не пойдём по старому списку. Здесь впервые можно присесть без отметки в журнале.',f(s,'survivor')?[C('charge','Попросить немного заряда')]:[C('listen','Узнать, что было внутри'),C('charge','Попросить немного заряда')]);
 case 'archivist':return D('МАРК','Архив работает. Я смог отклеить номера от имён, но люди всё ещё ждут своего выхода. Теперь у них есть доказательство',f(s,'archivist')?[C('charge','Обновить заряд')]:[C('listen','Прочитать новые строки архива'),C('charge','Обновить заряд')]);
 case 'flash':return take('ВСПЫШКА','Маленький светящийся камень возле разбитой вышки. Может подтвердить автономный сигнал ядра.','Забрать Вспышку');
 case 'deadPost':return note('КПП / ТУПИК','Шлагбаум навечно заржавел. Старая табличка: «Состояние проезда: ожидается». Попробуй вернуться к перекрёстку; выход через другую дорогу.');
 case 'fieldCache':return take('ПОЛЕВОЙ ЖУРНАЛ','Кто-то бросил записку между тремя дорогами. На схеме отмечено: если ядро не принимает один сигнал, нужны три независимых свидетельства.','Забрать запись');
 case 'deadRoad':return note('ЗАВАЛ','Старые шпалы обрываются у обвала. Городок за ним виден, но дороги нет. Возвращайся на основную тропу: слева открытый обход Муравейника.');
 case 'anthillGuide':{
  if(resolved(s,'anthill'))return D('КАНДИДАТ',s.routes.anthill==='people'?'Люди ушли со смены. Спасибо, что не оставил их цифрами.':'Плёнка дошла до архива. Однажды прочитают имена.',[C('charge','Обновить заряд')]);
  const ops=[C('listen','Узнать про дело 41-Б'),C('charge','Обновить заряд')];for(const k of s.pack)ops.push(C('drop:'+k,'Вернуть '+SPOTS[k].label+' в тайник'));
  return D('КАНДИДАТ',(s.flags.forestClue?'Ты видел риски у берёзы? Их оставили люди 41-Б, когда смогли вырваться на просеку. ':'')+'За конвейером два отсека. В архиве плёнка и бирка. В резонаторной — запись поля. Ранец на два образца. Плёнка с биркой поможет людям уйти, плёнка с резонатором докажет исчезновение смены.',ops);
 }
 case 'film':case 'badge':case 'spark':
  if(s.pack.length>=2)return note('ДЕТЕКТОР','Обе ячейки заняты. Верни ненужный образец Кандидату.');if(s.charge<18)return note('ДЕТЕКТОР','Заряд низкий, запись не закончится. Восстанови его у полевого поста или Кандидата.');
  return take('ТАЙНИК',id==='film'?'На кадрах — лица вместо регистрационных номеров.':id==='badge'?'Бирка с отметкой закрытых ворот.':'Резонатор хранит след момента, когда были закрыты ворота.','Забрать '+SPOTS[id].label);
 case 'operator':{
  if(resolved(s,'anthill'))return note('ОПЕРАТОР-7','Смена уже сделала выбор. Я отправлю его в Х-9.');
  const ops=[];if(have(s,'film')&&have(s,'badge'))ops.push(C('people','Предупредить и вывести смену'));if(have(s,'film')&&have(s,'spark'))ops.push(C('archive','Опубликовать плёнку с доказательством'));
  return D('ОПЕРАТОР-7',ops.length?'Свидетельства передо мной. Какой исход должен получить шанс?':'Плёнка нужна в любом случае. Добавь к ней бирку либо резонатор. Два пути, один ранец.',ops);
 }
 case 'splint':return D('ШПЛИНТ',resolved(s,'blunt')?'Маятник уже не в руках учётчиков.':f(s,'bluntMet')?'Трамплин можно согласовать с тихим полем; Болтов знает боковую дорогу.':'Центурион считает каждую гайку. Маятник нужен, чтобы понять, что такое свобода сигнала. Есть короткий путь через поле и обход через Болтова.',[C('listen','Расскажи про Маятник'),C('charge','Обновить заряд')]);
 case 'spring':if(resolved(s,'blunt')||f(s,'spring'))return note('ТРАМПЛИН','Поле согласовано, проход работает.');if(!f(s,'bluntMet'))return note('ТРАМПЛИН','На раме непонятные пометки. Сначала поговори со Шплинтом.');return D('ДЕТЕКТОР',phase(t).stable?'Тихая фаза. Можно записать согласование.':'Сигнал гуляет. Дождись зелёной части поля (или поговори с Болтовым).',[C('sync','Согласовать Трамплин')],true);
 case 'pendulum':if(!f(s,'spring')&&!f(s,'boltovHelp'))return note('МАЯТНИК','Поле не позволяет забрать Маятник. Согласуй Трамплин, либо узнай безопасный обход у Болтова.');return D('МАЯТНИК','Артефакт стабилен. Как с ним поступить?',[C('camp','Вернуть Шплинту и путникам'),C('science','Записать частоту для архива')]);
 case 'boltov':return D('БОЛТОВ',f(s,'boltovHelp')?'Боковой путь открыт. Маятник теперь не за стеной приказов.':'Старый кордон уже не нужен, но я всё ещё стою по инструкции. Поможешь уйти из отчёта? Я знаю обход Маятника.',f(s,'boltovHelp')?[]:[C('help','Помочь Болтову уйти'),C('later','Пока ничего не обещаю')]);
 case 'zed':return D('ЗЕД',resolved(s,'zed')?'Кейс уже не тайна. Можно жить дальше.':'Город превратился в склад. Курьер всё ещё ищет адрес, а сторож считает пиццу государственным грузом. Слышал про золотой кейс?',resolved(s,'zed')?[]:[C('listen','Поговорить о странной доставке'),C('charge','Попросить заряд')]);
 case 'courier':return D('КУРЬЕР',f(s,'pizzaShared')?'На троих хватило. На обратной стороне чека есть координаты.':(s.flags.warehouseClue?'Письмо с остановки? Вот ведь, Зед всё-таки ждал меня. ':'')+'Пицца остывает, а получатель не внесён в журнал. Что делать с доставкой?',f(s,'pizzaShared')?[]:[C('share','Поделиться с Зедом и сторожем'),C('record','Забрать квитанцию для архива')]);
 case 'zedCase':
  if(!f(s,'zedMet')||!f(s,'delivery'))return note('ЗОЛОТОЙ КЕЙС','Пломба не откликается. Зед и курьер знают, кому принадлежит кейс.');return D('ЗОЛОТОЙ КЕЙС','Внутри не деньги — карта закрывающихся дорог и список тех, кто оказался между секторами.',[C('people','Передать карту странникам'),C('trade','Передать карту архиву')]);
 case 'zedRoad':return D('СТОРОЖ','Чоппер стоит, дорога не кончается. Смена ещё не решила, ехать или остаться. Ты можешь просто посмотреть на закат.',[C('listen','Записать историю дороги')]);
 case 'clockkeeper':return D('ДИСПЕТЧЕР ВРЕМЕНИ',resolved(s,'time')?'Расписание всё ещё врёт. Но один пассажир свободен.':'Поезд не едет, потому что всё время догоняет будущий отчёт. Ковёр-портал у тоннеля можно согласовать, а красная кнопка в старом тупике обещает остановить мир.',[C('listen','Узнать про портал и кнопку'),C('charge','Обновить заряд')]);
 case 'timePortal':
  if(resolved(s,'time'))return note('ПОРТАЛ','Станция уже приняла решение.');if(!f(s,'timeMet'))return note('ПОРТАЛ','Сначала спроси диспетчера, почему время заело.');return D('КОВЁР-ПОРТАЛ',phase(t,6).stable?'Реальность сошлась, можно записать след.':'Станция моргает. Поймай спокойную зелёную фазу.',[C('sync','Согласовать след портала')],true);
 case 'timeButton':
  if(resolved(s,'time'))return note('КРАСНАЯ КНОПКА','Мир уже свободен от одного отчёта.');if(s.waiting)return note('КОНЕЦ РАСПИСАНИЯ','Останься у кнопки ещё '+Math.max(1,Math.ceil(3-(s.time-s.waiting.since)))+' с.');return D('КОНЕЦ РАСПИСАНИЯ',f(s,'timeMet')?'Перед тобой красная кнопка, а рядом табло «до конца 3 секунды». Что, если не делать того, что от тебя требуют?':'Кнопка ничего не объясняет. Можно нажать, подождать или поговорить с диспетчером.',[C('button','Проверить муляж кнопки'),C('wait','Просто подождать и не считать')]);
 case 'cloakDesk':return D('КОНСТИТУЦИЯ-7',resolved(s,'cape')?'Решение Совета уже отправлено в ядро.':f(s,'cloak')?'Накидка защищает. G переключает диагностику и защиту. Три образца в любых порядках.':'Предложение дня: защитная накидка, скидка 90%. Цена — согласие считать любой риск ошибкой.',resolved(s,'cape')?[C('charge','Обновить фильтр')]:f(s,'cloak')?[C('charge','Обновить фильтр'),C('mode','Переключить режим')]:[C('cloak','Взять накидку как инструмент'),C('decline','Пока отказаться от договора')]);
 case 'scanNorth':case 'scanEast':case 'scanSouth':if(resolved(s,'cape'))return null;if(!f(s,'cloak'))return note('ДЕТЕКТОР','Защитный модуль не взят. Вернись к Конституции-7.');if(s.shield)return note('ДЕТЕКТОР','Защитный режим закрывает датчик. Нажми G для диагностики.');if(s.charge<16)return note('ДЕТЕКТОР','Заряд низкий. Вернись к фильтру.');return D('ДИАГНОСТИКА','Модуль поймал след условного поля.',[C('sample','Записать образец')],true);
 case 'council':{
  if(resolved(s,'cape'))return note('СОВЕТ','Решение уже принято. Х-9 получил ответ.');
  if(s.scans.length<3)return note('СОВЕТ','Нужны три диагностических образца. Их можно собирать в любом порядке; G переключает режим. Если не хочешь договора, уходи — другие дороги открыты.');
  return D('СОВЕТ','Безопасность без права выхода — свобода ли это? Какие правила должны остаться в Зоне?',[C('free','Право покинуть Зону'),C('paradox','Проверить противоречивые правила'),C('order','Принять закрытый порядок')]);
 }
 case 'core':if(!canCore(s))return D('Х-9','Ядро не принимает твой голос как независимый. Нужны решения в любых трёх районах ('+conclusions(s)+'/3) и сигнал Вспышки, Маятника, накидки или достаточное доверие. Можно вернуться любым путём.',[C('rumor','Посмотреть, чего не хватает')]);return D('Х-9',readyFinal(s)?'Ядро открыто. Передатчик слева, дорога справа. Выбирай, что останется после решения.':'Получены независимые свидетельства. Ни одна запись не объясняет всю Зону. Прими право выбора — и откроются варианты итогов.',[C('unlock','Открыть доступ к решениям'),C('rumor','Проверить свидетельства')]);
 case 'broadcast':{
  if(!readyFinal(s))return note('ПЕРЕДАТЧИК','Ядро пока не дало независимый доступ. Посмотри диспетчерскую.');
  const ops=[C('beacon','Оставить маяк для странников')];if(canTruth(s))ops.push(C('truth','Передать доказательства и имена'));if(s.routes.cape==='order')ops.push(C('order','Подтвердить закрытый порядок'));
  return D('ПЕРЕДАТЧИК Х-9','Каждый исход оставит свой след в эфире. Ты не обязан закрывать всю Зону.',ops);
 }
 case 'extract':if(!readyFinal(s))return note('ДОРОГА','Дорога видна, но ядро пока не разрешило итог. Назад можно уйти в любой момент.');return D('ВЫХОД К ДОРОГЕ','Можно сохранить путь для других странников или уйти по старому маршруту. Доверие жителей открывает ещё один исход.',[C('beacon','Открыть дорогу и маяк'),...(canFree(s)?[C('free','Вывести людей и сохранить свободу')]:[])]);
 default:return null;
 }
}
export function choose(s,id,key,t=s.time){
 const d=interaction(s,id,t);if(!d||!d.choices.some(c=>c.key===key))return {ok:false,text:'Действие больше недоступно.'};
 let text=d.text,ok=true;
 if(key==='charge'){s.charge=100;s.energy=100;text='Заряд восстановлен. Дороги открыты.';}
 else if(key==='rumor'){text='Решения: '+conclusions(s)+'/3. Доверие: '+trust(s)+'. На карте все районы. Закрытые тупики обходятся пешком, а не телепортом.';add(s,text);}
 else if(key.startsWith('drop:')){const k=key.slice(5);s.pack=s.pack.filter(i=>i!==k);text=SPOTS[k].label+' возвращён в тайник.';}
 else if(id==='guide'){s.flags.guide=true;s.flags.intent=key;add(s,'Проводник попросил собрать независимые свидетельства.');text='Твоя дорога. Не забывай смотреть по сторонам.';}
 else if(['flash','fieldCache','firstSignal','forestClue','warehouseClue'].includes(id)){s.flags[id]=true;add(s,['firstSignal','forestClue','warehouseClue'].includes(id)?d.text:SPOTS[id].label+' найден.');text=['firstSignal','forestClue','warehouseClue'].includes(id)?d.text:'Записано в полевой блокнот.';}
 else if(items.includes(id)){s.pack.push(id);s.charge=Math.max(0,s.charge-(id==='spark'?14:8));text=SPOTS[id].label+' в ранце ('+s.pack.length+'/2).';}
 else if(id==='anthillGuide'){s.flags.anthillMet=true;add(s,'Дело 41-Б: плёнка, бирка, резонатор.');text='Теперь ты знаешь, что искать.';}
 else if(id==='survivor'||id==='archivist'){s.flags[id]=true;add(s,id==='survivor'?'Вера рассказала, почему смена ждала у ворот.':'Марк показал строки с именами, а не номерами.');text=id==='survivor'?'Люди не просто номер отчёта.':'Имя осталось, даже когда цифры изменились.';}
 else if(id==='operator'){s.anthillAt=s.time;lock(s,'anthill',key,key==='people'?'Смена Муравейника получила путь наружу.':'Архив Муравейника получил доказательства.');s.pack=[];text=key==='people'?'Люди готовы уйти.':'Имена внесены в архив.';}
 else if(id==='splint'){s.flags.bluntMet=true;add(s,'Шплинт рассказал про Маятник и боковой путь.');text='Два пути в цех. Выбирай свой.';}
 else if(id==='spring'){
  if(!phase(t).stable){ok=false;s.charge=Math.max(0,s.charge-4);text='Поле сменило фазу. Попробуй ещё раз или поговори с Болтовым.';}
  else{s.flags.spring=true;add(s,'Трамплин согласован.');text='Тихая фаза записана. Маятник доступен.';}
 }
 else if(id==='boltov'){if(key==='help'){s.flags.boltovHelp=true;s.flags.bluntMet=true;add(s,'Болтов показал боковой путь в цех.');text='Обход Маятника найден. Я больше не нужен кордону.';}else text='Решение остаётся за тобой.';}
 else if(id==='pendulum'){lock(s,'blunt',key,key==='camp'?'Маятник возвращён путникам.':'Частота Маятника сохранена в архиве.');text='Маятник больше не служит отчётам.';}
 else if(id==='zed'){s.flags.zedMet=true;add(s,'Зед рассказал о доставке и кейсе.');text='Сначала найди курьера.';}
 else if(id==='courier'){s.flags.delivery=true;if(key==='share')s.flags.pizzaShared=true;add(s,key==='share'?'Пиццу разделили на троих.':'Квитанция осталась в блокноте.');text='Золотой кейс теперь доступен.';}
 else if(id==='zedCase'){lock(s,'zed',key,key==='people'?'Карта дорог передана странникам.':'Карта дорог передана архиву.');text='Кейс оказался историей, а не грузом.';}
 else if(id==='zedRoad'){add(s,'Чоппер ждёт у склада. Сторож мечтает о дороге.');text='Путь важнее скорости.';}
 else if(id==='clockkeeper'){s.flags.timeMet=true;add(s,'Диспетчер рассказал о ковре и красной кнопке.');text='Ищи не только быстрые решения.';}
 else if(id==='timePortal'){
  if(!phase(t,6).stable){ok=false;s.charge=Math.max(0,s.charge-4);text='След распался. Можно попробовать снова или вернуться к кнопке.';}
  else{lock(s,'time','thread','Ковёр-портал записан: часы больше не догоняют отчёт.');text='Время перестало быть графой.';}
 }
 else if(id==='timeButton'){if(key==='wait'){s.waiting={since:s.time};text='Останься у кнопки три секунды. Не делай ничего.';}else{lock(s,'time',key,'Красная кнопка оказалась муляжом.');text='Кнопка провалилась в табурет. Это была проверка бдительности.';}}
 else if(id==='cloakDesk'){if(key==='cloak'){s.flags.cloak=true;s.shield=true;add(s,'Накидка взята как инструмент, не как решение.');text='Режим защиты. G — диагностика.';}else if(key==='mode'){toggleShield(s);text=s.shield?'Защита включена.':'Диагностика включена.';}else text='Другие дороги остаются открытыми.';}
 else if(scanIds.includes(id)){s.scans.push(id);s.charge=Math.max(0,s.charge-10);text='Образец '+s.scans.length+'/3 записан.';}
 else if(id==='council'){lock(s,'cape',key,key==='free'?'Совет сохранил право выхода.':key==='paradox'?'Совет заморозил противоречивые правила.':'Совет принял закрытый порядок.');text='Решение передано в ядро.';}
 else if(id==='core'){s.flags.coreReady=true;add(s,'Х-9 открыл доступ к независимому решению.');text='Передатчик слева, дорога справа.';}
 else if(id==='broadcast'||id==='extract'){s.end=key;add(s,ENDINGS[key].title);text=ENDINGS[key].text;}
 return {ok,text,speaker:d.speaker,end:s.end};
}
export function toggleShield(s){if(!s.flags.cloak)return false;s.shield=!s.shield;return true;}
export const FIELDS=[['road',8,27,4.6,8],['anthill',-30,18,4.3,7],['blunt',48,22,4.8,5],['time',48,-23,4.5,6],['cape',10,-16,4.3,8],['cape',-10,-16,4.3,8],['cape',0,-26,3.4,8]].map(([d,x,z,r,period])=>({...worldPoint(d,x,z),r,period}));
export const roamersAt=t=>[{x:9+4.4*Math.sin(t*.38),z:28+3.7*Math.cos(t*.32),r:1.75},{x:-62+3.9*Math.sin(t*.43+1.4),z:11+6.0*Math.cos(t*.29),r:1.5},{x:28+3*Math.sin(t*.24),z:40+4*Math.cos(t*.3),r:1.6}];
export const nearField=(x,z)=>FIELDS.find(f=>Math.hypot(x-f.x,z-f.z)<f.r)||null;
export function advance(s,dt,p,sprint=false){
 if(!Number.isFinite(dt)||dt<=0||s.end)return {field:null,slow:false};
 s.time=Math.min(1e8,s.time+dt);s.energy=clamp(s.energy+(sprint?-17:12)*dt,0,100);
 let field=nearField(p.x,p.z),roam=roamersAt(s.time).find(q=>Math.hypot(p.x-q.x,p.z-q.z)<q.r);if(field){const ph=phase(s.time,field.period);const drain=ph.stable?.8:5.4;s.charge=clamp(s.charge-dt*drain*(s.flags.cloak&&s.shield?.42:1),0,100);}
 else if(s.charge<12)s.charge=Math.min(12,s.charge+dt*1.6);
 if(roam)s.charge=Math.max(0,s.charge-dt*(s.flags.cloak&&s.shield?1.5:4.7));
 let event='';if(!s.flags.firstPulse&&s.time>=2.1&&districtAt(p.x,p.z).id==='perimeter'){s.flags.firstPulse=true;event='Ветер стих. Фонарь у дороги мигнул; по асфальту покатился пропуск 41-Б.';add(s,'Сигнал у ворот: смену 41-Б вычеркнули из списка.');}if(s.waiting){const q=SPOTS.timeButton;if(Math.hypot(p.x-q.x,p.z-q.z)>2.8){s.waiting=null;event='Ты ушёл от кнопки. Ожидание прервано.';}else if(s.time-s.waiting.since>=3){s.waiting=null;lock(s,'time','wait','Игрок перестал считать. Поезд получил право ждать.');event='Три секунды прошли. Мир не свернулся. Свидетельство записано.';}}
 return {field,roam,slow:s.charge<=1,event};
}
export function checkpoint(s,p){return {v:1,layout:2,anthillAt:s.anthillAt,visited:[...s.visited],flags:{...s.flags},routes:{...s.routes},pack:[...s.pack],scans:[...s.scans],charge:s.charge,energy:s.energy,shield:s.shield,time:s.time,log:[...s.log],end:s.end,position:{x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch}};}
export function restore(raw){
 if(!raw||raw.v!==1||!raw.position)return null;const rawp=raw.position,legacy=raw.layout===undefined;
 if((!legacy&&raw.layout!==2)||![rawp.x,rawp.z,rawp.yaw,rawp.pitch].every(Number.isFinite)||Math.abs(rawp.x)>(legacy?65:WORLD_LIMIT)||Math.abs(rawp.z)>(legacy?65:WORLD_LIMIT))return null;
 const p=legacy?migrateLegacyPosition(rawp,OLD_DISTRICTS):rawp;
 const s=fresh();
 s.visited=[...new Set(['perimeter',...(Array.isArray(raw.visited)?raw.visited:[]).filter(x=>DISTRICTS.some(d=>d.id===x))])];
 for(const k of ['guide','flash','fieldCache','firstPulse','firstSignal','forestClue','warehouseClue','survivor','archivist','anthillMet','bluntMet','spring','boltovHelp','zedMet','delivery','pizzaShared','timeMet','cloak','coreReady'])if(raw.flags?.[k]===true)s.flags[k]=true;
 if(['people','research','wander'].includes(raw.flags?.intent))s.flags.intent=raw.flags.intent;
 for(const d of routes)if(choicesAllowed[d].includes(raw.routes?.[d]))s.routes[d]=raw.routes[d];
 s.pack=resolved(s,'anthill')?[]:[...new Set((Array.isArray(raw.pack)?raw.pack:[]).filter(k=>items.includes(k)))].slice(0,2);
 s.scans=[...new Set((Array.isArray(raw.scans)?raw.scans:[]).filter(k=>scanIds.includes(k)))];
 s.charge=Number.isFinite(raw.charge)?clamp(raw.charge,0,100):100;s.energy=Number.isFinite(raw.energy)?clamp(raw.energy,0,100):100;
 s.shield=raw.shield!==false;s.time=Number.isFinite(raw.time)?clamp(raw.time,0,1e8):0;
 s.anthillAt=s.routes.anthill?(Number.isFinite(raw.anthillAt)?clamp(raw.anthillAt,0,s.time):Math.max(0,s.time-30)):null;
 s.log=(Array.isArray(raw.log)?raw.log:[]).filter(x=>typeof x==='string').slice(-40).map(x=>x.slice(0,250));
 if(!canCore(s))delete s.flags.coreReady;
 if(readyFinal(s)&&Object.hasOwn(ENDINGS,raw.end)&&((raw.end==='truth'&&canTruth(s))||(raw.end==='free'&&canFree(s))||raw.end==='beacon'||(raw.end==='order'&&s.routes.cape==='order')))s.end=raw.end;
 return {s,p:{x:p.x,z:p.z,yaw:p.yaw,pitch:clamp(p.pitch,-1.05,1.05)}};
}
export function objective(s){
 if(s.end)return ['ДЕЛО ЗАКРЫТО',ENDINGS[s.end].title];
 if(readyFinal(s))return ['Х-9 ОТКРЫТО','Передатчик или дорога — выбери сам.'];
 if(canCore(s))return ['Х-9 ЖДЁТ','Вернись к ядру, либо исследуй оставшиеся районы.'];
 if(!s.flags.guide)return ['ПРОПАВШАЯ СМЕНА','У фонаря что-то случилось. Найди пропуск 41-Б или спроси проводника.'];
 if(s.flags.intent==='people'&&!s.routes.anthill)return ['СМЕНА 41-Б','Западная просека ведёт в Муравейник. Можно свернуть в другие районы.'];
 return ['НЕЗАВИСИМЫЕ СВИДЕТЕЛЬСТВА '+conclusions(s)+'/3','Исследуй любые три района. Возвращаться можно всегда.'];
}

// A deterministic little community whose paths depend on elapsed game time and the
// decision, not on camera triggers. The three people walk outside together; an archive
// decision leaves this group working in the district and reveals a separate archivist.
const WALKERS=[{id:'W41a',variant:'worker',bias:0},{id:'W41b',variant:'medic',bias:1},{id:'W41c',variant:'worker',bias:2}];
const wrap=(v,m)=>((v%m)+m)%m;
function onPath(points,d){let l=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=l+len||i===points.length-1){const q=clamp((d-l)/len,0,1);return {x:a[0]+(b[0]-a[0])*q,z:a[1]+(b[1]-a[1])*q,yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),moving:q<1};}l+=len;}return {x:points[0][0],z:points[0][1],yaw:0,moving:false};}
export function anthillActors(s,t=s.time){
 return WALKERS.map(({id,variant,bias})=>{const x=-38+[-.78,.78,0][bias],far=15+bias*1.7,near=25+bias*1.6;
  let pose;if(s.routes.anthill==='people'){
   const at=s.anthillAt??t,u=wrap(at*.76+bias*2.7,(near-far)*2+3.8),span=near-far,startZ=u>span*2?far:u<=span?far+u:near-(u-span);
   const age=Math.max(0,t-(s.anthillAt??t)),end=[[-32.4,39.3],[-31.2,38.5],[-33,40.5]][bias];
   // Three staggered walkers keep to the clear central lane and then the open camp apron.
   pose=onPath([[x,startZ],[x,38.0],[end[0],38.6],end],Math.max(0,age-bias*.8)*1.55);
   if(age>=25&&bias===0)return {id,variant,...worldPoint('anthill',...end),yaw:-.3,moving:false,visible:false};
  }else{
   const span=near-far,u=wrap(t*.76+bias*2.7,span*2+3.8);
   const pause=u>span*2;pose={x,z:pause?far:u<=span?far+u:near-(u-span),yaw:u<=span?0:Math.PI,moving:!pause};
  }
  return {id,variant,...worldPoint('anthill',pose.x,pose.z),yaw:pose.yaw,moving:pose.moving,visible:true};
 });
}
