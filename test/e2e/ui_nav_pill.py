import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("state.tab='family';render()");await pg.wait_for_timeout(300)
    pos=lambda:pg.evaluate("(()=>{const r=document.querySelector('.navpill').getBoundingClientRect();return Math.round(r.left)})()")
    print('pill under Family:',await pos())
    await pg.click('.nav button:has-text("Achievements")');await pg.wait_for_timeout(120)
    mid=await pos();await pg.screenshot(path='/tmp/pill_mid.png',clip={'x':0,'y':740,'width':390,'height':104})
    await pg.wait_for_timeout(500);end=await pos()
    btn=await pg.evaluate("Math.round(document.querySelector('.nav button.on').getBoundingClientRect().left)")
    print('mid-slide:',mid,'| settled:',end,'| Achievements button at:',btn)
    await pg.screenshot(path='/tmp/pill_end.png',clip={'x':0,'y':740,'width':390,'height':104})
    print(errs or 'no errors');await b.close()
asyncio.run(main())
