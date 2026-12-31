/* Lunaliti Admin. Everything shown comes from three database functions (admin_accounts, admin_account, admin_suggestions). It can change three things:
   admin_set_active (deactivate a sign-up that never entered its code, or undo that), admin_set_premium (give or remove Premium)
   and admin_set_premium_mode (the main Premium switch). All of them refuse anyone who is not in the admins table,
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
  data=null;bar.hidden=true;tab='accounts';shown='';
  root.innerHTML=`<main class="gate"><img src="admin-icon-192.png" alt=""><div class="logo">LUNALITI<span>ADMIN</span></div>
    <form id="f"><label>Email<input id="em" type="email" autocomplete="username" required value="${esc(email||'')}"></label><label>Password<input id="pw" type="password" autocomplete="current-password" required></label>
    <button class="btn main" id="go">Sign in</button><p class="err" id="err" role="alert">${esc(msg||'')}</p></form></main>`;
  $('#f').addEventListener('submit',async ev=>{ev.preventDefault();const em=$('#em').value.trim();$('#go').disabled=true;$('#err').textContent='';
    try{auth=null;keep(await api('/auth/v1/token?grant_type=password',{email:em,password:$('#pw').value}));await load()}
    catch(e){fail(e.code==='invalid_credentials'?'Wrong email or password.':e.message,em)}})}
const fail=(m,em)=>{if($('#err')){$('#err').textContent=m;$('#go').disabled=false}else gate(m,em)};
async function signOut(msg){if(auth)api('/auth/v1/logout?scope=local').catch(()=>{});keep(null);history.replaceState(null,'','#');gate(msg)}
/* ---- load ---- */
let ideas=null; // suggestions sent from the app; null when they couldn't be loaded, which mustn't stop the rest of the page
async function load(){
  try{const s=rpc('admin_suggestions').catch(()=>null);data=await rpc('admin_accounts');data.at=Date.now();ideas=await s;route()}
  catch(e){
    if(e.code==='42501'||e.status===403)return signOut('This account is not an admin.');
    if(e.out||e.status===401){keep(null);return gate('You were signed out. Sign in again.')}
    const m=e.status?e.message:'Can’t connect. Check your internet and try again.';
    if(data){const n=$('#note');if(n){n.textContent=m;n.hidden=false}}else if($('#err'))fail(m);else{root.innerHTML=`<main class="gate"><p class="empty">${esc(m)}</p><button class="btn" data-a="refresh">Try again</button></main>`}}}
const SHOW={all:['All accounts',a=>on(a)],prem:['Premium',a=>on(a)&&a.prem.plan==='premium'],week:['In free week',a=>on(a)&&paid()&&a.prem.plan==='trial'],free:['Free plan',a=>on(a)&&a.prem.plan==='free'],off:['Deactivated',a=>a.deactivated]};
const waiting=a=>!a.confirmed&&!a.deactivated;
const paid=()=>['paid','notrial'].includes(data.premium.mode),on=a=>a.confirmed&&!a.deactivated;
const left=t=>{const h=(new Date(t)-Date.now())/36e5;return h>=24?plural(Math.ceil(h/24),'day')+' left':plural(Math.max(1,Math.ceil(h)),'hour')+' left'};
const planBadge=a=>!on(a)?'':a.prem.plan==='premium'?'<span class="badge prem">Premium</span>':!paid()?'':a.prem.plan==='trial'?`<span class="badge">${left(a.prem.ends)}</span>`:'<span class="badge plain">Free plan</span>';
const avatar=a=>{const c=/^#[0-9a-f]{3,8}$/i.test(a.color||'')?a.color:'#8fb4e8',l=esc((a.name||a.email||'?').trim()[0].toUpperCase());
  return `<span class="av" aria-hidden="true">${/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(a.avatar||'')?`<img src="${a.avatar}" alt="">`:`<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="${c}"/><text x="20" y="26" text-anchor="middle" font-size="17" font-weight="700" fill="#0a0a0c">${l}</text></svg>`}</span>`};
/* ---- pages, picked from the bar at the bottom like in the app. A page's name must not be an id on the page, or the browser jumps to it ---- */
const NI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const TABS={accounts:['Accounts',NI('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/><path d="M16 4.500a4 4 0 0 1 0 7M18.500 15c2 .9 3.500 2.900 3.500 6"/>')],
  premium:['Premium',NI('<path d="M7 4h10l4.500 5.500L12 20.500 2.500 9.500z"/><path d="M2.500 9.500h19M9 9.500l3 11 3-11"/>')],
  suggestions:['Suggestions',NI('<path d="M21 12a8 8 0 0 1-8 8H4l2.200-3A8 8 0 1 1 21 12z"/><path d="M9 10.500h7M9 14h4"/>')],
  stats:['Stats',NI('<rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="14" width="4" height="6" rx="1"/>')]};
