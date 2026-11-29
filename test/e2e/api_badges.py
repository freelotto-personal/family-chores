exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
dad.act('badge_reset')
st=dad.state();V=viv.state()['me']['id']
check('standard set has 13 personal + 5 family',len([b for b in st['badges'] if b['scope']=='person'])==13 and len([b for b in st['badges'] if b['scope']=='family'])==5)
check('progress sent for everyone',V in st['bv'] and 'c25' in st['bv'][V] and 'f100' in st['fbv'])
check('kid cannot edit',viv.act('badge_save',badge={'name':'x','emoji':'🌟','stat':'total','n':1})[0]==403)
check('needs a name',dad.act('badge_save',badge={'name':'','emoji':'🌟','stat':'total','n':1})[0]==400)
check('emoji must be an emoji',dad.act('badge_save',badge={'name':'X','emoji':'<b>','stat':'total','n':1})[0]==400)
done_names={}
for o in st['occs']:
    if o['who']==V and o['status']=='done':
        c=[c for c in st['chores'] if c['id']==o['cid']]
        if c: done_names[c[0]['name']]=done_names.get(c[0]['name'],0)+1
name=max(done_names,key=done_names.get) if done_names else None
c,r=dad.act('badge_save',badge={'name':'Pro','emoji':'🧺','stat':'chore','chore':name,'n':1,'d':'Did it once'})
check('add a chore badge',c==200,r.get('error'))
st=dad.state();nb=[b for b in st['badges'] if b['name']=='Pro'][0]
check('new badge saved with emoji and chore',nb['emoji']=='🧺' and nb['chore']==name and nb['scope']=='person')
check('chore badge counts past chores',st['bv'][V][nb['k']]>=1,(name,st['bv'][V].get(nb['k'])))
c,r=dad.act('badge_save',badge={**nb,'n':5000,'name':'Pro max'});st=dad.state()
check('edit keeps the same badge',[b['name'] for b in st['badges'] if b['k']==nb['k']]==['Pro max'])
c,r=dad.act('badge_save',badge={'name':'Kitchen hero','emoji':'🍽️','stat':'cat','cat':'kitchen','n':3});check('area badge',c==200,r.get('error'))
c,r=dad.act('badge_save',badge={'name':'Fam hours','emoji':'⏰','stat':'fhours','n':2});st=dad.state()
fb=[b for b in st['badges'] if b['name']=='Fam hours'][0];check('family milestone',fb['scope']=='family' and fb['k'] in st['fbv'])
ks=[b['k'] for b in st['badges'] if b['scope']=='person'];i=ks.index(nb['k'])
dad.act('badge_move',k=nb['k'],dir='up');ks2=[b['k'] for b in dad.state()['badges'] if b['scope']=='person'];check('move up',ks2.index(nb['k'])==i-1)
# a reward tied to a badge protects it
c,r=dad.act('rw_save',reward={'type':'experience','name':'BadgeTreat','scope':'indiv','trig':{'k':'badge','badge':nb['k']},'elig':{'k':'all'},'approval':'auto'})
if c==200:
    check('cannot remove a badge a reward uses',dad.act('badge_delete',k=nb['k'])[0]==400)
    rid=[x for x in dad.state()['rewards']['list'] if x['name']=='BadgeTreat'][0]['id'];dad.act('rw_status',id=rid,status='archived')
else: print('  (reward save skipped:',r.get('error'),')')
check('remove',dad.act('badge_delete',k=nb['k'])[0]==200 and not [b for b in dad.state()['badges'] if b['k']==nb['k']])
check('reset',dad.act('badge_reset')[0]==200 and len(dad.state()['badges'])==18)
# moving a personal badge added after the family ones still moves it within personal badges
dad.act('badge_save',badge={'name':'Late add','emoji':'🎯','stat':'total','n':7})
st=dad.state();per=[b['k'] for b in st['badges'] if b['scope']=='person'];k=per[-1]
dad.act('badge_move',k=k,dir='up');per2=[b['k'] for b in dad.state()['badges'] if b['scope']=='person']
check('move skips the other section',per2.index(k)==len(per)-2,per2[-3:])
dad.act('badge_reset')
print(f'{ok} passed, {len(bad)} failed')
[print(' FAIL',b) for b in bad]
