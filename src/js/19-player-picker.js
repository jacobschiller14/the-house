/* player picker dropdown */
function dropItems(){
  const inp=$('#add-name'),root=inp&&inp.closest('[data-sid]'); if(!inp||!root)return [];
  const s=S.sessions[root.dataset.sid], here=new Set((s?.entries||[]).map(e=>e.pid));
  const q=inp.value.trim().toLowerCase(), st=playerStats();
  let L=Object.values(S.players).filter(p=>!here.has(p.id)&&(!q||p.name.toLowerCase().includes(q)));
  L.sort((a,b)=>{const sa=q&&a.name.toLowerCase().startsWith(q),sb=q&&b.name.toLowerCase().startsWith(q);if(sa!==sb)return sa?-1:1;return (st[b.id]?.last||0)-(st[a.id]?.last||0)||a.name.localeCompare(b.name)});
  const items=L.slice(0,8).map(p=>({p,sub:st[p.id]?.n?`${st[p.id].n} session${st[p.id].n>1?'s':''}`:''}));
  const raw=inp.value.replace(/\s+/g,' ').trim();
  if(raw&&!Object.values(S.players).some(p=>p.name.toLowerCase()===raw.toLowerCase()))items.push({create:raw});
  return items;
}
function openDrop(){
  const d=$('#pl-drop'),inp=$('#add-name'); if(!d||!inp)return;
  const items=dropItems(); S.dropList=items;
  if(!items.length){closeDrop();return}
  if(S.dropIx>=items.length)S.dropIx=items.length-1;
  d.innerHTML=(inp.value.trim()?'':`<div class="drop-h">Saved players</div>`)+items.map((it,i)=>it.create
    ?`<div class="opt ${i===S.dropIx?'on':''}" role="option" data-pick="${i}"><span class="av plus">+</span><span class="nm">Add “${esc(it.create)}”</span><small>new player</small></div>`
    :`<div class="opt ${i===S.dropIx?'on':''}" role="option" data-pick="${i}">${av(it.p.name)}<span class="nm">${esc(it.p.name)}</span><small>${it.sub}</small></div>`).join('');
  d.hidden=false; inp.setAttribute('aria-expanded','true');
}
function closeDrop(){const d=$('#pl-drop');if(d){d.hidden=true;d.innerHTML=''}$('#add-name')?.setAttribute('aria-expanded','false');S.dropList=null}
function pick(i){
  const it=(S.dropList||[])[i],inp=$('#add-name'),btn=$('[data-act=add]'); if(!it||!inp||!btn)return;
  inp.value=it.create||it.p.name; btn.dataset.pid=it.p?it.p.id:''; closeDrop(); btn.click(); btn.dataset.pid='';
}
function dropKey(ev){
  const L=S.dropList; if(!L||!L.length){if(ev.key==='ArrowDown'){S.dropIx=0;openDrop();ev.preventDefault();return true}return false}
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){S.dropIx=(S.dropIx+(ev.key==='ArrowDown'?1:-1)+L.length)%L.length;openDrop();ev.preventDefault();return true}
  if(ev.key==='Enter'){ev.preventDefault();pick(S.dropIx||0);return true}
  if(ev.key==='Escape'){closeDrop();return true}
  return false;
}
/* after adding a player the box stays ready for the next name, but the saved list waits until you type or tap it */
document.addEventListener('focusin',ev=>{if(ev.target.id==='add-name'){if(S.dropHold){S.dropHold=false;return}S.dropIx=0;openDrop()}});
document.addEventListener('pointerdown',ev=>{if(ev.target.id==='add-name'&&document.activeElement===ev.target){S.dropIx=0;openDrop()}});
document.addEventListener('focusout',ev=>{if(ev.target.id==='add-name')setTimeout(()=>{if(document.activeElement?.id!=='add-name')closeDrop()},120)});
document.addEventListener('mousedown',ev=>{const o=ev.target.closest('[data-pick]');if(o){ev.preventDefault();pick(+o.dataset.pick)}});
document.addEventListener('mousemove',ev=>{const o=ev.target.closest('[data-pick]');if(o&&+o.dataset.pick!==S.dropIx){S.dropIx=+o.dataset.pick;document.querySelectorAll('#pl-drop .opt').forEach((x,i)=>x.classList.toggle('on',i===S.dropIx))}});

