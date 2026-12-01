import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w in [375,390,430]:
      pg=await (await b.new_context(viewport={'width':w,'height':844},device_scale_factor=2)).new_page()
      await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
      if await pg.query_selector('[data-j=passphrase]'):
        await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
      if not await pg.evaluate("!!state.me"):
        await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
        for d in '1111':
          await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(900)
      await pg.evaluate("state.tab='achievements';render()");await pg.wait_for_timeout(600)
      r=await pg.evaluate("(()=>{const p=document.querySelector('.navpill').getBoundingClientRect(),b=document.querySelector('.nav button.on'),t=document.createRange();t.selectNodeContents(b);const q=t.getBoundingClientRect(),n=document.querySelector('.nav');return {pill:[Math.round(p.left),Math.round(p.right)],word:[Math.round(q.left),Math.round(q.right)],overflow:n.scrollWidth>n.clientWidth+1,color:getComputedStyle(b).color}})()")
      print(w,r)
      if w==375:await pg.screenshot(path='/tmp/p3.png',clip={'x':0,'y':712,'width':375,'height':100})
    await b.close()
asyncio.run(main())
