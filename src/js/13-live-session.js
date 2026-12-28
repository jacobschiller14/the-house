let homeBars=''; /* message bars for Home, set by render() */
/* real constellations, ten stars each, in a 236 x 100 box: name, stars, lines between them. The place in the list is the number of winning nights
   it stands for, 0 to 10. Positions come from the stars' real coordinates; the stars with the most room round them come first */
const CONSTS=[
  ['Draco',[[65.1,37.1],[150.5,51.1],[130.2,75.9],[95.4,57.4],[108.4,70.8],[160.3,21.0],[170.9,6.0],[73.1,78.0],[65.8,92.9],[78.3,94.0]],[[8,9],[9,7],[7,8],[7,0],[0,3],[3,4],[4,2],[2,1],[1,5],[5,6]]],
  ['Canis Major',[[159.7,94.0],[75.9,89.4],[160.1,20.7],[109.5,86.0],[139.9,27.9],[96.2,70.8],[103.1,55.2],[128.1,12.5],[101.1,6.0],[112.2,14.5]],[[7,2],[7,9],[9,8],[7,6],[6,5],[5,1],[5,3],[3,0],[2,4],[4,3]]],
  ['Aquila',[[128.8,56.6],[80.8,73.0],[100.8,65.3],[98.0,42.8],[102.8,32.6],[107.5,25.4],[149.3,11.4],[155.2,6.0],[149.2,90.3],[154.1,94.0]],[[4,5],[4,3],[5,6],[6,7],[4,0],[0,8],[8,9],[3,2],[2,1],[0,2]]],
  ['Taurus',[[179.1,81.2],[69.6,6.0],[56.9,33.9],[142.5,94.0],[144.0,69.1],[106.7,30.3],[111.9,54.5],[118.4,44.6],[126.3,57.7],[123.5,50.7]],[[1,5],[5,7],[7,9],[9,8],[8,6],[6,2],[8,4],[4,0],[4,3]]],
  ['Pegasus',[[62.4,6.0],[51.0,57.6],[161.7,94.0],[185.0,79.4],[113.0,61.3],[133.0,77.2],[160.6,24.4],[179.2,21.6],[115.1,15.4],[131.4,7.9]],[[0,8],[8,4],[4,1],[1,0],[4,5],[5,2],[2,3],[8,9],[8,6],[6,7]]],
  ['Gemini',[[147.0,94.0],[137.1,45.2],[103.3,16.8],[92.5,93.4],[75.2,6.0],[60.4,26.8],[90.8,62.7],[111.5,71.0],[164.8,58.6],[175.6,57.9]],[[4,2],[2,1],[1,8],[8,9],[4,5],[5,6],[6,7],[7,0],[6,3]]],
  ['Ursa Major',[[230.0,11.5],[6.0,86.1],[137.1,46.6],[141.6,73.8],[188.6,23.7],[186.0,48.2],[61.7,69.2],[38.3,66.8],[103.8,88.5],[90.0,69.8]],[[2,3],[3,8],[8,9],[9,2],[9,6],[6,7],[7,1],[2,4],[4,0],[0,5],[5,3]]],
  ['Scorpius',[[81.7,94.0],[81.5,71.6],[110.8,88.4],[113.1,58.6],[112.2,72.3],[154.5,30.0],[150.9,6.0],[154.5,16.9],[129.3,30.0],[124.0,36.4]],[[6,7],[7,5],[7,8],[8,9],[9,3],[3,4],[4,2],[2,0],[0,1]]],
  ['Cygnus',[[102.2,94.0],[62.5,6.0],[142.5,54.6],[111.9,66.1],[93.5,38.9],[75.0,26.4],[127.5,26.8],[118.1,43.9],[165.1,49.0],[173.5,50.6]],[[6,7],[7,3],[3,0],[7,4],[4,5],[5,1],[7,2],[2,8],[8,9]]],
  ['Leo',[[14.6,72.1],[73.4,38.8],[70.9,70.7],[170.3,94.0],[171.0,64.1],[152.1,45.5],[156.6,23.4],[221.4,22.6],[189.8,6.0],[200.5,19.3]],[[3,4],[4,5],[5,6],[6,8],[8,9],[9,7],[5,1],[1,0],[0,2],[2,3],[2,1]]],
  ['Orion',[[154.5,19.0],[126.7,87.3],[81.5,17.3],[89.7,94.0],[114.9,22.2],[103.8,6.0],[103.5,76.9],[107.3,51.8],[102.6,55.8],[97.6,59.1]],[[5,2],[5,4],[2,9],[4,7],[7,8],[8,9],[9,3],[7,1],[3,1],[8,6],[4,0]]]];
