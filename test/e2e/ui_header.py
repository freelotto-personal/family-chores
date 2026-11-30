import asyncio
from playwright.async_api import async_playwright
async def login(pg,pin):
    await pg.evaluate("state.me&&A.lock&&A.lock()");await pg.wait_for_timeout(400)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in pin:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1000)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    for w in [375,390,430]:
      pg=await (await b.new_context(viewport={'width':w,'height':844})).new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
      await pg.goto('http://localhost:8788/');await pg.wait_for_timeout(900)
      if await pg.query_selector('[data-j=passphrase]'):
        await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
      await login(pg,'1111');await pg.evaluate("act('rw_settings',{key:'on',value:true})");await pg.wait_for_timeout(500)
      for who,pin in [('kid','3333'),('dad','1111')]:
        await login(pg,pin)
        bad=[]
        for t in ['mine','family','achievements','notifications','more','rewards','goals']:
          await pg.evaluate(f"state.toast=null;state.tab='{t}';render();scrollTo(0,0)");await pg.wait_for_timeout(200)
          o=await pg.evaluate("(()=>{const h=document.querySelector('.top h1'),t=document.querySelector('.top .tools');if(!h||!t)return null;const r=document.createRange();r.selectNodeContents(h);const hr=r.getBoundingClientRect(),tr=t.getBoundingClientRect();return [h.textContent,Math.round(hr.right),Math.round(tr.left)]})()")
          if o and o[1]>o[2]:bad.append(o)
        print(w,who,'overlaps:',bad or 'none')
        await pg.evaluate("state.tab='achievements';render();scrollTo(0,0)");await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'/tmp/hd_{w}_{who}.png',clip={'x':0,'y':0,'width':w,'height':150})
      if w==390:
        await login(pg,'3333');await pg.click('.who-bal');await pg.wait_for_timeout(400);print('tap balance ->',await pg.evaluate("state.tab"))
        await pg.click('.who.split .lk');await pg.wait_for_timeout(400);print('tap lock -> signed out:',await pg.evaluate("!state.me"))
      await login(pg,'1111');await pg.evaluate("act('rw_settings',{key:'on',value:false})");await pg.wait_for_timeout(400)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
