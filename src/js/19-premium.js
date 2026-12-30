/* ---- Premium: the page next to History, what's locked without it, and the plan once someone has it ----
   PREM.on: the tab shows. Off hides it and unlocks everything.
   PREM.plan: null (the free plan), {plan:'trial'} (Premium is free for everyone), {plan:'trial', ends:time} (the free first week),
   {plan:'gift'} (given to this person in the admin app), or {plan:'year'|'month', renews:time} (paid, not connected yet).
   All of it comes from the switches in the admin app: the database works out the plan (my_premium) and cloud.plan holds the last answer.
   PREM_NOW is used when there is no answer yet. To look at the other states, open the app with ?premium=free, trial, week, gift or
   member at the end of the address: it only changes what that browser tab shows, and ?premium=off ends it. */
const PREM_NOW={on:true,plan:{plan:'trial'}};
function premNow(){const a=cloud.plan;if(!a)return PREM_NOW;
  return {on:a.mode!=='off',plan:a.plan==='premium'?{plan:'gift'}:a.plan==='trial'?{plan:'trial',ends:a.ends||0}:null,ended:a.plan==='free'&&!!a.ends}}
const PREM={...premNow(),preview:false};
function premLoad(draw){if(PREM.preview)return;const k=()=>JSON.stringify([PREM.on,PREM.plan,PREM.ended]),was=k();
  Object.assign(PREM,{ended:false},premNow());if(k()===was)return;
  if(premLocked()&&S.fd&&S.ft!=='hf'){S.fd=null;renderSheet()}
  if(draw)softRender()}
const PRICE={year:['$39.99','a year'],month:['$4.99','a month']};
const premLocked=()=>PREM.on&&!PREM.plan;
const premViews=()=>PREM.on?[...VIEWS,['premium','Premium']]:VIEWS;
function premPreview(k){
  const d=new Date(),yr=d.setFullYear(d.getFullYear()+1),P={free:null,trial:{plan:'trial'},week:{plan:'trial',ends:Date.now()+5*864e5},gift:{plan:'gift'},member:{plan:'year',renews:yr}};
  PREM.preview=k in P;Object.assign(PREM,{ended:false},PREM.preview?{on:true,plan:P[k]}:premNow());
  try{if(PREM.preview)sessionStorage.setItem('lonestar.premium',k);else sessionStorage.removeItem('lonestar.premium')}catch(e){}}
