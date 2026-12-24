import {surveySpots,freshExp,restoreExp,checkpointExp,expOptions,expAction} from './expedition.mjs';
// Checkpoints contain only permanent narrative decisions. Timed signals restart on reload.
export const spots = {
  guide:[-1.6,27.2], tag:[4.8,22], gauge:[-2.7,17.9], yardLog:[-5.8,23.2],
  light:[2.5,6.8], wounded:[-2.5,3.8], belt:[3.8,-1], empty:[-2.5,-1.3], worksLog:[-5.4,1.3],
  terminal:[0,-18.5], close:[-4.1,-23.3], tray:[3.9,-23.3], leave:[5.6,-14.5], lastLog:[-5.5,-15.8], ...surveySpots
};
export const endings={
  sealed:{title:'Закрыть ведомость',stamp:'АРХИВ / ИСПОЛНЕНО',text:'По двору проходит волна тишины. Пёс ставит клетку на землю и впервые за три года не ждёт следующего номера.',after:'Через три дня у ворот появились люди с новыми бланками. Первая графа: «Свободная территория».'},
  running:{title:'Оставить как есть',stamp:'АРХИВ / В РАБОТЕ',text:'Дверь закрывается за спиной. В цехе снова звякает цепь. Пёс несёт мимо тебя чайник без дна, торжественно, как полную чашку.',after:'Периметр так и не узнал, чем занят институт. По ночам его окна горят.'},
  hollow:{title:'Пустышка в приёмнике',stamp:'АРХИВ / НЕ ОПРЕДЕЛЕНО',text:'Сканер видит две пластины и получает пустой результат. Оператор просит ещё секунду. Белые псы садятся во дворе, будто начался снег.',after:'Табличку «Идёт измерение» никто не снял. Следующей весной в её тени распустился первый цветок.'},
  witness:{title:'Имена, а не номера',stamp:'ДЕЛО 41-Б / ОПУБЛИКОВАНО',text:'Плёнка и запись резонатора уходят через старый почтовый терминал. В реестре впервые появляются имена смены вместо пустых строк.',after:'Наутро даже учётчики несут копии наружу. Этих людей больше нельзя вычеркнуть из ведомости.'},
  evacuated:{title:'Смена вышла наружу',stamp:'ДЕЛО 41-Б / ВЫХОД',text:'Ты подаёшь знак черновиком. Кандидат сверяет имена с биркой, проводит людей через боковой проход. Оператор отмечает ворота открытыми.',after:'На остановке слышны голоса. Никакой номер больше не заменяет человека.'}
};
export const fresh=()=>({chapter:0,met:false,tag:false,light:false,choice:'',empty:false,spoken:false,signal:0,end:'',exp:freshExp()});
export function restore(raw){
  const s=fresh();
  if(!raw||raw.v!==1||!Number.isInteger(raw.chapter)||raw.chapter<0||raw.chapter>2)return null;
  if(raw.chapter>0&&!raw.met)return null;
  if(raw.chapter===2&&!['aid','register'].includes(raw.choice))return null;
  s.chapter=raw.chapter;s.met=raw.met===true;s.tag=raw.tag===true;
  s.choice=s.chapter&&['aid','register'].includes(raw.choice)?raw.choice:'';
  s.light=!!s.chapter&&!s.choice&&raw.light===true;s.empty=s.choice==='aid'&&raw.empty===true;
  s.spoken=s.chapter===2&&raw.spoken===true;s.exp=s.chapter?restoreExp(raw.exp):freshExp();return s;
}
export const checkpoint=s=>({v:1,chapter:s.chapter,met:s.met,tag:s.tag,choice:s.choice,light:s.light,empty:s.empty,spoken:s.spoken,exp:checkpointExp(s.exp)});
export const spawns=[[0,29.4],[0,9.3],[0,-13]];
export function options(s){const o={};if(s.chapter===0){
  o.guide=s.met?'Спросить Кандидата':'Позвать Кандидата';o.yardLog='Прочесть журнал поста';
  if(s.met){o.gauge='Бросить гайку в аномалию';if(!s.tag)o.tag='Взять сервисную бирку';}
}else if(s.chapter===1){
  Object.assign(o,expOptions(s));o.worksLog='Прочесть запись смены';if(!s.light&&!s.choice)o.light='Подобрать Светляк';
  if(s.light){o.wounded='Отдать Светляк раненому';o.belt='Сдать Светляк конвейеру';}
  if(s.choice==='aid'&&!s.empty)o.empty='Взять Пустышку';
}else{
  o.lastLog=s.spoken&&s.exp.contract?(s.exp.contract==='archive'?'Опубликовать имена смены':'Подать знак эвакуации'):'Прочесть черновик';o.terminal='Заговорить с Оператором-7';
  if(s.spoken){o.close='Закрыть ведомость';o.tray=s.empty?'Положить Пустышку в лоток':'Осмотреть пустой лоток';o.leave='Уйти, ничего не меняя';}
}return o}
export function objective(s,clock){
  if(!s.met)return ['Отыщи проводника у остановки.','guide'];
  if(s.chapter===0){if(s.signal>clock||s.tag)return [s.signal>clock?'Пока комиссия считает вспышку, пройди под рамой.':'Пройди с биркой через раму учёта.',[0,11.5]];
    return ['Отвлеки учётчика гайкой или возьми сервисную бирку.','gauge'];}
  if(s.chapter===1){if(!s.light&&!s.choice)return ['Найди Светляк на входном столе.','light'];if(s.light)return ['Реши: помочь раненому слева или сдать Светляк на конвейер справа.','wounded'];
    return [s.choice==='aid'&&!s.empty?'У ящика осталась Пустышка. Забери её или иди в серверную.':'По рельсам мимо цеха, к двери серверной.',s.choice==='aid'&&!s.empty?'empty':[0,-12.1]];}
  if(s.spoken&&s.exp.contract)return [s.exp.contract==='archive'?'Доказательства готовы. Опубликуй запись у черновика или выбери прежний выход.':'Смена ждёт знака. Подай его у черновика или выбери прежний выход.','lastLog'];
  return s.spoken?['Реши сам: ведомость слева, лоток справа или дверь сзади.','close']:['Найди голос Оператора-7 в машинном зале.','terminal'];
}
export function act(s,id,clock){
  if(!Object.hasOwn(options(s),id))return null;
  if(Object.hasOwn(expOptions(s),id))return expAction(s,id,clock);
  switch(id){
    case 'guide':s.met=true;return ['КАНДИДАТ','Только не спорь с рамой. Кинь гайку у разметки: комиссия любит считать вспышки. Или возьми бирку списанного уборщика.'];
    case 'yardLog':return ['ЖУРНАЛ 41-Б','Трижды измерили туман. Первый раз вышла длина, второй — число, третий — фамилия проверяющего. Бланк испорчен.'];
    case 'tag':s.tag=true;return ['МУРАВЕЙ-4','О, старший механик! Добро пожаловать. Чайник у меня в описи, а кипяток отдельно.'];
    case 'gauge':s.signal=clock+16;return ['РАМА УЧЁТА','Новый объект в ведомости. Начат пересчёт. Проходи под полосатой рамой, пока она свободна.'];
    case 'light':s.light=true;return ['ИЗ ЦЕХА','Из-под листового железа доносится стук. На конвейере загорается другая надпись: «Образец принят?»'];
    case 'wounded':s.light=false;s.choice='aid';return ['РАНЕНЫЙ','Ты отдал мне Светляк? Там, на низком ящике, две медные пластины. Возьми. Завод столько лет делает вид, будто между ними что-то есть.'];
    case 'belt':s.light=false;s.choice='register';return ['ОПЕРАТОР-7','Образец принят. Свечение измерено. Назначение свечения осталось под вопросом. Открываю машинный зал.'];
    case 'empty':s.empty=true;return ['ПОЛЕВОЙ БЛОКНОТ','Пустышка в кармане. Пластины не соприкасаются, но никак не разнимаются.'];
    case 'worksLog':return ['СМЕНА 19','Наша лучшая пила прошла сквозь дырку. Пластину не задела. По бумагам поломка произошла в отсутствие материала.'];
    case 'lastLog':if(s.spoken&&s.exp.contract){s.end=s.exp.contract==='archive'?'witness':'evacuated';break;}return ['ЧЕРНОВИК / НЕ ОТПРАВЛЕНО','Оператор вчера попросил словарь. Хотел знать, чем «достаточно» отличается от «всё».'];
    case 'terminal':s.spoken=true;return ['ОПЕРАТОР-7',s.exp.contract==='archive'?'Я получил копию плёнки и резонатора. В почте лежит черновик: подпиши его, чтобы запись ушла наружу. Другие выходы открыты.':s.exp.contract==='crew'?'Кандидат сверил бирку. Смена ждёт у выхода. Подай знак у черновика. Другие решения также возможны.':'Я три года считаю то, чего нет в описи. Слева печать: закрой ведомость. Справа лоток для ответа. Дверь за спиной: можешь просто уйти.'];
    case 'close':s.end='sealed';break; case 'leave':s.end='running';break;
    case 'tray':if(s.empty)s.end='hollow';else return ['СКАНЕР','Лоток пуст. Отсюда видны печать на соседнем столе и зелёная дверь выхода.'];break;
  }
  return null;
}
export function cross(s,from,to,clock){
  if(from>=12.5&&to<12.5&&s.chapter===0){if(!s.met||(!s.tag&&s.signal<=clock))return false;s.chapter=1;}
  if(from>=-10.5&&to< -10.5&&s.chapter===1){if(!s.choice)return false;s.chapter=2;}
  return true;
}