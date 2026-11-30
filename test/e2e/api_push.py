# Push notifications end to end against a fake push service on :9999 (see /tmp/pushsink.mjs in the session notes).
exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
import subprocess, json, time, datetime, urllib.request
def sql(q): return subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True,text=True).stdout
def pushes():
    try: return [json.loads(l) for l in open('/tmp/pushes.log')]
    except FileNotFoundError: return []
def tz_at(hhmm):  # an IANA zone where the local time right now is about hh:mm
    h,m=map(int,hhmm.split(':'));u=datetime.datetime.now(datetime.timezone.utc);off=h-u.hour  # same minutes, that hour
    off=((off+12)%24)-12;return 'UTC' if off==0 else f'Etc/GMT{"-" if off>0 else "+"}{abs(off)}'
def cron(): urllib.request.urlopen('http://127.0.0.1:8788/__scheduled?cron=*/15+*+*+*+*').read()
phone=json.load(open('/tmp/phone.json'))
orig_tz=sql("select tz from households").split('"tz": "')[1].split('"')[0]
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333');V=viv.state()['me']['id']
st=viv.state();k=st['push']['key']
check('server has a push key',isinstance(k,str) and len(k)>80 and viv.state()['push']['key']==k)
check('kid sees kid choices',[c[0] for c in st['push']['cats']][0]=='remind' and st['push']['prefs']['goal'] is True)
check('parent sees parent choices',dad.state()['push']['cats'][0][0]=='needs')
check('bad subscription refused',viv.act('push_sub',sub={'endpoint':'http://x','keys':{}})[0]==400)
c,r=viv.act('push_sub',sub={'endpoint':'https://push.example/vivi','keys':{'p256dh':phone['pub'],'auth':phone['auth']}})
check('kid turns on push',c==200 and viv.state()['push']['eps']==['https://push.example/vivi'])
sql("update push_subs set endpoint='http://127.0.0.1:9999/vivi'")  # point the phone at the fake push service
c,r=dad.act('push_sub',sub={'endpoint':'https://push.example/dad','keys':{'p256dh':phone['pub'],'auth':phone['auth']}})
sql("update push_subs set endpoint='http://127.0.0.1:9999/dad' where endpoint like '%/dad'")
open('/tmp/pushes.log','w').close()
# daytime: a parent adds a goal for Vivi -> Vivi's phone buzzes; Dad's doesn't (it's not for him)
sql(f"update households set tz='{tz_at('12:00')}', rules=json_set(rules,'$.goals',json('true'))")
c,r=dad.act('goal_save',goal={'who':V,'kind':'read','name':'Push test read','emoji':'📚','unit':'min','target':30});time.sleep(3)
P=pushes();check('kid gets a push for a new goal',any(p['path']=='/vivi' and 'Push test read' in p['msg'] for p in P),P)
check('push decrypts and is signed',P and P[0]['enc']=='aes128gcm' and P[0]['auth'].startswith('vapid t=') and 'DECRYPT FAIL' not in P[0]['msg'])
check('nothing to the parent for that',not any(p['path']=='/dad' for p in P))
gid=r['result']['id']
# kid suggests a goal -> parent's phone (needs you)
open('/tmp/pushes.log','w').close();viv.act('goal_save',goal={'kind':'learn','name':'Push idea','emoji':'🔭','unit':'session','target':2});time.sleep(3)
check('parent gets a push for a goal idea',any(p['path']=='/dad' and 'Push idea' in p['msg'] for p in pushes()),pushes())
# kid switches goals off -> no push
viv.act('push_prefs',prefs={'goal':False});open('/tmp/pushes.log','w').close()
dad.act('goal_save',goal={'who':V,'kind':'read','name':'Silent goal','emoji':'📚','unit':'min','target':30});time.sleep(3)
check('turned-off kind does not buzz',not any('Silent goal' in p['msg'] for p in pushes()))
viv.act('push_prefs',prefs={'goal':True})
# quiet hours: held, then sent after 7 as part of the morning catch-up
sql(f"update households set tz='{tz_at('23:00')}'");open('/tmp/pushes.log','w').close()
dad.act('goal_save',goal={'who':V,'kind':'read','name':'Night goal','emoji':'🌙','unit':'min','target':30});time.sleep(3);cron();time.sleep(2)
check('nothing sent during quiet hours',not pushes())
sql(f"update households set tz='{tz_at('07:30')}'");cron();time.sleep(3)
check('held push goes out after 7',any('Night goal' in p['msg'] for p in pushes()),pushes())
# 6 pm reminder: only with chores left today, once a day
sql(f"update households set tz='{tz_at('18:05')}'");open('/tmp/pushes.log','w').close()
today=viv.state()['household']['today']
left=[o for o in viv.state()['occs'] if o['who']==V and o['due']==today and o['status']=='open']
if not left:
    dad.act('chore_save',chore={'name':'Reminder test chore','who':V,'rule':{'k':'daily'},'min':5,'diff':'easy','cat':'misc','subs':[],'ins':''})
    today=viv.state()['household']['today']
cron();time.sleep(3);cron();time.sleep(2)
R=[p for p in pushes() if 'left today' in p['msg']]
check('6 pm reminder sent once',len(R)==1,pushes())
check('test push works',viv.act('push_test')[1]['result']['sent']==1)
check('turn off',viv.act('push_unsub',endpoint='http://127.0.0.1:9999/vivi')[0]==200 and viv.state()['push']['eps']==[])
sql(f"update households set tz='{orig_tz}'");sql("delete from push_subs; delete from goals where name like 'Push%' or name in ('Silent goal','Night goal')")
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
