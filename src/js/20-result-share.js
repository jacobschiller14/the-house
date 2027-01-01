/* ---------- motion helpers ---------- */
/* counts a money figure up to its value. With motion off it just shows it. Calling it again, or setting el._cu to null, stops the last one */
function countUp(el,to,ms=900){
  if(RM.matches){el.textContent=money(to);return}
  const tk=el._cu={},whole=Number.isInteger(to);let t0=null;
  const f=t=>{if(el._cu!==tk||!el.isConnected)return;if(t0===null)t0=t;const k=Math.min(1,(t-t0)/ms),v=to*(1-Math.pow(1-k,3));
    el.textContent=money(k<1&&whole?Math.round(v):k<1?v:to);if(k<1)requestAnimationFrame(f)};
  requestAnimationFrame(f)}
function topRoot(id){let r=document.getElementById(id);if(!r){r=document.createElement('div');r.id=id;document.body.appendChild(r)}return r}
function pageLock(){document.body.classList.toggle('sheet-open',!!(S.result||S.share||S.fd||S.acct||S.roleAsk||S.edge||S.pay||S.gk))}
/* the moon with its ring (and the station), for the loading screen and the welcome tour. --m is the moon's width */
const moonArt=st=>`<div class="mart" aria-hidden="true">${[0,1].map(f=>`<svg class="rings ${f?'near':'far'}" viewBox="-125 -125 250 250"><g transform="rotate(-18)"><path d="M-67 0A67 30 0 0 ${f?0:1} 67 0" opacity="${f?.65:.3}"/></g></svg>`).join('')}<div class="mart-m"></div>${st?'<i class="mart-s"></i>':''}</div>`;

/* ---------- the result, shown when a session ends ---------- */
const settled=s=>isPlay(s)?!(s.cashOut===null||s.cashOut===undefined||s.cashOut===''):(s.entries||[]).length>0;
const lasted=s=>dur(s.endedAt-s.startedAt).replace(/^0h 0?/,'').replace(/ 00m$/,'').replace(/ 0(\d)m/,' $1m');
function openResult(id){S.result={id,anim:true,at:Date.now()};renderResult()}
function renderResult(){
  const root=topRoot('result-root'),r=S.result,s=r&&S.sessions[r.id];
  if(!s){S.result=null;root.innerHTML='';pageLock();return}
  const n=houseNet(s),play=isPlay(s),h=(s.endedAt-s.startedAt)/36e5,E=(s.entries||[]).map(e=>({name:pn(e),v:pNet(e)})).filter(e=>e.v!==null).sort((a,b)=>b.v-a.v);
  const host=play&&s.hostPid?(S.players[s.hostPid]?.name||s.hostName||''):'';
  const cells=[[lasted(s),'Played'],[h>=1/60?money(Math.round(n/h*100)/100):'–','Per hour'],play?[money(num(s.buyIn),false),'Bought in']:[String((s.entries||[]).length),(s.entries||[]).length===1?'Player':'Players']];
  const rows=play?[['Bought in',money(num(s.buyIn),false),''],['Cashed out',money(num(s.cashOut),false),''],...(host?[['Host',esc(host),'']]:[])].map(([a,b])=>`<div class="rs-row"><span>${a}</span><b>${b}</b></div>`).join('')
    :E.map(e=>`<div class="rs-row">${av(e.name)}<span>${esc(e.name)}</span><b class="${cls(e.v)}">${money(e.v)}</b></div>`).join('');
  const an=r.anim?' anim':'';r.anim=false;
  root.innerHTML=`<div class="rs${an}" tabindex="-1" role="dialog" aria-modal="true" aria-label="Session result"><div class="rs-in">
    <div class="rs-sky" aria-hidden="true"><i class="rs-moon"></i></div>
    <div class="rs-top"><h2>Session complete</h2><b class="rs-net ${cls(n)}" id="rs-net">${money(n)}</b><p>${[esc(s.game||'Session'),s.location?esc(s.location):''].filter(Boolean).join(' at ')}</p></div>
    <div class="rs-cells">${cells.map(([a,b])=>`<div><b>${a}</b><small>${b}</small></div>`).join('')}</div>
    ${rows?`<div class="rs-list">${rows}</div>`:''}
    <div class="rs-foot"><button class="ghostb" data-act="sh-open" data-id="${s.id}">Share</button><button class="gf-go" data-act="rs-done">Done</button></div></div></div>`;
  pageLock();const el=$('#rs-net');fitOne(el);root.querySelectorAll('.rs-cells b').forEach(fitOne);
  if(an){countUp(el,n,1100);root.querySelector('.rs').focus({preventScroll:true})}
}

