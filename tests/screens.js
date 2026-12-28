/* Pixel snapshots of the main screens with a frozen clock, fixed random numbers and no animation,
   so two builds can be compared exactly:  node tests/screens.js <outdir>  then  python3 tests/compare.py <a> <b> */
const path=require('path'),fs=require('fs'),T=__dirname,NM=path.join(T,'node_modules');
const fontRoute=require('./lib/fontroute.js');const {chromium}=require('playwright');
const OUT=process.argv[2]||path.join(T,'out','screens');fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const APP=process.env.APP||'http://localhost:8765/index.html',PREV=process.env.PREV||'http://localhost:8766/play.html';
const NOW=new Date('2026-12-27T20:00:00+11:00').getTime();
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
  async function page(url,w,h,init){
    const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,reducedMotion:'reduce'});
    await ctx.addInitScript(([now])=>{let s=42;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};
      const D=Date;class FD extends D{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}};window.Date=FD;
      const p=performance.now.bind(performance);performance.now=()=>1000;},[NOW]);
    if(init)await ctx.addInitScript(init);
    const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
    await pg.route('**/chart.umd*',r=>r.fulfill({path:path.join(NM,'chart.js/dist/chart.umd.js')}));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/,fontRoute);
    await pg.route(/supabase\.co/,r=>r.abort());
    await pg.goto(url);await pg.addStyleTag({content:'*,*::before,*::after{animation-play-state:paused!important;animation-delay:0s!important;transition:none!important;caret-color:transparent!important} main.anim>*,.gf-sheet,.gf-scrim,.rmenu,.hmenu{animation:none!important}'});
    await pg.waitForTimeout(600);pg._errs=errs;return pg}
  const snap=async(pg,n)=>{await pg.waitForTimeout(350);await pg.screenshot({path:path.join(OUT,n+'.png'),fullPage:true});if(pg._errs.length)console.log('  ✗ JS error on',n,pg._errs.join('; '))};
  const tap=async(pg,sel)=>{await pg.click(sel);await pg.waitForTimeout(250)};
  const setup=async(pg,s)=>{if(!await pg.locator('#su-place').count())return; /* older versions had no second step */ await pg.waitForTimeout(400);if(s)await snap(pg,'phone-setup');await pg.fill('#su-place','Dorm');await tap(pg,'[data-act=su-game] >> nth=0');await tap(pg,'[data-act=su-go]')};
  for(const [w,h,tagn] of [[390,844,'phone'],[844,390,'wide']]){
    const pg=await page(PREV,w,h);
    for(const v of ['session','graphs','stats','history']){await pg.evaluate(v=>{location.hash='#'+v},v);await pg.waitForTimeout(400);await snap(pg,`${tagn}-${v}`)}
    if(tagn==='phone'){
      await pg.evaluate(()=>{location.hash='#graphs'});await pg.waitForTimeout(300);
      if(await pg.locator('.gf-btn').count()){await tap(pg,'.gf-btn >> nth=0');await snap(pg,'phone-filters');await tap(pg,'.gf-x')}
      if(await pg.locator('.bd-row').count()){await tap(pg,'.bd-row >> nth=0');await snap(pg,'phone-breakdown');await pg.evaluate(()=>{location.hash='#session'});await pg.waitForTimeout(300)}
      await pg.evaluate(()=>{location.hash='#session'});await pg.waitForTimeout(300);
      await tap(pg,'[data-act=exp-menu]');await snap(pg,'phone-menu');await tap(pg,'[data-act=exp-menu]');
      await tap(pg,'#hlogo');await snap(pg,'phone-role-menu');await tap(pg,'#hlogo');
      await tap(pg,'.go');await snap(pg,'phone-start-choice');
    }
  }
  // sign-in screen on the real app (cloud on, not signed in)
  const g=await page(APP,390,844,()=>{window.LONESTAR_CLOUD={url:'http://127.0.0.1:9',key:'x'};window.LONESTAR_TOUR=true});if(await g.locator('[data-act=g-tour-next]').count()){for(const i of [1,2,3]){await snap(g,'phone-tour'+i);if(i<3)await g.click('[data-act=g-tour-next]')}await g.click('[data-act=g-tour-skip]')}await snap(g,'phone-welcome');
  await g.click('[data-act=g-to-signup]');await snap(g,'phone-signup');
  // live hosting session, close-out panel, playing session, past night
  {const pg=await page(PREV,390,844);
   await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg,1);
   await pg.fill('#add-name','Zed');await pg.keyboard.press('Enter');await pg.waitForTimeout(300);await pg.evaluate(()=>document.activeElement.blur());await snap(pg,'phone-live-host');
   await tap(pg,'[data-act=bust] >> nth=0');await tap(pg,'[data-act=end-start]');await snap(pg,'phone-end-host');
   await tap(pg,'[data-act=end]');if(await pg.locator('.rs').count()){await snap(pg,'phone-result');await tap(pg,'[data-act=sh-open]');await pg.waitForTimeout(900);await snap(pg,'phone-share');await tap(pg,'[data-act=sh-close]');await tap(pg,'[data-act=rs-done]')}await snap(pg,'phone-after-close');
   await pg.evaluate(()=>{location.hash='#session'});await pg.waitForTimeout(300);await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=play]');await setup(pg);await snap(pg,'phone-live-play');
   await pg.evaluate(()=>{location.hash='#session'});await pg.waitForTimeout(200);}
  {const pg=await page(PREV,390,844);await tap(pg,'[data-act=toggle-past]');await snap(pg,'phone-past-night');}
  // account page (signed in, profile cached, server unreachable)
  {const pg=await page(APP,390,844,()=>{window.LONESTAR_CLOUD={url:'http://127.0.0.1:9',key:'x'};if(!localStorage.getItem('lonestar.auth')){
      localStorage.setItem('lonestar.auth',JSON.stringify({access_token:'x.eyJzdWIiOiJ0In0.x',refresh_token:'r',exp:9e15,email:'jacob@example.com',username:'jacob',uid:'t'}));
      localStorage.setItem('lonestar.profile',JSON.stringify({display_name:'Jacob',color:'#5fb4f0'}));localStorage.setItem('lonestar.linked','t')}});
   await tap(pg,'[data-act=exp-menu]');await snap(pg,'phone-menu-signedin');await tap(pg,'[data-act=acct-page]');await snap(pg,'phone-account');
   await tap(pg,'.pf-pic[data-act=pf-edit]');await snap(pg,'phone-account-picture');await tap(pg,'[data-act=ac-pw-open]');await snap(pg,'phone-account-password');}
  await b.close();console.log('screens saved to',OUT);
})();
