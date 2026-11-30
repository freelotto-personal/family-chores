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
    await pg.evaluate("act('oneoff_create',{name:'Zed grab',who:null,date:TODAY,min:40,cat:'misc',diff:'hard',ins:''})");await pg.wait_for_timeout(500)
    vid=await pg.evaluate("vols.find(v=>v.name==='Zed grab').id")
    await pg.evaluate("state.tab='admin';state.admin='chores';state.toast=null;render()");await pg.wait_for_timeout(300)
    await pg.click(f'.row[data-id="{vid}"]');await pg.wait_for_timeout(300)
    print('draft claimable:',await pg.evaluate("state.sheet.draft.claimable"))
    await pg.click('[data-a=oclaim]');print('after toggle:',await pg.evaluate("state.sheet.draft.claimable"))
    await pg.click('[data-a=osave]');await pg.wait_for_timeout(700)
    print('saved claimable:',await pg.evaluate(f"vols.find(v=>v.id==='{vid}').claimable"),'toast:',await pg.evaluate("state.toast&&state.toast.msg||state.toast"))
    await pg.click(f'.row[data-id="{vid}"]');await pg.wait_for_timeout(300)
    await pg.click('[data-a=oremove]');await pg.click('[data-a=oremove]');await pg.wait_for_timeout(700)
    print('status:',await pg.evaluate(f"(vols.find(v=>v.id==='{vid}')||{{}}).status"),'| row left:',await pg.locator(f'.row[data-id="{vid}"]').count(),'toast:',await pg.evaluate("state.toast&&state.toast.msg||state.toast"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
