exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
import subprocess
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True)
sql("delete from goal_logs; delete from goals; delete from notes where id like 'goal:%'")
dad,viv,ella,lock=Dev(),Dev(),Dev(),Dev();dad.pin('1111');viv.pin('3333');ella.pin('4444')
st=dad.state();V=viv.state()['me']['id'];E=ella.state()['me']['id'];today=st['household']['today']
check('goals on',st['household']['rules'].get('goals') is True and st['goals']==[])
c,r=viv.act('goal_save',goal={'kind':'read','name':'Read','emoji':'📚','unit':'min','target':60,'ask':'What are you reading?','why':'I like books'})
check('kid suggests',c==200,r.get('error'));gid=r['result']['id']
check('kid cannot suggest for a sibling',viv.act('goal_save',goal={'who':E,'name':'X','emoji':'⭐','unit':'min','target':5})[0]==403)
check('pending visible to kid',[g['status'] for g in viv.state()['goals']]==['pending'])
check('sibling cannot see it',ella.state()['goals']==[])
check('parent gets the idea',any('suggested a goal' in n['text'] and n['unread'] for n in dad.state()['notes']))
check('kid cannot log a pending goal',viv.act('goal_log',gid=gid,amt=10)[0]==400)
check('kid cannot approve',viv.act('goal_decide',gid=gid,ok=True)[0]==403)
check('parent says yes',dad.act('goal_decide',gid=gid,ok=True)[0]==200)
check('idea note cleared for parents',not any('suggested a goal' in n['text'] and n['unread'] for n in dad.state()['notes']))
check('kid told',any('said yes' in n['text'] for n in viv.state()['notes']))
check('second answer refused',dad.act('goal_decide',gid=gid,ok=True)[0]==409)
c,r=viv.act('goal_log',gid=gid,amt=30,note='Hatchet');check('kid logs',c==200,r.get('error'))
check('sibling cannot log it',ella.act('goal_log',gid=gid,amt=5)[0]==403)
c,r=viv.act('goal_log',gid=gid,amt=75);n=viv.state()['notes']
check('goal met note',any('met your' in x['text'] for x in n))
check('milestone 100 note',any('100 minutes' in x['text'] for x in n),[x['text'] for x in n][:3])
check('parent gets met + note notes',sum(1 for x in dad.state()['notes'] if 'Vivi' in x['text'] and ('met their' in x['text'] or 'Hatchet' in x['text']))>=2)
lid=[l for l in viv.state()['glogs'] if l['amt']==75][0]['id']
check('kid removes own entry',viv.act('goal_unlog',id=lid)[0]==200 and len(viv.state()['glogs'])==1)
check('bad amount refused',viv.act('goal_log',gid=gid,amt=0)[0]==400)
check('parent adds a goal for Ella',dad.act('goal_save',goal={'who':E,'kind':'sport','name':'Soccer practice','emoji':'⚽','unit':'session','target':3,'smin':45})[0]==200)
eg=[g for g in ella.state()['goals']][0];check('Ella told and sees it active',eg['status']=='active' and eg['smin']==45 and any('added a goal' in x['text'] for x in ella.state()['notes']))
check('pause',dad.act('goal_pause',gid=eg['id'],until='2099-01-01')[0]==200 and ella.state()['goals'][0]['status']=='paused')
check('paused goal cannot be logged',ella.act('goal_log',gid=eg['id'],amt=1)[0]==400)
check('resume',dad.act('goal_pause',gid=eg['id'],until=None)[0]==200 and ella.state()['goals'][0]['status']=='active')
check('same-day pause leaves no pause behind',ella.state()['goals'][0]['pauses']==[])
ella.act('goal_log',gid=eg['id'],amt=3)
viv.act('goal_log',gid=gid,amt=40)
# goal achievements counted on the server
c,r=dad.act('badge_save',badge={'name':'Bookworm','emoji':'📚','stat':'gmin','gkind':'read','n':25})
check('goal badge saves',c==200,r.get('error'))
st=dad.state();bk=[b for b in st['badges'] if b['name']=='Bookworm'][0]
check('reading minutes counted',st['bv'][V][bk['k']]==70,st['bv'][V].get(bk['k']))
check('needs a kind',dad.act('badge_save',badge={'name':'X','emoji':'⭐','stat':'gmin','n':5})[0]==400)
c,r=dad.act('badge_save',badge={'name':'Same week','emoji':'🤝','stat':'fgsame','n':1});st=dad.state();sw=[b for b in st['badges'] if b['name']=='Same week'][0]
check('same week counted (both kids met a goal this week)',st['fbv'][sw['k']]==1,st['fbv'].get(sw['k']))
c,r=dad.act('badge_save',badge={'name':'Goal weeks','emoji':'🎯','stat':'gweeks','n':1});st=dad.state();gw=[b for b in st['badges'] if b['name']=='Goal weeks'][0]
check('weeks met counted',st['bv'][V][gw['k']]==1 and st['bv'][E][gw['k']]==1)
check('end goal keeps history',dad.act('goal_remove',gid=gid)[0]==200 and viv.state()['goals'][0]['status']=='ended' and len(viv.state()['glogs'])==2)
check('ended goal cannot be logged',viv.act('goal_log',gid=gid,amt=5)[0]==400)
check('locked screen sees no goals',lock.state().get('goals')==[])
dad.act('rules_save',rules={'goals':False})
check('goals off hides them',viv.state()['goals'] is None and viv.act('goal_save',goal={'name':'X','emoji':'⭐','unit':'min','target':5})[0]==403)
dad.act('rules_save',rules={'goals':True})
for k in [bk['k'],sw['k'],gw['k']]: dad.act('badge_delete',k=k)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
