import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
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
    V=await pg.evaluate("active().find(m=>m.name==='Vivi').id");D=await pg.evaluate("state.me")
    r1=await pg.evaluate(f"act('oneoff_create',{{name:'Check test kid',who:'{V}',date:TODAY,min:5,cat:'misc',diff:'easy',ins:'',required:true}})")
    r2=await pg.evaluate(f"act('oneoff_create',{{name:'Check test dad',who:'{D}',date:TODAY,min:5,cat:'misc',diff:'easy',ins:'',required:true}})")
    await pg.wait_for_timeout(500)
    await pg.evaluate(f"state.toast=null;state.tab='family';A.member({{id:'{V}'}})");await pg.wait_for_timeout(300)
    oid=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='Check test kid'&&o.status==='open').id")
    c=pg.locator(f'[data-a=check][data-id="{oid}"]').first;await c.scroll_into_view_if_needed();await c.click();await pg.wait_for_timeout(300)
    print('after 1st tap:',await pg.evaluate(f"occs['{oid}'].status"),'|',await pg.locator(f'.check.sure[data-id="{oid}"]').first.inner_text())
    await pg.screenshot(path='/tmp/ck.png')
    await pg.wait_for_timeout(4300);print('resets after a pause:',await pg.locator('.check.sure').count()==0)
    c=pg.locator(f'[data-a=check][data-id="{oid}"]').first;await c.click();await pg.wait_for_timeout(200);await pg.locator(f'.check.sure[data-id="{oid}"]').first.click();await pg.wait_for_timeout(900)
    print('two taps ->',await pg.evaluate(f"occs['{oid}'].status"),'| undo offered:',await pg.locator('.toast [data-a=undo]').count())
    await pg.click('.toast [data-a=undo]');await pg.wait_for_timeout(900);print('undo ->',await pg.evaluate(f"occs['{oid}'].status"))
    await pg.evaluate(f"state.toast=null;A.member({{id:'{D}'}})");await pg.wait_for_timeout(300)
    did=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='Check test dad'&&o.status==='open').id")
    await pg.locator(f'[data-a=check][data-id="{did}"]').first.click();await pg.wait_for_timeout(900)
    print('own chore, one tap ->',await pg.evaluate(f"occs['{did}'].status"))
    for n in ['Check test kid','Check test dad']:
      cid=await pg.evaluate(f"(vols.find(v=>v.name==='{n}')||{{}}).id")
      if cid: await pg.evaluate(f"act('oneoff_remove',{{id:'{cid}'}})")
    await pg.wait_for_timeout(400);print(errs or 'no errors');await b.close()
asyncio.run(main())
