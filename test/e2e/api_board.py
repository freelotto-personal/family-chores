exec(open('api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
st=dad.state();today=st['household']['today'];V=viv.state()['me']['id']
E=[m['id'] for m in st['members'] if m['name']=='Ella'][0]
pick=lambda st:[x for x in st['chores'] if x['kind']=='recurring' and x['status']=='active' and x['who']==V and x['rule']['k']=='weekly']
if not pick(st): dad.act('chore_save',chore={'name':'Board test chore','who':V,'rule':{'k':'weekly','d':[2]},'min':10,'diff':'easy','cat':'misc','subs':[],'ins':''});st=dad.state()
c=pick(st)[0]
check('kid cannot bulk edit',viv.act('chore_bulk',changes=[{'id':c['id'],'rule':{'k':'weekly','d':[0]}}])[0]==403)
code,r=dad.act('chore_bulk',from_='x',changes=[{'id':c['id'],'rule':{'k':'weekly','d':[0,3]},'who':E}])
check('bulk save',code==200,r.get('error'));frm=r['result']['from']
st=dad.state();c2=[x for x in st['chores'] if x['id']==c['id']][0]
check('rule and person saved',c2['rule']=={'k':'weekly','d':[0,3]} and c2['who']==E,c2)
fut=[o for o in st['occs'] if o['cid']==c['id'] and o['due']>=frm]
import datetime
dows=sorted({datetime.date.fromisoformat(o['due']).weekday() for o in fut})
check('upcoming to-dos rebuilt on Mon/Thu for Ella',dows==[0,3] and all(o['who']==E for o in fut),(dows,[o['who']==E for o in fut]))
before=[o for o in st['occs'] if o['cid']==c['id'] and o['due']<frm]
check('earlier to-dos untouched',all(o['who']==V for o in before),len(before))
check('no days refused',dad.act('chore_bulk',changes=[{'id':c['id'],'rule':{'k':'weekly','d':[]}}])[0]==400)
dad.act('chore_bulk',changes=[{'id':c['id'],'rule':c['rule'],'who':V}])  # put it back
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',b) for b in bad]
