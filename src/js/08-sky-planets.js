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

/* orbit rings: three tilted rings round the moon with satellites and a space station on them. Each ring is drawn twice, the far half behind the moon and
   the near half in front. Satellites are positioned from the orbit clock every frame, so redraws never make them jump.
   Sizes are in moon widths. */
const ORB_TILT=-18*Math.PI/180,RINGS=[{a:.67,b:.19,p:34},{a:.79,b:.26,p:-52},{a:.9,b:.34,p:74}],RM=matchMedia('(prefers-reduced-motion: reduce)');
/* ring, starting angle, size in px, look: blue, white or the station (which sizes itself in the CSS). The station keeps to the outer ring, clear of the button text */
const SATS=[[0,2.6,8,'b'],[0,5.9,5.5,'w'],[1,.5,7,'w'],[1,3.7,5,'b'],[2,3.9,7,'w'],[2,5.2,5.5,'w'],[2,.8,6.5,'b'],[2,2.4,0,'stn']];
function orbits(){
  const half=f=>`<svg class="rings ${f?'near':'far'}" viewBox="-125 -125 250 250"><g transform="rotate(-18)">${RINGS.map(({a,b},i)=>`<path d="M${-a*100} 0A${a*100} ${b*100} 0 0 ${f?0:1} ${a*100} 0" opacity="${f?[.75,.6,.45][i]:.26}"/>`).join('')}</g></svg>`;
  return `<span class="orbits" aria-hidden="true">${half(false)}${half(true)}${SATS.map(([,,d,c])=>c==='stn'?'<i class="stn"></i>':`<i class="sat ${c}" style="--d:${d}px"></i>`).join('')}</span>`}
function orbitFrame(){
  const box=document.querySelector('.orbits'),moon=box&&box.parentElement.querySelector('.go');
  if(moon){const w=moon.offsetWidth,t=RM.matches?0:orbT()/1000,cs=Math.cos(ORB_TILT),sn=Math.sin(ORB_TILT),els=box.querySelectorAll('.sat,.stn');
    SATS.forEach(([k,a0,,c],i)=>{const R=RINGS[k],a=a0+t/R.p*Math.PI*2,ex=Math.cos(a)*w*R.a,ey=Math.sin(a)*w*R.b,near=ey>0,e=els[i];
      e.style.transform=`translate(${(ex*cs-ey*sn).toFixed(1)}px,${(ex*sn+ey*cs).toFixed(1)}px) scale(${near?1:.8})`;
      e.style.zIndex=near?4:0;e.style.opacity=near||c==='stn'?1:.7})}
  requestAnimationFrame(orbitFrame)}
requestAnimationFrame(orbitFrame);
/* Start sequence: the rocket appears on top of the moon, the engine lights, smoke rolls down both sides, it lifts off,
   and only then done() runs (which opens Hosting or Playing). With motion off, done() runs straight away.
   It sits on top of the page rather than inside it, so a redraw halfway through can't wipe it. Extra taps while it runs do nothing. */
