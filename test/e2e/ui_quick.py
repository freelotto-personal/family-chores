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
    async def pin(c):
      await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
      for d in c:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
      await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;renderLayer()")
    await pin('3333');await pg.evaluate("state.tab='family';render()");await pg.wait_for_timeout(200)
    print('kid sees +:',await pg.locator('[data-a=quick]').count())
    await pg.evaluate("A.lock()");await pg.wait_for_timeout(300);await pin('1111')
    await pg.evaluate("state.tab='family';state.member=null;render();scrollTo(0,0)");await pg.wait_for_timeout(300)
    print('parent sees +:',await pg.locator('[data-a=quick]').count())
    await pg.screenshot(path='shots/rw/qhead.png',clip={'x':0,'y':0,'width':390,'height':140})
    await pg.click('[data-a=quick]');await pg.wait_for_timeout(300)
    print('menu:',await pg.locator('.qitem b').all_inner_texts())
    await pg.screenshot(path='shots/rw/qmenu.png')
    res={}
    for k,check in [('chore',"state.sheet&&state.sheet.type==='chorewiz'"),('oneoff',"state.sheet&&state.sheet.type==='oneoff'"),('badge',"state.sheet&&state.sheet.type==='badgeideas'"),('pause',"state.sheet&&state.sheet.type==='pause'"),('board',"!!state.board")]:
      await pg.evaluate("state.editor=null;state.board=null;state.sheet=null;state.tab='family';render();renderLayer()");await pg.wait_for_timeout(150)
      await pg.click('[data-a=quick]');await pg.wait_for_timeout(250);await pg.click(f'.qitem[data-id={k}]');await pg.wait_for_timeout(400)
      res[k]=await pg.evaluate(check)
    await pg.evaluate("state.editor=null;state.board=null;state.sheet=null;state.tab='family';render();renderLayer()");await pg.click('[data-a=quick]');await pg.wait_for_timeout(250)
    if await pg.locator('.qkids [data-a=qgo]').count():
      await pg.click('.qkids [data-a=qgo] >> nth=0');await pg.wait_for_timeout(300);res['goal']=await pg.evaluate("state.sheet&&state.sheet.type==='goalwiz'")
    print('each opens the right thing:',res)
    await pg.evaluate("state.sheet=null;renderLayer();state.tab='schedule';render()");await pg.wait_for_timeout(300)
    print('schedule buttons:',await pg.locator('.btn.sm[data-a=board], .btn.sm[data-a=newchore]').all_inner_texts())
    await pg.evaluate("state.tab='achievements';render()");await pg.wait_for_timeout(300)
    print('achievements add links:',await pg.locator('[data-a=achadd],[data-a=achaddg]').count())
    print(errs or 'no errors');await b.close()
asyncio.run(main())
