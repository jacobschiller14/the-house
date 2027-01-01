/* Accounts: sign-up gate, keep/start fresh, profile, account page, sign out, delete. Uses the mock server on 8790. */
const path=require('path'),T=__dirname,OUTROOT=path.join(T,'out'),NM=path.join(T,'node_modules');
const CHROME=process.env.CHROME||'/usr/bin/google-chrome';
const fontRoute=require('./lib/fontroute.js');
const {chromium}=require('playwright');
const APP=process.argv[2]||'http://localhost:8765/index.html', SB='http://127.0.0.1:8790';
const problems=[];const bad=m=>{problems.push(m);console.log('  ✗',m)};const ok=m=>console.log('  ✓',m);
const expect=(c,m)=>c?ok(m):bad(m);
const dump=async()=>(await fetch(SB+'/_dump')).json();
const now=Date.now(),D=864e5;
const DATA={players:{p1:{id:'p1',name:'Mike'}},sessions:{s1:{id:'s1',game:'Blackjack',location:'Dorm',startedAt:now-2*D,endedAt:now-2*D+3600e3,entries:[{pid:'p1',name:'Mike',buyIn:20,cashOut:5}]},s2:{id:'s2',game:'Blackjack',location:'Dorm',startedAt:now-D,endedAt:now-D+3600e3,entries:[{pid:'p1',name:'Mike',buyIn:20,cashOut:30}]}},games:null};
(async()=>{
  await fetch(SB+'/_reset');
  const b=await chromium.launch({executablePath:CHROME});
  let shotN=0;
  async function phone(seed,{w=375,h=667,tour=false,ua}={}){
    const ctx=await b.newContext({viewport:{width:w,height:h},bypassCSP:true,...(ua?{userAgent:ua}:{})});
    await ctx.addInitScript(([sb,d,tr])=>{window.LONESTAR_CLOUD={url:sb,key:'anon'};window.LONESTAR_TOUR=tr;if(!localStorage.getItem('__seeded')){localStorage.clear();if(d)localStorage.setItem('thehouse.v1',JSON.stringify(d));localStorage.setItem('__seeded','1')}},[SB,seed||null,tour]);
    const pg=await ctx.newPage();
    pg.on('pageerror',e=>bad('JS error: '+e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|net::/.test(m.text()))bad('console: '+m.text().slice(0,140))});
    await pg.route('**/chart.umd*',r=>r.fulfill({path:path.join(NM,'chart.js/dist/chart.umd.js')}));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/,fontRoute);
    await pg.goto(APP);await pg.waitForTimeout(300);await pg.waitForFunction(()=>!document.getElementById('splash'));return pg}
  const shot=async(pg,n)=>{await pg.waitForTimeout(250);await pg.screenshot({path:`${path.join(OUTROOT,'accounts')}/${String(++shotN).padStart(2,'0')}-${n}.png`})};
  const gateOn=pg=>pg.evaluate(()=>!!document.querySelector('#gate-root .gate'));
  const small=pg=>pg.evaluate(()=>[...document.querySelectorAll('input')].filter(e=>e.type!=='file'&&e.offsetParent&&parseFloat(getComputedStyle(e).fontSize)<16).map(e=>e.id||e.type));
  const sideways=pg=>pg.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  const err=pg=>pg.evaluate(()=>document.querySelector('#gate-root .err,#acct-root .err')?.textContent||'');
  const PW='hunter22';
  async function signIn(pg,email,pw=PW){await pg.fill('#g-email',email);await pg.fill('#g-pw',pw);await pg.click('[data-act=g-signin]');await pg.waitForTimeout(900)}
  async function signUp(pg,email,pw=PW){await pg.click('[data-act=g-to-signup]');await pg.fill('#g-email',email);await pg.fill('#g-pw',pw);await pg.click('[data-act=g-signup]');await pg.waitForSelector('#g-code');await pg.fill('#g-code','12345678');await pg.click('[data-act=g-verify]');await pg.waitForTimeout(900)}
  require('fs').rmSync(path.join(OUTROOT,'accounts'),{recursive:true,force:true});require('fs').mkdirSync(path.join(OUTROOT,'accounts'),{recursive:true});

  console.log('0. Welcome tour');
  for(const [w,h] of [[320,568],[390,844],[844,390]]){const T0=await phone(null,{w,h,tour:true});expect(await T0.isVisible('[data-act=g-tour-next]'),`${w}x${h}: tour shows first on a new phone`);
    for(let i=0;i<3;i++){const o=await T0.evaluate(()=>{const g=document.querySelector('.gate'),b=document.querySelector('[data-act=g-tour-next]').getBoundingClientRect(),a=document.querySelector('.t-art').firstElementChild.getBoundingClientRect(),t=document.querySelector('.t-txt').getBoundingClientRect();return {b:b.bottom<=innerHeight+1||g.scrollHeight>g.clientHeight,o:a.bottom<=t.top+14,s:g.scrollWidth<=g.clientWidth+1}});expect(o.b&&o.o&&o.s,`page ${i+1} fits `+JSON.stringify(o));await shot(T0,'tour'+i);if(i<2){await T0.click('[data-act=g-tour-next]');await T0.waitForTimeout(400)}}
    if(w===390){await T0.click('[data-act=g-tour-next]');expect(await T0.isVisible('[data-act=g-signup]'),'the last page leads to Create account');await T0.click('[data-act=g-back]')}else await T0.click('[data-act=g-tour-skip]');
    expect(await T0.isVisible('[data-act=g-signin]'),'then the sign-in page');await T0.reload();await T0.waitForTimeout(1500);expect(await T0.isVisible('[data-act=g-signin]'),'tour shows only once');await T0.context().close()}

  /* Safari's own bars leave about 641px on an iPhone: the moon has to stay above the title there too, so its place follows the visible height (svh) */
  for(const [w,h] of [[390,641],[390,844],[375,553],[320,568],[844,390]]){const P=await phone(null,{w,h});const o=await P.evaluate(()=>{const m=document.querySelector('.g-moon2').getBoundingClientRect();return document.querySelector('.g-in h1').getBoundingClientRect().top-((m.top+m.bottom)/2+280)});expect(o>=16,`${w}x${h}: the moon stays clear of the title (${Math.round(o)}px)`);await P.context().close()}
  console.log('0a. Add to Home Screen after signing up and signing in on a phone');
  {const P=await phone(null,{w:390,h:844,tour:true,ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'});const a2=()=>P.locator('[data-act=g-a2h-no]').count(),settle=()=>P.waitForTimeout(2200);
    expect(await a2()===0,'signed out: the tour comes first');await P.click('[data-act=g-tour-skip]');await signUp(P,'phone@test.com');await P.fill('#pf-name','Pat');await P.click('[data-act=g-profile]');await settle();
    expect(await a2()===1,'shown after signing up');await shot(P,'add-home');await P.click('[data-act=g-a2h-no]');expect(await P.isVisible('.go')&&!(await gateOn(P)),'Not now opens the app');
    await P.reload();await settle();expect(await a2()===1,'shown on the next opening');await P.click('[data-act=g-a2h-no]');
    await P.click('[data-act=exp-menu]');await P.click('[data-act=acct-page]');await P.click('[data-act=ac-out]');await P.waitForTimeout(300);await P.click('[data-act=ac-out]');await P.waitForTimeout(400);
    await P.evaluate(()=>localStorage.removeItem('lonestar.tour2'));await signIn(P,'phone@test.com');await settle();expect(await P.isVisible('[data-act=g-tour-skip]'),'the tour, if due, comes first');await P.click('[data-act=g-tour-skip]');expect(await a2()===1,'then Add to Home Screen');
    await P.click('[data-act=g-a2h-no]');expect(!(await gateOn(P)),'then Home');await P.context().close();await fetch(SB+'/_reset')}
  console.log('0b. Loading screen after signing in, and the tour');
  {const P=await phone(null,{w:390,h:844,tour:true});const splash=()=>P.locator('#splash').count(),tour=()=>P.locator('[data-act=g-tour-next]').count();
    await P.reload();expect(await splash()===0,'signed out: no loading screen before the tour');await P.click('[data-act=g-tour-skip]');
    const make=async e=>{await P.click('[data-act=g-to-signup]');await P.fill('#g-email',e);await P.fill('#g-pw',PW);await P.click('[data-act=g-signup]');await P.waitForSelector('#g-code');await P.fill('#g-code','12345678');await P.click('[data-act=g-verify]');await P.waitForSelector('#pf-name');await P.fill('#pf-name','Tess');await P.click('[data-act=g-profile]')};
    const arrive=async m=>{await P.waitForSelector('#splash',{timeout:4000}).catch(()=>{});expect(await splash()===1,m+': loading screen shows');await shot(P,'login-splash');await P.waitForFunction(()=>!document.querySelector('#splash'))};
    const out=async()=>{await P.click('[data-act=exp-menu]');await P.click('[data-act=acct-page]');await P.click('[data-act=ac-out]');await P.waitForTimeout(300);await P.click('[data-act=ac-out]');await P.waitForTimeout(400)};
    const inn=async()=>{await P.fill('#g-email','tess@test.com');await P.fill('#g-pw',PW);await P.click('[data-act=g-signin]')};
    await make('tess@test.com');await arrive('new account');expect(await tour()===0&&await P.isVisible('.go'),'tour already seen before signing up: straight to Home');
    await out();await inn();await arrive('signing in');expect(await tour()===0,'no second tour');
    await out();await P.evaluate(()=>localStorage.removeItem('lonestar.tour2'));
    await inn();await arrive('signing in again');expect(await tour()===1,'someone who never saw the tour gets it after signing in');await P.click('[data-act=g-tour-next]');await P.click('[data-act=g-tour-next]');expect(/Get started/.test(await P.textContent('[data-act=g-tour-next]')),'its last button opens the app');await P.click('[data-act=g-tour-next]');expect(await P.isVisible('.go')&&!(await gateOn(P)),'then Home');
    await out();await make('tess2@test.com');await arrive('second account');expect(await tour()===1,'a new account on the same phone gets the tour');await P.click('[data-act=g-tour-skip]');expect(!(await gateOn(P)),'Skip opens the app');
    await P.reload();expect(await splash()===1,'signed in: loading screen on opening the app');await P.waitForFunction(()=>!document.querySelector('#splash'));expect(await tour()===0,'no tour on reopening');await P.context().close();await fetch(SB+'/_reset')}

  console.log('1. Brand-new phone, new account');
  let A=await phone(null);
  expect(await gateOn(A),'welcome screen shows on first open');
  expect(await A.evaluate(()=>getComputedStyle(document.querySelector('#app')).visibility==='hidden'),'app is hidden behind it');
  expect((await small(A)).length===0,'no text box under 16px on welcome');expect(!(await sideways(A)),'welcome does not scroll sideways');
  await shot(A,'welcome');
  expect(await A.isVisible('#g-pw')&&await A.isVisible('[data-act=g-to-signup]')&&await A.isVisible('[data-act=g-forgot]'),'welcome has email, password, Create account, Forgot password');
  expect(await A.getAttribute('#g-pw','autocomplete')==='current-password'&&await A.getAttribute('#g-email','autocomplete')==='username','password managers can fill sign-in');
  await A.fill('#g-email','nobody@test.com');await A.fill('#g-pw','whatever1');await A.click('[data-act=g-signin]');await A.waitForTimeout(400);
  expect(/Wrong email or password/.test(await err(A)),'unknown account: wrong email or password');
  expect(await A.inputValue('#g-email')==='nobody@test.com'&&await A.inputValue('#g-pw')==='','email kept, password cleared after a wrong try');
  await A.click('[data-act=pw-eye]');expect(await A.getAttribute('#g-pw','type')==='text','Show reveals the password');await A.click('[data-act=pw-eye]');
  await A.click('[data-act=g-to-signup]');expect(await A.inputValue('#g-email')==='nobody@test.com','email carried to Create account');
  expect(await A.getAttribute('#g-pw','autocomplete')==='new-password','sign-up asks for a new password');await shot(A,'signup');
  await A.fill('#g-email','nope');await A.fill('#g-pw','hunter22');await A.click('[data-act=g-signup]');expect(/valid email/.test(await err(A)),'bad email is caught');
  await A.fill('#g-email','jacob@test.com');await A.fill('#g-pw','short');await A.click('[data-act=g-signup]');expect(/8 characters/.test(await err(A)),'short password is caught');
  await A.fill('#g-pw','hunter22');await A.press('#g-pw','Enter');await A.waitForSelector('#g-code');await shot(A,'code');
  expect(/Confirm account/.test(await A.textContent('[data-act=g-verify]')),'code screen confirms the account');
  let dd=await dump();expect(dd.sent.filter(x=>x[0]==='signup').length===1,'one code emailed on sign-up');
  await A.click('[data-act=g-resend]');await A.waitForTimeout(300);expect(/new code/.test(await A.textContent('.gate')),'Send a new code works');
  expect(/8-digit/.test(await A.textContent('.gate')),'says 8-digit code');
  await A.fill('#g-code','123456');await A.click('[data-act=g-verify]');expect(/8-digit/.test(await err(A)),'6 digits is too short');
  await A.fill('#g-code','11111111');await A.click('[data-act=g-verify]');await A.waitForTimeout(500);expect(/didn’t work/.test(await err(A)),'wrong code is caught');
  await A.fill('#g-code','12345678');await A.click('[data-act=g-verify]');await A.waitForTimeout(900);
  expect(await A.isVisible('#pf-name'),'goes to profile setup (no keep/fresh question when phone is empty)');
  expect((await small(A)).length===0,'no text box under 16px on profile');await shot(A,'profile');
  await A.click('[data-act=g-profile]');expect(/Add your name/.test(await err(A)),'name is required');
  await A.fill('#pf-name','Jacob Schiller');await A.click('.pf-col:nth-child(3)');
  expect(await A.inputValue('#pf-name')==='Jacob Schiller','picking a colour keeps the typed name');
  await A.setInputFiles('#pf-file',path.join(T,'fixtures/face.png'));await A.waitForTimeout(500);
  expect(await A.evaluate(()=>/url\(/.test(document.querySelector('.pf-pic .uav').style.backgroundImage)),'photo shows in the circle');await shot(A,'profile-photo');
  await A.click('[data-act=g-profile]');await A.waitForTimeout(700);
  expect(!(await gateOn(A)),'app opens after profile');
  let d=await dump();const prof=Object.values(d.prof)[0];
  expect(prof&&prof.display_name==='Jacob Schiller'&&/^data:image\/jpeg/.test(prof.avatar||''),'profile with photo saved to account');
  expect(prof&&prof.avatar.length<120000,'photo is small enough for the database rule ('+(prof?prof.avatar.length:0)+' chars)');
  await shot(A,'home-after');
  await A.click('[data-act=exp-menu]');await A.waitForTimeout(300);
  expect(/Jacob Schiller/.test(await A.textContent('.hmenu')),'⋯ menu shows the name');await shot(A,'menu');
  // log a session so the account has data
  await A.evaluate(()=>{const id='z'+Date.now();S.sessions[id]={id,game:'Blackjack',location:'Apt',startedAt:Date.now()-7200e3,endedAt:Date.now()-3600e3,entries:[{pid:'pz',name:'Zed',buyIn:10,cashOut:0}]};S.players.pz={id:'pz',name:'Zed'};save('sessions',S.sessions[id],0);save('players',S.players.pz,0);});
  await A.evaluate(()=>cloud.syncNow());d=await dump();
  expect(Object.keys(d.rows).filter(k=>k.includes('/sessions/')).length===1,'new session synced up');

  console.log('2. Account page');
  await A.click('[data-act=acct-page]');await A.waitForTimeout(500);await shot(A,'account');
  expect((await small(A)).length===0,'no text box under 16px on account page');
  expect(await A.inputValue('#pf-name')==='Jacob Schiller','account page shows the name');
  await A.fill('#acct-name','x');await A.click('[data-act=ac-save]');expect(/3–20/.test(await err(A)),'bad username caught');
  await A.fill('#acct-name','jacob_s');await A.fill('#pf-name','Jake');await A.click('[data-act=ac-save]');await A.waitForTimeout(600);
  d=await dump();expect(Object.values(d.prof)[0].display_name==='Jake','name change saved');
  expect(await A.evaluate(()=>cloud.username)==='jacob_s','username saved');
  expect(await A.isVisible('.ac-sheet'),'account page stays open after saving');
  expect(await A.textContent('[data-act=ac-save]')==='Changes Saved!'&&await A.isDisabled('[data-act=ac-save]'),'button says Changes Saved! and can’t be pressed');
  await shot(A,'saved');
  await A.type('#pf-name','e');await A.waitForTimeout(100);
  expect(await A.textContent('[data-act=ac-save]')==='Save changes'&&!(await A.isDisabled('[data-act=ac-save]')),'typing brings Save changes back');
  expect(await A.evaluate(()=>document.activeElement.id)==='pf-name','still typing in the box');
  await A.fill('#pf-name','Jake');await A.click('[data-act=ac-save]');await A.waitForTimeout(500);
  await A.click('.pf-pic[data-act=pf-edit]');await A.click('.pf-col:nth-child(4)');await A.waitForTimeout(150);
  expect(!(await A.isDisabled('[data-act=ac-save]')),'changing the picture brings Save changes back');
  await A.click('.pf-pick [data-act=pf-edit]');
  expect(!(await A.isVisible('.pf-pick')),'picture options hidden until the pencil is tapped');
  expect(await A.isVisible('.pf-pen'),'pencil shows on the picture');
  await A.fill('#pf-name','Jake Typed');await A.click('.pf-pic[data-act=pf-edit]');await A.waitForTimeout(250);
  expect(await A.isVisible('.pf-pick'),'pencil opens picture options');expect(await A.inputValue('#pf-name')==='Jake Typed','typed name kept when opening');
  expect(!(await A.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)),'options fit the screen');await shot(A,'pic-edit');
  await A.setInputFiles('#pf-file',path.join(T,'fixtures/face.png'));await A.waitForTimeout(500);
  expect(!(await A.isVisible('.pf-pick'))&&await A.evaluate(()=>/url\(/.test(document.querySelector('.pf-pic .uav').style.backgroundImage)),'choosing a photo shows it and closes options');
  await A.click('.pf-pic[data-act=pf-edit]');await A.click('.pf-col:nth-child(2)');await A.waitForTimeout(200);
  expect(await A.isVisible('.pf-pick')&&!(await A.evaluate(()=>/url\(/.test(document.querySelector('.pf-pic .uav').style.backgroundImage))),'picking a colour replaces the photo');await shot(A,'pic-colour');
  await A.click('.pf-pick [data-act=pf-edit]');expect(!(await A.isVisible('.pf-pick')),'Done closes options');
  await A.fill('#pf-name','Jake');await A.click('[data-act=ac-save]');await A.waitForTimeout(500);
  d=await dump();const pr=Object.values(d.prof)[0];expect(!pr.avatar&&pr.color==='#6fcf97','colour saved, photo removed');
  expect(await A.textContent('[data-act=ac-save]')==='Changes Saved!','saved again');
  await A.click('.gf-x[data-act=acct-close]');

  console.log('2a. Change password');
  await A.click('[data-act=exp-menu]');await A.click('[data-act=acct-page]');await A.waitForTimeout(400);
  await A.click('[data-act=ac-pw-open]');expect(await A.isVisible('#ac-pw'),'Change password opens a box');await shot(A,'change-pw');
  await A.fill('#ac-pw','abc');await A.click('[data-act=ac-pw-save]');expect(/8 characters/.test(await A.textContent('.ac-pw .err')),'too short caught');
  await A.fill('#ac-pw','hunter22');await A.click('[data-act=ac-pw-save]');await A.waitForTimeout(300);expect(/already your password/.test(await A.textContent('.ac-pw .err')),'same password caught');
  await A.fill('#ac-pw','newpass99');await A.press('#ac-pw','Enter');await A.waitForTimeout(400);
  expect(/Password changed/.test(await A.textContent('[data-act=ac-pw-open]')),'shows Password changed');
  dd=await dump();expect(dd.pw['jacob@test.com']==='newpass99','new password saved');
  expect(await A.inputValue('#pf-name')==='Jake','name box untouched');
  await A.click('.gf-x[data-act=acct-close]');

  console.log('2b. The space station stops with Moving background off');
  const st=()=>A.evaluate(()=>{const e=document.querySelector('.stn');return e?e.style.transform:'none'});
  const moving=async()=>{const a=await st();await A.waitForTimeout(700);return a!==await st()};
  await A.evaluate(()=>{location.hash='#session'});await A.waitForTimeout(300);
  expect(await moving(),'station moves with it on');
  await A.click('[data-act=exp-menu]');await A.click('[data-act=sky-move]');await A.waitForTimeout(300);await A.click('main',{position:{x:5,y:5}}).catch(()=>{});
  const o1=await st();expect(o1!=='none'&&!(await moving()),'station stops with it off');
  await A.waitForTimeout(500);await A.evaluate(()=>render());await A.waitForTimeout(100);
  expect(o1===await st(),'stopped station stays put after a redraw');
  await A.reload();await A.waitForTimeout(700);expect(!(await moving()),'still stopped after reopening the app');
  await A.click('[data-act=exp-menu]');await A.click('[data-act=sky-move]');await A.waitForTimeout(300);
  expect(await moving(),'turning it back on starts it again');

  console.log('3. Phone with sessions already on it: keep them');
  let B=await phone(DATA);
  expect(await gateOn(B),'gate shows even with data on the phone');
  await signIn(B,'jacob@test.com','hunter22');expect(/Wrong email/.test(await err(B)),'old password no longer works');
  await signIn(B,'jacob@test.com','newpass99');
  expect(/2 sessions/.test(await B.textContent('.gate')),'asks about the 2 sessions');await shot(B,'import');
  await B.click('[data-act=g-keep]');await B.waitForTimeout(1000);
  expect(!(await gateOn(B)),'returning account skips profile setup');
  expect(await B.evaluate(()=>Object.keys(S.sessions).length)===3,'phone now has its 2 + the account’s 1');
  d=await dump();expect(Object.keys(d.rows).filter(k=>k.includes('/sessions/')).length===3,'the 2 sessions uploaded');
  await B.reload();await B.waitForTimeout(800);expect(!(await gateOn(B)),'stays signed in after reload');

  console.log('4. Another phone with sessions: start fresh');
  let C=await phone({players:{q:{id:'q',name:'Old'}},sessions:{o1:{id:'o1',game:'UTH',location:'',startedAt:now-9*D,endedAt:now-9*D+3600e3,entries:[{pid:'q',name:'Old',buyIn:5,cashOut:0}]}},games:null});
  await signIn(C,'jacob@test.com','newpass99');
  await C.click('[data-act=g-fresh]');expect(/Tap again/.test(await C.textContent('[data-act=g-fresh]')),'start fresh asks to confirm');
  await C.click('[data-act=g-fresh]');await C.waitForTimeout(1000);
  const cs=await C.evaluate(()=>Object.keys(S.sessions));
  expect(cs.length===3&&!cs.includes('o1'),'old phone session removed, account sessions loaded');
  d=await dump();expect(!Object.keys(d.rows).some(k=>k.endsWith('/o1')),'removed session never went to the account');

  console.log('5. Sign out');
  await C.evaluate(()=>{location.hash='#history'});await C.waitForTimeout(400);
  await C.click('[data-act=exp-menu]');await C.click('[data-act=acct-page]');await C.waitForTimeout(400);
  await C.click('[data-act=ac-out]');await C.waitForTimeout(300);expect(/Tap again/.test(await C.textContent('.ac-out')),'sign out asks to confirm');
  await C.click('[data-act=ac-out]');await C.waitForTimeout(500);
  expect(await gateOn(C),'back to welcome after sign out');
  expect(await C.evaluate(()=>{const x=JSON.parse(localStorage.getItem('thehouse.v1')||'{}');return Object.keys(x.sessions||{}).length})===0,'sessions removed from the phone');
  expect(await C.evaluate(()=>!localStorage.getItem('lonestar.auth')),'sign-in removed');
  await C.reload();await C.waitForTimeout(700);expect(await gateOn(C),'still on welcome after reload');
  await signIn(C,'jacob@test.com','newpass99');expect(!(await gateOn(C))&&await C.evaluate(()=>Object.keys(S.sessions).length)===3,'signing back in brings everything back, no questions');
  expect(await C.evaluate(()=>S.view==='session'&&document.querySelector('nav a.on')?.getAttribute('href')==='#session'),'signed out on History, signed back in on Home');

  console.log('6. Session runs out');
  await B.evaluate(()=>{const a=JSON.parse(localStorage.getItem('lonestar.auth'));a.exp=1;localStorage.setItem('lonestar.auth',JSON.stringify(a))});
  await B.reload();await B.waitForTimeout(1500);
  await B.evaluate(()=>{location.hash='#graphs'});await B.waitForTimeout(300);
  expect(await gateOn(B),'gate shows when the sign-in expires');expect(/signed out/i.test(await B.textContent('.gate')),'says why');await shot(B,'expired');
  expect(await B.evaluate(()=>Object.keys(S.sessions).length)===3,'data still on the phone');
  await signIn(B,'jacob@test.com','newpass99');expect(!(await gateOn(B)),'signing in again: no keep/fresh question for the same account');
  expect(await B.evaluate(()=>S.view==='session'),'expired on Graphs, signed back in on Home');

  console.log('7. Old signed-in user with no profile yet');
  await fetch(SB+'/_reset');
  let E=await phone(DATA);
  await signUp(E,'new@test.com');await E.click('[data-act=g-keep]');await E.waitForTimeout(900);
  expect(await E.isVisible('#pf-name'),'new account with data: asks keep, then profile');
  await E.fill('#pf-name','Sam');await E.click('[data-act=g-profile]');await E.waitForTimeout(600);expect(!(await gateOn(E)),'in');

  console.log('7b. Signed in from the old version, no profile yet');
  await fetch(SB+'/auth/v1/otp',{method:'POST',body:JSON.stringify({email:'old@test.com'})});
  const tk=await (await fetch(SB+'/auth/v1/verify',{method:'POST',body:JSON.stringify({type:'email',email:'old@test.com',token:'12345678'})})).json();
  let G=await phone(DATA);
  await G.evaluate(t=>{localStorage.setItem('lonestar.auth',JSON.stringify({access_token:t.access_token,refresh_token:t.refresh_token,exp:Date.now()+36e5,email:'old@test.com',username:'oldie'}))},tk);
  await G.reload();await G.waitForTimeout(1200);
  expect(await gateOn(G)&&await G.isVisible('#pf-name'),'old user gets the profile step');
  expect(await G.inputValue('#pf-name')==='oldie','name starts from their old username');
  expect(!(await G.isVisible('[data-act=g-keep]')),'no keep/fresh question for their already-synced data');
  await G.fill('#pf-name','Old Timer');await G.click('[data-act=g-profile]');await G.waitForTimeout(600);expect(!(await gateOn(G)),'in');
  await G.reload();await G.waitForTimeout(800);expect(!(await gateOn(G)),'no gate after reload');
  console.log('7c. Old user sets a password with Forgot password');
  await G.click('[data-act=exp-menu]');await G.click('[data-act=acct-page]');await G.waitForTimeout(300);await G.click('[data-act=ac-out]');await G.waitForTimeout(200);await G.click('[data-act=ac-out]');await G.waitForTimeout(500);
  await signIn(G,'old@test.com','anything1');expect(/Wrong email/.test(await err(G))&&/Forgot password/.test(await err(G)),'no password yet: points to Forgot password');
  await G.click('[data-act=g-forgot]');expect(await G.inputValue('#g-email')==='old@test.com','email carried to reset');await shot(G,'forgot');
  await G.click('[data-act=g-recover]');await G.waitForSelector('#g-code');
  dd=await dump();expect(dd.sent.some(x=>x[0]==='recovery'&&x[1]==='old@test.com'),'reset code emailed');
  await G.fill('#g-code','11111111');await G.click('[data-act=g-verify]');await G.waitForTimeout(400);expect(/didn’t work/.test(await err(G)),'wrong reset code caught');
  await G.fill('#g-code','87654321');await G.click('[data-act=g-verify]');await G.waitForTimeout(500);
  expect(await G.isVisible('#g-pw')&&/new password/i.test(await G.textContent('.gate')),'asks for a new password');await shot(G,'newpw');
  await G.fill('#g-pw','short');await G.click('[data-act=g-newpw]');expect(/8 characters/.test(await err(G)),'short caught');
  await G.fill('#g-pw','oldtimer1');await G.click('[data-act=g-newpw]');await G.waitForTimeout(900);
  expect(!(await gateOn(G))&&await G.evaluate(()=>S.view==='session'),'reset signs them in to Home');
  dd=await dump();expect(dd.pw['old@test.com']==='oldtimer1','password set');
  await G.click('[data-act=exp-menu]');await G.click('[data-act=acct-page]');await G.waitForTimeout(300);await G.click('[data-act=ac-out]');await G.waitForTimeout(200);await G.click('[data-act=ac-out]');await G.waitForTimeout(500);
  await signIn(G,'old@test.com','oldtimer1');expect(!(await gateOn(G)),'signs in with the new password');
  console.log('7d. Sign-up with an email that already has an account');
  let H2=await phone(null);await H2.click('[data-act=g-to-signup]');await H2.fill('#g-email','old@test.com');await H2.fill('#g-pw','whatever99');await H2.click('[data-act=g-signup]');await H2.waitForTimeout(400);
  expect(/already an account/.test(await err(H2)),'says the account already exists');
  console.log('7e. Sign-up not finished, then signing in');
  await H2.click('[data-act=g-back]');await H2.click('[data-act=g-to-signup]');await H2.fill('#g-email','half@test.com');await H2.fill('#g-pw','halfway12');await H2.click('[data-act=g-signup]');await H2.waitForSelector('#g-code');
  await H2.click('[data-act=g-back]');await H2.click('[data-act=g-back]');
  await signIn(H2,'half@test.com','halfway12');expect(await H2.isVisible('#g-code')&&/isn’t confirmed/.test(await H2.textContent('.gate')),'unconfirmed account goes to the code screen');
  await H2.fill('#g-code','12345678');await H2.click('[data-act=g-verify]');await H2.waitForTimeout(900);expect(await H2.isVisible('#pf-name'),'then profile');

  console.log('7f. Import on one phone, see it on another');
  { const X=await phone(null);await signUp(X,'two@test.com');await X.waitForSelector('#pf-name',{timeout:5000});await X.fill('#pf-name','Two');await X.click('[data-act=g-profile]');await X.waitForFunction(()=>!document.querySelector('#gate-root .gate')&&!document.querySelector('#splash'));
    const night=(id,back,cash)=>({id,game:'Blackjack',location:'Dorm',status:'closed',startedAt:now-back*D,endedAt:now-back*D+36e5,entries:[{pid:'p1',name:'Mike',buyIn:50,cashOut:cash}]});
    const file=s=>({name:'b.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'the-house',v:1,players:[{id:'p1',name:'Mike'}],sessions:s,games:['Blackjack']}))});
    const pick=async(pg,s)=>{await pg.evaluate(()=>{if(!document.querySelector('#ac-datamsg'))document.querySelector('[data-act=exp-menu]').click(),document.querySelector('[data-act=acct-page]').click()});await pg.setInputFiles('#bk-file',file(s))};
    const nets=pg=>pg.evaluate(()=>Object.values(S.sessions).map(s=>s.id+':'+houseNet(s)).sort().join());
    const line=pg=>pg.evaluate(()=>syncLine());
    await pick(X,[night('n1',5,0),night('n2',4,80)]);await X.waitForFunction(()=>/Synced to your account/.test(S.bkMsg||''),null,{timeout:6000}).catch(()=>bad('no "synced" message after an import'));
    const Y=await phone(null);await signIn(Y,'two@test.com');await Y.waitForFunction(()=>!document.querySelector('#gate-root .gate')&&!document.querySelector('#splash'));
    expect(await nets(Y)==='n1:50,n2:-30','second device has the first import');
    // a newer file changes one night and adds one, while the connection is stuck
    let free;const stuck=new Promise(r=>free=r);await X.route(/rest\/v1\/docs/,async r=>{await stuck;await r.continue().catch(()=>{})});
    await pick(X,[night('n1',5,20),night('n2',4,80),night('n3',3,0)]);await X.waitForTimeout(700);
    const mid=await line(X);expect(!/^Synced/.test(mid),'does not say Synced while the upload is stuck ('+mid+')');
    expect(/Syncing/.test(await X.textContent('#ac-datamsg')),'the Account page says Syncing…');
    free();await X.waitForFunction(()=>/Synced to your account/.test(S.bkMsg||''),null,{timeout:12000}).catch(()=>bad('never finished after the connection came back'));
    expect(/^Synced/.test(await line(X)),'says Synced once it is up');
    await Y.click('[data-act=exp-menu]');await Y.click('[data-act=acct-page]');await Y.click('[data-act=acct-sync]');await Y.waitForTimeout(900);
    expect(await nets(Y)==='n1:30,n2:-30,n3:50','second device has the newer import ('+await nets(Y)+')');expect(/^Synced/.test(await Y.textContent('.ac-sync span')),'its account page says Synced');
    // a request that never answers gives up instead of blocking every later sync
    await X.unroute(/rest\/v1\/docs/);await X.route(/rest\/v1\/docs/,()=>{});await X.evaluate(()=>{window.LONESTAR_LIMIT=600;save('sessions',{...S.sessions.n1},0)});await X.waitForTimeout(300);
    await X.evaluate(()=>cloud.syncNow());expect(/slow/.test(await line(X)),'a dead connection is reported ('+await line(X)+')');
    await X.unroute(/rest\/v1\/docs/);await X.evaluate(()=>cloud.syncNow());expect(/^Synced/.test(await line(X)),'and the next sync goes through');
    await shot(X,'import-synced');await X.context().close();await Y.context().close(); }

  console.log('7f2. Payouts on one phone, seen and deleted on another');
  { const X=await phone(null);await signUp(X,'payouts@test.com');await X.fill('#pf-name','Pay');await X.click('[data-act=g-profile]');await X.waitForTimeout(900);const Y=await phone(null);await signIn(Y,'payouts@test.com');
    const sync=async p=>{await p.evaluate(()=>cloud.syncNow());await p.waitForTimeout(150)},G="Ultimate Texas Hold'em",get=p=>p.evaluate(g=>{const r=payRec(g);return r&&JSON.stringify([r.max,r.uth?.trips])},G);
    await X.evaluate(g=>payPut({id:payKey(g),game:g,kind:'uth',max:500,uth:{blind:[500,50,10,3,1.5,1],trips:[50,40,30,8,6,4,3],pairs:PAIRS.map(()=>null)},bets:[]}),G);await sync(X);await sync(Y);expect(await get(Y)==='[500,[50,40,30,8,6,4,3]]','the other phone gets them ('+await get(Y)+')');
    await X.context().setOffline(true);await X.evaluate(g=>{const r=payRec(g);r.max=300;payPut(r)},G);await X.waitForTimeout(200);await X.context().setOffline(false);await sync(X);await sync(Y);expect((await get(Y)||'').startsWith('[300'),'a change made offline arrives');
    await Y.evaluate(g=>remove('payouts',payKey(g)),G);await sync(Y);await sync(X);expect(await get(X)===null,'deleting reaches the other phone');
    await X.evaluate(g=>payPut({id:payKey(g),game:g,kind:'bj'}),G);await X.evaluate(()=>{cloud.signOut();wipeLocal()});expect(await X.evaluate(()=>Object.keys(S.payouts).length)===0,'signing out clears them from the phone');await X.context().close();await Y.context().close() }

  console.log('7g. Premium follows the admin switches');
  { const post=(p,b,t)=>fetch(SB+p,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(b)}).then(r=>r.text()).then(x=>x?JSON.parse(x):null);
    await post('/auth/v1/signup',{email:'boss@test.com',password:PW});const T=(await post('/auth/v1/verify',{type:'signup',email:'boss@test.com',token:'12345678'})).access_token;
    const mode=m=>post('/rest/v1/rpc/admin_set_premium_mode',{new_mode:m},T),gift=(id,on)=>post('/rest/v1/rpc/admin_set_premium',{account:id,premium:on},T);
    const X=await phone(null,{w:390,h:844});await signUp(X,'prem@test.com');await X.waitForSelector('#pf-name');await X.fill('#pf-name','Pat');await X.click('[data-act=g-profile]');const inside=P=>P.waitForFunction(()=>!document.querySelector('#gate-root .gate')&&!document.querySelector('#splash'));await inside(X);
    await X.evaluate(()=>{S.sessions.z1={id:'z1',status:'closed',game:'Blackjack',location:'Dorm',startedAt:Date.now()-1728e5,endedAt:Date.now()-1692e5,entries:[]};render()});
    const see=async(P=X)=>{await P.evaluate(()=>cloud.syncNow());await P.waitForTimeout(500);const go=async h=>{await P.evaluate(h=>{location.hash=h},h);await P.waitForTimeout(250)};await go('#stats');const lock=await P.locator('.pm-lock').count();await go('#premium');const tabs=await P.locator('nav a').count();return {tabs,lock,t:tabs===5?(await P.innerText('main')).replace(/\s+/g,' '):''}};
    const id=await X.evaluate(()=>cloud.uid);let v=await see();expect(v.tabs===5&&!v.lock&&/Free trial/.test(v.t)&&!/Ends/.test(v.t),'free for all: free trial, no end date');expect(await X.evaluate(()=>!!cloud.plan),'the answer came from the database');
    await mode('off');v=await see();expect(v.tabs===4&&!v.lock,'off: no Premium tab, nothing locked');
    await mode('paid');v=await see();expect(!v.lock&&/free week ends in 7 days/.test(v.t)&&/Ends \w+ \d+, 20/.test(v.t)&&!(await sideways(X)),'paid: free week with its end date ('+v.t.slice(0,90)+')');await shot(X,'premium-week');
    await fetch(SB+'/_age?days=6.5');v=await see();expect(/ends in 12 hours/.test(v.t),'last day counts in hours');
    // the week runs out while a filter sheet is open and a range is chosen
    await X.evaluate(()=>{location.hash='#graphs'});await X.waitForTimeout(300);await X.click('[data-act=gr-range][data-v="1m"]');await X.click('[data-act=gf-open]');await fetch(SB+'/_age?days=1');
    v=await see();expect(v.lock===1&&/free week has ended/.test(v.t)&&/Get Premium/.test(v.t)&&!await X.locator('.gf-sheet').count(),'week over: Stats locked, prices shown');await shot(X,'premium-ended');
    expect(await X.evaluate(()=>{location.hash='#graphs';render();return S.gf.range})==='all','the graph is back to all nights');await X.evaluate(()=>{location.hash='#premium'});await X.waitForTimeout(200);
    await X.route(/functions\/v1\/billing/,r=>r.fulfill({status:r.request().method()==='OPTIONS'?200:403,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:'{"error":"not_open"}'}));
    await X.click('[data-act=prem-buy]');await X.waitForTimeout(400);expect(/can’t buy Premium just yet/.test(await X.innerText('main')),'the button says Premium can’t be bought yet');
    // coming back to the app is enough to pick up a change
    await gift(id,true);await X.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await X.waitForTimeout(1200);v={t:(await X.innerText('main')).replace(/\s+/g,' ')};expect(/You have Premium/.test(v.t)&&/Plan Premium Price Free Renews$/.test(v.t.trim()),'a gift shows up on coming back ('+v.t+')');await shot(X,'premium-gift');
    // no internet: the last answer stands, also after a restart
    await gift(id,false);await X.route(/127\.0\.0\.1:8790/,r=>r.abort());await X.reload();await inside(X);v=await see();expect(!v.lock&&/You have Premium/.test(v.t),'offline: keeps the last answer');
    await X.unroute(/127\.0\.0\.1:8790/);v=await see();expect(v.lock===1,'back online: the gift is gone');await X.reload();await inside(X);expect(await X.evaluate(()=>premLocked()),'locked from the first moment after a restart');
    // another account on the same phone does not inherit it
    await gift((await dump()).users['old@test.com'],true);await X.evaluate(()=>{cloud.signOut();wipeLocal();S.gate={step:'welcome'};renderGate();render()});expect(await X.evaluate(()=>!cloud.plan&&!localStorage.getItem('lonestar.plan')),'signing out forgets the plan');
    await mode('free');await X.context().close(); }

  console.log('7h. Paying, managing and coming back from Stripe');
  { const X=await phone(null,{w:390,h:844});await signUp(X,'pay@test.com');await X.waitForSelector('#pf-name');await X.fill('#pf-name','Pam');await X.click('[data-act=g-profile]');const inside=()=>X.waitForFunction(()=>!document.querySelector('#gate-root .gate')&&!document.querySelector('#splash'));await inside();
    const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'},json=(r,b,status=200)=>r.fulfill({status,contentType:'application/json',headers:cors,body:JSON.stringify(b)});
    let sub=null,asked=[],answer=null,running=false;const yr=new Date(now+365*D).toISOString();
    await X.route(/rpc\/my_premium/,r=>r.request().method()==='OPTIONS'?json(r,{}):json(r,{mode:'paid',gift:false,ends:null,plan:sub?'premium':'free',sub}));
    await X.route(/rpc\/delete_my_account/,r=>r.request().method()!=='OPTIONS'&&running?json(r,{code:'P0001',message:'has_subscription'},400):r.continue());
    await X.route(/functions\/v1\/billing/,r=>{if(r.request().method()==='OPTIONS')return json(r,{});const b=r.request().postDataJSON();asked.push(b);if(b.action==='stop')running=false;if(answer)return json(r,...answer);return json(r,b.action==='checkout'?{url:'https://checkout.stripe.com/c/pay/x'}:b.action==='portal'?{url:'https://billing.stripe.com/p/x'}:{ok:true})});
    let went='';await X.route(/https:\/\/(checkout|billing)\.stripe\.com/,r=>{went=r.request().url();return r.fulfill({contentType:'text/html',body:'stripe'})});
    const page=async()=>{await X.goto(APP+'#premium');await inside();await X.evaluate(()=>cloud.syncNow());await X.waitForTimeout(300)},tx=async()=>(await X.innerText('main')).replace(/\s+/g,' ');
    await page();expect(/Only sold in the United States/.test(await tx()),'says Premium is US only');await X.click('[data-act=prem-plan][data-k=month]');await X.click('[data-act=prem-buy]');await X.waitForTimeout(600);expect(went==='https://checkout.stripe.com/c/pay/x'&&asked[0].action==='checkout'&&asked[0].plan==='month','Get Premium opens Stripe with the chosen plan');
    answer=[{url:'https://evil.example/x'}];await page();await X.click('[data-act=prem-buy]');await X.waitForTimeout(500);expect(/Couldn’t open Stripe/.test(await tx())&&/#premium/.test(X.url()),'never opens a page that isn’t Stripe’s');
    answer=[{error:'stripe'},502];await X.click('[data-act=prem-buy]');await X.waitForTimeout(500);expect(/try again/.test(await tx())&&!await X.locator('[data-act=prem-buy][disabled]').count(),'an error lets them try again');
    answer=[{error:'card_country'},403];await X.click('[data-act=prem-buy]');await X.waitForTimeout(500);expect(/needs a US card/.test(await tx()),'too many foreign cards: says it needs a US card');
    answer=[{ok:true,refused:'card_country'}];await X.goto(APP+'?billing=paid#premium');await inside();await X.waitForTimeout(700);expect(/needs a US card. Your payment was refunded/.test(await tx())&&!/Premium is on\./.test(await tx())&&!(await sideways(X)),'a foreign card: says it was refunded');await shot(X,'refunded');answer=null;
    // back from paying: unlocked straight away, address cleaned, a reload doesn't repeat it
    sub={plan:'month',renews:yr,cancels:false,due:false};asked=[];await X.goto(APP+'?billing=paid#premium');await inside();await X.waitForTimeout(700);let v=await tx();
    expect(/Premium is on/.test(v)&&/Plan Monthly Price \$4\.99 a month Renews/.test(v)&&asked[0].action==='sync','back from paying: Premium is on ('+v.slice(0,120)+')');expect(!/billing=/.test(X.url()),'address cleaned up');await shot(X,'paid');
    await X.click('[data-act=prem-manage]');await X.waitForTimeout(600);expect(went==='https://billing.stripe.com/p/x','Manage subscription opens Stripe');
    sub={...sub,cancels:true};await page();v=await tx();expect(/You cancelled/.test(v)&&/Ends \w+ \d+/.test(v)&&!/Renews/.test(v),'cancelled: shows when it ends');await shot(X,'cancelled');
    sub={plan:'year',renews:yr,cancels:false,due:true};await page();v=await tx();expect(/didn’t go through/.test(v)&&/Yearly Price \$39\.99/.test(v),'a failed payment is explained');expect(!(await sideways(X)),'fits');
    // deleting the account cancels at Stripe first
    running=true;asked=[];await X.click('[data-act=exp-menu]');await X.click('[data-act=acct-page]');await X.click('[data-act=ac-del]');expect(/Premium plan won’t renew/.test(await X.textContent('.ac-del')),'delete warns about the subscription');await X.click('[data-act=ac-del-go]');await X.waitForTimeout(1200);
    expect(asked.some(a=>a.action==='stop')&&!(await dump()).users['pay@test.com']&&await gateOn(X),'deleting stops the plan from renewing, then schedules the account');await X.context().close(); }

  console.log('8. Delete account');
  await E.click('[data-act=exp-menu]');await E.click('[data-act=acct-page]');await E.waitForTimeout(400);
  await E.click('[data-act=ac-del]');await shot(E,'delete');
  await E.click('[data-act=ac-del-cancel]');expect(await E.isVisible('#pf-name'),'cancel goes back');
  // the test server deletes at once, so the 14 days are played here; the database's own rules are tested in the database
  const eu=await E.evaluate(()=>cloud.uid),nE=await E.evaluate(()=>Object.keys(S.sessions).length);let gone=null;const cors8={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
  await E.route(/rpc\/(delete_my_account|my_deletion|keep_my_account)/,r=>{const w=r.request().url().split('/').pop(),q=r.request().method()!=='OPTIONS';if(q&&w==='delete_my_account')gone=new Date(Date.now()+14*864e5).toISOString();if(q&&w==='keep_my_account')gone=null;return r.fulfill({status:200,contentType:'application/json',headers:cors8,body:JSON.stringify(q?gone:null)})});
  const on14=await E.evaluate(()=>goneOn(Date.now()+14*864e5));
  await E.click('[data-act=ac-del]');await E.click('[data-act=ac-del-go]');await E.waitForTimeout(1000);
  expect(await gateOn(E)&&(await E.textContent('.gate')).includes('will be deleted on '+on14),'welcome says when the account goes');
  expect(await E.evaluate(()=>Object.keys(S.sessions).length)===0&&await E.evaluate(()=>!cloud.signedIn),'phone emptied and signed out');await shot(E,'deleted');
  const back=async()=>{await E.fill('#g-email','new@test.com');await E.fill('#g-pw',PW);await E.click('[data-act=g-signin]');await E.waitForSelector('[data-act=g-recoveracct]')};
  await back();expect((await E.textContent('.gate')).includes(on14)&&!(await sideways(E)),'signing in offers the account back, with the date');await shot(E,'recover');
  await E.reload();await E.waitForSelector('[data-act=g-recoveracct]');expect(true,'a reload does not skip the question');
  await E.click('[data-act=g-stayout]');await E.waitForTimeout(300);expect(!!gone&&await E.isVisible('#g-email'),'signing out leaves it to be deleted');
  await back();await E.click('[data-act=g-recoveracct]');await E.waitForFunction(()=>!document.querySelector('#gate-root .gate')&&!document.querySelector('#splash'));
  expect(!gone&&await E.evaluate(()=>cloud.uid)===eu&&nE===await E.evaluate(()=>Object.keys(S.sessions).length),'recovered with every session ('+nE+')');
  // another phone that was still open finds out at its next check
  gone=new Date(Date.now()+3*864e5).toISOString();await E.evaluate(()=>cloud.syncNow());await E.waitForSelector('[data-act=g-recoveracct]',{timeout:4000}).catch(()=>{});expect(await E.isVisible('[data-act=g-recoveracct]'),'a phone that was still signed in asks too');

  console.log('9. Offline');
  let F=await phone(null);await F.route(/127\.0\.0\.1:8790/,r=>r.abort());
  await F.context().setOffline(true);await F.fill('#g-email','a@b.co');await F.fill('#g-pw','whatever1');await F.click('[data-act=g-signin]');await F.waitForTimeout(500);
  expect(/offline/i.test(await err(F)),'offline message');await F.context().setOffline(false);

  console.log('9b. Moving from the old addresses to lunaliti.com');
  {await fetch(SB+'/_reset');let up=true;const NEW=/^https:\/\/lunaliti\.com\//;
    const old=async(seed,o)=>{const P=await phone(seed,o);await P.route(NEW,r=>up?r.fulfill({status:200,contentType:'text/html',body:'<title>new home</title>'}):r.abort());await P.context().addInitScript(()=>{window.LONESTAR_OLD=true});return P};
    const again=async P=>{await P.reload();await P.waitForTimeout(1800)},onNew=P=>NEW.test(P.url()),asked=P=>P.locator('a.g-go').count();
    let N=await phone(null);await N.waitForTimeout(600);expect(!onNew(N),'the new address itself never redirects');await N.context().close();
    N=await old(null);up=false;await again(N);expect(!onNew(N)&&await N.isVisible('#g-email'),'new address not reachable: stays and can sign in');
    up=true;await again(N);expect(onNew(N),'signed out with nothing on the phone: goes straight there');await N.context().close();
    N=await old(DATA);await again(N);expect(!onNew(N)&&await N.isVisible('#g-email'),'sessions on the phone but no account: not sent away');
    await signUp(N,'mover@test.com');await N.click('[data-act=g-keep]');await N.waitForSelector('#pf-name');await N.fill('#pf-name','Mo');await N.click('[data-act=g-profile]');await N.waitForTimeout(2500);await N.evaluate(()=>cloud.syncNow());await N.waitForTimeout(900);/* it's checked at every sync, at least once a minute */
    const rows=await dump();expect(JSON.stringify(rows).includes('"s1"')&&JSON.stringify(rows).includes('"s2"'),'its sessions are uploaded first');expect(await asked(N)===1&&!onNew(N),'then it shows the move page');
    expect(await N.getAttribute('a.g-go','href')==='https://lunaliti.com/','the button opens lunaliti.com');expect(!(await sideways(N)),'move page fits');await shot(N,'moved');
    await N.click('[data-act=g-later]');expect(!(await gateOn(N)),'Not now opens the app');await N.evaluate(()=>cloud.syncNow());await N.waitForTimeout(500);expect(await asked(N)===0,'Not now lasts until the next opening');
    await N.evaluate(()=>{const s={id:'live1',status:'open',game:'Blackjack',location:'Dorm',startedAt:Date.now(),entries:[]};S.sessions.live1=s;save('sessions',s,0)});await N.waitForTimeout(2500);await again(N);expect(await asked(N)===0,'a game is running: not interrupted');
    await N.evaluate(()=>{const s=S.sessions.live1;s.status='closed';s.endedAt=Date.now();save('sessions',s,0)});await N.waitForTimeout(3000);expect(await asked(N)===1,'asked once the game has ended and synced');
    await N.click('[data-act=g-later]');await N.route(/8790\/rest/,r=>r.abort());await N.evaluate(()=>{const s=S.sessions.s1;s.location='Attic';save('sessions',s,0)});await N.waitForTimeout(1000);await again(N);expect(await N.evaluate(()=>cloud.queued)>0&&await asked(N)===0&&!onNew(N),'changes not uploaded: stays');
    await N.unroute(/8790\/rest/);await N.evaluate(()=>cloud.syncNow());await N.waitForTimeout(900);expect(await asked(N)===1,'asked once they have been uploaded');
    for(const [w,h] of [[320,568],[844,390]]){await N.setViewportSize({width:w,height:h});expect(!(await sideways(N)),`move page fits ${w}x${h}`)}
    await N.click('a.g-go');await N.waitForTimeout(500);expect(onNew(N),'the button goes to the new address');await N.context().close()}

  console.log('10. Small and wide screens');
  for(const [w,h] of [[320,568],[430,932],[844,390]]){const P=await phone(null,{w,h});expect(!(await sideways(P)),`welcome fits ${w}x${h}`);
    const fit=await P.evaluate(()=>{const g=document.querySelector('.gf-go').getBoundingClientRect();return g.right<=innerWidth});expect(fit,`button inside screen ${w}x${h}`);await shot(P,`welcome-${w}`)}

  await b.close();
  console.log(problems.length?`\n${problems.length} problem(s)`:'\nAll account checks passed');process.exit(problems.length?1:0);
})();