/* the last 10 finished nights on the side being shown (hosting or playing). How many were wins picks the constellation; each night is a star in it,
   green up, red down, and the bigger the night the bigger the star. With fewer than 10 nights the rest of the stars are still unlit */
function nightStars(){
  const play=S.role==='play',L=allClosed().filter(s=>isPlay(s)===play&&!(play&&(s.cashOut===null||s.cashOut===undefined||s.cashOut===''))).slice(-10).map(houseNet),n=L.length;
  if(!n)return {name:'',sky:''};
  const up=L.filter(v=>v>0).length,dn=L.filter(v=>v<0).length,[name,P,E]=CONSTS[up],big=Math.max(...L.map(Math.abs))||1;
  const V=L.slice().sort((a,b)=>Math.abs(b)-Math.abs(a)),t=n===1?`Last night ${play?'playing':'hosting'}`:`Last ${n} nights ${play?'playing':'hosting'}`;
  const room=P.map((p,i)=>Math.min(...P.filter((_,k)=>k!==i).map(q=>Math.hypot(p[0]-q[0],p[1]-q[1]))));
  const star=([x,y],i)=>{if(i>=n)return `<circle class="un" cx="${x}" cy="${y}" r="1.3"/>`;
    const v=V[i],k=v>0?'up':v<0?'dn':'ev',r=Math.min(1.9+3.7*Math.sqrt(Math.abs(v)/big),room[i]*.46);
    return `<g class="st ${k}"><circle class="gl" cx="${x}" cy="${y}" r="${(r*2.5).toFixed(1)}" fill="url(#cg-${k})" style="animation-delay:-${(i*1.7%4).toFixed(1)}s"/><circle class="bd" cx="${x}" cy="${y}" r="${r.toFixed(1)}"/><circle class="ct" cx="${x}" cy="${y}" r="${(r*.4).toFixed(1)}"/></g>`};
  const glow=k=>`<radialGradient id="cg-${k}" class="${k}"><stop offset=".25" stop-opacity=".75"/><stop offset="1" stop-opacity="0"/></radialGradient>`;
  return {name,sky:`<div class="cst"><svg class="cst-sky" viewBox="0 0 236 100" role="img" aria-label="${t}: ${up} up, ${dn} down. ${name}">
    <defs>${['up','dn','ev'].map(glow).join('')}</defs><path d="${E.map(([a,b])=>`M${P[a].join(' ')}L${P[b].join(' ')}`).join('')}"/>${P.map(star).join('')}</svg></div>`}}
