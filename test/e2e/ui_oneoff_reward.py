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
    for k in ['on','bonus','money','goods']: await pg.evaluate(f"act('rw_settings',{{key:'{k}',value:true}})");await pg.wait_for_timeout(250)
    await pg.evaluate("A.oneoff({})");await pg.wait_for_timeout(400)
    await pg.fill('#o-name','Wash the windows')
    print('reward options:',await pg.locator('[data-a=orwtype]').all_inner_texts())
    await pg.click('[data-a=orwtype][data-id=money]');await pg.wait_for_timeout(200)
    print('focus:',await pg.evaluate('document.activeElement.id'));await pg.fill('#o-rwd','7.50')
    await pg.locator('.orw').scroll_into_view_if_needed();await pg.screenshot(path='/tmp/r1.png')
    await pg.click('[data-a=osave]');await pg.wait_for_timeout(800)
    print('toast:',await pg.evaluate('state.toast&&state.toast.msg'),await pg.evaluate('JSON.stringify(rw&&rw.cfg)'))
    v=await pg.evaluate("vols.filter(v=>v.name==='Wash the windows').at(-1)")
    print('reward made:',await pg.evaluate(f"linkedRewards('{v['id']}').map(r=>[r.cents,r.approval])"))
    await pg.evaluate("state.toast=null;state.tab='family';state.member=null;render()");await pg.wait_for_timeout(300)
    print('grab card tags:',await pg.locator('.row',has_text='Wash the windows').first.locator('.tag').all_inner_texts())
    # edit it: prefilled
    await pg.evaluate(f"A.edit({{id:'{v['id']}'}})");await pg.wait_for_timeout(400)
    print('edit prefilled:',await pg.locator('[data-a=orwtype].on').inner_text(),await pg.input_value('#o-rwd'))
    await pg.click('[data-a=orwtype][data-id=experience]');await pg.fill('#o-rwn','Ice cream with Dad');await pg.click('[data-a=osave]');await pg.wait_for_timeout(800)
    print('now an experience:',await pg.evaluate(f"linkedRewards('{v['id']}').map(r=>[r.type,r.name])"))
    await pg.evaluate(f"A.edit({{id:'{v['id']}'}})");await pg.wait_for_timeout(400)
    print('edit keeps type:',await pg.locator('[data-a=orwtype].on').inner_text());await pg.locator('.orw').scroll_into_view_if_needed();await pg.screenshot(path='/tmp/r2.png')
    await pg.click('[data-a=orwtype][data-id=""]');await pg.click('[data-a=osave]');await pg.wait_for_timeout(800)
    print('removed:',await pg.evaluate(f"linkedRewards('{v['id']}').length"))
    print(errs or 'no errors')
    for k in ['on']: await pg.evaluate(f"act('rw_settings',{{key:'{k}',value:false}})");await pg.wait_for_timeout(300)
    await b.close()
asyncio.run(main())
