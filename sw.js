/* Lets the app open with no internet: keeps a copy of the page, pictures, fonts and the graph code on the phone.
   The page itself always comes from the internet when there is one, so updates arrive as usual; the saved copy is the fallback.
   The admin app, sign-in and syncing are never saved or touched. Raise the number in C only to throw every saved copy away. */
const C='lunaliti-3',CORE=['./','manifest.webmanifest','icon-chip-180.png','icon-chip-192.png','icon-chip-tab.png','lib/chart-4.4.1.umd.js',
  'fonts/orbitron-latin-wght-normal.woff2','fonts/space-grotesk-latin-wght-normal.woff2','fonts/space-grotesk-latin-ext-wght-normal.woff2','fonts/numbers-500.woff2','fonts/numbers-700.woff2',
  'img/moon.webp','img/milky-way.webp','img/station.webp'];
const ROOT=new URL('./',self.location.href);
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(new URL(u,ROOT),{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^lunalit[yi]-/.test(x)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname))return;
  const path=u.pathname.slice(ROOT.pathname.length);
  if(path.startsWith('admin')||u.searchParams.has('_'))return; /* the admin app, and the app's own check for a newer version */
  if(r.mode==='navigate'){if(path===''||path==='index.html')e.respondWith(page(e));return}
  if(CORE.includes(path))e.respondWith(asset(e,path))});
/* the page: the internet first, the saved copy if there's none or it takes more than 3 seconds */
async function page(e){
  const c=await caches.open(C),home=new URL('./',ROOT).href;
  const net=fetch(e.request).then(async r=>{if(r.ok&&!r.redirected)await c.put(home,r.clone());return r});
  e.waitUntil(net.catch(()=>{}));
  const saved=await c.match(home);if(!saved)return net;
  return Promise.race([net.then(r=>r.ok?r:saved,()=>saved),new Promise(ok=>setTimeout(()=>ok(saved),3000))])}
/* pictures, fonts and code: the saved copy straight away, refreshed in the background for next time */
async function asset(e,path){
  const c=await caches.open(C),key=new URL(path,ROOT).href,saved=await c.match(key);
  const net=fetch(new Request(key,{cache:'no-cache'})).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
  if(!saved)return net;
  e.waitUntil(net.catch(()=>{}));return saved}
