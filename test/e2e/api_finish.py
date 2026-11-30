exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
import subprocess
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True)
sql("delete from goal_logs; delete from goals; delete from notes where id like 'goal:%'")
dad,viv,ella=Dev(),Dev(),Dev();dad.pin('1111');viv.pin('3333');ella.pin('4444')
st=dad.state();V=viv.state()['me']['id'];E=ella.state()['me']['id'];today=st['household']['today']
import datetime
def add(d,n):return (datetime.date.fromisoformat(d)+datetime.timedelta(days=n)).isoformat()
# a book: count pages to a total
c,r=viv.act('goal_save',goal={'mode':'finish','kind':'read','name':'Finish Wonder','emoji':'📖','unit':'page','target':300,'due':add(today,20),'why':'Mom loved it'})
check('kid suggests a finish goal',c==200,r.get('error'));book=r['result']['id']
check('parent sees "by" in the idea',any('Finish Wonder' in n['text'] for n in dad.state()['notes']))
check('no date refused',viv.act('goal_save',goal={'mode':'finish','name':'X','emoji':'⭐','unit':'page','target':5})[0]==400)
check('past date refused',viv.act('goal_save',goal={'mode':'finish','name':'X','emoji':'⭐','unit':'page','target':5,'due':add(today,-1)})[0]==400)
check('steps need a step',dad.act('goal_save',goal={'who':E,'mode':'finish','name':'X','emoji':'⭐','unit':'step','steps':[],'due':add(today,5)})[0]==400)
check('parent says yes',dad.act('goal_decide',gid=book,ok=True)[0]==200)
g=[x for x in viv.state()['goals'] if x['id']==book][0]
check('saved as a finish goal',g['mode']=='finish' and g['due']==add(today,20) and g['target']==300 and g['unit']=='page')
check('kid logs 120 pages',viv.act('goal_log',gid=book,amt=120,note='Chapter 1-10')[0]==200)
check('no weekly "met" note for finish goals',not any('met your' in n['text'] for n in viv.state()['notes']))
c,r=viv.act('goal_log',gid=book,amt=180);g=[x for x in viv.state()['goals'] if x['id']==book][0]
check('reaching the total finishes it',r['result'].get('finished') is True and g['status']=='ended' and g['done']==today,g)
check('kid and parent told',any('You finished' in n['text'] for n in viv.state()['notes']) and any('finished' in n['text'] and 'on time' in n['text'] for n in dad.state()['notes']))
check('finished goal cannot be logged',viv.act('goal_log',gid=book,amt=1)[0]==400)
check('kid reopens within a week',viv.act('goal_reopen',gid=book)[0]==200 and [x for x in viv.state()['goals'] if x['id']==book][0]['status']=='active')
viv.act('goal_log',gid=book,amt=1)
# a project: steps to check off
c,r=dad.act('goal_save',goal={'who':E,'mode':'finish','kind':'art','name':'Build a website','emoji':'🛠️','unit':'step','steps':['Pick an idea','Sketch it',' ','Build it'],'due':add(today,30)})
check('parent adds a steps goal',c==200,r.get('error'));web=r['result']['id']
g=[x for x in ella.state()['goals'] if x['id']==web][0]
check('blank steps dropped, target = steps',g['target']==3 and [s['t'] for s in g['steps']]==['Pick an idea','Sketch it','Build it'])
check('Ella told with the date',any('Build a website' in n['text'] and 'by ' in n['text'] for n in ella.state()['notes']))
check('logging an amount on a steps goal refused',ella.act('goal_log',gid=web,amt=1)[0]==400)
check('sibling cannot check',viv.act('goal_step',gid=web,i=0,on=True)[0]==403)
check('check step 1',ella.act('goal_step',gid=web,i=0,on=True)[0]==200)
st=ella.state();g=[x for x in st['goals'] if x['id']==web][0];lg=[l for l in st['glogs'] if l['gid']==web]
check('step dated and logged',g['steps'][0]['d']==today and len(lg)==1 and 'Pick an idea' in lg[0]['note'])
check('uncheck removes the log',ella.act('goal_step',gid=web,i=0,on=False)[0]==200 and not [l for l in ella.state()['glogs'] if l['gid']==web])
ella.act('goal_step',gid=web,i=0,on=True);ella.act('goal_step',gid=web,i=1,on=True)
lid=[l for l in ella.state()['glogs'] if l['gid']==web and 'Sketch' in l['note']][0]['id']
check('removing the entry unchecks the step',ella.act('goal_unlog',id=lid)[0]==200 and not [x for x in ella.state()['goals'] if x['id']==web][0]['steps'][1].get('d'))
ella.act('goal_step',gid=web,i=1,on=True)
# parent edits steps: checked ones stay checked, a new one is added
c,r=dad.act('goal_save',goal={'id':web,'name':'Build my website','emoji':'🛠️','unit':'step','steps':['Pick an idea','Sketch it','Build it','Share it'],'due':add(today,40)})
g=[x for x in ella.state()['goals'] if x['id']==web][0]
check('edit keeps checks, adds a step, moves the date',c==200 and g['target']==4 and [bool(s.get('d')) for s in g['steps']]==[True,True,False,False] and g['due']==add(today,40),(r,g))
c,r=ella.act('goal_step',gid=web,i=2,on=True);c,r=ella.act('goal_step',gid=web,i=3,on=True)
g=[x for x in ella.state()['goals'] if x['id']==web][0]
check('last step finishes it',r['result']['finished'] is True and g['status']=='ended' and g['done']==today)
# achievements
c,r=dad.act('badge_save',badge={'name':'Finisher','emoji':'🏁','stat':'gfin','n':1});check('finish badge saves',c==200,r.get('error'))
c,r=dad.act('badge_save',badge={'name':'Right on time','emoji':'⏱️','stat':'gfint','n':1});check('on-time badge saves',c==200,r.get('error'))
st=dad.state();fk=[b for b in st['badges'] if b['name']=='Finisher'][0]['k'];tk=[b for b in st['badges'] if b['name']=='Right on time'][0]['k']
check('Ella has earned both',st['bv'][E].get(fk)==1 and st['bv'][E].get(tk)==1,st['bv'][E])
check('Vivi finished again after reopening (total was already reached)',st['bv'][V].get(fk)==1)
# weekly achievements ignore finish goals
check('finish goals don\'t count as weeks met',st['bv'][E].get([b for b in st['badges'] if b.get('stat')=='gweeks'][0]['k'],0)==0 if any(b.get('stat')=='gweeks' for b in st['badges']) else True)
for k in [fk,tk]: dad.act('badge_delete',k=k)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
# a goal made by mistake (nothing logged) is deleted outright; one with history is kept
c,r=dad.act('goal_save',goal={'who':V,'name':'Oops','emoji':'⭐','unit':'min','target':10});oid=r['result']['id']
c,r=dad.act('goal_remove',gid=oid)
check('empty goal deleted',c==200 and r['result'].get('deleted') and not any(g['id']==oid for g in dad.state()['goals']) and not any(oid in (n.get('link') or '') for n in viv.state()['notes']))
c,r=dad.act('goal_save',goal={'who':V,'name':'Kept','emoji':'⭐','unit':'min','target':10});kid_=r['result']['id'];viv.act('goal_log',gid=kid_,amt=5)
dad.act('goal_remove',gid=kid_);check('goal with history kept as past',[g['status'] for g in dad.state()['goals'] if g['id']==kid_]==['ended'])
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
# session names and reactions
c,r=dad.act('goal_save',goal={'who':V,'kind':'sport','name':'Soccer','emoji':'⚽','unit':'session','sname':'Practice!','target':3})
sg=r['result']['id'];g=[x for x in viv.state()['goals'] if x['id']==sg][0]
check('session name saved clean',g['sname']=='practice' and any('3 practices a week' in n['text'] for n in viv.state()['notes']),g['sname'])
check('"session" stays blank',dad.act('goal_save',goal={'id':sg,'name':'Soccer','emoji':'⚽','unit':'session','sname':'session','target':3})[0]==200 and [x for x in viv.state()['goals'] if x['id']==sg][0]['sname']=='')
viv.act('goal_log',gid=sg,amt=1,note='Worked on corners')
lid=[l for l in viv.state()['glogs'] if l['gid']==sg][0]['id']
check('kid cannot react',viv.act('goal_react',id=lid,emoji='🎉')[0]==403)
check('odd emoji refused',dad.act('goal_react',id=lid,emoji='💩')[0]==400)
check('parent reacts',dad.act('goal_react',id=lid,emoji='🎉')[0]==200)
st=viv.state();l=[x for x in st['glogs'] if x['id']==lid][0]
check('kid sees it and is told',l['react']=='🎉' and l['rby'] and any('🎉' in n['text'] and 'corners' in n['text'] for n in st['notes']))
check('reaction can be taken back',dad.act('goal_react',id=lid,emoji=None)[0]==200 and not [x for x in viv.state()['glogs'] if x['id']==lid][0]['react'])
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
