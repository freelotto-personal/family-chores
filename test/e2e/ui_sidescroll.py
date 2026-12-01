import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':375,'height':812},has_touch=False)).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("state.toast=null;state.tab='schedule';render()");await pg.wait_for_timeout(300)
    row=pg.locator('main .chips').first
    print('chip row scrolls:',await row.evaluate("e=>[e.scrollWidth,e.clientWidth]"))
    await row.evaluate("e=>e.scrollLeft=e.scrollWidth");await pg.wait_for_timeout(100)
    before=await row.evaluate("e=>e.scrollLeft")
    last=row.locator('.chip').last;name=await last.inner_text();await last.click();await pg.wait_for_timeout(300)
    row=pg.locator('main .chips').first
    after=await row.evaluate("e=>e.scrollLeft");vis=await row.evaluate("e=>{const c=e.querySelector('.on');const l=c.offsetLeft-e.offsetLeft;return l>=e.scrollLeft-1&&l+c.offsetWidth<=e.scrollLeft+e.clientWidth+1}")
    print('picked',name.strip(),'| scroll before/after:',before,after,'| picked chip visible:',vis)
    await pg.screenshot(path='/tmp/sx.png',clip={'x':0,'y':0,'width':375,'height':300})
    print(errs or 'no errors');await b.close()
asyncio.run(main())
