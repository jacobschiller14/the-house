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
/* orbit clock: stops while Moving background is off, then carries on from the same spot */
const orbClock={paused:0,at:null};
function orbT(){return (orbClock.at!==null?orbClock.at:performance.now())-orbClock.paused}
function orbSet(move){const n=performance.now();if(!move&&orbClock.at===null)orbClock.at=n;else if(move&&orbClock.at!==null){orbClock.paused+=n-orbClock.at;orbClock.at=null}}
if(!S.skyMove)orbSet(false);

/* space station: circles the moon on a tilted path, in front of it on the lower half of the orbit and behind it on the upper half.
   Positioned from the orbit clock every frame, so redraws never make it jump. */
const ST_PERIOD=30,ST_TILT=-0.24,RM=matchMedia('(prefers-reduced-motion: reduce)');
function stationFrame(){
  const el=document.querySelector('.station'),moon=el&&el.parentElement.querySelector('.go');
  if(el&&moon){const w=moon.offsetWidth,a=RM.matches?2.4:(orbT()/1000/ST_PERIOD)*Math.PI*2+2.4,
    ex=Math.cos(a)*w*.76,ey=Math.sin(a)*w*.2,x=ex*Math.cos(ST_TILT)-ey*Math.sin(ST_TILT),y=ex*Math.sin(ST_TILT)+ey*Math.cos(ST_TILT),front=Math.sin(a)>0;
    el.style.transform=`translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${front?1:.8})`;
    el.style.zIndex=front?3:0;el.style.opacity=front?1:.65}
  requestAnimationFrame(stationFrame)}
requestAnimationFrame(stationFrame);
/* Start sequence: the rocket appears on top of the moon, the engine lights, smoke rolls down both sides, it lifts off,
   and only then done() runs (which opens Hosting or Playing). With motion off, done() runs straight away.
   It sits on top of the page rather than inside it, so a redraw halfway through can't wipe it. Extra taps while it runs do nothing. */
let launching=false;
/* while it runs the tabs, header and page can't be tapped; they come back the moment the sheet opens */
function launchLock(on){launching=on;document.body.classList.toggle('launching',on);for(const s of ['header','#nav','#app']){const e=document.querySelector(s);if(e)e.inert=on}}
const LAUNCH={ignite:200,smoke:620,lift:1250,fly:950,open:2150};
function launchRocket(done){
  if(launching)return;
  const go=document.querySelector('.go');
  if(!go||!S.skyMove||RM.matches||!go.animate){done();return}
  launchLock(true);
  const m=go.getBoundingClientRect(),R=m.width/2,k=Math.max(.6,R/110),x0=m.left+R,y0=m.top+3*k,rise=y0+90*k,rnd=(a,b)=>a+Math.random()*(b-a);
  const box=document.createElement('div');box.className='launch';box.setAttribute('aria-hidden','true');document.body.appendChild(box);
  const puff=(x,y,size,dx,dy,delay,dur,op)=>{const e=document.createElement('i');e.className='puff';
    e.style.cssText=`left:${x-size/2}px;top:${y-size/2}px;width:${size}px;height:${size}px`;box.appendChild(e);
    e.animate([{transform:'translate(0,0) scale(.25)',opacity:0},{opacity:op,offset:.18},{opacity:op*.75,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(1.5)`,opacity:0}],{duration:dur,delay,easing:'cubic-bezier(.15,.6,.4,1)',fill:'both'})};
  /* smoke at the pad: rolls outward and follows the curve of the moon */
  for(let i=0;i<38;i++){const s=i%2?1:-1,d=rnd(12,92)*k,drop=R-Math.sqrt(Math.max(0,R*R-Math.min(d,R*.92)**2));
    puff(x0+s*rnd(0,7)*k,y0+rnd(-3,3)*k,rnd(28,50)*k,s*d,drop-rnd(0,14)*k,LAUNCH.smoke+i*26,rnd(1000,1600),rnd(.55,.85))}
  /* trail left behind on the way up */
  const up=p=>-rise*Math.pow(p,2.3);
  for(let i=1;i<=34;i++){const p=Math.pow(i/35,1/2.3);puff(x0+rnd(-3,3)*k,y0+up(p),rnd(18,30)*k,rnd(-9,9)*k,rnd(4,20)*k,LAUNCH.lift+p*LAUNCH.fly,rnd(700,1000),.42)}
  const gl=document.createElement('i');gl.className='ignite';gl.style.cssText=`left:${x0-48*k}px;top:${y0-44*k}px;width:${96*k}px;height:${96*k}px`;box.appendChild(gl);
  gl.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)',offset:.22},{opacity:.7,transform:'scale(.85)',offset:.4},{opacity:1,transform:'scale(1.15)',offset:.75},{opacity:0,transform:'scale(1.4)'}],{duration:1500,delay:LAUNCH.ignite,fill:'both'});
  const r=document.createElement('i');r.className='rocket';r.innerHTML=IC_ROCKET;
  r.style.cssText=`left:${x0}px;top:${y0}px;width:${34*k}px;height:${68*k}px;margin:${-52*k}px 0 0 ${-17*k}px`;box.appendChild(r);
  r.animate([{opacity:0,transform:`translateY(${14*k}px) scale(.6)`},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out',fill:'backwards'});
  const shake=[];for(let i=0;i<=16;i++)shake.push({transform:i===16?'none':`translateX(${(i%2?1:-1)*(.4+i*.07)*k}px)`});
  r.animate(shake,{duration:LAUNCH.lift-LAUNCH.ignite,delay:LAUNCH.ignite});
  const fly=[];for(let i=0;i<=14;i++)fly.push({transform:`translateY(${up(i/14).toFixed(1)}px)`});
  r.animate(fly,{duration:LAUNCH.fly,delay:LAUNCH.lift,fill:'forwards'});
  const fl=r.querySelector('.rk-flame');
  fl.animate([{transform:'scale(0)',opacity:0},{transform:'scale(.7,.45)',opacity:1,offset:.3},{transform:'scale(.9,.7)',opacity:1,offset:.65},{transform:'scale(1.1,1.25)',opacity:1}],{duration:LAUNCH.lift+250-LAUNCH.ignite,delay:LAUNCH.ignite,fill:'both'});
  setTimeout(()=>{launchLock(false);done()},LAUNCH.open);
  setTimeout(()=>box.remove(),3700)}
