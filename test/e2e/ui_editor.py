import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
async def run(b,w,h):
    ctx=await b.new_context(viewport={'width':w,'height':h});pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700);cid=await pg.evaluate("chores.find(c=>c.status==='active'&&c.kind==='recurring').id")
    await pg.evaluate(f"state.toast=null;A.edit({{id:'{cid}'}})");await pg.wait_for_timeout(500);await pg.evaluate("scrollTo(0,0)")
    vis=await pg.evaluate("[...document.querySelectorAll('[data-a=esave]')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.top>=0&&r.bottom<=innerHeight}).length")
    await pg.fill('[data-f=name]',await pg.input_value('[data-f=name]'))
    await pg.locator('[data-a=esave]:visible').first.click();await pg.wait_for_timeout(700)
    saved=await pg.evaluate("!state.editor")
    print(f'{w}px: save visible at top of editor: {vis>0} | saving works: {saved}',errs or '')
    await pg.evaluate(f"A.edit({{id:'{cid}'}})");await pg.wait_for_timeout(300);await pg.evaluate("scrollTo(0,0)");await pg.screenshot(path=f'shots/rw/ed-{w}.png')
    await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w,h in [(390,844),(820,1180),(1280,900)]:await run(b,w,h)
    await b.close()
asyncio.run(main())
