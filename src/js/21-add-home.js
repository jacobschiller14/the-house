/* ---------- Add to Home Screen: shown to signed-in people every time Lunaliti is opened in a phone's browser, and after every sign-in there.
   Never in the Home Screen app, on computers, at the old addresses, or when the app reloads itself ---------- */
const UA=navigator.userAgent, IS_ANDROID=/Android/.test(UA);
/* browsers inside other apps (Instagram and so on) can't add to the Home Screen. On iPhone they also leave "Safari/" out of their name */
const IN_APP=/Instagram|FBAN|FBAV|FB_IAB|Snapchat|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Twitter|Pinterest|Line\//i.test(UA)||(IS_ANDROID&&/; wv\)/.test(UA))||(IS_IOS&&!/Safari\//.test(UA));
const isHomeApp=()=>navigator.standalone===true||['standalone','fullscreen','minimal-ui'].some(m=>matchMedia(`(display-mode: ${m})`).matches);
/* Chrome on Android can open its own Add window for us */
let addPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{if(!IS_ANDROID)return;e.preventDefault();addPrompt=e;if(S.gate?.step==='a2h')renderGate()});
window.addEventListener('appinstalled',()=>{addPrompt=null;if(S.gate?.step==='a2h'){S.gate.added=true;renderGate()}});
const a2hGate=()=>(IS_IOS||IS_ANDROID)&&!isHomeApp()&&!atOldAddress()?{step:'a2h'}:null;
/* on opening. The app reloading itself for an update, or coming back from the payment page, isn't opening it */
function a2hOpen(){let skip=false;try{skip=!!sessionStorage.getItem('lonestar.a2hskip');sessionStorage.removeItem('lonestar.a2hskip')}catch(e){}
  return skip||/[?&]billing=/.test(location.search)?null:a2hGate()}
function a2hClose(){S.a2hDone=true;S.gate=null;renderGate();render()}
async function a2hAdd(){const p=addPrompt;if(!p)return;addPrompt=null;try{await p.prompt();await p.userChoice}catch(e){}if(S.gate?.step==='a2h')renderGate()}
const A2_SHARE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M8 10.5H6.5A1.5 1.5 0 0 0 5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>',
  A2_PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  A2_TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  A2_OUT='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
  a2dots=up=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="a2-dots">${[6,12,18].map(v=>up?`<circle cx="12" cy="${v}" r="1.4"/>`:`<circle cx="${v}" cy="12" r="1.4"/>`).join('')}</svg>`;
function a2hHTML(g){
  const row=([ic,t,s])=>`<li>${ic}<span><b>${t}</b>${s?`<small>${s}</small>`:''}</span></li>`;
  const steps=IN_APP?[[a2dots(IS_ANDROID),'Tap the three dots','In a corner of this screen'],[A2_OUT,`Tap Open in ${IS_IOS?'Safari':'Chrome'}`,'It may say “Open in external browser”'],[A2_PLUS,'Sign in there','We’ll show you how to add it']]
    :IS_IOS?[[A2_SHARE,'Tap Share','Don’t see it? Tap the three dots first'],[A2_PLUS,'Tap Add to Home Screen','Scroll down the list to find it'],[A2_TICK,'Tap Add','Lunaliti is now on your Home Screen']]
    :[[a2dots(true),'Tap the browser’s menu','Usually three dots in a corner'],[A2_PLUS,'Tap Add to Home screen','It may say “Install” or “Add page to”'],[A2_TICK,'Confirm','Lunaliti is now on your Home Screen']];
  const head=(h,p)=>`<img class="a2-ic" src="icon-chip-180.png" alt="" width="76" height="76"><h2>${h}</h2><p class="g-tag">${p}</p>`;
  if(g.added)return head('Lunaliti is on your Home Screen','Open it from there next time.')+'<button class="gf-go" data-act="g-a2h-no">Continue here</button>';
  return head(IN_APP?`Open Lunaliti in ${IS_IOS?'Safari':'Chrome'}`:'Add Lunaliti to your Home Screen',IN_APP?'Then you can add it to your Home Screen and open it like an app.':'It opens full screen, like an app.')
    +(addPrompt&&!IN_APP?'<button class="gf-go" data-act="g-a2h-add">Add to Home Screen</button>':`<ol class="a2-steps">${steps.map(row).join('')}</ol>`)
    +(IN_APP?'':`<p class="g-fine a2-fine">Already added it? Open Lunaliti from its icon.${IS_IOS?' You’ll sign in once more the first time.':''}</p>`)
    +'<button class="tlink g-alt" data-act="g-a2h-no">Not now</button>'}
