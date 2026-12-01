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
    V=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    cid=(await pg.evaluate(f"act('oneoff_create',{{name:'Fold towels',who:'{V}',date:TODAY,min:10,cat:'misc',diff:'easy',ins:'',required:true}})"))
    await pg.wait_for_timeout(600)
    oid=await pg.evaluate("Object.values(occs).find(o=>oc(o).name==='Fold towels'&&o.status==='open').id")
    await unlock(pg,'3333');await pg.evaluate(f"act('complete',{{id:'{oid}'}})");await pg.wait_for_timeout(600)
    await unlock(pg,'1111');await pg.evaluate(f"state.tab='family';A.member({{id:'{V}'}})");await pg.wait_for_timeout(400)
    h=pg.locator(f'.cheer1[data-t="{oid}"]').first;print('heart on done chore:',await pg.locator(f'.cheer1[data-t="{oid}"]').count())
    async def slow(route):
      await asyncio.sleep(1.5);await route.continue_()
    await pg.route('**/api/action',slow)
    await h.click();await pg.wait_for_timeout(80);print('80ms after tap (server slowed to 1.5s):',await pg.locator(f'.cheer1[data-t="{oid}"]').first.inner_text())
    await pg.wait_for_timeout(2000);print('after save:',await pg.locator(f'.cheer1[data-t="{oid}"]').first.inner_text(),await pg.evaluate(f"CHEERS.filter(c=>c.t==='{oid}').length"))
    await pg.unroute('**/api/action')
    await pg.locator(f'.row:has(.cheer1[data-t="{oid}"])').first.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/c1.png')
    await unlock(pg,'3333');await pg.evaluate("state.tab='mine';state.member=null;render()");await pg.wait_for_timeout(300)
    t=pg.locator('.row',has_text='Fold towels').locator('.tag.cheer').first;print('kid sees:',await t.inner_text() if await t.count() else None,'| heart for kid:',await pg.locator('.cheer1').count())
    # achievements: badge cheers from sibling
    await unlock(pg,'4444');await pg.evaluate(f"state.tab='achievements';state.achFor='{V}';render()");await pg.wait_for_timeout(400)
    print('cheer bars on Vivi\'s earned badges (for Ella):',await pg.locator('.badge.on .cheers').count())
    print(errs or 'no errors')
    await unlock(pg,'1111');await pg.evaluate(f"act('oneoff_remove',{{id:'{cid['id'] if isinstance(cid,dict) and 'id' in cid else ''}'}})")
    await b.close()
asyncio.run(main())
