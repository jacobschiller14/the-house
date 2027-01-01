function viewHistory(){
  if(S.editing&&S.sessions[S.editing]&&S.sessions[S.editing].status==='closed')return editor(S.sessions[S.editing],'edit');
  S.editing=null;
  if(!closedSessions().length)return noSessions('history');
  const chips=gfChips(S.hf,true);
  const shown=gfList(S.hf), nShown=shown.length, tShown=shown.reduce((a,x)=>a+houseNet(x),0);
  return `<div class="hbar2"><span>${nShown} session${nShown===1?'':'s'}${chips.length&&nShown?` · <b class="${cls(tShown)}">${money(tShown)}</b>`:''}</span>
    <button class="gf-btn ${chips.length?'on':''}" data-act="gf-open" data-t="hf" aria-label="Filter${chips.length?`, ${chips.length} on`:''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>${chips.length?`<span class="gf-n">${chips.length}</span>`:''}</button></div>
    ${chips.length?`<div class="gf-chips" style="margin:-4px 0 12px">${chips.map(([k,l])=>`<button class="gf-chip" data-act="gf-clear" data-t="hf" data-k="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)}<span aria-hidden="true">×</span></button>`).join('')}</div>`:''}
    <div id="hist-list">${histList()}</div>`;
}
/* sessions grouped by month, newest first */
function histList(){
  const list=gfList(S.hf).reverse();
  if(!list.length)return `<section class="card"><div class="empty">No sessions match.</div></section>`;
  const y=new Date().getFullYear(),G=[];
  list.forEach(s=>{const d=new Date(s.startedAt),k=d.getFullYear()*12+d.getMonth();if(!G.length||G[G.length-1].k!==k)G.push({k,t:dfmt(s.startedAt,d.getFullYear()===y?{month:'long'}:{month:'long',year:'numeric'}),L:[]});G[G.length-1].L.push(s)});
  const row=s=>{const n=houseNet(s),k=(s.entries||[]).length,host=isPlay(s)&&s.hostPid?S.players[s.hostPid]?.name||s.hostName||'':'';
    const who=isPlay(s)?(host?`hosted by ${host}`:'playing'):`${k} player${k===1?'':'s'}`,sub=[s.location,lasted(s),who].filter(Boolean).join(', ');
    return `<div class="hist" data-act="open" data-id="${s.id}"><div class="d"><b>${new Date(s.startedAt).getDate()}</b><small>${dfmt(s.startedAt,{weekday:'short'})}</small></div>
      <div class="m"><div>${esc(s.game||'Session')}</div><small>${esc(sub)}</small></div><b class="v ${cls(n)}">${money(n)}</b></div>${edgeLine(s)}`};
  return G.map((g,i)=>`<section class="hm" style="--i:${Math.min(i,6)}"><h3>${g.t}</h3><div class="hm-c">${g.L.map(row).join('')}</div></section>`).join('');
}