function viewSession(){
  const s=openSession();
  if(s)return editor(s,'live');
  const night=S.past?{name:'',sky:''}:nightStars(),today=new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'});
  const play='<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="7 4 20 12 7 20 7 4"></polygon></svg>';
  return `<div class="start">
    ${S.past?`<div><button class="btn ghost sm" data-act="toggle-past">← Back</button></div>`:''}
    <div class="st-top"><div class="st-line"><div class="eyebrow st-date">${today}</div>${night.name?`<b class="st-con">${night.name}</b>`:''}</div>${homeBars?`<div class="h-bars" role="status">${homeBars}</div>`:''}</div>
    ${night.sky}
    ${S.past?`<section class="card" style="margin:0"><div class="grid">
      <label>Start time<input id="f-start" type="datetime-local" value="${S.draft?.start||toLocalInput(Date.now()-4*36e5)}"></label>
      <label>End time<input id="f-end" type="datetime-local" value="${S.draft?.end||toLocalInput(Date.now()-36e5)}"></label></div>
      <div id="past-err" class="err"></div>
      <p class="hint">No clock runs. You’ll pick the location and game next, then add players.</p></section>`:''}
    <div class="st-go"><div class="go-sys">${orbits()}<button class="go" data-act="start"><span class="go-t">${S.past?'Log session':'Start session'}</span></button></div></div>
    <button class="linkbtn" data-act="toggle-past">${S.past?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Start now instead':'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>Log a past night'}</button>
  </div>`;
}

