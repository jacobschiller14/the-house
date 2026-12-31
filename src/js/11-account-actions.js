function afterSessionSaved(){
  if(!cloud.on())return;
  if(cloud.signedIn){S.bkMsg='Session saved. Syncing…';setTimeout(async()=>{const ok=await cloud.syncNow();S.bkMsg=ok?'Session saved and synced to your account.':'Session saved on this phone. It’ll sync when you’re back online.';softRender()},80);return}
  let last=0;try{last=+localStorage.getItem('lonestar.nudge')||0}catch(e){}
  if(Date.now()-last>864e5){S.bkMsg='Session saved on this phone. Sign in from the ⋯ menu to back it up online.';try{localStorage.setItem('lonestar.nudge',Date.now())}catch(e){}}
}
/* after an import, say so only once it has really reached the account */
function afterImport(msg){
  if(!cloud.on()||!cloud.signedIn)return;
  S.bkMsg=msg+' Syncing…';render();
  setTimeout(async()=>{const ok=await cloud.syncNow()&&!cloud.queued;S.bkMsg=msg+(ok?' Synced to your account.':' Saved on this phone, but not synced yet. Keep the app open with a good connection.');softRender()},80);
}
async function acctSavePw(){
  const a=S.acct,pw=$('#ac-pw')?.value||'';a.p.display_name=$('#pf-name')?.value??a.p.display_name;a.name=$('#acct-name')?.value??a.name;
  if(pw.length<8){a.pwErr='Use at least 8 characters for your password.';renderAcct();return}
  a.pwBusy=true;a.pwErr='';renderAcct();
  try{await cloud.setPassword(pw);a.pwBusy=false;a.pwOpen=false;a.pwDone=true;renderAcct()}
  catch(e){a.pwBusy=false;a.pwErr=pwMsg(e);renderAcct()}
}
async function acctDelete(){
  const a=S.acct;a.busy=true;a.err='';renderAcct();
  try{await cloud.syncNow();/* so nothing is missing if they come back */const at=await cloud.deleteAccount();cloud.signOut();wipeLocal();S.acct=null;renderAcct();S.gate={step:'welcome',err:'',note:goneNote(at)};renderGate();render()}
  catch(e){a.busy=false;a.err=navigator.onLine===false?'You’re offline. Connect to delete your account.':'Couldn’t delete it: '+e.message;renderAcct()}
}
async function acctSaveAll(){
  const a=S.acct;a.p.display_name=($('#pf-name')?.value||'').trim().replace(/\s+/g,' ');const un=($('#acct-name')?.value||'').trim().replace(/^@/,'');a.name=un;
  if(!a.p.display_name){a.err='Add your name.';renderAcct();return}
  if(un&&!/^[A-Za-z0-9._]{3,20}$/.test(un)){a.err='Usernames are 3–20 letters, numbers, dots or underscores.';renderAcct();return}
  a.busy=true;a.err='';renderAcct();
  try{await cloud.saveProfile(a.p);if(un!==(cloud.username||''))await cloud.setUsername(un);a.busy=false;a.saved=true;a.dirty=false;renderAcct();renderHeader()}
  catch(e){a.busy=false;a.err=navigator.onLine===false?'You’re offline. Connect to save.':'Couldn’t save: '+e.message;renderAcct()}
}
