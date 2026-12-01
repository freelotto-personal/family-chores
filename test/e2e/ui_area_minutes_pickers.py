import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    adm=await pg.evaluate("active().find(m=>m.role==='admin').id")
    await pg.evaluate(f"state.me='{adm}';state.tab='family';render();0");await pg.wait_for_timeout(300)
    sl="(()=>{const e=document.querySelector('.sheet .cw-cats, main .cw-cats');return e?Math.round(e.scrollLeft):null})()"
    # one-time chore
    await pg.evaluate("A.oneoff({});0");await pg.wait_for_timeout(400)
    print('one-off: selects:',await pg.locator('.sheet select').count(),'| area chips:',await pg.locator('.sheet .cw-cats .chip').count(),'| scroll:',await pg.evaluate(sl))
    await pg.click('.sheet .cw-cats [data-id=kitchen]');await pg.click('.sheet [data-a=omin][data-id="30"]');await pg.wait_for_timeout(200)
    print('  picked:',await pg.evaluate("[state.sheet.draft.cat,state.sheet.draft.min]"),'| number box:',await pg.input_value('#o-min'))
    await pg.fill('#o-min','25');await pg.wait_for_timeout(100);print('  typed:',await pg.evaluate("state.sheet.draft.min"))
    # repeating wizard
    await pg.evaluate("state.sheet=null;A.dayadd({id:TODAY});0");await pg.wait_for_timeout(300);await pg.click('.sheet [data-a=dayrepeat]');await pg.wait_for_timeout(400)
    print('wizard: area chips:',await pg.locator('.sheet .cw-cats .chip').count(),'| scroll:',await pg.evaluate(sl))
    # edit chore page
    cid=await pg.evaluate("state.sheet=null;(chores.find(c=>c.status!=='archived')||chores[0]).id")
    await pg.evaluate(f"A.edit({{id:'{cid}'}});0");await pg.wait_for_timeout(400)
    if not await pg.evaluate("!!state.editor"):
      print('edit: need other opener', await pg.evaluate("Object.keys(A).filter(k=>/edit/i.test(k)).join(',')"))
    else:
      print('edit: selects:',await pg.locator('main select').count(),'| area chips:',await pg.locator('main .cw-cats .chip').count())
      await pg.click('main .cw-cats [data-id=outdoors]');await pg.wait_for_timeout(200)
      print('  picked:',await pg.evaluate("state.editor.draft.cat"))
    # badge wizard area
    await pg.evaluate("state.editor=null;render();0")
    print(errs or 'no errors');await b.close()
asyncio.run(main())
