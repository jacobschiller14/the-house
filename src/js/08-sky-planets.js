/* ---------- home sky: drifting stars, drifting nebula, twinkles, shooting stars ---------- */
let skyEl=null,shootT=null;
function space(on){
  if(!skyEl&&on){
    skyEl=document.createElement('div');skyEl.id='sky';skyEl.setAttribute('aria-hidden','true');
    const W=Math.max(innerWidth,420),H=Math.max(innerHeight,860),rnd=(a,b)=>a+Math.random()*(b-a);
    const col=()=>Math.random()<.18?'214,232,255':Math.random()<.3?'236,240,246':'255,255,255';
    const field=(n,spread,alpha)=>{const out=[];for(let i=0;i<n;i++){const x=rnd(0,W)|0,y=rnd(0,H)|0,c=col(),a=rnd(alpha[0],alpha[1]).toFixed(2);out.push(`${x}px ${y}px 0 ${spread}px rgba(${c},${a})`,`${x}px ${y+H}px 0 ${spread}px rgba(${c},${a})`)}return out.join(',')};
    let tw='';for(let i=0;i<24;i++){const x=rnd(1,99).toFixed(1),y=rnd(0,H)|0,d=rnd(2.6,6).toFixed(1),dl=rnd(0,6).toFixed(1),s=[1.6,2,2.4][i%3];
      for(const dy of [0,H])tw+=`<i style="left:${x}%;top:${y+dy}px;width:${s}px;height:${s}px;animation-duration:${d}s;animation-delay:${dl}s"></i>`}
    skyEl.innerHTML=`<div class="galaxy"></div><div class="neb n1"></div><div class="neb n2"></div>
      <div class="lay" style="height:${2*H}px;--h:${H}px;animation-duration:220s"><b class="dots" style="box-shadow:${field(80,.3,[.22,.65])}"></b></div>
      <div class="lay" style="height:${2*H}px;--h:${H}px;animation-duration:160s">${tw}</div>
      <div class="lay" style="height:${2*H}px;--h:${H}px;animation-duration:120s"><b class="dots" style="box-shadow:${field(34,.8,[.35,.85])}"></b></div>`;
    document.body.prepend(skyEl);
  }
  if(skyEl){skyEl.classList.toggle('on',!!on);skyEl.classList.toggle('still',!S.skyMove)}
  document.body.classList.toggle('sky-on',!!on&&S.view==='session'&&!openSession());
  clearTimeout(shootT);shootT=null;
  if(on&&S.skyMove&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const next=()=>{shootT=setTimeout(()=>{if(skyEl&&skyEl.classList.contains('on')&&!document.hidden){
        const s=document.createElement('em');s.className='shoot';s.style.left=(45+Math.random()*50)+'%';s.style.top=(3+Math.random()*30)+'%';
        skyEl.appendChild(s);setTimeout(()=>s.remove(),1600)}next()},12000+Math.random()*16000)};
    next();
  }
}
function fitVars(){
  const root=document.documentElement, sa=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  root.classList.toggle('sa',sa);
  if(sa){const a=screen.width,b=screen.height,full=innerWidth>innerHeight?Math.min(a,b):Math.max(a,b);root.style.setProperty('--fullh',Math.max(full,innerHeight)+'px')}const hd=document.querySelector('header'),nv=$('#nav');if(hd)document.documentElement.style.setProperty('--hh',hd.offsetHeight+'px');if(nv)document.documentElement.style.setProperty('--nh',nv.offsetHeight+'px')}
window.addEventListener('resize',fitVars);window.addEventListener('orientationchange',()=>setTimeout(fitVars,300));
window.addEventListener('pageshow',fitVars);window.addEventListener('load',fitVars);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fitVars()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitVars);
[60,250,700,1500].forEach(t=>setTimeout(fitVars,t));
(()=>{if(!('ResizeObserver' in window))return;const ro=new ResizeObserver(()=>fitVars());const hook=()=>{const hd=document.querySelector('header'),nv=document.getElementById('nav');if(hd)ro.observe(hd,{box:'border-box'});if(nv)ro.observe(nv,{box:'border-box'})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hook);else hook()})();
/* orbit clock: stops while Moving background is off, then carries on from the same spot */
const orbClock={paused:0,at:null};
function orbT(){return (orbClock.at!==null?orbClock.at:performance.now())-orbClock.paused}
function orbSet(move){const n=performance.now();if(!move&&orbClock.at===null)orbClock.at=n;else if(move&&orbClock.at!==null){orbClock.paused+=n-orbClock.at;orbClock.at=null}}
if(!S.skyMove)orbSet(false);

/* orbit ring: one tilted ring round the moon with the space station on it, clear of the button text. It is drawn twice,
   the far half behind the moon and the near half in front. The station is positioned from the orbit clock every frame, so redraws never make it jump.
   Sizes are in moon widths; ST_PERIOD is seconds per lap and ST_START the angle it starts from. */
const ORB_TILT=-18*Math.PI/180,RING={a:.67,b:.3},ST_PERIOD=74,ST_START=2.4,RM=matchMedia('(prefers-reduced-motion: reduce)');
function orbits(){
  const half=f=>`<svg class="rings ${f?'near':'far'}" viewBox="-125 -125 250 250"><g transform="rotate(-18)"><path d="M${-RING.a*100} 0A${RING.a*100} ${RING.b*100} 0 0 ${f?0:1} ${RING.a*100} 0" opacity="${f?.65:.3}"/></g></svg>`;
  return `<span class="orbits" aria-hidden="true">${half(false)}${half(true)}<i class="stn"></i></span>`}
function orbitFrame(){
  const e=document.querySelector('.stn'),moon=e&&e.closest('.go-sys').querySelector('.go');
  if(moon){const w=moon.offsetWidth,R=RING,a=ST_START+(RM.matches?0:orbT()/1000/ST_PERIOD*Math.PI*2),cs=Math.cos(ORB_TILT),sn=Math.sin(ORB_TILT),
    ex=Math.cos(a)*w*R.a,ey=Math.sin(a)*w*R.b,near=ey>0;
    e.style.transform=`translate(${(ex*cs-ey*sn).toFixed(1)}px,${(ex*sn+ey*cs).toFixed(1)}px) scale(${near?1:.8})`;e.style.zIndex=near?4:0}
  requestAnimationFrame(orbitFrame)}
requestAnimationFrame(orbitFrame);
/* Tapping Start: the moon lights up and a ring of light spreads out from it, then done() runs (which opens Hosting or Playing).
   With motion off, done() runs straight away. The light sits on top of the page rather than inside it, so a redraw can't wipe it. Extra taps do nothing. */
let starting=false;
const GLOW={open:420,end:1000};
/* until the sheet opens, the tabs, header and page can't be tapped */
function startLock(on){starting=on;for(const s of ['header','#nav','#app']){const e=document.querySelector(s);if(e)e.inert=on}}
function moonGlow(done){
  if(starting)return;
  const go=document.querySelector('.go');
  if(!go||!S.skyMove||RM.matches){done();return}
  startLock(true);
  setTimeout(()=>{startLock(false);done()},GLOW.open);
  const m=go.getBoundingClientRect(),e=document.createElement('div');e.className='mglow';e.setAttribute('aria-hidden','true');e.innerHTML='<i></i><b></b>';
  e.style.cssText=`left:${m.left}px;top:${m.top}px;width:${m.width}px;height:${m.height}px`;document.body.appendChild(e);
  setTimeout(()=>e.remove(),GLOW.end)}
