import asyncio
from playwright.async_api import async_playwright
async def unlock(pg,pin):
    if await pg.evaluate("!!state.me"):
        await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in pin:
        await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(900)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await unlock(pg,'1111')
    D=await pg.evaluate("state.me")
    await pg.evaluate(f"A.member({{id:'{D}'}})");await pg.wait_for_timeout(400)
    e=pg.locator('.goal-empty');print('parent empty state:',(await e.inner_text()).split('\n')[0] if await e.count() else None)
    await pg.click('.goal-empty [data-a=goalwiz]');await pg.wait_for_timeout(300)
    print('wizard title:',await pg.locator('.sheet h3').first.inner_text(),'|',await pg.locator('.gw-q').inner_text())
    await pg.click('[data-a=gwmode][data-id=week]');await pg.wait_for_timeout(150);print('step 2:',await pg.locator('.gw-q').inner_text())
    await pg.click('[data-a=gwkind][data-id=read]');await pg.wait_for_timeout(150);await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(150);await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    gid=await pg.evaluate(f"GOALS.find(g=>g.who==='{D}').id");await pg.evaluate(f"act('goal_log',{{gid:'{gid}',amt:20,note:'Chapter 3'}})");await pg.wait_for_timeout(500)
    await unlock(pg,'3333')
    await pg.evaluate(f"state.tab='family';A.member({{id:'{D}'}})");await pg.wait_for_timeout(400)
    print('kid sees dad goals:',await pg.locator('.card.goal').count(),'| log buttons for kid:',await pg.locator('.card.goal .gq button').count())
    await pg.evaluate(f"A.goalopen({{id:'{gid}'}})");await pg.wait_for_timeout(400)
    print('kid react buttons:',await pg.locator('.greact button').count(),'| edit button:',await pg.locator('.sheet [data-a=goaledit]').count(),'| log card:',await pg.locator('.glog').count())
    await pg.click('.greact button[data-e="❤️"]');await pg.wait_for_timeout(600);print('cheered:',await pg.evaluate(f"GLOGS.find(l=>l.gid==='{gid}').react"))
    await pg.screenshot(path='/tmp/pg1.png')
    await unlock(pg,'1111');await pg.evaluate(f"act('goal_remove',{{gid:'{gid}'}})");await pg.wait_for_timeout(400)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
