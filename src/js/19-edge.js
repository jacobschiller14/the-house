/* ---------- Edge calculator (Premium): what the house should have made on a finished night, next to what it did make.
   It looks back at one night and never predicts the next. Hosting sessions only. The bet details are saved on the session as
   s.edge = {bet, rounds, seats, hours, pct, kind}; they are optional, and the net rule (houseNet) doesn't use them.
   With payouts saved for the game (19-payouts.js), pct is the overall edge, side bets and limit included, and there is more, all optional:
   sides [{name, bet, pct}] and max, maxGain ($ a hand) for the breakdown, v and c (this night's swings in dollars squared) for the label, lv
   (blackjack level), and own when the host typed the edge. They are fixed when saved, so changing payouts later never changes an old night.
   V is how much one hand swings and C is how much two players' hands move together (they face the same dealer), both in bets squared.
   Checked with simulations on 2027-01-01: blackjack 1.315 and 0.483 (6 decks, basic strategy); Ultimate Texas Hold'em, in Antes, 24.6 and
   4.35 (edge came out at 2.25%, the published figure is 2.185%) ---------- */
const EDGE={bj:{n:'Blackjack',rounds:60,pct:1,V:1.32,C:.48,hint:'First bet per hand'},uth:{n:'Ultimate Texas Hold’em',rounds:30,pct:2.185,V:24.6,C:4.35,hint:'The Ante only'},other:{n:'Something else',hint:'Per round'}};
/* the three levels are for blackjack that pays 3:2 */
const EDGE_MAX={bet:1e6,rounds:600,seats:50,hours:100,pct:10000},EDGE_LV=[['Strong',.5],['Average',1],['Casual',2]];
const edgeOk=e=>!!e&&typeof e==='object'&&['bj','uth','other'].includes(e.kind)&&Object.keys(EDGE_MAX).every(k=>typeof e[k]==='number'&&(k==='pct'?Math.abs(e[k])<=EDGE_MAX.pct:e[k]>0&&e[k]<=EDGE_MAX[k]));
function edgeOf(s){
  const e=s.edge;if(isPlay(s)||!edgeOk(e)||!(s.entries||[]).length||s.entries.some(x=>pNet(x)===null))return null;
  const r=e.rounds*e.hours,k=EDGE[e.kind];
  return {exp:e.bet*r*e.seats*e.pct/100,act:houseNet(s),v:!k.V?0:isNum(e.v)&&e.v>0&&isNum(e.c)?Math.max(0,r*(e.seats*e.v+e.seats*Math.max(0,e.seats-1)*e.c)):e.bet*e.bet*r*(e.seats*k.V+e.seats*Math.max(0,e.seats-1)*k.C)}}
/* where the expected result comes from, when side bets or the limit are part of it */
const edSides=e=>(Array.isArray(e?.sides)?e.sides:[]).filter(x=>x&&typeof x.name==='string'&&isNum(x.bet)&&x.bet>0&&isNum(x.pct));
function edParts(e,exp){if(e.own)return '';const h=e.rounds*e.hours*e.seats,L=edSides(e).map(x=>[x.name,h*x.bet*x.pct/100]);if(isNum(e.maxGain)&&e.maxGain*h>=.5)L.push([`Your ${money(num(e.max),false)} limit`,h*e.maxGain]);
  if(!L.length)return '';return `<h4 class="po-h4">Where the ${edR(exp)} comes from</h4>${[['Main game',exp-L.reduce((a,x)=>a+x[1],0)],...L].map(([n,v])=>`<div class="po-ln"><span>${esc(n)}</span><b>${edR(v)}</b></div>`).join('')}`}
/* the last night of the same game that has details: where the starting values and the kind of game come from */
function edgeLast(s){const g=(s.game||'').trim().toLowerCase();
  return Object.values(S.sessions).filter(x=>x.id!==s.id&&!isPlay(x)&&edgeOk(x.edge)&&(x.game||'').trim().toLowerCase()===g).sort((a,b)=>b.startedAt-a.startedAt)[0]?.edge||null}
