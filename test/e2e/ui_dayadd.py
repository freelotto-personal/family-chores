import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(1000)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    if await pg.evaluate("!!state.me"):
      await pg.evaluate("A.lock()");await pg.wait_for_timeout(400)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':
      await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(900)
    await pg.evaluate("state.toast=null;state.tab='schedule';state.wk=0;render()");await pg.wait_for_timeout(300)
    print('day + buttons:',await pg.locator('.agenda .dayadd').count())
    btn=pg.locator('.agenda .dayadd').nth(2);day=await btn.get_attribute('data-id');await btn.scroll_into_view_if_needed()
    await pg.screenshot(path='/tmp/y1.png');await btn.click();await pg.wait_for_timeout(400)
    print('choice:',await pg.locator('.sheet h3').inner_text(),'|',await pg.locator('.sheet .gkind b').all_inner_texts())
    await pg.click('[data-a=dayrepeat]');await pg.wait_for_timeout(300)
    await pg.fill('[data-cw=name]','Clip nails');await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200)
    await pg.click('[data-a=cwwhoall][data-id=kids]');await pg.wait_for_timeout(200)
    print('picked:',await pg.evaluate("state.sheet.d.whos.map(x=>mem(x).name)"),'|',await pg.locator('.sheet p.small').last.inner_text())
    await pg.screenshot(path='/tmp/y2.png')
    await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=cwkind][data-id=monthly]');await pg.wait_for_timeout(200)
    print('monthly day:',await pg.evaluate("state.sheet.d.rule.day"),'expected',int(day[8:]),'|',await pg.locator('.bdg-sentence').inner_text())
    await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=cwsend]');await pg.wait_for_timeout(1200)
    print('toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    ids=await pg.evaluate("chores.filter(c=>c.name==='Clip nails'&&c.status!=='archived').map(c=>c.id)")
    await pg.evaluate(f"A.edit({{id:'{ids[0]}'}})");await pg.wait_for_timeout(500)
    g=pg.locator('.grpapply');print('editor offers:',await g.inner_text() if await g.count() else None)
    # one-off from a day
    await pg.evaluate("state.editor=null;state.tab='schedule';render()");await pg.wait_for_timeout(300)
    await pg.locator('.agenda .dayadd').nth(3).click();await pg.wait_for_timeout(300);await pg.click('[data-a=dayonce]');await pg.wait_for_timeout(300)
    print('one-off date prefilled:',await pg.input_value('#o-date'),'vs',await pg.locator('.agenda .dayadd').nth(3).get_attribute('data-id'))
    for i in ids: await pg.evaluate(f"act('chore_archive',{{id:'{i}'}})");await pg.wait_for_timeout(200)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
