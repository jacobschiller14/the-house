#!/usr/bin/env node
/* Makes legal/*.html (privacy, terms, refunds) from src/legal/*.md. Edit the .md files, change UPDATED, then run: node tools/legal.js
   tools/links.js fails if the pages don't match. */
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..');
const UPDATED='December 29, 2026';
const PAGES={privacy:'Privacy',terms:'Terms',refunds:'Refunds'};
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const inl=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[(.+?)\]\(([\w.]+)\)/g,'<a href="$2">$1</a>').replace(/[\w.]+@[\w.]+\w/g,'<a href="mailto:$&">$&</a>');
function body(md){return md.trim().split(/\n\n+/).map(b=>{
  if(b.startsWith('# '))return `<h1>${inl(b.slice(2))}</h1>\n<p class="date">Last updated ${UPDATED}</p>`;
  if(b.startsWith('## '))return `<h2>${inl(b.slice(3))}</h2>`;
  if(b.startsWith('- '))return '<ul>\n'+b.split('\n').map(l=>`<li>${inl(l.slice(2))}</li>`).join('\n')+'\n</ul>';
  if(b.startsWith('|')){const r=b.split('\n').map(l=>l.split('|').slice(1,-1).map(c=>inl(c.trim())));
    return '<table>\n<tr>'+r[0].map(c=>`<th>${c}</th>`).join('')+'</tr>\n'+r.slice(1).map(x=>'<tr>'+x.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('\n')+'\n</table>'}
  return `<p>${inl(b)}</p>`}).join('\n')}
function page(n){const md=fs.readFileSync(path.join(R,'src/legal',n+'.md'),'utf8'),title=md.match(/^# (.+)/)[1];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#08090a">
<title>${title} · Lunaliti</title>
<link rel="icon" href="../eclipse-192.png">
<link rel="stylesheet" href="legal.css">
</head>
<body>
<header><a class="back" href="../">‹ Lunaliti</a></header>
<main>
${body(md)}
</main>
<footer>${Object.entries(PAGES).map(([k,v])=>k===n?`<span aria-current="page">${v}</span>`:`<a href="${k}.html">${v}</a>`).join('')}</footer>
</body>
</html>
`}
module.exports={PAGES,page};
if(require.main===module)for(const n in PAGES){fs.writeFileSync(path.join(R,'legal',n+'.html'),page(n));console.log('made legal/'+n+'.html')}
