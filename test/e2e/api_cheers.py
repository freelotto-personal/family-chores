exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv,ella=Dev(),Dev(),Dev();dad.pin('1111');viv.pin('3333');ella.pin('4444')
st=dad.state();D=st['me']['id'];V=viv.state()['me']['id'];E=ella.state()['me']['id'];today=st['household']['today']
c,r=dad.act('oneoff_create',name='Cheer test dishes',who=V,date=today,min=10,cat='misc',diff='easy',ins='',required=True);cid=r['result']['id']
st=viv.state();occs=st['occs'];occs=list(occs.values()) if isinstance(occs,dict) else occs
oid=[o['id'] for o in occs if o.get('cid')==cid][0]
check('can\'t cheer an unfinished chore',dad.act('cheer',kind='chore',target=oid,emoji='❤️')[0]==400)
viv.act('complete',id=oid)
check('sibling can\'t cheer a chore',ella.act('cheer',kind='chore',target=oid,emoji='❤️')[0]==403)
check('kid can\'t cheer own chore',viv.act('cheer',kind='chore',target=oid,emoji='❤️')[0]==403)
check('parent cheers the chore',dad.act('cheer',kind='chore',target=oid,emoji='❤️')[0]==200)
st=viv.state();check('kid sees it',any(c['kind']=='chore' and c['t']==oid and c['by']==D for c in st['cheers']))
check('kid told',any(('cheered your' in x['text'] and 'Cheer test dishes' in x['text']) or 'cheers today' in x['text'] for x in st['notes']))
check('odd emoji refused',dad.act('cheer',kind='chore',target=oid,emoji='💩')[0]==400)
bk=st['badges'][0]['k'] if st.get('badges') else 'x'
check('sibling cheers an achievement',ella.act('cheer',kind='badge',target=f'{bk}:{V}',emoji='🎉')[0]==200)
check('dad cheers it too',dad.act('cheer',kind='badge',target=f'{bk}:{V}',emoji='👏')[0]==200)
notes=[x for x in viv.state()['notes'] if 'Dad' in x['text'] and 'cheer' in x['text']]
check('dad\'s cheers bundle into one note',len(notes)==1 and 'cheers today' in notes[0]['text'],[x['text'] for x in notes])
c,r=viv.act('goal_save',goal={'name':'Cheer goal','emoji':'⭐','unit':'min','target':10});vg=r['result']['id'];dad.act('goal_decide',gid=vg,ok=True)
check('sibling can\'t cheer a goal moment',ella.act('cheer',kind='goal',target=f'{vg}:finished',emoji='🎉')[0]==403)
check('parent cheers a goal moment',dad.act('cheer',kind='goal',target=f'{vg}:4-week streak',emoji='🎉')[0]==200)
c,r=dad.act('goal_save',goal={'who':D,'name':'Dad run','emoji':'🏃','unit':'min','target':60});dg=r['result']['id']
check('kid cheers a parent goal moment',viv.act('cheer',kind='goal',target=f'{dg}:finished',emoji='❤️')[0]==200)
check('take back a cheer',dad.act('cheer',kind='chore',target=oid,emoji=None)[0]==200 and not any(c['kind']=='chore' and c['t']==oid for c in viv.state()['cheers']))
check('can\'t cheer yourself',dad.act('cheer',kind='goal',target=f'{dg}:finished',emoji='❤️')[0]==400)
dad.act('goal_remove',gid=vg);dad.act('goal_remove',gid=dg);dad.act('oneoff_remove',id=cid)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
