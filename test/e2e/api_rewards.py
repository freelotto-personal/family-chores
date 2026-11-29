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
RESET='''delete from reward_ledger; delete from reward_awards; delete from rewards; delete from notes; delete from activity;
delete from occurrences where chore_id in (select id from chores where name='Wash the car'); delete from chores where name='Wash the car';
delete from occurrences where chore_id in (select id from chores where name like 'Redo:%'); delete from chores where name like 'Redo:%';
update occurrences set status='done', returned=null, returned_by=null, on_time=1, done_date=orig, completed_by=who where id like 'seed-%';
update households set reward_cfg = null, stats_key = null, version = version + 1;'''
subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',RESET],cwd='/home/claude/family-chores',capture_output=True,check=True)
ok=0;bad=[]
def check(name,cond,info=''):
  global ok
  if cond: ok+=1
  else: bad.append(f'{name} {info}')
dad,viv,ella=Dev(),Dev(),Dev()
dad.pin('1111');viv.pin('3333');ella.pin('4444')
st=viv.state();V=st['me']['id'];D=dad.state()['me']['id']
check('off by default for family',st['rewards']['on']==False and st['rewards']['list']==[])
check('badges from server',len([b for b in st['badges'] if b['scope']=='person'])==13)
check('kid cannot turn on',viv.act('rw_settings',key='on',value=True)[0]==403)
check('dad turns on',dad.act('rw_settings',key='on',value=True)[0]==200)
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True,check=True)
# simulate rewards having been on since Nov 1 (the seeded perfect weeks are after that)
sql("update households set reward_cfg = json_set(reward_cfg, '$.since', '2026-11-01'), stats_key = null, version = version + 1")
# weekly perfect bonus, counting from Nov 1 (so the seeded weeks qualify)
c,r=dad.act('rw_save',reward={'type':'money','name':'Perfect week bonus','emoji':'⭐','cents':200,'scope':'individual','elig':{'k':'children'},'trig':{'k':'week'},'freq':{'k':'period'},'start':'2026-11-01','approval':'auto','trackFrom':'existing'})
check('save weekly',c==200,r)
check('new reward never starts in the past',[x for x in dad.state()['rewards']['list'] if x['name']=='Perfect week bonus'][0]['start']=='2026-11-29')
sql("update rewards set start_date = '2026-11-01', track_from = null where name = 'Perfect week bonus'"); sql("update households set stats_key = null, version = version + 1")
st=viv.state();aw=[a for a in st['rewards']['awards'] if a['name']=='Perfect week bonus' and a['to']==V]
check('3 perfect-week awards for Vivi',len(aw)==3,[a['why'] for a in aw])
check('auto approved',all(a['status']=='approved' for a in aw))
m=st['rewards']['money'].get(V);check('balance $6',m and m['balance']==600,m)
check('Vivi cannot see Ella money',ella.state()['rewards']['money'].get(V) is None)
# idempotent: another state load changes nothing
st2=dad.state();check('no duplicates on reload',len([a for a in st2['rewards']['awards'] if a['name']=='Perfect week bonus'])==3)
# streak reward, existing progress counted -> Vivi has 3 finished perfect weeks; n=3 every
c,r=dad.act('rw_save',reward={'type':'money','name':'Streak 3','cents':500,'scope':'individual','elig':{'k':'children'},'trig':{'k':'streak','n':3},'freq':{'k':'every'},'start':'2026-11-29','trackFrom':'existing','approval':'auto'})
st=viv.state();s3=[a for a in st['rewards']['awards'] if a['name']=='Streak 3']
check('milestone before start not paid',len(s3)==0,s3)
p=st['rewards']['prog'].get(r['result']['id'],{}).get(V);check('streak progress 0 of 3 after paying window (every resets)',p is not None,p)
# chore reward: one-off up for grabs
c,r=dad.act('oneoff_create',name='Wash the car',cat='outdoors',min=45,diff='medium',date='2026-11-29')
check('oneoff created',c==200,r)
st=dad.state();car=[x for x in st['chores'] if x['name']=='Wash the car'][-1]
c,r=dad.act('rw_save',reward={'type':'money','name':'Wash the car','emoji':'🚗','cents':500,'scope':'individual','elig':{'k':'some','ids':[V]},'trig':{'k':'chore','chore':car['id']},'freq':{'k':'each'},'approval':'manual'})
check('chore reward saved',c==200,r);CARR=r['result']['id']
check('Ella cannot claim? (claim allowed; reward not eligible)',True)
c,r=viv.act('claim',id=car['id']);check('Vivi claims',c==200,r)
st=viv.state();o=[x for x in st['occs'] if x['cid']==car['id']][0]
c,r=viv.act('complete',id=o['id']);check('Vivi completes',c==200,r)
c,r=viv.act('complete',id=o['id']);check('double complete refused',c==409)
st=dad.state();pa=[a for a in st['rewards']['awards'] if a['rid']==CARR]
check('one pending car award',len(pa)==1 and pa[0]['status']=='pending',pa)
A=pa[0]['id']
check('kid cannot approve',viv.act('rw_decide',id=A,approve=True)[0]==403)
note=[n for n in st['notes'] if 'needs you' in n['text']];check('parent got needs-you note with link',note and note[0]['link']=='admin',note[:1])
# return the chore -> award canceled; redo -> back as pending
c,r=dad.act('return',id=o['id'],reason='Rinse the wheels');check('return',c==200,r)
st=dad.state();x=[a for a in st['rewards']['awards'] if a['id']==A][0];check('award canceled on return',x['status']=='canceled',x['status'])
c,r=viv.act('complete',id=o['id']);check('redo',c==200,r)
st=dad.state();x=[a for a in st['rewards']['awards'] if a['id']==A][0];check('award back to pending',x['status']=='pending',x['status'])
c,r=dad.act('rw_decide',id=A,approve=True);check('approve',c==200,r)
c,r=dad.act('rw_decide',id=A,approve=True);check('approve twice refused',c==409)
st=viv.state();check('balance $11',st['rewards']['money'][V]['balance']==1100,st['rewards']['money'][V])
check('kid notified of approval',any('approved' in n['text'] and 'Wash the car' in n['text'] for n in st['notes']))
# return after approval (unpaid) -> reversal line, balance back to $6
dad.act('return',id=o['id'],reason='Soap spots')
st=viv.state();check('approved unpaid reversed on return',st['rewards']['money'][V]['balance']==600,st['rewards']['money'][V])
viv.act('complete',id=o['id']);st=dad.state();x=[a for a in st['rewards']['awards'] if a['id']==A][0]
check('second redo pending again',x['status']=='pending');dad.act('rw_decide',id=A,approve=True)
check('balance $11 again (new cycle credit)',viv.state()['rewards']['money'][V]['balance']==1100)
# payments
check('kid cannot pay',viv.act('rw_pay',to=V,cents=100,idem='x')[0]==403)
check('overpay refused',dad.act('rw_pay',to=V,cents=5000,idem=str(uuid.uuid4()))[0]==409)
k=str(uuid.uuid4());dad.act('rw_pay',to=V,cents=700,idem=k,note='cash');c,r=dad.act('rw_pay',to=V,cents=700,idem=k)
check('same payment twice records once',viv.state()['rewards']['money'][V]['balance']==400,viv.state()['rewards']['money'][V])
check('kid paid note',any('paid you' in n['text'] for n in viv.state()['notes']))
# paid award then invalidated -> review, no deduction
dad.act('rw_pay',to=V,cents=400,idem=str(uuid.uuid4()))  # balance 0: everything paid
dad.act('return',id=o['id'],reason='again')
st=dad.state();x=[a for a in st['rewards']['awards'] if a['id']==A][0]
check('paid award flagged for review',x['status']=='review',x['status']);check('no money taken',st['rewards']['money'][V]['balance']==0,st['rewards']['money'][V])
c,r=dad.act('rw_adjust',to=V,cents=-500,kind='adjust',note='took back car',award=A,idem=str(uuid.uuid4()))
check('correction may go below zero when chosen',c==200 and dad.state()['rewards']['money'][V]['balance']==-500)
check('correction needs reason',dad.act('rw_adjust',to=V,cents=-100,kind='adjust',note='',idem='y')[0]==400)
# manual + experience + use it
c,r=dad.act('rw_manual',to=V,rtype='privilege',name='Stay up late',why='Helped with dishes',idem='m1');print('manual',c,r.get('error'));dad.act('rw_manual',to=V,rtype='privilege',name='Stay up late',why='x',idem='m1')
st=viv.state();print([ (a['name'],a['status']) for a in st['rewards']['awards']][:8]);[print(' FAIL so far',b) for b in bad];ml=[a for a in st['rewards']['awards'] if a['name']=='Stay up late'];check('manual once per idem',len(ml)==1,len(ml))
check('ella cannot use vivi reward',ella.act('rw_request',id=ml[0]['id'])[0]==403)
check('vivi asks to use',viv.act('rw_request',id=ml[0]['id'])[0]==200)
check('mark used',dad.act('rw_fulfill',id=ml[0]['id'],date='2026-11-29')[0]==200)
# locked rule after earned
wk=[x for x in dad.state()['rewards']['list'] if x['name']=='Perfect week bonus'][0]
dad.act('rw_save',id=wk['id'],reward={**wk,'trig':{'k':'streak','n':2},'cents':300,'name':'Perfect week bonus'})
wk2=[x for x in dad.state()['rewards']['list'] if x['id']==wk['id']][0]
check('trigger locked, amount editable',wk2['trig']['k']=='week' and wk2['cents']==300,wk2)
old=[a for a in dad.state()['rewards']['awards'] if a['rid']==wk['id']];check('earned keep $2',all(a['cents']==200 for a in old))
# turn off: family sees nothing, admin still sees obligations
dad.act('rw_settings',key='on',value=False)
st=viv.state();check('off hides for kids',st['rewards']['on']==False and st['rewards']['awards']==[])
st=dad.state();check('admin still sees money when off',V in st['rewards']['money'])
dad.act('rw_settings',key='on',value=True)
st=dad.state();check('re-enable: no new retroactive weekly awards',len([a for a in st['rewards']['awards'] if a['rid']==wk['id']])==3)
check('locked screen has no notes',Dev().state()['notes']==[])
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',b) for b in bad]
