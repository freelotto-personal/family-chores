import asyncio,json
from playwright.async_api import async_playwright
VF='/home/claude/family-chores/public/version.json'
def setv(v): open(VF,'w').write(json.dumps({'v':v}))
async def main():
  setv('b1')
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    print('start',flush=True);pg.on('framenavigated',lambda f: print('nav',f.url,flush=True) if f==pg.main_frame else None);await pg.goto('http://localhost:8788/',timeout=15000);print('loaded',flush=True);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    print('joined',flush=True);await pg.evaluate("A.unlock()");print('pad',await pg.locator('[data-a=key]').count(),flush=True);await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]',timeout=5000);print('k',flush=True);await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(1200)
    # stall the service worker check like an iPhone might
    await pg.evaluate("navigator.serviceWorker.getRegistration=()=>new Promise(()=>{});0")
    print('in',flush=True);await pg.evaluate("A.quick()");await pg.wait_for_timeout(300);await pg.evaluate("window.__m=1")
    setv('b2');await pg.evaluate("dispatchEvent(new Event('focus'))");await pg.wait_for_timeout(1200)
    print('bar:',await pg.locator('.updbar').count());await pg.locator('.updbar').screenshot(path='/tmp/bar.png')
    print('tapping',flush=True);await pg.click('.updbar button');print('tapped',flush=True);await pg.wait_for_timeout(3000);print('waited',await pg.evaluate('location.href'),flush=True)
    print('reloaded after tap:',await pg.evaluate("window.__m===undefined"),'| signed in:',await pg.evaluate("!!state.me"),'| bar gone:',await pg.locator('.updbar').count()==0)
    print(errs or 'no errors');await b.close()
  setv('dev')
asyncio.run(main())
