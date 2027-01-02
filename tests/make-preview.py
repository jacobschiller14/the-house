# Builds tests/out/preview/play.html: the app with sample data, a separate storage key and cloud sync off.
import json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d=json.load(open(os.path.join(ROOT,'tests/fixtures/preview-seed.json')))
H=36e5;D=24*H
base=1797123600000.0
plays=[ # (days before last, host pid, loc, game, buyIn, cashOut, hours)
 (40,'p3',"Marcus's place","Blackjack",100,165,3),
 (26,'p3',"Marcus's place","Blackjack",150,40,2.5),
 (18,None,"Casino","Blackjack",200,260,2),
 (9,'p2',"Dev's apartment","Ultimate Texas Hold'em",100,180,3.5),
 (3,'p3',"Marcus's place","Blackjack",100,130,3)]
for i,(db,h,loc,g,bi,co,hr) in enumerate(plays):
    st=base-db*D+2*H
    d['sessions']['q%d'%i]={'id':'q%d'%i,'status':'closed','startedAt':st,'endedAt':st+hr*H,'location':loc,'game':g,'entries':[],
      'role':'play','buyIn':bi,'cashOut':co,'hostPid':h,'hostName':d['players'][h]['name'] if h else '','createdAt':0}
# the old copy goes first: if a line below no longer matches the app, the screen tests must fail instead of testing an old version
out=os.path.join(ROOT,'tests/out/preview');os.makedirs(out,exist_ok=True)
if os.path.exists(os.path.join(out,'play.html')):os.remove(os.path.join(out,'play.html'))
src=open(os.path.join(ROOT,'index.html')).read()
import re;src=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n','',src) # the preview adds a script, which the policy would block
def R(a,b):
    global src; assert src.count(a)==1,a[:60]; src=src.replace(a,b)
R("<title>","<title>Preview · ")
R("<body>","<body>\n<script>window.PREVIEW_SEED="+json.dumps(d)+";</script>")
R("const LS_KEY='thehouse.v1';","const LS_KEY='lonestar.preview.play1';")
R("    if(d){S.players=d.players||{};S.sessions=d.sessions||{};S.games=d.games||null;S.payouts=d.payouts||{}}\n    localStorage",
  "    if(d){S.players=d.players||{};S.sessions=d.sessions||{};S.games=d.games||null;S.payouts=d.payouts||{}}\n    else if(window.PREVIEW_SEED){const s=window.PREVIEW_SEED;S.players=JSON.parse(JSON.stringify(s.players));S.sessions=JSON.parse(JSON.stringify(s.sessions))}\n    localStorage")
R("  let html='';\n","  let html='';\n  if(window.PREVIEW_SEED)html+=`<div class=\"banner\">Preview with sample data. This is not your real app or your real sessions.</div>`;\n")
import shutil;shutil.copytree(os.path.join(ROOT,'lib'),os.path.join(out,'lib'),dirs_exist_ok=True);shutil.copytree(os.path.join(ROOT,'fonts'),os.path.join(out,'fonts'),dirs_exist_ok=True)
shutil.copytree(os.path.join(ROOT,'img'),os.path.join(out,'img'),dirs_exist_ok=True)
open(os.path.join(out,'play.html'),'w').write(src); print('preview built')
