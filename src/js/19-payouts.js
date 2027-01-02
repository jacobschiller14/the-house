/* ---------- Payouts (Premium): what each of the host's games pays, and the house edge that comes from it. Opened from the menu as
   "Edge calculator". One record per game in S.payouts, synced like players and sessions (col 'payouts'):
   {id, game, kind, max, uth:{blind,trips,pairs}, bj:{pays,lv}, bets:[{name,rows:[{n,pay,ch}],push}], ex:[ante,trips,pairs]}
   A payout is "to 1": 8 wins $8 on a $1 bet. null is not filled in yet and -1 doesn't pay (pairs only). ch and push are chances, 0 to 1.
   The app keeps the payouts, never the edge. The net rule doesn't use any of this ---------- */
const HANDS=['Royal flush','Straight flush','Four of a kind','Full house','Flush','Straight','Three of a kind'],HAND_N=[4324,37260,224848,3473184,4047644,6180020,6461620],HAND_ALL=133784560;
const PAIRS=['Pocket 2s to 10s','JJ','QQ','KK','AA','AJo','AJs','AQo','AQs','AKo','AKs'],PAIR_N=[54,6,6,6,6,12,4,12,4,12,4],PAIR_ALL=1326;
const UTH_STD={blind:[500,50,10,3,1.5,1],trips:[50,40,30,8,6,5,3]},UTH_EDGE=.02185,TRIPS='Trips',UPB='Ultimate Pairs Bonus';
/* the chance a player has blackjack and the dealer doesn't (6 decks) */
const BJ_NAT=.04532;
const PO_MAX=1e5;
/* ids start with g_ because older versions of the app take any record with the id "games" for the list of games */
const payKey=g=>'g_'+String(g||'').replace(/\s+/g,' ').trim().toLowerCase().slice(0,90);
const payRec=g=>(S.payouts||{})[payKey(g)]||null;
const isNum=x=>typeof x==='number'&&isFinite(x);
const goodPay=x=>isNum(x)&&x>=-1&&x<=PO_MAX;
const payBetOk=b=>!!b&&Array.isArray(b.rows)&&b.rows.length>0&&b.rows.every(r=>r&&goodPay(r.pay)&&isNum(r.ch)&&r.ch>0)&&b.rows.reduce((a,r)=>a+r.ch,+b.push||0)<=1+1e-9;
/* has this game payouts to work with? A record can also hold only the kind of game the host picked */
function paySet(rec,kind){if(!rec)return false;
  if(kind==='uth')return !!rec.uth&&['blind','trips'].every(k=>Array.isArray(rec.uth[k])&&rec.uth[k].length===UTH_STD[k].length&&rec.uth[k].every(goodPay));
  if(kind==='bj')return !!rec.bj&&goodPay(rec.bj.pays);
  return kind==='other'&&payBetOk((rec.bets||[])[0])}
const pairsFull=p=>Array.isArray(p)&&p.length===PAIRS.length&&p.every(goodPay);
function betStats(b){const win=b.rows.reduce((a,r)=>a+r.ch,0),lose=Math.max(0,1-win-(+b.push||0)),e=lose-b.rows.reduce((a,r)=>a+r.ch*r.pay,0);
  return {e,v:lose+b.rows.reduce((a,r)=>a+r.ch*r.pay*r.pay,0)-e*e,over:(bet,L)=>L>0?b.rows.reduce((a,r)=>a+r.ch*Math.max(0,r.pay*bet-L),0):0}}
const tripsEdge=t=>1-HAND_N.reduce((a,n,i)=>a+n*(t[i]+1),0)/HAND_ALL,pairsEdge=p=>1-PAIR_N.reduce((a,n,i)=>a+n*(p[i]+1),0)/PAIR_ALL;
/* the side bets a game has, in order: {name, e} where e is the house edge of that bet alone */
function paySides(rec,kind){if(!paySet(rec,kind))return [];const L=[];
  if(kind==='uth'){L.push({name:TRIPS,e:tripsEdge(rec.uth.trips)});if(pairsFull(rec.uth.pairs))L.push({name:UPB,e:pairsEdge(rec.uth.pairs)})}
  (rec.bets||[]).slice(kind==='other'?1:0).forEach(b=>{if(payBetOk(b))L.push({name:b.name,e:betStats(b).e,own:b})});return L}
