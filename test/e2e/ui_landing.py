import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    if await pg.evaluate("!!state.me"):await pg.evaluate("A.lock()");await pg.wait_for_timeout(500)
    print('locked, starts on:',await pg.evaluate("state.tab"))
    async def unlock(pin):
      await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
      for d in pin:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
      await pg.wait_for_timeout(900)
    await unlock('3333');print('kid unlocks from Family ->',await pg.evaluate("state.tab"),await pg.evaluate("scrollY"))
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(500)
    await pg.evaluate("state.tab='achievements';render()");await unlock('3333');print('kid unlocks on Achievements ->',await pg.evaluate("state.tab"))
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(500);await pg.evaluate("state.tab='family';render()")
    await unlock('1111');print('parent unlocks ->',await pg.evaluate("state.tab"))
    await pg.evaluate("act('goal_save',{goal:{who:active().find(m=>m.role!=='admin').id,name:'Banner test',emoji:'⭐',unit:'min',target:30}})");await pg.wait_for_timeout(600)
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    await unlock('3333');kidgoal=await pg.evaluate("act('goal_save',{goal:{name:'Kid idea',emoji:'⭐',unit:'min',target:30}})");await pg.wait_for_timeout(600)
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(400);await pg.evaluate("state.tab='family';render()")
    await unlock('1111')
    pos=await pg.evaluate("(()=>{const n=document.querySelector('.rw-needs'),h=document.querySelector('.hero,.herotext');return n?[Math.round(n.getBoundingClientRect().top),h?Math.round(h.getBoundingClientRect().top):null]:null})()")
    print('needs-you bar top vs hero top:',pos);await pg.screenshot(path='/tmp/l1.png',clip={'x':0,'y':0,'width':390,'height':400})
    # mid-action unlock: kid taps their chore while locked -> stays put
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    # personal device reopen: kid signed in, reload
    await unlock('3333');await pg.evaluate("state.tab='family';render()");await pg.reload();await pg.wait_for_timeout(1500)
    print('reopen with kid signed in ->',await pg.evaluate("[state.tab,!!state.me]"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
