import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    ids=await pg.evaluate("[active().find(m=>m.role==='admin').id,active().filter(m=>m.role!=='admin').map(m=>m.id)]")
    adm,kids=ids
    for who,label in [(adm,'parent'),(kids[0],'kid')]:
      other=kids[1] if who==kids[0] else kids[0]
      await pg.evaluate(f"state.me='{who}';state.sheet=null;state.tab='achievements';state.member=null;state.achFor=null;render();scrollTo(0,0);0");await pg.wait_for_timeout(300)
      y=lambda: pg.evaluate("(()=>{const c=document.querySelector('.achwho');return c?Math.round(c.getBoundingClientRect().top+scrollY):null})()")
      y0=await y()
      await pg.click(f'.achwho [data-a=ach][data-id="{other}"]');await pg.wait_for_timeout(300);y1=await y()
      await pg.click(f'.achwho [data-a=ach][data-id="{who}"]');await pg.wait_for_timeout(300);y2=await y()
      print(label,'chip row page y:',y0,y1,y2,'| count:',await pg.locator('.achwho').count())
    # grabs on a kid's own page
    await pg.evaluate(f"vols.push({{id:'gtest',name:'Wash the car',by:null,claimable:true,status:'active',date:TODAY,min:30,diff:'medium',cat:'misc'}});state.me='{kids[0]}';state.tab='mine';state.member=null;render();0");await pg.wait_for_timeout(300)
    print('kid sees grabs:',await pg.locator('main .grouphead:has-text(\"Up for grabs\")').count(),await pg.locator('main [data-a=claim]').count())
    await pg.evaluate(f"state.me='{adm}';state.tab='family';state.member='{kids[0]}';render();0");await pg.wait_for_timeout(300)
    print('parent on kid page sees grabs:',await pg.locator('main .grouphead:has-text(\"Up for grabs\")').count())
    await pg.evaluate(f"state.me='{kids[0]}';state.tab='mine';state.member=null;render();0");await pg.wait_for_timeout(300)
    el=pg.locator('main .grouphead:has-text(\"Up for grabs\")');await el.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/g1.png')
    print(errs or 'no errors');await b.close()
asyncio.run(main())