function editor(s,mode){
  const live=mode==='live', E=s.entries||[], play=isPlay(s);
  const rows=E.map((e,i)=>`<div class="prow">
      <div class="pname">${av(pn(e))}<span class="n">${esc(pn(e))}</span><span class="pnet" id="net-${i}"></span><button class="x" title="Remove" aria-label="Remove ${esc(pn(e))}" data-act="rm" data-i="${i}">×</button></div>
      <div class="pf"><span class="lab">Buy-in</span><div class="in"><input inputmode="decimal" aria-label="Buy-in for ${esc(pn(e))}" data-f="buyIn" data-i="${i}" value="${esc(e.buyIn)}"></div>
        <div class="quick">${[20,50,100].map(a=>`<button class="btn sm" data-act="rebuy" data-i="${i}" data-amt="${a}">+${a}</button>`).join('')}</div></div>
      <div class="pf"><span class="lab">Cash-out</span><div class="in"><input inputmode="decimal" aria-label="Cash-out for ${esc(pn(e))}" data-f="cashOut" data-i="${i}" placeholder="still playing" value="${e.cashOut===null||e.cashOut===undefined?'':esc(e.cashOut)}"></div>
        <div class="quick"><button class="btn sm" data-act="bust" data-i="${i}">Busted ($0)</button></div></div>
    </div>`).join('');
  const conf=(k,label,tap)=>S.confirm===k?`<button class="btn danger" data-act="${k}">${tap}</button>`:`<button class="btn danger ghost" data-act="ask" data-k="${k}">${label}</button>`;
  return `<div data-sid="${s.id}">
  ${live?'':`<button class="btn ghost sm" data-act="back" style="margin-bottom:12px">← All sessions</button>`}
  <section class="card${live?' live-card':''}">
    <div class="row between">
      <div><div class="eyebrow">${live?'<span class="lmoon" aria-hidden="true"></span> Live session':'Editing session'}${play?' · Playing':''}</div>
      <div class="timer mono" id="timer"></div></div>
      <div class="muted" style="font-size:13px;text-align:right">${live?'Started '+tfmt(s.startedAt):dfmt(s.startedAt,{weekday:'short',month:'short',day:'numeric',year:'numeric'})}</div>
    </div>
    ${live&&!S.metaOpen?`<button class="metaline" data-act="meta-open" aria-label="Edit game, location and start time"><span>${esc(s.game||'No game')}${s.location?' · '+esc(s.location):''} · started ${tfmt(s.startedAt)}</span><b>Edit</b></button>`:''}
    <div class="grid" style="margin-top:14px${live&&!S.metaOpen?';display:none':''}">
      <label>Location<input data-meta="location" value="${esc(s.location||'')}" placeholder="—"></label>
      <label>Game<select data-meta="game" data-gamesel="${s.id}">${gameOptions(s.game)}</select></label>
      <label>Start time<input type="datetime-local" data-meta="startedAt" value="${toLocalInput(s.startedAt)}"></label>
      ${live?'':`<label>End time<input type="datetime-local" data-meta="endedAt" value="${toLocalInput(s.endedAt)}"></label>`}
    </div>${live&&S.metaOpen?`<div style="margin-top:10px"><button class="btn sm ghost" data-act="meta-close">Done</button></div>`:''}${addGameRow(s.id)}
    ${play?`<div class="sum three">
      <div><small>Your buy-ins</small><b id="sum-in"></b></div>
      <div><small>Cashed out</small><b id="sum-out"></b></div>
      <div><small>Your net</small><b id="sum-net"></b></div>
    </div>`:`<div class="sum">
      <div><small>Total buy-ins</small><b id="sum-in"></b></div>
      <div><small>Cashed out</small><b id="sum-out"></b></div>
      <div><small>Still in play</small><b id="sum-play"></b></div>
      <div><small>House net${live?' (settled)':''}</small><b id="sum-net"></b></div>
    </div>`}
  </section>
  ${play?playCards(s):`<section class="card">
    <h3>Players <span class="count">${E.length}</span></h3>
    <div class="add top">
      <div class="combo"><input id="add-name" placeholder="Player name" aria-label="Player name" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="pl-drop"><div id="pl-drop" class="drop" role="listbox" hidden></div></div>
      <input id="add-amt" inputmode="decimal" value="${esc(s.lastBuyIn??100)}" title="Starting buy-in" aria-label="Starting buy-in" placeholder="Buy-in">
      <button class="btn" data-act="add">Add player</button>
    </div>
    <div id="add-err" class="err"></div>
    ${E.length?rows:`<div class="muted" style="padding:10px 0 4px">No players yet. Add the first one above.</div>`}
  </section>`}
  ${live?(S.ending?endPanel(s):`<section class="card"><div class="row between">
      <button class="btn primary" data-act="end-start" style="flex:1;padding:14px">End session</button>
      ${conf('discard','Discard','Tap again to discard')}</div></section>`)
    :`<section class="card"><div class="row between"><span class="muted" style="font-size:13px">Changes save automatically.</span>${conf('del','Delete session','Tap again to delete')}</div></section>`}
  </div>`;
}
function playCards(s){
  const hp=s.hostPid&&S.players[s.hostPid], hn=hp?hp.name:s.hostName;
  const host=s.hostPid?`<div class="hostchip">${av(hn)}<div class="m"><b>${esc(hn)}</b><small>Your result counts in their player stats</small></div><button class="x" style="opacity:1" aria-label="Remove host" data-act="host-clear">×</button></div>`
    :`<div class="add top host">
      <div class="combo"><input id="add-name" placeholder="Host’s name" aria-label="Who’s hosting" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="pl-drop"><div id="pl-drop" class="drop" role="listbox" hidden></div></div>
      <button class="btn" data-act="add">Set host</button></div><div id="add-err" class="err"></div>`;
  return `<section class="card"><h3>Who’s hosting <span class="count" style="background:none;color:var(--muted);font-weight:500">optional</span></h3>${host}</section>
  <section class="card"><h3>Your result</h3>
    <div class="prow" style="border:0;padding-top:0">
      <div class="pname">${av('You')}<span class="n">You</span><span class="pnet" id="net-me"></span></div>
      <div class="pf"><span class="lab">Buy-in</span><div class="in"><input inputmode="decimal" aria-label="Your buy-in" data-pf="buyIn" value="${esc(s.buyIn??'')}"></div>
        <div class="quick">${[20,50,100].map(a=>`<button class="btn sm" data-act="me-rebuy" data-amt="${a}">+${a}</button>`).join('')}</div></div>
      <div class="pf"><span class="lab">Cash-out</span><div class="in"><input inputmode="decimal" aria-label="Your cash-out" data-pf="cashOut" placeholder="still playing" value="${s.cashOut===null||s.cashOut===undefined?'':esc(s.cashOut)}"></div>
        <div class="quick"><button class="btn sm" data-act="me-bust">Busted ($0)</button></div></div>
    </div></section>`;
}
function endPanel(s){
  if(isPlay(s)){const miss=s.cashOut===null||s.cashOut===undefined||s.cashOut==='';
    return `<section class="card endpanel"><h3>Close out the night</h3>
    <div class="grid"><label>End time<input type="datetime-local" id="f-end" value="${toLocalInput(Date.now())}"></label></div>
    ${miss?`<p class="warn">Enter your cash-out. Use “Busted ($0)” if you lost it all.</p>`:''}
    <p class="hint">Your final net: <b class="mono ${cls(houseNet(s))}">${money(houseNet(s))}</b></p>
    <div class="row" style="margin-top:14px"><button class="btn primary" data-act="end" ${miss?'disabled':''} style="flex:1">Close session</button>
    <button class="btn ghost" data-act="end-cancel">Keep playing</button></div></section>`}
  const missing=(s.entries||[]).filter(e=>pNet(e)===null).map(pn);
  return `<section class="card endpanel"><h3>Close out the night</h3>
    <div class="grid"><label>End time<input type="datetime-local" id="f-end" value="${toLocalInput(Date.now())}"></label></div>
    ${missing.length?`<p class="warn">Enter a cash-out for: ${missing.map(esc).join(', ')}. Use “Busted ($0)” for anyone who lost it all.</p>`:''}
    ${!(s.entries||[]).length?`<p class="warn">Add at least one player first.</p>`:''}
    <p class="hint">Final house net: <b class="mono ${cls(houseNet(s))}">${money(houseNet(s))}</b></p>
    <div class="row" style="margin-top:14px"><button class="btn primary" data-act="end" ${missing.length||!(s.entries||[]).length?'disabled':''} style="flex:1">Close session</button>
    <button class="btn ghost" data-act="end-cancel">Keep playing</button></div></section>`;
}
function refreshNumbers(){
  const root=$('[data-sid]'); if(!root)return;
  const s=S.sessions[root.dataset.sid]; if(!s)return;
  if(isPlay(s)){
    const done=!(s.cashOut===null||s.cashOut===undefined||s.cashOut===''), n=myNet(s);
    const set=(id,v,c)=>{const el=$(id);if(el){el.textContent=v;el.className=c||''}};
    set('#sum-in',money(num(s.buyIn),false));set('#sum-out',done?money(num(s.cashOut),false):'—');set('#sum-net',done?money(n):'In play',done?cls(n):'');
    const el=$('#net-me');if(el)el.innerHTML=done?`<b class="${cls(n)}">${money(n)}</b><small>${n>0?'up':n<0?'down':'even'}</small>`:`<span class="inplay">In for ${money(num(s.buyIn),false)}</span>`;
    return}
  let tin=0,tout=0,play=0;
  (s.entries||[]).forEach((e,i)=>{
    const n=pNet(e); tin+=num(e.buyIn);
    if(n===null)play+=num(e.buyIn); else tout+=num(e.cashOut);
    const el=$('#net-'+i); if(el)el.innerHTML=n===null?`<span class="inplay">In for ${money(num(e.buyIn),false)}</span>`:`<b class="${cls(-n)}">${money(-n)}</b><small>${n>0?'won':n<0?'lost':'even'}${n?' '+money(Math.abs(n),false):''}</small>`;
  });
  const set=(id,v,c)=>{const el=$(id);if(el){el.textContent=v;el.className=c||''}};
  set('#sum-in',money(tin,false));set('#sum-out',money(tout,false));set('#sum-play',money(play,false));
  const hn=houseNet(s);set('#sum-net',money(hn),cls(hn));
}
function tick(){
  const root=$('[data-sid]'),el=$('#timer');
  if(root&&el){const s=S.sessions[root.dataset.sid];if(s)el.textContent=clock((s.status==='open'?Date.now():s.endedAt)-s.startedAt)}
  refreshNumbers();
}
setInterval(()=>{const el=$('#timer'),root=$('[data-sid]');if(el&&root){const s=S.sessions[root.dataset.sid];if(s&&s.status==='open')el.textContent=clock(Date.now()-s.startedAt)}},1000);

