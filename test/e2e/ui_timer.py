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
    # wizard: sports gets "practice" by default, can switch to "game"
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwmode][data-id=week]');await pg.click('[data-a=gwkind][data-id=sport]');await pg.fill('[data-gw=what]','basketball');await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    print('default name chip:',await pg.locator('[data-a=gwsname].on').inner_text(),'| presets:',await pg.locator('.gpre .gkind .small').all_inner_texts())
    await pg.screenshot(path='/tmp/t1.png',full_page=True)
    await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    await pg.evaluate(f"act('goal_save',{{goal:{{who:'{kid}',kind:'music',name:'Piano',emoji:'🎹',unit:'min',target:100}}}})");await pg.wait_for_timeout(600)
    await pg.evaluate(f"state.sheet=null;state.tab='family';state.member='{kid}';render()");await pg.wait_for_timeout(300)
    bb=pg.locator('.card.goal',has_text='Basketball practice').first
    print('basketball buttons:',await bb.locator('.gq button').all_inner_texts(),'|',await bb.locator('.gnum').inner_text())
    pc=pg.locator('.card.goal',has_text='Piano').first;await pc.scroll_into_view_if_needed()
    print('piano buttons:',await pc.locator('.gq button').all_inner_texts())
    await pc.locator('[data-a=gtstart]').click();await pg.wait_for_timeout(300)
    # pretend 25 minutes passed
    gid=await pg.evaluate("GOALS.find(g=>g.name==='Piano').id")
    await pg.evaluate(f"(()=>{{const t=JSON.parse(localStorage.getItem('hb-timers'));t['{gid}']-=25*60000;localStorage.setItem('hb-timers',JSON.stringify(t));render()}})()");await pg.wait_for_timeout(1300)
    print('running:',await pc.locator('.gtime').inner_text(),'| buttons:',await pc.locator('.gq button').all_inner_texts())
    await pc.screenshot(path='/tmp/t2.png')
    await pg.reload();await pg.wait_for_timeout(1500)
    print('survives reload:',await pg.evaluate(f"!!JSON.parse(localStorage.getItem('hb-timers'))['{gid}']"))
    if not await pg.evaluate("!!state.me"):
      await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
      for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1000);await pg.evaluate(f"state.toast=null;state.tab='family';state.member='{kid}';render()");await pg.wait_for_timeout(300)
    await pg.click(f'[data-a=gtdone][data-id="{gid}"]');await pg.wait_for_timeout(600)
    print('sheet amount:',await pg.input_value('#g-amt'),'| banner:',await pg.locator('.gtimed').inner_text(),'| focus:',await pg.evaluate('document.activeElement.id'))
    await pg.fill('#g-note','Worked on scales');await pg.click('[data-a=goallog]');await pg.wait_for_timeout(700)
    print('logged:',await pg.evaluate(f"GLOGS.filter(l=>l.gid==='{gid}').map(l=>l.amt)"),'| timer cleared:',await pg.evaluate(f"!JSON.parse(localStorage.getItem('hb-timers'))['{gid}']"))
    # parent reacts in Recent
    await pg.click('.greact button[data-e="❤️"]');await pg.wait_for_timeout(700)
    print('reacted:',await pg.evaluate(f"GLOGS.find(l=>l.gid==='{gid}').react"),'| pressed:',await pg.locator('.greact button.on').count())
    await pg.locator('.greact').first.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/t3.png')
    print(errs or 'no errors');await b.close()
asyncio.run(main())