const bar=document.createElement('nav');bar.setAttribute('aria-label','Sections');bar.hidden=true;document.body.append(bar);
let tab='accounts',shown='';const Y={};
function tabs(){
  bar.hidden=!data;if(!data)return;const n={accounts:data.accounts.filter(waiting).length,suggestions:freshIdeas()},say={accounts:'need a look',suggestions:'new'};
  bar.innerHTML=`<div class="tabs">${Object.entries(TABS).map(([k,[l,ic]])=>`<a href="#${k}" class="${k===tab?'on':''}" ${k===tab?'aria-current="page"':''}>${ic}<span>${l}</span>${n[k]?`<em>${n[k]>99?'99+':n[k]}<i> ${say[k]}</i></em>`:''}</a>`).join('')}</div>`;
  document.documentElement.style.setProperty('--nh',bar.offsetHeight+'px')}
/* iPhone Home Screen apps can report a page that is too short, so the bar is placed from the screen's real height (same fix as the app) */
function fit(){if(navigator.standalone!==true)return;const a=screen.width,b=screen.height,e=document.documentElement;e.classList.add('sa');e.style.setProperty('--fullh',Math.max(innerWidth>innerHeight?Math.min(a,b):Math.max(a,b),innerHeight)+'px')}
fit();addEventListener('resize',fit);
const top=back=>`<div class="top">${back?`<button class="btn" data-a="back">‹ ${TABS[tab][0]}</button><span class="logo"></span>`:'<div class="logo">LUNALITI<span>ADMIN</span></div>'}<button class="btn" data-a="refresh">Refresh</button>${back?'':'<button class="btn" data-a="out">Sign out</button>'}</div>`;
const tile=(l,v,s)=>`<div class="card tile"><small>${l}</small><b>${v}</b>${s?`<em>${s}</em>`:''}</div>`;
/* ---- overview ---- */
function weeks(){
  const s=new Date();s.setHours(0,0,0,0);s.setDate(s.getDate()-s.getDay()-77);
  const w=Array.from({length:12},(_,i)=>{const d=new Date(s);d.setDate(d.getDate()+7*i);return {d,n:0}});
  data.sessions.forEach(x=>{for(let i=11;i>=0;i--)if(x.t>=+w[i].d){w[i].n++;break}});
  const mx=Math.max(1,...w.map(x=>x.n)),sh=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  return `<div class="card"><h2>Sessions per week</h2><div class="bars" role="img" aria-label="Finished sessions in each of the last 12 weeks: ${w.map(x=>x.n).join(', ')}">${w.map((x,i)=>{const h=Math.max(2,Math.round(x.n/mx*92));return `<div class="${i===11?'now':''}">${x.n||''}<svg height="${h}"><rect width="100%" height="${h}" rx="4"/></svg></div>`}).join('')}</div><div class="axis"><span>${sh(w[0].d)}</span><span>This week</span></div></div>`}
/* what the row says under the email follows the sort */
const SORT={active:['Last active',a=>+new Date(a.last_active||0),a=>'Active '+ago(a.last_active)],newest:['Newest',a=>+new Date(a.created_at),a=>'Joined '+day(a.created_at)],sessions:['Most sessions',a=>a.hosted+a.played,a=>plural(a.hosted+a.played,'session')],net:['Highest net',a=>a.host_net+a.play_net,a=>net(a.host_net+a.play_net)]};
const who=(a,line,badges='')=>`<button class="open" data-a="open" data-id="${esc(a.id)}">${avatar(a)}<span class="who"><b>${esc(a.name||a.email)}</b>${a.name?`<span>${esc(a.email)}</span>`:''}<span>${line}</span>${badges}</span></button>`;
/* a sign-up that never entered its code: Deactivate (or Reactivate) without leaving the page, asking first */
const offRow=a=>view.ask===a.id?`<div class="row asking"><p>${a.deactivated?`Reactivate <b>${esc(a.email)}</b>? They can use this email again.`:`Deactivate <b>${esc(a.email)}</b>? This email can’t be used until you reactivate it.`}</p><div class="acts"><button class="btn" data-a="q-no">Cancel</button><button class="btn ${a.deactivated?'':'danger'}" data-a="q-set" data-id="${esc(a.id)}">${a.deactivated?'Reactivate':'Deactivate'}</button></div></div>`
  :`<div class="row">${who(a,'Signed up '+ago(a.created_at))}<button class="btn ${a.deactivated?'':'danger'}" data-a="q-ask" data-id="${esc(a.id)}" aria-label="${a.deactivated?'Reactivate':'Deactivate'} ${esc(a.email)}">${a.deactivated?'Reactivate':'Deactivate'}</button></div>`;
