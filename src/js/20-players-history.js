function viewHistory(){
  if(S.editing&&S.sessions[S.editing]&&S.sessions[S.editing].status==='closed')return editor(S.sessions[S.editing],'edit');
  S.editing=null;
  if(!closedSessions().length)return `<section class="card"><div class="empty">${S.role==='play'?'No playing sessions yet. When you start a session, pick Playing.':'No hosted sessions yet.'}</div></section>`;
  const chips=gfChips(S.hf,true);
  const shown=gfList(S.hf), nShown=shown.length, tShown=shown.reduce((a,x)=>a+houseNet(x),0);
  return `<div class="hbar2"><span>${nShown} session${nShown===1?'':'s'}${chips.length&&nShown?` · <b class="${cls(tShown)}">${money(tShown)}</b>`:''}</span>
    <button class="gf-btn ${chips.length?'on':''}" data-act="gf-open" data-t="hf" aria-label="Filter${chips.length?`, ${chips.length} on`:''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>${chips.length?`<span class="gf-n">${chips.length}</span>`:''}</button></div>
    ${chips.length?`<div class="gf-chips" style="margin:-4px 0 12px">${chips.map(([k,l])=>`<button class="gf-chip" data-act="gf-clear" data-t="hf" data-k="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)}<span aria-hidden="true">×</span></button>`).join('')}</div>`:''}
    <div id="hist-list">${histList()}</div>`;
}
function histList(){
  const q='';
  const list=gfList(S.hf).reverse().filter(s=>!q||[s.game,s.location,isPlay(s)?'playing played':'hosting hosted',dfmt(s.startedAt,{month:'long',day:'numeric',year:'numeric'}),...pEntries(s).map(e=>S.players[e.pid]?.name||pn(e))].join(' ').toLowerCase().includes(q));
  if(!list.length)return `<section class="card"><div class="empty">No sessions match.</div></section>`;
  const tot=list.reduce((a,s)=>a+houseNet(s),0);
  return `<section class="card" style="padding:10px">${list.map(s=>{const n=houseNet(s);return `<div class="hist" data-act="open" data-id="${s.id}">
    <div class="d"><b>${new Date(s.startedAt).getDate()}</b><small>${dfmt(s.startedAt,{month:'short'})}</small></div>
    <div class="m"><div>${esc(s.game||'Session')}${s.location?` · <span class="muted" style="font-weight:500">${esc(s.location)}</span>`:''}</div>
    <small>${tfmt(s.startedAt)}–${tfmt(s.endedAt)} · ${dur(s.endedAt-s.startedAt)} · ${isPlay(s)?(s.hostPid?'At '+esc(S.players[s.hostPid]?.name||s.hostName||'')+'’s':'Playing'):`${(s.entries||[]).length} player${(s.entries||[]).length===1?'':'s'}`}</small></div>
    <div class="v">${tag(n)}</div></div>`}).join('')}</section>`;
}

