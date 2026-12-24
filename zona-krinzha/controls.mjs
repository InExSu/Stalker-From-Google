// Positional game commands: layout changes affect e.key, but never e.code.
const physical = Object.freeze({KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e',KeyG:'g',KeyM:'m'});
// For older/synthetic events with no physical code, support EN and common RU keys.
const fallback = Object.freeze({'ц':'w','ф':'a','ы':'s','в':'d','у':'e','п':'g','ь':'m'});
export function gameKey(e){
 const code=typeof e?.code==='string'?e.code:'';
 const key=typeof e?.key==='string'?e.key.toLowerCase():'';
 if(Object.hasOwn(physical,code))return physical[code];
 if(!code||code==='Unidentified')return Object.hasOwn(fallback,key)?fallback[key]:key;
 // A different physical letter must not accidentally activate a mapped command.
 if(/^Key[A-Z]$/.test(code))return '';
 return key;
}
