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
    # chapters book
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwmode][data-id=finish]');await pg.click('[data-a=gwkind][data-id=read]');await pg.fill('[data-gw=what]','Hatchet');await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    print('unit choices:',await pg.locator('[data-a=gwunit]').all_inner_texts())
    await pg.click('[data-a=gwunit][data-id=chapter]');await pg.fill('#gw-t','30');await pg.click('[data-a=gwdue][data-id="30"]');await pg.wait_for_timeout(100)
    print('pace:',await pg.locator('.gpace').inner_text());await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    # pages book
    await pg.evaluate(f"A.goalwiz({{id:'{kid}'}})");await pg.wait_for_timeout(300)
    await pg.click('[data-a=gwmode][data-id=finish]');await pg.click('[data-a=gwkind][data-id=read]');await pg.fill('[data-gw=what]','Holes');await pg.click('[data-a=gwnext]');await pg.wait_for_timeout(200)
    await pg.fill('#gw-t','240');await pg.click('[data-a=gwsend]');await pg.wait_for_timeout(700)
    await pg.evaluate(f"state.sheet=null;state.tab='family';state.member='{kid}';render()");await pg.wait_for_timeout(300)
    card=pg.locator('.card.goal.fin',has_text='Finish Holes');await card.scroll_into_view_if_needed()
    print('book card buttons:',await card.locator('.gq button').all_inner_texts())
    print('chapter card buttons:',await pg.locator('.card.goal.fin',has_text='Hatchet').locator('.gq button').all_inner_texts())
    await card.screenshot(path='/tmp/b1.png')
    await card.locator('.gother').click();await pg.wait_for_timeout(600)
    print('focused:',await pg.evaluate("document.activeElement.id"),'| label:',await pg.locator('label[for=g-amt]').inner_text())
    await pg.fill('#g-amt','42');await pg.click('[data-a=goallog]');await pg.wait_for_timeout(700)
    print('logged:',await pg.evaluate("gHave(GOALS.find(g=>g.name==='Finish Holes'))"),'| toast:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.fill('#g-amt','30');await pg.click('[data-a=goallog]');await pg.wait_for_timeout(400);print('going back refused:',await pg.evaluate("state.toast&&state.toast.msg"))
    await pg.fill('#g-amt','100');await pg.click('[data-a=goallog]');await pg.wait_for_timeout(700)
    print('now:',await pg.evaluate("gHave(GOALS.find(g=>g.name==='Finish Holes'))"),await pg.locator('.small',has_text='Last time').inner_text())
    await pg.screenshot(path='/tmp/b2.png')
    await pg.evaluate(f"act('goal_save',{{goal:{{who:'{kid}',name:'Read',emoji:'📚',unit:'min',target:120}}}})");await pg.wait_for_timeout(600);await pg.evaluate('state.sheet=null;render()');await pg.wait_for_timeout(300)
    # weekly card gets + Other too
    print('weekly buttons:',await pg.evaluate("[...document.querySelectorAll('.card.goal:not(.fin)')].map(c=>c.querySelector('b').textContent+': '+[...c.querySelectorAll('.gq button')].map(x=>x.textContent).join('|'))"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
