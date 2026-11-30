import asyncio,json
from playwright.async_api import async_playwright
URL='http://localhost:8788/';VF='/home/claude/family-chores/public/version.json'
def setv(v): open(VF,'w').write(json.dumps({'v':v}))
async def main():
  setv('build-1')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1500)
    await pg.evaluate("state.toast=null;state.tab='achievements';render()");await pg.evaluate("window.__marker=1")
    # an update lands while a sheet is open: no reload, the bar shows
    await pg.evaluate("A.quick()");await pg.wait_for_timeout(300)
    setv('build-2');await pg.evaluate("dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(1500)
    print('busy -> not reloaded:',await pg.evaluate("window.__marker===1"),'| bar shown:',await pg.locator('.updbar').count())
    # close the sheet: it refreshes on its own within a few seconds, back on the same screen
    await pg.click('#layer .sheet .x');await pg.wait_for_timeout(5500)
    print('after closing -> reloaded:',await pg.evaluate("window.__marker===undefined"),'| still on:',await pg.evaluate("state.tab"),'| signed in:',await pg.evaluate("!!state.me"))
    # idle app: an update reloads right away
    await pg.evaluate("window.__marker=1");setv('build-3');await pg.evaluate("dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(2500)
    print('idle -> reloaded:',await pg.evaluate("window.__marker===undefined"))
    # same version: no reload
    await pg.evaluate("window.__marker=1");await pg.evaluate("dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(2000)
    print('no update -> stays:',await pg.evaluate("window.__marker===1"))
    print(errs or 'no errors');await b.close()
  setv('dev')
asyncio.run(main())