let uthTab=null;
function uthData(){if(uthTab)return uthTab;const rows=UTH_P.split(' ').map(x=>[+x[0],+x[1],+x[2],+x[3],x.charCodeAt(4)-97,+x.slice(5)]),v=UTH_X.split(' ').map(Number),X=[];let n=0;
  for(let i=0;i<25;i++)X.push([]);for(let i=0;i<25;i++)for(let j=i;j<25;j++)X[i][j]=X[j][i]=v[n++];
  const win=UTH_STD.blind.map((_,h)=>rows.reduce((a,r)=>a+(r[0]===h&&r[1]<3&&r[2]===0?r[5]:0),0)),t={rows,X,win},z=rows.map(r=>[uthMain(r,UTH_STD.blind),r[5]]),m=z.reduce((a,[x,p])=>a+x*p,0);
  t.v0=z.reduce((a,[x,p])=>a+x*x*p,0)-m*m;return uthTab=t}
/* what one hand of the main game wins or loses, in Antes. Ante and Play pay 1 to 1; the Ante is returned if the dealer has less than a pair */
function uthMain([h,r,res,q],bl){const p=[4,2,1,0][r];return r===3?-2:res===0?p+q+(h<6?bl[h]:0):res===1?0:-p-1-q}
/* the whole game at these bets: {pct of the main bet, all (pct of everything bet before the cards: Ante, Blind and side bets), put (those dollars), main, sides:[{name,bet,e}], gain (the limit, $ a hand), cut, v, c}.
   v and c are how much a player's hand swings, and moves with another player's, in dollars squared. bets: {[side name]: dollars} */
function payCalc(rec,kind,bet,bets={},lv){
  if(!paySet(rec,kind)||!(bet>0))return null;
  const L=isNum(rec.max)&&rec.max>0?rec.max:0,sides=paySides(rec,kind).map(s=>({...s,bet:Math.max(0,+bets[s.name]||0)}));
  let main,gain=0,v=0,c=0;const cut={},own=sides.filter(s=>s.own);
  if(kind==='uth'){
    const D=uthData(),bl=rec.uth.blind,tr=rec.uth.trips,pb=pairsFull(rec.uth.pairs)?rec.uth.pairs:PAIRS.map(()=>-1),T=sides.find(s=>s.name===TRIPS).bet,B=sides.find(s=>s.name===UPB&&!s.own)?.bet||0;
    main=UTH_EDGE-D.win.reduce((a,w,i)=>a+w*(bl[i]-UTH_STD.blind[i]),0);let m=0,m2=0;
    for(const r of D.rows){const w=uthMain(r,bl)*bet,t=r[0]<7?tr[r[0]]:-1,b=r[4]?pb[r[4]-1]:-1,won=(r[1]<3&&r[2]===0?w:0)+Math.max(0,t)*T+Math.max(0,b)*B,x=L&&won>L?won-L:0;
      if(x){gain+=r[5]*x;cut[r[0]]=Math.max(cut[r[0]]||0,won)}const y=w+t*T+b*B-x;m+=r[5]*y;m2+=r[5]*y*y}
    v=m2-m*m+(EDGE.uth.V-D.v0)*bet*bet;
    const a=[bet,...bl.map((x,i)=>bet*(x-UTH_STD.blind[i])),...tr.map(x=>T*(x+1)),...pb.map(x=>B*(x+1))];for(let i=0;i<25;i++)if(a[i])for(let j=0;j<25;j++)c+=a[i]*a[j]*D.X[i][j];
    c+=(EDGE.uth.C-D.X[0][0])*bet*bet}
  else if(kind==='bj'){const p=rec.bj.pays;main=(lv||rec.bj.lv||1)/100+BJ_NAT*(1.5-p);if(L)gain+=BJ_NAT*Math.max(0,p*bet-L);v=bet*bet*(EDGE.bj.V+BJ_NAT*(p*p-2.25));c=bet*bet*EDGE.bj.C}
  else{const s=betStats(rec.bets[0]);main=s.e;gain+=s.over(bet,L)}
  own.forEach(s=>{const t=betStats(s.own);gain+=t.over(s.bet,L);v+=s.bet*s.bet*t.v});
  const house=bet*main+sides.reduce((a,s)=>a+s.bet*s.e,0)+gain,put=bet*(kind==='uth'?2:1)+sides.reduce((a,s)=>a+s.bet,0);
  return {pct:house/bet*100,all:house/put*100,put,house,main,sides,gain,cut,max:L,v:kind==='other'?0:v,c:kind==='other'?0:c}}

