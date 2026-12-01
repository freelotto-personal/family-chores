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
    await pg.evaluate("state.toast=null;state.tab='schedule';render()");await pg.wait_for_timeout(200)
    await pg.click('[data-a=board]');await pg.wait_for_timeout(500)
    print('add rows:',await pg.locator('.addrow').all_inner_texts())
    # make an unsaved board change first
    c=await pg.evaluate("chores.find(c=>c.status==='active'&&['weekly','daily'].includes(c.rule.k)).id")
    await pg.locator(f'[data-a=bdday][data-id="{c}"]').first.click();await pg.wait_for_timeout(200)
    print('changes before:',await pg.evaluate("bdChanges().length"))
    v=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    await pg.locator(f'.addrow[data-id="{v}"]').scroll_into_view_if_needed();await pg.screenshot(path='/tmp/bd1.png')
    await pg.click(f'.addrow[data-id="{v}"]');await pg.wait_for_timeout(300)
    await pg.fill('[data-cw=name]','Board add test');await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200)
    print('skipped who, now on:',await pg.locator('.gw-q').inner_text())
    await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=cwsend]');await pg.wait_for_timeout(1000)
    print('still on board:',await pg.evaluate("!!state.board"),'| unsaved changes kept:',await pg.evaluate("bdChanges().length"),'| new chore listed for Vivi:',await pg.locator('.bdrow',has_text='Board add test').count())
    nid=await pg.evaluate("chores.find(c=>c.name==='Board add test').id");await pg.evaluate("A.board({id:'close'})");await pg.evaluate(f"act('chore_archive',{{id:'{nid}'}})");await pg.wait_for_timeout(400)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
