/* big numbers shrink until they fit their card instead of pushing the page wider */
function fitOne(el){if(el.dataset.fs0===undefined)el.dataset.fs0=el.style.fontSize||'';el.style.fontSize=el.dataset.fs0;let fs=parseFloat(getComputedStyle(el).fontSize),n=0;while(el.scrollWidth>el.clientWidth+1&&fs>12&&n++<40){fs-=1.5;el.style.fontSize=fs+'px'}}
function fitText(){document.querySelectorAll('.kpi b,.fr b,#g-total,.bd-lv,.rm-v,.sum b').forEach(fitOne)}
function renderRole(){
  let root=$('#role-root');
  if(!root){root=document.createElement('div');root.id='role-root';document.body.appendChild(root)}
  const r=S.roleAsk;
  if(!r){root.innerHTML='';if(!S.fd&&!S.acct)document.body.classList.remove('sheet-open');return}
  const an=r.anim?' anim':'';r.anim=false;
  const opt=(k,t,d,ic)=>`<button class="role-opt" data-act="role-pick" data-r="${k}"><span class="role-ic" aria-hidden="true">${ic}</span><span class="role-m"><b>${t}</b></span>${IC_CHEV}</button>`;
  root.innerHTML=`<div class="gf-scrim${an}" data-act="role-close"></div>
  <div class="gf-sheet acct${an}" role="dialog" aria-modal="true" aria-label="Hosting or playing">
    <div class="gf-grab"></div>
    <div class="gf-head"><button class="gf-x" data-act="role-close" aria-label="Close">×</button><b>${r.st?'Log a past night':'Start session'}</b><span style="min-width:44px"></span></div>
    <div class="gf-body acct-body">
      <p class="hint" style="margin:0 0 14px">${esc(r.g||'')}${r.st?' · '+dfmt(r.st,{weekday:'short',month:'short',day:'numeric'}):''}. Are you hosting or playing?</p>
      ${opt('host','Hosting','You’re the house. Track every player’s buy-ins and cash-outs.','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>')}
      ${opt('play','Playing','You’re at someone else’s table. Track just your own buy-in and cash-out.','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>')}
    </div>
  </div>`;
  document.body.classList.add('sheet-open');
}