/* ---------- typing payouts and chances ---------- */
/* "8", "1.5", "1,5", "3:2", "3 to 2", "35-1" and "3/2". NaN for anything else */
function readPay(t){t=String(t??'').trim().replace(/^(\d+),(\d{1,2})$/,'$1.$2').replace(/(\d),(?=\d{3}\b)/g,'$1');const m=t.match(/^(\d*\.?\d+)\s*(?:(?::|to|\/|-|–)\s*(\d*\.?\d+))?$/i);return m?(m[2]===undefined?+m[1]:+m[2]>0?m[1]/m[2]:NaN):NaN}
/* "2.63%", "2.63" or "1 in 38". Blank is 0 */
function readChance(t){t=String(t??'').trim();if(!t)return 0;const m=t.match(/^(\d*\.?\d+)\s*in\s*(\d*\.?\d+)$/i);if(m)return +m[2]>0?m[1]/m[2]:NaN;const p=t.replace(/\s*%$/,'').replace(/^(\d+),(\d+)$/,'$1.$2');return /^\d*\.?\d+$/.test(p)?p/100:NaN}
const readUsd=t=>{t=String(t??'').replace(/[$\s]/g,'').replace(/,(?=\d{3}\b)/g,'').replace(/^(\d+),(\d{1,2})$/,'$1.$2');return t===''?0:/^(\d+\.?\d*|\.\d+)$/.test(t)?+t:NaN};
const showPay=x=>x===null||x===undefined||x===-1?'':String(Math.round(x*1e4)/1e4);
const showBj=x=>({1.5:'3 to 2',1.2:'6 to 5',1:'1 to 1',2:'2 to 1',1.4:'7 to 5'})[Math.round(x*1e4)/1e4]||showPay(x);
const showCh=x=>{if(!x)return '';const n=1/x;return Math.abs(n-Math.round(n))<1e-6&&n>1.5?'1 in '+Math.round(n):Math.round(x*1e6)/1e4+'%'};
const pcT=x=>(Math.round(x*1e4)/100).toFixed(2).replace('-','−')+'%',usT=(n,d=2)=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});

/* ---------- the pages ---------- */
function openPayouts(game,from){S.pay={page:'list',anim:true,from:from||null};if(game)payGame(game);else renderPay()}
function payGame(game){
  const r=payRec(game),kind=kindOf(game),p=S.pay,f={game,kind,max:r?.max?String(r.max):''};
  const last=Object.values(S.sessions).filter(x=>!isPlay(x)&&edgeOk(x.edge)&&payKey(x.game)===payKey(game)).sort((a,b)=>b.startedAt-a.startedAt)[0]?.edge,side=n=>last?.sides?.find(x=>x.name===n)?.bet;
  const ex=r?.ex||(last&&last.kind==='uth'?[last.bet,side(TRIPS)??'',side(UPB)??'']:[10,5,5]);
  f.ex=ex.map(x=>x===''||x===null?'':String(x));
  f.blind=(r?.uth?.blind||UTH_STD.blind).map(showPay);f.trips=(r?.uth?.trips||UTH_STD.trips).map(showPay);f.pairs=(r?.uth?.pairs||PAIRS.map(()=>null)).map(showPay);f.off=(r?.uth?.pairs||[]).map(x=>x===-1);
  f.pays=showBj(r?.bj?.pays??1.5);f.lv=r?.bj?.lv||1;
  f.bets=(r?.bets||[]).map(b=>({name:b.name,push:showCh(b.push),rows:b.rows.map(x=>({n:x.n||'',pay:showPay(x.pay),ch:showCh(x.ch)}))}));
  Object.assign(p,{page:'game',f,err:'',dirty:false,leave:false,top:true});payFix();renderPay()}
