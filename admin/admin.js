/* Lunality Admin. Everything shown comes from two database functions (admin_accounts, admin_account), and the only change it
   can make is admin_set_active (deactivate a sign-up that never entered its code, or reactivate it). All three refuse anyone who is not in the admins table,
   so this page being public gives nothing away. */
(()=>{
const CFG=window.LONESTAR_CLOUD||{url:'https://rwpxwudwmfqnmlhkaoav.supabase.co',key:'sb_publishable_MwQyLkReoxJxlne1-KPCVg_-WbrS_yU'};
const AK='lunality.admin',root=document.getElementById('root'),$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const money=n=>{n=Math.round(n*100)/100;const a='$'+Math.abs(n).toLocaleString(undefined,Number.isInteger(n)?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2});return n<0?'-'+a:a};
const net=n=>`<b class="${n>0?'pos':n<0?'neg':''}">${n>0?'+':''}${money(n)}</b>`;
const day=t=>t?new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Never';
const ago=t=>{if(!t)return 'never';const m=(Date.now()-new Date(t))/6e4;return m<2?'just now':m<60?Math.round(m)+' min ago':m<1440?Math.round(m/60)+' hr ago':m<43200?Math.round(m/1440)+(Math.round(m/1440)===1?' day ago':' days ago'):day(t)};
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
let auth=null,data=null,view={q:'',sort:'active',show:'all'},busy=false;
try{auth=JSON.parse(localStorage.getItem(AK)||'null')}catch(e){}
const keep=a=>{auth=a&&{t:a.access_token,r:a.refresh_token,exp:Date.now()+((a.expires_in||3600)-60)*1e3};try{auth?localStorage.setItem(AK,JSON.stringify(auth)):localStorage.removeItem(AK)}catch(e){}};
async function api(path,body){
  const r=await fetch(CFG.url+path,{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth.t}:{})},body:JSON.stringify(body||{})});
  const x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch(e){}
  if(!r.ok){const e=new Error(j&&(j.msg||j.message)||'HTTP '+r.status);e.status=r.status;e.code=j&&(j.error_code||j.code);throw e}return j}
async function rpc(name,body){
  if(Date.now()>auth.exp){const r=auth.r;try{auth=null;keep(await api('/auth/v1/token?grant_type=refresh_token',{refresh_token:r}))}catch(e){if(e.status){keep(null);e.out=true}else auth={t:'',r,exp:0};throw e}}
  return api('/rest/v1/rpc/'+name,body)}
/* ---- sign in ---- */
function gate(msg,email){
  data=null;
  root.innerHTML=`<main class="gate"><img src="admin-icon-192.png" alt=""><div class="logo">LUNALITY<span>ADMIN</span></div>
    <form id="f"><label>Email<input id="em" type="email" autocomplete="username" required value="${esc(email||'')}"></label><label>Password<input id="pw" type="password" autocomplete="current-password" required></label>
    <button class="btn main" id="go">Sign in</button><p class="err" id="err" role="alert">${esc(msg||'')}</p></form></main>`;
  $('#f').addEventListener('submit',async ev=>{ev.preventDefault();const em=$('#em').value.trim();$('#go').disabled=true;$('#err').textContent='';
    try{auth=null;keep(await api('/auth/v1/token?grant_type=password',{email:em,password:$('#pw').value}));await load()}
    catch(e){fail(e.code==='invalid_credentials'?'Wrong email or password.':e.message,em)}})}
const fail=(m,em)=>{if($('#err')){$('#err').textContent=m;$('#go').disabled=false}else gate(m,em)};
async function signOut(msg){if(auth)api('/auth/v1/logout?scope=local').catch(()=>{});keep(null);history.replaceState(null,'','#');gate(msg)}
/* ---- load ---- */
async function load(){
  try{data=await rpc('admin_accounts');data.at=Date.now();route()}
  catch(e){
    if(e.code==='42501'||e.status===403)return signOut('This account is not an admin.');
    if(e.out||e.status===401){keep(null);return gate('You were signed out. Sign in again.')}
    const m=e.status?e.message:'Can’t connect. Check your internet and try again.';
    if(data){const n=$('#note');if(n)n.textContent=m}else if($('#err'))fail(m);else{root.innerHTML=`<main class="gate"><p class="empty">${esc(m)}</p><button class="btn" data-a="refresh">Try again</button></main>`}}}
