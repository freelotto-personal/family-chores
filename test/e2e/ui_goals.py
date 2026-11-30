import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
async def boot(b,errs):
  ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page()
  pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append('console: '+m.text))
  await pg.goto(URL);await pg.wait_for_timeout(900)
  if await pg.query_selector('[data-j=passphrase]'):
    await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
  return pg
async def pin(pg,c):
  await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
  for d in c:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
  await pg.wait_for_timeout(800);await pg.evaluate("state.toast=null;renderLayer()")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await boot(b,errs);await pin(pg,'5555')
    await pg.evaluate("state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(300)
    await pg.click('[data-a=goalwiz] >> nth=0');await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwkind][data-id=learn]');await pg.fill('[data-gw=what]','space');await pg.wait_for_timeout(100)
    await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    await pg.fill('[data-gw=why]','Black holes');await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(900)
    print('vince toast:',await pg.evaluate("state.toast&&state.toast.msg"),'| pending card:',await pg.locator('.goal.pend').count())
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(300);await pin(pg,'1111')
    await pg.evaluate("state.tab='family';state.member=null;render()");await pg.wait_for_timeout(300)
    print('dad banner:',(await pg.locator('.rw-needs').inner_text()).replace('\n',' ') if await pg.locator('.rw-needs').count() else None)
    await pg.evaluate("A.atab({id:'overview'})");await pg.wait_for_timeout(400)
    await pg.click('[data-a=goalok] >> nth=0');await pg.wait_for_timeout(900)
    print('overview goals card:',(await pg.locator('.gov').inner_text()).replace('\n',' | ') if await pg.locator('.gov').count() else None)
    await pg.evaluate("A.atab({id:'achievements'})");await pg.wait_for_timeout(300)
    print('admin achievement tabs:',await pg.locator('.bdg-side button').all_inner_texts())
    await pg.evaluate("A.atab({id:'settings'})");await pg.wait_for_timeout(300)
    print('settings goals switch on:',await pg.locator('[data-a=rule][data-id=goals]').get_attribute('aria-pressed'))
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(300);await pin(pg,'5555')
    await pg.evaluate("state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(300)
    await pg.click('[data-a=goalq] >> nth=0');await pg.wait_for_timeout(900)
    print('vince logged:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.evaluate("state.tab='achievements';state.achFor=null;render()");await pg.wait_for_timeout(300)
    print('vince achievements:',await pg.locator('.achnav .chip').all_inner_texts())
    await pg.screenshot(path='shots/rw/live-local.png')
    print(errs or 'no errors');await b.close()
asyncio.run(main())
