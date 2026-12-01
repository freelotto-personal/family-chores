import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w in [375,390,430]:
      pg=await (await b.new_context(viewport={'width':w,'height':844})).new_page()
      await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
      if await pg.query_selector('[data-j=passphrase]'):
        await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
      for pin in [None,'1111','3333']:
        if pin:
          if await pg.evaluate("!!state.me"):await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
          await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
          for d in pin:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
          await pg.wait_for_timeout(800)
        await pg.evaluate("state.tab='family';state.member=null;render()");await pg.wait_for_timeout(200)
        r=await pg.evaluate("(()=>{const h=document.querySelector('.top h1');return [h.textContent,Math.round(h.getBoundingClientRect().height),parseFloat(getComputedStyle(h).lineHeight)||0]})()")
        print(w,pin or 'locked',r[0],'lines:',round(r[1]/(r[2] or r[1])))
        if w==390 and pin=='3333':await pg.screenshot(path='/tmp/d1.png',clip={'x':0,'y':0,'width':390,'height':140})
    await b.close()
asyncio.run(main())
