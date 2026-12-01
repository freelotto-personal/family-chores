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
    for d in '3333':
      await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(900)
    await pg.evaluate("state.toast=null;state.tab='notifications';render();scrollTo(0,0)");await pg.wait_for_timeout(400)
    print('key loaded:',await pg.evaluate("!!(PUSH&&PUSH.key)"),'| gear gone:',await pg.locator('.hgear').count()==0,'| row:',await pg.locator('.pushnudge').inner_text(),'| old card on page:',await pg.locator('main .pushcard').count())
    await pg.screenshot(path='/tmp/n1.png',clip={'x':0,'y':0,'width':390,'height':300})
    await pg.click('.pushnudge');await pg.wait_for_timeout(400)
    print('sheet:',await pg.locator('.sheet h3').inner_text(),'|',(await pg.locator('.sheet .pushcard').inner_text())[:90].replace('\n',' '))
    await pg.screenshot(path='/tmp/n2.png')
    print(errs or 'no errors');await b.close()
asyncio.run(main())
