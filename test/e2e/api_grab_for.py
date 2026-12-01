import json, urllib.request, http.cookiejar, uuid, sys
BASE='http://127.0.0.1:8788'
class Dev:
  def __init__(s):
    s.c={}
    s.req('join',{'passphrase':'correct horse battery','personal':True})
  def req(s,path,body=None):
    h={'content-type':'application/json','origin':BASE}
    if s.c: h['cookie']='; '.join(f'{k}={v}' for k,v in s.c.items())
    r=urllib.request.Request(BASE+'/api/'+path,data=json.dumps(body).encode() if body is not None else None,headers=h)
    try: resp=urllib.request.urlopen(r); code=resp.status
    except urllib.error.HTTPError as e: resp=e; code=e.code
    for sc in resp.headers.get_all('set-cookie') or []:
      k,v=sc.split(';')[0].split('=',1); s.c[k]=v
    return code,json.loads(resp.read())
  def pin(s,p): return s.req('unlock',{'pin':p})
  def act(s,t,**k): return s.req('action',{'type':t,**k})
  def state(s): return s.req('state')[1]
import subprocess
import subprocess
ok=0;bad=[]
def check(name,cond,info=''):
  global ok
  if cond: ok+=1
  else: bad.append(f'{name} {info}')
dad,viv,ella=Dev(),Dev(),Dev()
dad.pin('1111');viv.pin('3333');ella.pin('4444')
st=dad.state();M={m['name']:m['id'] for m in st['members']};V,E,D=viv.state()['me']['id'],ella.state()['me']['id'],st['me']['id']
today=st['household']['today']
def mk(name,grab):
  c,r=dad.act('oneoff_create',name=name,cat='outdoors',min=20,diff='medium',date=today,grab=grab,reward={'type':'money','cents':300,'approval':'auto'})
  check('create '+name,c==200,r);return r['result']['id']
k=mk('Grab kids',{'k':'children'});s=mk('Grab some',{'k':'some','ids':[V]});a=mk('Grab anyone',{'k':'all'});d=mk('Grab default',None)
st=dad.state();C={c['name']:c for c in st['chores']}
check('kids stored',C['Grab kids']['grab']=={'k':'children'},C['Grab kids']['grab'])
check('some stored',C['Grab some']['grab']=={'k':'some','ids':[V]},C['Grab some']['grab'])
check('anyone stored as null',C['Grab anyone']['grab'] is None and C['Grab default']['grab'] is None)
R={r['name']:r for r in st['rewards']['list']}
check('reward follows kids',R['Grab kids']['elig']=={'k':'children'},R['Grab kids']['elig'])
check('reward follows some',R['Grab some']['elig']=={'k':'some','ids':[V]},R['Grab some']['elig'])
check('reward anyone',R['Grab anyone']['elig']=={'k':'all'},R['Grab anyone']['elig'])
c,r=dad.act('claim',id=k);check('parent cannot claim kids-only',c==403 and 'kids' in r.get('error',''),r)
c,r=ella.act('claim',id=s);check('Ella cannot claim Vivi-only',c==403 and 'Vivi' in r.get('error',''),r)
c,r=viv.act('claim',id=s);check('Vivi claims hers',c==200,r)
c,r=ella.act('claim',id=k);check('Ella claims kids-only',c==200,r)
c,r=dad.act('claim',id=a);check('parent claims anyone',c==200,r)
# edit: change who can grab -> reward follows
c,r=dad.act('oneoff_save',id=d,name='Grab default',cat='outdoors',min=20,diff='medium',date=today,grab={'k':'some','ids':[V,E]})
check('edit grab',c==200,r)
st=dad.state();C={c['name']:c for c in st['chores']};R={r['name']:r for r in st['rewards']['list']}
check('edited grab stored',C['Grab default']['grab']=={'k':'some','ids':[V,E]},C['Grab default']['grab'])
check('edited reward follows',R['Grab default']['elig']=={'k':'some','ids':[V,E]},R['Grab default']['elig'])
c,r=dad.act('oneoff_save',id=d,name='Grab default',cat='outdoors',min=20,diff='medium',date=today,grab={'k':'some','ids':['nobody']})
st=dad.state();C={c['name']:c for c in st['chores']};check('unknown people fall back to kids',C['Grab default']['grab']=={'k':'children'},C['Grab default']['grab'])
for n in ('Grab kids','Grab some','Grab anyone','Grab default'): dad.act('oneoff_remove',id=C[n]['id'])
print(f'{ok} passed', bad or '')
sys.exit(1 if bad else 0)
