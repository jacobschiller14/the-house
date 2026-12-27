/* ---------- events ---------- */
function keepDraft(){const d={...(S.draft||{})};const st=$('#f-start'),en=$('#f-end'),lo=$('#f-loc');if(st)d.start=st.value;if(en)d.end=en.value;if(lo)d.loc=lo.value;S.draft=d}
function setGame(ctx,g){
  if(ctx==='start'){keepDraft();S.draft={...(S.draft||{}),game:g};return}
  const s=S.sessions[ctx];if(s){s.game=g;save('sessions',s,0)}
}
function curSession(el){const r=el.closest('[data-sid]');return r?S.sessions[r.dataset.sid]:null}
document.addEventListener('click',ev=>{
  const na=ev.target.closest('nav a');if(na&&(S.bd||S.editing||S.past)&&na.getAttribute('href')==='#'+S.view){ev.preventDefault();S.bd=null;S.editing=null;if(S.view==='session')S.past=false;S.anim=true;render();window.scrollTo(0,0);return}
  const b=ev.target.closest('[data-act]');
  if(!b&&S.expMenu&&!ev.target.closest('.hmenu')){S.expMenu=false;renderHeader();return}
  if(S.roleMenu&&(!b||!['role-menu','role-set'].includes(b.dataset.act))){S.roleMenu=false;if(!b){render();return}}
  if(!b&&S.delGame){S.delGame=null;render();return}
  if(!b||b.disabled)return;
  const act=b.dataset.act, s=curSession(b), i=+b.dataset.i;
  if(act!=='pick-game'&&S.delGame){S.delGame=null}
  if(act!=='ask'&&act!=='discard'&&act!=='del'&&act!=='p-del')S.confirm=null;
  if(!['exp-menu','exp-pick','sky-move','acct-sync'].includes(act))S.expMenu=false;
  if(/^g-/.test(act)){gateHandle(act,b);return}
  switch(act){
    case 'exp-menu':S.expMenu=!S.expMenu;S.expPick=false;break;
    case 'exp-pick':S.expPick=!S.expPick;renderHeader();return;
    case 'role-menu':S.roleMenu=!S.roleMenu;break;
    case 'bd-open':S.bd=b.dataset.k;S.bdYears=null;S.anim=true;window.scrollTo(0,0);break;
    case 'bd-back':S.bd=null;S.anim=true;window.scrollTo(0,0);break;
    case 'bd-year':{const y=b.dataset.y,yk=S.bdYears||{[$('.bd-yh')?.dataset.y]:true};yk[y]=!yk[y];S.bdYears=yk;break}
    case 'bd-metric':S.bdSheet='anim';renderBdSheet();return;
    case 'bd-close':S.bdSheet=false;renderBdSheet();return;
    case 'bd-m':S.bdm=b.dataset.m;S.bdSheet=false;renderBdSheet();break;
    case 'role-set':{S.roleMenu=false;const ch=b.dataset.r!==S.role;if(ch){setRole(b.dataset.r);S.bd=null;S.editing=null;S.anim=true;S.flip=true}break}
    case 'acct-page':{S.expMenu=false;const p=cloud.profile||{};S.acct={step:'account',p:{display_name:p.display_name||'',avatar:p.avatar||null,color:p.color||AV_COLORS[0]},name:cloud.username,anim:true};renderHeader();renderAcct();cloud.getProfile().then(x=>{if(x&&S.acct&&S.acct.step==='account'&&!S.acct.dirty){S.acct.p={...x};renderAcct()}}).catch(()=>{});return}
    case 'pf-edit':{const a=S.acct;a.p.display_name=$('#pf-name')?.value??a.p.display_name;a.name=$('#acct-name')?.value??a.name;a.pick=!a.pick;renderAcct();return}
    case 'pf-color':{const t=b.dataset.ctx==='gate'?S.gate.p:S.acct.p;t.color=b.dataset.c;t.avatar=null;if(b.dataset.ctx==='gate'){t.display_name=$('#pf-name')?.value??t.display_name;renderGate()}else{S.acct.dirty=true;S.acct.saved=false;t.display_name=$('#pf-name')?.value??t.display_name;S.acct.name=$('#acct-name')?.value??S.acct.name;renderAcct()}return}
    case 'pf-nophoto':{const t=b.dataset.ctx==='gate'?S.gate.p:S.acct.p;t.avatar=null;if(b.dataset.ctx==='gate')renderGate();else{S.acct.dirty=true;S.acct.saved=false;renderAcct()}return}
    case 'ac-save':acctSaveAll();return;
    case 'pw-eye':{const i=b.parentElement.querySelector('input');const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'Hide':'Show';b.setAttribute('aria-label',show?'Hide password':'Show password');return}
    case 'ac-pw-open':{const a=S.acct;a.p.display_name=$('#pf-name')?.value??a.p.display_name;a.name=$('#acct-name')?.value??a.name;a.pwOpen=true;a.pwErr='';a.pwDone=false;renderAcct();setTimeout(()=>$('#ac-pw')?.focus(),60);return}
    case 'ac-pw-cancel':{const a=S.acct;a.p.display_name=$('#pf-name')?.value??a.p.display_name;a.name=$('#acct-name')?.value??a.name;a.pwOpen=false;renderAcct();return}
    case 'ac-pw-save':acctSavePw();return;
    case 'ac-out':{const a=S.acct;if(!a.out){a.out=true;renderAcct();cloud.syncNow().then(()=>{if(S.acct===a)renderAcct()});return}
      cloud.signOut();wipeLocal();S.acct=null;renderAcct();S.gate={step:'welcome'};S.bkMsg=null;renderGate();render();return}
    case 'ac-del':S.acct.del=true;S.acct.err='';renderAcct();return;
    case 'ac-del-cancel':S.acct.del=false;renderAcct();return;
    case 'ac-del-go':acctDelete();return;
    case 'acct-close':S.acct=null;renderAcct();return;
    case 'acct-sync':if(S.acct&&S.acct.step==='account'){cloud.sync().then(()=>renderAcct());renderAcct();return}S.expMenu=true;cloud.sync();break;
    case 'sky-move':S.skyMove=!S.skyMove;orbSet(S.skyMove);try{localStorage.setItem('lonestar.sky',S.skyMove?'1':'0')}catch(e){}S.expMenu=true;break;
    case 'meta-open':S.metaOpen=true;break;
    case 'meta-close':S.metaOpen=false;break;
    case 'gf-pclr':{S.fdQ='';const q=$('#gf-pq');if(q){q.value='';q.focus()}const r=$('#gf-pres');if(r)r.innerHTML=gfPlayerRes(gfOptions(),'');b.hidden=true;return}
    case 'gf-pick':S.fd.player=b.dataset.v;S.fdQ='';renderSheet();return;
    case 'gf-open':S.fdQ='';S.ft=b.dataset.t||'gf';S.fd=JSON.parse(JSON.stringify(S[S.ft]));S.fdAnim=true;renderSheet();return;
    case 'gf-cancel':S.fd=null;renderSheet();return;
    case 'gf-apply':S.fd.persp='house';S[S.ft||'gf']=S.fd;S.fd=null;break;
    case 'gf-dreset':S.fd=GF0();renderSheet();return;
    case 'gf-reset':S.gf=GF0();break;
    case 'gf-range':S.fd.range=b.dataset.v;S.fd.from='';S.fd.to='';renderSheet();return;
    case 'gf-player':S.fd.player=b.dataset.v;if(b.dataset.v==='all')S.fd.persp='house';renderSheet();return;
    case 'gf-game':case 'gf-loc':case 'gf-day':case 'gf-size':case 'gf-role':{
      const key={'gf-game':'games','gf-loc':'locs','gf-day':'days','gf-size':'sizes','gf-role':'roles'}[act], v=(act==='gf-day'||act==='gf-size')?+b.dataset.v:b.dataset.v, arr=S.fd[key]||[];
      S.fd[key]=arr.includes(v)?arr.filter(x=>x!==v):[...arr,v];renderSheet();return}
    case 'gf-clear':{const k=b.dataset.k,f=S[b.dataset.t||'gf'];
      if(k==='range'){f.range='all';f.from='';f.to=''}else if(k==='player'){f.player='all';f.persp='house'}else f[k]=[];break}
    case 'p-open':{const id=b.dataset.id;if(S.renaming&&S.renaming!==id){S.renaming=null;S.rnDraft=null}S.popen=S.popen===id&&!S.renaming?null:id;if(S.renaming===id){S.renaming=null;S.rnDraft=null;S.popen=null}break}
    case 'p-sort':{const x=b.dataset.k,cur=PSORT.some(y=>y[0]===S.psort)?S.psort:'net';if(x===cur)S.pdir=S.pdir==='asc'?'desc':'asc';else{S.psort=x;S.pdir=x==='net'?'asc':'desc'}break}
    case 'p-all':S.pall=!S.pall;break;
    case 'p-graph':S.gf={...GF0(),player:b.dataset.id};S.popen=null;location.hash='#graphs';return;
    case 'bk-dismiss':S.bkMsg=null;break;
    case 'dismiss':S.msg=null;break;
    case 'update':loadUpdate(S.update);return;
    case 'start':{
      if(S.past){
        const st=fromLocalInput($('#f-start')?.value||''),en=fromLocalInput($('#f-end')?.value||''),err=$('#past-err');
        if(!st||!en){err.textContent='Enter a start and end time.';return}
        if(en<=st){err.textContent='The end time has to be after the start time.';return}
        if(en>Date.now()+6e4){err.textContent='The end time can’t be in the future. Use Start session for a game that’s still going.';return}
        keepDraft();S.roleAsk={g:b.dataset.g,st,en,loc:($('#f-loc')?.value||'').trim(),anim:true}}
      else{
        /* the screen is locked during the launch; still, only open if Home is showing */
        launchRocket(()=>{const n=$('.go');if(!n||S.past||S.gate||S.acct||S.roleAsk)return;S.roleAsk={g:n.dataset.g,anim:true};renderRole()});return}
      renderRole();return}
    case 'role-close':S.roleAsk=null;renderRole();return;
    case 'role-pick':{
      const ra=S.roleAsk;if(!ra)return;S.roleAsk=null;renderRole();
      const play=b.dataset.r==='play', all=allClosed(), last=all.slice(-1)[0];
      const lastP=all.filter(isPlay).slice(-1)[0];
      const extra=play?{role:'play',buyIn:lastP?num(lastP.buyIn)||100:100,cashOut:null,hostPid:null,hostName:''}:{};
      if(ra.st){
        const ps={id:uid(),status:'closed',startedAt:ra.st,endedAt:ra.en,location:ra.loc,game:ra.g||gamesList()[0],entries:[],lastBuyIn:100,createdAt:Date.now(),...extra};
        S.sessions[ps.id]=ps;save('sessions',ps,0);if((S.role==='play')!==play)setRole(play?'play':'host');S.draft=null;S.addingGame=null;S.past=false;S.editing=ps.id;location.hash='#history';window.scrollTo(0,0);break}
      const loc=S.draft?.loc??(last?.location||'');
      const ns={id:uid(),status:'open',startedAt:Date.now(),endedAt:null,location:loc,game:ra.g||gamesList()[0],entries:[],lastBuyIn:100,createdAt:Date.now(),...extra};
      S.sessions[ns.id]=ns;save('sessions',ns,0);S.ending=false;S.draft=null;S.addingGame=null;S.past=false;S.metaOpen=false;break}
    case 'pick-game':{const g=b.dataset.g, L=gamesList();keepDraft();S.addingGame=null;
      if(!b.classList.contains('on')){S.delGame=null;S.draft={...(S.draft||{}),game:g};break}
      if(S.delGame!==g){const used=Object.values(S.sessions).filter(x=>(x.game||'')===g).length;
        const why=L.length<=1?'You need at least one game.':used?`“${g}” has ${used} saved session${used===1?'':'s'}, so it can’t be deleted.`:'';
        S.delGame=why?null:g;if(why){S.note=why;clearTimeout(S.noteT);S.noteT=setTimeout(()=>{S.note=null;softRender()},2500)}break}
      const N=L.filter(x=>x!==g);S.games={id:'games',list:N};save('config',S.games,0);S.delGame=null;S.draft={...(S.draft||{}),game:N[0]};break}
    case 'add-game-start':keepDraft();S.addingGame='start';render();setTimeout(()=>$('#ng-name')?.focus(),0);return;
    case 'toggle-past':keepDraft();S.past=!S.past;window.scrollTo(0,0);break;
    case 'add':{
      if(isPlay(s)){
        const name=$('#add-name').value.replace(/\s+/g,' ').trim(), err=$('#add-err');
        if(!name){err.textContent='Enter the host’s name.';return}
        let p=(b.dataset.pid&&S.players[b.dataset.pid])||Object.values(S.players).find(x=>x.name.toLowerCase()===name.toLowerCase());
        if(!p){p={id:uid(),name,createdAt:Date.now()};S.players[p.id]=p;save('players',p,0)}
        s.hostPid=p.id;s.hostName=p.name;save('sessions',s,0);break}
      const name=$('#add-name').value.trim(), amt=Math.max(0,Math.round(num($('#add-amt').value)*100)/100), err=$('#add-err');
      if(!name){err.textContent='Enter a player name.';return}
      let p=(b.dataset.pid&&S.players[b.dataset.pid])||Object.values(S.players).find(x=>x.name.toLowerCase()===name.toLowerCase());
      if(p&&(s.entries||[]).some(e=>e.pid===p.id)){err.textContent=p.name+' is already in this session. Use the +buttons for rebuys.';return}
      if(!p){p={id:uid(),name,createdAt:Date.now()};S.players[p.id]=p;save('players',p,0)}
      s.entries=[...(s.entries||[]),{pid:p.id,name:p.name,buyIn:amt,cashOut:null}];s.lastBuyIn=amt;
      save('sessions',s,0);render();S.dropHold=true;setTimeout(()=>{const n=$('#add-name');n&&n.focus()},0);return}
    case 'p-edit':S.renaming=b.dataset.id;S.rnDraft=null;render();setTimeout(()=>{const x=$('#rn-name');if(x){x.focus();x.select()}},0);return;
    case 'p-rename':{
      const p=S.players[S.renaming],name=($('#rn-name')?.value||'').replace(/\s+/g,' ').trim(),err=$('#rn-err');
      if(!p){S.renaming=null;break}
      if(!name){err.textContent='Enter a name.';return}
      if(Object.values(S.players).some(x=>x.id!==p.id&&x.name.toLowerCase()===name.toLowerCase())){err.textContent='Another player already has that name.';return}
      p.name=name;save('players',p,0);S.renaming=null;S.rnDraft=null;break}
    case 'p-cancel':S.renaming=null;S.rnDraft=null;break;
    case 'bk-json':case 'bk-csv':{const j=act==='bk-json',d=new Date().toISOString().slice(0,10);
      download(j?`lunality-backup-${d}.json`:`lunality-${d}.csv`,j?JSON.stringify(backupObj(),null,1):csvText(),j?'application/json':'text/csv').then(r=>{
        S.bkMsg=r==='saved'?(j?'Backup saved.':'CSV saved. It opens in Excel, Google Sheets or Numbers.'):r==='declined'?'Download cancelled.':'Couldn’t download here. Open the app in a normal browser tab and try again.';render()});return}
    case 'p-del':remove('players',b.dataset.id);S.confirm=null;S.renaming=null;S.rnDraft=null;S.popen=null;break;
    case 'host-clear':s.hostPid=null;s.hostName='';save('sessions',s,0);break;
    case 'me-rebuy':s.buyIn=num(s.buyIn)+num(b.dataset.amt);save('sessions',s);break;
    case 'me-bust':s.cashOut=0;save('sessions',s);break;
    case 'rebuy':s.entries[i].buyIn=num(s.entries[i].buyIn)+num(b.dataset.amt);save('sessions',s);break;
    case 'bust':s.entries[i].cashOut=0;save('sessions',s);break;
    case 'rm':s.entries.splice(i,1);save('sessions',s);break;
    case 'game-save':{
      const inp=$('#ng-name'),name=(inp?.value||'').replace(/\s+/g,' ').trim(),err=$('#ng-err');
      if(!name){if(err)err.textContent='Enter a game name.';return}
      let L=gamesList().slice(),hit=L.find(g=>g.toLowerCase()===name.toLowerCase());
      if(!hit){L.push(name);hit=name;S.games={id:'games',list:L};save('config',S.games,0)}
      setGame(S.addingGame,hit);S.addingGame=null;break}
    case 'game-cancel':S.addingGame=null;break;
    case 'end-start':S.ending=true;break;
    case 'end-cancel':S.ending=false;break;
    case 'end':{
      let t=fromLocalInput($('#f-end').value)||Date.now();
      /* the box only shows minutes, so a session shorter than a minute can read as ending before it started: end it now instead */
      if(t<=s.startedAt&&Math.floor(t/6e4)===Math.floor(s.startedAt/6e4))t=Math.max(Date.now(),s.startedAt+1000);
      if(t<=s.startedAt){S.msg='End time has to be after the start time.';break}
      s.status='closed';s.endedAt=t;save('sessions',s,0);S.ending=false;if((S.role==='play')!==isPlay(s))setRole(isPlay(s)?'play':'host');location.hash='#stats';afterSessionSaved();break}
    case 'ask':if(S.renaming&&$('#rn-name'))S.rnDraft=$('#rn-name').value;S.confirm=b.dataset.k;break;
    case 'discard':remove('sessions',s.id);S.ending=false;S.confirm=null;break;
    case 'del':remove('sessions',s.id);S.editing=null;S.confirm=null;break;
    case 'open':S.editing=b.dataset.id;window.scrollTo(0,0);break;
    case 'back':S.editing=null;if(cloud.on()&&cloud.signedIn)cloud.soon(100);break;
    case 'range':S.range=b.dataset.k;break;
    case 'persp':S.persp=b.dataset.k;break;
    default:return;
  }
  render();
});
document.addEventListener('change',ev=>{
  const el=ev.target;
  if((el.dataset.act==='gf-from'||el.dataset.act==='gf-to')&&S.fd){gfDateChange(el);return}
  if(el.id==='pf-file'&&el.files&&el.files[0]){const ctx=el.dataset.ctx,f=el.files[0];
    photoToData(f).then(d=>{const t=ctx==='gate'?S.gate?.p:S.acct?.p;if(!t)return;t.display_name=$('#pf-name')?.value??t.display_name;t.avatar=d;
      if(ctx==='gate')renderGate();else{S.acct.name=$('#acct-name')?.value??S.acct.name;S.acct.pick=false;S.acct.dirty=true;S.acct.saved=false;renderAcct()}})
    .catch(()=>{S.msg='That photo couldn’t be opened. Try a different one.';render()});return}
  if(el.id==='bk-file'&&el.files&&el.files[0]){const f=el.files[0];S.expMenu=false;f.text().then(t=>{S.bkMsg=importBackup(t);render()});return}
  if(el.dataset.gamesel){
    const ctx=el.dataset.gamesel;
    if(ctx==='start')S.draft={loc:$('#f-loc').value,start:$('#f-start').value,game:el.value==='__add'?(S.draft?.game||''):el.value};
    if(el.value==='__add'){S.addingGame=ctx;render();setTimeout(()=>$('#ng-name')?.focus(),0);return}
    if(ctx!=='start'){const s=S.sessions[ctx];if(s){s.game=el.value;save('sessions',s)}}
    S.addingGame=null;return}
  if(el.dataset.meta){
    const s=curSession(el); if(!s)return; const k=el.dataset.meta;
    if(k==='startedAt'||k==='endedAt'){const t=fromLocalInput(el.value);if(!t)return;
      if((k==='startedAt'&&s.endedAt&&t>=s.endedAt)||(k==='endedAt'&&t<=s.startedAt)){S.msg='End time has to be after the start time.';render();return}
      s[k]=t}
    else s[k]=el.value;
    save('sessions',s);tick();
  }
});
document.addEventListener('submit',ev=>{if(ev.target.closest('.g-form'))ev.preventDefault()});
document.addEventListener('input',ev=>{
  if((ev.target.id==='pf-name'||ev.target.id==='acct-name')&&S.acct&&S.acct.step==='account'){const a=S.acct;a.dirty=true;a.err='';
    if(a.saved){a.saved=false;const bt=document.querySelector('[data-act=ac-save]');if(bt){bt.disabled=false;bt.classList.remove('saved');bt.textContent='Save changes'}}return}
  const el=ev.target;
  if(el.id==='add-name'||el.id==='add-amt'){const e=$('#add-err');if(e)e.textContent='';if(el.id==='add-name'){S.dropIx=0;openDrop()}return}
  if(el.id==='h-q'){S.hq=el.value;const l=$('#hist-list');if(l)l.innerHTML=histList();return}
  if(el.id==='rn-name'){const e=$('#rn-err');if(e)e.textContent='';return}
  if(el.dataset.pf){
    const s=curSession(el); if(!s)return;
    if(el.dataset.pf==='cashOut')s.cashOut=el.value.trim()===''?null:amt(el.value); else s.buyIn=amt(el.value);
    save('sessions',s);refreshNumbers();if(S.ending)softRender();return}
  if(el.dataset.f){
    const s=curSession(el); if(!s)return; const e=s.entries[+el.dataset.i];
    if(el.dataset.f==='cashOut')e.cashOut=el.value.trim()===''?null:amt(el.value);
    else e.buyIn=amt(el.value);
    save('sessions',s);refreshNumbers();if(S.ending)softRender();
  }
  if(el.dataset.meta==='location'){const s=curSession(el);if(s){s.location=el.value;save('sessions',s)}}
});
document.addEventListener('keydown',ev=>{
  if(ev.target.id==='add-name'&&dropKey(ev))return;
  if(ev.target.id==='rn-name'){if(ev.key==='Enter'){ev.preventDefault();$('[data-act=p-rename]')?.click()}else if(ev.key==='Escape'){$('[data-act=p-cancel]')?.click()}return}
if(ev.key==='Enter'&&ev.target.id==='ng-name'){ev.preventDefault();$('[data-act=game-save]')?.click();return}if(ev.key==='Enter'&&(ev.target.id==='add-name'||ev.target.id==='add-amt')){ev.preventDefault();$('[data-act=add]')?.click()}});
window.addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>6),{passive:true});
window.addEventListener('hashchange',()=>{
  if(launching){try{history.replaceState(null,'','#session')}catch(e){}return} /* back gesture during a launch: stay on Home */
  S.confirm=null;S.roleMenu=false;S.bd=null;S.bdSheet=false;renderBdSheet();S.anim=true;render();window.scrollTo(0,0)});