try{const k=new URLSearchParams(location.search).get('premium')||sessionStorage.getItem('lonestar.premium');if(k)premPreview(k)}catch(e){}
/* what a free account can't tap: it goes to the Premium page instead. History, its filter and backups stay free */
const premStop=(act,b)=>premLocked()&&((act==='gf-open'&&b.dataset.t!=='hf')||(act==='gr-range'&&b.dataset.v!=='all')||['bd-open','p-graph','bk-csv'].includes(act));
/* the free graph always shows every night */
function premGraph(){if(premLocked()){S.gf=GF0();S.bd=null}}
const IC_LOCK='<svg class="pm-lk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const premBar=()=>!PREM.preview?'':`<div class="pm-bar" role="group" aria-label="Premium preview"><span>Preview</span>${[['free','Free'],['trial','Trial'],['member','Premium'],['off','Exit']].map(([k,l])=>`<button data-act="prem-show" data-k="${k}" class="${k===(!PREM.plan?'free':PREM.plan.renews?'member':'trial')?'on':''}">${l}</button>`).join('')}</div>`;
const premLeft=ms=>{const h=Math.ceil(ms/36e5);return h<=1?'within the hour':h<=24?`in ${h} hours`:`in ${Math.ceil(ms/864e5)} days`};
function viewPremium(){
  if(PREM.plan){const p=PREM.plan,free=!p.renews,gift=p.plan==='gift',left=p.ends?p.ends-Date.now():0,[amt,per]=PRICE[p.plan]||[];
    const row=(a,b)=>`<div><span>${a}</span><b>${b}</b></div>`;
    return `<div class="pm pm-has">${moonArt(true)}<h1>You have Premium</h1><p class="pm-sub">${p.ends?`Your free week ends ${premLeft(left)}.`:'Filters, full Stats, breakdowns and exports are all unlocked.'}</p>
      <section class="pm-plan" aria-label="Your plan">${row('Plan',gift?'Premium':free?'Free trial':p.plan==='year'?'Yearly':'Monthly')}${row('Price',free?'Free':amt+' '+per)}${row(p.ends?'Ends':'Renews',free&&!p.ends?'':dfmt(p.ends||p.renews,{month:'long',day:'numeric',year:'numeric'}))}</section>
      ${p.ends?'<p class="pm-fine">After that you’ll be on the free plan. Your sessions stay in your account.</p>':free?'':`<button class="ghostb" data-act="prem-manage">Manage subscription</button>${premMsg()}
      <p class="pm-fine">Change plan, update your card or cancel. If you cancel, you keep Premium until your renewal date.</p>`}</div>`}
  const pl=S.plan==='month'?'month':'year';
  const li=(d,t)=>`<li>${NI(d)}<span>${t}</span></li>`;
  const card=(k,l,tag,sub)=>`<button class="pm-card ${pl===k?'on':''}" data-act="prem-plan" data-k="${k}" role="radio" aria-checked="${pl===k}"><span class="pm-l">${l}${tag?`<i>${tag}</i>`:''}</span><b>${PRICE[k][0]}</b><small>${sub}</small></button>`;
  return `<div class="pm">${moonArt(true)}<h1>See the whole picture</h1><p class="pm-sub">${PREM.ended?'Your free week has ended. ':''}Premium shows what’s behind your total.</p>
    <ul>${li('<path d="M4 7h16M7 12h10M10 17h4"/>','Filter your graph by game, place or date')}
      ${li('<rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="14" width="4" height="6" rx="1"/>','Net per hour, win rate, streaks, and your best and worst nights')}
      ${li('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>','Breakdowns by week, month and location')}
      ${li('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>','Export everything to a spreadsheet')}</ul>
    <div class="pm-cards" role="radiogroup" aria-label="Choose a plan">${card('year','Yearly','Save 33%','$3.33 a month')}${card('month','Monthly','','Cancel any time')}</div>
    <button class="gf-go" data-act="prem-buy">Get Premium</button>${premMsg()}
    <p class="pm-fine">${PRICE[pl].join(' ')}. Renews until you cancel.</p></div>`;
}
const premMsg=()=>S.premMsg?`<p class="pm-msg" role="status">${esc(S.premMsg)}</p>`:'';
/* Stats on a free account: the page's shape, blurred, with no real numbers in it */
function lockedStats(){
  const t=[S.role==='play'?'Playing net':'Hosting net','Net per hour','Avg net per session','Win rate','Streak','Best session','Worst session','Avg session length','Total buy-ins','Total cash-outs'];
  return `<div class="pm-lock"><div class="kpis" aria-hidden="true">${t.map((l,i)=>`<div class="kpi"><small>${l}</small><b>${['$000','$00','00%'][i%3]}</b></div>`).join('')}</div>
    <section><span class="pm-orb" aria-hidden="true"></span><h1>Stats is part of Premium</h1><p>See your net per hour, win rate, streaks, and best and worst nights, worked out from what you’ve already logged.</p>
      <button class="gf-go" data-act="prem-open">See Premium</button><p class="pm-fine">Your nights stay free in History.</p></section></div>`;
}
function premTap(act,b){
  if(act==='prem-open'){S.premMsg='';if(S.acct){S.acct=null;renderAcct()}S.expMenu=false;if(S.view==='premium')render();else location.hash='#premium';return}
  if(act==='prem-show'){premPreview(b.dataset.k);S.premMsg='';if(!PREM.on&&S.view==='premium'){location.hash='#session';return}S.anim=true}
  if(act==='prem-plan'){S.plan=b.dataset.k;S.premMsg=''}
  if(act==='prem-buy'||act==='prem-manage')S.premMsg=PREM.preview?'Payments aren’t set up yet. This is only a preview.':'You can’t buy Premium just yet. Please check back soon.';
  render();
}
