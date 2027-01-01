#!/usr/bin/env node
/* Packs the public site into dist/: the app and the admin page, without the source, tests or notes.
   Cloudflare runs this on every push; wrangler.jsonc holds the settings (npx wrangler deploy).
   A new top-level file or folder the app needs must be added to PUBLIC; tools/links.js fails if one is missing. */
const fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),OUT=path.join(R,'dist');
const PUBLIC=['index.html','manifest.webmanifest','sw.js','icon-chip-180.png','icon-chip-192.png','icon-chip-512.png','icon-chip-tab.png','fonts','img','lib','legal','admin','ig'];
/* the page and the offline helper are always checked for a newer version; nothing can put the site inside a frame; the admin page and the Instagram pictures (ig/, only there so Instagram can fetch them) stay out of search */
const HEADERS=`/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
/sw.js
  Cache-Control: no-cache
/admin/*
  X-Robots-Tag: noindex
  Cache-Control: no-cache
/ig/*
  X-Robots-Tag: noindex
`;
const MISSING='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;text-align:center;background:#08090a;color:#e9f0f8;font:17px system-ui,sans-serif}a{color:#cfe6ff}</style><p>There’s nothing at this address.<p><a href="/">Open Lunaliti</a></html>\n';
module.exports={PUBLIC};
if(require.main===module){
  fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT);
  for(const f of PUBLIC)fs.cpSync(path.join(R,f),path.join(OUT,f),{recursive:true});
  fs.writeFileSync(path.join(OUT,'_headers'),HEADERS);fs.writeFileSync(path.join(OUT,'404.html'),MISSING);
  console.log('packed dist/: '+fs.readdirSync(OUT).join(', '));
}