const newBet=()=>({name:'',push:'',rows:[{n:'',pay:'',ch:''}]});
function payFix(){const f=S.pay.f;if(f.kind==='other'&&!f.bets.length)f.bets.push(newBet())}
/* what is typed, as a record. err is the first thing wrong with it; soft leaves it out, for the numbers that change while typing */
function payRead(){
  const f=S.pay.f,id=payKey(f.game),r={id,game:f.game,kind:f.kind},bad=[],pay=(t,n)=>{const x=readPay(t);if(!goodPay(x)){bad.push(String(t).trim()===''?`Enter what ${n} pays.`:`Check what ${n} pays. Use 8, 1.5 or 3 to 2.`);return null}return x};
  const m=readUsd(f.max);if(isNaN(m))bad.push('Check the max payout. Use a dollar amount, or leave it blank.');r.max=m>0?m:null;
  if(f.kind==='uth'){r.uth={trips:f.trips.map((t,i)=>pay(t,'Trips on a '+HANDS[i].toLowerCase())),blind:f.blind.map((t,i)=>pay(t,'the Blind on a '+HANDS[i].toLowerCase())),pairs:f.pairs.map((t,i)=>f.off[i]?-1:String(t).trim()===''?null:pay(t,PAIRS[i]))};
    const ex=f.ex.map(readUsd);if(!ex.some(isNaN)&&ex[0]>0)r.ex=ex}
  if(f.kind==='bj')r.bj={pays:pay(f.pays,'a blackjack'),lv:f.lv};
  const seen=f.kind==='uth'?[TRIPS,UPB].map(x=>x.toLowerCase()):[];
  r.bets=f.bets.map((b,i)=>{const main=f.kind==='other'&&!i,name=b.name.replace(/\s+/g,' ').trim()||(main?'Main bet':''),w=name||'the side bet';
    if(!name)bad.push('Give the side bet a name.');else if(seen.includes(name.toLowerCase()))bad.push(`There’s already a bet called ${name}.`);seen.push(name.toLowerCase());
    const push=readChance(b.push),rows=b.rows.map(x=>{const p=pay(x.pay,w),c=readChance(x.ch);if(!(c>0))bad.push(`Enter the chance for ${w}, like 2.63% or 1 in 38.`);return {n:x.n.replace(/\s+/g,' ').trim(),pay:p,ch:c}});
    if(isNaN(push))bad.push(`Check the chance that ${w} is returned.`);
    const o={name,rows,push:push||0},sum=rows.reduce((a,x)=>a+x.ch,o.push);if(sum>1+1e-9)bad.push(`The chances for ${w} add up to more than 100%.`);return o});
  return {r,err:bad[0]||''}}
const poBox=(id,v,o={})=>`<div class="edg-box">${o.pre?`<i>${o.pre}</i>`:''}<input id="po-${id}" inputmode="${o.text?'text':'decimal'}" autocomplete="off" maxlength="${o.len||12}" value="${esc(v)}" ${o.label?`aria-label="${esc(o.label)}"`:''} ${o.ph?`placeholder="${esc(o.ph)}"`:''}>${o.suf?`<i>${o.suf}</i>`:''}</div>`;
const poFld=(id,l,v,h,o)=>`<label class="edg-in"><span>${l}</span>${poBox(id,v,o)}${h?`<small>${h}</small>`:''}</label>`;
const poLn=(a,b,c,neg)=>`<div class="po-ln"><span>${a}</span><span>${b}</span><b class="${neg?'neg':''}">${c}</b></div>`;
const PO_RED='<p class="neg">Players have the advantage with these payouts.</p>';
/* the card at the top of a game, and the line under Max payout. Both change while typing */
function paySum(){
  const f=S.pay.f,{r,err}=payRead();
  if(f.kind==='uth'){
    const [A,T,B]=f.ex.map(readUsd),miss=PAIRS.filter((n,i)=>!f.off[i]&&!f.pairs[i].trim());
    if(!paySet(r,'uth')||r.uth.pairs.some((x,i)=>x===null&&f.pairs[i].trim()))return `<p class="neg">${esc(err)}</p>`;if(!(A>0)||isNaN(T)||isNaN(B))return '<p class="neg">Enter an Ante, and a dollar amount for each side bet.</p>';
    const c=payCalc({...r,bets:[]},'uth',A,{[TRIPS]:T,[UPB]:B}),pb=c.sides[1],zero=[...r.uth.trips,...r.uth.blind,...r.uth.pairs].includes(0);
    return `<div class="edg-two po-two"><div><small>Overall edge</small><b class="${c.pct<0?'neg':''}">${pcT(c.all/100)}</b><small>of all starting bets</small></div><div><small>House makes about</small><b class="${c.house<0?'neg':''}">${usT(c.house)}</b><small>per hand</small></div></div>
      ${poLn('Main game',pcT(c.main)+' of&nbsp;Ante',usT(A*c.main),c.main<0)}${poLn(TRIPS,pcT(c.sides[0].e),usT(T*c.sides[0].e),c.sides[0].e<0)}${pb?poLn(UPB,pcT(pb.e),usT(B*pb.e),pb.e<0):`<div class="po-ln"><span>${UPB}</span><span>${miss.length===11?'Not filled in':'Fill in '+(miss.length>2?miss.length+' more boxes':miss.join(' and '))}</span></div>`}${c.max?poLn(`Your ${money(c.max,false)} limit`,'',usT(c.gain)):''}
      ${c.pct<0?PO_RED:c.main<0||c.sides.some(s=>s.e<0)?'<p class="neg">Players have the advantage on a bet shown in red.</p>':''}${zero?'<p>A payout of 0 means the bet is returned.</p>':''}<p>Starting bets are the Ante, the Blind${pb?' and both side bets':' and Trips'}: ${usT(c.put,c.put%1?2:0)} a hand here. Play bets aren’t counted.</p><p>An estimate, if everyone plays perfectly. Real players make mistakes, so the true edge is usually higher.</p>`}
  const ok=paySet(r,f.kind);if(!ok)return `<p>${f.kind==='bj'?`<span class="neg">${esc(err)}</span>`:'Fill in the main bet below to see your edge.'}</p>`;
  const c=payCalc({...r,max:null},f.kind,1);return `<div class="edg-two po-two"><div><small>House edge</small><b class="${c.main<0?'neg':''}">${pcT(c.main)}</b><small>of each bet</small></div></div>${c.sides.map(s=>`<div class="po-ln"><span>${esc(s.name)}</span><b class="${s.e<0?'neg':''}">${pcT(s.e)}</b></div>`).join('')}${c.main<0?PO_RED:c.sides.some(s=>s.e<0)?'<p class="neg">Players have the advantage on a bet shown in red.</p>':''}<p>An estimate. Your limit is added with each night’s bets.</p>`}
