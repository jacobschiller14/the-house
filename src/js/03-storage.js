/* ---------- storage (claude db, or in-memory preview) ---------- */
const pending={},timers={},chains={};
/* save anything still waiting the moment the app is closed or sent to the background */
function flushAll(){Object.keys(pending).forEach(k=>{clearTimeout(timers[k]);try{flush(k)}catch(e){}})}
window.addEventListener('pagehide',flushAll);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushAll()});
function save(col,obj,delay=450){
  const key=col+'/'+obj.id;
  pending[key]={col,obj:clone(obj)};
  clearTimeout(timers[key]);
  timers[key]=setTimeout(()=>flush(key),delay);
}
function flush(key){
  const p=pending[key]; if(!p)return;
  if(!db){delete pending[key];persistLocal();cloud.mark(p.col,p.obj.id);return}
  chains[key]=(chains[key]||Promise.resolve()).then(()=>db.collection(p.col).doc(p.obj.id).set(p.obj))
    .then(()=>{if(pending[key]===p)delete pending[key]})
    .catch(e=>{delete pending[key];fail(e)});
}
function remove(col,id){
  const key=col+'/'+id; clearTimeout(timers[key]); delete pending[key];
  if(col==='sessions')delete S.sessions[id]; else if(col==='payouts')delete S.payouts[id]; else delete S.players[id];
  if(db)(chains[key]||Promise.resolve()).then(()=>db.collection(col).doc(id).delete()).catch(fail);
  else{persistLocal();cloud.mark(col,id,true)}
}

const LS_KEY='thehouse.v1';

