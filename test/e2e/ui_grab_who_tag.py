import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    pg=await (await b.new_context(viewport={'width':390,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto('http://localhost:8799/');await pg.wait_for_timeout(1500)
    await pg.fill('[data-j=passphrase]','homebase demo');await pg.keyboard.press('Enter');await pg.wait_for_timeout(1200)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111': await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(1200)
    await pg.evaluate("state.tab='family';state.member=null;render();0");await pg.wait_for_timeout(400)
    print('kids:',await pg.evaluate("[...document.querySelectorAll('main .tag')].map(t=>t.textContent).filter(t=>/only/i.test(t))"))
    r=await pg.evaluate("(()=>{const r=rwList().find(x=>x.name==='Rake the front yard');r.elig={k:'some',ids:active().filter(m=>m.role!=='admin').slice(0,2).map(m=>m.id)};render();return 1})()");await pg.wait_for_timeout(300)
    print('some:',await pg.evaluate("[...document.querySelectorAll('main .tag')].map(t=>t.textContent).filter(t=>/only/i.test(t))"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