function payCut(){
  const f=S.pay.f;if(!(readUsd(f.max)>0))return 'Blank means no limit.';if(f.kind!=='uth')return f.kind==='bj'?'Counted on blackjacks and on each side bet alone.':'Counted on each bet alone.';
  const {r}=payRead(),[A,T,B]=f.ex.map(readUsd),c=paySet(r,'uth')&&payCalc({...r,bets:[]},'uth',A,{[TRIPS]:T,[UPB]:B});if(!c)return '';
  const k=Object.keys(c.cut);return k.length?k.map(h=>`<b>${HANDS[h]||'Other hands'}:</b> would pay up to ${money(Math.round(c.cut[h]),false)}, you pay ${money(c.max,false)}.`).join('<br>')+'<br>Post the limit at the table, so players know it before they bet.':'No hand goes over the limit at these bets.'}
function betLine(b,main){const rows=b.rows.map(x=>({pay:readPay(x.pay),ch:readChance(x.ch)})),o={rows,push:readChance(b.push)};
  if(rows.some(x=>x.ch>=0)&&rows.reduce((a,x)=>a+(x.ch||0),o.push||0)>1+1e-9)return '<span class="neg">The chances add up to more than 100%.</span>';
  if(isNaN(o.push)||!payBetOk(o))return 'Add what it pays and how often to see the edge.';const e=betStats(o).e;return `House edge <b class="${e<0?'neg':''}">${pcT(e)}</b>`}
function betCard(b,i){const f=S.pay.f,main=f.kind==='other'&&!i;
  return `<section class="po-bet"><div class="po-bh"><label class="edg-in"><span>${main?'Main bet':'Side bet'}</span>${poBox('bn'+i,b.name,{text:1,len:30,ph:main?'Main bet':'Name'})}</label>${main?'':`<button class="po-x" data-act="pay-bdel" data-i="${i}">${S.pay.del===i?'Tap again':'Remove'}</button>`}</div>
    ${b.rows.map((x,j)=>`<div class="po-row">${poFld(`br${i}_${j}_n`,'Result',x.n,'',{text:1,len:24,ph:'Wins'})}${poFld(`br${i}_${j}_pay`,'Pays',x.pay,'',{text:1,ph:'35 to 1'})}${poFld(`br${i}_${j}_ch`,'Chance',x.ch,'',{text:1,ph:'1 in 38'})}${b.rows.length>1?`<button class="po-rx" data-act="pay-rdel" data-i="${i}" data-j="${j}" aria-label="Remove this result">×</button>`:''}</div>`).join('')}
    <div class="po-bf"><button class="po-lk" data-act="pay-radd" data-i="${i}">+ Add a result</button></div>
    ${poFld('bp'+i,'Chance the bet is returned',b.push,'Leave it blank if it can’t be',{text:1,ph:'0%'})}<p class="po-be" id="po-be${i}" aria-live="polite">${betLine(b)}</p></section>`}
