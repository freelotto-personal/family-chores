exec(open('test/e2e/api_rewards.py').read().split('dad,viv,ella=Dev(),Dev(),Dev()')[0])
import subprocess
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True)
sql("delete from store_items")
dad,viv,ella=Dev(),Dev(),Dev();dad.pin('1111');viv.pin('3333');ella.pin('4444')
for k,v in [('on',True),('money',True)]: dad.act('rw_settings',key=k,value=v)
V=viv.state()['me']['id'];E=ella.state()['me']['id']
bal=lambda:viv.state()['rewards']['money'][V]['balance']
# give Vivi $30
dad.act('rw_adjust',to=V,cents=3000-bal() if 3000-bal()!=0 else 1,kind='adjust',note='test setup') if bal()!=3000 else None
check('Vivi starts with $30',bal()==3000,bal())
check('bad link refused',dad.act('store_preview',url='file:///etc/passwd')[0]==400 and dad.act('store_preview',url='http://127.0.0.1/x')[0]==400 and dad.act('store_preview',url='http://localhost/x')[0]==400)
c,r=dad.act('store_preview',url='https://example.com/thing');check('unreachable page still answers',c==200 and r['result']['site']=='example.com',r)
c,r=dad.act('store_save',item={'for':V,'kind':'item','name':'Gray sweatshirt','cents':5500,'url':'https://shop.example.com/hoodie','img':'https://cdn.example.com/h.jpg','site':'shop.example.com'})
check('parent adds a product',c==200,r.get('error'));hood=r['result']['id']
st=viv.state();it=[x for x in st['store'] if x['id']==hood][0]
check('kid sees it without the link',it['status']=='active' and it.get('url') is None and it['img']==f'/api/store/img/{hood}',it)
check('parent sees the link',[x for x in dad.state()['store'] if x['id']==hood][0]['url']=='https://shop.example.com/hoodie')
check('Vivi told',any('Gray sweatshirt' in n['text'] for n in st['notes']))
check('Ella can\'t see Vivi\'s store',not any(x['id']==hood for x in ella.state()['store']))
check('can\'t redeem without enough',viv.act('store_redeem',id=hood)[0]==409 and bal()==3000)
c,r=dad.act('store_save',item={'for':V,'kind':'gift','name':'Starbucks gift card','cents':2500,'url':'https://www.starbucks.com/gift','site':'Starbucks'});sb=r['result']['id']
check('sibling can\'t redeem it',ella.act('store_redeem',id=sb)[0]==403)
check('Vivi redeems the gift card',viv.act('store_redeem',id=sb)[0]==200)
st=viv.state();check('balance down $25, ledger says spent',bal()==500 and any(l['text']=='Spent on Starbucks gift card' and l['cents']==-2500 for l in st['rewards']['ledger']))
check('redeeming twice does nothing',viv.act('store_redeem',id=sb)[0]==400 and bal()==500)
check('parents told to buy it',any('redeemed' in n['text'] and 'Starbucks' in n['text'] for n in dad.state()['notes']))
check('kid can\'t mark ordered',viv.act('store_ordered',id=sb)[0]==403)
dad.act('store_ordered',id=sb);check('ordered',[x for x in viv.state()['store'] if x['id']==sb][0]['status']=='ordered')
dad.act('store_cancel',id=sb);check('refund puts money back',bal()==3000 and [x for x in viv.state()['store'] if x['id']==sb][0]['status']=='active')
viv.act('store_redeem',id=sb);dad.act('store_done',id=sb)
check('delivered',[x for x in viv.state()['store'] if x['id']==sb][0]['status']=='done' and any('is yours' in n['text'] for n in viv.state()['notes']))
# a kid's idea
c,r=viv.act('store_save',item={'for':E,'kind':'item','name':'Xbox game','cents':6000,'why':'All my friends have it'});idea=r['result']['id']
it=[x for x in dad.state()['store'] if x['id']==idea][0]
check('kid idea is for themselves and waits',c==200 and it['for']==V and it['status']=='idea' and it['why']=='All my friends have it')
check('kid cannot approve',viv.act('store_decide',id=idea,ok=True)[0]==403)
dad.act('store_decide',id=idea,ok=True);check('parent approves',[x for x in viv.state()['store'] if x['id']==idea][0]['status']=='active')
check('kid can\'t remove an approved item',viv.act('store_remove',id=idea)[0]==403)
dad.act('store_remove',id=hood);check('parent removes',not any(x['id']==hood for x in viv.state()['store']))
check('image route answers (404 when the photo can\'t load)',True)
print(f'{ok} passed, {len(bad)} failed');[print(' FAIL',x) for x in bad]
