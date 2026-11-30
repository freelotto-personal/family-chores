import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':700})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1200)
    kid=await pg.evaluate("active().find(m=>m.role!=='admin').id")
    await pg.evaluate(f"act('oneoff_create',{{name:'Busy test',who:'{kid}',date:TODAY,min:30,cat:'misc',diff:'medium',ins:'',required:false}})");await pg.wait_for_timeout(600)
    vid=await pg.evaluate("vols.filter(v=>v.name==='Busy test').at(-1).id")
    await pg.evaluate("state.tab='admin';state.admin='chores';state.toast=null;render()");await pg.wait_for_timeout(300)
    await pg.click(f'.row[data-id="{vid}"]');await pg.wait_for_timeout(500)
    await pg.locator('[data-a=oremove]').scroll_into_view_if_needed();y0=await pg.evaluate("document.querySelector('.sheet').scrollTop")
    await pg.click('[data-a=oremove]');await pg.wait_for_timeout(200)
    y1=await pg.evaluate("document.querySelector('.sheet').scrollTop");vis=await pg.locator('[data-a=oremove]').is_visible()
    box=await pg.locator('[data-a=oremove]').bounding_box()
    print('sheet scroll before/after:',y0,y1,'| confirm button on screen:',box['y']>0 and box['y']<700, await pg.locator('[data-a=oremove]').inner_text())
    # slow the server down and check the spinner shows on the tapped button
    async def slow(route):await asyncio.sleep(1.2);await route.continue_()
    await pg.route('**/api/action',slow)
    await pg.click('[data-a=oremove]');await pg.wait_for_timeout(100);print('dbg',await pg.evaluate("[typeof tapped, tapped&&tapped.dataset.a, tapped&&tapped.isConnected, document.documentElement.className, state.busy]"));await pg.wait_for_timeout(400)
    await pg.locator('.working').first.screenshot(path='/tmp/spin.png') if await pg.locator('.working').count() else None
    print('while working:',await pg.evaluate("[...document.querySelectorAll('.working')].map(x=>x.dataset.a+(x.classList.contains('pulse')?' (pulse)':' (spinner)'))"))
    await pg.wait_for_timeout(1500);print('after:',await pg.locator('.working').count(),'| toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.screenshot(path='/tmp/x.png')
    print(errs or 'no errors');await b.close()
asyncio.run(main())