const pcH=x=>(x*100<.1?(x*100).toFixed(4):(x*100).toFixed(2))+'% of hands';
function payForm(){
  const f=S.pay.f,rows=(k,names,sub)=>names.map((n,i)=>`<div class="po-pt"><span>${n}<small>${sub(i)}</small></span>${poBox(k+i,k==='pairs'&&f.off[i]?'':f[k][i],{text:1,suf:'to 1',label:n+' pays'})}${k==='pairs'?`<button class="po-np" data-act="pay-off" data-i="${i}" aria-pressed="${!!f.off[i]}">Doesn’t pay</button>`:''}</div>`).join('');
  if(!f.kind)return `<h3 id="po-k">What kind of game is “${esc(f.game)}”?</h3><div class="pills" role="radiogroup" aria-labelledby="po-k">${Object.keys(EDGE).map(x=>`<button class="pill" role="radio" aria-checked="false" data-act="pay-kind" data-k="${x}">${EDGE[x].n}</button>`).join('')}</div><small class="edg-hint">Only asked once per game.</small>`;
  const max=`<h3>Max payout per hand</h3><p>The most one player can win on one hand${f.kind==='uth'?', all bets together':''}. Their own bets coming back don’t count.</p>${poBox('max',f.max,{pre:'$',label:'Max payout per hand'})}<p id="po-cut">${payCut()}</p>`;
  const side=`${f.bets.map((b,i)=>f.kind==='other'&&!i?'':betCard(b,i)).join('')}<button class="po-lk" data-act="pay-badd">+ Add a side bet</button>`;
  return `<div class="po-sum" id="po-sum" aria-live="polite">${paySum()}</div>
    ${f.kind==='uth'?`<h3>Bets to work it out with</h3><p>Only for the numbers above. Each night uses its own bets.</p><div class="po-3">${poFld('ex0','Ante',f.ex[0],'',{pre:'$'})}${poFld('ex1','Trips',f.ex[1],'',{pre:'$'})}${poFld('ex2','Pairs',f.ex[2],'',{pre:'$'})}</div>${max}
      <h3>Trips</h3><p>“8 to 1” wins $8 on a $1 bet, and the bet comes back. Trips pays even if the player folds or loses.</p>${rows('trips',HANDS,i=>pcH(HAND_N[i]/HAND_ALL))}
      <h3>${UPB}</h3><p>The two starting cards only. It pays even if the player folds or loses. <b>o</b> is not suited, <b>s</b> is suited. Leave it all blank if you don’t offer it.</p>${rows('pairs',PAIRS,i=>pcH(PAIR_N[i]/PAIR_ALL))}<div class="po-cp"><button data-act="pay-copy" data-k="0,1,2,3,4">First pair to all pairs</button><button data-act="pay-copy" data-k="5,7,9">AJo to AQo, AKo</button><button data-act="pay-copy" data-k="6,8,10">AJs to AQs, AKs</button></div>
      <h3>Blind</h3><p>Pays when the player wins with a straight or better. The Ante and Play bets pay 1 to 1.</p>${rows('blind',HANDS.slice(0,6),()=>'Winning hands only')}<h3>Other side bets</h3>${side}`
    :f.kind==='bj'?`<h3>A blackjack pays</h3><p>6 to 5 adds about 1.4 points to your edge.</p>${poBox('pays',f.pays,{text:1,label:'A blackjack pays'})}<h3>How well do they play?</h3><div class="edg-seg" role="radiogroup" aria-label="How well do they play?">${EDGE_LV.map(([n,v])=>`<button class="${v===f.lv?'on':''}" role="radio" aria-checked="${v===f.lv}" data-act="pay-lv" data-v="${v}"><b>${n}</b><small>${v}% at 3 to 2</small></button>`).join('')}</div>${max}<h3>Side bets</h3><p>Add what each one pays and how often it happens.</p>${side}`
    :`<h3>Your odds</h3><p>Lunaliti doesn’t know this game’s odds, so add each result, what it pays and how often it happens. “35 to 1” wins $35 on a $1 bet, and the bet comes back.</p>${betCard(f.bets[0],0)}${max}<h3>Side bets</h3>${side}`}
    <div class="edg-kind"><span>Game type: <b>${EDGE[f.kind].n}</b></span><button data-act="pay-change">Change</button></div>`}
const POG=()=>{const L=gamesList().slice(),has=new Set(L.map(payKey));Object.values(S.sessions).filter(s=>!isPlay(s)&&s.game).forEach(s=>{if(!has.has(payKey(s.game))){has.add(payKey(s.game));L.push(s.game)}});return L};
function payList(){return `<p class="po-in">Enter what each game pays. Lunaliti works out your house edge and uses it for your nights in History.</p>${POG().map(g=>{const k=kindOf(g),r=payRec(g),on=paySet(r,k),sides=on?paySides(r,k).map(s=>s.name):[],ex=r?.ex||[10,5,5],c=on&&payCalc(k==='uth'?r:{...r,max:null},k,k==='uth'?+ex[0]:1,k==='uth'?{[TRIPS]:+ex[1],[UPB]:+ex[2]}:{});
  return `<button class="po-g" data-act="pay-game" data-g="${esc(g)}"><span>${esc(g)}<small>${on?esc(sides.join(', ')||'Payouts saved'):'Add payouts'}</small></span>${c?`<b class="${c.pct<0?'neg':''}">${pcT(c.all/100)}</b>`:''}${IC_CHEV}</button>`}).join('')}`}
