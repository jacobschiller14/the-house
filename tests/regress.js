const path=require('path'),T=__dirname,OUTROOT=path.join(T,'out'),NM=path.join(T,'node_modules');
const CHROME=process.env.CHROME||'/usr/bin/google-chrome';
const fontRoute=require('./lib/fontroute.js');
/* Lunality full regression check: run before every push.
   node regress.js [file]  -> exits 1 on any problem; screenshots in regress/ */
const {chromium}=require('playwright');
const FILE=process.argv[2]||'http://localhost:8766/play.html';
const OUT=path.join(OUTROOT,'regress');
const problems=[];const bad=(m)=>{problems.push(m);console.log('  ✗',m)};
const LISTS=['main>*','.kpis>*','.pl','.hist','.bd-row','.bd-wr','.bd-mr','.bd-loc','.prow','.gf-tile','.gf-quick>button','.gf-pr','.pills>*','.rf-dots>*','.hmenu>*','.rmenu>button','nav .seg>*'];
async function overlaps(pg,label){
  const r=await pg.evaluate((LISTS)=>{const out=[];
    const vis=e=>{const s=getComputedStyle(e);const b=e.getBoundingClientRect();return s.display!=='none'&&s.visibility!=='hidden'&&s.position!=='fixed'&&b.width>2&&b.height>2};
    for(const sel of LISTS){const els=[...document.querySelectorAll(sel)].filter(vis);
      const groups=new Map();els.forEach(e=>{const p=e.parentElement;if(!groups.has(p))groups.set(p,[]);groups.get(p).push(e)});
      for(const g of groups.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
        const a=g[i].getBoundingClientRect(),b=g[j].getBoundingClientRect();
        const w=Math.min(a.right,b.right)-Math.max(a.left,b.left),h=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
        if(w>3&&h>3){const pa=getComputedStyle(g[i]).position,pb=getComputedStyle(g[j]).position;if(pa==='absolute'&&pb==='absolute'&&sel==='main>*')continue;
          out.push(`${sel}: "${(g[i].innerText||g[i].className).slice(0,30).replace(/\n/g,' ')}" overlaps "${(g[j].innerText||g[j].className).slice(0,30).replace(/\n/g,' ')}"`)}}}
    // text clipping: elements whose text overflows a card horizontally
    document.querySelectorAll('main .card *').forEach(e=>{if(e.children.length)return;const b=e.getBoundingClientRect(),c=e.closest('.card').getBoundingClientRect();if(b.width&&b.right>c.right+2&&getComputedStyle(e).position!=='absolute'&&!e.closest('.chartbox,svg,.cs'))out.push(`text out of card: "${(e.innerText||'').slice(0,30)}"`)});
    document.querySelectorAll('input,select,textarea').forEach(e=>{if(['range','file','checkbox','hidden'].includes(e.type))return;const fs=parseFloat(getComputedStyle(e).fontSize);if(fs<16)(typeof out!=='undefined'?out:o).push('text box under 16px (iPhone will zoom): '+(e.id||e.dataset.f||e.dataset.meta||e.type))});
    if(document.documentElement.scrollWidth>innerWidth+1)out.push('page scrolls sideways');
    return [...new Set(out)].slice(0,8)},LISTS);
  r.forEach(m=>bad(`${label}: ${m}`));
}
const SIGNED_IN=()=>{if(!localStorage.getItem('lonestar.auth')&&!localStorage.getItem('__nosign')){localStorage.setItem('lonestar.auth',JSON.stringify({access_token:'x.eyJzdWIiOiJ0ZXN0In0.x',refresh_token:'r',exp:9e15,email:'test@example.com',username:'',uid:'test'}));localStorage.setItem('lonestar.profile',JSON.stringify({display_name:'Test Player',color:'#f0a35f'}));localStorage.setItem('lonestar.linked','test')}};
(async()=>{
  const b=await chromium.launch({executablePath:CHROME});
  let n=0;
  async function page(w,h){const pg=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,acceptDownloads:true});
    pg.on('pageerror',e=>bad(`JS error: ${e.message}`));pg.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))bad(`console: ${m.text().slice(0,120)}`)});
    await pg.addInitScript(SIGNED_IN);
    await pg.route('**/chart.umd*',r=>r.fulfill({path:path.join(NM,'chart.js/dist/chart.umd.js')}));
    await pg.route(/fonts\.(googleapis|gstatic)\.com/,fontRoute);await pg.route(/supabase/,r=>r.abort());
    await pg.goto(FILE.startsWith('http')?FILE:'file://'+FILE);await pg.waitForTimeout(300);await pg.waitForFunction(()=>!document.getElementById('splash'));return pg}
  const shot=async(pg,name,full)=>{await pg.waitForTimeout(350);await pg.screenshot({path:`${OUT}/${String(++n).padStart(2,'0')}-${name}.png`,fullPage:!!full})};
  const check=async(pg,name,full=true)=>{await overlaps(pg,name);await shot(pg,name,full)};
  const go=async(pg,h)=>{await pg.evaluate(h=>{location.hash=h},h);await pg.waitForTimeout(450)};
  const click=async(pg,sel,label)=>{try{await pg.click(sel,{timeout:6000})}catch(e){bad(`could not tap ${label||sel}`)}};
  require('fs').rmSync(OUT,{recursive:true,force:true});require('fs').mkdirSync(OUT,{recursive:true});
  // 1. Home fits on 3 phones
  for(const [w,h] of [[375,667],[390,844],[430,932],[844,390]]){const pg=await page(w,h);await go(pg,'#session');
    const f=await pg.evaluate(()=>{const nav=document.querySelector('nav').getBoundingClientRect().top;const lp=document.querySelector('[data-act=toggle-past]');const lb=lp&&lp.getBoundingClientRect();const go=document.querySelector('.go').getBoundingClientRect();
      return {scroll:document.documentElement.scrollHeight>innerHeight+1,lp:!!lb&&lb.bottom<=nav+1,go:go.bottom<=nav,banner:!!document.querySelector('.banner')}});
    if(f.scroll)bad(`Home ${w}x${h}: page scrolls`);if(!(await pg.evaluate(()=>{const g=document.querySelector('.go').getBoundingClientRect(),l=document.querySelector('[data-act=toggle-past]').getBoundingClientRect(),p=Math.max(...[...document.querySelectorAll('.st-date')].map(e=>e.getBoundingClientRect().bottom));return g.top>=p-1&&g.bottom<=l.top+1})))bad(`Home ${w}x${h}: Start button overlaps the date or Log a past night`);if(!f.go)bad(`Home ${w}x${h}: Start button hidden`);if(!f.lp&&!f.banner)bad(`Home ${w}x${h}: Log a past night hidden`);
    await check(pg,`home-${w}`,false);await pg.close()}
  const pg=await page(390,844);
  for(const role of ['host','play']){
    if(role==='play'){await go(pg,'#stats');await click(pg,'#hlogo','H/P token');await click(pg,'[data-act=role-set][data-r=play]','Playing in menu')}
    const R=role;
    await go(pg,'#graphs');await check(pg,`${R}-graphs`);
    if(await pg.locator('[data-act=bd-open]').count())for(const k of ['week','month','loc']){await pg.evaluate(()=>scrollTo(0,9999));await click(pg,`[data-act=bd-open][data-k=${k}]`,`By ${k}`);await check(pg,`${R}-by-${k}`);
      if(k!=='loc'){await click(pg,'[data-act=bd-metric]','Change');await shot(pg,`${R}-by-${k}-sheet`);await click(pg,'[data-act=bd-m][data-m=n]','Sessions');await check(pg,`${R}-by-${k}-sessions`)}
      await click(pg,'[data-act=bd-back]','Back')}
    // before the first session there is nothing to filter: the astronaut shows instead, on every page
    if(await pg.evaluate(()=>!closedSessions().some(s=>isPlay(s)===(S.role==='play')))){
      for(const h of ['graphs','stats','history']){await go(pg,'#'+h);if(await pg.locator('.nomis').count()!==1)bad(`no empty message on ${h} (${R})`)}
    }else{
    await click(pg,'[data-act=gf-open]','Filter');await check(pg,`${R}-filter`,false);
    await pg.locator('.gf-body').evaluate(e=>e.scrollTop=9999);await shot(pg,`${R}-filter-bottom`);
    if(await pg.locator('#gf-pq').count()){await pg.fill('#gf-pq','a');await pg.waitForTimeout(200);await check(pg,`${R}-filter-search`,false)}
    await click(pg,'.gf-x','Filter close');
    }
    await go(pg,'#stats');await check(pg,`${R}-stats`);
    if(await pg.locator('[data-act=p-all]').count()){await click(pg,'[data-act=p-all]','Show all');}
    if(await pg.locator('.pl-h').count()){await click(pg,'.pl-h >> nth=0','player card');await check(pg,`${R}-stats-player`)}
    await go(pg,'#history');await check(pg,`${R}-history`);
    if(await pg.locator('.hist').count()){await click(pg,'.hist >> nth=0','history row');await check(pg,`${R}-history-edit`);await click(pg,'[data-act=back]','All sessions')}
  }
  // menus
  await go(pg,'#session');await click(pg,'[data-act=exp-menu]','⋯ menu');await click(pg,'[data-act=exp-pick]','Export');await check(pg,'menu',false);await click(pg,'[data-act=exp-menu]','close menu');
  await click(pg,'#hlogo','H/P token');await check(pg,'role-menu',false);await click(pg,'[data-act=role-set][data-r=host]','Hosting');
  // live hosting session
  await go(pg,'#session');await click(pg,'.go','Start');await click(pg,'[data-act=role-pick][data-r=host]','Hosting choice');await pg.waitForTimeout(400);await check(pg,'setup-host',false);await pg.fill('#su-place','My place');await click(pg,'[data-act=su-game] >> nth=0','a game');await click(pg,'[data-act=su-go]','Start session');
  await pg.fill('#add-name','Zed Test');await pg.keyboard.press('Enter').catch(()=>{});await pg.waitForTimeout(300);
  if(!(await pg.locator('.prow').count())){await click(pg,'[data-act=add]','Add player')}
  await check(pg,'live-host');
  await click(pg,'[data-act=bust] >> nth=0','Busted');await click(pg,'[data-act=end-start]','End session');await check(pg,'end-host');await click(pg,'[data-act=end]','Close session');await pg.waitForTimeout(1300);await check(pg,'result',false);await click(pg,'[data-act=rs-done]','Done');
  if(!(await pg.evaluate(()=>!Object.values(S.sessions).some(s=>s.status==='open')))){bad('hosting session did not close');console.log('   debug:',await pg.evaluate(()=>JSON.stringify({u:location.href,on:cloud.on(),seed:!!window.PREVIEW_SEED,open:Object.values(S.sessions).filter(s=>s.status==='open').length,end:!!S.ending,confirm:S.confirm,msg:S.msg})))}
  // live playing session
  await go(pg,'#session');await click(pg,'.go','Start');await click(pg,'[data-act=role-pick][data-r=play]','Playing choice');await pg.waitForTimeout(400);await check(pg,'setup-play',false);await pg.fill('#su-place','My place');await click(pg,'[data-act=su-game] >> nth=0','a game');await click(pg,'[data-act=su-go]','Start session');await check(pg,'live-play');
  await click(pg,'[data-act=me-bust]','Busted');await click(pg,'[data-act=end-start]','End session');await click(pg,'[data-act=end]','Close session');await pg.waitForTimeout(1300);await check(pg,'result',false);await click(pg,'[data-act=rs-done]','Done');
  if(!(await pg.evaluate(()=>!Object.values(S.sessions).some(s=>s.status==='open'))))bad('playing session did not close');
  // past night
  await go(pg,'#session');await click(pg,'[data-act=toggle-past]','Log a past night');await check(pg,'past-night');await click(pg,'text=← Back','Back');
  await b.close();
  // contact sheet
  const {execSync}=require('child_process');
  execSync(`python3 -c "
import glob
from PIL import Image
fs=sorted(glob.glob('${OUT}/*.png'))
ims=[Image.open(f) for f in fs]
ims=[im.resize((195,int(im.height*195/im.width))) for im in ims]
rows=[ims[i:i+8] for i in range(0,len(ims),8)]
H=sum(max(i.height for i in r)+6 for r in rows)
W=Image.new('RGB',(8*201,min(H,8000)),'white');y=0
for r in rows:
  x=0
  for im in r:W.paste(im,(x,y));x+=201
  y+=max(i.height for i in r)+6
W.save('${OUT}/_sheet.png')"`);
  console.log(problems.length?`\nFAILED: ${problems.length} problem(s)`:`\nPASSED: ${n} screens checked, no problems`);
  process.exit(problems.length?1:0);
})();
