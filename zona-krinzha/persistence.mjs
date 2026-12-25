// A versioned, page-local snapshot of one storage slot. Legacy is read at
// most once on an empty current slot; only the current key can be written.
// This also prevents blur/pagehide from a previously opened old version
// from taking back ownership after a migration or a new game.
export function openVersionedSlot({storage,currentKey,legacyKey,normalize,empty=null}){
 let value=empty, issue='', writeFailed=false, unreadableCurrent=false, source='empty';
 const inspect=key=>{
  let raw;
  try{raw=storage.getItem(key);}catch{return {kind:'blocked'};}
  if(raw===null)return {kind:'missing'};
  try{const clean=normalize(JSON.parse(raw));return clean===null?{kind:'invalid'}:{kind:'valid',value:clean};}catch{return {kind:'invalid'};}
 };
 const write=record=>{try{storage.setItem(currentKey,JSON.stringify(record));return true;}catch{return false;}};
 function adoptCurrent(current){
  if(current.kind==='valid'){value=current.value;source='current';return true;}
  if(current.kind==='invalid'||current.kind==='blocked'){
   value=empty;source='unreadable';unreadableCurrent=true;issue=current.kind==='invalid'?'current-invalid':'current-blocked';return true;
  }
  return false;
 }
 const current=inspect(currentKey);
 if(!adoptCurrent(current)){
  const old=inspect(legacyKey);
  if(old.kind==='valid'){
   // Recheck the new key before copying in case another new-version tab
   // has initialized it; never automatically overwrite a present record.
   const recheck=inspect(currentKey);
   if(!adoptCurrent(recheck)){
    value=old.value;source='legacy';
    if(write(value)){source='migrated';}else{writeFailed=true;issue='write-failed';}
   }
  }else if(old.kind!=='missing')issue=old.kind==='invalid'?'legacy-invalid':'legacy-blocked';
 }
 return {
  get value(){return value;},get issue(){return issue;},get writeFailed(){return writeFailed;},get unreadableCurrent(){return unreadableCurrent;},get source(){return source;},
  // Only an explicitly started new run may replace an unreadable current
  // save. The archive has no reset control; keep unreadable archive bytes.
  commit(record,{replaceUnreadable=false}={}){
   const clean=normalize(record);if(clean===null)return false;
   value=clean;
   if(unreadableCurrent&&!replaceUnreadable){writeFailed=true;return false;}
   if(!write(value)){writeFailed=true;issue='write-failed';return false;}
   writeFailed=false;unreadableCurrent=false;issue='';source='current';return true;
  }
 };
}
