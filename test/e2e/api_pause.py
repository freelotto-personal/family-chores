exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
import datetime
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
st=dad.state();today=st['household']['today'];V=viv.state()['me']['id']
d=lambda n:(datetime.date.fromisoformat(today)+datetime.timedelta(days=n)).isoformat()
def orphans():
    s=dad.state();ch={c['id']:c for c in s['chores']}
    return [o for o in s['occs'] if o['status']=='open' and o['due']>=today and ch.get(o['cid'],{}).get('kind')=='recurring' and (ch[o['cid']]['status']!='active' or ch[o['cid']]['who']!=o['origWho'])]
# 1) pause → archive a chore → remove pause
mk=lambda n,days:dad.act('chore_save',chore={'name':n,'who':V,'rule':{'k':'daily'},'min':5,'diff':'easy','cat':'misc','subs':[],'ins':''})[1]['result']['id']
c1=mk('PZ Archive me',7)
check('pause created',dad.act('pause_create',**{'from':d(1),'to':d(4),'label':'PZ trip'})[0]==200)
check('archive during pause',dad.act('chore_archive',id=c1)[0]==200)
pz=[p for p in dad.state()['pauses'] if p['label']=='PZ trip'][0]
check('remove pause',dad.act('pause_delete',id=pz['id'])[0]==200)
check('no to-dos came back for the archived chore',not [o for o in orphans() if o['cid']==c1])
# 2) pause → replace via import → remove pause
dad.act('pause_create',**{'from':d(1),'to':d(4),'label':'PZ trip2'})
c,r=dad.act('chore_import',mode='replace',chores=[{'name':'PZ New','who':V,'rule':{'k':'daily'},'min':5,'cat':'misc'}])
check('replace import',c==200,r.get('error'))
pz=[p for p in dad.state()['pauses'] if p['label']=='PZ trip2'][0];dad.act('pause_delete',id=pz['id'])
o=orphans();check('no old to-dos came back after replace',not o,[x['due'] for x in o][:5])
s=dad.state();new=[c for c in s['chores'] if c['name']=='PZ New'][0]
check('new chore has open to-dos on the unpaused days',len([x for x in s['occs'] if x['cid']==new['id'] and x['status']=='open' and d(1)<=x['due']<=d(4)])==4)
# 3) pause → board moves a chore to Ella → remove pause
E=[m for m in s['members'] if m['name']=='Ella'][0]['id']
dad.act('pause_create',**{'from':d(1),'to':d(4),'label':'PZ trip3'})
check('board move during pause',dad.act('chore_bulk',**{'from':'today','changes':[{'id':new['id'],'who':E}]})[0]==200)
pz=[p for p in dad.state()['pauses'] if p['label']=='PZ trip3'][0];dad.act('pause_delete',id=pz['id'])
s=dad.state();mine=[x for x in s['occs'] if x['cid']==new['id'] and x['status']=='open' and d(1)<=x['due']<=d(4)]
check('after unpause the days belong to Ella only',len(mine)==4 and all(x['who']==E for x in mine),[(x['due'],x['who']==E) for x in mine])
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',b) for b in bad]