const premRow=a=>`<div class="row">${who(a,SORT[view.sort][2](a),(a.prem.gift?'':planBadge(a))+(a.live?'<span class="badge live">Live now</span>':''))}<button class="sw" role="switch" aria-checked="${a.prem.gift}" aria-label="Premium for ${esc(a.name||a.email)}" data-a="prem" data-id="${esc(a.id)}"><i aria-hidden="true"></i></button></div>`;
function list(){
  const q=view.q.toLowerCase(),k=SORT[view.sort][1];
  return data.accounts.filter(a=>SHOW[view.show][1](a)&&((a.name||'')+' '+a.email).toLowerCase().includes(q)).sort((a,b)=>k(b)-k(a)).map(a=>a.deactivated?offRow(a):premRow(a)).join('')||'<p class="empty">No accounts match.</p>'}
/* redraw only the parts that change, so the page doesn't jump */
function paint(){
  tabs();const g=$('#gifts');
  if(g){const G=data.accounts.filter(a=>on(a)&&a.prem.gift);g.innerHTML=`<h2>People you gave Premium</h2>${G.map(premRow).join('')||'<p class="muted">Nobody yet. Turn on the switch next to someone in Accounts.</p>'}`}
  if(!$('#list'))return;const w=data.accounts.filter(waiting),t=$('#todo');
  t.hidden=!w.length;t.innerHTML=`<h2>Never entered their code <em>${w.length}</em></h2><p class="muted">Often a typo in the email.</p>${w.map(offRow).join('')}`;
  $('#list').innerHTML=list();$('#hint').textContent=view.show==='off'?'These emails can’t sign in.':'Turn the switch on to give someone Premium for free.'}
const say=m=>{const n=$('#note');if(n){n.textContent=m||'';n.hidden=!m;if(m)n.scrollIntoView({block:'nearest'})}};
function stats(){
  const A=data.accounts,ok=A.filter(on),wk=t=>t&&Date.now()-new Date(t)<6048e5,sum=k=>A.reduce((s,a)=>s+a[k],0),g={},act=ok.filter(a=>wk(a.last_active)).length;
  data.sessions.forEach(s=>g[s.g||'Other']=(g[s.g||'Other']||0)+1);const best=Object.entries(g).sort((a,b)=>b[1]-a[1])[0];
  return `<div class="tiles">
    ${tile('Accounts',ok.length)}${tile('New this week',ok.filter(a=>wk(a.created_at)).length)}${tile('Active this week',act)}
    ${tile('Sessions',sum('hosted')+sum('played'),`${sum('hosted')} hosting · ${sum('played')} playing`)}${tile('Live now',sum('live'))}${best?tile('Top game',esc(best[0]),plural(best[1],'session')):''}</div>${weeks()}`}
/* ---- suggestions: what people wrote is always shown as plain text ---- */
const SEEN='lunaliti.ideas',seenId=()=>{try{return +localStorage.getItem(SEEN)||0}catch(e){return 0}};
const freshIdeas=()=>{const l=seenId();return (ideas||[]).filter(s=>s.id>l).length};
function ideasCard(){
  const L=ideas||[],last=seenId();
  return `<section class="card" id="ideas"><h2>Suggestions</h2>
    ${L.map(s=>`<article class="idea"><p>${esc(s.message)}</p><small>${s.id>last?'<span class="badge">New</span> ':''}<button class="by" data-a="open" data-id="${esc(s.account)}">${esc(s.name||s.email)}</button> · ${day(s.created_at)}${s.version?' · App '+esc(s.version):''}</small></article>`).join('')||`<p class="empty">${ideas?'None yet. Suggestions people send from the app show up here.':'Couldn’t load suggestions. Tap Refresh to try again.'}</p>`}</section>`}
