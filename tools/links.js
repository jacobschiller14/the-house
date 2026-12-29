/* Checks that every local file the app points to exists: links and scripts in index.html,
   and the icons in manifest.webmanifest (which must be real PNGs of the size they claim). */
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');let bad=0;
const E=m=>{console.log('  ✗ '+m);bad++};
const html=fs.readFileSync(path.join(R,'index.html'),'utf8');
for(const m of html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)="([^"]+)"/g)){
  const u=m[1];if(/^(https?:|data:|#|\/\/)/.test(u))continue;const f=u.split(/[?#]/)[0];
  if(!fs.existsSync(path.join(R,f)))E(`index.html points to ${f}, which is missing`)}
for(const m of html.matchAll(/url\((['"]?)([^'")]+)\1\)/g)){const u=m[2];if(/^(https?:|data:|#)/.test(u)||u.includes("${"))continue;
  if(!fs.existsSync(path.join(R,u.split(/[?#]/)[0])))E(`index.html CSS uses ${u}, which is missing`)}
/* every file sw.js saves for offline use has to exist, or it saves nothing at all; and every file the page uses should be on its list */
{const sw=fs.readFileSync(path.join(R,'sw.js'),'utf8'),L=[...sw.match(/CORE=\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 for(const f of L)if(f!=='./'&&!fs.existsSync(path.join(R,f)))E(`sw.js saves ${f}, which is missing`);
 const used=new Set([...html.matchAll(/url\((?!data:|https?:|#)([\w./-]+)\)/g)].map(m=>m[1]));for(const m of html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|woff2|png))"/g))used.add(m[1]);
 for(const f of used)if(!L.includes(f))E(`${f} is not in sw.js, so it won't show offline`)}
/* and Cloudflare only publishes what tools/site.js lists */
{const {PUBLIC}=require('./site.js'),sw=fs.readFileSync(path.join(R,'sw.js'),'utf8');
 for(const f of PUBLIC)if(!fs.existsSync(path.join(R,f)))E(`tools/site.js lists ${f}, which is missing`);
 const need=new Set(['index.html','sw.js','manifest.webmanifest','admin','legal']);for(const m of sw.match(/CORE=\[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g))if(m[1]!=='./')need.add(m[1].split('/')[0]);
 for(const m of html.matchAll(/<(?:link|script|img)\b[^>]*?\b(?:href|src)="(?!https?:|data:|#)([^"?#]+)/g))need.add(m[1].split('/')[0]);
 try{for(const i of JSON.parse(fs.readFileSync(path.join(R,'manifest.webmanifest'),'utf8')).icons)need.add(i.src.split('/')[0])}catch(e){}
 for(const f of need)if(!PUBLIC.includes(f))E(`${f} is not in tools/site.js, so it wouldn't be published`)}
/* the privacy, terms and refunds pages match their text, and the app's links to them work */
{const {PAGES,page}=require('./legal.js');for(const n in PAGES){const f=path.join(R,'legal',n+'.html');
  if(!fs.existsSync(f)||fs.readFileSync(f,'utf8')!==page(n))E(`legal/${n}.html is out of date. Run: node tools/legal.js`)}
 if(!fs.existsSync(path.join(R,'legal/legal.css')))E('legal/legal.css is missing');
 for(const m of html.matchAll(/href="(legal\/[\w.]+)"/g))if(!fs.existsSync(path.join(R,m[1])))E(`the app links to ${m[1]}, which is missing`)}
let man;try{man=JSON.parse(fs.readFileSync(path.join(R,'manifest.webmanifest'),'utf8'))}catch(e){E('manifest.webmanifest is not valid JSON: '+e.message)}
if(man)for(const ic of man.icons||[]){const p=path.join(R,ic.src);
  if(!fs.existsSync(p)){E(`manifest icon ${ic.src} is missing`);continue}
  const b=fs.readFileSync(p);if(b.readUInt32BE(0)!==0x89504e47){E(`${ic.src} is not a PNG`);continue}
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20);if(ic.sizes&&ic.sizes!==`${w}x${h}`)E(`${ic.src} is ${w}x${h} but the manifest says ${ic.sizes}`)}
console.log(bad?`links: ${bad} problem(s)`:'links: ok');process.exit(bad?1:0);
