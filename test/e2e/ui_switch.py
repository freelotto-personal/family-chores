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
    kid=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    await pg.evaluate(f"A.member({{id:'{kid}'}})");await pg.wait_for_timeout(400)
    print('chips:',await pg.locator('.pchip').all_inner_texts(),'| current:',await pg.locator('.pchip.on').inner_text())
    await pg.screenshot(path='/tmp/p1.png',clip={'x':0,'y':0,'width':390,'height':260})
    await pg.evaluate("scrollTo(0,500)");await pg.locator('.pchip:not(.on)').first.click();await pg.wait_for_timeout(400)
    print('switched to:',await pg.locator('.top h1').inner_text(),'| scrollY:',await pg.evaluate('scrollY'))
    await pg.evaluate("state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(200)
    print('on My Chores:',await pg.locator('.pswitch').count())
    print(errs or 'no errors');await b.close()
asyncio.run(main())
