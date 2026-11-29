exec(open('api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True,check=True)
sql("delete from occurrences where chore_id in (select id from chores where name like 'IMP %'); delete from chores where name like 'IMP %'")
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
st=dad.state();V=viv.state()['me']['id'];today=st['household']['today']
before=len([c for c in st['chores'] if c['status']=='active' and c['kind']=='recurring'])
rows=[{'name':'IMP Clean bathroom','who':V,'rule':{'k':'weekly','d':[5]},'min':30,'diff':'medium','cat':'bathroom','subs':['Mirror','Sink'],'ins':'Blue spray'},
      {'name':'IMP Garage','who':V,'rule':{'k':'monthly','nth':1,'weekday':5},'min':60,'cat':'maint'}]
check('kid cannot import',viv.act('chore_import',chores=rows)[0]==403)
check('missing person refused',dad.act('chore_import',chores=[{**rows[0],'who':''}])[0]==400)
check('no days refused',dad.act('chore_import',chores=[{**rows[0],'rule':{'k':'weekly','d':[]}}])[0]==400)
c,r=dad.act('chore_import',chores=rows,mode='add');check('add import',c==200 and r['result']['count']==2,r.get('error'))
st=dad.state();imp=[x for x in st['chores'] if x['name'].startswith('IMP ')]
check('imported with steps and notes',imp and imp[0]['subs']==['Mirror','Sink'] and imp[0]['ins']=='Blue spray',imp[:1])
check('to-dos generated',any(o['cid']==imp[0]['id'] for o in st['occs']))
check('existing kept on add',len([c for c in st['chores'] if c['status']=='active' and c['kind']=='recurring'])==before+2)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',b) for b in bad]
sql("update chores set status='archived' where name like 'IMP %'; update occurrences set status='canceled' where chore_id in (select id from chores where name like 'IMP %') and status='open'")
