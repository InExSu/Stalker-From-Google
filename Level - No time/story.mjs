// Distinct arcade state machine. All timing, hazards and fields are fictional.
export const PORTALS=[{distance:24,lane:-1},{distance:53,lane:1},{distance:83,lane:0}];
export const HAZARDS=[{distance:11,lane:0},{distance:18,lane:1},{distance:34,lane:-1},{distance:43,lane:0},{distance:63,lane:1},{distance:74,lane:-1}];
export const ADS=[{time:1,slot:0,text:'ПОДПИСКА НА ПОДПИСКУ'},{time:3,slot:2,text:'ОПТИМИЗАЦИЯ СНА 200%'},{time:5,slot:1,text:'СДАЁМ ВСЕЛЕННУЮ В АРЕНДУ'},{time:8,slot:0,text:'КРЕДИТ НА КРЕДИТ'},{time:11,slot:2,text:'ОЦЕНИТЕ ВЫЖИВАНИЕ'},{time:14,slot:1,text:'ЕЩЁ ОДНО СОГЛАШЕНИЕ'}];
export const conclusions={
 thread:{title:'Квартальный план выполнен',stamp:'ТАБЛИЦА / A1',text:'Болт и гайка совпали. Стены сложились, как лист бумаги. В ячейке A1 светится: «Зона закрыта. Всем спасибо, все свободны».',after:'Мир был строчкой в отчёте. Ты первым вышел за пределы листа.'},
 button:{title:'Муляж кнопки',stamp:'ИТОГ / ПРОВЕРКА БДИТЕЛЬНОСТИ',text:'Красная кнопка провалилась в табурет. Табло объявило, что это была проверка бдительности. Болтов снял фуражку и впервые засмеялся.',after:'На обратной стороне кнопки написано: «Сделано специально для тех, кто не боится». '},
 wait:{title:'Пауза, которой не было',stamp:'ИТОГ / ВРЕМЯ ВЫШЛО',text:'Три секунды прошли. Мир не свернулся. Все переглянулись и вышли из комнаты. Ты остался один с табуретом.',after:'Иногда лучший способ выключить счётчик — перестать считать.'}
};
export const fresh=(stage=0)=>({stage,distance:0,lane:0,portals:0,debt:0,boost:false,elapsed:0,ads:[null,null,null],nextAd:0,cleared:0,zeros:0,finalTime:3,end:'',fail:'',notice:'',missed:[]});
export function restore(p){if(!p||p.v!==1||!Number.isInteger(p.stage)||p.stage<0||p.stage>2)return null;return fresh(p.stage);}
export const checkpoint=s=>({v:1,stage:s.stage});
export const target=s=>s.stage===0?PORTALS[s.portals]:null;
export function enter(s,stage){Object.assign(s,fresh(stage));}
export function ready(s){const p=target(s);return !!p&&s.distance>=p.distance-3.1&&s.lane===p.lane;}
export function shift(s,dir){if(s.stage===0&&!s.fail&&!s.end)s.lane=Math.max(-1,Math.min(1,s.lane+Math.sign(dir)));}
export function portal(s){
 if(s.stage!==0||s.fail||!ready(s)){s.notice='Ковёр находится в другом пролёте.';return false;}
 s.portals++;s.debt=Math.max(0,s.debt-13);s.notice='Портал развернулся. Реальность сменилась.';
 if(s.portals===PORTALS.length)enter(s,1);
 return true;
}
export function dismiss(s,slot){if(s.stage!==1||s.fail||!s.ads[slot])return false;s.ads[slot]=null;s.cleared++;s.notice='Реклама закрыта.';if(s.cleared===ADS.length&&s.zeros===4)enter(s,2);return true;}
export function dial(s){if(s.stage!==1||s.fail)return false;s.zeros=Math.min(4,s.zeros+1);s.notice='Набор номера: '+'0'.repeat(s.zeros)+'·'.repeat(4-s.zeros);if(s.cleared===ADS.length&&s.zeros===4)enter(s,2);return true;}
export function decide(s,key){if(s.stage!==2||s.end||s.fail||s.finalTime<=0||!['thread','button'].includes(key))return false;s.end=key;return true;}
export function tick(s,dt){
 if(s.fail||s.end||dt<=0)return;
 s.elapsed+=dt;
 if(s.stage===0){
  const next=target(s),before=s.distance;
  s.distance=Math.min(next.distance+0.02,s.distance+(s.boost?8.7:5.7)*dt);
  for(const [i,h] of HAZARDS.entries())if(before<h.distance&&s.distance>=h.distance&&!s.missed.includes(i)&&s.lane===h.lane){s.missed.push(i);s.debt+=20;s.notice='Столкновение с отчётом. Болт догоняет.';}
  if(s.distance>=next.distance)s.debt+=dt*13;else s.debt=Math.max(0,s.debt-dt*1.35);
  if(s.boost)s.debt=Math.max(0,s.debt-dt*.3);
  if(s.debt>=100)s.fail='Болт внёс тебя в отчёт. Попробуй снова и заранее выбери полосу.';
 }else if(s.stage===1){
  while(s.nextAd<ADS.length&&s.elapsed>=ADS[s.nextAd].time){
   const a=ADS[s.nextAd];if(s.ads[a.slot])break;s.ads[a.slot]=a.text;s.nextAd++;
  }
  if(s.elapsed>=37)s.fail='Поезд заехал в тупик. Закрой рекламу и набери 0000 до конца отсчёта.';
 }else{
  s.finalTime=Math.max(0,s.finalTime-dt);if(s.finalTime===0&&!s.end)s.end='wait';
 }
}
