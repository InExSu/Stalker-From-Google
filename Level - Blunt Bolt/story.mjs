// An ORIGINAL fictional zone puzzle, based on the characters and places of Scenatio.txt.
export const spots={
  splint:[-1.6,27.2],nut:[3.9,24.0],spring:[-2.8,17.8],observe:[5.6,15.2],
  desk:[-2.8,6.8],dial:[3.1,-.8],pendulum:[0,-6.8],
  officer:[-3.8,-18],camp:[-4.1,-23.3],science:[3.9,-23.3],exit:[5.6,-14.5],log:[-5.5,-15.8]
};
export const endings={
 camp:{title:'Закон сохранения энергии',stamp:'ДЕЛО 7 / ЗАКРЫТО',text:'За старой жестяной печкой собирается пол-Зоны. Маятник качается над картами, и Шплинт уже рассказывает историю, будто стоял в самом цеху.',after:'Наутро самый ценный груз автопарка — не артефакт, а эта история.'},
 science:{title:'Подарок науке',stamp:'ДЕЛО 7 / ИССЛЕДОВАНИЕ',text:'Научная экспедиция принимает Маятник, записывает частоту и вручает тебе новый комбинезон. В эфире впервые слышны голоса без приказов.',after:'На доске объявлений появилось приглашение к исследованию аномальных полей.'},
 mercy:{title:'Слово офицера',stamp:'ДЕЛО 7 / ЧЕЛОВЕК',text:'Болтов освобождён. Ты отдаёшь ему флягу и показываешь дверь. Несколько секунд он смотрит на выключенный Центурион, потом на тебя.',after:'Вечером у костра появляется человек в пальто без знаков различия. Просит разрешения присесть.'}
};
export const fresh=()=>({chapter:0,met:false,nut:false,gate:false,read:false,field:false,carried:false,helped:false,end:'',signal:0});
export const spawns=[[0,29.4],[0,9.3],[0,-13]];
export function checkpoint(s){return {v:1,chapter:s.chapter,met:s.met,nut:s.nut,gate:s.gate,read:s.read,field:s.field,carried:s.carried,helped:s.helped};}
export function restore(p){
 if(!p||p.v!==1||!Number.isInteger(p.chapter)||p.chapter<0||p.chapter>2)return null;
 if(p.chapter>0&&(!p.met||!p.nut||!p.gate))return null;if(p.chapter===2&&(!p.read||!p.field||!p.carried))return null;
 const s=fresh();s.chapter=p.chapter;s.met=p.met===true;s.nut=s.met&&p.nut===true;s.gate=s.nut&&p.gate===true;
 s.read=s.chapter>=1&&p.read===true;s.field=s.read&&p.field===true;s.carried=s.field&&p.carried===true;s.helped=s.chapter===2&&p.helped===true;return s;
}
export function phase(clock){return ((clock%3.8)+3.8)%3.8/3.8;}
export function stable(clock){const f=phase(clock);return f>=.31&&f<=.69;}
export function options(s,clock=0){
 const o={};if(s.chapter===0){o.splint=s.met?'Спросить Шплинта':'Заговорить со Шплинтом';o.observe='Посмотреть на кордон';
  if(s.met&&!s.nut)o.nut='Подобрать Хитрую гайку';if(s.nut&&!s.gate)o.spring='Настроить Трамплин';
 }else if(s.chapter===1){o.desk=s.read?'Проверить диспетчерскую':'Прочесть журнал диспетчера';
  if(s.read&&!s.field)o.dial='Согласовать частоту Маятника';if(s.field&&!s.carried)o.pendulum='Забрать Маятник';
 }else{
  o.log='Прочесть рапорт';o.officer=s.helped?'Поговорить с Болтовым':'Освободить Болтова';
  if(s.carried){o.camp='Отнести Маятник к Шплинту';o.science='Передать Маятник учёным';if(s.helped)o.exit='Оставить Болтова на свободе';}
 }return o;
}
export function objective(s,clock){
 if(!s.met)return ['Шплинт ждёт у навеса автопарка.','splint'];
 if(s.chapter===0){if(!s.nut)return ['Забери Хитрую гайку у старой машины.','nut'];if(!s.gate)return ['Настрой аномалию: нажми действие, когда шкала поля окажется в зелёной зоне.','spring'];return ['Кордон выключен. Пройди под рамой в цех РМЗ.',[0,11.3]];}
 if(s.chapter===1){if(!s.read)return ['В диспетчерской прочти журнал о Маятнике.','desk'];if(!s.field)return ['Согласуй аномальный сигнал с Маятником в зелёной зоне шкалы.','dial'];if(!s.carried)return ['Забери Маятник у стойки Центуриона.','pendulum'];return ['Пройди в комнату связи и выбери, что делать дальше.',[0,-12.1]];}
 return ['Возвращение к Шплинту, наука или помощь Болтову. Выбор за тобой.','officer'];
}
export function act(s,id,clock){
 if(!Object.hasOwn(options(s,clock),id))return null;
 switch(id){
  case 'splint':s.met=true;return ['ШПЛИНТ','Всю Зону пытаются причесать. А она не расчёска. Забери гайку у машины: Трамплин откликается на неё.'];
  case 'observe':return ['ЦЕНТУРИОН-7','Ожидается отчёт о прохождении периметра. Несанкционированные кабаны не внесены в реестр.'];
  case 'nut':s.nut=true;return ['БЛОКНОТ','Хитрая гайка гудит в ладони. На дисплее детектора выделена зелёная фаза поля.'];
  case 'spring':if(!stable(clock))return ['ДЕТЕКТОР','Фазы не совпали. Поле спокойно, попробуй в зелёном секторе.'];
   s.gate=true;s.signal=clock+4;return ['ЦЕНТУРИОН-7','Поля изменили карту сектора. Кабаны покинули загон. Автоматы переходят в безопасный режим. Проход открыт.'];
  case 'desk':s.read=true;return ['ЖУРНАЛ РМЗ','Маятник отталкивает аномальные колебания. Если согласовать сигнал, Центурион потеряет связь с полем.'];
  case 'dial':if(!stable(clock))return ['ДЕТЕКТОР','Маятник ещё нестабилен. Поймай зелёную фазу.'];
   s.field=true;s.signal=clock+5;return ['ЦЕНТУРИОН-7','Аномальная связь потеряна. Цех отключается.'];
  case 'pendulum':s.carried=true;return ['БЛОКНОТ','Маятник теперь у тебя. Болтов зовёт из комнаты связи.'];
  case 'officer':s.helped=true;return ['БОЛТОВ','Сглупил. Думал, Зона работает по расписанию. Дальше сам. Спасибо.'];
  case 'log':return ['ЧЕРНОВИК РАПОРТА','Выполнено: 0. Найдено артефактов: неизвестно. Примечание: упростить форму рапорта.'];
  case 'camp':s.end='camp';break;
  case 'science':s.end='science';break;
  case 'exit':if(s.helped)s.end='mercy';break;
 }
 return null;
}
export function cross(s,from,to,clock){
 if(from>=12.5&&to<12.5&&s.chapter===0){if(!s.gate)return false;s.chapter=1;}
 if(from>=-10.5&&to<-10.5&&s.chapter===1){if(!s.carried)return false;s.chapter=2;}
 return true;
}