/* ---------- the share picture: drawn on a canvas, 1080 x 1800. Never includes players' names ---------- */
const IS_IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const shareImg={};
const loadImg=n=>shareImg[n]||(shareImg[n]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{delete shareImg[n];no(new Error(n))};i.src='img/'+n+'.webp'}));
function openShare(id){let hide=false;try{hide=localStorage.getItem('lonestar.sharehide')==='1'}catch(e){}S.share={id,hide,anim:true};renderShare()}
function canShareFiles(){try{return !!(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]}))}catch(e){return false}}
function renderShare(){
  const root=topRoot('share-root'),h=S.share,s=h&&S.sessions[h.id];
  if(!s){S.share=null;root.innerHTML='';pageLock();return}
  const can=canShareFiles(),an=h.anim?' anim':'';h.anim=false;
  root.innerHTML=`<div class="sh${an}" role="dialog" aria-modal="true" aria-label="Share your night"><div class="sh-in">
    <div class="sh-head"><button class="gf-x" data-act="sh-close" aria-label="Close">×</button><b>Share your night</b><span></span></div>
    <div class="sh-pic"><canvas id="sh-cv" width="1080" height="1800" role="img" aria-label="Picture of your night to share"></canvas></div>
    <button class="sh-tog" data-act="sh-hide" role="switch" aria-checked="${h.hide}">Hide the dollar amount<span class="tgl ${h.hide?'on':''}"></span></button>
    <div class="err" id="sh-err" role="alert"></div>
    <div class="rs-foot">${can&&IS_IOS?'<button class="gf-go" data-act="sh-go">Share or save picture</button>':can?'<button class="ghostb" data-act="sh-save">Save picture</button><button class="gf-go" data-act="sh-go">Share</button>':'<button class="gf-go" data-act="sh-save">Save picture</button>'}</div></div></div>`;
  pageLock();drawShare(s,h)}
