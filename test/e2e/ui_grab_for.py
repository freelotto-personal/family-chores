import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    if await pg.evaluate("!!state.me"): await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111': await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(900)
    V,E=await pg.evaluate("[active().find(m=>m.name==='Vivi').id,active().find(m=>m.name==='Ella').id]")
    await pg.evaluate("A.oneoff({});0");await pg.wait_for_timeout(400)
    say=lambda: pg.locator('.sheet .field:has(label:text("Who can grab it")) .small').inner_text()
    print('default:',await say())
    await pg.click(f'.sheet [data-a=ograb][data-id="{V}"]');await pg.click(f'.sheet [data-a=ograb][data-id="{E}"]');await pg.wait_for_timeout(200)
    print('picked two:',await say())
    await pg.click('.sheet [data-a=ograb][data-id="all"]');await pg.wait_for_timeout(200);print('anyone:',await say())
    await pg.click(f'.sheet [data-a=ograb][data-id="{V}"]');await pg.click(f'.sheet [data-a=ograb][data-id="{E}"]');await pg.wait_for_timeout(100)
    await pg.fill('#o-name','Clean out the Jeep');await pg.click('.sheet [data-a=osave]');await pg.wait_for_timeout(900)
    row=pg.locator('main .row:has-text("Clean out the Jeep")')
    print('parent sees:',await row.locator('.tag').all_inner_texts(),'| claim button:',await row.locator('[data-a=claim]').count())
    for name,want in (('Vivi',1),('Vince',0)):
      mid=await pg.evaluate(f"(active().find(m=>m.name==='{name}')||{{}}).id")
      if not mid: continue
      await pg.evaluate(f"state.me='{mid}';state.tab='mine';state.member=null;render();0");await pg.wait_for_timeout(300)
      print(f'{name} My Chores shows it:',await pg.locator('main .row:has-text("Clean out the Jeep")').count(),'(want',want,')')
    cid=await pg.evaluate("vols.find(v=>v.name==='Clean out the Jeep').id")
    await pg.evaluate("state.me=active().find(m=>m.role==='admin').id;render();0")
    await pg.evaluate(f"A.edit({{id:'{cid}'}});0");await pg.wait_for_timeout(400);print('edit keeps:',await say())
    await pg.evaluate(f"api('action',{{type:'oneoff_remove',id:'{cid}'}}).catch(()=>0);0")
    print(errs or 'no errors');await b.close()
asyncio.run(main())
