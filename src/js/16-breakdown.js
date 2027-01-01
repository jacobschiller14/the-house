/* ---- Graphs · break it down: by week, by month, by location ---- */
const BDM=[['net','Net'],['n','Sessions'],['hrs','Hours played'],['nph','Net per hour'],['avg','Avg per session'],['win','Win rate'],['bi','Buy-ins'],['co','Cash-outs']];
const bdHrs=s=>(s.endedAt-s.startedAt)/36e5;
const bdBI=s=>isPlay(s)?num(s.buyIn):(s.entries||[]).reduce((a,e)=>a+num(e.buyIn),0);
const bdCO=s=>isPlay(s)?num(s.cashOut):(s.entries||[]).reduce((a,e)=>a+(pNet(e)===null?0:num(e.cashOut)),0);
function bdAgg(items){/* items: [{s,v}] */
  const n=items.length, net=items.reduce((a,x)=>a+x.v,0), hrs=items.reduce((a,x)=>a+bdHrs(x.s),0);
  return {n,net,hrs,nph:hrs?net/hrs:0,avg:n?net/n:0,win:n?items.filter(x=>x.v>0).length/n:0,bi:items.reduce((a,x)=>a+bdBI(x.s),0),co:items.reduce((a,x)=>a+bdCO(x.s),0)};
}
function bdFmt(a,m){
  if(!a||!a.n)return {t:'—',c:'muted'};
  const v=a[m];
  if(m==='net'||m==='avg')return {t:money(v),c:cls(v)};
  if(m==='nph')return {t:money(Math.round(v*100)/100),c:cls(v)};
  if(m==='n')return {t:String(v),c:''};
  if(m==='hrs')return {t:(Math.round(v*10)/10).toLocaleString(),c:''};
  if(m==='win')return {t:Math.round(v*100)+'%',c:''};
  return {t:money(v,false),c:''};
}
const bdWeek=t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-d.getDay());return d};
/* days are counted on the calendar, not in 24-hour blocks: when the clocks change a day is 23 or 25 hours long */
const bdPlus=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d};
/* Week 1 starts on the first Sunday of the year; a week belongs to the year its Sunday is in. d is that Sunday */
const bdWeekNo=d=>Math.floor(Math.round((d-new Date(d.getFullYear(),0,1))/864e5)/7)+1;
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function bdGroups(kind,pts){
  if(kind==='loc'){const m={};pts.forEach(x=>{const k=(x.s.location||'').trim()||'No location';(m[k]||(m[k]=[])).push(x)});return m}
  const m={};pts.forEach(x=>{let k;if(kind==='week')k=+bdWeek(x.s.startedAt);else{const d=new Date(x.s.startedAt);k=d.getFullYear()*100+d.getMonth()}(m[k]||(m[k]=[])).push(x)});return m;
}
function bdList(pts){
  const best=kind=>{const g=bdGroups(kind,pts);let bk=null,bv=-Infinity;Object.entries(g).forEach(([k,v])=>{const t=v.reduce((a,x)=>a+x.v,0);if(t>bv){bv=t;bk=k}});return [bk,bv]};
  const sh={month:'short',day:'numeric'};
  const [wk,wv]=best('week'),[mk,mv]=best('month'),[lk,lv]=best('loc');
  const wd=new Date(+wk),we=bdPlus(+wk,6);
  const IC={week:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',month:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2"/>',loc:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'};
  const row=(k,t,sub,v)=>`<button class="bd-row" data-act="bd-open" data-k="${k}"><span class="bd-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg></span><span class="bd-m"><b>${t}</b></span>${premLocked()?IC_LOCK:IC_CHEV}</button>`;
  return `<section class="card bd-card">
    ${row('week','By week',`Best: ${dfmt(wd,sh)} – ${wd.getMonth()===we.getMonth()?we.getDate():dfmt(we,sh)}`,wv)}
    ${row('month','By month',`Best: ${MONTHS[+mk%100]}${Math.floor(+mk/100)!==new Date().getFullYear()?' '+Math.floor(+mk/100):''}`,mv)}
    ${row('loc','By location',`Best: ${esc(lk)}`,lv)}</section>`;
}
function viewBreakdown(){
  const kind=S.bd, pts=series(), m=S.bdm||'net', ml=(BDM.find(x=>x[0]===m)||BDM[0])[1];
  const title={week:'By week',month:'By month',loc:'By location'}[kind];
  const chips=gfChips(S.gf);
  const head=`<div class="bd-top"><button class="bd-back" data-act="bd-back" aria-label="Back to Graphs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><h2>${title}</h2><span class="bd-side">${S.role==='play'?'Playing':'Hosting'}${chips.length?' · filtered':''}</span></div>`;
  if(!pts.length)return head+`${closedSessions().some(s=>isPlay(s)===(S.role==='play'))?`<section class="card"><div class="empty">No sessions to show yet.</div></section>`:noSessions('graphs')}`;
  const g=bdGroups(kind,pts);
  if(kind==='loc'){
    const medal=['gold','silver','bronze'];
    const list=Object.entries(g).map(([k,v])=>[k,bdAgg(v)]).sort((a,b)=>b[1].net-a[1].net);
    return head+list.map(([k,a],i)=>{const r=(l,mm)=>{const f=bdFmt(a,mm);return `<div class="bd-sr"><span>${l}</span><b class="${f.c}">${f.t}</b></div>`};
      return `<section class="card bd-loc"><div class="bd-lh"><span class="bd-rank ${medal[i]||''}">${i+1}</span><b>${esc(k)}</b><span class="bd-lv ${cls(a.net)}">${money(a.net)}</span></div>
      ${r('Net per hour','nph')}${r('Avg per session','avg')}${r('Hours played','hrs')}${r('Win rate','win')}${r('Sessions','n')}</section>`}).join('');
  }
  const bar=`<section class="card bd-mbar"><span>Showing</span><b>${ml}</b><button class="bd-chg" data-act="bd-metric"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/></svg>Change</button></section>`;
  // rows grouped by year, newest first
  const years={};let rows=[];
  if(kind==='week'){
    const first=bdWeek(Math.min(...pts.map(x=>x.s.startedAt))), last=bdWeek(Date.now());
    for(let d=new Date(last);d>=first;d.setDate(d.getDate()-7))rows.push({k:+d,y:d.getFullYear(),d:new Date(d)});
  }else{
    const ys=[...new Set(pts.map(x=>new Date(x.s.startedAt).getFullYear()))].sort((a,b)=>b-a);
    ys.forEach(y=>{for(let mo=11;mo>=0;mo--)rows.push({k:y*100+mo,y,mo})});
  }
  rows.forEach(r=>(years[r.y]||(years[r.y]=[])).push(r));
  const yk=Object.keys(years).sort((a,b)=>b-a), open=S.bdYears||{[yk[0]]:true};
  const sh={month:'short',day:'numeric'};
  return head+bar+yk.map(y=>{
    const items=years[y].flatMap(r=>g[r.k]||[]), ya=bdFmt(bdAgg(items),m), isOpen=!!open[y];
    const body=isOpen?years[y].map((r,i)=>{const it=g[r.k], a=it?bdAgg(it):null, f=bdFmt(a,m);
      if(kind==='week'){const e=bdPlus(r.d,6);
        return `<div class="bd-wr ${i%2?'':'alt'}"><b>Week ${bdWeekNo(r.d)}</b><span>${dfmt(r.d,sh)} – ${dfmt(e,sh)}</span><em class="${f.c}">${f.t}</em></div>`}
      return `<div class="bd-mr ${i%2?'':'alt'}"><b>${MONTHS[r.mo]}</b><span>${a?nights(a.n):''}</span><em class="${f.c}">${f.t}</em></div>`}).join(''):'';
    return `<section class="card bd-year"><button class="bd-yh" data-act="bd-year" data-y="${y}" aria-expanded="${isOpen}"><b>${y}</b><em class="${ya.c}">${ya.t}</em>${IC_CHEV}</button>${body}</section>`}).join('');
}
function renderBdSheet(){
  let root=$('#bd-root');
  if(!root){root=document.createElement('div');root.id='bd-root';document.body.appendChild(root)}
  if(!S.bdSheet){root.innerHTML='';if(!S.fd&&!S.acct&&!S.roleAsk)document.body.classList.remove('sheet-open');return}
  const an=S.bdSheet==='anim'?' anim':'';S.bdSheet=true;const m=S.bdm||'net';
  root.innerHTML=`<div class="gf-scrim${an}" data-act="bd-close"></div>
  <div class="gf-sheet acct${an}" role="dialog" aria-modal="true" aria-label="What to show">
    <div class="gf-grab"></div>
    <div class="gf-head"><button class="gf-x" data-act="bd-close" aria-label="Close">×</button><b>Show ${S.bd==='week'?'by week':'by month'}</b><span style="min-width:44px"></span></div>
    <div class="gf-body acct-body">${BDM.map(([k,l])=>`<button class="bd-opt ${k===m?'on':''}" data-act="bd-m" data-m="${k}"><b>${l}</b>${k===m?'<span>✓</span>':''}</button>`).join('')}</div>
  </div>`;
  document.body.classList.add('sheet-open');
}