async function drawShare(s,h){
  const tk=h.tk={};h.blob=null;const cv=$('#sh-cv');if(!cv)return;
  const pic=n=>loadImg(n).catch(()=>null);
  try{await Promise.race([Promise.all([document.fonts.load('700 200px "Space Grotesk"','+$0123456789'),document.fonts.load('600 50px "Space Grotesk"'),document.fonts.load('700 60px Orbitron','LUNALITI')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  const [moon,sky,st]=await Promise.all([pic('moon'),pic('milky-way'),pic('station')]);
  if(h.tk!==tk||S.share!==h||!cv.isConnected)return;
  const g=cv.getContext('2d'),W=1080,H=1800,F="'Space Grotesk',system-ui,sans-serif",n=houseNet(s),play=isPlay(s);
  g.fillStyle='#050609';g.fillRect(0,0,W,H);
  if(sky){const k=Math.max(W/sky.width,H/sky.height);g.globalAlpha=.85;g.drawImage(sky,(W-sky.width*k)/2,(H-sky.height*k)/2,sky.width*k,sky.height*k);g.globalAlpha=1}
  const mw=1380,mx=380,my=728;
  {const q=g.createRadialGradient(mx+mw/2,my+mw/2,mw*.47,mx+mw/2,my+mw/2,mw*.64);q.addColorStop(0,'rgba(190,218,255,.55)');q.addColorStop(.25,'rgba(170,205,255,.24)');q.addColorStop(1,'rgba(170,205,255,0)');g.fillStyle=q;g.fillRect(0,0,W,H)}
  g.imageSmoothingQuality='high';if(moon)g.drawImage(moon,mx,my,mw,mw);
  if(st)g.drawImage(st,300,975,276,276*st.height/st.width);
  /* wordmark, letter by letter because spacing isn't supported on every phone */
  g.textBaseline='alphabetic';g.font="700 60px Orbitron,"+F;const gr=g.createLinearGradient(84,0,560,0);gr.addColorStop(0,'#eef6ff');gr.addColorStop(1,'#a9ccf6');g.fillStyle=gr;let x=84;for(const c of 'LUNALITI'){g.fillText(c,x,146);x+=g.measureText(c).width+8}
  const fit=(t,w,px,max)=>{do{g.font=`${w} ${px}px ${F}`;px-=2}while(g.measureText(t).width>max&&px>24)};
  const d=new Date(s.startedAt),hr=d.getHours(),day=d.toLocaleDateString(undefined,{weekday:'long'})+(hr>=17||hr<5?' night':'');
  g.fillStyle='#b9c4d3';fit(`${day}, ${play?'playing':'hosting'}`,400,52,900);g.fillText(`${day}, ${play?'playing':'hosting'}`,84,350);
  const big=h.hide?(n>0?'Winning night':n<0?'Losing night':'Broke even'):money(n),col=n>0?'#4ade80':n<0?'#f05252':'#f2f5f9';
  fit(big,700,h.hide?132:250,900);g.fillStyle=col;g.shadowColor=n>0?'rgba(74,222,128,.45)':n<0?'rgba(240,82,82,.45)':'rgba(207,230,255,.35)';g.shadowBlur=70;g.fillText(big,h.hide?84:76,h.hide?510:575);
  g.shadowColor='rgba(0,0,0,.9)';g.shadowBlur=18;g.fillStyle='#f2f5f9';
  const k=(s.entries||[]).length,lines=[s.game||'Session',/^\d+h$/.test(lasted(s))?lasted(s).replace(/^1h$/,'1 hour').replace(/h$/,' hours'):lasted(s),...(play?[]:[`${k} player${k===1?'':'s'}`])];
  lines.forEach((t,i)=>{fit(t,600,54,900);g.fillText(t,84,H-84-(lines.length-1-i)*80)});
  /* where to get the app, level with the last line: that one is always short (players or hours), so they never meet */
  g.font=`600 44px ${F}`;g.fillStyle='#cfe6ff';g.textAlign='right';g.fillText('lunaliti.com',W-84,H-84);g.textAlign='left';g.shadowBlur=0;
  cv.toBlob(b=>{if(h.tk===tk)h.blob=b},'image/png')}
async function shareGo(save){
  const h=S.share,s=h&&S.sessions[h.id],err=t=>{const e=$('#sh-err');if(e)e.textContent=t};if(!s)return;err('');
  if(!h.blob){err('The picture is still loading. Try again in a second.');return}
  const name=`lunaliti-${new Date(s.startedAt-new Date(s.startedAt).getTimezoneOffset()*6e4).toISOString().slice(0,10)}.png`;
  if(!save){try{await navigator.share({files:[new File([h.blob],name,{type:'image/png'})]})}catch(e){if(e.name!=='AbortError')err('Couldn’t open sharing here. Take a screenshot instead.')}return}
  const r=await download(name,h.blob,'image/png');
  if(r==='failed')err('Couldn’t save it here. Open the app in a normal browser tab and try again.');else if(r==='saved'){const b=$('[data-act=sh-save]');if(b){b.textContent='Saved';setTimeout(()=>{if(b.isConnected)b.textContent='Save picture'},1800)}}
}
document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;if(S.gk)closeKind();else if(S.pay){if(payLeave())payClose()}else if(S.edge)edgeClose();else if(S.share){S.share=null;renderShare()}else if(S.result){S.result=null;renderResult()}});

/* ---------- loading screen: in the page from the start for someone signed in, and shown again after every sign-in or sign-up.
   Fades once the app is ready. The moon sits where Home's moon is ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function placeSplash(el){const go=$('.go'),m=el.querySelector('.mart');if(!go||document.body.classList.contains('gated'))return;const r=go.getBoundingClientRect();
  if(r.width>90){m.style.setProperty('--m',r.width+'px');m.style.top=r.top+r.height/2+'px';m.style.left=r.left+r.width/2+'px'}}
function fadeSplash(el){if(RM.matches){el.remove();return}el.classList.add('out');setTimeout(()=>el.remove(),380)}
function endSplash(){
  const el=$('#splash');if(!el)return;
  /* signed out: straight to the tour or sign-in, the loading screen comes after that */
  if((needGate()&&S.gate?.step!=='a2h')||RM.matches||/[?&]v=/.test(location.search)){el.remove();return}
  const ready=(async()=>{for(let i=0;i<100&&S.mode==='loading';i++)await wait(50)})();
  if(S.mode!=='loading')placeSplash(el);
  Promise.all([wait(900),ready,Promise.race([document.fonts?document.fonts.ready:0,wait(1500)])]).then(()=>{placeSplash(el);fadeSplash(el)});
}
function loginSplash(){
  $('#splash')?.remove();const el=document.createElement('div');el.id='splash';el.setAttribute('role','status');el.setAttribute('aria-label','Loading Lunaliti');
  el.innerHTML=moonArt(false)+'<div class="sp-t"><b>Lunaliti</b><span><i></i></span></div>';document.body.appendChild(el);
  placeSplash(el);wait(1300).then(()=>fadeSplash(el))}
/* ---------- welcome tour: before the first sign-in on a new phone. Anyone who signs in without having seen it, and everyone who makes a
   new account, gets it once after signing in ---------- */
const TOUR_KEY='lonestar.tour2';
/* tests that point the app at their own server skip the tour, unless they set LONESTAR_TOUR */
const tourOff=()=>!!(window.LONESTAR_CLOUD&&!window.LONESTAR_TOUR);
const tourSeen=()=>{if(tourOff())return true;try{return localStorage.getItem(TOUR_KEY)==='1'}catch(e){return true}};
const tourFirst=()=>{try{return !tourSeen()&&!localCount()&&!localStorage.getItem('lonestar.linked')}catch(e){return false}};
const tourDone=()=>{S.gate.toured=true;try{localStorage.setItem(TOUR_KEY,'1')}catch(e){}};
/* signed in (or signed up) and everything loaded: loading screen, then the tour if it's due, then Home */
function enterApp(){
  const g=S.gate||{};S.needProfile=false;
  S.gate=!g.toured&&!tourOff()&&(!tourSeen()||g.isNew)?{step:'tour',after:true}:a2hGate();
  goHome();renderGate();render();loginSplash()}
const TOUR=[
  ['Every night at the table, tracked','Host the game or just play in it. Lunaliti keeps score.','Next',()=>moonArt(true)],
  ['No more math at 2 a.m.','Add buy-ins and cash-outs. Your total works itself out.','Next',()=>`<div class="t-card">${[['Marcus',100,-100],['Dev',60,-60],['Jay',50,45],['Sam',40,-25]].map(([n,b,v])=>`<div class="t-row"><span><b>${n}</b><small>Bought in $${b}</small></span><b class="${cls(v)}">${money(v)}</b></div>`).join('')}<div class="t-row t-you"><b>You</b><b class="pos">+$140</b></div></div>`],
  ['See where you really stand','Your graph, your stats and every night you’ve logged.','Create my account',()=>`<div class="t-card t-graph"><small>Your season</small><b class="pos">+$350</b><svg viewBox="0 0 300 140" aria-hidden="true">${['gl',''].map(c=>`<path class="t-line ${c}" pathLength="1" d="M4 116C22 116 22 94 40 94S62 48 78 48S98 112 114 112S134 96 150 96S170 130 186 130S206 72 222 72S240 56 254 60S276 12 294 12"/>`).join('')}<circle cx="294" cy="12" r="5.5"/></svg></div>`]];
function tourHTML(i,after){const [h,p,b,art]=TOUR[i];
  return `<div class="t-skip"><button class="tlink" data-act="g-tour-skip">${i===2&&!after?'I have an account':'Skip'}</button></div><div class="t-art">${art()}</div>
    <div class="t-txt"><h2>${h}</h2><p>${p}</p></div><div class="t-dots" role="img" aria-label="Page ${i+1} of 3">${[0,1,2].map(k=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
    <button class="gf-go" data-act="g-tour-next">${after&&i===2?'Get started':b}</button>`}
{let x0=null,y0=0;const G=()=>S.gate&&S.gate.step==='tour';
document.addEventListener('touchstart',e=>{x0=G()&&e.touches.length===1?e.touches[0].clientX:null;y0=x0===null?0:e.touches[0].clientY},{passive:true});
document.addEventListener('touchend',e=>{if(x0===null||!G())return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)<50||Math.abs(dx)<Math.abs(dy)*1.5)return;
  const i=(S.gate.i||0)+(dx<0?1:-1);if(i<0||i>2)return;S.gate.i=i;renderGate()},{passive:true})}
