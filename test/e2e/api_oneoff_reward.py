exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
for k,v in [('on',True),('bonus',True),('money',True),('goods',True)]: dad.act('rw_settings',key=k,value=v)
st=dad.state();V=viv.state()['me']['id'];today=st['household']['today']
lst=lambda:[r for r in dad.state()['rewards']['list'] if r['trig'].get('k')=='chore']
check('bad amount refused, no chore made',dad.act('oneoff_create',name='Bad',who=V,date=today,min=10,cat='misc',diff='easy',ins='',reward={'type':'money','cents':0})[0]==400 and not any(v['name']=='Bad' for v in dad.state()['chores']))
c,r=dad.act('oneoff_create',name='Clean the garage',who=V,date=today,min=60,cat='misc',diff='hard',ins='',reward={'type':'money','cents':1000,'approval':'manual'})
check('chore with a reward',c==200,r.get('error'));cid=r['result']['id']
rw=[x for x in lst() if x['trig']['chore']==cid]
check('reward linked to it',len(rw)==1 and rw[0]['cents']==1000 and rw[0]['approval']=='manual' and rw[0]['elig']=={'k':'some','ids':[V]} and rw[0]['name']=='Clean the garage',rw)
c,r=dad.act('oneoff_save',id=cid,name='Clean the garage',who=V,date=today,min=60,cat='misc',diff='hard',ins='',reward={'type':'privilege','name':'30 extra minutes of screen time','approval':'auto'})
rw=[x for x in lst() if x['trig']['chore']==cid]
check('edit switches it to a privilege',c==200 and len(rw)==1 and rw[0]['type']=='privilege' and rw[0]['emoji']=='⭐' and rw[0]['name']=='30 extra minutes of screen time' and rw[0]['approval']=='auto',rw)
c,r=dad.act('oneoff_save',id=cid,name='Clean the garage',who=V,date=today,min=60,cat='misc',diff='hard',ins='')
check('edit without the reward part leaves it alone',len([x for x in lst() if x['trig']['chore']==cid])==1)
c,r=dad.act('oneoff_save',id=cid,name='Clean the garage',who=V,date=today,min=60,cat='misc',diff='hard',ins='',reward=None)
check('reward removed on request',c==200 and not [x for x in lst() if x['trig']['chore']==cid and x['status']!='archived'])
c,r=dad.act('oneoff_create',name='Rake leaves',who=None,date=today,min=40,cat='misc',diff='hard',ins='',reward={'type':'money','cents':500})
gid=r['result']['id'];rw=[x for x in lst() if x['trig']['chore']==gid]
check('up for grabs: anyone can earn it',len(rw)==1 and rw[0]['elig']['k']=='all')
dad.act('oneoff_remove',id=gid)
check('removing the chore retires its reward',not [x for x in lst() if x['trig']['chore']==gid and x['status']!='archived'])
dad.act('oneoff_remove',id=cid)
for k,v in [('on',False)]: dad.act('rw_settings',key=k,value=v)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
