import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg=await (await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2)).new_page()
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    if not await pg.evaluate("!!state.me"):
      await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
      for d in '1111':
        await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
      await pg.wait_for_timeout(900)
    for t,y in [('family',300),('schedule',600)]:
      await pg.evaluate(f"state.toast=null;state.tab='{t}';state.member=null;render();scrollTo(0,{y})");await pg.wait_for_timeout(500)
      await pg.screenshot(path=f'/tmp/nav_{t}.png',clip={'x':0,'y':560,'width':390,'height':284})
    # the last card isn't stuck under the bar
    await pg.evaluate("scrollTo(0,document.body.scrollHeight)");await pg.wait_for_timeout(300)
    r=await pg.evaluate("(()=>{const n=document.querySelector('.nav').getBoundingClientRect(),c=[...document.querySelectorAll('main .card,main .row,main .addrow')].pop().getBoundingClientRect();return [Math.round(c.bottom),Math.round(n.top)]})()")
    print('last item bottom vs bar top:',r)
    await b.close()
asyncio.run(main())