function overview(){
  const opts=(o,v)=>Object.entries(o).map(([k,[l]])=>`<option value="${k}" ${k===v?'selected':''}>${l}</option>`).join('');
  const body={accounts:()=>`<section class="card" id="todo"></section>
    <section class="card"><h2>Accounts</h2><p class="muted" id="hint"></p><div class="tools"><input id="q" type="search" placeholder="Search name or email" aria-label="Search accounts" value="${esc(view.q)}"><select id="show" aria-label="Show accounts">${opts(SHOW,view.show)}</select><select id="sort" aria-label="Sort accounts">${opts(SORT,view.sort)}</select></div><div id="list"></div></section>`,
    premium:()=>'<section class="card" id="mode"></section><section class="card" id="gifts"></section>',suggestions:ideasCard,stats}[tab]();
  root.innerHTML=`<main class="wrap">${top()}<p class="err" id="note" role="alert" hidden></p>${body}<p class="muted">Updated ${new Date(data.at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</p></main>`;
  if(tab==='suggestions'&&ideas&&ideas.length)try{localStorage.setItem(SEEN,ideas[0].id)}catch(x){}
  modeCard();paint();if(!$('#q'))return;
  $('#q').addEventListener('input',e=>{view.q=e.target.value;$('#list').innerHTML=list()});for(const k of ['sort','show'])$('#'+k).addEventListener('change',e=>{view[k]=e.target.value;view.ask='';paint()})}
/* change something from a list, then fetch the truth and redraw in place */
async function quick(fn,body){
  say();try{await rpc(fn,body);data=await rpc('admin_accounts');data.at=Date.now()}catch(e){if(lost(e))return;say(why(e))}
  view.ask='';paint();if(!$('[data-a=mode-yes]'))modeCard()}
/* ---- main Premium switch: always asks first, because it changes the app for everyone ---- */
const MODES={off:['Off','The Premium tab is hidden and every feature is free.'],free:['Free for all','The Premium tab shows and every feature is free for everyone.'],paid:['Free week',''],notrial:['No trial','Nobody gets a free week. Premium features are locked for everyone you haven’t given Premium.']};
function modeCard(ask,err){
  const box=$('#mode');if(!box)return;const m=data.premium.mode,n=k=>data.accounts.filter(SHOW[k][1]).length;
  const now=m==='paid'?`Free weeks have been running since ${day(data.premium.paid_since)}. New accounts get 7 days from when they enter their code.`:MODES[m][1];
  const q={off:'Hide Premium? The tab disappears and every feature is free for everyone.',free:'Make Premium free for everyone? Every feature unlocks and the free weeks stop.',
    paid:'Start the free weeks? Every current account gets 7 days from now, and new accounts get 7 days from when they enter their code. After that, Premium features lock.',
    notrial:'Remove the free trial for everyone? Premium features lock right away, for current and new accounts. People you’ve given Premium keep it.'}[ask];
  const warn=[ask==='paid'&&'Payments aren’t connected yet. After the free week, people would see prices but couldn’t buy Premium.',ask==='notrial'&&'Payments aren’t connected yet. People would see prices but couldn’t buy Premium.',m==='paid'&&'If you start the free weeks again later, everyone gets a new 7 days.'].filter(Boolean);
  box.innerHTML=`<h2>Premium for everyone</h2><div class="seg" role="group" aria-label="Premium for everyone">${Object.entries(MODES).map(([k,[l]])=>`<button data-a="mode" data-k="${k}" aria-pressed="${k===(ask||m)}">${l}</button>`).join('')}</div>
    ${ask?`<p>${q}</p>${warn.map(w=>`<p class="warn">${w}</p>`).join('')}<div class="acts"><button class="btn" data-a="mode-no">Cancel</button><button class="btn go" data-a="mode-yes" data-k="${ask}">${{paid:'Start free weeks',notrial:'Remove free trial'}[ask]||'Change'}</button></div>`
      :`<p class="muted">${now}</p><p class="muted">${[n('prem')?`You’ve given Premium to ${plural(n('prem'),'account')}`:'You haven’t given anyone Premium',m==='paid'&&n('week')+' in a free week',paid()&&n('free')+' on the free plan'].filter(Boolean).join(' · ')}</p>`}<p class="err" role="alert">${esc(err||'')}</p>`}
