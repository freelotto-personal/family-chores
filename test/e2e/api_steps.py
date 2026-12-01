exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
st=dad.state();today=st['household']['today'];V=viv.state()['me']['id']
import datetime;wd=(datetime.date.fromisoformat(today).weekday())
c,r=dad.act('chore_save',id=None,chore={'name':'Steps test','cat':'misc','min':10,'diff':'easy','subs':['One','Two'],'ins':'','rule':{'k':'weekly','d':[wd]},'who':V,'start':today,'flex':True,'policy':'keep'})
cid=r['result']['id']
def occ(dev):
  s=dev.state()['occs'];s=list(s.values()) if isinstance(s,dict) else s
  return [o for o in s if o['cid']==cid and o['due']==today][0]
o=occ(dad)
dad.act('sub',id=o['id'],i=0);c,r=dad.act('sub',id=o['id'],i=1)
o=occ(dad);check('parent ticking every step leaves it open',o['status']=='open' and r['result'].get('allSteps') is True,(o['status'],r.get('result')))
c,r=dad.act('complete',id=o['id']);check('parent marks it done',occ(dad)['status']=='done')
dad.act('uncomplete',id=o['id']);o=occ(viv)
for i,v in enumerate(o['subs']):
  if v: viv.act('sub',id=o['id'],i=i)
print('after reset:',occ(viv)['status'],occ(viv)['subs'])
viv.act('sub',id=o['id'],i=0);c,r=viv.act('sub',id=o['id'],i=1);print('kid last step:',c,r.get('error'),r.get('result'))
check('kid ticking the last step finishes it',occ(viv)['status']=='done')
dad.act('chore_archive',id=cid)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
