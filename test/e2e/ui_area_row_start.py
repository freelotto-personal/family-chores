import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    adm,kid=await pg.evaluate("[active().find(m=>m.role==='admin').id,active().find(m=>m.role!=='admin').id]")
    await pg.evaluate(f"state.me='{adm}';state.tab='schedule';state.filter='{kid}';render();0");await pg.wait_for_timeout(300)
    await pg.locator('main .addrow').first.click();await pg.wait_for_timeout(400)
    await pg.click('.sheet [data-a=dayrepeat]');await pg.wait_for_timeout(500)
    sl=lambda: pg.evaluate("(()=>{const e=document.querySelector('.cw-cats');return e?[Math.round(e.scrollLeft),e.scrollWidth>e.clientWidth]:null})()")
    print('new chore area row scroll:',await sl())
    await pg.fill('.sheet [data-cw=name]','Vacuum bedroom');await pg.wait_for_timeout(200)
    await pg.evaluate("renderLayer();0");await pg.wait_for_timeout(200)
    print('after typing name (cat guess):',await pg.evaluate("state.sheet.d.cat"),await sl())
    await pg.click('.cw-cats [data-id=misc]');await pg.wait_for_timeout(300)
    print('after picking Other:',await sl())
    print(errs or 'no errors');await b.close()
asyncio.run(main())
