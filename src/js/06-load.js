function fail(e){
  if(e&&e.code==='invalid_argument'&&!S.writeChecked){S.canWrite=false}
  S.msg=e&&e.code==='quota_exceeded'?'Storage is full — delete some old sessions.':'Couldn’t save: '+(e&&e.message||'unknown error');
  render();
}
function applySnap(col,snap){
  const target=col==='sessions'?S.sessions:S.players, next={};
  snap.docs.forEach(d=>{const k=col+'/'+d.id;next[d.id]=pending[k]?target[d.id]:clone(d.data())});
  Object.keys(pending).forEach(k=>{const [c,id]=k.split('/');if(c===col&&target[id])next[id]=target[id]});
  if(col==='sessions')S.sessions=next; else S.players=next;
}

async function init(){
  render();
  const t=setTimeout(()=>{if(S.mode==='loading'){S.note='Still connecting to your saved data…';render()}},10000);
  try{db=window.claude?await claude.use('db'):null}catch(e){db=null}
  if(!db){clearTimeout(t);loadLocal();S.mode='local';
    if(cloud.on()&&cloud.signedIn){try{if(!localStorage.getItem('lonestar.linked'))localStorage.setItem('lonestar.linked',cloud.uid)}catch(e){}
      if(!cloud.profile)cloud.getProfile().then(p=>{if(!p&&cloud.signedIn){S.needProfile=true;S.gate={step:'profile'};render()}else cloudUI()}).catch(()=>{});
      if(!S.gate)S.gate=a2hOpen();
      cloud.soon(200)}
    render();return}
  try{const u=await claude.use('user');if(u&&typeof u.can==='function'){const c=await u.can('data.write');if(c===false)S.canWrite=false;if(c!==null)S.writeChecked=true}}catch(e){}
  const got={players:false,sessions:false};
  const onErr=e=>{clearTimeout(t);S.mode='ready';S.msg='Data connection lost ('+(e&&e.code||'error')+'). Reload to reconnect.';render()};
  db.doc('config/games').onSnapshot(d=>{if(!pending['config/games']){S.games=d.exists?clone(d.data()):null;softRender()}},()=>{});
  db.collection('payouts').onSnapshot(q=>{const n={};q.docs.forEach(d=>{n[d.id]=pending['payouts/'+d.id]?S.payouts[d.id]:clone(d.data())});S.payouts=n;softRender()},()=>{});
  ['players','sessions'].forEach(col=>{
    db.collection(col).onSnapshot(snap=>{
      applySnap(col,snap);
      if(!snap.metadata.fromCache)got[col]=true;
      if(got.players&&got.sessions){clearTimeout(t);S.note=null}
      if(S.mode==='loading')S.mode='ready';
      softRender();
    },onErr);
  });
}
function softRender(){
  const a=document.activeElement;
  if(a&&$('#app').contains(a)&&/INPUT|SELECT/.test(a.tagName)){deferRender=true;refreshNumbers();return}
  render();
}
document.addEventListener('focusout',()=>setTimeout(()=>{if(deferRender){const a=document.activeElement;if(!(a&&/INPUT|SELECT/.test(a.tagName))){deferRender=false;render()}}},350));

