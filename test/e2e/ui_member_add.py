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
    V=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    await pg.evaluate(f"state.toast=null;state.tab='family';A.member({{id:'{V}'}})");await pg.wait_for_timeout(400)
    r=pg.locator('main .addrow');print('row:',await r.inner_text(),'| old link gone:',await pg.locator('main [data-a=oneoff]').count()==0)
    await r.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/ma.png');await r.click();await pg.wait_for_timeout(300)
    print('sheet:',await pg.locator('.sheet h3').inner_text())
    await pg.click('[data-a=dayonce]');await pg.wait_for_timeout(300);print('one-off for:',await pg.evaluate("state.sheet.draft.who===active().find(m=>m.name==='Vivi').id"),await pg.input_value('#o-date'))
    await pg.evaluate("state.sheet=null;renderLayer()");await r.click();await pg.wait_for_timeout(300);await pg.click('[data-a=dayrepeat]');await pg.wait_for_timeout(300)
    await pg.fill('[data-cw=name]','x');await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);print('repeat skips who:',await pg.locator('.gw-q').inner_text())
    await pg.evaluate("state.sheet=null;renderLayer()")
    await unlock('3333');await pg.evaluate("state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(300)
    print('kid sees add row:',await pg.locator('main .addrow').count())
    print(errs or 'no errors');await b.close()
asyncio.run(main())
