import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
SWIPE="""async([sel,dist,ms])=>{const el=document.querySelector(sel);const r=el.getBoundingClientRect();const x=r.left+r.width/2,y0=r.top+Math.min(10,r.height/2);
 const mk=(t,y)=>{const tc=new Touch({identifier:1,target:el,clientX:x,clientY:y});el.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[tc],changedTouches:[tc],bubbles:true,cancelable:true}))};
 mk('touchstart',y0);const steps=10;for(let i=1;i<=steps;i++){await new Promise(r=>setTimeout(r,ms/steps));mk('touchmove',y0+dist*i/steps)}mk('touchend',y0+dist);await new Promise(r=>setTimeout(r,400));return !!document.querySelector('#layer .sheet')}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700)
    oid=await pg.evaluate("Object.values(occs).find(o=>o.status==='open'&&chores.some(c=>c.id===o.cid)).id")
    await pg.evaluate("scrollTo(0,300)");y0=await pg.evaluate("scrollY")
    await pg.evaluate(f"A.open({{id:'{oid}'}})");await pg.wait_for_timeout(400)
    print('edit button on chore sheet:',await pg.locator('.sheet .shead [data-a=edit]').count(),'| page locked:',await pg.evaluate("document.documentElement.classList.contains('sheet-open')"))
    print('short swipe on bar -> still open:',await pg.evaluate(SWIPE,['#layer .sheet .grab',50,600]))
    print('full swipe on bar -> still open:',await pg.evaluate(SWIPE,['#layer .sheet .grab',200,250]),'| page did not move:',await pg.evaluate("scrollY")==y0)
    await pg.evaluate(f"A.open({{id:'{oid}'}})");await pg.wait_for_timeout(400)
    print('swipe on header -> still open:',await pg.evaluate(SWIPE,['#layer .sheet .shead h3',180,250]))
    await pg.evaluate(f"A.open({{id:'{oid}'}})");await pg.wait_for_timeout(400)
    await pg.click('.sheet .shead [data-a=edit]');await pg.wait_for_timeout(500)
    print('edit opens the chore editor:',await pg.evaluate("!!state.editor&&state.tab==='admin'"),'| sheet closed:',await pg.evaluate("!state.sheet"))
    gid=await pg.evaluate("(GOALS||[]).find(g=>g.status==='active')?.id")
    await pg.evaluate(f"A.goalopen({{id:'{gid}'}})");await pg.wait_for_timeout(400)
    print('edit button on goal sheet:',await pg.locator('.sheet .shead [data-a=goaledit]').count())
    await pg.click('.sheet .shead [data-a=goaledit]');await pg.wait_for_timeout(400);print('goal editor open:',await pg.evaluate("state.sheet&&state.sheet.type"))
    print(errs or 'no errors');await b.close()
asyncio.run(main())
