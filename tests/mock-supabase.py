# Minimal stand-in for the Supabase auth + PostgREST endpoints Lunality uses
import json,time,uuid,sys
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse,parse_qs
USERS={}; TOK={}; ROWS={}; CODES={}; META={}; PROF={}; PW={}; PEND={}; RCODE={}; SENT=[]; BAN=set(); IDEAS=[]; GIFT=set(); MODE={'mode':'free','paid_since':None}; CONF={}
ISO=lambda t:time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(t))
def plan_of(i):  # same rule as private.plan_of in the database
    g=i in GIFT;paid=MODE['mode']=='paid';none=MODE['mode']=='notrial';ends=max(MODE['paid_since'] or 0,CONF.get(i,0))+7*86400
    return {'mode':'paid' if none else MODE['mode'],'gift':g,'plan':'premium' if g else 'free' if none or paid and ends<=time.time() else 'trial','ends':ISO(ends) if paid and not g else None}
PID=lambda e:str(uuid.uuid5(uuid.NAMESPACE_DNS,e))  # id of a sign-up that hasn't entered its code
class H(BaseHTTPRequestHandler):
    def _h(self,code=200,body=None):
        self.send_response(code);self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Headers','*');self.send_header('Access-Control-Allow-Methods','*')
        self.send_header('Content-Type','application/json');self.end_headers()
        if body is not None:self.wfile.write(json.dumps(body).encode())
    def log_message(self,*a):pass
    def do_OPTIONS(self):self._h(204)
    def session(self,uid,e):
        t=str(uuid.uuid4());TOK[t]=uid
        return self._h(200,{'access_token':t,'refresh_token':'r'+t,'expires_in':3600,'user':{'id':uid,'email':e,'user_metadata':META.get(uid,{})}})
    def user(self):
        a=self.headers.get('Authorization','')[7:];return TOK.get(a)
    def body(self):
        n=int(self.headers.get('Content-Length') or 0);return json.loads(self.rfile.read(n) or b'null')
    def do_POST(self):
        u=urlparse(self.path);b=self.body()
        if u.path=='/auth/v1/otp':CODES[b['email']]='12345678';return self._h(200,{})
        if u.path=='/auth/v1/signup':
            e=b['email'].lower();pw=b.get('password') or ''
            if len(pw)<6:return self._h(422,{'code':422,'error_code':'weak_password','msg':'Password should be at least 6 characters.'})
            if e in USERS:return self._h(200,{'id':str(uuid.uuid4()),'email':e,'identities':[]})
            PEND[e]=pw;CODES[e]='12345678';SENT.append(('signup',e));return self._h(200,{'id':str(uuid.uuid4()),'email':e,'identities':[{'id':'x'}]})
        if u.path=='/auth/v1/resend':
            e=b['email'].lower()
            if e in PEND:CODES[e]='12345678';SENT.append(('signup',e))
            return self._h(200,{})
        if u.path=='/auth/v1/recover':
            e=b['email'].lower()
            if e in USERS:RCODE[e]='87654321';SENT.append(('recovery',e))
            return self._h(200,{})
        if u.path=='/auth/v1/verify':
            e=b['email'].lower();ty=b.get('type')
            if ty=='recovery':
                if RCODE.get(e)!=b['token']:return self._h(403,{'error_code':'otp_expired','msg':'Token has expired or is invalid'})
                RCODE.pop(e,None)
            else:
                if CODES.get(e)!=b['token']:return self._h(403,{'error_code':'otp_expired','msg':'Token has expired or is invalid'})
                CODES.pop(e,None)
                if ty=='signup' and e in PEND:PW[e]=PEND.pop(e)
            uid=USERS.setdefault(e,str(uuid.uuid4()));CONF.setdefault(uid,time.time());return self.session(uid,e)
        if u.path=='/auth/v1/token' and parse_qs(u.query).get('grant_type')==['password']:
            e=b['email'].lower()
            if e in PEND and PID(e) in BAN:return self._h(400,{'code':400,'error_code':'user_banned','msg':'User is banned'})
            if e in PEND and PEND[e]==b.get('password'):return self._h(400,{'error_code':'email_not_confirmed','msg':'Email not confirmed'})
            if e not in USERS or PW.get(e)!=b.get('password'):return self._h(400,{'error_code':'invalid_credentials','msg':'Invalid login credentials'})
            return self.session(USERS[e],e)
        if u.path=='/auth/v1/logout':return self._h(204)
        if u.path=='/auth/v1/token':return self._h(400,{'msg':'Invalid Refresh Token'})
        if u.path=='/rest/v1/profiles':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            r=b[0] if isinstance(b,list) else b
            if not (1<=len(r.get('display_name') or '')<=40):return self._h(400,{'message':'check constraint'})
            PROF[uid]={**PROF.get(uid,{}),**r,'id':uid};return self._h(201)
        if u.path=='/rest/v1/rpc/delete_my_account':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            for k in [k for k in ROWS if k[0]==uid]:del ROWS[k]
            PROF.pop(uid,None);META.pop(uid,None)
            for e,i in list(USERS.items()):
                if i==uid:del USERS[e]
            for t,i in list(TOK.items()):
                if i==uid:del TOK[t]
            return self._h(204)
        if u.path=='/rest/v1/rpc/send_suggestion':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            IDEAS.append({'id':len(IDEAS)+1,'account':uid,'message':b['message'],'version':b.get('version'),'created_at':ISO(time.time())});return self._h(204)
        if u.path=='/rest/v1/rpc/my_premium':
            uid=self.user()
            return self._h(200,plan_of(uid)) if uid else self._h(401,{'message':'JWT'})
        if u.path in('/rest/v1/rpc/admin_accounts','/rest/v1/rpc/admin_account','/rest/v1/rpc/admin_set_active','/rest/v1/rpc/admin_set_premium','/rest/v1/rpc/admin_set_premium_mode','/rest/v1/rpc/admin_suggestions'):
            uid=self.user();mail={**{i:e for e,i in USERS.items()},**{PID(e):e for e in PEND}}
            if not uid:return self._h(401,{'message':'JWT'})
            if mail.get(uid)!='boss@test.com':return self._h(403,{'code':'42501','message':'Not an admin'})
            if u.path.endswith('admin_suggestions'):
                return self._h(200,[{**s,'email':mail.get(s['account']),'name':PROF.get(s['account'],{}).get('display_name')} for s in reversed(IDEAS)])
            if u.path.endswith('admin_set_premium'):
                (GIFT.add if b['premium'] else GIFT.discard)(b['account']);return self._h(204)
            if u.path.endswith('admin_set_premium_mode'):
                m=b['new_mode'];MODE['paid_since']=None if m!='paid' else MODE['paid_since'] or time.time();MODE['mode']=m;return self._h(204)
            if u.path.endswith('admin_set_active'):
                i=b['account']
                if not b['active'] and i in USERS.values():return self._h(400,{'code':'P0001','message':'Only sign-ups that never entered their code can be deactivated.'})
                BAN.discard(i) if b['active'] else BAN.add(i)
                return self._h(204)
            now=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime());docs=lambda i:[{'col':k[1],'id':k[2],'data':v['data'],'updated_at':v['updated_at']} for k,v in ROWS.items() if k[0]==i and not v.get('deleted')]
            base=lambda i:{'id':i,'email':mail[i],'created_at':now,'last_sign_in_at':now,'confirmed':i in USERS.values(),'name':PROF.get(i,{}).get('display_name'),'color':PROF.get(i,{}).get('color'),'deactivated':i in BAN,'admin':mail[i]=='boss@test.com','prem':plan_of(i),'last_active':now if i in USERS.values() else None}
            if u.path.endswith('admin_account'):
                i=b['account'];return self._h(200,{**base(i),'avatar':PROF.get(i,{}).get('avatar'),'docs':docs(i)} if i in mail else None)
            out=[]
            for i in mail:
                s=[d['data'] for d in docs(i) if d['col']=='sessions' and d['data'].get('status')=='closed']
                out.append({**base(i),'hosted':len(s),'played':0,'live':0,'players':0,'host_net':sum(float(e['buyIn'])-float(e['cashOut']) for x in s for e in x.get('entries',[])),'play_net':0})
            return self._h(200,{'premium':{'mode':MODE['mode'],'paid_since':MODE['paid_since'] and ISO(MODE['paid_since'])},'accounts':out,'sessions':[{'t':d['data']['startedAt'],'g':d['data'].get('game'),'r':'host'} for i in mail for d in docs(i) if d['col']=='sessions']})
        if u.path=='/rest/v1/docs':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            for r in b:ROWS[(uid,r['col'],r['id'])]={**r,'updated_at':r.get('updated_at')}
            return self._h(201)
        self._h(404,{})
    def do_PUT(self):
        u=urlparse(self.path);b=self.body();uid=self.user()
        if u.path=='/auth/v1/user' and uid:
            e=next((k for k,v in USERS.items() if v==uid),None)
            if 'password' in b:
                if len(b['password'])<6:return self._h(422,{'error_code':'weak_password','msg':'Password should be at least 6 characters.'})
                if PW.get(e)==b['password']:return self._h(422,{'error_code':'same_password','msg':'New password should be different from the old password.'})
                PW[e]=b['password']
            META.setdefault(uid,{}).update(b.get('data',{}));return self._h(200,{'id':uid,'email':e,'user_metadata':META[uid]})
        self._h(401,{})
    def do_GET(self):
        u=urlparse(self.path)
        if u.path=='/rest/v1/docs':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            q=parse_qs(u.query);gt=q.get('updated_at',['gt.1970'])[0][3:]
            out=[r for (k,c,i),r in ROWS.items() if k==uid and r['updated_at']>gt]
            out.sort(key=lambda r:r['updated_at']);return self._h(200,out)
        if u.path=='/rest/v1/profiles':
            uid=self.user()
            if not uid:return self._h(401,{'message':'JWT'})
            return self._h(200,[PROF[uid]] if uid in PROF else [])
        if u.path=='/_reset':
            for d in (USERS,TOK,ROWS,CODES,META,PROF,PW,PEND,RCODE):d.clear()
            SENT.clear();BAN.clear();IDEAS.clear();GIFT.clear();CONF.clear();MODE.update(mode='free',paid_since=None)
            return self._h(200,{})
        if u.path=='/_age':  # tests: move the free weeks and sign-ups back this many days
            d=float(parse_qs(u.query)['days'][0])*86400;MODE['paid_since']=MODE['paid_since'] and MODE['paid_since']-d
            for i in CONF:CONF[i]-=d
            return self._h(200,{})
        if u.path=='/_dump':return self._h(200,{'rows':{f'{k[0][:6]}/{k[1]}/{k[2]}':v for k,v in ROWS.items()},'prof':PROF,'users':USERS,'pw':PW,'sent':SENT})
        self._h(404,{})
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
