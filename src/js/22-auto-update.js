/* auto-update: on open (and when the app comes back to the screen), check for a newer published version and load it */
const BUILD='2027-01-02e';
async function checkUpdate(){
  if(window.claude||!/^https?:$/.test(location.protocol))return;
  try{
    const r=await fetch(location.pathname+'?_='+Date.now(),{cache:'no-store'}); if(!r.ok)return;
    const m=(await r.text()).match(/const BUILD='([^']+)'/); if(!m||m[1]===BUILD)return;
    try{if(sessionStorage.getItem('house.tried')===m[1])return;sessionStorage.setItem('house.tried',m[1])}catch(e){}
    const a=document.activeElement;
    if(a&&/INPUT|SELECT/.test(a.tagName)){S.update=m[1];render();return}
    loadUpdate(m[1]);
  }catch(e){}
}
function loadUpdate(v){if(S.a2hDone)try{sessionStorage.setItem('lonestar.a2hskip','1')}catch(e){}Object.keys(pending).forEach(k=>{clearTimeout(timers[k]);flush(k)});location.replace(location.pathname+'?v='+encodeURIComponent(v)+location.hash)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
/* keeps a copy of the app on the phone so it opens with no internet (sw.js). Not in Claude's preview, and off in tests unless they ask */
if(!window.claude&&'serviceWorker' in navigator&&(location.protocol==='https:'||window.LONESTAR_SW))
  window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
S.anim=true;init();endSplash();checkUpdate();moveHome();