const lost=e=>{if(e.out||e.status===401){keep(null);gate('You were signed out. Sign in again.');return true}};
const why=e=>e.status?e.message:'Can’t connect. Check your internet and try again.';
async function setMode(b){const k=b.dataset.k;b.disabled=true;b.textContent='Saving…';
  try{await rpc('admin_set_premium_mode',{new_mode:k})}catch(e){if(!lost(e))modeCard(k,why(e));return}
  await load()}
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
    <section class="card" id="prem"></section>
    <section class="card" id="access"></section>
    <details class="card fold" ${view.act?'open':''} id="act"><summary><span><b>Activity</b><small>${plural(S.length,'session')} · Net ${net(tot(C))}</small></span></summary><div class="tiles">${tile('Hosting net',net(tot(h)),plural(h.length,'session'))}${tile('Playing net',net(tot(p)),plural(p.length,'session'))}${tile('Hours',hrs.toFixed(1))}${tile('Saved players',Object.keys(P).length)}</div>
    <div class="card"><h2>Sessions</h2>${S.map(sess).join('')||'<p class="empty">No sessions yet.</p>'}</div>
    ${pl.length?`<div class="card"><h2>Players at their games</h2><table><thead><tr><th>Player</th><th>Sessions</th><th>Player net</th></tr></thead><tbody>${pl.map(x=>`<tr><td>${esc(x.n)}</td><td>${x.c}</td><td>${net(x.net)}</td></tr>`).join('')}</tbody></table></div>`:''}
    ${games.length?`<div class="card"><h2>Their games</h2><p class="muted">${games.map(g=>esc(typeof g==='string'?g:g&&g.name||'')).filter(Boolean).join(' · ')}</p></div>`:''}</details></main>`;$('#act').addEventListener('toggle',e=>{if(e.target.id==='act')view.act=e.target.open});access(a);premCard(a);scrollTo(0,0)}
/* ---- Premium for one account: one tap on, one tap off ---- */
function premCard(a,err){
  const box=$('#prem');if(!box)return;box.hidden=!on(a);if(box.hidden)return;const p=a.prem;
  box.innerHTML=`<button class="sw" role="switch" aria-checked="${p.gift}" data-a="prem"><span><b>Premium</b><small>${p.gift?'On, free, until you turn it off.':p.mode!=='paid'?'Off. Every feature is free for everyone right now.':p.plan==='trial'?`Off. Free week, ${left(p.ends)}.`:'Off. On the free plan.'}</small></span><i aria-hidden="true"></i></button><p class="err" role="alert">${esc(err||'')}</p>`}
async function setPrem(b){
  if(b.dataset.id){const id=b.dataset.id,a=data.accounts.find(x=>x.id===id),give=!a.prem.gift;b.disabled=true;b.setAttribute('aria-checked',give);await quick('admin_set_premium',{account:id,premium:give});const n=[...document.querySelectorAll('.sw')].find(x=>x.dataset.id===id);if(n)n.focus({preventScroll:true});return}
  const a=cur,give=!a.prem.gift;b.disabled=true;b.setAttribute('aria-checked',give);
  try{await rpc('admin_set_premium',{account:a.id,premium:give})}catch(e){if(!lost(e)&&location.hash==='#'+a.id)premCard(a,why(e));return}
  await load()}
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
    if(!v||v===VER||f&&/INPUT|SELECT/.test(f.tagName)||document.querySelector('[data-a=set],[data-a=mode-yes],[data-a=q-set]')||sessionStorage.getItem('lunality.tried')===v)return;
    sessionStorage.setItem('lunality.tried',v);location.replace(location.pathname+'?v='+v+location.hash)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate()});checkUpdate();
/* ---- navigation ---- */
function route(){
  if(!data)return;const id=location.hash.slice(1),acc=/^[0-9a-f-]{36}$/.test(id),next=acc?id:Object.hasOwn(TABS,id)?id:'accounts';
  if(shown&&shown!==next){Y[shown]=scrollY;view.ask=''}
  if(acc){shown=next;tabs();return account(id)}
  tab=next;overview();if(shown!==next){shown=next;scrollTo(0,Y[next]||0)}}
addEventListener('hashchange',route);
root.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='open')location.hash=b.dataset.id;else if(a==='back')location.hash=tab;else if(a==='out')signOut();
  else if(a==='ask')access(cur,true);else if(a==='ask-no')access(cur);else if(a==='set')setActive(b);
  else if(a==='mode')modeCard(b.dataset.k===data.premium.mode?'':b.dataset.k);else if(a==='mode-no')modeCard();else if(a==='mode-yes')setMode(b);else if(a==='prem')setPrem(b);
  else if(a==='q-ask'||a==='q-no'){view.ask=b.dataset.id||'';paint()}else if(a==='q-set'){const x=data.accounts.find(y=>y.id===b.dataset.id);b.disabled=true;b.textContent='Saving…';quick('admin_set_active',{account:x.id,active:x.deactivated})}
  else if(a==='refresh'&&!busy){busy=true;checkUpdate();b.disabled=true;b.textContent='Loading…';await load();busy=false;if(b.isConnected){b.disabled=false;b.textContent='Refresh';const n=$('#note');if(n)n.hidden=!n.textContent}}});
if(auth){root.innerHTML='<p class="empty">Loading…</p>';load()}else gate();
})();
