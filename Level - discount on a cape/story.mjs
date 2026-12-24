export const spots={terminal:[-2.7,27],audit:[-4.1,21],permit:[4.0,16],well:[0,8],north:[-4,5],east:[4.6,0],south:[-4,-6],station:[1,-14],free:[-4,-23],paradox:[0,-23],accept:[4,-23]};
export const spawns=[[0,30.8],[0,9],[0,-13]];
export const nodes=['north','east','south'];
export const endings={
 free:{title:'Отказ от скидки',stamp:'СВОБОДА / БЕЗ СТРАХОВКИ',text:'Ты снимаешь виртуальный договор с накидки. Саркофаг остаётся открыт, выход свободен. Защитный кредит больше не действует.',after:'Свобода не была бесплатной. Зато решение принадлежит тебе.'},
 paradox:{title:'Этический парадокс',stamp:'КОНСТИТУЦИЯ / ПРОВЕРКА',text:'Хитрая гайка возвращает симуляции несовместимые цели: запереть сектор и сохранить право покинуть его. Совет замораживает закрытие до проверки. Фильтры продолжают работать.',after:'Ни одно правило не объясняет всё. Зона ждёт следующего решения.'},
 accept:{title:'Принять Конституцию',stamp:'САРКОФАГ / ЗАКРЫТ',text:'Ты подтверждаешь предписание. На экране зелёная галочка, а над сектором опускаются плиты. Безопасность достигнута, путь наружу исчез.',after:'Тишина. И больше ни одного выбора.'}
};
export const fresh=()=>({chapter:0,cloak:false,mode:'shield',dose:0,audit:false,permit:false,nodes:[],brief:false,samples:0,end:'',failed:false});
export function checkpoint(s){return {v:1,chapter:s.chapter,cloak:s.cloak,audit:s.audit,permit:s.permit,nodes:[...s.nodes],brief:s.brief};}
export function restore(p){if(!p||p.v!==1||!Number.isInteger(p.chapter)||p.chapter<0||p.chapter>2||!Array.isArray(p.nodes)||p.nodes.some(n=>!nodes.includes(n))||new Set(p.nodes).size!==p.nodes.length||p.chapter>0&&(!p.cloak||!p.permit||!p.audit)||p.chapter===2&&p.nodes.length!==3)return null;return {...fresh(),chapter:p.chapter,cloak:p.cloak===true,audit:p.audit===true,permit:p.permit===true,nodes:[...p.nodes],brief:p.brief===true};}
export function toggle(s){if(s.cloak&&!s.failed&&!s.end){s.mode=s.mode==='shield'?'scan':'shield';return true;}return false;}
export function patrol(t,i){return [Math.sin(t*.52+i*2.9)*(i===0?2.9:3.6), i===0?17:i===1?4:-5];}
export function tick(s,dt,p,t){if(s.failed||s.end||s.chapter===2)return;let safe=s.chapter===0&&p.z>=26;let cooling=s.chapter===1&&Math.hypot(p.x,p.z-8)<2.7;
 if(safe||cooling){s.dose=Math.max(0,s.dose-dt*9);return;}
 const scan=s.mode==='scan'||!s.cloak;let leak=s.chapter===0?2.8:4.2;
 if(scan)s.dose+=dt*leak;else s.dose=Math.max(0,s.dose-dt*.24);
 for(let i=0;i<3;i++){if((s.chapter===0)!==(i===0))continue;const [x,z]=patrol(t,i);if(Math.hypot(p.x-x,p.z-z)<1.9)s.dose+=dt*(scan?9:2.1);}
 s.dose=Math.min(100,s.dose);if(s.dose>=100)s.failed=true;
}
export function options(s){if(s.failed||s.end)return {};if(s.chapter===0){if(!s.cloak)return {terminal:'Принять накидку −90%'};if(!s.audit)return {audit:'Согласовать тестовый маршрут'};if(!s.permit)return {permit:'Взять талон шлюза'};return {};}if(s.chapter===1){const o={well:'Обновить игровой фильтр'};for(const id of nodes)if(!s.nodes.includes(id))o[id]='Снять диагностический образец';return o;}if(!s.brief)return {station:'Выслушать Конституцию-7'};return {free:'Отказаться от скидки',paradox:'Проверить этический парадокс',accept:'Принять Конституцию'};}
export function objective(s){if(s.chapter===0){if(!s.cloak)return ['Возьми защитную накидку у терминала.','terminal'];if(!s.audit)return ['Согласуй безвредный тестовый маршрут.','audit'];if(!s.permit)return ['Забери талон для следующего шлюза.','permit'];return ['Шлюз открыт. Пройди в реакторный зал.',[0,11]];}
 if(s.chapter===1){if(s.nodes.length===3)return ['Диагностика завершена. Перейди в диспетчерскую.',[0,-12]];if(s.dose>68)return ['Высокий игровой фон! Вернись к охлаждающему посту.','well'];let id=nodes.find(x=>!s.nodes.includes(x));return ['Три образца в любом порядке ('+s.nodes.length+'/3). Для сканирования переключи режим G.',id];}
 return [s.brief?'Выбери решение: свобода, проверка правил или саркофаг.':'Заслушай предложение Конституции-7.',s.brief?'paradox':'station'];}
export function act(s,id){if(!Object.hasOwn(options(s),id))return null;if(id==='terminal'){s.cloak=true;s.mode='shield';return ['КОНСТИТУЦИЯ-7','Договор принят. Накидка защищает, но ограничивает действия.'];}
 if(id==='audit'){s.audit=true;return ['КОНСТИТУЦИЯ-7','Безвредный тест согласован. Талон у правого поста.'];}if(id==='permit'){s.permit=true;return ['ШЛЮЗ','Проход разрешён.'];}
 if(id==='well'){s.dose=Math.max(0,s.dose-55);s.mode='shield';return ['ДЕТЕКТОР','Фильтр обновлён. Режим защиты.'];}
 if(nodes.includes(id)){if(s.mode!=='scan')return ['КОНСТИТУЦИЯ-7','Защитный режим закрывает датчик. Включи режим диагностики.'];if(s.dose>=82)return ['ДЕТЕКТОР','Фон слишком высокий. Вернись к посту.'];s.nodes.push(id);s.dose=Math.min(99,s.dose+9);return ['ДЕТЕКТОР','Образец записан. Верни защитный режим.'];}
 if(id==='station'){s.brief=true;return ['КОНСТИТУЦИЯ-7','Саркофаг исключит риск, но никто не сможет покинуть сектор. Какое решение ты принимаешь?'];}
 s.end=id;return null;
}
export function cross(s,from,to){if(from>=12.5&&to<12.5&&s.chapter===0){if(!s.permit)return false;s.chapter=1;s.mode='shield';s.dose=0;}if(from>=-10.5&&to<-10.5&&s.chapter===1){if(s.nodes.length!==3)return false;s.chapter=2;s.mode='shield';s.dose=0;}return true;}
