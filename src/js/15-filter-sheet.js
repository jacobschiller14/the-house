/* ---- filter sheet top: clear all, live count, date slider, date boxes, quick ranges ---- */
const QRANGES=[['all','MAX'],['ytd','YTD'],['1y','1Y'],['6m','6M'],['3m','3M'],['1m','1M']];
const isoDay=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dayT=iso=>new Date(iso+'T12:00').getTime();
const longD=iso=>dfmt(dayT(iso),{month:'short',day:'numeric',year:'numeric'});
function gfBounds(){const all=closedSessions();if(!all.length){const t=isoDay(Date.now());return {a:t,b:t,D:0}}
  const a=isoDay(all[0].startedAt), b=isoDay(all[all.length-1].startedAt);return {a,b,D:Math.round((dayT(b)-dayT(a))/864e5)}}
function gfEff(d){const B=gfBounds();
  if(d.range==='custom')return {from:d.from||B.a,to:d.to||B.b,B};
  const [cut]=gfRange(d);let from=B.a;if(cut>-Infinity){const c=isoDay(cut);if(c>from)from=c}if(from>B.b)from=B.b;
  return {from,to:B.b,B};
}
function gfTop(d,n,N){
  const E=gfEff(d), B=E.B, lo=Math.round((dayT(E.from)-dayT(B.a))/864e5), hi=Math.round((dayT(E.to)-dayT(B.a))/864e5);
  const any=gfChips(d,true).length>0;
  const slider=B.D>0?`<div class="gf-slider" style="--lo:${lo/B.D};--hi:${hi/B.D}"><div class="gf-trk"><i></i></div>
      <input type="range" data-gfs="lo" min="0" max="${B.D}" value="${lo}" aria-label="Earliest session date" style="z-index:${lo>=B.D-1?3:2}">
      <input type="range" data-gfs="hi" min="0" max="${B.D}" value="${hi}" aria-label="Latest session date"></div>`:'';
  const box=(k,v,l)=>`<label class="gf-dbox"><span id="gf-d-${k}">${longD(v)}</span><input type="date" data-act="gf-${k}" value="${v}" min="${B.a}" max="${isoDay(Date.now())}" aria-label="${l}"></label>`;
  return `<div class="gf-topsec">
    <button class="gf-clear" data-act="gf-dreset" ${any?'':'disabled'}>Clear all filters</button>
    <p class="gf-count" id="gf-count">Chosen filters will show ${n}/${N} session${N===1?'':'s'}</p>
    <div class="gf-big">Sessions between</div>
    ${slider}
    <div class="gf-dboxes">${box('from',E.from,'From date')}${box('to',E.to,'To date')}</div>
    <div class="gf-quick">${QRANGES.map(([k,l])=>`<button class="${d.range===k?'on':''}" data-act="gf-range" data-v="${k}" aria-pressed="${d.range===k}">${l}</button>`).join('')}</div>
  </div>`;
}
function gfSlide(el,commit){
  if(!S.fd)return;const wrap=el.closest('.gf-slider'), [L,H]=wrap.querySelectorAll('input');
  let lo=+L.value,hi=+H.value;if(lo>hi){if(el===L){lo=hi;L.value=lo}else{hi=lo;H.value=hi}}
  const B=gfBounds(), iso=x=>isoDay(dayT(B.a)+x*864e5);
  wrap.style.setProperty('--lo',lo/B.D);wrap.style.setProperty('--hi',hi/B.D);
  L.style.zIndex=lo>=B.D-1?3:2;
  const f=lo===0&&hi===B.D?{range:'all',from:'',to:''}:{range:'custom',from:lo===0?'':iso(lo),to:hi===B.D?'':iso(hi)};
  Object.assign(S.fd,f);
  if(commit){renderSheet();return}
  $('#gf-d-from').textContent=longD(iso(lo));$('#gf-d-to').textContent=longD(iso(hi));
  const n=gfList(S.fd).length,N=closedSessions().length;$('#gf-count').textContent=`Chosen filters will show ${n}/${N} session${N===1?'':'s'}`;
  const ok=document.querySelector('.gf-ok');if(ok)ok.disabled=!n;
  document.querySelectorAll('.gf-quick button').forEach(b=>{b.classList.toggle('on',b.dataset.v===S.fd.range)});
}
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.gfs)gfSlide(e.target,false)});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.gfs)gfSlide(e.target,true)});
/* ---- filter sheet: player by search ---- */
function gfPStats(){/* nights and your net against each player, on the current side */
  const m={};closedSessions().forEach(s=>pEntries(s).forEach(e=>{const n=pNet(e);if(n===null)return;const r=m[e.pid]||(m[e.pid]={n:0,net:0});r.n++;r.net-=n}));return m;
}
function gfInit(name){return esc(String(name||'').trim().split(/\s+/).map(w=>w[0]||'').slice(0,2).join('').toUpperCase()||'?')}
function gfPlayerRes(o,q){
  const raw=(q||'').trim(), ql=raw.toLowerCase();if(!ql)return '';
  const st=gfPStats();
  const hl=n=>{if(!ql)return esc(n);const i=n.toLowerCase().indexOf(ql);return i<0?esc(n):esc(n.slice(0,i))+`<mark>${esc(n.slice(i,i+ql.length))}</mark>`+esc(n.slice(i+ql.length))};
  let list=o.players.map(p=>({...p,...(st[p.id]||{n:0,net:0})}));
  if(ql)list=list.filter(p=>p.name.toLowerCase().includes(ql)).sort((a,b)=>(a.name.toLowerCase().startsWith(ql)?0:1)-(b.name.toLowerCase().startsWith(ql)?0:1)||b.n-a.n||a.name.localeCompare(b.name));
  else list=list.sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));
  const shown=list.slice(0,ql?8:5);
  if(!shown.length)return `<div class="gf-pnone"><span>☆</span>No one named “${esc(raw)}” at your table</div>`;
  return `<div class="gf-plab">${ql?`${list.length} match${list.length===1?'':'es'}`:(S.role==='play'?'Your hosts':'Your regulars')}</div><div class="gf-plist">${shown.map(p=>`<button class="gf-pr" data-act="gf-pick" data-v="${p.id}"><span class="gf-av">${gfInit(p.name)}</span><span class="gf-pm"><b>${hl(p.name)}</b><small>${nights(p.n)}</small></span><span class="gf-pv ${cls(p.net)}">${money(p.net)}</span></button>`).join('')}</div>`;
}
function gfPlayerSec(d,o){
  const p=d.player!=='all'&&(o.players.find(x=>x.id===d.player)||{id:d.player,name:S.players[d.player]?.name||'Player'});
  const st=p&&(gfPStats()[p.id]||{n:0,net:0});
  const sel=p?`<div class="gf-psel"><span class="gf-av on">${gfInit(p.name)}</span><span class="gf-pm"><b>${esc(p.name)}</b><small>${nights(st.n)} · <span class="${cls(st.net)}">${money(st.net)}</span> to you</small></span><button class="gf-px" data-act="gf-player" data-v="all" aria-label="Remove player filter">×</button></div>
`:'';
  return `<div class="gf-tsec"><div class="gf-big">Player${p?'<span class="gf-tn">1</span>':''}</div>${sel}
    ${p?'':`<label class="gf-psearch"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="gf-pq" type="text" placeholder="Search your players" value="${esc(S.fdQ||'')}" autocomplete="off" aria-label="Search players" enterkeyhint="search"><button class="gf-pclr" data-act="gf-pclr" aria-label="Clear search" ${S.fdQ?'':'hidden'}>×</button></label>
    <div id="gf-pres">${gfPlayerRes(o,S.fdQ)}</div>`}</div>`;
}
document.addEventListener('input',e=>{if(e.target.id==='gf-pq'&&S.fd){S.fdQ=e.target.value;const r=$('#gf-pres');if(r)r.innerHTML=gfPlayerRes(gfOptions(),S.fdQ);const c=$('.gf-pclr');if(c)c.hidden=!S.fdQ}});
document.addEventListener('keydown',e=>{if(e.target.id==='gf-pq'&&e.key==='Enter'){e.preventDefault();const f=$('#gf-pres .gf-pr');if(f)f.click()}});
function renderSheet(){
  let root=$('#gf-root');
  if(!root){root=document.createElement('div');root.id='gf-root';document.body.appendChild(root)}
  const d=S.fd;
  const okView=(S.ft||'gf')==='hf'?'history':'graphs';
  if(d&&S.view!==okView)S.fd=null;
  if(!S.fd||S.view!==okView){root.innerHTML='';document.body.classList.remove('sheet-open');return}
  const body=root.querySelector('.gf-body'), st=body?body.scrollTop:0;
  const o=gfOptions(), n=gfList(d).length, N=closedSessions().length;
  const ck=(on,label,act,val,extra='')=>`<button class="gf-opt ${on?'on':''}" data-act="${act}" data-v="${esc(String(val))}" role="checkbox" aria-checked="${on}">${extra}<span class="gf-l">${esc(label)}</span><span class="gf-box" aria-hidden="true">${on?'✓':''}</span></button>`;
  const sec=(t,count,inner)=>`<div class="gf-sec"><div class="gf-h">${t}${count?`<span class="gf-n">${count}</span>`:''}</div>${inner}</div>`;
  const tile=(on,label,act,val)=>`<button class="gf-tile ${on?'on':''}" data-act="${act}" data-v="${esc(String(val))}" aria-pressed="${on}">${esc(label)}</button>`;
  const tsec=(t,count,cols,inner)=>`<div class="gf-tsec"><div class="gf-big">${t}${count?`<span class="gf-tn">${count}</span>`:''}</div><div class="gf-tiles ${cols}">${inner}</div></div>`;
  const chipset=(items,on,act)=>`<div class="gf-pills">${items.map(([k,l])=>`<button class="${on===k?'on':''}" data-act="${act}" data-v="${k}" aria-pressed="${on===k}">${l}</button>`).join('')}</div>`;
  const an=S.fdAnim?' anim':'';S.fdAnim=false;
  root.innerHTML=`<div class="gf-scrim${an}" data-act="gf-cancel"></div>
  <div class="gf-sheet${an}" role="dialog" aria-modal="true" aria-label="Filter">
    <div class="gf-grab"></div>
    <div class="gf-head"><button class="gf-x" data-act="gf-cancel" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><b>Filters</b><button class="gf-ok" data-act="gf-apply" aria-label="Apply filters" ${n?'':'disabled'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L19.5 7"/></svg></button></div>
    <div class="gf-body">
      ${gfTop(d,n,N)}
      ${o.games.length?tsec('Games',d.games.length,'two',o.games.map(g=>tile(d.games.includes(g),g,'gf-game',g)).join('')):''}
      ${o.locs.length?tsec('Venues',d.locs.length,'two',o.locs.map(l=>tile(d.locs.includes(l),l,'gf-loc',l)).join('')):''}
      ${o.sizes.length?tsec('Table size',d.sizes.length,'four',o.sizes.map(z=>tile(d.sizes.includes(z),z+(z===1?' player':' players'),'gf-size',z)).join('')):''}
      ${tsec('Day of week',d.days.length,'seven',[0,1,2,3,4,5,6].map(i=>tile(d.days.includes(i),DAYN[i].slice(0,3),'gf-day',i)).join(''))}
      ${o.players.length?gfPlayerSec(d,o):''}
    </div>
  </div>`;
  document.body.classList.add('sheet-open');
  const nb=root.querySelector('.gf-body'); if(nb)nb.scrollTop=st;
}

