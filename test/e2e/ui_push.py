import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '3333':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(800);await pg.evaluate("state.toast=null;state.tab='notifications';render()");await pg.wait_for_timeout(1200)
    print('card:',(await pg.locator('.pushcard').inner_text()).replace('\n',' | '))
    # pretend this phone is subscribed for Vivi to see the choices
    await pg.evaluate("pushSub={endpoint:'e1'};PUSH.eps=['e1'];render()");await pg.wait_for_timeout(200)
    await pg.click('.pc-prefs summary');await pg.wait_for_timeout(200)
    print('choices:',await pg.locator('.pc-prefs .toggle b').all_inner_texts())
    await pg.screenshot(path='shots/rw/pushcard.png')
    await pg.evaluate("goLink('mine')");await pg.wait_for_timeout(200);print('tap link -> tab:',await pg.evaluate("state.tab"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
