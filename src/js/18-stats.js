function computeStats(list){
  const nets=list.map(houseNet), n=list.length;
  const hours=list.reduce((a,s)=>a+(s.endedAt-s.startedAt)/36e5,0);
  const total=nets.reduce((a,b)=>a+b,0);
  const H=list.filter(s=>!isPlay(s)), P=list.filter(isPlay);
  const SRC=S.role==='play'?P:H;
  const drop=S.role==='play'?P.reduce((a,s)=>a+num(s.buyIn),0):H.reduce((a,s)=>a+(s.entries||[]).reduce((b,e)=>b+num(e.buyIn),0),0);
  const cashed=S.role==='play'?P.reduce((a,s)=>a+num(s.cashOut),0):H.reduce((a,s)=>a+(s.entries||[]).reduce((b,e)=>b+(pNet(e)===null?0:num(e.cashOut)),0),0);
  const hostNet=H.reduce((a,s)=>a+houseNet(s),0), playNet=P.reduce((a,s)=>a+houseNet(s),0);
  const W=nets.filter(x=>x>0).length,L=nets.filter(x=>x<0).length,T=n-W-L;
  let streak='—';
  if(n){const last=Math.sign(nets[n-1]);let k=0;for(let i=n-1;i>=0&&Math.sign(nets[i])===last;i--)k++;streak=(last>0?'W':last<0?'L':'T')+k}
  const bi=n?nets.indexOf(Math.max(...nets)):-1, wi=n?nets.indexOf(Math.min(...nets)):-1;
  const seats=H.reduce((a,s)=>a+(s.entries||[]).length,0);
  return {n,hours,total,drop,cashed,W,L,T,streak,best:bi>=0?{v:nets[bi],s:list[bi]}:null,worst:wi>=0?{v:nets[wi],s:list[wi]}:null,avgPlayers:H.length?seats/H.length:0,nH:H.length,nP:P.length,hostNet,playNet};
}

