#!/usr/bin/env node
/* Builds index.html from src/. Edit the files in src/, never index.html itself.
   CSS files and JS files are joined in name order (01-, 02-, ...), so order matters:
   later CSS wins ties, and JS runs top to bottom as one script. */
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),SRC=path.join(ROOT,'src');
const join=dir=>fs.readdirSync(path.join(SRC,dir)).filter(f=>/^\d\d-[\w-]+\.(css|js)$/.test(f)).sort().map(f=>{
  const t=fs.readFileSync(path.join(SRC,dir,f),'utf8');if(!t.endsWith('\n'))throw new Error(`${dir}/${f} must end with a newline`);return t}).join('');
function build(){const shell=fs.readFileSync(path.join(SRC,'shell.html'),'utf8');
  if(shell.split('@@CSS@@').length!==2||shell.split('@@JS@@').length!==2)throw new Error('shell.html needs exactly one @@CSS@@ and one @@JS@@ line');
  return shell.replace('@@CSS@@\n',()=>join('css')).replace('@@JS@@\n',()=>join('js'))}
module.exports={build};
if(require.main===module){const out=build(),dest=path.join(ROOT,'index.html');
  if(process.argv.includes('--check')){const cur=fs.readFileSync(dest,'utf8');
    if(cur!==out){console.error('index.html is out of date with src/. Run: node tools/build.js');process.exit(1)}console.log('index.html matches src/');}
  else{fs.writeFileSync(dest,out);console.log('built index.html ('+out.length+' chars)')}}