const edR=n=>money(Math.round(n)),edR10=n=>money(Math.round(n/10)*10);
const edTone=z=>Math.abs(z)<=1?'':z>0?'up':'dn';
const edLabel=z=>Math.abs(z)<=1?'Normal luck':Math.abs(z)>2?'Rare night':z>0?'Lucky night':'Unlucky night';
const edTop=(a,b)=>`<div class="edg-two"><div><small>Expected</small><b>${edR(a)}</b></div><div><small>Actual</small><b class="${cls(b)}">${edR(b)}</b></div></div>`;
const edBar=z=>`<div class="edg-bar" aria-hidden="true"><i class="edg-mid"></i><i class="edg-e"></i><i class="edg-dot ${edTone(z)}" style="left:${Math.max(3,Math.min(97,50+z*20)).toFixed(1)}%"></i></div><div class="edg-ax" aria-hidden="true"><span>Unlucky</span><span>Expected</span><span>Lucky</span></div>`;
const edHead=(t,c='')=>`<div class="edg-h"><h3>Edge calculator</h3>${t?`<span class="edg-pill ${c}">${t}</span>`:''}</div>`;
function edBody(L){
  if(!L.v)return edTop(L.exp,L.act)+`<p>No luck label for this game, because the app doesn’t know how much the results usually swing.</p>`;
  const sd=Math.sqrt(L.v),z=(L.act-L.exp)/sd,span=`between ${edR10(L.exp-sd)} and ${edR10(L.exp+sd)}`;
  return edTop(L.exp,L.act)+edBar(z)+`<p>${Math.abs(z)>2?'Only about 1 in 20 nights like this land this far from expected.':`About 2 in 3 nights like this land ${span}.`}</p>`}
/* what the sheet shows once there are details, and the locked example on a free account */
function edgeCard(s){
  if(isPlay(s)||!(s.entries||[]).length)return '';
  const q='Was this night luck or the edge?';
  if(premLocked())return `<section class="edg">${edHead('Example','eg')}<div class="edg-dim">${edTop(120,480)}${edBar(.45)}</div><p><b>${q}</b> ${s.edge?'Your bet details are saved. Premium shows the result.':'Premium compares your result with what the house edge would expect.'}</p><button class="ghostb" data-act="prem-open">${IC_LOCK}See Premium</button></section>`;
  const L=edgeOf(s);
  if(!L)return `<section class="edg">${edHead()}<p><b>${q}</b> ${edgeOk(s.edge)?'Fill in every cash-out to see the result again.':'Add the average bet and a few details to see what the house should have made.'}</p><div class="edg-btns"><button class="gf-go" data-act="edge-open" data-id="${s.id}">${edgeOk(s.edge)?'Edit':'Add'} bet details</button></div></section>`;
  const z=L.v?(L.act-L.exp)/Math.sqrt(L.v):0;
  return `<section class="edg">${edHead(L.v?edLabel(z):'',edTone(z))}${edBody(L)}${edParts(s.edge,L.exp)}<div class="edg-f"><span>${isNum(s.edge.v)||edSides(s.edge).length?`An estimate over ${Math.round(s.edge.rounds*s.edge.hours*s.edge.seats).toLocaleString()} hands.`:'An estimate. Side bets aren’t included.'}</span><button data-act="edge-open" data-id="${s.id}">Edit details</button></div></section>`}
/* the line under a hosted night in the History list */
function edgeLine(s){
  if(isPlay(s)||!(s.entries||[]).length)return '';
  const L=premLocked()?null:edgeOf(s),z=L&&L.v?(L.act-L.exp)/Math.sqrt(L.v):0;
  return `<button class="edg-ln" data-act="edge-view" data-id="${s.id}"><span>Edge calculator</span>${premLocked()?IC_LOCK:L?`<b class="${edTone(z)}">${L.v?edLabel(z):`Expected ${edR(L.exp)}`}</b>`:''}${IC_CHEV}</button>`}
function edgeFit(){document.querySelectorAll('.edg-two b').forEach(fitOne)}

/* ---------- the bet details sheet ---------- */
const edS=n=>String(Math.round(n*1000)/1000);
function edgeStart(f,kind,from){const k=EDGE[kind];f.kind=kind;f.bet=from?edS(from.bet):'';f.rounds=from?edS(from.rounds):k.rounds?String(k.rounds):'';f.pct=from?edS(from.pct):k.pct?String(k.pct):'';f.lv=from?.lv||payRec(f.game)?.bj?.lv||1;f.sb={};edSides(from).forEach(x=>f.sb[x.name]=edS(x.bet));
  f.mode=paySet(payRec(f.game),kind)?'auto':'std';edgeFill(f)}
