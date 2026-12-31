/* Admin app: who gets in, what it shows, hostile names, both screen sizes */
const {chromium}=require('playwright');const M='http://localhost:8790',U='http://localhost:8765/admin/index.html',OUT=process.env.OUT;
const fonts=require('./lib/fontroute.js');let bad=0;const ok=(c,m)=>{if(!c){console.log('  ✗ '+m);bad++}};
const post=(p,b,t)=>fetch(M+p,{method:'POST',headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:JSON.stringify(b)}).then(r=>r.json().catch(()=>null));
(async()=>{
  await fetch(M+'/_reset');const T={},I={};
  for(const e of ['boss@test.com','joe@test.com']){await post('/auth/v1/signup',{email:e,password:'password1'});const a=await post('/auth/v1/verify',{email:e,token:'12345678',type:'signup'});T[e]=a.access_token;I[e]=a.user.id}
  await post('/rest/v1/profiles',[{display_name:'<img src=x onerror=window.PWN=1>',color:'"><b>'}],T['joe@test.com']);
  await post('/rest/v1/profiles',[{display_name:'Jacob',color:'#5fb4f0'}],T['boss@test.com']);
  const t=Date.now()-864e5;await post('/rest/v1/docs',[{col:'players',id:'p1',data:{id:'p1',name:'Sam <b>x</b>'},updated_at:new Date().toISOString()},{col:'sessions',id:'s1',data:{id:'s1',status:'closed',game:'Blackjack',location:'Dorm',startedAt:t,endedAt:t+72e5,entries:[{pid:'p1',buyIn:100,cashOut:40},{pid:'p2',name:'Al',buyIn:50,cashOut:75}]},updated_at:new Date().toISOString()}],T['joe@test.com']);
  const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
  for(const [w,h] of [[390,844],[1280,800]]){
    const c=await b.newContext({viewport:{width:w,height:h},bypassCSP:true});await c.addInitScript(m=>{window.LONESTAR_CLOUD={url:m,key:'k'}},M);
    const p=await c.newPage();p.on('pageerror',e=>ok(0,'script error: '+e.message));await p.route(/fonts\.(googleapis|gstatic)/,fonts);
    const wide=async n=>{ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${n} scrolls sideways at ${w}px`);if(OUT)await p.screenshot({path:`${OUT}/admin-${n}-${w}.png`,fullPage:true})};
    const inn=async(e,pw)=>{await p.fill('#em',e);await p.fill('#pw',pw);await p.click('#go');await p.waitForTimeout(500)};
    await p.goto(U);await wide('gate');
    await inn('boss@test.com','wrong-one');ok(/Wrong email/.test(await p.textContent('#err')),'wrong password not explained');
    await inn('joe@test.com','password1');ok(/not an admin/.test(await p.textContent('#err')),'non-admin not turned away');ok(!await p.locator('.row').count(),'non-admin sees accounts');ok(await p.evaluate(()=>!localStorage.getItem('lunality.admin')),'non-admin stayed signed in');
    await inn('boss@test.com','password1');ok(await p.locator('.row').count()===2,'admin does not see both accounts');await wide('home');
    /* pages at the bottom: one at a time, the current one marked, on screen, never covering the end of a page */
    const go=k=>p.click(`nav a[href="#${k}"]`),again=async()=>{await p.click('[data-a=refresh]');await p.waitForTimeout(500)};
    await p.selectOption('#sort','net');ok((await p.textContent('#list')).includes('+$35'),'net on the list is wrong');await p.selectOption('#sort','active');
    for(const [k,sel] of [['premium','#mode .seg'],['suggestions','#ideas'],['stats','.bars'],['accounts','#list .row']]){await go(k);await p.waitForSelector(sel);const n=await p.locator('nav').boundingBox();
      ok(await p.locator('nav a[aria-current]').count()===1&&await p.getAttribute('nav a[aria-current]','href')==='#'+k,k+' tab not marked');ok(Math.round(n.y+n.height)===h,'the bar is not at the bottom');
      await p.evaluate(()=>scrollTo(0,1e6));await p.waitForTimeout(80);const e=await p.locator('main>:last-child').boundingBox();ok(e.y+e.height<=n.y,k+' ends under the bar');await wide('tab-'+k);if(k==='stats')ok(/Blackjack/.test(await p.textContent('main')),'stats wrong')}
    await go('stats');await p.reload();await p.waitForSelector('.bars');await go('accounts');await p.waitForSelector('#q');
    /* suggestions: newest first, plain text, counted on the tab until read; a failure doesn't stop the page */
    const idea=s=>post('/rest/v1/rpc/send_suggestion',{message:s,version:'2026-12-31q'},T['joe@test.com']),id=()=>p.textContent('#ideas'),count=()=>p.locator('nav a[href="#suggestions"] em').allTextContents();
    if(w===390){await go('suggestions');ok(/None yet/.test(await id()),'empty suggestions wrong');await go('accounts');await idea('Please add roulette');}
    await idea('<img src=x onerror=window.PWN=1> dark mode\nand '+'long'.repeat(60));await again();
    ok((w===390?/^2 new/:/^1 new/).test((await count())[0]),'new suggestions not counted: '+await count());await wide('counted');await go('suggestions');
    ok(/^<img src=x/.test(await p.locator('.idea p').first().textContent())&&/Please add roulette/.test(await id())&&/App 2026-12-31q/.test(await id())&&/New/.test(await id()),'suggestions wrong');ok(!(await count()).length,'read suggestions still counted');await wide('ideas');
    await p.locator('.by').first().click();await p.waitForSelector('#prem .sw');ok(/joe@test/.test(await p.textContent('main')),'a suggestion does not open its account');await p.click('[data-a=back]');await p.waitForSelector('#ideas');
    await p.route('**/admin_suggestions',r=>r.abort());await again();ok(/Couldn’t load/.test(await id()),'failed suggestions not explained');await go('accounts');await p.waitForSelector('#list');ok(await p.locator('.row').count()===2,'failed suggestions break the page');await p.unroute('**/admin_suggestions');await again();
    ok((await post('/rest/v1/rpc/admin_suggestions',{},T['joe@test.com'])).code==='42501','non-admin can read suggestions');
    await p.fill('#q','joe@');ok(await p.locator('.row').count()===1,'search does not filter');
    await p.click('.open');await p.waitForSelector('#act');if(!await p.evaluate(()=>document.querySelector('#act').open))await p.click('#act>summary');await p.click('#act details summary');const x=await p.textContent('main');ok(x.includes('+$35')&&x.includes('Sam <b>x</b>')&&x.includes('Al')&&x.includes('-$60'),'account details wrong');await wide('account');
    ok(await p.evaluate(()=>!window.PWN&&!document.querySelector('main img[src=x]')),'a name was run as HTML');
    /* Premium: one tap per account; the main switch asks first, starts everyone's 7 days, and they run out */
    {const mine=async()=>{const j=await post('/rest/v1/rpc/my_premium',{},T['joe@test.com']);return j.plan+' '+j.mode},home=async()=>{await p.goBack();await p.waitForSelector('#list')},L=async()=>{await go('accounts');return p.textContent('#list')},MO=async()=>{await go('premium');return p.textContent('#mode')},mode=async(k,yes)=>{await go('premium');await p.click(`.seg [data-k=${k}]`);if(yes!==false){await p.click('[data-a=mode-yes]');await p.waitForTimeout(500)}},tx=s=>p.textContent(s);
    const sw=p.locator('#prem .sw');ok(await sw.getAttribute('aria-checked')==='false'&&/free for everyone right now/.test(await tx('#prem')),'Premium switch wrong before');
    await sw.click();await p.waitForTimeout(600);ok(await sw.getAttribute('aria-checked')==='true'&&await mine()==='premium free','one tap did not give Premium');await wide('premium');
    await home();await p.fill('#q','');ok(/given Premium to 1 account/.test(await MO())&&/joe@test/.test(await tx('#gifts')),'Premium missing from its page');await wide('gifts');await go('accounts');await p.waitForSelector('#list');
    {const s2=p.locator('.row:has-text("joe@") .sw'),st=()=>s2.getAttribute('aria-checked');ok(await st()==='true','list switch wrong');await s2.click();await p.waitForTimeout(500);ok(await st()==='false'&&await mine()==='trial free','list switch did not remove Premium');await s2.click();await p.waitForTimeout(500);ok(await st()==='true'&&await mine()==='premium free','list switch did not give Premium');await wide('list');
    await p.route('**/admin_set_premium',r=>r.abort());await s2.click();await p.waitForTimeout(500);ok(await st()==='true'&&/Can’t connect/.test(await tx('#note'))&&await p.isVisible('#note'),'a failed tap is not shown');await p.unroute('**/admin_set_premium')}
    await p.click('.row:has-text("joe@") .open');await p.waitForSelector('#prem .sw');await sw.click();await p.waitForTimeout(600);ok(await sw.getAttribute('aria-checked')==='false'&&await mine()==='trial free','Premium not removed');await home();
    await mode('paid',false);ok(/Every current account gets 7 days/.test(await MO())&&await mine()==='trial free','the main switch did not ask first');await wide('mode-ask');await p.click('[data-a=mode-no]');ok(await p.getAttribute('.seg [data-k=free]','aria-pressed')==='true','cancel moved the switch');
    await mode('paid');ok(await mine()==='trial paid'&&/7 days left/.test(await L())&&/2 in a free week/.test(await MO()),'free weeks did not start');await wide('mode-paid');
    await fetch(M+'/_age?days=6.5');await p.click('[data-a=refresh]');await p.waitForTimeout(500);ok(/12 hours left/.test(await L()),'countdown wrong on the last day');
    await fetch(M+'/_age?days=1');await p.click('[data-a=refresh]');await p.waitForTimeout(500);ok(await mine()==='free paid'&&/2 on the free plan/.test(await MO()),'free week did not run out');
    await go('accounts');await p.selectOption('#show','free');ok(await p.locator('.row').count()===2,'free plan filter wrong');await p.selectOption('#show','all');
    await mode('notrial',false);ok(/lock right away/.test(await MO())&&/aren’t connected/.test(await MO()),'No trial did not ask first');await wide('notrial-ask');await p.click('[data-a=mode-yes]');await p.waitForTimeout(500);
    {const j=await post('/rest/v1/rpc/my_premium',{},T['joe@test.com']);ok(j.plan==='free'&&j.mode==='paid'&&j.ends===null&&/2 on the free plan/.test(await MO())&&/Free plan/.test(await L()),'No trial did not lock everyone');await wide('notrial');
    await p.click('.row:has-text("joe@") .sw');await p.waitForTimeout(500);ok(await mine()==='premium paid','a gift does not survive No trial');await p.click('.row:has-text("joe@") .sw');await p.waitForTimeout(500);
    const c2=await b.newContext({viewport:{width:w,height:h},bypassCSP:true});await c2.addInitScript(m=>{window.LONESTAR_CLOUD={url:m,key:'k'}},M);const g=await c2.newPage();await g.goto('http://localhost:8765/index.html');await g.waitForTimeout(600);await g.fill('#g-email','joe@test.com');await g.fill('#g-pw','password1');await g.click('[data-act=g-signin]');await g.waitForTimeout(4500);
    const st=await g.evaluate(()=>({on:PREM.on,plan:PREM.plan,ended:PREM.ended,html:viewPremium()}));ok(st.on&&st.plan===null&&!st.ended&&!/free week/i.test(st.html)&&/Get Premium/.test(st.html),'the app does not follow No trial: '+JSON.stringify({...st,html:''}));await c2.close()}
    await mode('off');ok(await mine()==='trial off','Off did not make everything free');await mode('free');ok(await mine()==='trial free','Free for all did not come back');
    for(const [n,x] of [['admin_set_premium',{account:I['joe@test.com'],premium:true}],['admin_set_premium_mode',{new_mode:'off'}]])ok((await post('/rest/v1/rpc/'+n,x,T['joe@test.com'])).code==='42501','non-admin can use '+n);
    await go('accounts');await p.click('.row:has-text("joe@") .open');await p.waitForSelector('#act')}
    /* deactivate: only sign-ups that never entered the code; can be cancelled and undone; blocks sign-in; leaves the main list */
    ok(!await p.locator('[data-a=ask]').count()&&!await p.locator('#access').isVisible(),'a confirmed account offers Deactivate');
    ok(/never entered/.test((await post('/rest/v1/rpc/admin_set_active',{account:I['joe@test.com'],active:false},T['boss@test.com'])).message),'a confirmed account can be deactivated');
    const TY='sam@gmial.con',login=()=>post('/auth/v1/token?grant_type=password',{email:TY,password:'password1'});await post('/auth/v1/signup',{email:TY,password:'password1'});
    {const x=(await post('/rest/v1/rpc/admin_accounts',{},T['boss@test.com'])).accounts.find(a=>a.email===TY);await post('/rest/v1/rpc/admin_set_active',{account:x.id,active:true},T['boss@test.com'])}
    await p.goBack();await p.waitForTimeout(200);await p.fill('#q','');await p.click('[data-a=refresh]');await p.waitForTimeout(500);
    ok(await p.locator('#todo .row').count()===1&&(await p.textContent('#todo')).includes(TY)&&!(await p.textContent('#list')).includes(TY),'never-entered-code card wrong');
    await p.click('#todo [data-a=q-ask]');await wide('todo');await p.click('[data-a=q-no]');ok((await login()).error_code==='email_not_confirmed','quick cancel did not cancel');
    await p.click('#todo [data-a=q-ask]');await p.click('[data-a=q-set]');await p.waitForTimeout(500);ok(!await p.isVisible('#todo')&&(await login()).error_code==='user_banned','quick Deactivate did not work');
    await p.selectOption('#show','off');await p.click('#list [data-a=q-ask]');await p.click('[data-a=q-set]');await p.waitForTimeout(500);ok(await p.isVisible('#todo')&&(await login()).error_code==='email_not_confirmed','quick Reactivate did not work');await p.selectOption('#show','all');
    await p.click('#todo .open');await p.waitForSelector('[data-a=ask]');await p.click('[data-a=ask]');await wide('confirm');
    await p.click('[data-a=ask-no]');ok(await p.locator('[data-a=ask]').count()===1&&(await login()).error_code==='email_not_confirmed','cancel did not cancel');
    await p.click('[data-a=ask]');await p.click('[data-a=set]');await p.waitForTimeout(500);ok(/Reactivate account/.test(await p.textContent('#access')),'not shown as deactivated');ok((await login()).error_code==='user_banned','deactivated account can still sign in');await wide('deactivated');
    {const c2=await b.newContext({viewport:{width:w,height:h},bypassCSP:true});await c2.addInitScript(m=>{window.LONESTAR_CLOUD={url:m,key:'k'}},M);const g=await c2.newPage();await g.goto('http://localhost:8765/index.html');await g.waitForTimeout(600);await g.fill('#g-email',TY);await g.fill('#g-pw','password1');await g.click('[data-act=g-signin]');await g.waitForTimeout(600);ok(/has been deactivated/.test(await g.textContent('#gate-root')),'the app does not explain a deactivated account');await c2.close()}
    await p.goBack();await p.waitForTimeout(200);ok(!await p.isVisible('#todo'),'deactivated still under never entered code');ok(await p.locator('.row').count()===2,'deactivated still in the main list');
    await p.selectOption('#show','off');ok(await p.locator('.row').count()===1,'deactivated filter wrong');
    await p.click('#list .open');await p.waitForSelector('[data-a=ask]');await p.click('[data-a=ask]');await p.click('[data-a=set]');await p.waitForTimeout(500);ok(/Deactivate account/.test(await p.textContent('#access'))&&(await login()).error_code==='email_not_confirmed','reactivate did not work');
    ok((await post('/rest/v1/rpc/admin_set_active',{account:I['boss@test.com'],active:false},T['joe@test.com'])).code==='42501','non-admin can deactivate');
    await post('/rest/v1/rpc/admin_set_active',{account:(await post('/rest/v1/rpc/admin_accounts',{},T['boss@test.com'])).accounts.find(a=>a.email===TY).id,active:false},T['boss@test.com']);await p.click('[data-a=refresh]');await p.waitForTimeout(500);
    await p.goBack();await p.waitForTimeout(200);ok(await p.locator('#q').count()===1,'back does not return to the list');
    await p.reload();await p.waitForTimeout(500);ok(await p.locator('.row').count()===2,'not remembered after reload');
    await p.click('[data-a=out]');await p.waitForTimeout(200);await p.reload();await p.waitForTimeout(300);ok(await p.locator('#pw').count()===1,'still signed in after Sign out');await c.close()}
  /* updates itself: the fingerprint is current, and an old copy reloads into the published one */
  const fs=require('fs'),D=__dirname+'/../admin/',V=require('crypto').createHash('sha256').update(fs.readFileSync(D+'admin.js')).update(fs.readFileSync(D+'admin.css')).digest('hex').slice(0,8),HT=fs.readFileSync(D+'index.html','utf8');
  ok(HT.includes('admin.js?v='+V+'"')&&HT.includes('admin.css?v='+V+'"'),'admin/index.html needs ?v='+V+' on admin.js and admin.css');
  {const c=await b.newContext(),p=await c.newPage();let n=0;await p.route(u=>u.pathname==='/admin/index.html'&&!u.search,r=>{n++;r.fulfill({contentType:'text/html',body:HT.split('?v='+V).join('?v=old')})});
    await p.goto(U+'#keep');await p.waitForTimeout(1200);ok(p.url().endsWith('?v='+V+'#keep')&&await p.locator('#pw').count()===1,'an old copy did not update itself: '+p.url());ok(n===1,'update reloads in a loop');await c.close()}
  /* the real content policy: page must work with it on */
  const c=await b.newContext();const p=await c.newPage();p.on('console',m=>{if(/Content Security Policy|Content-Security/.test(m.text()))ok(0,'blocked by its own policy: '+m.text().slice(0,160))});await p.goto(U);await p.waitForTimeout(500);ok(await p.locator('#pw').count()===1,'sign-in missing with the policy on');
  await b.close();console.log(bad?bad+' problem(s) found':'admin: all passed');process.exit(bad?1:0)})();
