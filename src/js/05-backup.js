/* backup */
function backupObj(){return {app:'the-house',v:1,exportedAt:new Date().toISOString(),players:Object.values(S.players),sessions:Object.values(S.sessions),games:gamesList(),payouts:Object.values(S.payouts||{})}}
function csvText(){
  const q=v=>{v=String(v??'');return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const rows=[['date','start','end','hours','game','location','status','role','host','player','buy_in','cash_out','player_net','your_net']];
  Object.values(S.sessions).sort((a,b)=>a.startedAt-b.startedAt).forEach(s=>{
    const base=[new Date(s.startedAt).toISOString().slice(0,10),new Date(s.startedAt).toISOString(),s.endedAt?new Date(s.endedAt).toISOString():'',s.endedAt?((s.endedAt-s.startedAt)/36e5).toFixed(2):'',s.game||'',s.location||'',s.status];
    if(isPlay(s)){const done=!(s.cashOut===null||s.cashOut===undefined||s.cashOut==='');rows.push([...base,'playing',s.hostPid?(S.players[s.hostPid]?.name||s.hostName||''):'','You',num(s.buyIn),s.cashOut??'',done?myNet(s):'',done?myNet(s):'']);return}
    (s.entries||[]).forEach(e=>{const n=pNet(e);rows.push([...base,'hosting','You',pn(e),num(e.buyIn),e.cashOut??'',n??'',n===null?'':-n])})});
  return rows.map(r=>r.map(q).join(',')).join('\n');
}
async function download(name,text,type){
  if(window.claude){try{const dl=await claude.use('downloads');if(dl){await dl.save({filename:name,data:text});return 'saved'}}catch(e){return e&&e.code==='declined'?'declined':'failed'}}
  try{const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return 'saved'}catch(e){return 'failed'}
}
function importBackup(text){
  let d;try{d=JSON.parse(text)}catch(e){return 'That file isn’t a backup from this app.'}
  if(!d||d.app!=='the-house'||!Array.isArray(d.sessions)||!Array.isArray(d.players))return 'That file isn’t a backup from this app.';
  let np=0,ns=0;
  d.players.forEach(p=>{if(p&&p.id&&p.name){S.players[p.id]=p;save('players',p,0);np++}});
  d.sessions.forEach(s=>{if(s&&s.id&&s.startedAt){S.sessions[s.id]=s;save('sessions',s,0);ns++}});
  if(Array.isArray(d.games)&&d.games.length){const L=gamesList().slice();d.games.forEach(g=>{if(typeof g==='string'&&!L.some(x=>x.toLowerCase()===g.toLowerCase()))L.push(g)});S.games={id:'games',list:L};save('config',S.games,0)}
  /* not in backups made before 2027 */
  if(Array.isArray(d.payouts))d.payouts.forEach(p=>{if(p&&typeof p.id==='string'&&/^g_/.test(p.id)&&p.id===payKey(p.game)){S.payouts[p.id]=p;save('payouts',p,0)}});
  return `Imported ${ns} session${ns===1?'':'s'} and ${np} player${np===1?'':'s'}.`;
}