/* the edge from the saved payouts at the bets typed so far; null while a box is empty or wrong */
function edgeCalc(f){const r=payRec(f.game),bet=readUsd(f.bet),b={};for(const x of paySides(r,f.kind)){b[x.name]=readUsd(f.sb[x.name]);if(isNaN(b[x.name]))return null}return payCalc(r,f.kind,bet,b,f.lv)}
function edgeFill(f){if(f.mode==='auto'){const c=edgeCalc(f);f.pct=c?c.pct.toFixed(2):''}}
function edgeSwitch(kind){const f=S.edge.f,bet=f.bet;if(kind===f.kind)return;edgeStart(f,kind);if(bet)f.bet=bet;f.was=null;edgeFill(f);S.edge.ask=false;S.edge.err=''}
/* back from the payouts page */
function edgeFresh(){const a=S.edge,f=a.f,k=payRec(f.game)?.kind;if(k&&k!==f.kind&&EDGE[k])edgeSwitch(k);if(paySet(payRec(f.game),f.kind)){if(f.mode==='std')f.mode=a.edit?'kept':'auto'}else f.mode='std';edgeFill(f);a.err=''}
const edNote=f=>f.mode==='auto'?`${f.kind==='uth'?'Of the Ante, side':'Of each bet, side'} bets and max payout included. Changes with your bets.`:f.mode==='own'?'Your own number. <button class="po-lk" data-act="edge-mine">Use my payouts</button>':f.mode==='kept'?'Saved with this night. <button class="po-lk" data-act="edge-mine">Use my payouts</button>':f.kind==='uth'?'Of the Ante, if they play perfectly. Most players give up more':f.kind==='bj'?'For 3:2 blackjack. Change it if you know yours':'Percent of each bet the house keeps';
/* a game whose whole name says what it is isn't asked about. Capitals, spaces, hyphens and apostrophes don't matter; "Free Bet Blackjack" or
   "Spanish 21" have other odds, so those are asked once. A kind the host picked before always wins (edgeLast) */
