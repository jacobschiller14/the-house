function renderHeader(){
  const el=$('#hact');if(!el)return;
  el.innerHTML=`<button class="hbtn hdots" data-act="exp-menu" aria-label="Backup and export" aria-expanded="${S.expMenu?'true':'false'}"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>`+
    (S.expMenu?`<div class="hmenu" role="menu">${acctMenu()}<button role="menuitem" data-act="exp-pick" aria-expanded="${!!S.expPick}">${IC_UP}<span>Export</span><svg class="hchev ${S.expPick?'open':''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>${S.expPick?`<div class="hexp"><button data-act="bk-json"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12v5M9.5 14.5 12 17l2.5-2.5"/></svg><b>Backup file</b></button><button data-act="bk-csv"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16M15 4v16"/></svg><b>Spreadsheet</b>${premLocked()?IC_LOCK:''}</button></div>`:''}${S.canWrite?`<label role="menuitem" class="hmi">${IC_DN}<span>Import backup</span><input type="file" id="bk-file" accept=".json,application/json" hidden></label>`:''}<div class="hsep"></div><button role="menuitemcheckbox" aria-checked="${S.skyMove}" data-act="sky-move" class="htog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z"/><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg><span>Moving background</span><span class="tgl ${S.skyMove?'on':''}" aria-hidden="true"></span></button></div>`:'');
}
function render(){
  gateSync();
  const v=(location.hash||'#session').slice(1);
  S.view=premViews().some(x=>x[0]===v)?v:'session';
  const open=openSession();
  renderHeader();
  const rnet=r=>allClosed().filter(x=>(r==='play')===isPlay(x)).reduce((a,x)=>a+houseNet(x),0);
  const rmenu=S.roleMenu?`<div class="rmenu" role="menu" aria-label="Show stats for">${[['host','Hosting','When you’re the house'],['play','Playing','At someone else’s table']].map(([r,t,d])=>{const v=rnet(r);return `<button role="menuitemradio" aria-checked="${S.role===r}" class="${S.role===r?'on':''}" data-act="role-set" data-r="${r}"><span class="rm-m"><b>${t}</b></span><span class="rm-v ${cls(v)}">${money(v)}</span><span class="rm-ck" aria-hidden="true">${S.role===r?'✓':''}</span></button>`}).join('')}</div>`:'';
  const ll=$('#logo-l');if(ll)ll.textContent=S.role==='play'?'P':'H';
  if(S.flip){S.flip=false;const lg=$('#hlogo');if(lg){lg.classList.remove('flip');void lg.offsetWidth;lg.classList.add('flip')}}
  {let t=$('#rtoast');if(S.toast){if(!t){t=document.createElement('div');t.id='rtoast';t.className='rtoast';document.body.appendChild(t)}t.textContent=S.toast}else if(t)t.remove()}
  const hl=$('#hlogo');if(hl){hl.setAttribute('aria-label',`Showing ${S.role==='play'?'playing':'hosting'} stats. Switch`);hl.setAttribute('aria-expanded',!!S.roleMenu);hl.classList.toggle('open',!!S.roleMenu)}
  const hr=$('#hrole');if(hr)hr.innerHTML=rmenu;
  $('#nav').innerHTML=`<div class="seg${PREM.on?' five':''}">`+premViews().map(([k,l])=>`<a href="#${k}" class="${S.view===k?'on':''}" ${S.view===k?'aria-current="page"':''}>${NAVIC[k==='session'&&open?'live':k]}<span>${k==='session'?(open?'Live':'Home'):l}</span>${k==='session'&&open?'<span class="live-dot"></span>':''}</a>`).join('')+'</div>';
  const tot=allClosed().reduce((a,s)=>a+houseNet(s),0);
  charts.forEach(c=>c.destroy());charts=[];
  let html='';
  if(S.mode==='local'&&!S.localOK)html+=`<div class="banner bad">This browser won’t let the app save. Your sessions will be lost when you close the page.</div>`;
  if(!S.canWrite)html+=`<div class="banner">View only: you can see the numbers but not change them.</div>`;
  /* on Home these float under the date (viewSession places them), so nothing gets pushed down */
  let bars='';
  if(S.update)bars+=`<div class="banner">A new version of the app is ready. <button class="btn sm" data-act="update">Load it</button></div>`;
  if(S.note)html+=`<div class="banner">${esc(S.note)}</div>`;
  if(S.bkMsg)bars+=`<div class="banner">${esc(S.bkMsg)} <button class="btn sm ghost" data-act="bk-dismiss">OK</button></div>`;
  if(S.view!=='session')html+=premBar();
  homeBars='';if(S.view==='session'&&!open&&!S.past)homeBars=bars;else html+=bars;
  if(S.msg){html+=`<div class="banner bad toast" role="alert">${esc(S.msg)} <button class="btn sm ghost" data-act="dismiss">OK</button></div>`;clearTimeout(S.msgT);const m=S.msg;S.msgT=setTimeout(()=>{if(S.msg===m){S.msg=null;const t=document.querySelector('.banner.toast');if(t)t.remove()}},5000)}
  if(S.mode==='loading')html+=`<div class="empty">Loading your book…</div>`;
  else html+=({session:viewSession,graphs:viewGraphs,stats:viewStats,history:viewHistory,premium:viewPremium}[S.view])();
  $('#app').innerHTML=html;
  renderSheet();
  space(S.mode!=='loading');
  document.body.classList.toggle('homefit',S.view==='session'&&!open&&!S.past&&S.mode!=='loading');
  fitVars();fitText();
  {const c=$('#app').classList;c.toggle('anim',!!S.anim);c.toggle('sl-r',!!S.anim&&S.slide==='r');c.toggle('sl-l',!!S.anim&&S.slide==='l');S.anim=false;S.slide=''}
  if(!S.canWrite)$('#app').querySelectorAll('input,select,button[data-act]:not([data-act=range]):not([data-act=persp]):not([data-act=dismiss]):not([data-act=back]):not([data-act=open])').forEach(el=>el.disabled=true);
  if(S.view==='graphs'&&!S.bd&&S.mode!=='loading')drawCharts();
  tick();
}

