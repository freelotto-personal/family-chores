import asyncio
from playwright.async_api import async_playwright
async def login(pg,pin):
    if await pg.evaluate("!!state.me"):
        await pg.evaluate("A.lock()");await pg.wait_for_timeout(500)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in pin:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1000)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await login(pg,'1111')
    for k in ['on','money']: await pg.evaluate(f"act('rw_settings',{{key:'{k}',value:true}})");await pg.wait_for_timeout(300)
    kid=await pg.evaluate("active().find(m=>m.name==='Vivi').id")
    await pg.evaluate(f"act('rw_adjust',{{to:'{kid}',cents:2000,kind:'bonus',note:'test'}})");await pg.wait_for_timeout(500)
    await pg.evaluate(f"state.toast=null;A.rwpage({{id:'{kid}'}})");await pg.wait_for_timeout(500)
    await pg.locator('.sh',has_text='Saving for').scroll_into_view_if_needed();await pg.screenshot(path='/tmp/s0.png')
    await pg.click('[data-a=storeadd]');await pg.wait_for_timeout(400)
    await pg.fill('#st-url','https://www.example.com/hoodie');await pg.click('[data-a=stlook]');await pg.wait_for_timeout(2500)
    print('lookup note:',await pg.locator('.sheet .field .small').first.inner_text())
    await pg.fill('#st-name','Gray zip-up sweatshirt');await pg.fill('#st-price','45');await pg.screenshot(path='/tmp/s1.png')
    await pg.click('[data-a=stsave]');await pg.wait_for_timeout(700)
    await pg.click('[data-a=storeadd]');await pg.wait_for_timeout(400);await pg.click('[data-a=stkind][data-id=gift]');await pg.wait_for_timeout(150)
    await pg.click('[data-a=stamt][data-id="15"]');await pg.wait_for_timeout(150);print('gift link:',await pg.input_value('#st-url'));await pg.screenshot(path='/tmp/s2.png')
    await pg.click('[data-a=stsave]');await pg.wait_for_timeout(700)
    print('store:',await pg.evaluate("STORE.map(x=>[x.name,x.cents,x.status])"))
    # Vivi
    await login(pg,'3333');await pg.evaluate("state.toast=null;state.tab='mine';render()");await pg.wait_for_timeout(300)
    s=pg.locator('.st-strip');print('home strip:',(await s.inner_text()).replace('\n',' | ') if await s.count() else None)
    if await s.count():await s.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/s3.png')
    await pg.evaluate(f"A.rwpage({{id:'{kid}'}})");await pg.wait_for_timeout(500)
    print('links visible to kid:',await pg.locator('.st-card a').count())
    rb=pg.locator('[data-a=storeredeem]')
    print('redeem buttons:',await rb.count())
    if await rb.count():
      await rb.first.click();await pg.wait_for_timeout(200);print('confirm:',await rb.first.inner_text());await rb.first.click();await pg.wait_for_timeout(800)
    await pg.locator('.st-list').scroll_into_view_if_needed();await pg.screenshot(path='/tmp/s4.png')
    # Dad: banner + overview
    await login(pg,'1111');await pg.evaluate("state.toast=null;state.tab='admin';state.admin='overview';render()");await pg.wait_for_timeout(400)
    print('needs you:',await pg.locator('.rw-needs').inner_text() if await pg.locator('.rw-needs').count() else None)
    sec=pg.locator('.st-list').first
    if await sec.count():await sec.scroll_into_view_if_needed();await pg.screenshot(path='/tmp/s5.png');print('parent buttons:',await sec.locator('.gq').first.locator('a,button').all_inner_texts())
    for k in ['on']: await pg.evaluate(f"act('rw_settings',{{key:'{k}',value:false}})");await pg.wait_for_timeout(300)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