const payEx=()=>`<section class="edg">${edHead('Example','eg')}<div class="edg-dim"><div class="edg-two po-two"><div><small>Overall edge</small><b>1.36%</b><small>of all starting bets</small></div><div><small>House makes about</small><b>$0.41</b><small>per hand</small></div></div>${poLn('Main game','2.19% of&nbsp;Ante','$0.22')}${poLn(TRIPS,'1.90%','$0.19')}</div><p><b>Know your edge before the first hand.</b> Enter what your table pays and Premium works out the edge on every bet.${Object.keys(S.payouts||{}).length?' Your saved payouts are kept.':''}</p><button class="ghostb" data-act="prem-open">${IC_LOCK}See Premium</button></section>`;
function renderPay(){
  const root=topRoot('pay-root'),p=S.pay;if(!p){root.innerHTML='';pageLock();return}
  const an=p.anim?' anim':'',old=root.querySelector('.gf-body'),top=p.top?0:old?.scrollTop||0,lock=premLocked(),game=!lock&&p.page==='game',name=game?esc(p.f.game):'Edge calculator';p.anim=false;p.top=false;
  root.innerHTML=`<div class="gf-scrim${an}" data-act="pay-close"></div><div class="gf-sheet acct ac-sheet po${an}" role="dialog" aria-modal="true" aria-label="${name}"><div class="gf-grab"></div>
    <div class="gf-head">${game&&!p.from?'<button class="gf-x po-bk" data-act="pay-back" aria-label="Back">‹</button>':'<button class="gf-x" data-act="pay-close" aria-label="Close">×</button>'}<b>${name}</b><span style="min-width:44px"></span></div>
    <div class="gf-body acct-body edg-form${lock?' edg-view':''}">${lock?payEx():game?payForm():payList()}</div>
    ${game&&p.f.kind?`<div class="su-foot"><div class="err" id="po-err" role="alert">${esc(p.err||'')}</div><button class="gf-go" data-act="pay-save">Save</button>${p.f.kind==='other'?'':`<button class="edg-txt po-rs" data-act="pay-reset">${p.reset?'Tap again to reset':'Reset to standard'}</button>`}</div>`:''}</div>`;
  root.querySelector('.gf-body').scrollTop=top;pageLock()}
function payClose(){const from=S.pay?.from;S.pay=null;renderPay();if(from&&S.edge){edgeFresh();renderEdge()}}
/* leaving with changes asks once */
function payLeave(){const p=S.pay;if(p.page==='game'&&p.dirty&&!p.leave){p.leave=true;p.err='Your changes aren’t saved. Tap again to leave.';const e=$('#po-err');if(e)e.textContent=p.err;return false}return true}
function payPut(r){(S.payouts=S.payouts||{})[r.id]=r;save('payouts',r,0)}
function payTap(act,b){
  if(act==='pay-open'){openPayouts();return}if(act==='pay-set'){const s=S.edge&&S.sessions[S.edge.id];if(s)openPayouts(s.game,true);return}
  const p=S.pay,f=p?.f,i=+b.dataset.i;if(!p)return;
  if(act!=='pay-reset')p.reset=false;if(act!=='pay-bdel')p.del=null;if(!['pay-close','pay-back'].includes(act)){p.leave=false;p.err=''}
  if(act==='pay-close'){if(payLeave())payClose();return}
  if(act==='pay-back'){if(payLeave()){Object.assign(p,{page:'list',f:null,err:'',top:true});renderPay()}return}
  if(act==='pay-game'){payGame(b.dataset.g);return}if(!f)return;
  if(act==='pay-change'){openKind(f.game,f.kind,'pay');return}
  if(act==='pay-save'){const {r,err}=payRead();if(err){p.err=err;renderPay();return}const was=payRec(f.game);if(f.kind!=='uth'&&!r.bets.length)delete r.bets;
    /* the payouts of another kind, if the host changed the kind and back */
    if(was)['uth','bj','ex'].forEach(k=>{if(!r[k]&&was[k])r[k]=was[k]});payPut(r);if(p.from){payClose();return}Object.assign(p,{page:'list',f:null,dirty:false,top:true});renderPay();render();return}
  if(act==='pay-reset'){if(!p.reset){p.reset=true;renderPay();return}p.reset=false;if(f.kind==='uth'){f.blind=UTH_STD.blind.map(showPay);f.trips=UTH_STD.trips.map(showPay);f.pairs=PAIRS.map(()=>'');f.off=[]}else{f.pays='3 to 2';f.lv=1}f.max='';f.bets=[];p.top=true}
  else if(act==='pay-kind'){f.kind=b.dataset.k;p.top=true;payFix()}
  else if(act==='pay-off')f.off[i]=!f.off[i];
  else if(act==='pay-copy'){const [a,...to]=b.dataset.k.split(',');to.forEach(x=>{f.pairs[x]=f.pairs[a];f.off[x]=f.off[a]})}
  else if(act==='pay-lv')f.lv=+b.dataset.v;
  else if(act==='pay-badd')f.bets.push(newBet());
  else if(act==='pay-bdel'){if(p.del!==i){p.del=i;renderPay();return}p.del=null;f.bets.splice(i,1)}
  else if(act==='pay-radd')f.bets[i].rows.push({n:'',pay:'',ch:''});
  else if(act==='pay-rdel')f.bets[i].rows.splice(+b.dataset.j,1);
  p.dirty=true;renderPay()}
