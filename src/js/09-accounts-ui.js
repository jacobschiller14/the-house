function ago(t){if(!t)return 'not yet';const s=(Date.now()-t)/1000;return s<45?'just now':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' hr ago':dfmt(t)}
/* ---- accounts: required sign-in, profile, account page ---- */
const AV_COLORS=['#f0a35f','#6fcf97','#5fb4f0','#c38cf0','#f06a8f','#e8d35f'];
const initials=n=>String(n||'').trim().split(/\s+/).map(w=>w[0]||'').slice(0,2).join('').toUpperCase()||'?';
function avatarHTML(p,size){p=p||{};const c=p.color||AV_COLORS[0];
  return p.avatar?`<span class="uav" style="width:${size}px;height:${size}px;background-image:url('${p.avatar}')"></span>`
    :`<span class="uav" style="width:${size}px;height:${size}px;background:${c}22;color:${c};box-shadow:inset 0 0 0 1.5px ${c}88;font-size:${Math.round(size*.36)}px">${esc(initials(p.display_name||cloud.username||cloud.email))}</span>`}
const localCount=()=>Object.keys(S.sessions).length;
function wipeLocal(){S.sessions={};S.players={};S.games=null;cloud.forget();persistLocal()}
function needGate(){return cloud.on()&&S.mode==='local'&&(!cloud.signedIn||!!S.needProfile||!!S.gate)}
async function photoToData(file){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    const z=160,c=document.createElement('canvas');c.width=c.height=z;const g=c.getContext('2d'),m=Math.min(img.width,img.height);
    g.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,z,z);return c.toDataURL('image/jpeg',.82)}
  finally{URL.revokeObjectURL(url)}
}
const IC_PFP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
function profileForm(p,ctx){
  if(ctx==='acct'){const a=S.acct,open=!!a.pick;
    return `<div class="pf-av"><button class="pf-pic" data-act="pf-edit" aria-label="Edit profile picture" aria-expanded="${open}">${avatarHTML({...p,display_name:p.display_name||'?'},92)}<span class="pf-cam pf-pen">${IC_PFP}</span></button>
      ${open?`<div class="pf-pick" role="group" aria-label="Edit profile picture"><b>Profile picture</b>
        <label class="btn wide pf-photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>${p.avatar?'Choose a different photo':'Choose a photo'}<input type="file" accept="image/*" id="pf-file" data-ctx="acct" hidden></label>
        <div class="pf-or">or use a colour</div>
        <div class="pf-cols">${AV_COLORS.map(c=>`<button class="pf-col ${!p.avatar&&(p.color||AV_COLORS[0])===c?'on':''}" style="background:${c}" data-act="pf-color" data-c="${c}" data-ctx="acct" aria-label="Colour ${c}"></button>`).join('')}</div>
        <button class="tlink" data-act="pf-edit">Done</button></div>`:''}</div>
    <label class="pf-lab">Your name<input id="pf-name" maxlength="40" autocomplete="name" placeholder="Alex" value="${esc(p.display_name||'')}"></label>`}
  return `<div class="pf-av"><label class="pf-pic" aria-label="Choose a photo">${avatarHTML({...p,display_name:p.display_name||'?'},92)}<span class="pf-cam"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></span><input type="file" accept="image/*" id="pf-file" data-ctx="${ctx}" hidden></label>
    <div class="pf-cols">${AV_COLORS.map(c=>`<button class="pf-col ${!p.avatar&&(p.color||AV_COLORS[0])===c?'on':''}" style="background:${c}" data-act="pf-color" data-c="${c}" data-ctx="${ctx}" aria-label="Colour ${c}"></button>`).join('')}</div>
    ${p.avatar?`<button class="tlink" data-act="pf-nophoto" data-ctx="${ctx}">Remove photo</button>`:''}</div>
    <label class="pf-lab">Your name<input id="pf-name" maxlength="40" autocomplete="name" placeholder="Alex" value="${esc(p.display_name||'')}"></label>`;
}
function pwField(id,auto,label,val){return `<label class="pf-lab">${label}<span class="pwbox"><input id="${id}" name="password" type="password" autocomplete="${auto}" autocapitalize="none" spellcheck="false" minlength="${auto==='new-password'?8:1}" value="${esc(val||'')}"><button type="button" class="pw-eye" data-act="pw-eye" aria-label="Show password">Show</button></span></label>`}
const pwMsg=e=>e.code==='weak_password'?'Use at least 8 characters for your password.':e.code==='same_password'?'That’s already your password. Pick a different one.':navigator.onLine===false?'You’re offline. Connect to the internet and try again.':e.message;
function renderGate(){
  let root=$('#gate-root');
  if(!root){root=document.createElement('div');root.id='gate-root';document.body.appendChild(root)}
  if(!needGate()){if(root.innerHTML){root.innerHTML='';document.body.classList.remove('gated')}return}
  const g=S.gate||(S.gate={step:cloud.signedIn?'profile':tourFirst()?'tour':'welcome'});
  if(g.step==='profile'&&!g.p)g.p={display_name:cloud.profile?.display_name||cloud.username||'',color:AV_COLORS[0]};
  document.body.classList.add('gated');
  const logo=`<svg class="g-logo" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--accent)" stroke-width="7"/><circle cx="50" cy="50" r="34" fill="none" stroke="var(--accent)" stroke-width="3" stroke-dasharray="6 7"/><mask id="g-moon"><rect width="100" height="100" fill="#fff"/><circle cx="57" cy="45" r="13" fill="#000"/></mask><circle cx="50" cy="50" r="15.5" fill="var(--accent)" mask="url(#g-moon)"/></svg>`;
  let body='';
  const em=(auto)=>`<label class="pf-lab">Email<input id="g-email" name="email" type="email" inputmode="email" autocomplete="${auto||'username'}" autocapitalize="none" spellcheck="false" placeholder="you@email.com" value="${esc(g.email||'')}"></label>`;
  const err=`<div class="err" id="g-err" role="alert">${esc(g.err||'')}</div>`;
  const go=(act,label,busy)=>`<button type="submit" class="gf-go" data-act="${act}" ${g.busy?'disabled':''}>${g.busy?busy:label}</button>`;
  if(g.step==='moved')body=movedHTML();
  else if(g.step==='a2h')body=a2hHTML(g);
  else if(g.step==='tour')body=tourHTML(g.i||0,g.after);
  else if(g.step==='welcome')body=`${logo}<h1>Lunaliti</h1><p class="g-tag">Every night at the table, tracked.</p>${g.note?`<div class="banner" style="margin:0 0 14px">${esc(g.note)}</div>`:''}
    <form class="g-form" autocomplete="on">${em()}${pwField('g-pw','current-password','Password',g.pwKeep)}${err}${go('g-signin','Sign in','Signing in…')}</form>
    <button class="tlink g-alt" data-act="g-forgot">Forgot password?</button>
    <div class="g-or"><span>New to Lunaliti?</span></div>
    <button class="btn wide g-new" data-act="g-to-signup">Create an account</button>${LEGAL}`;
  else if(g.step==='signup')body=`<button class="g-backx" data-act="g-back" aria-label="Back">‹ Back</button><h2>Create your account</h2><p class="g-tag">We’ll email you an 8-digit code to confirm it’s you.</p>
    <form class="g-form" autocomplete="on">${em()}${pwField('g-pw','new-password','Password (8+ characters)',g.pwKeep)}${err}${go('g-signup','Create account','Creating…')}</form>
    <p class="g-fine g-agree">By creating an account, you agree to the ${legalA('terms','Terms')} and ${legalA('privacy','Privacy Policy')}, and confirm you’re 18 or older.</p>`;
  else if(g.step==='forgot')body=`<button class="g-backx" data-act="g-back" aria-label="Back">‹ Back</button><h2>Reset your password</h2><p class="g-tag">Enter your email and we’ll send you an 8-digit code.</p>
    <form class="g-form" autocomplete="on">${em()}${err}${go('g-recover','Send code','Sending…')}</form>`;
  else if(g.step==='code')body=`<button class="g-backx" data-act="g-back" aria-label="Back">‹ Back</button><h2>Check your email</h2><p class="g-tag">Enter the 8-digit code we sent to <b>${esc(g.email)}</b>. Check spam if it isn’t there in a minute.</p>${g.note?`<div class="banner" style="margin:0 0 14px">${esc(g.note)}</div>`:''}
    <form class="g-form"><input id="g-code" class="acct-code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="12345678" aria-label="8-digit code" value="${esc(g.code||'')}">${err}${go('g-verify',g.mode==='recovery'?'Continue':'Confirm account','Checking…')}</form>
    <button class="tlink g-alt" data-act="g-resend" ${g.busy?'disabled':''}>Send a new code</button>`;
  else if(g.step==='newpw')body=`<h2>Choose a new password</h2><p class="g-tag">At least 8 characters. You’ll use it with <b>${esc(g.email)}</b> to sign in.</p>
    <form class="g-form" autocomplete="on"><input type="email" name="email" autocomplete="username" value="${esc(g.email||'')}" hidden>${pwField('g-pw','new-password','New password',g.pwKeep)}${err}${go('g-newpw','Save password','Saving…')}</form>`;
  else if(g.step==='back')body=`<h2>Welcome back</h2><p class="g-tag">You asked us to delete this account. Everything in it will be gone for good on <b>${goneOn(g.at)}</b>.</p>${err}
    <button class="gf-go" data-act="g-recoveracct" ${g.busy?'disabled':''}>${g.busy?'Recovering…':'Recover my account'}</button>
    <button class="btn wide g-new" style="margin-top:12px" data-act="g-stayout" ${g.busy?'disabled':''}>Sign out and let it be deleted</button>`;
  else if(g.step==='import'){const n=localCount();body=`<h2>Sessions on this phone</h2><p class="g-tag">This phone already has <b>${n} session${n===1?'':'s'}</b> that aren’t in your account. What should we do with them?</p>
    <button class="gf-go" data-act="g-keep" ${g.busy?'disabled':''}>${g.busy?'Adding…':`Add them to my account`}</button>
    <button class="btn g-fresh ${g.confirm?'danger':''}" data-act="g-fresh" ${g.busy?'disabled':''}>${g.confirm?'Tap again: remove them from this phone':'Start fresh'}</button>
    <p class="g-fine">Start fresh removes them from this phone only. Anything already in your account stays.</p>`}
  else if(g.step==='profile')body=`<h2>Set up your profile</h2><p class="g-tag">Add your name and a photo. You can change these anytime.</p>
    ${profileForm(g.p,'gate')}<div class="err" id="g-err">${esc(g.err||'')}</div>
    <button class="gf-go" data-act="g-profile" ${g.busy?'disabled':''}>${g.busy?'Saving…':'Start using Lunaliti'}</button>`;
  /* the sky behind it stays put; only the page inside is redrawn */
  if(!root.querySelector('.gate'))root.innerHTML='<div class="gate" role="dialog" aria-modal="true" aria-label="Sign in to Lunaliti"><div class="g-sky" aria-hidden="true"><i class="g-moon2"></i></div><div class="g-in"></div></div>';
  const gt=root.querySelector('.gate');gt.setAttribute('aria-label',g.step==='a2h'?'Add to Home Screen':'Sign in to Lunaliti');const key=g.step+(g.i||0);gt.classList.toggle('tour',g.step==='tour');
  const gi=root.querySelector('.g-in');gi.innerHTML=body;if(gt.dataset.k!==key){gt.dataset.k=key;gt.scrollTop=0;gi.classList.remove('in');void gi.offsetWidth;gi.classList.add('in')}
  const f=root.querySelector('#g-code')||(g.step==='newpw'?root.querySelector('#g-pw'):null)||(['signup','forgot'].includes(g.step)&&!g.email?root.querySelector('#g-email'):null);if(f&&!g.busy)setTimeout(()=>f.focus(),80);
}
const goneOn=t=>dfmt(t,{month:'long',day:'numeric',year:'numeric'});
const goneNote=t=>t?`Your account will be deleted on ${goneOn(t)}. Sign in before then if you want it back.`:'Your account will be deleted in 14 days. Sign in before then if you want it back.';
function goHome(){S.bd=null;S.editing=null;S.past=false;S.roleMenu=false;S.expMenu=false;S.acct=null;
  if((location.hash||'#session')!=='#session'){try{history.replaceState(null,'','#session')}catch(e){location.hash='#session'}}window.scrollTo(0,0)}
async function gateAfterSignIn(){
  const g=S.gate;
  /* an account waiting to be deleted: offer it back before anything else. If the question can't be asked now, the next sync asks it */
  const at=await cloud.deletion().catch(()=>0);if(at){Object.assign(g,{step:'back',at,busy:false,err:''});renderGate();return}
  const n=localCount(), linked=(()=>{try{return localStorage.getItem('lonestar.linked')}catch(e){return null}})();
  if(n&&linked!==cloud.uid){g.step='import';g.busy=false;g.err='';renderGate();return}
  await gateFinish();
}
async function gateFinish(){
  const g=S.gate;try{localStorage.setItem('lonestar.linked',cloud.uid)}catch(e){}
  g.busy=true;renderGate();
  await cloud.syncNow().catch(()=>{});
  let p=null,ok=true;try{p=await cloud.getProfile()}catch(e){ok=false}
  g.busy=false;
  if(ok&&!p){S.needProfile=true;g.step='profile';g.p={display_name:cloud.username||'',color:AV_COLORS[0]};renderGate();return}
  enterApp();
}
async function gateHandle(act,b){
  const g=S.gate;if(!g)return;
  const rv=()=>{g.email=(($('#g-email')?.value)??g.email??'').trim();g.pwKeep=$('#g-pw')?.value??g.pwKeep};
  const off=()=>navigator.onLine===false?'You’re offline. Connect to the internet and try again.':null;
  const okEmail=()=>{if(/^\S+@\S+\.\S+$/.test(g.email||''))return true;g.err='Enter a valid email.';renderGate();return false};
  const step=(st,extra)=>{Object.assign(g,{step:st,err:'',busy:false,confirm:false,note:'',pwKeep:''},extra||{});renderGate()};
  const run=async(fn)=>{g.busy=true;g.err='';renderGate();try{await fn()}catch(e){g.busy=false;g.err=off()||(e.code==='user_banned'||/user is banned/i.test(e.message)?'This account has been deactivated. Check your email for typos, or create an account.':g.fail(e));renderGate()}};
  if(act==='g-tour-next'){const i=(g.i||0)+1;if(i<TOUR.length){g.i=i;renderGate();return}tourDone();if(g.after){S.gate=a2hGate();renderGate();render();return}step('signup',{i:0});return}
  if(act==='g-a2h-no'){a2hClose();return}
  if(act==='g-a2h-add'){a2hAdd();return}
  if(act==='g-later'){S.movedLater=true;S.gate=null;renderGate();render();return}
  if(act==='g-tour-skip'){tourDone();if(g.after){S.gate=a2hGate();renderGate();render();return}step('welcome',{i:0});return}
  if(act==='g-to-signup'){rv();step('signup',{pwKeep:g.pwKeep});return}
  if(act==='g-forgot'){rv();step('forgot');return}
  if(act==='g-back'){rv();step(g.step==='code'?(g.mode==='recovery'?'forgot':'signup'):'welcome');return}
  if(act==='g-signin'){rv();if(!okEmail())return;if(!g.pwKeep){g.err='Enter your password.';renderGate();return}
    g.fail=e=>e.code==='invalid_credentials'||/invalid login/i.test(e.message)?'Wrong email or password. Tap Forgot password if you need a new one.':'Couldn’t sign in: '+e.message;
    await run(async()=>{try{await cloud.signIn(g.email,g.pwKeep)}catch(e){
        if(e.code==='email_not_confirmed'||/not confirmed/i.test(e.message)){await cloud.resendSignup(g.email).catch(()=>{});step('code',{mode:'signup',code:'',note:'Your account isn’t confirmed yet. We sent you a new code.'});return}
        g.pwKeep='';throw e}
      g.pwKeep='';await gateAfterSignIn()});return}
  if(act==='g-signup'){rv();if(!okEmail())return;if((g.pwKeep||'').length<8){g.err='Use at least 8 characters for your password.';renderGate();return}
    g.fail=e=>e.code==='weak_password'?'Use at least 8 characters for your password.':/rate|too many/i.test(e.message)?'Too many tries. Wait a few minutes and try again.':'Couldn’t create your account: '+e.message;
    await run(async()=>{g.isNew=true;const r=await cloud.signUp(g.email,g.pwKeep);
      if(r==='exists'){g.isNew=false;g.busy=false;g.err='There’s already an account with this email. Go back to sign in, or reset your password.';renderGate();return}
      g.pwKeep='';if(r==='in'){await gateAfterSignIn();return}step('code',{mode:'signup',code:''})});return}
  if(act==='g-recover'){rv();if(!okEmail())return;g.fail=e=>/rate|too many|seconds/i.test(e.message)?'Please wait a minute before asking for another code.':'Couldn’t send the code: '+e.message;
    await run(async()=>{await cloud.recover(g.email);step('code',{mode:'recovery',code:''})});return}
  if(act==='g-resend'){g.fail=e=>/rate|too many|seconds/i.test(e.message)?'Please wait a minute before asking for another code.':'Couldn’t send a code: '+e.message;
    await run(async()=>{if(g.mode==='recovery')await cloud.recover(g.email);else await cloud.resendSignup(g.email);g.busy=false;g.code='';g.note='We sent a new code.';renderGate()});return}
  if(act==='g-verify'){const code=($('#g-code')?.value||'').replace(/\D/g,'');g.code=code;
    if(code.length<8){g.err='Enter the 8-digit code from the email.';renderGate();return}
    g.fail=e=>/expired|invalid/i.test(e.message)?'That code didn’t work or has expired. Check it, or tap Send a new code.':'Couldn’t check the code: '+e.message;
    await run(async()=>{await cloud.verify(g.email,code,g.mode==='recovery'?'recovery':'signup');
      if(g.mode==='recovery'){step('newpw');return}await gateAfterSignIn()});return}
  if(act==='g-newpw'){rv();if((g.pwKeep||'').length<8){g.err='Use at least 8 characters for your password.';renderGate();return}
    g.fail=pwMsg;await run(async()=>{await cloud.setPassword(g.pwKeep);g.pwKeep='';g.mode='';await gateAfterSignIn()});return}
  if(act==='g-recoveracct'){g.fail=e=>'Couldn’t recover it: '+e.message;await run(async()=>{await cloud.keepAccount();S.bkMsg='Welcome back. Your account won’t be deleted.';g.at=0;await gateAfterSignIn()});return}
  if(act==='g-stayout'){const at=g.at;cloud.signOut();S.gate={step:'welcome',note:goneNote(at)};renderGate();return}
  if(act==='g-keep'){g.busy=true;renderGate();cloud.markAll();await gateFinish();return}
  if(act==='g-fresh'){if(!g.confirm){g.confirm=true;renderGate();return}wipeLocal();await gateFinish();return}
  if(act==='g-profile'){const name=($('#pf-name')?.value||'').trim().replace(/\s+/g,' ');g.p.display_name=name;
    if(!name){g.err='Add your name.';renderGate();return}
    g.busy=true;g.err='';renderGate();
    try{await cloud.saveProfile(g.p);S.bkMsg=`Welcome, ${name.split(' ')[0]}!`;enterApp()}
    catch(e){g.busy=false;g.err=navigator.onLine===false?'You’re offline. Connect to save your profile.':'Couldn’t save: '+e.message;renderGate()}
    return}
}
/* never says "Synced" while something on this phone still has to go up */
function syncLine(){const s=cloud.st,q=cloud.queued;return s.state==='syncing'?'Syncing…':s.state==='error'?s.err:q?`${q} change${q===1?'':'s'} waiting to sync`:`Synced ${ago(s.last)}`}
/* links to the privacy, terms and refunds pages (made by tools/legal.js) */
const legalA=(f,t)=>`<a href="legal/${f}.html" target="_blank" rel="noopener">${t}</a>`;
const LEGAL=`<div class="legal" role="group" aria-label="Policies">${legalA('privacy','Privacy')}${legalA('terms','Terms')}${legalA('refunds','Refunds')}</div>`;
function acctMenu(){
  if(!cloud.on()||!cloud.signedIn)return '';
  const s=cloud.st, p=cloud.profile||{}, line=esc(syncLine());
  return `<button class="hacct2" role="menuitem" data-act="acct-page">${avatarHTML(p,40)}<span><b>${esc(p.display_name||(cloud.username?'@'+cloud.username:'Your account'))}</b><small class="${s.state==='error'?'neg':''}">${line}</small></span><svg class="hchev2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><div class="hsep"></div>`;
}
/* backup, spreadsheet and import: on the Account page, or in the ⋯ menu where there are no accounts */
const IC_FILE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v5M9.5 14.5 12 17l2.5-2.5"/></svg>';
const IC_SHEET='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></svg>';
const IC_HELP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8"/><path d="M12 16.8v.1"/></svg>';
const IC_PRIV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.6-3.1 7.9-7.5 9.5-4.4-1.6-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.2 10"/></svg>';
const IC_SUG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-4.5 4V16H4z"/><path d="M8 9h8M8 12h5"/></svg>';
const dataTools=()=>`<button data-act="bk-json">${IC_FILE}<span>Download a backup</span></button><button data-act="bk-csv">${IC_SHEET}<span>Download a spreadsheet</span>${premLocked()?IC_LOCK:''}</button>${S.canWrite?`<button data-act="bk-import">${IC_DN}<span>Import a backup</span></button>`:''}`;
/* the file picker lives outside the pages, so one that redraws while it is open can't lose the chosen file */
{const f=document.createElement('input');f.type='file';f.id='bk-file';f.accept='.json,application/json';f.hidden=true;document.body.appendChild(f)}
/* the result of a download or import shows on the Account page too, since it covers the message bar */
function dataMsg(){const m=$('#ac-datamsg');if(m&&S.acct)m.textContent=S.bkMsg&&S.bkMsg!==S.acct.msg0?S.bkMsg:''}
/* suggestions are saved to the database for the admin app to read. The text stays here until it has really gone */
async function sugSend(){
  const a=S.acct,v=($('#sug-text')?.value||'').trim();S.sug=v;if(a.busy)return;
  if(!v){a.err='Type your suggestion first.';renderAcct();$('#sug-text')?.focus();return}
  a.err='';a.busy=true;renderAcct();
  try{await cloud.suggest(v);if(S.sug===v)S.sug='';a.sent=true}
  catch(e){a.err=navigator.onLine===false?'You’re offline. Connect to the internet and try again.':/too_many/.test(e.message)?'That’s 10 suggestions today. Please send more tomorrow.':'Couldn’t send it. Please try again.'}
  a.busy=false;if(S.acct===a)renderAcct();
}
/* the Help page: [question, answer]. Everything it says must match what the app does, so update it when a feature changes */
const HELP=[
  ['Hosting or playing?','<p><b>Hosting</b> means you’re the house: people play against your bank. <b>Playing</b> means you’re at someone else’s table.</p><p>You pick one each time you start a session. Tap the logo at the top left to switch Graphs, Stats and History between the two.</p>'],
  ['How is net worked out?','<p><b>Hosting:</b> what players buy in for, minus what they cash out. If a player buys in for $200 and cashes out $150, you’re up $50.</p><p><b>Playing:</b> what you cash out, minus what you bought in for.</p><p>Green is up and red is down. While you’re hosting, a player counts once their cash-out is in.</p>'],
  ['What is the Edge calculator?','<p>It compares what you made hosting with what the house edge would expect from the bets that night. It’s part of Premium.</p><p>Find it in History, under each night you hosted. Add the average bet, rounds per hour, players and hours. <b>Normal luck</b> means your result was within the usual swing. About 1 night in 20 is a <b>Rare night</b>.</p><p>It’s an estimate of a finished night, not a prediction. Side bets aren’t included, and bets that change a lot make the swings bigger.</p>'],
  ['How do I run a session?','<ol><li>On Home, tap Start session.</li><li>Choose Hosting or Playing, then the location and the game.</li><li>If you’re hosting, add your players and their buy-ins.</li><li>Put in cash-outs, then tap End session. Every player needs one before you can close it.</li></ol><p>Forgot to track a night? Tap Log a past night on Home.</p>'],
  ['How do I fix a mistake?','<p>Open History and tap the session. You can change its details, players, buy-ins and cash-outs there. Your graph and stats update by themselves.</p>'],
  ['Put Lunaliti on your Home Screen','<p><b>iPhone:</b> open Lunaliti in Safari, tap Share (tap the three dots first if you don’t see it), then Add to Home Screen.</p><p><b>Android:</b> open it in Chrome, tap the menu, then Add to Home screen.</p><p>You may need to sign in once more the first time you open it from there.</p>'],
  ['Will I lose my data?','<p>Your sessions are saved to your account. Sign in on another phone or computer and they’ll be there.</p><p>With no internet, changes stay on your device and sync when you’re back online. Your Account page shows whether everything has synced.</p><p>You can also save your own copy: open your Account page and tap Download a backup. Import a backup puts it back.</p>'],
  ['I forgot my password, or no code came','<p>On the sign-in page, tap Forgot password and we’ll email you a code. If it doesn’t come within a few minutes, check your spam folder.</p>'],
  ['I deleted my account by mistake','<p>Sign in within 14 days and tap Recover my account. After 14 days it’s gone for good.</p>']];
function renderAcct(){
  let root=$('#acct-root');
  if(!root){root=document.createElement('div');root.id='acct-root';document.body.appendChild(root)}
  const a=S.acct;
  if(!a){root.innerHTML='';if(!S.fd)document.body.classList.remove('sheet-open');return}
  const an=a.anim?' anim':'';a.anim=false;
  if(a.step==='help'){
    root.innerHTML=`<div class="gf-scrim${an}" data-act="acct-close"></div>
    <div class="gf-sheet acct ac-sheet${an}" role="dialog" aria-modal="true" aria-label="Help"><div class="gf-grab"></div>
      <div class="gf-head"><button class="gf-x" data-act="acct-close" aria-label="Close">×</button><b>Help</b><span style="min-width:44px"></span></div>
      <div class="gf-body acct-body ac-help">${HELP.map(([q,t])=>`<details><summary>${q}</summary><div>${t}</div></details>`).join('')}
        <p class="ac-stuck">Still stuck? Email <a href="mailto:lunalitiapp@gmail.com">lunalitiapp@gmail.com</a>.</p></div></div>`;
    document.body.classList.add('sheet-open');return}
  if(a.step==='suggest'){
    root.innerHTML=`<div class="gf-scrim${an}" data-act="acct-close"></div>
    <div class="gf-sheet acct ac-sheet${an}" role="dialog" aria-modal="true" aria-label="Send a suggestion"><div class="gf-grab"></div>
      <div class="gf-head"><button class="gf-x" data-act="acct-close" aria-label="Close">×</button><b>Suggestion</b><span style="min-width:44px"></span></div>
      <div class="gf-body acct-body">${a.sent?`<div class="ac-sent" role="status"><b>Thanks, sent!</b><p>Every suggestion gets read.</p></div>
        <button class="gf-go" data-act="acct-close">Done</button><button class="tlink ac-more" data-act="sug-open">Send another</button>`
        :`<label class="pf-lab">What would make Lunaliti better?<textarea id="sug-text" rows="6" maxlength="1500" placeholder="An idea, a bug, anything" ${a.busy?'readonly':''}>${esc(S.sug||'')}</textarea></label>
        <div class="err" role="alert">${esc(a.err||'')}</div>
        <button class="gf-go" data-act="sug-send" ${a.busy?'disabled':''}>${a.busy?'Sending…':'Send suggestion'}</button>
        <p class="g-fine ac-sugnote">Sent with your account email, so we can reply.</p>`}</div></div>`;
    document.body.classList.add('sheet-open');return}
  if(a.step==='account'){const p=a.p, s=cloud.st, q=cloud.queued;
    const body=a.del?`<div class="ac-del"><h3>Delete your account?</h3><p class="hint">You’ll be signed out on every device. For 14 days, you can sign in again to get everything back. After that, your account, profile and every session are gone for good.${PREM.plan&&PREM.plan.renews&&!PREM.preview?' Your Premium plan won’t renew. If you come back before it ends, you can use the time left.':''}</p>
        <div class="err">${esc(a.err||'')}</div>
        <button class="btn danger wide" data-act="ac-del-go" ${a.busy?'disabled':''}>${a.busy?'Deleting…':'Delete my account'}</button>
        <button class="btn ghost wide" data-act="ac-del-cancel">Keep my account</button></div>`
      :`${profileForm(p,'acct')}
        <label class="pf-lab">Username<div class="acct-at"><span>@</span><input id="acct-name" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="optional" aria-label="Username" value="${esc(a.name??cloud.username??'')}"></div></label>
        <label class="pf-lab">Email<input value="${esc(cloud.email)}" disabled aria-label="Email"></label>
        ${a.pwOpen?`<form class="ac-pw g-form" autocomplete="on"><input type="email" name="email" autocomplete="username" value="${esc(cloud.email)}" hidden>${pwField('ac-pw','new-password','New password (8+ characters)','')}<div class="err" role="alert">${esc(a.pwErr||'')}</div>
          <div class="ac-pwrow"><button type="button" class="btn" data-act="ac-pw-cancel">Cancel</button><button type="submit" class="btn primary" data-act="ac-pw-save" ${a.pwBusy?'disabled':''}>${a.pwBusy?'Saving…':'Save password'}</button></div></form>`
          :`<button class="btn wide ac-pwbtn ${a.pwDone?'ok':''}" data-act="ac-pw-open">${a.pwDone?'Password changed ✓':'Change password'}</button>`}
        <div class="err" id="acct-err">${esc(a.err||'')}</div>
        <button class="gf-go ${a.saved?'saved':''}" data-act="ac-save" ${a.busy||a.saved?'disabled':''}>${a.busy?'Saving…':a.saved?'Changes Saved!':'Save changes'}</button>
        <div class="ac-sync"><span class="${s.state==='error'?'neg':''}">${esc(syncLine())}</span><button class="btn sm" data-act="acct-sync">Sync now</button></div>
        <section class="ac-data" aria-label="Your data"><h3>Your data</h3>${dataTools()}<p class="ac-datamsg" id="ac-datamsg" role="status"></p></section>
        <button class="btn wide ac-out ${a.out?'danger':''}" data-act="ac-out">${a.out?(q?`${q} change${q===1?'':'s'} haven’t synced. Tap again to sign out anyway`:'Tap again to sign out'):'Sign out'}</button>
        <p class="g-fine" style="text-align:center">Signing out removes your sessions from this phone. They stay safe in your account.</p>
        <button class="tlink neg ac-delbtn" data-act="ac-del">Delete account</button>${LEGAL}`;
    root.innerHTML=`<div class="gf-scrim${an}" data-act="acct-close"></div>
    <div class="gf-sheet acct ac-sheet${an}" role="dialog" aria-modal="true" aria-label="Your account"><div class="gf-grab"></div>
      <div class="gf-head"><button class="gf-x" data-act="acct-close" aria-label="Close">×</button><b>Account</b><span style="min-width:44px"></span></div>
      <div class="gf-body acct-body">${body}</div></div>`;
    dataMsg();document.body.classList.add('sheet-open');return}
  root.innerHTML='';S.acct=null;if(!S.fd)document.body.classList.remove('sheet-open');
}
