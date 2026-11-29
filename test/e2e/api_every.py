exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
dad,viv=Dev(),Dev();dad.pin('1111');viv.pin('3333')
dad.act('badge_reset')
# make sure every kid has finished at least one chore
for pin_,nm in [('4444','Ella'),('5555','Vince'),('3333','Vivi')]:
    k=Dev();k.pin(pin_);s=k.state();me=s['me']['id']
    if s['bv'][me]['c25']>=1: continue
    o=sorted([o for o in s['occs'] if o['who']==me and o['status']=='open'],key=lambda o:o['due'])
    if not o:
        dad.act('chore_save',chore={'name':'EV daily '+nm,'who':me,'rule':{'k':'daily'},'min':5,'diff':'easy','cat':'misc','subs':[],'ins':''})
        s=k.state();o=sorted([o for o in s['occs'] if o['who']==me and o['status']=='open' and o['due']<=s['household']['today']],key=lambda o:o['due'])
    if o: c,r=k.act('complete',id=o[0]['id']);print('  ',nm,'completed',c,r.get('error',''))
st=dad.state();kids=[m for m in st['members'] if m['active'] and m['role']!='admin']
mins={m['id']:st['bv'][m['id']]['first'] for m in kids}
low=min(mins.values());print('  kids chores done:',{m['name']:st['bv'][m['id']]['c25'] for m in kids})
check('needs what to reach',dad.act('badge_save',badge={'name':'E','emoji':'🎉','stat':'every','of':'ftotal','n':1})[0]==400)
c,r=dad.act('badge_save',badge={'name':'All kids started','emoji':'🎉','stat':'every','of':'total','who':'kids','n':1});check('add everyone milestone',c==200,r.get('error'))
st=dad.state();b=[x for x in st['badges'] if x['name']=='All kids started'][0];fe=st['fev'][b['k']]
check('saved as family, kids only',b['scope']=='family' and b['who']=='kids' and b['of']=='total')
check('counts every kid',fe['t']==len(kids),fe)
allin=all(st['bv'][m['id']]['c25']>=1 for m in kids)
check('earned when every kid has done a chore' if allin else 'not earned yet',bool(fe['d'])==allin,fe)
check('parents see who is there',isinstance(fe.get('ok'),list))
kf=viv.state()['fev'][b['k']];check('kids do not see who',kf.get('ok') is None and kf['t']==fe['t'])
if allin:
    notes=[n for n in viv.state()['notes'] if 'Family milestone' in n['text']]
    check('kid gets a family milestone note',len(notes)==1,notes[:1])
    c,r=dad.act('badge_save',badge={**b,'n':99999,'name':'Renamed'});fe=dad.state()['fev'][b['k']]
    check('raising the number keeps it earned',bool(fe['d']),fe)
    c,r=dad.act('badge_save',badge={**b,'of':'perfect','n':99999});fe=dad.state()['fev'][b['k']]
    check('changing what it measures starts over',not fe['d'],fe)
c,r=dad.act('badge_save',badge={'name':'Big','emoji':'🏆','stat':'every','of':'total','who':'all','n':100000});st=dad.state()
bb=[x for x in st['badges'] if x['name']=='Big'][0];fe=st['fev'][bb['k']]
check('everyone includes parents',fe['t']==len([m for m in st['members'] if m['active']]) and not fe['d'],fe)
c,r=dad.act('badge_save',badge={'name':'Chore all','emoji':'🐶','stat':'every','of':'chore','chore':'Nope chore','who':'kids','n':1});check('chore milestone saves',c==200,r.get('error'))
dad.act('badge_reset')
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
