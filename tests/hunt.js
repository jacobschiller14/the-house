const path=require('path'),T=__dirname,OUTROOT=path.join(T,'out'),NM=path.join(T,'node_modules');
const CHROME=process.env.CHROME||'/usr/bin/google-chrome';
const fontRoute=require('./lib/fontroute.js');
/* Lunaliti bug hunt: many user scenarios + edge-case data. node hunt.js */
const {chromium}=require('playwright');
const APP=process.env.APP||'http://localhost:8765/index.html';
const OUT=path.join(OUTROOT,'hunt');const fs=require('fs');fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const found=[];let cur='';const bad=m=>{const t=`[${cur}] ${m}`;if(!found.includes(t)){found.push(t);console.log('  ✗',t)}};
const H=36e5,D=864e5;
function seed(kind){
  const now=Date.now(),P={},Sx={};let k=0;
  const pl=(n)=>{const id='p'+(++k);P[id]={id,name:n,createdAt:0};return id};
  const ss=(o)=>{const id='s'+(++k);Sx[id]={id,status:'closed',game:'Blackjack',location:'Dorm',entries:[],lastBuyIn:100,createdAt:0,...o};return id};
  if(kind==='normal'){const a=pl('Alex'),b=pl('Bea'),c=pl('Cy');
    for(let i=0;i<8;i++){const st=now-(40-i*5)*D;ss({startedAt:st,endedAt:st+3*H,game:i%2?'Blackjack':"Ultimate Texas Hold'em",location:['Dorm','ZBT','My place'][i%3],entries:[{pid:a,name:'Alex',buyIn:100,cashOut:60+i*10},{pid:b,name:'Bea',buyIn:50,cashOut:i%3?0:120},{pid:c,name:'Cy',buyIn:200,cashOut:150}]})}
    ss({role:'play',startedAt:now-10*D,endedAt:now-10*D+2*H,hostPid:a,hostName:'Alex',buyIn:100,cashOut:180,location:"Alex's"});}
  if(kind==='single'){const a=pl('Solo');ss({startedAt:now-2*D,endedAt:now-2*D+H,entries:[{pid:a,name:'Solo',buyIn:100,cashOut:40}]})}
  if(kind==='losses'){const a=pl('Lucky');for(let i=0;i<4;i++){const st=now-(10-i)*D;ss({startedAt:st,endedAt:st+2*H,entries:[{pid:a,name:'Lucky',buyIn:100,cashOut:150+i*20}]})}}
  if(kind==='weird'){const a=pl('A very long player name that keeps going and going'),b=pl('Ünïcødé 名字 🃏'),c=pl('<b>html</b>');
    ss({startedAt:now-400*D,endedAt:now-400*D+2*H,location:'A really really long venue name for testing overflow ok',entries:[{pid:a,name:P[a].name,buyIn:1000000,cashOut:0}]});
    ss({startedAt:now-30*D,endedAt:now-30*D,entries:[{pid:b,name:P[b].name,buyIn:12.345,cashOut:0.1}]});           // zero length
    ss({startedAt:now-5*D+23*H,endedAt:now-4*D+2*H,entries:[{pid:c,name:P[c].name,buyIn:50,cashOut:null}]});      // legacy null cashout, past midnight
    ss({startedAt:now-3*D,endedAt:now-3*D+H,entries:[]});                                                          // no players
    ss({role:'play',startedAt:now-2*D,endedAt:now-2*D+H,buyIn:0,cashOut:0,hostPid:null,hostName:''});
    ss({startedAt:now-700*D,endedAt:now-700*D+H,game:'Deleted game',location:'',entries:[{pid:a,name:P[a].name,buyIn:20,cashOut:25}]});}
  return {players:P,sessions:Sx,games:null};
}
const SIGNED_IN=()=>{if(!localStorage.getItem('lonestar.auth')&&!localStorage.getItem('__nosign')){localStorage.setItem('lonestar.auth',JSON.stringify({access_token:'x.eyJzdWIiOiJ0ZXN0In0.x',refresh_token:'r',exp:9e15,email:'test@example.com',username:'',uid:'test'}));localStorage.setItem('lonestar.profile',JSON.stringify({display_name:'Test Player',color:'#f0a35f'}));localStorage.setItem('lonestar.linked','test')}};
(async()=>{
  const b=await chromium.launch({executablePath:CHROME});
  async function open(data,{w=390,h=844,touch=false,role,ua,home}={}){
    const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,acceptDownloads:true,...(ua?{userAgent:ua}:{})});if(home)await ctx.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
    if(data!==undefined)await ctx.addInitScript(([d,r])=>{if(!localStorage.getItem('__seeded')){localStorage.clear();if(d)localStorage.setItem('thehouse.v1',JSON.stringify(d));if(r)localStorage.setItem('lonestar.role',r);localStorage.setItem('__seeded','1')}},[data,role||null]);
    await ctx.addInitScript(SIGNED_IN);
    const pg=await ctx.newPage();
    pg.on('pageerror',e=>bad('JS error: '+e.message));
    pg.on('console',m=>{if(m.type()==='error'&&!(cur==='policy'&&/Content Security Policy|Refused/.test(m.text()))&&!/Failed to load|ERR_|net::/.test(m.text()))bad('console: '+m.text().slice(0,140))});
    await pg.route('**/chart.umd*',r=>r.fulfill({path:path.join(NM,'chart.js/dist/chart.umd.js')}));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/,fontRoute);await pg.route(/supabase/,r=>r.abort());
    await pg.goto(APP);await pg.waitForTimeout(300);await pg.waitForFunction(()=>!document.getElementById('splash'));pg._ctx=ctx;return pg}
  const go=async(pg,h)=>{await pg.evaluate(h=>{location.hash=h},h);await pg.waitForTimeout(400)};
  const tap=async(pg,sel,l)=>{try{await pg.click(sel,{timeout:6000});await pg.waitForTimeout(120);return true}catch(e){const why=(e.message.split('\n').find(x=>/intercepts|disabled|not visible|waiting for locator/.test(x))||'').trim().slice(0,110);bad('could not tap '+(l||sel)+' — '+why);await pg.screenshot({path:OUT+'/FAIL-'+cur+'-'+Date.now()+'.png'}).catch(()=>{});return false}};
  const has=async(pg,sel)=>(await pg.locator(sel).count())>0;
  let shots=0;const shot=async(pg,n)=>{await pg.waitForTimeout(250);await pg.screenshot({path:`${OUT}/${String(++shots).padStart(3,'0')}-${cur}-${n}.png`})};
  async function sane(pg,where){
    const r=await pg.evaluate(()=>{const o=[];const t=document.body.innerText;
      for(const w of ['NaN','Infinity','undefined','[object','null'])if(new RegExp('(^|[^A-Za-z])'+w.replace('[','\\[')+'([^A-Za-z]|$)').test(t))o.push('shows "'+w+'"');
      if(/\$-?\d+\.\d{3,}/.test(t))o.push('money with 3+ decimals');
      document.querySelectorAll('input,select,textarea').forEach(e=>{if(['range','file','checkbox','hidden'].includes(e.type))return;const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<16)(typeof out!=='undefined'?out:o).push('text box under 16px (iPhone will zoom): '+(e.id||e.dataset.f||e.dataset.meta||e.type))});
    if(document.documentElement.scrollWidth>innerWidth+1)o.push('page scrolls sideways ('+document.documentElement.scrollWidth+')');
      const vis=e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&s.position!=='fixed'&&b.width>2&&b.height>2};
      for(const sel of ['main>*','.kpis>*','.pl','.hist','.bd-row','.bd-wr','.bd-mr','.bd-loc','.prow','.gf-tile','.gf-quick>button','.gf-pr','.pills>*','.hmenu>*','nav .seg>*','.sum>*']){
        const els=[...document.querySelectorAll(sel)].filter(vis),G=new Map();els.forEach(e=>{const p=e.parentElement;G.has(p)||G.set(p,[]);G.get(p).push(e)});
        for(const g of G.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){const a=g[i].getBoundingClientRect(),c=g[j].getBoundingClientRect();
          if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>3&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>3)o.push(sel+' overlap: '+(g[i].innerText||'').slice(0,20).replace(/\n/g,' '))}}
      document.querySelectorAll('main .card *').forEach(e=>{if(e.children.length||!vis(e))return;const bb=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();if(bb.right>c.right+2&&getComputedStyle(e).position!=='absolute'&&!e.closest('.chartbox,svg,.cs'))o.push('text spills out of card: '+(e.innerText||'').slice(0,25))});
      return [...new Set(o)].slice(0,6)});
    r.forEach(m=>bad(where+': '+m));
  }
  const tour=async(pg,tag)=>{for(const v of ['#session','#graphs','#stats','#history']){await go(pg,v);await sane(pg,tag+' '+v);await shot(pg,tag+v.slice(1))}
    if(await has(pg,'[data-act=bd-open]'))for(const k of ['week','month','loc']){await go(pg,'#graphs');await tap(pg,`[data-act=bd-open][data-k=${k}]`);await sane(pg,tag+' by '+k);await shot(pg,tag+'-by'+k)}
    await go(pg,'#graphs');if(await has(pg,'[data-act=gf-open]')){await tap(pg,'[data-act=gf-open]');await sane(pg,tag+' filter');await tap(pg,'.gf-x')}};
  const model=pg=>pg.evaluate(()=>({S:JSON.parse(JSON.stringify({sessions:S.sessions,players:S.players,role:S.role}))}));
  /* step 2 of starting: pick a place and a game */
  const setup=async(pg,g='Blackjack',l='My place')=>{await pg.waitForTimeout(400);await pg.fill('#su-place',l);await tap(pg,`[data-act=su-game][data-g="${g}"]`);await tap(pg,'[data-act=su-go]')};
  /* the result page after closing a session: right number, share picture draws, Done leaves you on Stats */
  const result=async pg=>{await pg.waitForTimeout(1500);if(!await has(pg,'.rs')){bad('no result page after closing a session');return}
    const o=await pg.evaluate(()=>{const s=S.sessions[S.result.id],b=document.querySelector('[data-act=rs-done]').getBoundingClientRect();return {shown:document.querySelector('#rs-net').textContent,want:money(houseNet(s)),rows:document.querySelectorAll('.rs-list .rs-row').length,n:isPlay(s)?0:s.entries.length}});
    if(o.shown!==o.want)bad('result page shows '+o.shown+' instead of '+o.want);if(o.n&&o.rows!==o.n)bad('result page is missing players');await sane(pg,'result');await shot(pg,'result');
    await tap(pg,'[data-act=sh-open]');const pic=()=>pg.waitForFunction(()=>S.share&&S.share.blob&&S.share.blob.size>50000,null,{timeout:9000}).catch(()=>bad('share picture was not made'));await pic();await sane(pg,'share');await shot(pg,'share');
    await tap(pg,'[data-act=sh-hide]');await pic();if(!await pg.evaluate(()=>S.share.hide))bad('hide amount did not turn on');await tap(pg,'[data-act=sh-hide]');
    if(await has(pg,'[data-act=sh-save]')){await pic();const dl=pg.waitForEvent('download',{timeout:6000}).catch(()=>null);await tap(pg,'[data-act=sh-save]');const f=await dl;if(!f||!/\.png$/.test(f.suggestedFilename()))bad('Save picture did not save a PNG')}
    await tap(pg,'[data-act=sh-close]');await tap(pg,'[data-act=rs-done]');if(await has(pg,'.rs,.sh'))bad('result page did not close');if(await pg.evaluate(()=>location.hash+document.body.classList.contains('sheet-open'))!=='#statsfalse')bad('Done should leave you on Stats')};
  const scen=async(name,fn)=>{if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name))return;cur=name;console.log('• '+name);try{await fn()}catch(e){bad('crashed: '+e.message.split('\n')[0])}};

  await scen('empty-app',async()=>{const pg=await open(null);await tour(pg,'empty');
    await go(pg,'#session');await tap(pg,'[data-act=toggle-past]');
    await pg.fill('#f-start','');await tap(pg,'.go');if(!(await pg.textContent('#past-err')).trim())bad('no error for blank past-night time');
    await pg.fill('#f-start','2026-12-20T20:00');await pg.fill('#f-end','2026-12-20T19:00');await tap(pg,'.go');if(!/after/.test(await pg.textContent('#past-err')))bad('no error for end before start');
    await pg.fill('#f-end','2030-01-01T10:00');await tap(pg,'.go');if(!/future/.test(await pg.textContent('#past-err')))bad('no error for future end');
    await pg.fill('#f-end','2026-12-20T23:00');await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);
    const m=await model(pg);if(Object.keys(m.S.sessions).length!==1)bad('past night not created');
    await pg._ctx.close()});

  await scen('host-session',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);
    await tap(pg,'[data-act=add]');if(!(await pg.textContent('#add-err')).trim())bad('no error adding blank name');
    await pg.fill('#add-name','Al');await pg.waitForTimeout(150);if(await has(pg,'[data-pick="0"]'))await tap(pg,'[data-pick="0"]');else bad('saved-player dropdown missing');
    await pg.fill('#add-name','alex');await pg.fill('#add-amt','50');await tap(pg,'[data-act=add]');
    const dup=await pg.evaluate(()=>Object.values(S.sessions).find(s=>s.status==='open').entries.length);if(dup>1)bad('same player added twice ('+dup+')');
    await pg.fill('#add-name','Newbie');await pg.fill('#add-amt','abc');await tap(pg,'[data-act=add]');
    await pg.fill('#add-name','Decimal Dan');await pg.fill('#add-amt','12.5');await tap(pg,'[data-act=add]');
    await tap(pg,'[data-act=rebuy][data-i="0"][data-amt="50"]');
    await pg.fill('[data-f=buyIn][data-i="1"]','-20');await pg.locator('[data-f=buyIn][data-i="1"]').blur();
    await sane(pg,'live with players');await shot(pg,'live');
    await tap(pg,'[data-act=end-start]');const dis=await pg.locator('[data-act=end]').isDisabled();if(!dis)bad('can close with cash-outs missing');
    const n=await pg.locator('.prow').count();for(let i=0;i<n;i++){await pg.fill(`[data-f=cashOut][data-i="${i}"]`,String(30+i*7));await pg.locator(`[data-f=cashOut][data-i="${i}"]`).blur()}
    await pg.waitForTimeout(200);await sane(pg,'end panel');await shot(pg,'endpanel');
    const st=await pg.evaluate(()=>Object.values(S.sessions).find(s=>s.status==='open').startedAt);
    const before=new Date(st-H);const iso=`${before.getFullYear()}-${String(before.getMonth()+1).padStart(2,'0')}-${String(before.getDate()).padStart(2,'0')}T${String(before.getHours()).padStart(2,'0')}:${String(before.getMinutes()).padStart(2,'0')}`;
    await pg.fill('#f-end',iso);await tap(pg,'[data-act=end]');if(!(await pg.evaluate(()=>Object.values(S.sessions).some(s=>s.status==='open'))))bad('closed with end before start');
    if(await has(pg,'[data-act=dismiss]'))await tap(pg,'[data-act=dismiss]');
    if(!(await has(pg,'[data-act=end]')))await tap(pg,'[data-act=end-start]');
    await pg.fill('#f-end','');await tap(pg,'[data-act=end]');await result(pg);
    const m=await pg.evaluate(()=>{const s=Object.values(S.sessions).sort((a,b)=>b.createdAt-a.createdAt)[0];return {st:s.status,net:houseNet(s),sum:-(s.entries||[]).reduce((a,e)=>a+(pNet(e)||0),0),neg:s.entries.map(e=>e.buyIn)}});
    if(m.st!=='closed')bad('session did not close');if(Math.abs(m.net-m.sum)>1e-9)bad('house net != -sum of players');
    if(m.neg.some(x=>x<0))bad('negative buy-in accepted: '+m.neg.join(','));
    await tour(pg,'after');
    // totals agree across pages
    const tot=await pg.evaluate(()=>{const all=closedSessions();const t=all.reduce((a,s)=>a+houseNet(s),0);const ws={};all.forEach(s=>{ws[bdWeek(s.startedAt)]=1});return {t,stats:computeStats(all).total}});
    if(Math.abs(tot.t-tot.stats)>1e-6)bad('stats total differs from sum of sessions');
    const pre=await pg.evaluate(()=>[Object.keys(S.sessions).length,JSON.parse(localStorage.getItem('thehouse.v1')||'{}').sessions?Object.keys(JSON.parse(localStorage.getItem('thehouse.v1')).sessions).length:-1]);await pg.reload();await pg.waitForTimeout(600);const after=await pg.evaluate(()=>Object.keys(S.sessions).length);if(after<pre[0])bad('data lost after reload ('+pre.join('/')+' -> '+after+')');
    await pg._ctx.close()});

  await scen('play-session',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=play]');await setup(pg);
    await tap(pg,'[data-act=add]');if(!(await pg.textContent('#add-err')).trim())bad('no error for blank host');
    await pg.fill('#add-name','Brand New Host');await tap(pg,'[data-act=add]');await tap(pg,'[data-act=host-clear]');
    await pg.fill('#add-name','Be');await pg.waitForTimeout(150);if(await has(pg,'[data-pick="0"]'))await tap(pg,'[data-pick="0"]');
    await tap(pg,'[data-act=me-rebuy][data-amt="20"]');await pg.fill('[data-pf=buyIn]','abc');await pg.locator('[data-pf=buyIn]').blur();
    await sane(pg,'live play');await shot(pg,'liveplay');
    await tap(pg,'[data-act=end-start]');if(!(await pg.locator('[data-act=end]').isDisabled()))bad('can close play session without cash-out');
    await pg.fill('[data-pf=cashOut]','75.5');await pg.locator('[data-pf=cashOut]').blur();await pg.waitForTimeout(200);
    await tap(pg,'[data-act=end]');await result(pg);const m=await pg.evaluate(()=>{const s=Object.values(S.sessions).filter(isPlay).sort((a,b)=>b.createdAt-a.createdAt)[0];return [s.status,s.buyIn,s.cashOut,houseNet(s),S.role,location.hash,S.players[s.hostPid]?.name]});
    if(m[0]!=='closed')bad('play session not closed');if(m[4]!=='play')bad('did not switch to Playing after ending');
    if(Number.isNaN(m[3]))bad('play net NaN');
    await tour(pg,'play');
    await go(pg,'#stats');const hc=await pg.locator('.pl-h').count();if(!hc)bad('no host cards on Playing stats');
    const orphan=await pg.evaluate(()=>Object.values(S.players).filter(p=>p.name==='Brand New Host').length);
    await pg._ctx.close()});

  /* the security policy: the app runs, but added scripts and calls to other addresses don't */
  await scen('policy',async()=>{const pg=await open(seed('normal'));
    const v=await pg.evaluate(async()=>{const hit=[];document.addEventListener('securitypolicyviolation',e=>hit.push(e.effectiveDirective));
      const s=document.createElement('script');s.textContent='window.PWN=1';document.body.appendChild(s);
      const d=document.createElement('div');d.innerHTML='<img src="data:image/gif;base64,xx" onerror="window.PWN=2">';document.body.appendChild(d);
      const f=await fetch('https://example.com/?x=1').then(()=>'sent',()=>'blocked');const o=await fetch('manifest.webmanifest').then(r=>r.ok,()=>false);
      await new Promise(r=>setTimeout(r,300));return {pwn:window.PWN||0,f,o,hit,chart:!!window.Chart}});
    if(v.pwn||v.f!=='blocked'||!v.hit.includes('connect-src')||!v.hit.some(x=>/^script-src/.test(x)))bad('policy did not block: '+JSON.stringify(v));if(!v.o||!v.chart)bad('policy blocks our own files: '+JSON.stringify(v));
    await pg._ctx.close()});

  await scen('discard-and-switch',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);
    await tap(pg,'#hlogo');await tap(pg,'[data-act=role-set][data-r=play]');await go(pg,'#session');
    if(!(await has(pg,'[data-act=end-start]')))bad('live session hidden after switching to Playing');
    await go(pg,'#stats');await sane(pg,'stats while live');
    await go(pg,'#session');await tap(pg,'[data-act=ask][data-k=discard]');await tap(pg,'[data-act=discard]');
    if(await pg.evaluate(()=>Object.values(S.sessions).some(s=>s.status==='open')))bad('discard did not remove session');
    // tabs, menus and the back gesture are locked while the moon lights up, and work again once the sheet has opened
    await go(pg,'#session');await pg.evaluate(()=>{GLOW.open=3000;GLOW.end=3500});await pg.click('.go');await pg.waitForTimeout(300);
    for(const sel of ['nav a[href="#stats"]','nav a[href="#history"]','header [data-act=exp-menu]','#hlogo']){const x=await pg.locator(sel).first().boundingBox();if(!x){bad('launch lock test: no '+sel);continue}await pg.mouse.click(x.x+x.width/2,x.y+x.height/2)}
    await pg.evaluate(()=>{location.hash='#graphs'});await pg.waitForTimeout(150);
    const lk=await pg.evaluate(()=>({h:location.hash,go:!!document.querySelector('.go'),m:!!S.expMenu||!!S.roleMenu}));if(lk.h!=='#session'||!lk.go||lk.m)bad('screen not locked while the moon lights up: '+JSON.stringify(lk));
    await pg.waitForTimeout(3300);if(await pg.locator('.role-opt').count()!==2)bad('sheet did not open after the lock');
    await pg.click('[data-act=role-close]');await pg.waitForTimeout(400);await pg.click('nav a[href="#stats"]');await pg.waitForTimeout(300);if(await pg.evaluate(()=>location.hash)!=='#stats')bad('tabs still locked after the sheet opened');
    // double tap start
    await go(pg,'#session');await pg.dblclick('.go');await pg.waitForTimeout(600);
    if(await pg.locator('.role-opt').count())bad('Hosting or Playing opened too early');if(await pg.locator('.mglow').count()!==1)bad('double tap did not start exactly one glow');
    await pg.waitForTimeout(3300);const o=await pg.locator('.role-opt').count();if(o!==2)bad('Hosting or Playing did not open after the glow: '+o);
    await pg.waitForTimeout(2000);if(await pg.locator('.mglow').count())bad('glow not cleaned up');await pg.evaluate(()=>{GLOW.open=420;GLOW.end=1000});
    if(o)await pg.locator('[data-act=role-pick][data-r=host]').dblclick();await pg.waitForTimeout(300);if(await pg.evaluate(()=>S.roleAsk&&(S.roleAsk.g||S.roleAsk.loc)))bad('double tap on Hosting picked a place or game');await setup(pg);
    const nOpen=await pg.evaluate(()=>Object.values(S.sessions).filter(s=>s.status==='open').length);if(nOpen>1)bad('double tap created '+nOpen+' live sessions');
    await pg._ctx.close()});

  await scen('history-edit',async()=>{const pg=await open(seed('normal'));await go(pg,'#history');
    await tap(pg,'.hist >> nth=0');await sane(pg,'editor');
    await pg.fill('[data-meta=location]','Edited Place');await pg.locator('[data-meta=location]').blur();
    await pg.selectOption('[data-meta=game]',{index:0});
    const s=await pg.evaluate(()=>S.sessions[S.editing]);
    await pg.fill('[data-meta=endedAt]','2001-01-01T00:00');await pg.locator('[data-meta=endedAt]').blur();await pg.waitForTimeout(200);
    const e2=await pg.evaluate(()=>{const x=S.sessions[S.editing];return [x.endedAt,x.startedAt]});if(e2[0]<=e2[1])bad('editor allowed end before start');
    await sane(pg,'editor after edits');await shot(pg,'editor');
    await tap(pg,'[data-act=ask][data-k=del]');await tap(pg,'[data-act=del]');
    if(await pg.evaluate(id=>!!S.sessions[id],s.id))bad('delete session did not delete');
    await go(pg,'#history');await sane(pg,'history after delete');
    await pg._ctx.close()});

  await scen('filters',async()=>{const pg=await open(seed('normal'));
    for(const v of ['#graphs','#history']){await go(pg,v);await tap(pg,'[data-act=gf-open]');
      for(const q of ['ytd','1y','6m','3m','1m','all']){await tap(pg,`[data-act=gf-range][data-v="${q}"]`);await sane(pg,v+' range '+q)}
      const sl=await pg.locator('.gf-slider').boundingBox();if(sl){await pg.mouse.move(sl.x+sl.width-14,sl.y+20);await pg.mouse.down();await pg.mouse.move(sl.x+5,sl.y+20,{steps:10});await pg.mouse.up();
        const f=await pg.evaluate(()=>[S.fd.from,S.fd.to,S.fd.range]);if(f[0]&&f[1]&&f[0]>f[1])bad('slider let From pass To');}
      await pg.fill('[data-act=gf-from]','2026-12-31').catch(()=>{});await pg.locator('[data-act=gf-from]').blur().catch(()=>{});
      const f2=await pg.evaluate(()=>[S.fd.from,S.fd.to]);if(f2[0]&&f2[1]&&f2[0]>f2[1])bad('From date after To date allowed');
      await tap(pg,'[data-act=gf-dreset]');
      if(await has(pg,'[data-act=gf-game]'))await tap(pg,'[data-act=gf-game] >> nth=0');if(await has(pg,'[data-act=gf-loc]'))await tap(pg,'[data-act=gf-loc] >> nth=0');
      await tap(pg,'[data-act=gf-day][data-v="2"]');await tap(pg,'[data-act=gf-day][data-v="4"]');
      const n=await pg.evaluate(()=>gfList(S.fd).length);const okDis=await pg.locator('.gf-ok').isDisabled();if(!n&&!okDis)bad('✓ enabled with 0 matches');if(n&&okDis)bad('✓ disabled with matches');
      const shown=await pg.textContent('#gf-count');if(!shown.includes(n+'/'))bad('count text wrong: '+shown+' vs '+n);
      await tap(pg,'[data-act=gf-dreset]');await pg.fill('#gf-pq','bea');await pg.keyboard.press('Enter');await pg.waitForTimeout(200);
      await tap(pg,'.gf-ok');await sane(pg,v+' filtered');await shot(pg,v.slice(1)+'-filtered');
      if(v==='#graphs'){await tap(pg,'[data-act=bd-open][data-k=week]');await sane(pg,'week filtered');await tap(pg,'[data-act=bd-back]');}
      if(await has(pg,'.gf-chip'))await tap(pg,'.gf-chip >> nth=0');}
    const sep=await pg.evaluate(()=>JSON.stringify(S.gf)===JSON.stringify(S.hf));
    await pg._ctx.close()});

  await scen('stats-players',async()=>{const pg=await open(seed('normal'));await go(pg,'#stats');
    for(const k of ['net','n','hr','win'])for(let r=0;r<2;r++){const ok=await has(pg,`[data-act=p-sort][data-k=${k}]`);if(ok)await tap(pg,`[data-act=p-sort][data-k=${k}]`);await sane(pg,'sort '+k)}
    if(await has(pg,'[data-act=p-all]')){await tap(pg,'[data-act=p-all]');await tap(pg,'[data-act=p-all]')}
    await tap(pg,'.pl-h >> nth=0');await sane(pg,'player open');
    if(await has(pg,'[data-act=p-edit]')){await tap(pg,'[data-act=p-edit] >> nth=0');
      await pg.fill('#rn-name','');await tap(pg,'[data-act=p-rename]');if(!(await pg.textContent('#rn-err')).trim())bad('no error renaming to blank');
      await pg.fill('#rn-name','bea');await tap(pg,'[data-act=p-rename]');const e=await pg.textContent('#rn-err').catch(()=>'');
      const ids=await pg.evaluate(()=>Object.values(S.players).map(p=>p.name.toLowerCase()));if(new Set(ids).size<ids.length)bad('two players with same name after rename');
      await pg.fill('#rn-name','Alexander The Great Of Macedonia Long');await tap(pg,'[data-act=p-rename]');await sane(pg,'long rename')}
    if(await has(pg,'[data-act=p-graph]')){await tap(pg,'[data-act=p-graph] >> nth=0');await sane(pg,'their graph');if(!(await pg.evaluate(()=>S.gf.player!=='all')))bad('See their graph did not filter')}
    await pg._ctx.close()});

  await scen('home-sky',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    if(await pg.locator('.orbits i').count()!==1)bad('the station should be the only thing in orbit');
    for(const [w,h] of [[320,568],[390,844],[430,932],[1280,800]]){await pg.setViewportSize({width:w,height:h});await pg.waitForTimeout(200);
      const o=await pg.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),m=R('.go'),top=R('header').bottom,bot=R('#nav').top;return {x:m.x+m.width/2-innerWidth/2,y:m.y+m.height/2-(top+bot)/2}});
      if(Math.abs(o.x)>2||Math.abs(o.y)>16)bad(`${w}x${h}: the moon is off centre by ${Math.round(o.x)}, ${Math.round(o.y)}`)}
    const pics=await pg.evaluate(()=>Promise.all(['moon','station','milky-way'].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r('');i.onerror=()=>r(n);i.src=`img/${n}.webp`}))));if(pics.join(''))bad('pictures missing: '+pics.join(' '));
    await pg._ctx.close()});

  await scen('games',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    if(await pg.locator('main .pill').count())bad('games still on Home');
    const sheet=async()=>{await pg.evaluate(()=>{S.roleAsk={role:'host',at:0};renderRole()});await pg.waitForTimeout(200)};
    await sheet();const list=()=>pg.evaluate(()=>gamesList());
    await tap(pg,'[data-act=su-go]');if(!/location and a game/.test(await pg.textContent('#su-err')))bad('started without a place and game');
    await pg.fill('#su-place','  dorm ');await tap(pg,'[data-act=su-go]');if(!/Pick a game/.test(await pg.textContent('#su-err')))bad('started without a game');
    if(await pg.inputValue('#su-place')!=='  dorm ')bad('typed place lost');
    const add=async n=>{await tap(pg,'[data-act=su-add]');await pg.fill('#ng-name',n);await tap(pg,'[data-act=game-save]')};
    await add('');if(!(await pg.textContent('#ng-err').catch(()=>'')).trim())bad('no error for blank game');await tap(pg,'[data-act=game-cancel]');
    await add('blackjack');if((await list()).filter(x=>x.toLowerCase()==='blackjack').length>1)bad('duplicate game allowed');
    await add('Pai Gow Poker With A Very Long Name Indeed');await sane(pg,'long game');await shot(pg,'longgame');
    await tap(pg,'[data-act=su-game].on');await tap(pg,'.pill.del');if((await list()).some(x=>x.startsWith('Pai Gow')))bad('could not delete unused game');
    await tap(pg,'[data-act=su-game][data-g="Blackjack"]');await tap(pg,'[data-act=su-game].on');if(await has(pg,'.pill.del'))bad('could start deleting a game with sessions');
    if(!/can’t be deleted/.test(await pg.textContent('#su-err')))bad('no reason given for keeping a used game');
    for(let k=0;k<25;k++)await pg.evaluate(k=>{const L=gamesList().slice();L.push('Game '+k);S.games={id:'games',list:L};renderRole()},k);
    for(const [w,h] of [[320,568],[844,390],[390,844]]){await pg.setViewportSize({width:w,height:h});await pg.waitForTimeout(150);
      const o=await pg.evaluate(()=>{const b=document.querySelector('[data-act=su-go]').getBoundingClientRect(),e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return {go:b.bottom<=innerHeight&&!!(e&&e.closest('[data-act=su-go]')),scroll:document.querySelector('.su-body').clientHeight>60}});if(!o.go||!o.scroll)bad(`${w}x${h}: many games hide the Start button`)}
    await tap(pg,'[data-act=su-go]');const s=await pg.evaluate(()=>{const s=openSession();return s&&{l:s.location,g:s.game}});if(!s||s.g!=='Blackjack')bad('session did not start with the picked game');
    if(!s||s.l.toLowerCase()!=='dorm'||s.l!==s.l.trim())bad('place saved wrong: '+JSON.stringify(s));
    await pg.reload();await pg.waitForTimeout(500);if((await list()).some(x=>x.startsWith('Pai Gow')))bad('deleted game came back after reload');
    await pg._ctx.close()});

  /* a suggestion goes to the database; the text is only cleared once it has gone */
  await scen('suggestion',async()=>{for(const [w,h] of [[390,844],[320,568],[844,390]]){const pg=await open(seed('normal'),{w,h});await go(pg,'#session');
    const got=[];let reply={status:204};const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
    await pg.route(/rpc\/send_suggestion/,r=>{if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:cors});if(reply==='dead')return r.abort();got.push(r.request().postDataJSON());return r.fulfill({...reply,headers:cors})});
    const start=async()=>{await tap(pg,'[data-act=exp-menu]');await tap(pg,'[data-act=sug-open]');await pg.waitForTimeout(350)},err=()=>pg.innerText('#acct-root .err'),val=()=>pg.inputValue('#sug-text');
    await tap(pg,'[data-act=exp-menu]');const pv=await pg.evaluate(()=>{const a=document.querySelector('.hmenu a'),b=document.querySelector('.hmenu [data-act=sug-open]'),r=a&&a.getBoundingClientRect(),q=b.getBoundingClientRect();return a&&{href:a.getAttribute('href'),under:r.top>=q.bottom-1&&r.top<q.bottom+12,x:Math.abs(r.left-q.left)<1&&Math.abs(r.width-q.width)<1,h:Math.abs(r.height-q.height)<2,fits:r.bottom<=innerHeight}});if(!pv||pv.href!=='legal/privacy.html'||!pv.under||!pv.x||!pv.h||!pv.fits)bad(w+'x'+h+' privacy link in the menu: '+JSON.stringify(pv));if(w===390)await pg.screenshot({path:'tests/out/menu.png'});await tap(pg,'[data-act=exp-menu]');await start();
    await tap(pg,'[data-act=sug-send]');if(got.length||!/first/.test(await err()))bad('an empty suggestion went through');
    const m='Dark & light <b>\nmode?';await pg.fill('#sug-text',m);await tap(pg,'.gf-x');await start();if(await val()!==m)bad('closing lost the text');
    await sane(pg,w+'x'+h+' suggestion');reply='dead';await tap(pg,'[data-act=sug-send]');await pg.waitForTimeout(300);if(!/try again/.test(await err())||await val()!==m)bad('a failed send lost the text or said nothing');
    reply={status:400,contentType:'application/json',body:'{"code":"P0001","message":"too_many_suggestions"}'};await tap(pg,'[data-act=sug-send]');await pg.waitForTimeout(300);if(!/tomorrow/.test(await err()))bad('no message at the daily limit');
    reply={status:204};got.length=0;await tap(pg,'[data-act=sug-send]');await pg.waitForTimeout(300);if(got.length!==1||got[0].message!==m||!got[0].version)bad('sent wrong: '+JSON.stringify(got));
    if(!/Thanks, sent!/.test(await pg.innerText('.ac-sent')))bad('no thank you');await sane(pg,w+'x'+h+' sent');await tap(pg,'.ac-more');if(await val()!=='')bad('the old text is still there');
    await tap(pg,'.gf-x');if(await has(pg,'.ac-sheet'))bad('suggestion did not close');await pg._ctx.close()}});

  await scen('help',async()=>{for(const [w,h] of [[390,844],[320,568],[844,390]]){const pg=await open(seed('normal'),{w,h});await go(pg,'#session');
    await tap(pg,'[data-act=exp-menu]');await sane(pg,w+'x'+h+' menu with Help');await tap(pg,'[data-act=help]');await pg.waitForTimeout(400);if(await has(pg,'.hmenu'))bad('menu still open behind Help');
    const n=await pg.locator('.ac-help details').count();if(n<8)bad('only '+n+' help questions');if(await pg.locator('.ac-help details[open]').count())bad('a question starts open');
    if(w===390)await pg.screenshot({path:'tests/out/help1.png'});
    for(let i=0;i<n;i++){const q=pg.locator('.ac-help summary').nth(i);await q.scrollIntoViewIfNeeded();if((await q.boundingBox()).height<44)bad('question '+i+' is too small to tap');await q.click()}
    await pg.waitForTimeout(250);if(await pg.locator('.ac-help details[open]').count()!==n)bad('not every question opened');await sane(pg,w+'x'+h+' help, all open');
    await pg.evaluate(()=>document.querySelector('.ac-help').closest('.gf-sheet').querySelector('.gf-body').scrollTo(0,0));if(w===390)await pg.screenshot({path:'tests/out/help2.png'});
    await pg.evaluate(()=>cloud.syncNow());await pg.waitForTimeout(300);if(await pg.locator('.ac-help details[open]').count()!==n)bad('a sync closed the open questions');
    await pg.locator('.ac-stuck').scrollIntoViewIfNeeded();const last=await pg.locator('.ac-stuck').boundingBox();if(!last||last.y+last.height>h)bad(w+'x'+h+' the last line is cut off');
    await tap(pg,'.gf-x');if(await has(pg,'.ac-sheet'))bad('Help did not close');await pg._ctx.close()}});

  await scen('import-export',async()=>{const pg=await open(seed('normal'));await go(pg,'#session');
    const fp=path.join(OUT,'bad.json');fs.writeFileSync(fp,'{not json');
    const acct=async p=>{if(!await has(p,'#ac-datamsg')){await tap(p,'[data-act=exp-menu]');await tap(p,'[data-act=acct-page]');await p.waitForTimeout(200)}};
    await tap(pg,'[data-act=exp-menu]');if(/backup|spreadsheet|export/i.test(await pg.innerText('.hmenu')))bad('export is still in the menu');await tap(pg,'[data-act=exp-menu]');
    await acct(pg);await pg.setInputFiles('#bk-file',fp);await pg.waitForTimeout(400);if(!/isn/.test(await pg.innerText('#ac-datamsg')))bad('import error not shown on the Account page');
    if(!/isn/.test(await pg.evaluate(()=>S.bkMsg||'')))bad('bad import gave no error');
    const [d]=await Promise.all([pg.waitForEvent('download'),tap(pg,'[data-act=bk-json]')]);const p=await d.path();const txt=fs.readFileSync(p,'utf8');
    const j=JSON.parse(txt);if(!j.sessions||j.sessions.length!==9)bad('backup has '+(j.sessions||[]).length+' sessions, expected 9');
    await pg.waitForTimeout(200);if(!/Backup saved/.test(await pg.innerText('#ac-datamsg')))bad('no "Backup saved" on the Account page');
    const [d2]=await Promise.all([pg.waitForEvent('download'),tap(pg,'[data-act=bk-csv]')]);const csv=fs.readFileSync(await d2.path(),'utf8').trim().split('\n');
    if(csv.length!==1+8*3+1)bad('CSV rows '+csv.length+' expected '+(1+8*3+1));
    const sumYour=csv.slice(1).map(l=>l.match(/("([^"]|"")*"|[^,]*)/g).filter((x,i,a)=>true)).length;
    // re-import into empty app
    const pg2=await open(null);await go(pg2,'#session');fs.writeFileSync(path.join(OUT,'good.json'),txt);
    await acct(pg2);{const [fc]=await Promise.all([pg2.waitForEvent('filechooser'),tap(pg2,'[data-act=bk-import]')]);await pg2.evaluate(()=>renderAcct());await fc.setFiles(path.join(OUT,'good.json'))}await pg2.waitForTimeout(400);if(!/Imported/.test(await pg2.innerText('#ac-datamsg')))bad('import not confirmed on the Account page');await tap(pg2,'.gf-x');
    const n=await pg2.evaluate(()=>Object.keys(S.sessions).length);if(n!==9)bad('import restored '+n+' sessions');
    const t1=await pg.evaluate(()=>allClosed().reduce((a,s)=>a+houseNet(s),0)),t2=await pg2.evaluate(()=>allClosed().reduce((a,s)=>a+houseNet(s),0));if(t1!==t2)bad('totals differ after backup/restore');
    await tour(pg2,'restored');await pg._ctx.close();await pg2._ctx.close()});

  for(const k of ['single','losses','weird']){await scen('data-'+k,async()=>{const pg=await open(seed(k));await tour(pg,k);
    await go(pg,'#stats');await tap(pg,'#hlogo');await tap(pg,'[data-act=role-set][data-r=play]');await tour(pg,k+'-play');
    if(k==='weird'){await go(pg,'#history');await tap(pg,'#hlogo');await tap(pg,'[data-act=role-set][data-r=host]');await go(pg,'#history');const rows=await pg.locator('.hist').count();for(let i=0;i<rows;i++){await tap(pg,'nav a[href="#history"]','History tab');await tap(pg,`.hist >> nth=${i}`);await sane(pg,'weird editor '+i)}
      await tap(pg,'nav a[href="#history"]');if(!(await has(pg,'.hist')))bad('History tab did not go back to the list');
      const html=await pg.evaluate(()=>!!document.querySelector('main b b, main .pl b:not([class])'));
      await go(pg,'#graphs');for(const yk of await pg.locator('[data-act=bd-open][data-k=week]').count()?['x']:[]){await tap(pg,'[data-act=bd-open][data-k=week]');const ys=await pg.locator('.bd-yh').count();if(ys<2)bad('multi-year week list shows '+ys+' year(s)');for(let i=0;i<ys;i++)await tap(pg,`.bd-yh >> nth=${i}`);await sane(pg,'years toggled')}}
    await pg._ctx.close()})}

  await scen('layouts',async()=>{for(const [w,h] of [[320,568],[844,390],[1024,768],[360,780]]){const pg=await open(seed('normal'),{w,h});await tour(pg,`${w}x${h}`);
    await go(pg,'#session');const f=await pg.evaluate(()=>({nav:document.querySelector('nav').getBoundingClientRect().top,go:document.querySelector('.go').getBoundingClientRect().bottom,lp:document.querySelector('[data-act=toggle-past]').getBoundingClientRect().bottom,sh:document.documentElement.scrollHeight,ih:innerHeight}));
    if(h>w){if(f.go>f.nav)bad(`${w}x${h}: Start button under tab bar`);if(f.lp>f.nav+1)bad(`${w}x${h}: Log a past night under tab bar`)}
    const o=await pg.evaluate(()=>{const g=document.querySelector('.go').getBoundingClientRect(),l=document.querySelector('[data-act=toggle-past]').getBoundingClientRect(),p=Math.max(...[...document.querySelectorAll('.st-date')].map(e=>e.getBoundingClientRect().bottom)),n=document.querySelector('nav').getBoundingClientRect().top;return g.top>=p-1&&g.bottom<=l.top+1&&l.bottom<=n+1});if(!o)bad(`${w}x${h}: Home pieces overlap`);
    await pg._ctx.close()}});

  /* no internet: the app still opens, with its graph, fonts and pictures; a session can be played; the next version arrives when it's back */
  await scen('offline',async()=>{const http=require('http'),ROOT=path.join(T,'..'),TY={html:'text/html',js:'text/javascript',webp:'image/webp',png:'image/png',woff2:'font/woff2',webmanifest:'application/json',css:'text/css'};let swap=null,port=0,srv;
    const start=()=>new Promise(r=>{srv=http.createServer((q,s)=>{let f=q.url.split('?')[0];if(f.endsWith('/'))f+='index.html';fs.readFile(path.join(ROOT,f),(e,b)=>{if(e){s.writeHead(404);s.end();return}if(swap&&f==='/index.html'){b=b.toString().replace(/const BUILD='[^']+'/,`const BUILD='${swap}'`);/* like a real build: the policy gets the new script's fingerprint */const js=b.slice(b.lastIndexOf('<script>')+8,b.lastIndexOf('</script>'));b=b.replace(/'sha256-[^']+'/,`'sha256-${require('crypto').createHash('sha256').update(js).digest('base64')}'`)}s.writeHead(200,{'content-type':TY[f.split('.').pop()]||'text/plain'});s.end(b)})});srv.listen(port,()=>{port=srv.address().port;r()})});
    const stop=()=>new Promise(r=>{srv.close(r);srv.closeAllConnections()});await start();const U=`http://localhost:${port}/`;
    const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(d=>{window.LONESTAR_SW=true;if(!localStorage.getItem('__seeded')){localStorage.clear();localStorage.setItem('thehouse.v1',JSON.stringify(d));localStorage.setItem('__seeded','1')}},seed('normal'));await ctx.addInitScript(SIGNED_IN);
    const pg=await ctx.newPage();pg._ctx=ctx;pg.on('pageerror',e=>bad('JS error: '+e.message));const gone=()=>pg.waitForFunction(()=>!document.getElementById('splash'));
    await pg.goto(U);await pg.evaluate(()=>navigator.serviceWorker.ready);await pg.waitForFunction(async()=>{for(const k of await caches.keys())if((await (await caches.open(k)).keys()).length>=14)return true;return false},null,{timeout:15000}).catch(()=>bad('nothing was saved for offline use'));await gone();
    await pg.goto(U+'admin/');await pg.waitForTimeout(500);if(await pg.evaluate(async()=>{for(const k of await caches.keys())for(const r of await (await caches.open(k)).keys())if(/admin/.test(r.url))return true;return false}))bad('the admin app was saved on the phone');
    await pg.goto(U);await gone();await stop();
    await pg.goto(U).catch(()=>bad('does not open with no internet'));await gone();
    if(!await has(pg,'.go'))bad('no Home with no internet');
    const f=await pg.evaluate(async()=>{await document.fonts.ready;const pics=await Promise.all(['moon','station','milky-way'].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r('');i.onerror=()=>r(n);i.src=`img/${n}.webp`})));return {chart:!!window.Chart,fonts:document.fonts.check('700 20px Orbitron','LUNA')&&document.fonts.check('400 20px "Space Grotesk"','abc')&&[...document.fonts].filter(x=>x.status==='loaded').length>=2,pics:pics.join('')}});if(!f.chart||!f.fonts||f.pics)bad('missing with no internet: '+JSON.stringify(f));
    await go(pg,'#graphs');if(!await pg.evaluate(()=>charts.length))bad('no graph with no internet');
    const n=await pg.evaluate(()=>Object.keys(S.sessions).length);await go(pg,'#session');await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);await pg.waitForTimeout(500);await pg.goto(U);await gone();if(await pg.evaluate(()=>Object.keys(S.sessions).length)!==n+1||!await pg.evaluate(()=>!!openSession()))bad('a session started with no internet was lost');
    swap='test-next';await start();await pg.goto(U);await pg.waitForTimeout(600);if(await pg.evaluate(()=>BUILD)!=='test-next')bad('the new version did not arrive when the internet came back');
    swap='test-later';await pg.evaluate(()=>checkUpdate());await pg.waitForTimeout(1500);if(await pg.evaluate(()=>BUILD)!=='test-later')bad('the app no longer updates itself');
    await stop();await ctx.close()});

  await scen('new-pages',async()=>{
    for(const [w,h] of [[320,568],[375,667],[390,844],[844,390]]){const pg=await open(seed('weird'),{w,h});
      /* results and share for every odd session, at every size */
      for(const id of await pg.evaluate(()=>Object.keys(S.sessions))){await pg.evaluate(id=>openResult(id),id);await pg.waitForTimeout(80);
        const o=await pg.evaluate(()=>{const r=document.querySelector('.rs');r.scrollTop=9e9;const b=document.querySelector('[data-act=rs-done]').getBoundingClientRect(),t=document.querySelector('.rs-top').getBoundingClientRect(),c=document.querySelector('.rs-cells').getBoundingClientRect();return {done:b.bottom<=innerHeight+1&&b.top>=0,wide:r.scrollWidth>r.clientWidth+1,over:t.bottom>c.top+1}});
        if(!o.done)bad(`${w}x${h}: cannot reach Done`);if(o.wide)bad(`${w}x${h}: result page scrolls sideways`);if(o.over)bad(`${w}x${h}: result page overlaps`);await sane(pg,'result '+id)}
      await pg.evaluate(()=>{openShare(S.result.id)});await pg.waitForTimeout(200);const s=await pg.evaluate(()=>{const r=document.querySelector('.sh'),b=document.querySelector('.sh .gf-go').getBoundingClientRect();return {wide:r.scrollWidth>r.clientWidth+1,fits:b.bottom<=innerHeight+1}});
      if(s.wide)bad(`${w}x${h}: share page scrolls sideways`);if(!s.fits&&h>600)bad(`${w}x${h}: share buttons are off the screen`);await pg._ctx.close()}
    const pg=await open(seed('normal'));
    /* Graphs: dollars up the side, range buttons, no doubled-up range chip */
    await go(pg,'#graphs');await pg.waitForTimeout(1200);
    const y=await pg.evaluate(()=>charts[0].scales.y.ticks.map(t=>t.label));if(!y.length||!y.every(v=>/^-?\$/.test(v)))bad('no dollar amounts on the graph: '+y);
    if(await pg.textContent('#g-total')!==await pg.evaluate(()=>money(series().reduce((a,x)=>a+x.v,0))))bad('graph total is wrong after counting up');
    for(const r of ['1m','3m','6m','1y','all']){await tap(pg,`[data-act=gr-range][data-v="${r}"]`);if(await pg.evaluate(()=>S.gf.range)!==r)bad('range button '+r+' did nothing');if(await has(pg,'.gf-chip'))bad('range shows twice');await sane(pg,'graph '+r)}
    await pg.evaluate(()=>{for(const s of Object.values(S.sessions)){s.startedAt-=400*864e5;s.endedAt-=400*864e5}render()});await tap(pg,'[data-act=gr-range][data-v="1m"]');if(!/No sessions match/.test(await pg.innerText('main')))bad('empty range has no message');await tap(pg,'[data-act=gf-reset]');if(!await has(pg,'#c1'))bad('Clear filters did not bring the graph back');
    if(await pg.evaluate(()=>[axisMoney(1234567),axisMoney(-25000),axisMoney(1500),axisMoney(0)].join())!=='$1.2M,-$25K,$1,500,$0')bad('axis labels wrong');
    /* History: one heading per month, no totals beside them, names on one line */
    await go(pg,'#history');const h=await pg.evaluate(()=>{const L=gfList(S.hf),m=new Set(L.map(s=>{const d=new Date(s.startedAt);return d.getFullYear()*12+d.getMonth()}));return {m:m.size,got:document.querySelectorAll('.hm h3').length,rows:document.querySelectorAll('.hist').length,n:L.length,money:[...document.querySelectorAll('.hm h3')].some(e=>/\$/.test(e.textContent)),tall:[...document.querySelectorAll('.hist .m div')].some(e=>e.offsetHeight>30)}});
    if(h.m!==h.got||h.rows!==h.n)bad('History months or rows are wrong '+JSON.stringify(h));if(h.money)bad('month headings show money');if(h.tall)bad('game name wraps');
    /* share from a past session, back gesture closes it */
    await tap(pg,'.hist >> nth=0');await tap(pg,'[data-act=sh-open]');if(!await has(pg,'.sh'))bad('no Share from a past session');await pg.evaluate(()=>{location.hash='#stats'});await pg.waitForTimeout(300);if(await has(pg,'.sh'))bad('back did not close the share page');
    await pg._ctx.close()});

  await scen('touch-scrub',async()=>{const pg=await open(seed('normal'),{touch:true});await go(pg,'#graphs');
    const c=await pg.locator('#c1').boundingBox();const cdp=await pg._ctx.newCDPSession(pg);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x+40,y:c.y+c.height/2}]});
    for(let i=0;i<10;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x+40+i*25,y:c.y+c.height/2}]});
    const eye=await pg.textContent('#g-eye');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(200);
    const eye2=await pg.textContent('#g-eye');if(eye===eye2&&!/total/.test(eye))bad('scrub did not update header');if(/·/.test(eye2)&&/total/.test(eye2))bad('header did not reset after scrub');
    await sane(pg,'after scrub');await pg._ctx.close()});

  await scen('close-across-minute',async()=>{const pg=await open(null);await go(pg,'#session');
    // start a session, then make the clock cross into the next minute before tapping Close (a session shorter than a minute)
    await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);await pg.fill('#add-name','Q');await pg.keyboard.press('Enter');await pg.waitForTimeout(200);
    await tap(pg,'[data-act=bust] >> nth=0');await tap(pg,'[data-act=end-start]');
    await pg.evaluate(()=>{const s=Object.values(S.sessions).find(x=>x.status==='open');const m=Math.floor(Date.now()/6e4)*6e4-6e4;s.startedAt=m+30e3;const f=document.querySelector('#f-end');f.value=toLocalInput(m)});
    await tap(pg,'[data-act=end]');
    if(await pg.evaluate(()=>Object.values(S.sessions).some(s=>s.status==='open')))bad('a session under a minute long would not close');
    await pg._ctx.close()});
  // the message bar on Home floats under the date: nothing moves, everything stays tappable
  await scen('home-message',async()=>{for(const [w,h] of [[390,844],[375,667],[320,568],[844,390]]){
    const pg=await open(seed('normal'),{vw:w,vh:h});await pg.setViewportSize({width:w,height:h});await go(pg,'#session');await pg.waitForTimeout(300);
    const at=()=>pg.evaluate(()=>['.go','.linkbtn','.st-date'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}));
    const a=JSON.stringify(await at());await pg.evaluate(()=>{S.bkMsg='Session saved on this phone. It’ll sync when you’re back online.';render()});await pg.waitForTimeout(300);
    if(JSON.stringify(await at())!==a)bad(`${w}x${h}: the message moved the Home screen`);
    const c=await pg.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect(),hit=s=>{const r=R(s),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!(e&&e.closest(s))},b=R('.h-bars .banner');return {past:hit('.linkbtn'),go:hit('.go'),under:b.top>=R('.st-date').bottom-1,clear:b.bottom<=R('.linkbtn').top,in:b.left>=0&&b.right<=innerWidth}});
    for(const k in c)if(!c[k])bad(`${w}x${h}: home message check failed: ${k}`);
    if(h>600){await pg.evaluate(()=>{S.note='A notice that stays at the top of the page';render()});await pg.waitForTimeout(200);if(!await pg.evaluate(()=>{const r=document.querySelector('.linkbtn').getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!(e&&e.closest('.linkbtn'))}))bad(`${w}x${h}: a notice at the top hides Log a past night`);await pg.evaluate(()=>{S.note='';render()})}
    await pg.click('.h-bars [data-act=bk-dismiss]');await pg.waitForTimeout(150);if(await pg.locator('.h-bars').count())bad(`${w}x${h}: OK did not close the message`);
    await pg.evaluate(()=>{S.bkMsg='x';location.hash='#stats'});await pg.waitForTimeout(300);if(await pg.locator('.h-bars').count()||await pg.locator('.banner [data-act=bk-dismiss]').count()!==1)bad('message missing on Stats');
    await pg._ctx.close()}});

  // every week of several years, in time zones whose clocks change in opposite halves of the year
  await scen('week-numbers',async()=>{for(const tz of ['America/New_York','Australia/Sydney','Europe/London','UTC']){
    const c=await b.newContext({timezoneId:tz});const pg=await c.newPage();await pg.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await pg.goto(APP);await pg.waitForTimeout(400);
    const err=await pg.evaluate(()=>{if(bdWeekNo(new Date(2027,0,3))!==1)return 'Jan 3 2027 is not week 1';for(let y=2024;y<2030;y++){let want=0;for(let d=bdWeek(new Date(y,0,7));d.getFullYear()===y;d=bdPlus(d,7)){want++;if(bdWeekNo(d)!==want)return `${d.toDateString()} is week ${bdWeekNo(d)}, expected ${want}`;if(bdPlus(d,6).getDay()!==6)return `${d.toDateString()} week does not end on a Saturday`}}return ''});
    if(err)bad(tz+': '+err);await c.close()}});

  /* Premium: free for everyone today; off means nothing shows and nothing is locked; the preview link shows both sides of it */
  await scen('premium',async()=>{
    {const pg=await open(seed('normal'));if(await pg.locator('nav a').count()!==5)bad('no Premium tab');if(await has(pg,'.pm-bar'))bad('preview bar shows to everyone');
      await tap(pg,'nav a[href="#premium"]');const tx=await pg.innerText('main');if(!/You have Premium/.test(tx)||!/Free trial/.test(tx)||/\$|Get Premium/.test(tx))bad('today everyone should have the free trial');
      await go(pg,'#stats');if(await has(pg,'.pm-lock'))bad('today: Stats is locked');await go(pg,'#graphs');if(await has(pg,'.pm-lk'))bad('today: a lock shows');await tap(pg,'[data-act=gr-range][data-v="1m"]');if(await pg.evaluate(()=>S.gf.range)!=='1m')bad('today: range is locked');await pg._ctx.close()}
    {const pg=await open(seed('normal'));await pg.evaluate(()=>{PREM.on=false;PREM.plan=null;render()});const n=await pg.locator('nav a').count();if(n!==4)bad('premium off: '+n+' tabs');await go(pg,'#premium');if(await has(pg,'.pm')||await pg.evaluate(()=>S.view)!=='session')bad('premium off: the page opens anyway');
      await go(pg,'#stats');if(await has(pg,'.pm-lock')||await has(pg,'.pm-bar'))bad('premium off: Stats is locked');await go(pg,'#graphs');if(await has(pg,'.pm-lk'))bad('premium off: a lock shows');await pg._ctx.close()}
    for(const [w,h] of [[390,844],[320,568],[844,390]]){const pg=await open(seed('normal'),{w,h});const at=w+'x'+h+' ';await pg.goto(APP+'?premium=free');await pg.waitForTimeout(300);await pg.waitForFunction(()=>!document.getElementById('splash'));
      if(await pg.locator('nav a').count()!==5)bad(at+'no Premium tab');
      const over=await pg.evaluate(()=>[...document.querySelectorAll('nav a')].some(a=>a.querySelector('span').getBoundingClientRect().width>a.getBoundingClientRect().width-4));if(over)bad(at+'tab names do not fit');
      await go(pg,'#stats');if(!await has(pg,'.pm-lock')||/\d/.test((await pg.locator('.pm-lock .kpi b').allInnerTexts()).join('').replace(/0/g,'')))bad(at+'locked Stats missing or shows numbers');await sane(pg,at+'locked stats');
      await tap(pg,'[data-act=prem-open]');if(await pg.evaluate(()=>S.view)!=='premium')bad(at+'See Premium did not open the page');await sane(pg,at+'premium');
      if(!/39\.99 a year/.test(await pg.innerText('.pm-fine')))bad('yearly not chosen first');await tap(pg,'[data-act=prem-plan][data-k=month]');if(!/4\.99 a month/.test(await pg.innerText('.pm-fine')))bad('monthly did not change the small print');
      await tap(pg,'[data-act=prem-buy]');await pg.waitForTimeout(400);if(!/Couldn’t open Stripe|offline/.test(await pg.innerText('.pm-msg')))bad('Get Premium says nothing');
      for(const sel of ['[data-act=gf-open]','[data-act=gr-range][data-v="1m"]','[data-act=bd-open] >> nth=0']){await go(pg,'#graphs');if(!await has(pg,'#c1'))bad('free: no graph');await tap(pg,sel);await pg.waitForTimeout(250);if(await pg.evaluate(()=>S.view+S.gf.range+!!S.bd+!!S.fd)!=='premiumallfalsefalse')bad(at+'free: '+sel+' is not locked')}
      await go(pg,'#graphs');await tap(pg,'[data-act=exp-menu]');await tap(pg,'[data-act=acct-page]');await tap(pg,'[data-act=bk-csv]');await pg.waitForTimeout(250);if(await pg.evaluate(()=>S.view+!!S.acct)!=='premiumfalse')bad('free: spreadsheet is not locked');
      await go(pg,'#history');await tap(pg,'[data-act=gf-open]');if(!await has(pg,'.gf-sheet'))bad('free: the History filter should stay free');await tap(pg,'.gf-x');
      await tap(pg,'[data-act=prem-show][data-k=member]');await go(pg,'#stats');if(await has(pg,'.pm-lock')||!await has(pg,'.kpis'))bad('member: Stats is locked');
      await go(pg,'#graphs');await tap(pg,'[data-act=gr-range][data-v="1m"]');if(await pg.evaluate(()=>S.gf.range)!=='1m')bad('member: range is locked');
      await go(pg,'#premium');if(!/You have Premium/.test(await pg.innerText('main')))bad('member: no plan page');await sane(pg,at+'member');
      /* free for everyone: all unlocked, nothing to pay, renew or manage */
      await tap(pg,'[data-act=prem-show][data-k=trial]');const tr=await pg.evaluate(()=>[...document.querySelectorAll('.pm-plan div')].map(d=>[...d.children].map(x=>x.textContent).join('=')).join('|'));if(tr!=='Plan=Free trial|Price=Free|Renews=')bad('trial: plan reads '+tr);if(await has(pg,'[data-act=prem-manage]'))bad('trial: nothing to manage');await sane(pg,at+'trial');
      await go(pg,'#stats');if(await has(pg,'.pm-lock'))bad('trial: Stats is locked');await go(pg,'#premium');
      await tap(pg,'[data-act=prem-show][data-k=off]');await pg.waitForTimeout(250);if(await has(pg,'.pm-bar')||await pg.evaluate(()=>premLocked()||PREM.plan.plan!=='trial'))bad('Exit did not end the preview');
      await pg._ctx.close()}
    /* closing a night on a free account lands on History, not on a locked page */
    {const pg=await open(seed('normal'));await pg.goto(APP+'?premium=free');await pg.waitForTimeout(500);await pg.waitForFunction(()=>!document.getElementById('splash'));await go(pg,'#session');await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);await pg.fill('#add-name','Q');await pg.keyboard.press('Enter');await pg.waitForTimeout(200);
      await tap(pg,'[data-act=bust] >> nth=0');await tap(pg,'[data-act=end-start]');await tap(pg,'[data-act=end]');await pg.waitForTimeout(300);if(await pg.evaluate(()=>S.view)!=='history'||!await has(pg,'.rs'))bad('free: closing a night went to the wrong page');await pg._ctx.close()}});

  await scen('edge',async()=>{
    /* the math, against numbers worked out by hand */
    {const pg=await open(seed('normal'));const o=await pg.evaluate(()=>{const mk=(edge,act,x={})=>({id:'t',status:'closed',game:'Blackjack',startedAt:0,endedAt:144e5,entries:[{pid:'a',name:'A',buyIn:5000,cashOut:5000-act}],edge,...x});
        const bj={bet:15,rounds:60,seats:4,hours:4,pct:1,kind:'bj'},uth={bet:10,rounds:30,seats:4,hours:4,pct:2.185,kind:'uth'},L=(e,a,x)=>{const r=edgeOf(mk(e,a,x));return r&&[+r.exp.toFixed(2),Math.round(Math.sqrt(r.v)),r.v?edLabel((r.act-r.exp)/Math.sqrt(r.v)):'']};
        const junk=[undefined,null,5,'x',[],{},{...bj,bet:0},{...bj,rounds:-1},{...bj,hours:NaN},{...bj,seats:null},{...bj,pct:Infinity},{...bj,kind:'constructor'},{...bj,bet:'15'}].map(e=>edgeOf(mk(e,-300)));
        return {bj:L(bj,-300),lucky:L(bj,1150),rare:L(bj,-1640),uth:L(uth,60),other:L({...bj,kind:'other'},60),junk:junk.filter(x=>x!==null).length,play:edgeOf(mk(bj,0,{role:'play'})),open:edgeOf(mk(bj,0,{entries:[{buyIn:5,cashOut:null}]})),none:edgeOf(mk(bj,0,{entries:[]})),net:houseNet(mk(bj,-300))===houseNet(mk(undefined,-300))}});
      const want={bj:[144,772,'Normal luck'],lucky:[144,772,'Lucky night'],rare:[144,772,'Rare night'],uth:[104.88,1344,'Normal luck'],other:[144,0,''],junk:0,play:null,open:null,none:null,net:true};
      for(const k in want)if(JSON.stringify(o[k])!==JSON.stringify(want[k]))bad('math '+k+': '+JSON.stringify(o[k])+' instead of '+JSON.stringify(want[k]));await pg._ctx.close()}
    /* the question: only for a name that doesn't say what the game is, once, and the host's own choice always wins */
    {const pg=await open(seed('normal'));const o=await pg.evaluate(()=>{const s=closedSessions().find(x=>!isPlay(x)&&x.entries.length);Object.values(S.sessions).forEach(x=>delete x.edge);const out={};
        const ask=g=>{s.game=g;openEdge(s.id);const r=(document.querySelector('[data-act=edge-kind]')?'ask':'')+(S.edge.f.kind||'');edgeClose();return r};
        for(const g of ['Ultimate Texas Hold’em',"Ultimate Texas Hold'em",'ultimate texas holdem',' ULTIMATE  Hold-em ','uth','Blackjack','black jack','Black-Jack','BJ','Spanish 21','Free Bet Blackjack','Texas Hold’em','constructor',''])out[g]=ask(g);
        const o2=closedSessions().find(x=>x!==s&&!isPlay(x));const e={bet:5,rounds:30,seats:3,hours:2,pct:4,kind:'other'};o2.game='Spanish 21';o2.edge=e;out.later=ask('Spanish 21');o2.game='Blackjack';out.chosen=ask('Blackjack');return out});
      const want={'Ultimate Texas Hold’em':'uth',"Ultimate Texas Hold'em":'uth','ultimate texas holdem':'uth',' ULTIMATE  Hold-em ':'uth',uth:'uth',Blackjack:'bj','black jack':'bj','Black-Jack':'bj',BJ:'bj','Spanish 21':'ask','Free Bet Blackjack':'ask','Texas Hold’em':'ask',constructor:'ask','':'ask',later:'other',chosen:'other'};
      for(const k in want)if(o[k]!==want[k])bad('game question for “'+k+'”: '+o[k]+' instead of '+want[k]);await pg._ctx.close()}
    for(const [w,h] of [[390,844],[320,568],[844,390]]){const pg=await open(seed('normal'),{w,h}),at=w+'x'+h+' ';await go(pg,'#history');
      const m=await model(pg),hosted=Object.values(m.S.sessions).filter(s=>s.role!=='play').length,ln=n=>'.edg-ln >> nth='+n,val=id=>pg.inputValue('#ed-'+id),net=()=>pg.evaluate(()=>closedSessions().map(houseNet).join());const was=await net();
      if(await pg.locator('.edg-ln').count()!==hosted)bad(at+'not one line under each hosted night');await sane(pg,at+'history with lines');if(w===390)await shot(pg,'list');
      const first=await pg.evaluate(()=>{const s=S.sessions[document.querySelector('.edg-ln').dataset.id];return {id:s.id,game:s.game,n:s.entries.length,bj:/black/i.test(s.game)}});
      await tap(pg,ln(0));if(!await has(pg,'#ed-bet'))bad('no form the first time');if(await has(pg,'[data-act=edge-kind]'))bad('asks about a game whose name says what it is');if(!(await pg.innerText('.edg-kind')).includes(first.bj?'Blackjack':'Ultimate Texas'))bad('wrong game type at the bottom');await sane(pg,at+'form');if(await val('seats')!==String(first.n)||await val('hours')!=='3'||await val('rounds')!==(first.bj?'60':'30')||await val('pct')!==(first.bj?'1':'2.185')||await val('bet')!=='')bad('wrong starting values');
      await tap(pg,'[data-act=edge-save]');if(!/average bet/.test(await pg.innerText('#ed-err')))bad('empty bet is accepted');for(const v of ['0','-5','abc']){await pg.fill('#ed-bet',v);await tap(pg,'[data-act=edge-save]');if(v!=='-5'&&!/average bet/.test(await pg.innerText('#ed-err')))bad('bet '+v+' is accepted');if(await pg.evaluate(id=>!!S.sessions[id].edge,first.id))bad('saved a bad bet '+v)}
      await pg.fill('#ed-bet','15');await pg.fill('#ed-hours','999');await tap(pg,'[data-act=edge-save]');if(!/hours dealt/.test(await pg.innerText('#ed-err')))bad('999 hours accepted');await pg.fill('#ed-hours','2,5');
      await tap(pg,'[data-act=edge-change]');await tap(pg,'[data-act=gk-pick][data-k=bj]');await tap(pg,'[data-act=gk-save]');if(await val('bet')!=='15')bad('changing the kind lost the bet');await pg.fill('#ed-hours','2,5');await tap(pg,'[data-act=edge-lv][data-v="2"]');if(await val('pct')!=='2')bad('Casual is not 2%');if(/6:5/.test(await pg.innerText('.edg-form'))||!/3:2/.test(await pg.innerText('.edg-form')))bad('blackjack should always be 3:2');await pg.fill('#ed-pct','1');if(!/Average/.test(await pg.innerText('.edg-seg .on')))bad('typing 1% should pick Average');
      if(w===390)await shot(pg,'form');await tap(pg,'[data-act=edge-save]');const e=await pg.evaluate(id=>S.sessions[id].edge,first.id);if(JSON.stringify(e)!==JSON.stringify({bet:15,rounds:60,seats:first.n,hours:2.5,pct:1,kind:'bj'}))bad('saved '+JSON.stringify(e));
      if(!await has(pg,'.edg-view .edg-bar')||!/Expected/.test(await pg.innerText('.edg-view')))bad('no result after saving');await sane(pg,at+'result');if(w===390)await shot(pg,'result');
      const cut=await pg.evaluate(()=>{const r=document.querySelector('.edg-view').getBoundingClientRect(),x=document.querySelector('.edg-view .edg').getBoundingClientRect();return x.right>r.right+1||document.querySelector('.edg-two b').scrollWidth>document.querySelector('.edg-two b').clientWidth+1});if(cut)bad(at+'result is cut off');
      await pg.keyboard.press('Escape');if(await has(pg,'.edg-view')||await pg.evaluate(()=>document.body.classList.contains('sheet-open')))bad('Escape did not close it');if(!/luck|night/i.test(await pg.innerText(ln(0)+' >> b')))bad('the list does not show the label');if(await net()!==was)bad('net changed');await sane(pg,at+'history with a label');
      /* the same game again: no question, last values come back */
      const same=await pg.evaluate(g=>[...document.querySelectorAll('.edg-ln')].findIndex((x,i)=>i&&S.sessions[x.dataset.id].game===g),first.game);await tap(pg,ln(same));if(await has(pg,'[data-act=edge-kind]')||await val('bet')!=='15'||await val('pct')!=='1')bad('last values not used for the same game');await tap(pg,'[data-act=edge-change]');if(!await has(pg,'.gk'))bad('Change does nothing');
      await tap(pg,'[data-act=gk-pick][data-k=other]');await tap(pg,'[data-act=gk-save]');if(await val('pct')!=='')bad('another game should have no house edge filled in');await pg.fill('#ed-rounds','40');await pg.fill('#ed-pct','5');await tap(pg,'[data-act=edge-save]');if(await has(pg,'.edg-view .edg-bar')||!/No luck label/.test(await pg.innerText('.edg-view')))bad('another game should have no luck label');await sane(pg,at+'other game');
      /* edit, then another game for the night and back, a changed cash-out, remove */
      await tap(pg,'.edg-view [data-act=edge-open]');if(!await has(pg,'[data-act=edge-del]')||await val('rounds')!=='40')bad('editing does not show the saved values');await tap(pg,'.gf-x');
      await pg.reload();await pg.waitForTimeout(400);await pg.waitForFunction(()=>!document.getElementById('splash'));if(!await pg.evaluate(id=>edgeOk(S.sessions[id].edge),first.id))bad('lost after a reload');await go(pg,'#history');
      await tap(pg,`.hist[data-id="${first.id}"]`);const g2=first.bj?"Ultimate Texas Hold'em":'Blackjack';await pg.selectOption('[data-meta=game]',g2);if(await pg.evaluate(id=>!!S.sessions[id].edge,first.id))bad('details stayed with another game');await pg.selectOption('[data-meta=game]',first.game);if(!await pg.evaluate(id=>edgeOk(S.sessions[id].edge),first.id))bad('details did not come back with the first game');
      await pg.fill('[data-f=cashOut][data-i="0"]','5');await pg.waitForTimeout(600);await tap(pg,'[data-act=back]');await tap(pg,ln(0));if(await pg.evaluate(id=>document.querySelector('.edg-two div:nth-child(2) b').textContent!==money(Math.round(houseNet(S.sessions[id]))),first.id))bad('a changed cash-out does not change Actual');if(await pg.evaluate(id=>S.sessions[id].edge.hours,first.id)!==2.5)bad('a changed cash-out changed the details');
      await tap(pg,'.edg-view [data-act=edge-open]');await tap(pg,'[data-act=edge-del]');if(await pg.evaluate(id=>'edge' in S.sessions[id],first.id)||await has(pg,'#edge-root .gf-sheet'))bad('Remove details did not remove them');
      /* a backup keeps them, an old one without them still works */
      const bk=await pg.evaluate(()=>{const s=Object.values(S.sessions).find(x=>x.edge),t=JSON.stringify(backupObj()),was=JSON.stringify(s.edge);delete s.edge;const m=importBackup(t),ok=JSON.stringify(S.sessions[s.id].edge)===was;const o=JSON.parse(t);o.sessions.forEach(x=>delete x.edge);return [ok,/^Imported/.test(m),/^Imported/.test(importBackup(JSON.stringify(o)))]});if(bk.includes(false))bad('backup: '+bk);
      /* the back gesture closes the sheet */
      await go(pg,'#history');await tap(pg,ln(0));await go(pg,'#graphs');if(await has(pg,'#edge-root .gf-sheet'))bad('sheet stays open on another page');
      for(const v of ['#stats','#session','#graphs']){await go(pg,v);if(/Edge calculator/.test(await pg.innerText('main')))bad('it shows outside History, on '+v)}
      await pg.evaluate(()=>setRole('play'));await go(pg,'#history');if(await has(pg,'.edg-ln'))bad('playing sessions have a line');await pg.evaluate(()=>setRole('host'));
      /* plans: locked on free and after Premium ends, with the details kept */
      await pg.evaluate(id=>{S.sessions[id].edge={bet:15,rounds:60,seats:3,hours:3,pct:1,kind:'bj'};Object.assign(PREM,{on:true,plan:null});render()},first.id);if(await pg.locator('.edg-ln .pm-lk').count()!==hosted||await has(pg,'.edg-ln b'))bad('free: not locked, or a label shows');
      await tap(pg,ln(0));if(await has(pg,'#ed-bet')||!/Example/.test(await pg.innerText('.edg-view'))||!/saved/.test(await pg.innerText('.edg-view')))bad('free: should show the example and say the details are saved');await sane(pg,at+'locked');if(w===390)await shot(pg,'locked');
      await pg.evaluate(id=>openEdge(id),first.id);if(await has(pg,'#ed-bet'))bad('free: the form opens anyway');await tap(pg,'.edg-view [data-act=prem-open]');if(await pg.evaluate(()=>S.view+!!S.edge)!=='premiumfalse'||!/Edge calculator/.test(await pg.innerText('.pm ul li >> nth=0')))bad('See Premium does not lead to the Premium page');
      for(const p of [{plan:'trial'},{plan:'trial',ends:9e15},{plan:'gift'},{plan:'year',renews:9e15}]){await pg.evaluate(p=>{PREM.plan=p},p);await go(pg,'#session');await go(pg,'#history');if(await has(pg,'.edg-ln .pm-lk')||!await has(pg,'.edg-ln b'))bad('locked with '+JSON.stringify(p))}
      await pg.evaluate(()=>{PREM.on=false;PREM.plan=null});await go(pg,'#session');await go(pg,'#history');if(await has(pg,'.edg-ln .pm-lk'))bad('locked while Premium is off');
      await pg._ctx.close()}
    {const pg=await open(seed('weird'));await go(pg,'#history');const n=await pg.locator('.edg-ln').count();for(let i=0;i<n;i++){await tap(pg,'.edg-ln >> nth='+i);await sane(pg,'odd night '+i);if(!await has(pg,'#ed-bet')){if(!await has(pg,'[data-act=edge-kind]'))bad('odd night '+i+': nothing to pick');await tap(pg,'[data-act=edge-kind][data-k=other]')}for(const [k,v] of [['bet','100000'],['rounds','100'],['seats','7'],['hours','9'],['pct','3']])await pg.fill('#ed-'+k,v);await tap(pg,'[data-act=edge-save]');await sane(pg,'odd night result '+i);await pg.keyboard.press('Escape')}await pg._ctx.close()}});

  await scen('close-first-tap',async()=>{const ent=[{pid:'a',name:'Al',buyIn:100,cashOut:null},{pid:'b',name:'Bo',buyIn:100,cashOut:null}],base={status:'open',game:'Blackjack',location:'Dorm',startedAt:Date.now()-36e5,lastBuyIn:100};
    /* real finger taps: the button has to work on the first one, straight after the last cash-out is typed */
    for(const [w,h] of [[390,844],[320,568]])for(const play of [false,true]){const at=w+(play?' playing: ':' hosting: '),pg=await open({players:{},games:null,sessions:{L:{id:'L',...base,...(play?{role:'play',buyIn:100,cashOut:null,entries:[]}:{entries:ent})}}},{w,h,touch:true});
      const finger=async q=>{const l=pg.locator(q).first();await l.evaluate(e=>e.scrollIntoView({block:'center'}));await pg.waitForTimeout(80);const r=await l.boundingBox();await pg.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await pg.waitForTimeout(250)};
      await finger('[data-act=end-start]');if(!await pg.locator('[data-act=end]').isDisabled())bad(at+'can close with a cash-out missing');
      const q=play?'[data-pf=cashOut]':'[data-f=cashOut]',n=await pg.locator(q).count();for(let i=0;i<n;i++){await finger(q+' >> nth='+i);await pg.keyboard.type(i?'0':'150',{delay:40});const warn=await has(pg,'.endpanel .warn');if(warn!==(i<n-1))bad(at+'the missing list is out of date after cash-out '+(i+1))}
      if(!/50/.test(await pg.innerText('.endpanel .hint')))bad(at+'the final net is out of date');await sane(pg,at+'closing panel');
      await finger('[data-act=end]');await pg.waitForTimeout(300);if(await pg.evaluate(()=>S.sessions.L.status)!=='closed')bad(at+'Close session needs a second tap');await pg._ctx.close()}
    /* taking a player out of a night asks first */
    {const pg=await open({players:{},games:null,sessions:{L:{id:'L',...base,entries:ent}}}),n=()=>pg.evaluate(()=>S.sessions.L.entries.length);await tap(pg,'.prow .x >> nth=0');if(await n()!==2)bad('one tap on × removes a player');if(!await has(pg,'.rmq'))bad('no Remove? after the first tap');await sane(pg,'remove a player');
      await tap(pg,'[data-act=rebuy] >> nth=4');if(await has(pg,'.rmq')||await n()!==2)bad('doing something else should cancel it');await tap(pg,'.prow .x >> nth=0');await tap(pg,'.rmq');if(await n()!==1||await pg.evaluate(()=>S.sessions.L.entries[0].name)!=='Bo')bad('the wrong player was removed');await pg._ctx.close()}});

  await scen('link-preview',async()=>{const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),m=html.match(/property="og:image" content="https:\/\/lunaliti\.com\/([^"]+)"/);
    if(!m)return bad('no picture for shared links');const f=path.join(__dirname,'..',m[1]);if(!fs.existsSync(f))bad('the link picture is missing');else if(fs.statSync(f).size>3e5)bad('the link picture is too big for some apps');
    for(const t of ['og:title','og:description','og:url'])if(!html.includes('property="'+t+'"'))bad('missing '+t)});

  await scen('add-home',async()=>{const M='Mozilla/5.0 ',IOS=M+'(iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ',AND=M+'(Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) ';
    const U={safari:IOS+'Version/26.0 Mobile/15E148 Safari/604.1',crios:IOS+'CriOS/140.0 Mobile/15E148 Safari/604.1',instaios:IOS+'Mobile/15E148 Instagram 400.0.0',chrome:AND+'Chrome/140.0.0.0 Mobile Safari/537.36',instaand:AND+'Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 Instagram 400.0.0 Android'};
    const up=pg=>has(pg,'[data-act=g-a2h-no]'),words={safari:/Tap Share/,crios:/Tap Share/,instaios:/Open in Safari/,chrome:/browser’s menu/,instaand:/Open in Chrome/};
    for(const k in U)for(const [w,h] of [[390,844],[320,568],[844,390]]){const at=k+' '+w+'x'+h+': ',pg=await open(seed('normal'),{w,h,touch:true,ua:U[k]});await pg.waitForTimeout(1600);
      if(!await up(pg)){bad(at+'not shown');await pg._ctx.close();continue}if(!words[k].test(await pg.innerText('.gate')))bad(at+'wrong steps');
      if(await pg.evaluate(()=>{const g=document.querySelector('.gate');return g.scrollWidth>g.clientWidth+1}))bad(at+'slides sideways');if(w!==844)await pg.screenshot({path:'tests/out/a2h-'+k+w+'.png'});
      if(w===390){await pg.click('[data-act=g-a2h-no]');if(await up(pg)||!await pg.isVisible('.go'))bad(at+'Not now should open the app');
        await pg.reload();await pg.waitForTimeout(1600);if(!await up(pg))bad(at+'should come back on the next opening');
        await pg.click('[data-act=g-a2h-no]');await pg.evaluate(()=>loadUpdate('x'));await pg.waitForTimeout(1800);if(await up(pg))bad(at+'shown again when the app updates itself')}
      await pg._ctx.close()}
    for(const [n,o] of [['Home Screen app',{ua:U.safari,home:true,touch:true}],['computer',{w:1280,h:800}]]){const pg=await open(seed('normal'),o);await pg.waitForTimeout(1400);if(await up(pg))bad('shown in the '+n);await pg._ctx.close()}
    /* Android Chrome offers its own Add window: one button instead of steps */
    {const pg=await open(seed('normal'),{touch:true,ua:U.chrome});await pg.waitForTimeout(1400);await pg.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window._asked=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)});
      await pg.click('[data-act=g-a2h-add]');if(!await pg.evaluate(()=>window._asked))bad('the Add button does nothing');await pg.evaluate(()=>dispatchEvent(new Event('appinstalled')));if(!/is on your Home Screen/.test(await pg.innerText('.gate')))bad('no confirmation after adding');await pg.click('[data-act=g-a2h-no]');if(!await pg.isVisible('.go'))bad('stuck after adding');await pg._ctx.close()}});

  await scen('payouts',async()=>{
    /* the math, against the plan (claude/payouts-edge-plan.md) and Jacob's own table */
    {const pg=await open(seed('normal'));const o=await pg.evaluate(()=>{const o={},R=(t,p,x={})=>({kind:'uth',max:500,uth:{blind:[500,50,10,3,1.5,1],trips:t,pairs:p},bets:[],...x}),T=[50,40,30,8,6,4,3],P=[5,5,5,5,30,10,20,10,20,10,20],N=PAIRS.map(()=>null),c=(r,a,t=0,p=0)=>payCalc(r,r.kind,a,{[TRIPS]:t,[UPB]:p}),f=(x,n=3)=>x.toFixed(n);
        for(const b of [[4,0,0],[4,1,1],[4,2,2],[4,4,4],[8,2,2]])o['mine '+b]=f(c(R(T,P),...b).pct,2);const m=c(R(T,P),4,2,2);o.parts=[f(m.main*100),f(m.sides[0].e*100),f(m.sides[1].e*100),f(m.gain,3),f(480*m.house,0),Object.keys(m.cut).join()].join();
        o.nolimit=f(c(R(T,P,{max:null}),4,2,2).pct,2);o.farlimit=f(c(R(T,P,{max:99999}),4,2,2).pct,2);const s=c(R([50,40,30,8,6,5,3],N),4,2);o.sf=Object.keys(s.cut).join();o.gain=f(s.gain,3);
        for(const t of ['50/40/30/8/6/5/3','50/40/30/9/7/4/3','50/40/30/8/7/4/3','50/40/20/7/6/5/3','50/40/30/9/7/5/3'])o[t]=f(tripsEdge(t.split('/').map(Number))*100);for(const t of ['5/5/5/5/5/10/20/10/20/10/20','4/6/8/10/30/8/15/9/20/10/25'])o[t]=f(pairsEdge(t.split('/').map(Number))*100);
        const st=c(R([50,40,30,8,6,5,3],N,{max:null}),10,5);o.std=f(st.house,2);const z=c(R([50,40,30,8,6,5,3],N,{max:null}),4);o.same=[f(z.pct),f(z.v/16,2),f(z.c/16,2)].join();const low=R([50,40,30,8,6,5,3],N,{max:null});low.uth.blind[4]=1;o.lower=c(low,4).pct>2.3;o.pairsBlank=paySides(R(T,[...P.slice(0,10),null]),'uth').length;
        const B=(p,L)=>c({kind:'bj',max:L||null,bj:{pays:p,lv:1},bets:[]},10);o.bj=[f(B(1.5).pct,2),f(B(1.2).pct,1),f(B(1.5).v/100,2)].join();o.custom=f(betStats({rows:[{pay:35,ch:1/38}],push:0}).e*100);
        o.read=[readPay('3:2'),readPay('3 to 2'),readPay('1.5'),readPay('1,5'),readPay('3/2'),readPay('1,000'),readPay(''),readPay('abc'),readPay('-5'),readPay('5 to 0'),readChance('1 in 38').toFixed(5),readChance('2.5%'),readChance('x'),readChance(''),readUsd('$1,200'),readUsd('-3'),readUsd('4,5')].join();
        o.junk=[null,5,{},{kind:'uth'},{kind:'uth',uth:{blind:'x',trips:[]}},{kind:'other',bets:[{rows:[{pay:'a',ch:1}]}]},{kind:'bj',bj:{pays:NaN}}].filter(r=>['uth','bj','other'].some(k=>paySet(r,k)||payCalc(r,k,5))).length;return o});
      const want={'mine 4,0,0':'3.35','mine 4,1,1':'6.16','mine 4,2,2':'8.96','mine 4,4,4':'14.57','mine 8,2,2':'6.37',parts:'2.185,6.523,4.525,0.050,172,0',nolimit:'7.71',farlimit:'7.71',sf:'0',gain:'0.050','50/40/30/8/6/5/3':'1.904','50/40/30/9/7/4/3':'0.902','50/40/30/8/7/4/3':'3.498','50/40/20/7/6/5/3':'6.181','50/40/30/9/7/5/3':'-3.718','5/5/5/5/5/10/20/10/20/10/20':'15.837','4/6/8/10/30/8/15/9/20/10/25':'7.240',std:'0.31',same:'2.185,24.60,4.35',lower:true,pairsBlank:1,bj:'1.00,2.4,1.32',custom:'5.263',read:'1.5,1.5,1.5,1.5,1.5,1000,NaN,NaN,NaN,NaN,0.02632,0.025,NaN,0,1200,NaN,4.5',junk:0};
      for(const k in want)if(o[k]!==want[k])bad('payout math '+k+': '+o[k]+' instead of '+want[k]);await pg._ctx.close()}
    const uth="Ultimate Texas Hold'em";
    for(const [w,h] of [[390,844],[320,568],[844,390]]){const at=w+'x'+h+' ',pg=await open(seed('normal'),{w,h,touch:w<500}),err=()=>pg.innerText('#po-err'),sum=()=>pg.innerText('#po-sum'),net=()=>pg.evaluate(()=>closedSessions().map(houseNet).join()),wide=()=>pg.evaluate(()=>{const s=document.querySelector('#pay-root .gf-body, #edge-root .gf-body');return s&&s.scrollWidth>s.clientWidth+1});const was=await net();
      const menu=async()=>{await tap(pg,'[data-act=exp-menu]');await tap(pg,'[data-act=pay-open]');await pg.waitForTimeout(300)},game=async g=>{await pg.locator('.po-g').filter({hasText:g}).first().click();await pg.waitForTimeout(80)};
      await menu();if(!/Edge calculator/.test(await pg.innerText('#pay-root .gf-head')))bad('the page is not called Edge calculator');await sane(pg,at+'payout games');if(await wide())bad(at+'game list slides sideways');const mid=async n=>{const b=await pg.locator('#pay-root .gf-sheet').boundingBox();if(Math.abs(b.y+b.height/2-h/2)>2||b.y<8||b.y+b.height>h-8||b.x<8)bad(at+n+' is not in the middle of the screen: '+JSON.stringify(b))};await mid('the game list');if(w===390)await shot(pg,'list');
      await game(uth);await sane(pg,at+'hold’em payouts');if(await wide())bad(at+'payouts slide sideways');await mid('the payouts');if(!/Not filled in/.test(await sum()))bad('Pairs Bonus should start blank');
      /* typing changes the numbers at once; a wrong payout says so and can't be saved */
      await pg.fill('#po-trips5','x');if(/NaN/.test(await sum())||!/Trips on a straight/.test(await sum()))bad('a wrong payout has no clear message: '+await sum());await tap(pg,'[data-act=pay-save]');if(!/Trips on a straight/.test(await err()))bad('saved a wrong payout');
      await pg.fill('#po-trips5','5');await pg.fill('#po-trips4','7');await pg.fill('#po-trips3','9');if(!/3\.72%/.test(await sum())||!/advantage/.test(await sum()))bad('no warning when players have the advantage');await pg.fill('#po-trips3','8');await pg.fill('#po-trips4','6');await pg.fill('#po-trips5','4');
      await pg.fill('#po-pairs0','5');await tap(pg,'[data-act=pay-copy][data-k="0,1,2,3,4"]');if(await pg.inputValue('#po-pairs4')!=='5')bad('copy to all pairs');await pg.fill('#po-pairs4','30');await pg.fill('#po-pairs5','10');await pg.fill('#po-pairs6','20');await tap(pg,'[data-act=pay-copy][data-k="5,7,9"]');if(!/Fill in/.test(await sum()))bad('should say what is missing');await tap(pg,'[data-act=pay-copy][data-k="6,8,10"]');
      await pg.fill('#po-max','500');for(const x of [0,1,2])await pg.fill('#po-ex'+x,'4');if(!/3\.64%/.test(await sum())||!/\$0\.58/.test(await sum())||!/\$16 a hand/.test(await sum())||/14\.57/.test(await sum()))bad('4/4/4 is not 3.64% of all starting bets: '+(await sum()).replace(/\n/g,' '));if(await wide())bad(at+'the overall edge slides sideways');if(await pg.evaluate(()=>[...document.querySelectorAll('#po-sum .po-ln')].some(e=>e.offsetHeight>62)))bad(at+'a line in the edge card is squeezed');if(w<500){await pg.evaluate(()=>{document.querySelector('#pay-root .gf-body').scrollTop=0});await shot(pg,'weighted-'+w)}
      await pg.fill('#po-ex0','4');await pg.fill('#po-ex1','2');await pg.fill('#po-ex2','2');if(!/2\.99%/.test(await sum())||!/\$12 a hand/.test(await sum())||!/\$0\.36/.test(await sum())||!/2,180/.test(await pg.innerText('#po-cut')))bad('the edge is not 2.99% of all starting bets: '+(await sum()).replace(/\n/g,' '));if(w===390)await shot(pg,'holdem');
      await tap(pg,'[data-act=pay-off][data-i="1"]');if(/8\.96%/.test(await sum()))bad('Doesn’t pay changes nothing');await tap(pg,'[data-act=pay-off][data-i="1"]');
      await tap(pg,'[data-act=pay-back]');if(!/Tap again/.test(await err()))bad('leaving throws the changes away');await tap(pg,'[data-act=pay-save]');if(!await has(pg,'.po-g')||!/2\.99%/.test(await pg.innerText('.po')))bad('not saved, or the list does not show it');
      /* blackjack, and a game with the host's own odds */
      await game('Blackjack');if(!/1\.00%/.test(await sum()))bad('blackjack should start at 1%');await pg.fill('#po-pays','6:5');if(!/2\.36%/.test(await sum()))bad('6 to 5 is not 2.36%');await pg.fill('#po-pays','');if(/NaN/.test(await sum()))bad('NaN for a blank');await pg.fill('#po-pays','3 to 2');await tap(pg,'[data-act=pay-badd]');await sane(pg,at+'blackjack payouts');if(await wide())bad(at+'a side bet slides sideways');
      await tap(pg,'[data-act=pay-save]');if(!/name/.test(await err()))bad('a side bet without a name was saved');await pg.fill('#po-bn0','Lucky <b>');await pg.fill('#po-br0_0_pay','35 to 1');await pg.fill('#po-br0_0_ch','1 in 38');if(!/5\.26%/.test(await pg.innerText('#po-be0')))bad('own odds: not 5.26%');await pg.fill('#po-br0_0_ch','120%');if(!/more than 100%/.test(await pg.innerText('#po-be0')))bad('chances over 100% get no message');await tap(pg,'[data-act=pay-save]');if(!/more than 100%/.test(await err()))bad('saved chances over 100%');
      await pg.fill('#po-br0_0_ch','1 in 38');if(w===390)await shot(pg,'blackjack');await tap(pg,'[data-act=pay-bdel]');await tap(pg,'[data-act=pay-bdel]');if(await has(pg,'#po-bn0'))bad('side bet not removed');await tap(pg,'[data-act=pay-reset]');await tap(pg,'[data-act=pay-reset]');await pg.keyboard.press('Escape');await pg.keyboard.press('Escape');if(await has(pg,'#pay-root .gf-sheet'))bad('Escape does not close it');if(await pg.evaluate(()=>!!payRec('Blackjack')))bad('blackjack saved without Save');
      /* a new Hold'em night: the edge comes from the payouts and follows the bets */
      const id=await pg.evaluate(g=>{const s=closedSessions().find(x=>!isPlay(x)&&x.entries.length);Object.values(S.sessions).forEach(x=>delete x.edge);s.game=g;save('sessions',s,0);return s.id},uth);await go(pg,'#stats');await go(pg,'#history');const v=q=>pg.inputValue('#ed-'+q),ln=`.edg-ln[data-id="${id}"]`;
      await tap(pg,ln);if(await v('pct')!==''||!/Average Ante/.test(await pg.innerText('.edg-form'))||!/Average Trips/.test(await pg.innerText('.edg-form')))bad('bet details do not use the payouts');await sane(pg,at+'bet details with side bets');if(await wide())bad(at+'bet details slide sideways');
      for(const [a,t,p,e] of [['8','2','2','6.37'],['4','','0','3.35'],['4','4','4','14.57'],['4','x','2',''],['4','2','2','8.96']]){await pg.fill('#ed-bet',a);await pg.fill('#ed-s0',t);await pg.fill('#ed-s1',p);if(await v('pct')!==e)bad(`house edge at ${a}/${t}/${p}: ${await v('pct')} instead of ${e}`)}
      await pg.fill('#ed-rounds','30');await pg.fill('#ed-seats','4');await pg.fill('#ed-hours','4');await pg.fill('#ed-pct','3');if(!/Your own number/.test(await pg.innerText('#ed-note')))bad('typing an edge should say it is the host’s own');await tap(pg,'[data-act=edge-mine]');if(await v('pct')!=='8.96')bad('Use my payouts does not go back');if(w===390)await shot(pg,'night');
      await tap(pg,'[data-act=edge-save]');let t=await pg.innerText('.edg-view');for(const x of ['$172','$42','$63','$43','$24','480 hands'])if(!t.includes(x))bad('result without '+x+': '+t.replace(/\n/g,' '));await sane(pg,at+'result with side bets');if(w===390)await shot(pg,'result');
      /* later payout changes leave the night alone, until its bets change or the host asks */
      const e0=await pg.evaluate(id=>JSON.stringify(S.sessions[id].edge),id);await tap(pg,'.gf-x');await pg.evaluate(g=>{const r=payRec(g);r.uth.trips=[50,40,30,8,6,5,3];save('payouts',r,0)},uth);await tap(pg,ln);if(!(await pg.innerText('.edg-view')).includes('$172'))bad('changing payouts changed an old night');
      await tap(pg,'.edg-view [data-act=edge-open]');if(await v('s0')!=='2'||await v('pct')!=='8.96'||!/Saved with this night/.test(await pg.innerText('#ed-note')))bad('editing does not show the saved night');await tap(pg,'[data-act=edge-save]');if(await pg.evaluate(id=>JSON.stringify(S.sessions[id].edge),id)!==e0)bad('saving again without changes changed the night');
      await tap(pg,'.edg-view [data-act=edge-open]');await pg.fill('#ed-s0','3');if(await v('pct')==='8.96')bad('a changed bet should use today’s payouts');await pg.fill('#ed-pct','-2');await tap(pg,'[data-act=edge-save]');t=await pg.innerText('.edg-view');if(/comes from/.test(t)||!/Expected/.test(t))bad('an own edge should have no breakdown');await tap(pg,'.edg-view [data-act=edge-open]');if(await v('s0')!=='3'||await v('pct')!=='-2')bad('own edge: the bets or the number are lost');
      /* Change opens a popup; nothing happens until Save correct game, and the choice is remembered */
      await tap(pg,'[data-act=edge-change]');if(!/Save correct game/.test(await pg.innerText('.gk'))||await has(pg,'.edg-form [data-act=edge-kind]'))bad('Change does not open the popup');await sane(pg,at+'game popup');if(w===390)await shot(pg,'popup');const box=await pg.locator('.gk').boundingBox();if(box.x<0||box.y<0||box.x+box.width>w+1||box.y+box.height>h+1)bad(at+'the popup does not fit');
      await tap(pg,'[data-act=gk-pick][data-k=bj]');await tap(pg,'.gk-x');if(!/Hold/.test(await pg.innerText('.edg-kind')))bad('closing the popup changed the game');await tap(pg,'[data-act=edge-change]');await tap(pg,'[data-act=gk-pick][data-k=bj]');await tap(pg,'[data-act=gk-save]');if(await has(pg,'.gk')||!/Blackjack/.test(await pg.innerText('.edg-kind'))||await v('bet')!=='4')bad('Save correct game does not change it');
      await tap(pg,'.gf-x');if(await pg.evaluate(g=>kindOf(g),uth)!=='bj'||!await pg.evaluate(g=>!!payRec(g).uth,uth))bad('the choice is not remembered, or it lost the payouts');await pg.evaluate(g=>{payRec(g).kind='uth'},uth);
      if(await net()!==was)bad('net changed');
      /* reload, backup (also an old one), deleting the game, free plan */
      await pg.reload();await pg.waitForTimeout(400);await pg.waitForFunction(()=>!document.getElementById('splash'));if(!await pg.evaluate(g=>payRec(g)?.uth?.trips.length===7,uth))bad('payouts lost after a reload');
      const bk=await pg.evaluate(g=>{const t=JSON.stringify(backupObj()),a=JSON.stringify(payRec(g).uth);S.payouts={};importBackup(t);const ok=JSON.stringify(payRec(g)?.uth)===a,o=JSON.parse(t);delete o.payouts;return ok&&/^Imported/.test(importBackup(JSON.stringify(o)))&&!!payRec(g)},uth);if(!bk)bad('backup does not keep the payouts');
      await pg.evaluate(()=>{Object.assign(PREM,{on:true,plan:null});render()});await menu();if(await has(pg,'.po-g')||!/Example/.test(await pg.innerText('.po'))||!/kept/.test(await pg.innerText('.po')))bad('free plan: should show the example and say payouts are kept');await sane(pg,at+'locked payouts');await tap(pg,'.po [data-act=prem-open]');if(await pg.evaluate(()=>S.view+!!S.pay)!=='premiumfalse')bad('See Premium does not lead there');
      for(const p of ['trial','gift','year']){await pg.evaluate(p=>{PREM.plan=p;location.hash='#history'},p);await pg.waitForTimeout(150);await menu();if(!await has(pg,'.po-g'))bad('locked with '+p);await tap(pg,'.gf-x')}
      await pg.evaluate(()=>{const g='Spare game';S.games={id:'games',list:[...gamesList(),g]};payPut({id:payKey(g),game:g,kind:'bj',bj:{pays:1.5,lv:1}});S.roleAsk={role:'host',at:0,g,del:g};const b=document.createElement('button');b.dataset.act='su-game';b.dataset.g=g;document.body.append(b);b.click();b.remove();S.roleAsk=null});if(await pg.evaluate(()=>!!payRec('Spare game')||gamesList().includes('Spare game')))bad('deleting a game leaves its payouts');
      await pg._ctx.close()}});

  await scen('persistence',async()=>{const pg=await open(seed('normal'));await tap(pg,'#hlogo');await tap(pg,'[data-act=role-set][data-r=play]');
    await go(pg,'#session');await tap(pg,'[data-act=exp-menu]');await tap(pg,'[data-act=sky-move]');
    await pg.reload();await pg.waitForTimeout(500);const r=await pg.evaluate(()=>[S.role,S.skyMove,document.querySelector('#logo-l').textContent]);
    if(r[0]!=='play'||r[2]!=='P')bad('role not remembered after reload');if(r[1]!==false)bad('moving background setting not remembered');
    await go(pg,'#session');await tap(pg,'.go');await tap(pg,'[data-act=role-pick][data-r=host]');await setup(pg);await pg.fill('#add-name','Zed');await tap(pg,'[data-act=add]');
    await pg.reload();await pg.waitForTimeout(500);const live=await pg.evaluate(()=>{const s=Object.values(S.sessions).find(s=>s.status==='open');return s&&s.entries.length});if(live!==1)bad('live session lost on reload');
    await pg.fill('[data-f=cashOut][data-i="0"]','77');await pg.locator('[data-f=cashOut][data-i="0"]').blur();await pg.reload();await pg.waitForTimeout(500);
    const co=await pg.evaluate(()=>{const s=Object.values(S.sessions).find(s=>s.status==='open');return s&&s.entries[0].cashOut});if(co!==77)bad('quick edit lost when app closed right away (got '+co+')');
    await pg._ctx.close()});

  await b.close();
  fs.writeFileSync(OUT+'/_found.txt',found.join('\n'));
  console.log(found.length?`\n${found.length} problem(s) found`:'\nNo problems found');
  process.exit(found.length?1:0);
})();
