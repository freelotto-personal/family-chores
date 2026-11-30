exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333');V=viv.state()['me']['id']
st=dad.state();today=st['household']['today']
import datetime;tom=(datetime.date.fromisoformat(today)+datetime.timedelta(days=1)).isoformat()
# a goal with entries and an assigned one-time chore, so there's something to keep and something to erase
c,r=dad.act('goal_save',goal={'who':V,'kind':'read','name':'Fresh read','emoji':'📚','unit':'min','target':30});gid=r['result']['id'];viv.act('goal_log',gid=gid,amt=20)
print('  oneoff:',dad.act('oneoff_create',name='Fresh one-time',who=V,date=today,required=True,cat='misc',min=5)[0])
check('kid cannot start fresh',viv.act('fresh_start')[0]==403)
c,r=dad.act('fresh_start');cn=r['result']['counts']
check('preview counts, nothing erased yet',c==200 and r['result']['from']==tom and cn['todos']>0 and len(dad.state()['occs'])>0,cn)
print('  would erase:',{k:cn[k] for k in ['todos','done','trades','notes','activity','goal_entries','awards','money_lines']},'keep:',cn['chores'],'chores',cn['goals'],'goals')
c,r=dad.act('fresh_start',confirm=True);check('start fresh',c==200,r.get('error'))
st=dad.state();occ=st['occs']
check('no past or today to-dos',all(o['due']>=tom for o in occ),[o['due'] for o in occ if o['due']<tom][:5])
check('new to-dos start tomorrow',any(o['due']==tom for o in occ))
check('nothing marked done',not any(o['status']=='done' for o in occ))
check('chores start tomorrow',all(c['start']==tom for c in st['chores'] if c['kind']=='recurring' and c['status']=='active'))
g=[x for x in st['goals'] if x['name']=='Fresh read'][0]
check('goal kept, starts tomorrow, entries gone',g['status']=='active' and g['start']==tom and not [l for l in st['glogs'] if l['gid']==gid])
oo=[v for v in st['chores'] if v['kind']=='oneoff' and v['name']=='Fresh one-time'][0]
check('assigned one-time chore moved to tomorrow with its to-do',oo['rule']['date']==tom and any(o['cid']==oo['id'] and o['due']==tom for o in occ))
check('no notifications or trades',st['notes']==[] and st['trades']==[])
check('activity only says it started fresh',len(st['log'])==1 and 'started fresh' in st['log'][0]['text'])
check('streaks and totals back to zero',all(s['total']==0 and s['streak']==0 for s in st['stats'].values()))
check('reward balances zero',all(v.get('balance',0)==0 for v in (st['rewards'].get('money') or {}).values()))
check('people and PINs kept',viv.state()['me']['id']==V)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