let launching=false;
/* while it runs the tabs, header and page can't be tapped; they come back the moment the sheet opens */
function launchLock(on){launching=on;document.body.classList.toggle('launching',on);for(const s of ['header','#nav','#app']){const e=document.querySelector(s);if(e)e.inert=on}}
const LAUNCH={ignite:180,smoke:330,lift:1300,fly:1150,open:2450,end:3900};
/* the rocket picture, loaded up front so it is ready the first time Start is tapped */
const RK_IMG=new Image();RK_IMG.src='img/rocket.webp';
/* soft sprites the flame and smoke are painted with; made once, on the first launch */
let RK_SPR=null;
function launchSprites(){
  if(RK_SPR)return RK_SPR;
  const mk=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);return c},rnd=(a,b)=>a+Math.random()*(b-a);
  const dot=(g,x,y,r,rgb,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rgb},${a})`);q.addColorStop(.45,`rgba(${rgb},${a*.55})`);q.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
  /* a lumpy cloud: overlapping blobs, shadow low, light on top */
  const lumps=()=>Array.from({length:17},()=>{const a=rnd(0,6.283),d=Math.sqrt(Math.random())*27;return [64+Math.cos(a)*d,64+Math.sin(a)*d,rnd(15,29)]});
  const cloud=(L,dark,mid,lite)=>mk(128,g=>{for(const [x,y,r] of L)dot(g,x,y+4,r*1.15,dark,.42);for(const [x,y,r] of L)dot(g,x-1,y-2,r*.92,mid,.4);for(const [x,y,r] of L)dot(g,x-r*.2,y-r*.38,r*.5,lite,.34)});
  const sets=Array.from({length:5},lumps),glow=rgb=>mk(64,g=>dot(g,32,32,32,rgb,1));
  return RK_SPR={cold:sets.map(L=>cloud(L,'96,102,112','176,182,191','240,243,247')),warm:sets.map(L=>cloud(L,'150,62,18','244,138,52','255,214,140')),
    red:glow('226,74,14'),org:glow('255,132,28'),yel:glow('255,206,92'),wht:glow('255,250,232')}}
function launchRocket(done){
  if(launching)return;
  const go=document.querySelector('.go');
  if(!go||!S.skyMove||RM.matches){done();return}
  launchLock(true);
  setTimeout(()=>{launchLock(false);done()},LAUNCH.open);
  const m=go.getBoundingClientRect(),R=m.width/2,k=Math.max(.6,R/110),x0=m.left+R,y0=m.top+3*k,W=innerWidth,H=innerHeight,rnd=(a,b)=>a+Math.random()*(b-a);
  let dpr=Math.min(2,devicePixelRatio||1);
  const cv=document.createElement('canvas');cv.className='launch';cv.setAttribute('aria-hidden','true');cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';document.body.appendChild(cv);
  setTimeout(()=>cv.remove(),LAUNCH.end);
  const g=cv.getContext('2d'),SP=launchSprites(),RW=34*k,RH=68*k,rk=document.createElement('canvas');rk.width=RW*dpr*1.5;rk.height=RH*dpr*1.5;
  try{const rg=rk.getContext('2d');rg.imageSmoothingQuality='high';rg.drawImage(RK_IMG,0,0,rk.width,rk.height)}catch(e){}
  const base=y0-6*k,rise=y0+150*k,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const climb=t=>t<LAUNCH.lift?0:rise*Math.pow(clamp((t-LAUNCH.lift)/LAUNCH.fly),2.5);
  const ground=d=>{const q=Math.min(Math.abs(d),R*.96);return R-Math.sqrt(R*R-q*q)}; /* how far the moon's surface has dropped away, d to the side of the pad */
  const smoke=[];let sim=0,t0=null,trail=0;
  const step=dt=>{ /* dt in seconds */
    const up=climb(sim),power=clamp((sim-LAUNCH.ignite)/500);
    /* pad smoke: blasted sideways, slows down, then billows upward. Fades out as the rocket gets away from the ground */
    if(sim>LAUNCH.smoke&&up<90*k){const n=(.95*power+.25)*(1-up/(90*k));for(let i=0,c=Math.floor(n+Math.random());i<c;i++){const s=Math.random()<.5?-1:1;
      smoke.push({pad:1,d:s*rnd(1,9)*k,h:rnd(0,5)*k,vd:s*rnd(40,250)*k*(.45+.55*power),vh:rnd(0,16)*k,r:rnd(8,12)*k,gr:rnd(16,32)*k,a:0,life:rnd(1,1.7),o:rnd(.5,.8),rot:rnd(0,6.28),vr:rnd(-.7,.7),v:Math.random()*5|0})}}
    /* the column left hanging in the air: one puff for every few pixels climbed */
    while(trail<up-34*k&&trail<rise){trail+=7*k;const j=trail/rise;smoke.push({x:x0+rnd(-3,3)*k,y:base-trail+34*k,vx:rnd(-9,9)*k,vy:rnd(6,26)*k,r:rnd(5,7)*k,gr:rnd(9,16)*k,a:0,life:rnd(.6,1),o:.46-.18*j,rot:rnd(0,6.28),vr:rnd(-.6,.6),v:Math.random()*5|0})}
    for(const p of smoke){p.a+=dt;p.rot+=p.vr*dt;p.r+=p.gr*dt*Math.exp(-p.a*1.1);
      if(p.pad){p.d+=p.vd*dt;p.vd*=Math.exp(-2.7*dt);p.vh+=16*k*dt;p.h+=p.vh*dt}else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy*=Math.exp(-1.6*dt)}}
    for(let i=smoke.length-1;i>=0;i--)if(smoke[i].a>smoke[i].life)smoke.splice(i,1);
    sim+=dt*1000};
  const spr=(s,x,y,rx,ry,a)=>{if(a<=.01)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,x-rx,y-ry,2*rx,2*ry)};
  const draw=()=>{
    g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);
    const t=sim,up=climb(t),noz=base-up,power=t<LAUNCH.ignite?0:clamp((t-LAUNCH.ignite)/420),flick=.88+.12*Math.sin(t*.09)+rnd(-.07,.07),fire=power*flick,off=y0-noz;
    const jx=t>LAUNCH.ignite&&up<60*k?rnd(-1,1)*k*.9*power*(1-up/(60*k)):0;
    const cloud=p=>{const f=p.a/p.life,al=p.o*Math.min(1,p.a*9)*Math.pow(1-f,1.15),x=p.pad?x0+p.d:p.x,y=p.pad?y0+ground(p.d)*.9-p.h-p.r*.22:p.y;
      const dist=Math.hypot(x-x0,y-(noz+Math.min(off,40*k))),w=clamp(Math.exp(-dist/(46*k))*1.25*fire+(p.pad?0:Math.exp(-p.a*7)*.8));
      g.save();g.translate(x,y);g.rotate(p.rot*.5);const r=p.r*1.5;spr(SP.cold[p.v],0,0,r,r,al);if(w>.04)spr(SP.warm[p.v],0,0,r,r,al*w);g.restore()};
    /* light the launch throws on the moon and the sky */
    if(fire>0){const fall=Math.exp(-up/(150*k));spr(SP.org,x0,y0-4*k,120*k,88*k,.34*fire*fall);spr(SP.org,x0,noz+16*k,62*k,74*k,.3*fire)}
    smoke.forEach((p,i)=>{if(i%5<3||!p.pad)cloud(p)});
    const front=()=>smoke.forEach((p,i)=>{if(p.pad&&i%5>=3)cloud(p)}),away=up>9*k;
    if(away)front();
    /* exhaust: a tapering plume with a white-hot core; near the pad it hits the ground and sprays out sideways */
    if(fire>0){const len=(up>0?58+Math.min(46,up/(3*k)):46)*k*(.35+.65*power)*flick,room=Math.max(5*k,off+3*k),L=Math.min(len,room),hit=clamp((len-room)/(30*k));
      const lay=(s,wide,long,a,n)=>{for(let i=0;i<n;i++){const q=(i+Math.random()*.8)/n,w=(wide*(.62+.85*Math.sin(Math.min(1,q*1.25+.12)*2.6))*(1-q*.45))*k;spr(s,x0+jx+rnd(-1.1,1.1)*k*q*2,noz+q*L*long,w,w*1.7,a*fire*(1-q*.72))}};
      lay(SP.red,8.5,1.08,.5,16);lay(SP.org,7,.95,.75,16);
      if(hit>0)for(let i=0;i<16;i++){const s=i%2?1:-1,q=Math.pow(Math.random(),1.4),d=s*q*46*k*hit;spr(q>.5?SP.red:SP.org,x0+d,y0+ground(d)-rnd(1,7)*k*(1-q*.5),rnd(9,15)*k*(1-q*.45),rnd(5,9)*k,.62*fire*hit*(1-q*.6))}
      g.globalCompositeOperation='lighter';lay(SP.yel,4.6,.74,.6,12);lay(SP.wht,3.1,.5,.85,9);g.globalCompositeOperation='source-over'}
    const born=clamp(t/200);g.globalAlpha=born;g.drawImage(rk,x0-RW/2+jx,noz-.95*RH+(1-born)*10*k,RW,RH);
    if(!away)front();
    /* the fire burning through the smoke at the pad */
    if(fire>0&&off<70*k){const n=fire*(1-off/(70*k));g.globalCompositeOperation='lighter';spr(SP.red,x0,y0-3*k,(50+22*fire)*k,27*k,.6*n);spr(SP.org,x0+rnd(-2,2)*k,y0-4*k,34*k,19*k,.7*n);spr(SP.yel,x0+rnd(-1,1)*k,y0-4*k,15*k,12*k,.75*n);g.globalCompositeOperation='source-over'}
    cv.style.opacity=clamp((LAUNCH.end-80-t)/700)};
  let last=0,slow=0;
  const loop=now=>{if(!cv.isConnected)return;if(t0===null)t0=now;
    /* a phone that can't keep up gets a coarser picture rather than a jerky one */
    if(last&&now-last>30){if(++slow>5&&dpr>1){dpr=1;cv.width=W;cv.height=H}}last=now;
    const to=Math.min(now-t0,LAUNCH.end);let n=0;while(sim<to&&n++<240)step(1/60);draw();requestAnimationFrame(loop)};
  requestAnimationFrame(loop)}
