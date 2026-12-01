import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    if await pg.evaluate("!!state.me"):
      await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':
      await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(900)
    V=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    r=await pg.evaluate(f"act('chore_save',{{id:null,chore:{{name:'UI steps test',cat:'misc',min:10,diff:'easy',subs:['Mirror','Sink'],ins:'',rule:{{k:'daily'}},who:'{V}',start:TODAY,flex:true,policy:'keep'}}}})");await pg.wait_for_timeout(600)
    oid=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='UI steps test'&&o.due===TODAY).id")
    await pg.evaluate(f"A.open({{id:'{oid}'}})");await pg.wait_for_timeout(400)
    subs=pg.locator('.sheet [data-a=sub]');n=await subs.count()
    for i in range(n):
      await pg.locator('.sheet [data-a=sub]').nth(i).click();await pg.wait_for_timeout(600)
    print('status after all steps:',await pg.evaluate(f"occs['{oid}'].status"),'| toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    btn=pg.locator('.sheet [data-a=complete]');print('button:',await btn.inner_text(),'| ready:',await btn.evaluate("e=>e.classList.contains('ready')"))
    await pg.screenshot(path='/tmp/st.png')
    await btn.click();await pg.wait_for_timeout(900);print('after Mark done:',await pg.evaluate(f"occs['{oid}'].status"))
    cid=await pg.evaluate("chores.find(c=>c.name==='UI steps test').id");await pg.evaluate(f"act('chore_archive',{{id:'{cid}'}})");await pg.wait_for_timeout(400)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
