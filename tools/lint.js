#!/usr/bin/env node
/* Static checks that catch the mistakes that break one part of the app while editing another.
   Exit code 1 on any error. Warnings are printed but don't fail. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..'),SRC=path.join(ROOT,'src');
const {build}=require('./build.js');
const files=dir=>fs.readdirSync(path.join(SRC,dir)).filter(f=>/\.(css|js)$/.test(f)).sort().map(f=>({f:`${dir}/${f}`,t:fs.readFileSync(path.join(SRC,dir,f),'utf8')}));
const JS=files('js'),CSS=files('css'),SHELL=fs.readFileSync(path.join(SRC,'shell.html'),'utf8');
const errors=[],warns=[];const E=m=>errors.push(m),W=m=>warns.push(m);
const lineOf=(t,i)=>t.slice(0,i).split('\n').length;
const ALLJS=JS.map(x=>x.t).join(''),ALL=ALLJS+SHELL;

/* 1. the joined script must parse */
try{new vm.Script(ALLJS,{filename:'app.js'})}catch(e){E('JavaScript does not parse: '+e.message)}

/* 2. a name declared twice at the top level: a second function silently replaces the first */
const decl={};
for(const {f,t} of JS){const re=/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm;let m;
  while((m=re.exec(t))){const n=m[1]||m[2];(decl[n]=decl[n]||[]).push(`${f}:${lineOf(t,m.index)}`)}}
for(const [n,w] of Object.entries(decl))if(w.length>1)E(`"${n}" is declared ${w.length} times: ${w.join(', ')}`);

/* 2b. top-level names nothing uses (left-over code that can mislead the next edit) */
for(const [n,w] of Object.entries(decl)){const uses=(ALL.match(new RegExp(`(^|[^\\w$.])${n.replace(/\$/g,'\\$')}(?![\\w$])`,'g'))||[]).length;if(uses<2)W(`"${n}" (${w[0]}) is never used`)}

/* 3. every button's data-act has a handler, and every handler has a button */
const acts=new Set();for(const m of ALL.matchAll(/data-act="([a-z0-9][\w-]*)"/g))acts.add(m[1]);
const handled=new Set();
for(const m of ALLJS.matchAll(/case\s+'([\w-]+)'\s*:/g))handled.add(m[1]);
for(const m of ALLJS.matchAll(/act\s*===\s*'([\w-]+)'/g))handled.add(m[1]);
const prefixes=[...ALLJS.matchAll(/\/\^([\w-]+)\/\.test\(act\)/g)].map(m=>m[1]);
for(const a of acts)if(!handled.has(a)&&!prefixes.some(p=>a.startsWith(p)&&handled.has(a)))E(`button data-act="${a}" has no handler (no case '${a}' or act==='${a}')`);
for(const a of handled)if(!acts.has(a)&&!ALL.includes(`data-act=${a}`)&&!ALL.includes(`'${a}'`.repeat(1)+'?')){
  const dyn=new RegExp(`['"\`]${a}['"\`]`);const uses=(ALLJS.match(new RegExp(`['"\`]${a}['"\`]`,'g'))||[]).length;if(uses<2)W(`handler '${a}' has no button that uses it`)}

/* 4. a CSS class given its own base rule (".name{...}" on its own, outside @media) in two different files:
   the later one quietly restyles the other screen (this is how the planets broke the player cards) */
const base={};
for(const {f,t} of CSS){const body=t.replace(/\/\*[\s\S]*?\*\//g,'');let depth=0,sel='';
  for(const ch of body){if(ch==='{'){const s=sel.trim();if(depth===0){const k=s.match(/^\.([\w-]+)$/);if(k)(base[k[1]]=base[k[1]]||new Set()).add(f)}depth++;sel=''}
    else if(ch==='}'){depth=Math.max(0,depth-1);sel=''}else if(ch===';'&&depth===0)sel='';else sel+=ch}}
for(const [c,fs_] of Object.entries(base))if(fs_.size>1)E(`CSS class .${c} has its own base rule in ${[...fs_].join(' and ')}: keep one rule per class, or rename one`);

/* 4b. CSS classes no markup uses (warning: leftovers from removed screens) */
{const used=new Set();for(const m of ALL.matchAll(/[\w-]+/g))used.add(m[0]);const seen=new Set();
 for(const {f,t} of CSS)for(const m of t.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/\.([a-zA-Z][\w-]*)/g)){const c=m[1];if(seen.has(c))continue;seen.add(c);if(!used.has(c)&&!/^\d/.test(c))W(`CSS class .${c} (${f}) is not used by any markup`)}}

/* 5. ids the code looks up must exist in some markup */
const ids=new Set();for(const m of ALL.matchAll(/\bid="([\w-]+)"/g))ids.add(m[1]);for(const m of ALLJS.matchAll(/\.id\s*=\s*'([\w-]+)'/g))ids.add(m[1]);
const idPre=[...ALL.matchAll(/\bid="([\w-]*)\$\{/g)].map(m=>m[1]);
const looked=new Set();for(const m of ALLJS.matchAll(/(?:\$|querySelector(?:All)?)\(\s*'#([\w-]+)/g))looked.add(m[1]);for(const m of ALLJS.matchAll(/getElementById\('([\w-]+)'\)/g))looked.add(m[1]);
const lit=i=>(ALLJS.match(new RegExp(`'${i}'`,'g'))||[]).length;
const viaId=i=>/\bid="\$\{/.test(ALL)&&lit(i)>=1; // id="${id}" filled from a literal argument, e.g. pwField('g-pw',...)
for(const i of looked)if(!ids.has(i)&&!idPre.some(p=>p&&i.startsWith(p))&&!viaId(i)&&!new RegExp(`id="${i}`).test(ALL))E(`code looks up #${i} but nothing has id="${i}"`);

/* 6. the auto-update needs exactly one BUILD constant and an intact matcher */
const b=ALLJS.match(/^const BUILD='[^']+';$/gm)||[];if(b.length!==1)E(`expected one "const BUILD='…'" line, found ${b.length}`);
if(!ALLJS.includes(String.raw`match(/const BUILD='([^']+)'/)`))E('the auto-update BUILD matcher was changed or broken');

/* 7. built file is current */
if(fs.readFileSync(path.join(ROOT,'index.html'),'utf8')!==build())E('index.html is out of date with src/ (run node tools/build.js)');

for(const w of warns)console.log('  warning: '+w);
for(const e of errors)console.log('  ✗ '+e);
console.log(errors.length?`lint: ${errors.length} problem(s)`:`lint: ok (${JS.length} JS files, ${CSS.length} CSS files)`);
process.exit(errors.length?1:0);
