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
    ok((await p.textContent('#list')).includes('+$35'),'net on the list is wrong');
    await p.fill('#q','joe@');ok(await p.locator('.row').count()===1,'search does not filter');
    await p.click('.row');await p.waitForSelector('details');await p.click('summary');const x=await p.textContent('main');ok(x.includes('+$35')&&x.includes('Sam <b>x</b>')&&x.includes('Al')&&x.includes('-$60'),'account details wrong');await wide('account');
    ok(await p.evaluate(()=>!window.PWN&&!document.querySelector('main img[src=x]')),'a name was run as HTML');
    /* deactivate: only sign-ups that never entered the code; can be cancelled and undone; blocks sign-in; leaves the main list */
    ok(!await p.locator('[data-a=ask]').count()&&!await p.locator('#access').isVisible(),'a confirmed account offers Deactivate');
    ok(/never entered/.test((await post('/rest/v1/rpc/admin_set_active',{account:I['joe@test.com'],active:false},T['boss@test.com'])).message),'a confirmed account can be deactivated');
    const TY='sam@gmial.con',login=()=>post('/auth/v1/token?grant_type=password',{email:TY,password:'password1'});await post('/auth/v1/signup',{email:TY,password:'password1'});
    {const x=(await post('/rest/v1/rpc/admin_accounts',{},T['boss@test.com'])).accounts.find(a=>a.email===TY);await post('/rest/v1/rpc/admin_set_active',{account:x.id,active:true},T['boss@test.com'])}
    await p.goBack();await p.waitForTimeout(200);await p.fill('#q','');await p.click('[data-a=refresh]');await p.waitForTimeout(500);
    await p.selectOption('#show','code');ok(await p.locator('.row').count()===1&&(await p.textContent('#list')).includes(TY),'never-entered-code filter wrong');await wide('filter');
    await p.click('.row');await p.waitForSelector('[data-a=ask]');await p.click('[data-a=ask]');await wide('confirm');
    await p.click('[data-a=ask-no]');ok(await p.locator('[data-a=ask]').count()===1&&(await login()).error_code==='email_not_confirmed','cancel did not cancel');
    await p.click('[data-a=ask]');await p.click('[data-a=set]');await p.waitForTimeout(500);ok(/Reactivate account/.test(await p.textContent('#access')),'not shown as deactivated');ok((await login()).error_code==='user_banned','deactivated account can still sign in');await wide('deactivated');
    {const c2=await b.newContext({viewport:{width:w,height:h}});await c2.addInitScript(m=>{window.LONESTAR_CLOUD={url:m,key:'k'}},M);const g=await c2.newPage();await g.goto('http://localhost:8765/index.html');await g.waitForTimeout(600);await g.fill('#g-email',TY);await g.fill('#g-pw','password1');await g.click('[data-act=g-signin]');await g.waitForTimeout(600);ok(/has been deactivated/.test(await g.textContent('#gate-root')),'the app does not explain a deactivated account');await c2.close()}
    await p.goBack();await p.waitForTimeout(200);ok(await p.locator('.row').count()===0,'deactivated still under never entered code');await p.selectOption('#show','all');ok(await p.locator('.row').count()===2,'deactivated still in the main list');
    await p.selectOption('#show','off');ok(await p.locator('.row').count()===1,'deactivated filter wrong');
    await p.click('.row');await p.waitForSelector('[data-a=ask]');await p.click('[data-a=ask]');await p.click('[data-a=set]');await p.waitForTimeout(500);ok(/Deactivate account/.test(await p.textContent('#access'))&&(await login()).error_code==='email_not_confirmed','reactivate did not work');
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
