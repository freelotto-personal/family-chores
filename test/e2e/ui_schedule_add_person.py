import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    adm,kid=await pg.evaluate("[active().find(m=>m.role==='admin').id,active().find(m=>m.role!=='admin').id]")
    await pg.evaluate(f"state.me='{adm}';state.tab='schedule';state.filter='all';render();0");await pg.wait_for_timeout(300)
    print('all:',await pg.locator('main .addrow').first.inner_text())
    await pg.evaluate(f"state.filter='{kid}';render();0");await pg.wait_for_timeout(300)
    print('filtered:',await pg.locator('main .addrow').first.inner_text(),'| others:',(await pg.locator('main .addrow').nth(1).inner_text()))
    await pg.locator('main .addrow').first.click();await pg.wait_for_timeout(400)
    print('sheet:',await pg.locator('.sheet h3').first.inner_text(),'| who:',await pg.evaluate("state.sheet&&state.sheet.who")==kid)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
