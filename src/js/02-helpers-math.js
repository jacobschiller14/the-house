/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const num=v=>{const n=parseFloat(String(v).replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const amt=v=>Math.max(0,Math.round(num(v)*100)/100);/* money typed by the user: never negative, cents at most */
const money=(n,sign=true)=>{n=Math.round(n*100)/100;const a='$'+Math.abs(n).toLocaleString(undefined,Number.isInteger(n)?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2});return n<0?'-'+a:(sign&&n>0?'+'+a:a)};
const cls=n=>n>0?'pos':n<0?'neg':'';
const toLocalInput=ms=>{const d=new Date(ms);return new Date(ms-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
const fromLocalInput=v=>{const t=new Date(v).getTime();if(!isFinite(t))return null;return v===toLocalInput(Date.now())?Date.now():t};
const dur=ms=>{ms=Math.max(0,ms);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h+'h '+String(m).padStart(2,'0')+'m'};
const clock=ms=>{ms=Math.max(0,ms);const s=Math.floor(ms/1e3);return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map((x,i)=>i?String(x).padStart(2,'0'):x).join(':')};
const dfmt=(ms,o)=>new Date(ms).toLocaleDateString(undefined,o||{month:'short',day:'numeric'});
/* "8–11:30 PM", "9 PM–1 AM": a time range short enough for one line. 24-hour clocks keep their full times */
const trange=(a,b)=>{const f=t=>{const m=tfmt(t).match(/^(.*?)(?::00)?([\s\u202f]*[ap]\.?m\.?)$/i);return m?[m[1],m[2]]:[tfmt(t),'']},x=f(a),y=f(b);return x[0]+(x[1]===y[1]?'':x[1])+'–'+y[0]+y[1]};
const tfmt=ms=>new Date(ms).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
const clone=o=>JSON.parse(JSON.stringify(o));
const av=name=>`<span class="av" aria-hidden="true">${esc(String(name||'').trim().split(/\s+/).map(w=>w[0]||'').slice(0,2).join('').toUpperCase()||'?')}</span>`;
const tag=n=>`<span class="tag ${cls(n)}">${money(n)}</span>`;
/* Stats hero chart: each session is a star joined by thin lines, a bright star for today, peak and low marked */
function constellation(list){
  const vals=cumul(list);if(vals.length<2)return '';
  const h=136,pt=20,pb=28,n=vals.length,min=Math.min(0,...vals),max=Math.max(0,...vals),rg=max-min||1;
  const X=i=>2+i/(n-1)*96, Y=v=>pt+(h-pt-pb)*(1-(v-min)/rg);
  const d=vals.map((v,i)=>(i?'L':'M')+X(i).toFixed(2)+' '+Y(v).toFixed(1)).join(' ');
  let seed=n*9301+Math.round(Math.abs(vals[n-1]))%997;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const dust=Array.from({length:34},()=>`<i class="cs-dust" style="left:${(rnd()*100).toFixed(1)}%;top:${(rnd()*h).toFixed(0)}px;opacity:${(.15+rnd()*.35).toFixed(2)};width:${rnd()<.3?2:1}px;height:${rnd()<.3?2:1}px"></i>`).join('');
  const stars=vals.map((v,i)=>{if(!i||i===n-1)return '';const win=v-vals[i-1]>=0;
    return `<i class="cs-star ${win?'':'lo'}" style="left:${X(i).toFixed(2)}%;top:${Y(v).toFixed(1)}px;animation-delay:${(-rnd()*4).toFixed(1)}s"></i>`}).join('');
  const hi=vals.indexOf(Math.max(...vals)), lo=vals.indexOf(Math.min(...vals));
  const tag=(i,txt,c,up)=>{const x=X(i),al=x>80?'r':x<20?'l':'c';return `<span class="cs-tag ${al} ${c}" style="left:${x.toFixed(2)}%;top:${(Y(vals[i])+(up?-24:10)).toFixed(1)}px">${txt}</span>`};
  const tags=(vals[hi]>0&&hi>0?tag(hi,'Peak '+money(vals[hi]),'pos',true):'')+(vals[lo]<0?tag(lo,'Low '+money(vals[lo]),'neg',false):'');
  const wins=list.filter(x=>houseNet(x)>0).length, short={month:'short',day:'numeric'};
  return `<div class="cs" aria-hidden="true" style="height:${h}px">${dust}
    <svg viewBox="0 0 100 ${h}" preserveAspectRatio="none"><line x1="0" x2="100" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="cs-zero" vector-effect="non-scaling-stroke"/>
    <path d="${d}" class="cs-line" vector-effect="non-scaling-stroke"/></svg>
    <i class="cs-first" style="left:${X(0)}%;top:${Y(0).toFixed(1)}px"></i>${stars}
    <span class="cs-now" style="left:${X(n-1)}%;top:${Y(vals[n-1]).toFixed(1)}px"><svg viewBox="-12 -12 24 24"><path d="M0 -12 L2 -2 L12 0 L2 2 L0 12 L-2 2 L-12 0 L-2 -2 Z"/></svg></span>${tags}</div>
  <div class="cs-foot"><span>${dfmt(list[0].startedAt,short)}</span><span>${dfmt(list[list.length-1].startedAt,short)}</span></div>`;
}
function spark(vals,h=64){
  if(vals.length<2)return '';
  const W=600,min=Math.min(0,...vals),max=Math.max(0,...vals),rg=max-min||1,p=4;
  const xy=vals.map((v,i)=>[i/(vals.length-1)*W,p+(h-2*p)*(1-(v-min)/rg)]);
  const d=xy.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' ');
  const z=(p+(h-2*p)*(1-(0-min)/rg)).toFixed(1), last=xy[xy.length-1];
  return `<svg class="spark" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <path d="${d} L${W} ${h} L0 ${h}Z" fill="var(--fill)"/>
    <line x1="0" x2="${W}" y1="${z}" y2="${z}" stroke="var(--line2)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>
    <path d="${d}" fill="none" stroke="var(--line-c)" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <circle cx="${last[0]-3}" cy="${last[1]}" r="3" fill="var(--line-c)"/></svg>`;
}
const cumul=list=>{let r=0;return [0,...list.map(s=>r+=houseNet(s))]};

const pNet=e=>(e.cashOut===null||e.cashOut===undefined||e.cashOut==='')?null:num(e.cashOut)-num(e.buyIn);
const isPlay=s=>s&&s.role==='play';
const myNet=s=>(s.cashOut===null||s.cashOut===undefined||s.cashOut==='')?0:num(s.cashOut)-num(s.buyIn);
/* your net for a session: hosting = minus what the players won; playing = your cash-out minus your buy-ins */
const houseNet=s=>isPlay(s)?myNet(s):(s.entries||[]).reduce((a,e)=>{const n=pNet(e);return n===null?a:a-n},0);
/* people in a session for player stats. When you play, the host counts as one: their net vs you is minus yours */
function pEntries(s){
  if(!isPlay(s))return s.entries||[];
  if(!s.hostPid)return [];
  const done=!(s.cashOut===null||s.cashOut===undefined||s.cashOut==='');
  return [{pid:s.hostPid,name:s.hostName,buyIn:0,cashOut:done?-myNet(s):null,host:true}];
}
const openSession=()=>Object.values(S.sessions).find(s=>s.status==='open');
const allClosed=()=>Object.values(S.sessions).filter(s=>s.status==='closed'&&s.endedAt).sort((a,b)=>a.startedAt-b.startedAt);
/* Stats, Graphs and History show one side at a time: what you picked from the Stats tab (hosting or playing) */
const closedSessions=()=>allClosed().filter(s=>(S.role==='play')===isPlay(s));
function inRange(list){
  const now=Date.now(),r=S.range;
  if(r==='all')return list;
  const cut=r==='ytd'?new Date(new Date().getFullYear(),0,1).getTime():now-(r==='90'?90:30)*864e5;
  return list.filter(s=>s.startedAt>=cut);
}

