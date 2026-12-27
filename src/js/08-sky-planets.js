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
    skyEl.innerHTML=`<div class="neb n1"></div><div class="neb n2"></div>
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
/* planets keep their place across redraws: start each orbit where the clock says it should be */
/* planet clock: stops while Moving background is off, then carries on from the same spot */
const orbClock={paused:0,at:null};
function orbT(){return (orbClock.at!==null?orbClock.at:performance.now())-orbClock.paused}
function orbSet(move){const n=performance.now();if(!move&&orbClock.at===null)orbClock.at=n;else if(move&&orbClock.at!==null){orbClock.paused+=n-orbClock.at;orbClock.at=null}}
if(!S.skyMove)orbSet(false);
const orbD=(dur,off)=>-(((orbT()/1000)+off)%dur).toFixed(3);
