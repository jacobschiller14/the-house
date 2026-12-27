const fs=require('fs');const M=require('path').join(__dirname,'..','node_modules','@fontsource')+'/';
const map={'Inter':'inter','Inter Tight':'inter-tight','Space Grotesk':'space-grotesk','Sora':'sora','Outfit':'outfit','Orbitron':'orbitron','DM Serif Display':'dm-serif-display','DM Sans':'dm-sans','Syne':'syne','Manrope':'manrope','JetBrains Mono':'jetbrains-mono'};
const cache={};
module.exports=async(r)=>{const u=decodeURIComponent(r.request().url());
  if(/\.woff2$/.test(u)&&u.includes('/__font/')){const f=u.split('/__font/')[1];return r.fulfill({contentType:'font/woff2',body:fs.readFileSync(M+f)})}
  if(!/fonts\.googleapis\.com\/css2/.test(u))return r.abort();
  const fam=(u.match(/family=([^:&]+)/g)||[]).map(x=>x.slice(7).replace(/\+/g,' '));let css='';
  for(const f of fam){if(!map[f])continue;const d=map[f]+'/files/';for(const file of fs.readdirSync(M+d).filter(x=>/-latin-(\d+)-normal\.woff2$/.test(x))){const w=file.match(/-(\d+)-normal/)[1];css+=`@font-face{font-family:'${f}';font-weight:${w};font-display:block;src:url(https://fonts.gstatic.com/__font/${d}${file}) format('woff2')}`}}
  r.fulfill({contentType:'text/css',body:css})};
