exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
st=dad.state();today=st['household']['today'];kids=[m['id'] for m in st['members'] if m['role']!='admin' and m.get('active',True)]
import datetime
start=(datetime.date.fromisoformat(today)+datetime.timedelta(days=2)).isoformat()
c,r=dad.act('chore_save',id=None,chore={'name':'Clip nails','cat':'misc','min':10,'diff':'easy','subs':[],'ins':'','rule':{'k':'monthly','day':int(start[8:])},'who':kids[0],'whos':kids,'start':start,'flex':True,'policy':'keep'})
check('one chore per kid',c==200 and len(r['result']['ids'])==len(kids),r.get('error'))
ch=[x for x in dad.state()['chores'] if x['name']=='Clip nails' and x['status']!='archived']
grp={x['grp'] for x in ch}
check('linked in one group, each with their own person',len(ch)==len(kids) and len(grp)==1 and None not in grp and sorted(x['who'] for x in ch)==sorted(kids))
st=dad.state();occs=list(st['occs'].values()) if isinstance(st['occs'],dict) else st['occs']
mine=[o for o in occs if o['cid'] in [x['id'] for x in ch]]
check('each kid gets their own to-do on the start day',len(mine)==len(kids) and all(o['due']==start for o in mine),[(o['who'],o['due']) for o in mine])
first=ch[0]
d={'name':'Clip nails','cat':'misc','min':15,'diff':'easy','subs':[],'ins':'','rule':{'k':'biweekly','d':[1]},'who':first['who'],'start':start,'flex':True,'policy':'keep'}
c,r=dad.act('chore_save',id=first['id'],chore=d,group=True)
ch2=[x for x in dad.state()['chores'] if x['grp'] in grp]
check('apply to all: every copy changes, people stay',c==200 and all(x['min']==15 and x['rule']['k']=='biweekly' for x in ch2) and sorted(x['who'] for x in ch2)==sorted(kids))
d['min']=20
dad.act('chore_save',id=first['id'],chore=d,group=False)
ch3={x['id']:x for x in dad.state()['chores'] if x['grp'] in grp}
check('just this one: others stay',ch3[first['id']]['min']==20 and all(x['min']==15 for k,x in ch3.items() if k!=first['id']))
check('a kid can\'t do it',viv.act('chore_save',id=None,chore={**d,'whos':kids})[0]==403)
for x in ch3.values(): dad.act('chore_archive',id=x['id'])
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