function payInput(el){
  const p=S.pay,f=p?.f;if(!f)return;const id=el.id.slice(3),v=el.value,m=id.match(/^(ex|blind|trips|pairs)(\d+)$/),r=id.match(/^br(\d+)_(\d+)_(n|pay|ch)$/),n=id.match(/^b([np])(\d+)$/);
  if(m){f[m[1]][m[2]]=v;if(m[1]==='pairs'&&f.off[m[2]]){f.off[m[2]]=false;document.querySelector(`[data-act=pay-off][data-i="${m[2]}"]`)?.setAttribute('aria-pressed',false)}}
  else if(r)f.bets[r[1]].rows[r[2]][r[3]]=v;else if(n)f.bets[n[2]][n[1]==='n'?'name':'push']=v;else if(id==='max'||id==='pays')f[id]=v;else return;
  p.dirty=true;p.leave=false;p.err='';const set=(q,h)=>{const e=$(q);if(e)e.innerHTML=h};set('#po-err','');set('#po-sum',paySum());set('#po-cut',payCut());if(r||n){const i=r?r[1]:n[2];set('#po-be'+i,betLine(f.bets[i]))}}

/* ---------- "Change" next to Game type: a popup over whichever page asked ---------- */
/* the kind the host picked for this game, or the last night's, or what the name says, or '' */
function kindOf(game,last){const r=payRec(game);if(r&&EDGE[r.kind])return r.kind;const l=last===undefined?edgeLast({id:'',game}):last;return l?l.kind:edgeKind(game)}
function openKind(game,kind,from){S.gk={game,kind,from,was:document.activeElement};renderKind();$('#gk-root .on')?.focus()}
function renderKind(){const root=topRoot('gk-root'),g=S.gk;if(!g){root.innerHTML='';pageLock();return}
  root.innerHTML=`<div class="gk-bg" data-act="gk-close"></div><div class="gk" role="dialog" aria-modal="true" aria-labelledby="gk-t"><button class="gk-x" data-act="gk-close" aria-label="Close">×</button><h3 id="gk-t">What kind of game is “${esc(g.game||'Session')}”?</h3>
    <div role="radiogroup" aria-labelledby="gk-t">${Object.keys(EDGE).map(k=>`<button class="gk-o ${k===g.kind?'on':''}" role="radio" aria-checked="${k===g.kind}" data-act="gk-pick" data-k="${k}"><i></i>${EDGE[k].n}</button>`).join('')}</div>
    <button class="gf-go" data-act="gk-save">Save correct game</button></div>`;pageLock()}
function closeKind(){S.gk=null;renderKind()}
function kindTap(act,b){const g=S.gk;if(!g)return;
  if(act==='gk-close'){closeKind();return}
  if(act==='gk-pick'){g.kind=b.dataset.k;renderKind();$('#gk-root .on')?.focus();return}
  if(act==='gk-save')kindSave(g)}
function kindSave(g){
  /* remembered for every night of this game */
  const old=payRec(g.game);if(!old||old.kind!==g.kind)payPut({...(old||{id:payKey(g.game),game:g.game}),kind:g.kind});
  closeKind();
  if(g.from==='edge'&&S.edge){edgeSwitch(g.kind);renderEdge()}
  if(g.from==='pay'&&S.pay?.f&&S.pay.f.kind!==g.kind){S.pay.f.kind=g.kind;S.pay.top=true;payFix();renderPay()}}
/* the menu item */
const IC_PAY=()=>`<button role="menuitem" data-act="pay-open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8h8M8 12h3M8 16h3M14 12h2M14 16h2"/></svg><span>Edge calculator</span>${premLocked()?IC_LOCK:''}</button>`;
