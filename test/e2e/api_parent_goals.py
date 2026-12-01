exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv,ella=Dev(),Dev(),Dev();dad.pin('1111');viv.pin('3333');ella.pin('4444')
D=dad.state()['me']['id'];V=viv.state()['me']['id'];E=ella.state()['me']['id']
c,r=dad.act('goal_save',goal={'who':D,'kind':'read','name':'Read before bed','emoji':'📚','unit':'min','target':120})
check('parent makes their own goal',c==200,r.get('error'));dg=r['result']['id']
check('it starts right away',[g['status'] for g in dad.state()['goals'] if g['id']==dg]==['active'])
dad.act('goal_log',gid=dg,amt=30,note='Started Hatchet')
st=viv.state();check('kids see the parent goal and entries',any(g['id']==dg for g in st['goals']) and any(l['gid']==dg for l in st['glogs']))
c,r=viv.act('goal_save',goal={'name':'Piano','emoji':'🎹','unit':'min','target':60});vg=r['result']['id']
check('siblings still can\'t see each other\'s goals',not any(g['id']==vg for g in ella.state()['goals']))
check('kids can\'t log on a parent goal',viv.act('goal_log',gid=dg,amt=10)[0]==403)
lid=[l for l in viv.state()['glogs'] if l['gid']==dg][0]['id']
check('kid cheers dad',viv.act('goal_react',id=lid,emoji='🎉')[0]==200)
check('dad hears about it',any('🎉' in n['text'] and 'Hatchet' in n['text'] for n in dad.state()['notes']))
check('dad can\'t cheer himself',dad.act('goal_react',id=lid,emoji='❤️')[0]==400)
dad.act('goal_decide',gid=vg,ok=True);viv.act('goal_log',gid=vg,amt=10)
vl=[l for l in ella.state()['glogs'] if l['gid']==vg]
check('kids still can\'t see or cheer a sibling\'s entry',not vl)
vlid=[l for l in viv.state()['glogs'] if l['gid']==vg][0]['id']
check('a kid can\'t react to a sibling\'s entry',ella.act('goal_react',id=vlid,emoji='🎉')[0]==403)
dad.act('goal_remove',gid=dg);dad.act('goal_remove',gid=vg)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
