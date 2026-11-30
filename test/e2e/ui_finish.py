import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1200)
    kid=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    # weekly goal with a custom name
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.screenshot(path='/tmp/f1.png')
    await pg.click('[data-a=gwmode][data-id=week]');await pg.click('[data-a=gwkind][data-id=music]');await pg.wait_for_timeout(200)
    await pg.fill('[data-gw=what]','piano');print('auto name:',await pg.input_value('#gw-name'))
    await pg.fill('#gw-name','Piano with Grandma');await pg.fill('[data-gw=what]','piano!');print('custom name kept:',await pg.input_value('#gw-name'))
    await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    print('weekly saved as:',await pg.evaluate("GOALS.filter(g=>g.name==='Piano with Grandma').length"))
    # finish goal with steps
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwmode][data-id=finish]');await pg.wait_for_timeout(200);await pg.screenshot(path='/tmp/f2.png')
    await pg.click('[data-a=gwkind][data-id=art]');await pg.fill('[data-gw=what]','a website');print('finish name:',await pg.input_value('#gw-name'))
    await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    await pg.click('[data-a=gwdue][data-id="30"]');await pg.wait_for_timeout(100)
    await pg.click('[data-a=gstadd]');await pg.wait_for_timeout(100);await pg.locator('[data-gst]').last.fill('Pick colors')
    await pg.screenshot(path='/tmp/f3.png',full_page=True)
    await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    web=await pg.evaluate("GOALS.find(g=>g.name==='Build a website')");print('steps goal:',web and web['target'],web and [s['t'] for s in web['steps']])
    # finish goal with a count
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwmode][data-id=finish]');await pg.click('[data-a=gwkind][data-id=read]');await pg.fill('[data-gw=what]','Wonder');await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    print('book defaults:',await pg.evaluate("[state.sheet.d.unit,state.sheet.d.target]"))
    await pg.click('[data-a=gwdue][data-id="14"]');await pg.fill('#gw-t','140');await pg.wait_for_timeout(100);await pg.locator('#gw-t').type('');print('pace preview:',await pg.locator('.gpace').inner_text())
    await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    # Vivi's page
    await pg.evaluate(f"state.sheet=null;state.tab='family';state.member='{kid}';render()");await pg.wait_for_timeout(300)
    await pg.locator('.card.goal.fin').first.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/f4.png')
    await pg.click('.card.goal.fin .gnextstep');await pg.wait_for_timeout(700)
    print('step checked:',await pg.evaluate("GOALS.find(g=>g.name==='Build a website').steps[0].d===TODAY"),'| next:',await pg.locator('.card.goal.fin .gnextstep').first.inner_text())
    wid=await pg.evaluate("GOALS.find(g=>g.name==='Build a website').id")
    await pg.evaluate(f"A.goalopen({{id:'{wid}'}})");await pg.wait_for_timeout(400);await pg.screenshot(path='/tmp/f5.png',full_page=True)
    for i in range(1,5):
      await pg.click(f'.gstep[data-n="{i}"]');await pg.wait_for_timeout(500)
    print('finished:',await pg.evaluate(f"GOALS.find(g=>g.id==='{wid}').done"),'| toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.wait_for_timeout(300);await pg.screenshot(path='/tmp/f6.png')
    # edit a count goal
    bid=await pg.evaluate("GOALS.find(g=>g.name==='Finish Wonder').id")
    await pg.evaluate(f"A.goaledit({{id:'{bid}'}})");await pg.wait_for_timeout(300);await pg.screenshot(path='/tmp/f7.png')
    await pg.click('[data-a=gedue][data-id="7"]');await pg.click('[data-a=goalsave]');await pg.wait_for_timeout(600)
    print('date moved:',await pg.evaluate(f"GOALS.find(g=>g.id==='{bid}').due"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
