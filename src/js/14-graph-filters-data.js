function GF0(){return {range:'all',from:'',to:'',games:[],locs:[],days:[],sizes:[],roles:[],player:'all',persp:'house'}}
const GRANGES=[['all','All time'],['ytd','This year'],['1y','1 year'],['6m','6 months'],['3m','3 months'],['1m','1 month']];
function gfRange(f){
  const now=Date.now(),day=864e5;
  if(f.range==='custom'){const a=f.from?new Date(f.from+'T00:00').getTime():-Infinity,b=f.to?new Date(f.to+'T23:59:59').getTime():Infinity;return [a,b]}
  const cut={ytd:new Date(new Date().getFullYear(),0,1).getTime(),'1y':now-365*day,'6m':now-182*day,'3m':now-91*day,'1m':now-30*day}[f.range];
  return [cut??-Infinity,Infinity];
}
function gfList(f){
  const [a,b]=gfRange(f);
  return closedSessions().filter(s=>s.startedAt>=a&&s.startedAt<=b
    &&(!f.games.length||f.games.includes(s.game||''))
    &&(!f.locs.length||f.locs.includes((s.location||'').trim()))
    &&(!f.days.length||f.days.includes(new Date(s.startedAt).getDay()))
    &&(!f.sizes.length||(!isPlay(s)&&f.sizes.includes((s.entries||[]).length)))
    &&(!(f.roles||[]).length||f.roles.includes(isPlay(s)?'play':'host'))
    &&(f.player==='all'||pEntries(s).some(e=>e.pid===f.player&&pNet(e)!==null)));
}
function gfOptions(){
  const all=closedSessions(), uniq=a=>[...new Set(a)];
  const pl={};all.forEach(s=>pEntries(s).forEach(e=>{if(!pl[e.pid])pl[e.pid]=pn(e)}));
  return {games:uniq(all.map(s=>s.game||'')).filter(Boolean).sort(),locs:uniq(all.map(s=>(s.location||'').trim())).filter(Boolean).sort((a,b)=>a.localeCompare(b)),
    roles:uniq(all.map(s=>isPlay(s)?'play':'host')),sizes:uniq(all.filter(s=>!isPlay(s)).map(s=>(s.entries||[]).length)).filter(n=>n>0).sort((a,b)=>a-b),players:Object.entries(pl).map(([id,name])=>({id,name:S.players[id]?.name||name})).sort((a,b)=>a.name.localeCompare(b.name))};
}
function gfChips(f,noPersp){
  const out=[], nm=id=>S.players[id]?.name||'Player';
  if(f.range!=='all')out.push(['range',f.range==='custom'?`${f.from?dfmt(new Date(f.from+'T12:00').getTime()):'Start'} – ${f.to?dfmt(new Date(f.to+'T12:00').getTime()):'Now'}`:GRANGES.find(x=>x[0]===f.range)[1]]);
  if(f.player!=='all')out.push(['player',nm(f.player)+(!noPersp&&f.persp==='player'?' · their view':'')]);
  if(f.games.length)out.push(['games',f.games.map(g=>g==="Ultimate Texas Hold'em"?'UTH':g).join(', ')]);
  if(f.locs.length)out.push(['locs',f.locs.join(', ')]);
  if(f.days.length)out.push(['days',f.days.slice().sort().map(d=>DAYS[d]).join(', ')]);
  if(f.sizes.length)out.push(['sizes',f.sizes.slice().sort((a,b)=>a-b).join(', ')+' players']);
  return out;
}
function series(){
  const f=S.gf, list=gfList(f);
  if(f.player==='all')return list.map(s=>({s,v:houseNet(s)}));
  return list.map(s=>{const e=pEntries(s).find(x=>x.pid===f.player);if(!e||pNet(e)===null)return null;const n=pNet(e);return {s,v:f.persp==='house'?-n:n}}).filter(Boolean);
}
const DAYS=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], DAYN=['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];
const nights=n=>n+' night'+(n===1?'':'s');
/* iOS fills an empty date box with today the moment its picker opens: ignore that, keep only real picks, save when the picker closes */
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function gfDateFocus(el){el._wasEmpty=!el.defaultValue;el._t=Date.now();el._picked=false}
function gfDateChange(el){
  if(el._t===undefined)gfDateFocus(el);
  const auto=el._wasEmpty&&!el._picked&&el.value===todayISO()&&Date.now()-el._t<1200;
  if(!auto)el._picked=true;
  if(!('ontouchstart' in window))gfDateCommit(el);
}
function gfDateCommit(el){
  if(!S.fd)return;
  const k=el.dataset.act==='gf-from'?'from':'to';
  const v=el.value;if(!v)return;
  const E=gfEff(S.fd);if(v===E[k])return;
  S.fd.from=E.from;S.fd.to=E.to;S.fd[k]=v;
  if(S.fd.from>S.fd.to){if(k==='from')S.fd.to=v;else S.fd.from=v}
  if(S.fd.from===E.B.a)S.fd.from='';if(S.fd.to===E.B.b)S.fd.to='';
  S.fd.range=(S.fd.from||S.fd.to)?'custom':'all';renderSheet();
}
document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if((e.target.id==='acct-name'||e.target.id==='pf-name')&&S.acct&&S.acct.step==='account'){e.preventDefault();acctSaveAll()}});
document.addEventListener('focusin',e=>{const el=e.target;if(el.matches&&el.matches('[data-act=gf-from],[data-act=gf-to]'))gfDateFocus(el)});
document.addEventListener('focusout',e=>{const el=e.target;if(el.matches&&el.matches('[data-act=gf-from],[data-act=gf-to]')){if(!el._picked&&el._wasEmpty)el.value='';gfDateCommit(el)}});

