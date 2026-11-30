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
    await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;renderLayer()")
    # every sheet type we can open: tap its X and make sure it closes
    opens={'quick':"A.quick()",'pause':"A.addpause({})",'oneoff':"A.oneoff({})",'badgeideas':"A.bdgadd()",'badgewiz':"A.bdgown({id:'chores'})",
     'reward':"A.rwnew&&A.rwnew()",'goalwiz':"A.goalwiz({id:active().find(m=>m.role!=='admin').id})",'fresh':"A.fresh()",'member':"A.editmem&&A.editmem({id:members[0].id})"}
    res={}
    for k,js in opens.items():
      await pg.evaluate("state.sheet=null;renderLayer()");await pg.evaluate(js);await pg.wait_for_timeout(700)
      x=pg.locator('#layer .sheet .shead .x')
      if not await x.count(): res[k]='no sheet/X';continue
      await x.first.click();await pg.wait_for_timeout(300);res[k]='closes' if not await pg.evaluate("!!state.sheet") else 'STAYS OPEN'
    print(res)
    await pg.evaluate("state.sheet=null;renderLayer();A.addpause({})");await pg.wait_for_timeout(300)
    await pg.fill('#p-t','2026-12-24');await pg.fill('#p-l','Grandma visit');await pg.click('[data-a=pwho][data-id=all]');await pg.wait_for_timeout(200)
    print('everyone chip:',await pg.locator('[data-a=pwho].on').inner_text(),'| kept date:',await pg.input_value('#p-t'),'| kept reason:',await pg.input_value('#p-l'))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
