import asyncio,time
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[];calls=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    async def unlock(pin):
      if await pg.evaluate("!!state.me"):
        await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
      await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
      for d in pin:
        await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
      await pg.wait_for_timeout(900)
    await unlock('1111')
    V=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    await pg.evaluate(f"act('chore_save',{{id:null,chore:{{name:'Fast steps',cat:'misc',min:10,diff:'easy',subs:['A','B','C'],ins:'',rule:{{k:'daily'}},who:'{V}',start:TODAY,flex:true,policy:'keep'}}}})")
    await pg.evaluate(f"act('oneoff_create',{{name:'Fast check',who:'{V}',date:TODAY,min:5,cat:'misc',diff:'easy',ins:'',required:true}})");await pg.wait_for_timeout(600)
    await unlock('3333')
    oid=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='Fast steps'&&o.due===TODAY).id")
    async def slow(route):
      calls.append(time.time());await asyncio.sleep(1.2);await route.continue_()
    await pg.route('**/api/action',slow)
    await pg.evaluate(f"A.open({{id:'{oid}'}})");await pg.wait_for_timeout(300)
    for i in range(2):
      await pg.locator('.sheet [data-a=sub]').nth(i).click();await pg.wait_for_timeout(60)
    print('2 quick taps shown at once:',await pg.evaluate(f"occs['{oid}'].subs"))
    await pg.locator('.sheet [data-a=sub]').nth(2).click();await pg.wait_for_timeout(80)
    print('last step -> done instantly:',await pg.evaluate(f"occs['{oid}'].status"),'| toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.wait_for_timeout(5000)
    print('saved in order, server agrees:',await pg.evaluate(f"occs['{oid}'].status"),await pg.evaluate(f"occs['{oid}'].subs"),'| requests:',len(calls))
    fid=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='Fast check'&&o.status==='open').id")
    await pg.evaluate("state.toast=null;state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(200)
    await pg.locator(f'[data-a=check][data-id="{fid}"]').first.click();await pg.wait_for_timeout(80)
    print('circle -> done instantly:',await pg.evaluate(f"occs['{fid}'].status"))
    await pg.click('.toast [data-a=undo]');await pg.wait_for_timeout(80);print('undo instant:',await pg.evaluate(f"occs['{fid}'].status"))
    await pg.wait_for_timeout(4500);print('after saves settle:',await pg.evaluate(f"occs['{fid}'].status"))
    await pg.unroute('**/api/action')
    # a failed save is undone
    async def fail(route): await route.fulfill(status=409,content_type='application/json',body='{"error":"Someone else just changed this chore. Refresh and try again."}')
    await pg.route('**/api/action',fail)
    await pg.locator(f'[data-a=check][data-id="{fid}"]').first.click();await pg.wait_for_timeout(600)
    print('failed save rolls back:',await pg.evaluate(f"occs['{fid}'].status"),'|',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.unroute('**/api/action')
    await unlock('1111')
    for n in ['Fast steps']:
      cid=await pg.evaluate(f"chores.find(c=>c.name==='{n}').id");await pg.evaluate(f"act('chore_archive',{{id:'{cid}'}})")
    cid=await pg.evaluate("(vols.find(v=>v.name==='Fast check')||{}).id");await pg.evaluate(f"act('oneoff_remove',{{id:'{cid}'}})");await pg.wait_for_timeout(400)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