const EDGE_NAMES={ultimatetexasholdem:'uth',ultimateholdem:'uth',uth:'uth',blackjack:'bj',bj:'bj'};
function edgeKind(g){const k=String(g||'').toLowerCase().replace(/[\s\-\u2010-\u2015\u2212'\u2018\u2019\u02bc`\u00b4]/g,'');return Object.hasOwn(EDGE_NAMES,k)?EDGE_NAMES[k]:''}
/* f.mode: 'std' (no payouts saved for this game), 'auto' (the edge comes from them and follows the bets), 'own' (the host typed one) or
   'kept' (a saved night, left as it was until its bets change) */
function openEdge(id){
  const s=S.sessions[id];if(!s||isPlay(s)||premLocked())return;
  const own=edgeOk(s.edge)?s.edge:null,last=own||edgeLast(s),kind=own?own.kind:kindOf(s.game,last),f={game:s.game||'',seats:own?edS(own.seats):String((s.entries||[]).length||''),hours:own?edS(own.hours):edS(Math.max(0,Math.round((s.endedAt-s.startedAt)/36e3)/100)||''),sb:{}};
  if(kind){edgeStart(f,kind,last&&last.kind===kind?last:null);if(own&&f.mode==='auto'){f.was=own;f.mode=own.own?'own':'kept';f.pct=isNum(own.v)&&!own.own?own.pct.toFixed(2):edS(own.pct)}}else f.kind='';
  S.edge={id,f,ask:!kind,edit:!!own,anim:!S.edge};renderEdge()}
function edgeClose(){S.edge=null;renderEdge()}
function renderEdge(){
  const root=topRoot('edge-root'),a=S.edge,s=a&&S.sessions[a.id];
  if(!s){S.edge=null;root.innerHTML='';pageLock();return}
  const an=a.anim?' anim':'',top=root.querySelector('.edg-form')?.scrollTop||0;a.anim=false;
  const sheet=(name,body,foot='')=>`<div class="gf-scrim${an}" data-act="edge-close"></div><div class="gf-sheet acct ac-sheet${an}" role="dialog" aria-modal="true" aria-label="${name}"><div class="gf-grab"></div>
    <div class="gf-head"><button class="gf-x" data-act="edge-close" aria-label="Close">×</button><b>${name}</b><span style="min-width:44px"></span></div>${body}${foot}</div>`;
  if(a.view){root.innerHTML=sheet(dfmt(s.startedAt,{weekday:'short',month:'short',day:'numeric'}),`<div class="gf-body acct-body edg-view">${edgeCard(s)}</div>`);pageLock();edgeFit();return}
  const f=a.f,k=EDGE[f.kind];
  const inp=(id,l,h,pre='')=>`<label class="edg-in"><span>${l}</span><div class="edg-box">${pre?`<i>${pre}</i>`:''}<input id="ed-${id}" inputmode="decimal" autocomplete="off" maxlength="9" value="${esc(f[id])}"></div>${h?`<small>${h}</small>`:''}</label>`;
  const auto=f.mode==='auto',sides=k&&f.mode!=='std'?paySides(payRec(f.game),f.kind):[],base=auto?edS(f.lv):edS(num(f.pct)),sd=(x,i)=>`<label class="edg-in"><span>Average ${esc(x.name.replace('Ultimate ',''))}</span><div class="edg-box"><i>$</i><input id="ed-s${i}" data-n="${esc(x.name)}" inputmode="decimal" autocomplete="off" maxlength="9" value="${esc(f.sb[x.name]||'')}"></div></label>`;
  root.innerHTML=sheet('Bet details',`<div class="gf-body acct-body edg-form">
      ${a.ask?`<h3 id="ed-l1">What kind of game is “${esc(s.game||'Session')}”?</h3><div class="pills" role="radiogroup" aria-labelledby="ed-l1">${Object.keys(EDGE).map(x=>`<button class="pill ${x===f.kind?'on':''}" role="radio" aria-checked="${x===f.kind}" data-act="edge-kind" data-k="${x}">${EDGE[x].n}</button>`).join('')}</div><small class="edg-hint">Only asked once per game.</small>`:''}
      ${k?`<div class="edg-grid">${sides.length?`${inp('bet',f.kind==='uth'?'Average Ante':'Average bet',f.kind==='uth'?'':k.hint,'$')}${sides.map(sd).join('')}<small class="po-avg">For side bets, average over every hand, counting 0 when a player skips it. ${f.kind==='uth'?'The Blind is always the same as the Ante.':''}</small>`:inp('bet','Average bet',k.hint,'$')}${inp('rounds','Rounds per hour','A rough guess')}${inp('seats','Average players','In a typical round')}${inp('hours','Hours dealt','Take out any breaks')}</div>
      ${f.kind==='bj'?`<h3>How well do they play?</h3><div class="edg-seg" role="radiogroup" aria-label="How well do they play?">${EDGE_LV.map(([n,v])=>`<button class="${edS(v)===base?'on':''}" role="radio" aria-checked="${edS(v)===base}" data-act="edge-lv" data-v="${v}"><b>${n}</b><small>${v}% edge</small></button>`).join('')}</div>`:''}
      <div class="edg-pct"><div><label for="ed-pct">House edge</label><small id="ed-note">${edNote(f)}</small></div><div class="edg-box"><input id="ed-pct" inputmode="decimal" autocomplete="off" maxlength="8" value="${esc(f.pct)}"><i>%</i></div></div>${f.mode==='std'&&f.kind!=='bj'?'<button class="po-lk" data-act="pay-set">Work it out from your payouts</button>':''}`:''}
      ${a.ask?'':`<div class="edg-kind"><span>Game type: <b>${k.n}</b></span><button data-act="edge-change">Change</button></div>`}
    </div>`,`<div class="su-foot"><div class="err" id="ed-err" role="alert">${esc(a.err||'')}</div>${a.edit?'<button class="edg-txt edg-del" data-act="edge-del">Remove details</button>':''}<button class="gf-go" data-act="edge-save" ${k?'':'disabled'}>${a.edit?'Save':'See result'}</button></div>`);
  root.querySelector('.edg-form').scrollTop=a.top?0:top;a.top=false;pageLock()}
/* a comma typed as the decimal point (2,5) still means 2.5 */
const edNum=(k,v)=>num(k==='bet'?v:String(v).trim().replace(/^(\d+),(\d{1,3})$/,'$1.$2'));
/* after saving: show the result, with the list behind it up to date */
function edgeDone(s){S.edge={id:s.id,view:true};renderEdge();render()}
function edgeTap(act,b){
  const a=S.edge,s=a&&S.sessions[a.id];
  if(act==='edge-open'){openEdge(b.dataset.id);return}
  if(act==='edge-close'){edgeClose();return}
  if(act==='edge-view'){const x=S.sessions[b.dataset.id];if(!x)return;if(premLocked()||edgeOk(x.edge)){S.edge={id:x.id,view:true,anim:true};renderEdge()}else openEdge(x.id);return}
  if(!s)return;const f=a.f;
  if(act==='edge-kind'){if(b.dataset.k!==f.kind){edgeSwitch(b.dataset.k);a.ask=true}a.err=''}
  else if(act==='edge-change'){openKind(f.game,f.kind,'edge');return}
  else if(act==='edge-mine'){f.mode='auto';edgeFill(f);a.err=''}
  else if(act==='edge-lv'){f.lv=+b.dataset.v;if(f.mode==='std')f.pct=edS(f.lv);else{f.mode='auto';edgeFill(f)}a.err=''}
  else if(act==='edge-del'){delete s.edge;save('sessions',s,0);edgeClose();render();return}
  else if(act==='edge-save'){
    const e={kind:f.kind},N={bet:'average bet',rounds:'rounds per hour',seats:'average players',hours:'hours dealt',pct:'house edge'};let bad='';
    const sides=f.mode==='std'?[]:paySides(payRec(f.game),f.kind),calc=f.mode==='std'?null:edgeCalc(f),t=String(f.pct).trim().replace('−','-').replace(/^(-?\d+),(\d{1,3})$/,'$1.$2');
    for(const k of Object.keys(EDGE_MAX)){if(k==='pct')continue;const v=Math.round(edNum(k,f[k])*1000)/1000;e[k]=v;if(!bad&&!(v>0))bad=`Enter the ${N[k]}.`;else if(!bad&&v>EDGE_MAX[k])bad=`Check the ${N[k]}. That looks too high.`}
    for(const x of sides)if(!bad&&isNaN(readUsd(f.sb[x.name])))bad=`Check the average ${x.name} bet. Use a dollar amount, or leave it blank.`;
    e.pct=f.mode==='auto'?calc?.pct:f.mode==='kept'?f.was?.pct??num(t):/^-?(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN;
    if(!bad&&!isNum(e.pct))bad='Enter the house edge.';else if(!bad&&Math.abs(e.pct)>(f.mode==='own'||f.mode==='std'?1000:EDGE_MAX.pct))bad='Check the house edge. That looks too high.';
    if(bad){a.err=bad;renderEdge();return}
    const n={bet:e.bet,rounds:e.rounds,seats:e.seats,hours:e.hours,pct:Math.round(e.pct*1e4)/1e4,kind:e.kind},dp=x=>Math.round(x*1e4)/1e4;
    if(f.mode==='kept'){if(f.was)['sides','lv','v','c','own','max','maxGain'].forEach(k=>{if(f.was[k]!==undefined)n[k]=f.was[k]})}
    else if(calc){const L=calc.sides.filter(x=>x.bet>0).map(x=>({name:x.name,bet:x.bet,pct:dp(x.e*100)}));if(L.length)n.sides=L;if(f.kind==='bj')n.lv=f.lv;
      if(f.kind!=='other'){n.v=dp(calc.v);n.c=dp(calc.c)}if(f.mode==='own')n.own=true;else if(calc.max){n.max=calc.max;n.maxGain=Math.round(calc.gain*1e6)/1e6}}
    s.edge=n;save('sessions',s,0);edgeDone(s);return}
  renderEdge()}
function edgeInput(el){const a=S.edge;if(!a)return;const f=a.f,id=el.id.slice(3),side=/^s\d+$/.test(id);if(side)f.sb[el.dataset.n]=el.value;else f[id]=el.value;a.err='';const e=$('#ed-err');if(e)e.textContent='';
  /* typing over the edge makes it the host's own number; changing a bet works it out again */
  if(f.mode!=='std'){const was=f.mode;if(id==='pct')f.mode='own';else if(f.mode==='kept'&&(side||(id==='bet'&&isNum(f.was?.v))))f.mode='auto';
    if(f.mode==='auto'&&(side||id==='bet')){edgeFill(f);const p=$('#ed-pct');if(p)p.value=f.pct}if(f.mode!==was){const n=$('#ed-note');if(n)n.innerHTML=edNote(f)}if(f.kind==='bj')return}
  if(el.id==='ed-pct'){const p=edS(edNum('pct',el.value));document.querySelectorAll('[data-act=edge-lv]').forEach(x=>{const on=edS(+x.dataset.v)===p;x.classList.toggle('on',on);x.setAttribute('aria-checked',on)})}}
/* the details belong to one game: picking another game for the night puts them aside, and picking the first one again brings them back */
const edgeAside={};
function edgeGame(s,was){const k=x=>s.id+'|'+(x||'').toLowerCase();if(k(was)===k(s.game))return;
  if(s.edge)edgeAside[k(was)]=s.edge;const b=edgeAside[k(s.game)];if(b)s.edge=b;else delete s.edge}
