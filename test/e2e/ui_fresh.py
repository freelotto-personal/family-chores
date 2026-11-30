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
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;A.atab({id:'settings'})");await pg.wait_for_timeout(400)
    await pg.click('[data-a=fresh]');await pg.wait_for_timeout(1200)
    print('sheet:',(await pg.locator('.sheet').inner_text()).replace('\n',' | ')[:600])
    print('button disabled until checked:',await pg.locator('[data-a=freshgo]').is_disabled())
    await pg.screenshot(path='shots/rw/fresh.png')
    await pg.click('[data-a=close]');print(errs or 'no errors');await b.close()
asyncio.run(main())