/* recent form: last 5 sessions vs all time (ignores the date filter) */
function recentForm(){
  const all=closedSessions(), N=5;
  if(all.length<2)return '';
  const last=all.slice(-N), A=computeStats(all), R=computeStats(last);
  const aAvg=A.total/A.n, rAvg=R.total/R.n;
  const aHr=A.hours?A.total/A.hours:0, rHr=R.hours?R.total/R.hours:0;
  const aWin=A.W/A.n, rWin=R.W/R.n;
  const diff=rAvg-aAvg, tol=Math.max(10,Math.abs(aAvg)*0.1);
  const enough=all.length>N;
  const v=!enough?{t:'Building history',c:'',d:`Needs ${N+1}+ sessions to compare`}
    :Math.abs(diff)<tol?{t:'About average',c:'',d:'Recent nights are in line with your usual'}
    :diff>0?{t:'Running hot',c:'pos',d:`${money(diff)} per session above your average`}
    :{t:'Running cold',c:'neg',d:`${money(diff)} per session below your average`};
  const row=(label,r,a,fmt,c)=>`<div class="fr"><span>${label}</span><b class="${c?cls(r):''}">${fmt(r)}</b></div>`;
  const pct=x=>Math.round(x*100)+'%';
  return `<div class="kpi form">
    <div class="row between" style="align-items:flex-start"><div><small>Recent form</small>
      <b class="${v.c}" style="font-size:26px">${v.t}</b></div>
      <div class="dots" aria-label="Last ${last.length} results, oldest to newest">${last.map(s=>{const n=houseNet(s);return `<div class="dot ${n>0?'w':n<0?'l':'t'}" title="${dfmt(s.startedAt)}: ${money(n)}"><i>${n>0?'W':n<0?'L':'T'}</i><small>${dfmt(s.startedAt)}</small></div>`}).join('')}</div></div>
    <div class="frs">
      ${row('Total net',R.total,A.total,money,true)}
      ${row('Avg per session',rAvg,aAvg,money,true)}
      ${row('Net per hour',rHr,aHr,money,true)}
      ${row('Win rate',rWin,aWin,pct,false)}
    </div></div>`;
}
const PSORT=[['net','Net'],['nights','Nights'],['hr','$/hr'],['win','Win %']];
const IC_CHEV='<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function playerList(prow,idle,unused){
  const k=PSORT.some(x=>x[0]===S.psort)?S.psort:'net';
  const hr=p=>p.hrs?-p.net/p.hrs:null, win=p=>p.n?p.w/p.n:null;
  const key={net:p=>-p.net,nights:p=>p.n,hr:p=>hr(p)??-1e9,win:p=>win(p)??-1};
  const dir=S.pdir==='asc'?-1:1;
  const rows=[...prow].sort((a,b)=>dir*(key[k](b)-key[k](a))||a.name.localeCompare(b.name)).concat(idle.map(p=>({id:p.id,name:p.name,n:0,bi:0,net:0,hrs:0,w:0,idle:true})));
  const total=rows.length, LIM=5, shown=S.pall||total<=LIM+1?rows:rows.slice(0,LIM);
  const hrTxt=v=>v===null?'—':`${money(v)}/hr`;
  const sub=p=>{if(p.idle)return 'No nights yet';const nn=nights(p.n)+(p.hosted===p.n?' at their game':'');
    if(k==='hr')return `${hrTxt(hr(p))} · ${nn}`;if(k==='win')return `${Math.round(win(p)*100)}% wins · ${nn}`;return nn};
  const cell=(l,v,c='')=>`<div class="pl-c"><small>${l}</small><b class="${c}">${v}</b></div>`;
  const editBlock=p=>{
    const del=!unused(p.id)?'':S.confirm==='p-del:'+p.id?`<button class="btn sm danger" data-act="p-del" data-id="${p.id}">Tap again to delete</button>`:`<button class="btn sm danger" data-act="ask" data-k="p-del:${p.id}">Delete</button>`;
    return `<div class="pl-edit"><input id="rn-name" value="${esc(S.rnDraft??p.name)}" aria-label="New name for ${esc(p.name)}" autocomplete="off"><div class="rnb"><button class="btn sm save" data-act="p-rename">Save</button><button class="btn sm ghost" data-act="p-cancel">Cancel</button>${del}</div><div id="rn-err" class="err"></div></div>`};
  const detail=p=>{
    const canEdit=S.players[p.id]&&S.canWrite;
    if(S.renaming===p.id&&S.players[p.id])return `<div class="pl-det">${editBlock(p)}</div>`;
    const grid=p.idle?'':`<div class="pl-grid">${p.hosted===p.n?cell('Hosted you',nights(p.hosted)):cell('Buy-ins',money(p.bi,false))}${cell('Their net',money(p.net),cls(p.net))}${cell('Your $/hr',hrTxt(hr(p)),cls(hr(p)||0))}${cell('Their win %',Math.round(win(p)*100)+'%')}</div>${p.hosted&&p.hosted<p.n?`<p class="hint" style="margin:8px 0 0">Includes ${nights(p.hosted)} you played at their game.</p>`:''}`;
    return `<div class="pl-det">${grid}<div class="pl-acts">${canEdit?`<button class="btn" data-act="p-edit" data-id="${p.id}">Edit name</button>`:''}${p.idle?'':`<button class="btn" data-act="p-graph" data-id="${p.id}">See their graph</button>`}</div></div>`};
  const row=p=>{const open=S.popen===p.id||S.renaming===p.id;
    return `<div class="pl ${open?'open':''} ${p.idle?'idle':''}"><button class="pl-h" data-act="p-open" data-id="${p.id}" aria-expanded="${open}">${av(p.name)}<span class="pl-m"><span class="pl-n">${esc(p.name)}</span><span class="pl-s">${sub(p)}</span></span>
      ${p.idle?'':`<span class="pl-v"><b class="${cls(-p.net)}">${money(-p.net)}</b></span>`}${IC_CHEV}</button>${open?detail(p):''}</div>`};
  return `<section class="card" style="margin-top:12px">
    <div class="row between" style="align-items:center"><h3 style="margin:0">${S.role==='play'?'By host':'By player'} <span class="count">${total}</span></h3><span class="pl-dir">${({net:['Biggest gain first','Biggest loss first'],nights:['Most nights first','Fewest nights first'],hr:['Highest $/hr first','Lowest $/hr first'],win:['Highest win % first','Lowest win % first']})[k][dir===1?0:1]}</span></div>
    <div class="pl-sort" role="group" aria-label="Sort players">${PSORT.map(([x,l])=>`<button class="${k===x?'on':''}" data-act="p-sort" data-k="${x}" aria-pressed="${k===x}">${l}${k===x?(dir===1?' ↓':' ↑'):''}</button>`).join('')}</div>
    <div class="pl-list">${shown.map(row).join('')}</div>
    ${total>shown.length?`<div class="pl-more"><button class="linkbtn" data-act="p-all">Show all ${total} players</button></div>`:S.pall&&total>LIM+1?`<div class="pl-more"><button class="btn ghost sm" data-act="p-all">Show fewer</button></div>`:''}
  </section>`;
}
function viewStats(){
  const list=inRange(closedSessions()), st=computeStats(list);
  if(!st.n)return `<section class="card"><div class="empty">${S.role==='play'?'No playing sessions yet. When you start a session, pick Playing, and your stats show up here.':'No hosted sessions yet. Stats show up after your first session ends.'}</div></section>`;
  const k=(label,val,sub,c='',hero='')=>`<div class="kpi ${hero}"><small>${label}</small><b class="${c}">${val}</b>${sub?`<span>${sub}</span>`:''}${hero?constellation(list):''}</div>`;
  const perHour=st.hours?st.total/st.hours:0, avg=st.total/st.n;
  const players={};
  list.forEach(s=>{const h=(s.endedAt-s.startedAt)/36e5;pEntries(s).forEach(e=>{const n=pNet(e);if(n===null)return;
    const p=players[e.pid]||(players[e.pid]={id:e.pid,name:S.players[e.pid]?.name||e.name,n:0,bi:0,net:0,hrs:0,w:0,hosted:0});
    p.n++;if(e.host)p.hosted++;else p.bi+=num(e.buyIn);p.net+=n;p.hrs+=h;if(n>0)p.w++})});
  const prow=Object.values(players).sort((a,b)=>a.net-b.net);
  const pst=playerStats(), unused=id=>!(pst[id]&&(pst[id].n||pst[id].open));
  const idle=S.range==='all'&&S.role!=='play'?Object.values(S.players).filter(p=>!players[p.id]&&unused(p.id)).sort((a,b)=>a.name.localeCompare(b.name)):[];
  const nameCell=p=>{
    if(S.renaming===p.id&&S.players[p.id]){
      const del=!unused(p.id)?'':S.confirm==='p-del:'+p.id?`<button class="btn sm danger" data-act="p-del" data-id="${p.id}">Tap again to delete</button>`:`<button class="btn sm danger" data-act="ask" data-k="p-del:${p.id}">Delete</button>`;
      return `<div class="rn"><div class="ptd">${av(p.name)}<input id="rn-name" value="${esc(S.rnDraft??p.name)}" aria-label="New name" autocomplete="off"></div><div class="rnb"><button class="btn sm save" data-act="p-rename">Save</button><button class="btn sm ghost" data-act="p-cancel">Cancel</button>${del}</div><div id="rn-err" class="err"></div></div>`}
    return `<div class="ptd">${S.players[p.id]&&S.canWrite?`<button class="avbtn" data-act="p-edit" data-id="${p.id}" aria-label="Edit ${esc(p.name)}" title="Edit name">${av(p.name)}<span class="avpen">${IC_PEN}</span></button>`:av(p.name)}${esc(p.name)}</div>`};
  return `  <div class="kpis">
    ${k(S.role==='play'?'Playing net':'Hosting net',money(st.total),`${st.n} session${st.n>1?'s':''} · ${st.hours.toFixed(1)} hrs`,cls(st.total),'hero')}
    ${recentForm()}
    ${k('Net per hour',money(perHour),'',cls(perHour))}
    ${k('Avg net per session',money(avg),'',cls(avg))}
    ${k('Profitability',Math.round(st.W/st.n*100)+'%','')}
    ${k('Streak',st.streak,'',st.streak[0]==='W'?'pos':st.streak[0]==='L'?'neg':'')}
    ${k(S.role==='play'?'Your buy-ins':'Total buy-ins',money(st.drop,false),'')}
    ${k(S.role==='play'?'Your cash-outs':'Total cash-outs',money(st.cashed,false),'')}
    ${k('Best session',money(st.best.v),'',cls(st.best.v))}
    ${k('Worst session',money(st.worst.v),'',cls(st.worst.v))}
    ${k('Avg session length',dur(st.hours/st.n*36e5),'')}
    ${st.nH?k('Avg players',st.avgPlayers.toFixed(1),''):''}
  </div>
  ${playerList(prow,idle,unused)}`;
}

const pn=e=>S.players[e.pid]?.name||e.name;
function playerStats(){
  const m={};
  allClosed().forEach(s=>pEntries(s).forEach(e=>{const n=pNet(e);
    const r=m[e.pid]||(m[e.pid]={n:0,net:0,last:0});r.n++;if(n!==null)r.net+=n;r.last=Math.max(r.last,s.startedAt)}));
  Object.values(S.sessions).filter(s=>s.status==='open').forEach(s=>pEntries(s).forEach(e=>{const r=m[e.pid]||(m[e.pid]={n:0,net:0,last:0});r.open=true;r.last=Math.max(r.last,s.startedAt)}));
  return m;
}
