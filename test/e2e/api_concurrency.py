import threading, uuid
exec(open('api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,mom,viv=Dev(),Dev(),Dev();dad.pin('1111');mom.pin('2222');viv.pin('3333')
V=viv.state()['me']['id']
dad.act('rw_settings',key='on',value=True)
# give Vivi exactly $5, then two parents each try to pay $4 at the same moment
dad.act('rw_adjust',to=V,cents=500,kind='bonus',note='test',idem=str(uuid.uuid4()))
res=[]
def pay(d): res.append(d.act('rw_pay',to=V,cents=400,idem=str(uuid.uuid4()))[0])
ts=[threading.Thread(target=pay,args=(x,)) for x in (dad,mom)];[t.start() for t in ts];[t.join() for t in ts]
bal=viv.state()['rewards']['money'][V]['balance']
check('only one of two simultaneous payments goes through',sorted(res)==[200,409] and bal==100,(res,bal))
# a manual chore reward awaiting approval; both parents approve at once
dad.act('rw_manual',to=V,rtype='money',cents=300,why='t',idem='cc1')  # approved directly; make a pending one via a manual-approval chore reward instead
st=dad.state();car=[x for x in st['chores'] if x['name']=='Wash the car']
if not car:
  dad.act('oneoff_create',name='Wash the car',cat='outdoors',min=45,date='2026-11-29');st=dad.state();car=[x for x in st['chores'] if x['name']=='Wash the car']
c,r=dad.act('rw_save',reward={'type':'money','name':'Car','cents':500,'scope':'individual','elig':{'k':'all'},'trig':{'k':'chore','chore':car[-1]['id']},'freq':{'k':'each'},'approval':'manual'})
viv.act('claim',id=car[-1]['id']);o=[x for x in viv.state()['occs'] if x['cid']==car[-1]['id']][0]
# two taps on complete at once
cr=[];th=[threading.Thread(target=lambda:cr.append(viv.act('complete',id=o['id'])[0])) for _ in range(2)];[t.start() for t in th];[t.join() for t in th]
check('double complete: one wins',sorted(cr)==[200,409],cr)
A=[a for a in dad.state()['rewards']['awards'] if a['rid']==r['result']['id']]
check('one award',len(A)==1,len(A))
before=viv.state()['rewards']['money'][V]['balance']
ar=[];th=[threading.Thread(target=lambda d=d:ar.append(d.act('rw_decide',id=A[0]['id'],approve=True)[0])) for d in (dad,mom)];[t.start() for t in th];[t.join() for t in th]
after=viv.state()['rewards']['money'][V]['balance']
check('simultaneous approvals: one wins, credited once',sorted(ar)==[200,409] and after-before==500,(ar,before,after))
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',b) for b in bad]
