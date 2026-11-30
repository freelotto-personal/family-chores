import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;renderLayer()")
    # ---- chore ----
    await pg.click('[data-a=quick]');await pg.wait_for_timeout(250);await pg.click('.qitem[data-id=chore]');await pg.wait_for_timeout(400)
    print('chore step1:',await pg.locator('.gw-q').inner_text())
    await pg.type('[data-cw=name]','Clean the laundry room',delay=20);await pg.wait_for_timeout(600)
    print('  guessed area:',await pg.locator('.cw-cats .chip.on').inner_text(),'| focus kept:',await pg.evaluate("document.activeElement&&document.activeElement.dataset.cw==='name'"),'| templates:',(await pg.locator('.cw-tpl .chip').all_inner_texts())[:3])
    await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(300)
    print('chore step2 people:',[t.split('\n')[0] for t in await pg.locator('.cw-who').all_inner_texts()])
    await pg.click('.cw-who >> nth=3');await pg.wait_for_timeout(300)
    await pg.click('[data-a=cwkind][data-id=weekly]');await pg.click('[data-a=cwday][data-id="5"]');await pg.wait_for_timeout(200)
    print('chore step3 summary:',await pg.locator('.bdg-sentence').inner_text())
    await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=cwmin][data-id="20"]');await pg.fill('#cw-subs','Wipe the dryer\nSweep the floor')
    await pg.click('[data-a=cwsend]');await pg.wait_for_timeout(900)
    print('chore created:',await pg.evaluate("JSON.stringify(chores.filter(c=>c.name==='Clean the laundry room').map(c=>({cat:c.cat,min:c.min,subs:c.subs.length,rule:c.rule,who:mem(c.who).name})))"),'|',await pg.evaluate("state.toast&&state.toast.msg"))
    # template entry + more options
    await pg.evaluate("state.toast=null;A.templates()");await pg.wait_for_timeout(300);await pg.click('[data-a=usetpl] >> nth=0');await pg.wait_for_timeout(300)
    print('template opens steps at:',await pg.locator('.gw-q').inner_text())
    await pg.click('.cw-who >> nth=2');await pg.click('[data-a=cwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=cwmore]');await pg.wait_for_timeout(400)
    print('more options -> full editor:',await pg.evaluate("!!state.editor&&state.editor.draft.subs.length>0"))
    await pg.evaluate("state.editor=null;render()")
    # ---- reward ----
    await pg.evaluate("act('rw_settings',{key:'on',value:true})");await pg.wait_for_timeout(800)
    await pg.click('[data-a=quick]');await pg.wait_for_timeout(250);await pg.click('.qitem[data-id=reward]');await pg.wait_for_timeout(400)
    print('reward step1 tiles:',[t.split('\n')[1] for t in await pg.locator('.gkind').all_inner_texts()])
    await pg.click('[data-a=rztype][data-id=money]');await pg.wait_for_timeout(200);await pg.fill('#rz-name','Perfect week bonus');await pg.fill('#rz-amt','2')
    await pg.click('[data-a=rznext]');await pg.wait_for_timeout(200)
    print('reward step2 family disabled for money:',await pg.locator('[data-a=rzwho][data-id=family]').is_disabled())
    await pg.click('[data-a=rzwho][data-id=children]');await pg.click('[data-a=rznext]');await pg.wait_for_timeout(200)
    print('reward step3 triggers:',[t.split('\n')[0] for t in await pg.locator('.rw-trigs button').all_inner_texts()])
    await pg.click('[data-a=rztrig][data-id=week]');await pg.wait_for_timeout(200);print('  sentence:',await pg.locator('.bdg-sentence').inner_text())
    await pg.click('[data-a=rznext]');await pg.wait_for_timeout(300)
    print('reward step4 often:',await pg.locator('[data-a=rwfreq]').all_inner_texts(),'| preview shown:',await pg.locator('#rw-prev').count())
    await pg.click('[data-a=rzsend]');await pg.wait_for_timeout(900)
    print('reward saved:',await pg.evaluate("JSON.stringify(rw.list.filter(r=>r.name==='Perfect week bonus').map(r=>({c:r.cents,t:r.trig.k,f:r.freq.k,e:r.elig.k})))"))
    # family experience
    await pg.click('[data-a=quick]');await pg.wait_for_timeout(250);await pg.click('.qitem[data-id=reward]');await pg.wait_for_timeout(300)
    await pg.click('[data-a=rztype][data-id=experience]');await pg.fill('#rz-name','Ice cream night');await pg.click('[data-a=rznext]');await pg.click('[data-a=rzwho][data-id=family]');await pg.click('[data-a=rznext]');await pg.wait_for_timeout(200)
    print('family triggers:',[t.split('\n')[0] for t in await pg.locator('.rw-trigs button').all_inner_texts()])
    await pg.click('[data-a=rztrig][data-id=fam_streak]');await pg.click('[data-a=rznext]');await pg.click('[data-a=rzsend]');await pg.wait_for_timeout(900)
    print('family reward saved:',await pg.evaluate("rw.list.some(r=>r.name==='Ice cream night'&&r.scope==='family')"))
    await pg.evaluate("act('rw_settings',{key:'on',value:false})");await pg.wait_for_timeout(500)
    print(errs or 'no errors');await b.close()
asyncio.run(main())