const SHOW={all:['Current accounts',a=>!a.deactivated],code:['No code yet',a=>!a.confirmed&&!a.deactivated],off:['Deactivated',a=>a.deactivated]};
const avatar=a=>{const c=/^#[0-9a-f]{3,8}$/i.test(a.color||'')?a.color:'#8fb4e8',l=esc((a.name||a.email||'?').trim()[0].toUpperCase());
  return `<span class="av" aria-hidden="true">${/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(a.avatar||'')?`<img src="${a.avatar}" alt="">`:`<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${c}"/><text x="20" y="26" text-anchor="middle" font-size="17" font-weight="700" fill="#0a0a0c">${l}</text></svg>`}</span>`};
const top=back=>`<div class="top">${back?'<button class="btn" data-a="back">‹ Accounts</button><span class="logo"></span>':'<div class="logo">LUNALITY<span>ADMIN</span></div>'}<button class="btn" data-a="refresh">Refresh</button>${back?'':'<button class="btn" data-a="out">Sign out</button>'}</div>`;
const tile=(l,v,s)=>`<div class="card tile"><small>${l}</small><b>${v}</b>${s?`<em>${s}</em>`:''}</div>`;
/* ---- overview ---- */
function weeks(){
  const s=new Date();s.setHours(0,0,0,0);s.setDate(s.getDate()-s.getDay()-77);
  const w=Array.from({length:12},(_,i)=>{const d=new Date(s);d.setDate(d.getDate()+7*i);return {d,n:0}});
  data.sessions.forEach(x=>{for(let i=11;i>=0;i--)if(x.t>=+w[i].d){w[i].n++;break}});
  const mx=Math.max(1,...w.map(x=>x.n)),sh=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  return `<section class="card"><h2>Sessions per week</h2><div class="bars" role="img" aria-label="Finished sessions in each of the last 12 weeks: ${w.map(x=>x.n).join(', ')}">${w.map((x,i)=>{const h=Math.max(2,Math.round(x.n/mx*92));return `<div class="${i===11?'now':''}">${x.n||''}<svg height="${h}"><rect width="100%" height="${h}" rx="4"/></svg></div>`}).join('')}</div><div class="axis"><span>${sh(w[0].d)}</span><span>This week</span></div></section>`}
function list(){
  const q=view.q.toLowerCase(),k={active:a=>+new Date(a.last_active||0),newest:a=>+new Date(a.created_at),sessions:a=>a.hosted+a.played,net:a=>a.host_net+a.play_net}[view.sort];
  const l=data.accounts.filter(a=>SHOW[view.show][1](a)&&((a.name||'')+' '+a.email).toLowerCase().includes(q)).sort((a,b)=>k(b)-k(a));
  return l.map(a=>{const n=a.hosted+a.played;return `<button class="row" data-a="open" data-id="${esc(a.id)}">${avatar(a)}<span class="who"><b>${esc(a.name||'No name yet')}</b><span>${esc(a.email)}</span>${a.confirmed?'':'<span class="badge">No code yet</span>'}${a.deactivated?'<span class="badge off">Deactivated</span>':''}${a.live?'<span class="badge live">Live now</span>':''}</span><span class="end">${n?net(a.host_net+a.play_net):''}<span>${plural(n,'session')}</span><span>${a.confirmed?'Active '+ago(a.last_active):'Signed up '+ago(a.created_at)}</span></span><span class="chev" aria-hidden="true">›</span></button>`}).join('')||'<p class="empty">No accounts match.</p>'}
function overview(){
  const A=data.accounts,ok=A.filter(a=>a.confirmed),wk=t=>t&&Date.now()-new Date(t)<6048e5,sum=k=>A.reduce((s,a)=>s+a[k],0),g={};
  data.sessions.forEach(s=>g[s.g||'Other']=(g[s.g||'Other']||0)+1);const best=Object.entries(g).sort((a,b)=>b[1]-a[1])[0];
  root.innerHTML=`<main class="wrap">${top()}<p class="err" id="note" hidden></p><div class="tiles">
    ${tile('Accounts',ok.length,[A.some(SHOW.code[1])&&`${A.filter(SHOW.code[1]).length} never entered the code`,A.some(a=>a.deactivated)&&`${A.filter(a=>a.deactivated).length} deactivated`].filter(Boolean).join(' · '))}
    ${tile('New this week',ok.filter(a=>wk(a.created_at)).length)}${tile('Active this week',ok.filter(a=>wk(a.last_active)).length)}
    ${tile('Sessions',sum('hosted')+sum('played'),`${sum('hosted')} hosting · ${sum('played')} playing`)}${tile('Live now',sum('live'))}${best?tile('Top game',esc(best[0]),plural(best[1],'session')):''}</div>
    ${weeks()}<section class="card"><h2>Accounts</h2><div class="tools"><input id="q" type="search" placeholder="Search name or email" aria-label="Search accounts" value="${esc(view.q)}"><select id="sort" aria-label="Sort accounts">${[['active','Last active'],['newest','Newest'],['sessions','Most sessions'],['net','Highest net']].map(([v,l])=>`<option value="${v}" ${v===view.sort?'selected':''}>${l}</option>`).join('')}</select><select id="show" aria-label="Show accounts">${Object.entries(SHOW).map(([v,[l]])=>`<option value="${v}" ${v===view.show?'selected':''}>${l}</option>`).join('')}</select></div><div id="list">${list()}</div></section>
    <p class="muted">Updated ${new Date(data.at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</p></main>`;
  $('#q').addEventListener('input',e=>{view.q=e.target.value;$('#list').innerHTML=list()});for(const k of ['sort','show'])$('#'+k).addEventListener('change',e=>{view[k]=e.target.value;$('#list').innerHTML=list()})}
/* ---- one account ---- */
const settled=e=>!(e.cashOut===null||e.cashOut===undefined||e.cashOut===''),isPlay=s=>s.role==='play',ents=s=>Array.isArray(s.entries)?s.entries:[];
const sNet=s=>isPlay(s)?(settled(s)?num(s.cashOut)-num(s.buyIn):0):ents(s).reduce((a,e)=>settled(e)?a+num(e.buyIn)-num(e.cashOut):a,0);
async function account(id){
  root.innerHTML=`<main class="wrap">${top(1)}<p class="empty">Loading…</p></main>`;let a;
  try{a=await rpc('admin_account',{account:id})}catch(e){if(location.hash!=='#'+id)return;if(e.out||e.status===401){keep(null);return gate('You were signed out. Sign in again.')}root.innerHTML=`<main class="wrap">${top(1)}<p class="empty">Couldn’t load this account. Tap Refresh to try again.</p></main>`;return}
  if(location.hash!=='#'+id)return;
  if(!a){root.innerHTML=`<main class="wrap">${top(1)}<p class="empty">This account no longer exists.</p></main>`;return}
  const P={},S=[];let games=[];a.docs.forEach(d=>{const x=d.data||{};if(d.col==='players')P[d.id]=x.name;else if(d.col==='sessions')S.push(x);else if(d.id==='games')games=Array.isArray(x.list)?x.list:[]});
  S.sort((x,y)=>num(y.startedAt)-num(x.startedAt));const C=S.filter(s=>s.status==='closed'),h=C.filter(s=>!isPlay(s)),p=C.filter(isPlay),tot=l=>l.reduce((t,s)=>t+sNet(s),0),hrs=C.reduce((t,s)=>t+Math.max(0,num(s.endedAt)-num(s.startedAt)),0)/36e5;
  const T={};h.forEach(s=>ents(s).forEach(e=>{const n=P[e.pid]||e.name||'Unknown',o=T[e.pid||n]||(T[e.pid||n]={n,c:0,net:0});o.c++;if(settled(e))o.net+=num(e.cashOut)-num(e.buyIn)}));
  const pl=Object.values(T).sort((x,y)=>y.c-x.c);
  const sess=s=>`<details><summary><span class="who"><b>${esc(typeof s.game==='string'&&s.game||'Session')}</b><span>${day(num(s.startedAt))}${s.location?' · '+esc(s.location):''} · ${isPlay(s)?'Playing':'Hosting'}</span>${s.status==='closed'?'':'<span class="badge live">Live now</span>'}</span><span class="end">${net(sNet(s))}<span>${s.status==='closed'?(Math.max(0,num(s.endedAt)-num(s.startedAt))/36e5).toFixed(1)+' hrs':'So far'}</span></span></summary>
    <table><thead><tr><th>Player</th><th>Buy-in</th><th>Cash-out</th><th>Player net</th></tr></thead><tbody>${(isPlay(s)?[{name:a.name||'Account owner',buyIn:s.buyIn,cashOut:s.cashOut}]:ents(s)).map(e=>`<tr><td>${esc(P[e.pid]||e.name||'Unknown')}</td><td>${money(num(e.buyIn))}</td><td>${settled(e)?money(num(e.cashOut)):'Still in'}</td><td>${settled(e)?net(num(e.cashOut)-num(e.buyIn)):''}</td></tr>`).join('')||'<tr><td>No players</td><td></td><td></td><td></td></tr>'}</tbody></table></details>`;
  root.innerHTML=`<main class="wrap">${top(1)}<section class="card head">${avatar(a)}<div><h1>${esc(a.name||'No name yet')}</h1><p>${esc(a.email)}</p><p>Joined ${day(a.created_at)} · Last signed in ${ago(a.last_sign_in_at)}</p>${a.confirmed?'':'<span class="badge">No code yet</span>'}${a.deactivated?'<span class="badge off">Deactivated</span>':''}</div></section>
    <div class="tiles">${tile('Hosting net',net(tot(h)),plural(h.length,'session'))}${tile('Playing net',net(tot(p)),plural(p.length,'session'))}${tile('Hours',hrs.toFixed(1))}${tile('Saved players',Object.keys(P).length)}</div>
    <section class="card"><h2>Sessions</h2>${S.map(sess).join('')||'<p class="empty">No sessions yet.</p>'}</section>
    ${pl.length?`<section class="card"><h2>Players at their games</h2><table><thead><tr><th>Player</th><th>Sessions</th><th>Player net</th></tr></thead><tbody>${pl.map(x=>`<tr><td>${esc(x.n)}</td><td>${x.c}</td><td>${net(x.net)}</td></tr>`).join('')}</tbody></table></section>`:''}
    ${games.length?`<section class="card"><h2>Their games</h2><p class="muted">${games.map(g=>esc(typeof g==='string'?g:g&&g.name||'')).filter(Boolean).join(' · ')}</p></section>`:''}
    <section class="card" id="access"></section></main>`;access(a);scrollTo(0,0)}
/* ---- deactivate / reactivate: only sign-ups that never entered their code (typos in the email); always asks first ---- */
let cur=null;
function access(a,ask,err){
  cur=a;const m=esc(a.email),box=$('#access');if(!box)return;
  box.hidden=a.admin||a.confirmed&&!a.deactivated;if(box.hidden)return;
  box.innerHTML='<h2>Account access</h2>'+(ask?`<p>${a.deactivated?`Reactivate <b>${m}</b>? They can use this email again.`:`Deactivate <b>${m}</b>? It leaves your main list, and this email can’t be used until you reactivate it.`}</p>
      <div class="acts"><button class="btn" data-a="ask-no">Cancel</button><button class="btn ${a.deactivated?'':'danger'}" data-a="set">${a.deactivated?'Reactivate':'Deactivate'}</button></div>`
    :`<p class="muted">${a.deactivated?'Deactivated. This email can’t be used to sign in.':`Signed up ${ago(a.created_at)} and never entered the code.`}</p><button class="btn ${a.deactivated?'':'danger'}" data-a="ask">${a.deactivated?'Reactivate account':'Deactivate account'}</button>`)
    +`<p class="err" role="alert">${esc(err||'')}</p>`}
async function setActive(b){
  const a=cur,on=!!a.deactivated;b.disabled=true;b.textContent='Saving…';
  try{await rpc('admin_set_active',{account:a.id,active:on})}
  catch(e){if(e.out||e.status===401){keep(null);return gate('You were signed out. Sign in again.')}if(location.hash==='#'+a.id)access(a,true,e.status?e.message:'Can’t connect. Check your internet and try again.');return}
  await load()}
/* ---- update itself: phones keep an old copy of the page, so compare with the published one ---- */
const VER=(document.currentScript.src.match(/\?v=(\w+)/)||[])[1];
async function checkUpdate(){
  try{const r=await fetch(location.pathname+'?_='+Date.now(),{cache:'no-store'});if(!r.ok)return;
    const v=((await r.text()).match(/admin\.js\?v=(\w+)/)||[])[1],f=document.activeElement;
    if(!v||v===VER||f&&/INPUT|SELECT/.test(f.tagName)||document.querySelector('[data-a=set]')||sessionStorage.getItem('lunality.tried')===v)return;
    sessionStorage.setItem('lunality.tried',v);location.replace(location.pathname+'?v='+v+location.hash)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});checkUpdate();
/* ---- navigation ---- */
function route(){if(!data)return;const id=location.hash.slice(1);if(/^[0-9a-f-]{36}$/.test(id))account(id);else overview()}
addEventListener('hashchange',route);
root.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='open')location.hash=b.dataset.id;else if(a==='back')location.hash='';else if(a==='out')signOut();
  else if(a==='ask')access(cur,true);else if(a==='ask-no')access(cur);else if(a==='set')setActive(b);
  else if(a==='refresh'&&!busy){busy=true;checkUpdate();b.disabled=true;b.textContent='Loading…';await load();busy=false;if(b.isConnected){b.disabled=false;b.textContent='Refresh';const n=$('#note');if(n)n.hidden=!n.textContent}}});
if(auth){root.innerHTML='<p class="empty">Loading…</p>';load()}else gate();
})();
