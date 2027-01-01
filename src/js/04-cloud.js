/* ---------- cloud: accounts (email code) + sync to Supabase. Local-first: the phone copy is always written first. ---------- */
const CLOUD_CFG=window.LONESTAR_CLOUD||{url:'https://rwpxwudwmfqnmlhkaoav.supabase.co',key:'sb_publishable_MwQyLkReoxJxlne1-KPCVg_-WbrS_yU'};
function gateSync(){const r=$('#gate-root'),showing=!!(r&&r.innerHTML);if(needGate()!==showing)renderGate()}
function cloudUI(){if(S.expMenu)renderHeader();const ln=$('.ac-sync span');if(ln){ln.textContent=syncLine();ln.className=cloud.st.state==='error'?'neg':''}if(typeof needGate==='function'&&S.mode==='local'){if(cloud.on()&&!cloud.signedIn&&!S.gate)S.gate={step:'welcome',note:'You were signed out. Sign in again to keep syncing.'};gateSync();moveHome()}}
const cloud=(()=>{
  const AK='lonestar.auth',OK='lonestar.outbox',PK='lonestar.pulled';
  const on=()=>!!(CLOUD_CFG.url&&CLOUD_CFG.key)&&!window.claude&&!window.PREVIEW_SEED;
  const rd=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch(e){return d}};
  const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  let auth=rd(AK,null), outbox=rd(OK,{}), timer=null, busy=false, again=false;
  const st={state:auth?'idle':'out',last:rd(PK,{}).at||0,err:''};
  const H=(extra={})=>({apikey:CLOUD_CFG.key,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth.access_token}:{}),...extra});
  /* a request that gets stuck (weak signal) gives up after 30 seconds, so the next try can go through */
  async function api(path,opt={}){
    const ac=new AbortController(),lim=setTimeout(()=>ac.abort(),window.LONESTAR_LIMIT||3e4);let r,t;
    try{r=await fetch(CLOUD_CFG.url.replace(/\/$/,'')+path,{...opt,headers:H(opt.headers||{}),signal:ac.signal});t=await r.text()}
    catch(e){if(ac.signal.aborted)throw new Error('the connection is slow. Trying again soon.');throw e}finally{clearTimeout(lim)}
    let j=null;try{j=t?JSON.parse(t):null}catch(e){}
    if(!r.ok){const e=new Error((j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status));e.status=r.status;e.code=(j&&(j.error_code||(typeof j.code==='string'?j.code:'')))||'';throw e}
    return j;
  }
  const jwtSub=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub||''}catch(e){return ''}};
  function setAuth(a){auth=a?{access_token:a.access_token,refresh_token:a.refresh_token,exp:Date.now()+((a.expires_in||3600)-60)*1000,email:a.user?.email||auth?.email||'',username:a.user?.user_metadata?.username??auth?.username??'',uid:a.user?.id||auth?.uid||jwtSub(a.access_token)}:null;if(auth)wr(AK,auth);else{try{localStorage.removeItem(AK)}catch(e){}}}
  async function fresh(){
    if(!auth)return false;
    if(Date.now()<auth.exp)return true;
    try{const a=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:auth.refresh_token})});setAuth(a);return true}
    catch(e){if(e.status===400||e.status===401){setAuth(null);st.state='out';st.err='Signed out — please sign in again.';cloudUI()}throw e}
  }
  const docOf=(col,id)=>col==='sessions'?S.sessions[id]:col==='players'?S.players[id]:col==='payouts'?(S.payouts||{})[id]:(id==='games'?S.games:null);
  function mark(col,id,deleted){
    if(!on())return;
    const o=docOf(col,id); if(o&&!deleted)o._u=Date.now();
    outbox[col+'/'+id]={col,id,deleted:!!deleted,t:Date.now()};wr(OK,outbox);persistLocal();
    if(auth){soon(1500);cloudUI()}
  }
  function markAll(){
    Object.keys(S.players).forEach(id=>outbox['players/'+id]={col:'players',id,deleted:false,t:Date.now()});
    Object.keys(S.sessions).forEach(id=>outbox['sessions/'+id]={col:'sessions',id,deleted:false,t:Date.now()});
    Object.keys(S.payouts||{}).forEach(id=>outbox['payouts/'+id]={col:'payouts',id,deleted:false,t:Date.now()});
    if(S.games)outbox['config/games']={col:'config',id:'games',deleted:false,t:Date.now()};
    wr(OK,outbox);
  }
  function soon(ms){clearTimeout(timer);timer=setTimeout(sync,ms)}
  async function sync(){
    if(!on()||!auth)return;
    if(busy){again=true;return}
    busy=true;st.state='syncing';cloudUI();
    try{
      await fresh(); if(!auth)return;
      if(Date.now()-planAt>3e5){askPlan();deletion().then(t=>{if(t&&auth&&(!S.gate||S.gate.step==='a2h')){S.gate={step:'back',at:t};renderGate()}}).catch(()=>{})}
      // push
      const keys=Object.keys(outbox), snap=keys.map(k=>outbox[k].t);
      if(keys.length){
        const rows=keys.map(k=>{const b=outbox[k],o=docOf(b.col,b.id);const del=b.deleted||!o;
          return {col:b.col,id:b.id,data:del?{}:o,deleted:del,updated_at:new Date((o&&o._u)||b.t).toISOString()}});
        for(let i=0;i<rows.length;i+=200)
          await api('/rest/v1/docs?on_conflict=user_id,col,id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows.slice(i,i+200))});
        keys.forEach((k,i)=>{if(outbox[k]&&outbox[k].t===snap[i])delete outbox[k]});wr(OK,outbox);
      }
      // pull (with a 10-minute overlap so clock differences between phones can't hide a change)
      const since=rd(PK,{}).srv||0, from=new Date(Math.max(0,since-6e5)).toISOString();
      const list=await api(`/rest/v1/docs?select=col,id,data,deleted,updated_at&updated_at=gt.${encodeURIComponent(from)}&order=updated_at.asc&limit=5000`,{method:'GET'})||[];
      let changed=false, maxT=since;
      list.forEach(r=>{
        const t=Date.parse(r.updated_at)||0; maxT=Math.max(maxT,t);
        if(outbox[r.col+'/'+r.id])return; // local edit waiting to go up wins
        const cur=docOf(r.col,r.id), curT=(cur&&cur._u)||0;
        if(t<=curT)return;
        if(r.deleted){if(cur){if(r.col==='sessions')delete S.sessions[r.id];else if(r.col==='players')delete S.players[r.id];else if(r.col==='payouts')delete S.payouts[r.id];changed=true}return}
        const d={...r.data,_u:t};
        if(r.col==='sessions')S.sessions[r.id]=d;else if(r.col==='players')S.players[r.id]=d;else if(r.col==='payouts')(S.payouts=S.payouts||{})[r.id]=d;else if(r.id==='games')S.games=d;
        changed=true;
      });
      wr(PK,{srv:maxT,at:Date.now()});st.last=Date.now();
      if(changed){persistLocal();render()}
      st.state='idle';st.err='';
    }catch(e){st.state='error';st.err=navigator.onLine===false?'Offline — will sync when you’re back online.':/storage_full/.test(e.message)?'Your account is full, so new changes are only on this phone. Use Send a suggestion to tell us.':'Sync problem: '+e.message}
    finally{busy=false;cloudUI();if(again){again=false;soon(800)}}
  }
  /* this account's Premium plan, worked out by the database: asked on opening, on coming back to the screen, and every 5 minutes.
     The answer is kept on the phone, so with no internet (or if asking fails) the last one still counts */
  const PLK='lonestar.plan';let planAt=0;
  async function askPlan(){
    const me=auth.uid;planAt=Date.now();
    try{const r=await api('/rest/v1/rpc/my_premium',{method:'POST',body:'{}'});if(!auth||auth.uid!==me)return;
      if(r&&r.mode){wr(PLK,{uid:me,mode:r.mode,plan:r.plan,ends:Date.parse(r.ends)||0,gift:!!r.gift,sub:r.sub?{plan:r.sub.plan,renews:Date.parse(r.sub.renews)||0,cancels:!!r.sub.cancels,due:!!r.sub.due}:null});premLoad(true)}}
    catch(e){planAt=0}
  }
  async function syncNow(){planAt=0;clearTimeout(timer);for(let i=0;i<40&&busy;i++)await new Promise(r=>setTimeout(r,250));await sync();return st.state==='idle'}
  function begin(a,email){planAt=0;setAuth({...a,user:a.user||{email}});st.state='idle';st.err='';try{localStorage.removeItem(PK)}catch(e){}return auth.uid}
  async function signIn(email,password){const a=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})});return begin(a,email)}
  /* returns 'code' when a confirmation code was emailed, 'in' if signed straight in, 'exists' if the email already has an account */
  async function signUp(email,password){const a=await api('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password})});
    if(a&&a.access_token){begin(a,email);return 'in'}
    const u=(a&&a.user)||a;if(u&&Array.isArray(u.identities)&&!u.identities.length)return 'exists';return 'code'}
  async function resendSignup(email){await api('/auth/v1/resend',{method:'POST',body:JSON.stringify({type:'signup',email})})}
  async function recover(email){await api('/auth/v1/recover',{method:'POST',body:JSON.stringify({email})})}
  async function setPassword(password){await fresh();await api('/auth/v1/user',{method:'PUT',body:JSON.stringify({password})})}
  async function verify(email,token,type='email'){
    const a=await api('/auth/v1/verify',{method:'POST',body:JSON.stringify({type,email,token})});planAt=0;
    setAuth({...a,user:a.user||{email}});st.state='idle';st.err='';
    try{localStorage.removeItem(PK)}catch(e){}
    return auth.uid;
  }
  /* profile: display name, photo and colour, one row per account */
  const PFK='lonestar.profile';
  let profile=rd(PFK,null);
  async function getProfile(){await fresh();const r=await api(`/rest/v1/profiles?select=display_name,avatar,color&id=eq.${encodeURIComponent(auth.uid||jwtSub(auth.access_token))}`,{method:'GET'});profile=(r&&r[0])||null;wr(PFK,profile);return profile}
  async function saveProfile(p){await fresh();const row={id:auth.uid||jwtSub(auth.access_token),display_name:p.display_name,avatar:p.avatar||null,color:p.color||null,updated_at:new Date().toISOString()};
    await api('/rest/v1/profiles?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(row)});profile={display_name:row.display_name,avatar:row.avatar,color:row.color};wr(PFK,profile);cloudUI()}
  async function suggest(message){await fresh();await api('/rest/v1/rpc/send_suggestion',{method:'POST',body:JSON.stringify({message,version:BUILD})})}
  /* payments: the billing function talks to Stripe and answers with a page to open. Errors come back as short codes in e.message */
  async function billing(action,extra){await fresh();return api('/functions/v1/billing',{method:'POST',body:JSON.stringify({action,...extra})})}
  async function planNow(){planAt=0;await fresh();if(auth)await askPlan()}
  /* deleting signs out every device and starts 14 days in which signing in again can undo it; then the database removes everything.
     A paid plan is set not to renew first, so nobody is charged for an account that's going. Returns the date it goes (0 if unknown) */
  async function deleteAccount(){await fresh();const del=()=>api('/rest/v1/rpc/delete_my_account',{method:'POST',body:'{}'});
    let w;try{w=await del()}catch(e){if(!/has_subscription/.test(e.message))throw e;await billing('stop');w=await del()}return Date.parse(w)||0}
  /* when this account will be deleted, or 0 */
  async function deletion(){await fresh();return Date.parse(await api('/rest/v1/rpc/my_deletion',{method:'POST',body:'{}'}))||0}
  async function keepAccount(){await fresh();await api('/rest/v1/rpc/keep_my_account',{method:'POST',body:'{}'})}
  /* forget everything this phone knows about the account: used on sign-out and account deletion */
  function forget(){outbox={};wr(OK,outbox);try{localStorage.removeItem(PK);localStorage.removeItem(PFK);localStorage.removeItem('lonestar.linked');localStorage.removeItem(PLK)}catch(e){}profile=null;st.last=0;planAt=0;premLoad()}
  async function setUsername(name){
    await fresh();
    const u=await api('/auth/v1/user',{method:'PUT',body:JSON.stringify({data:{username:name}})});
    auth.username=u?.user_metadata?.username??name;wr(AK,auth);cloudUI();
  }
  function signOut(){
    const a=auth;setAuth(null);st.state='out';
    if(a)fetch(CLOUD_CFG.url.replace(/\/$/,'')+'/auth/v1/logout',{method:'POST',headers:{apikey:CLOUD_CFG.key,Authorization:'Bearer '+a.access_token}}).catch(()=>{});
    cloudUI();
  }
  if(on()){
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auth){planAt=0;soon(300)}});
    window.addEventListener('online',()=>{if(auth){planAt=0;soon(300)}});
    setInterval(()=>{if(!document.hidden&&auth)sync()},60000);
  }
  if(auth&&!auth.uid){auth.uid=jwtSub(auth.access_token);wr(AK,auth)}
  return {on,mark,markAll,sync,syncNow,soon,verify,signIn,signUp,resendSignup,recover,setPassword,signOut,setUsername,getProfile,saveProfile,suggest,billing,planNow,deleteAccount,deletion,keepAccount,forget,get plan(){const p=rd(PLK,null);return p&&auth&&p.uid===auth.uid?p:null},get profile(){return profile},get uid(){return auth?.uid||''},get username(){return auth?.username||''},get email(){return auth?.email||''},get signedIn(){return !!auth},st,get queued(){return Object.keys(outbox).length}};
})();
function persistLocal(){
  try{localStorage.setItem(LS_KEY,JSON.stringify({v:1,players:S.players,sessions:S.sessions,games:S.games||null,payouts:S.payouts||{}}));S.localOK=true}
  catch(e){S.localOK=false}
}
function loadLocal(){
  try{const d=JSON.parse(localStorage.getItem(LS_KEY)||'null');
    if(d){S.players=d.players||{};S.sessions=d.sessions||{};S.games=d.games||null;S.payouts=d.payouts||{}}
    localStorage.setItem(LS_KEY+'.probe','1');localStorage.removeItem(LS_KEY+'.probe');S.localOK=true}
  catch(e){S.localOK=false}
}
