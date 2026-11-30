import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
VIS="(sel)=>{const el=document.querySelector(sel);if(!el)return 'missing';const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844});pg=await ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900)
    if await pg.query_selector('[data-j=passphrase]'):
      await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(900)
    await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
    for d in '1111':await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;A.atab({id:'achievements'})");await pg.wait_for_timeout(400)
    n0=await pg.evaluate("BADGES.length")
    # chores: each person, a streak, A stretch, default name
    await pg.click('[data-a=bdgadd]');await pg.wait_for_timeout(300);await pg.click('[data-a=bdgown]');await pg.wait_for_timeout(300)
    print('step1:',await pg.locator('.gw-q').inner_text(),await pg.locator('.bw-who .gkind b').all_inner_texts())
    await pg.click('[data-a=bwwho][data-id=each]');await pg.wait_for_timeout(200)
    print('step2:',await pg.locator('.gw-q').inner_text(),(await pg.locator('.gkind b').all_inner_texts())[:5])
    await pg.click('[data-a=bwwhat][data-id=best]');await pg.wait_for_timeout(200)
    print('step3 presets:',[t.replace('\n',' ') for t in await pg.locator('.gpre .gkind').all_inner_texts()],'|',await pg.locator('.bdg-sentence').inner_text())
    await pg.click('[data-a=bwpre][data-id="12"]');await pg.click('[data-a=bwnext]');await pg.wait_for_timeout(200)
    print('step4:',await pg.locator('.bdg-top .badge b').inner_text(),'|',await pg.locator('.bdg-top .bdg-sentence').inner_text(),'| Add visible:',await pg.evaluate(VIS,'.sheet .sfoot [data-a=bwsend]'))
    await pg.screenshot(path='shots/rw/bw4.png')
    await pg.click('[data-a=bwsend]');await pg.wait_for_timeout(800)
    print('added:',await pg.evaluate(f"BADGES.length=={n0}+1&&BADGES.some(b=>b.stat==='best'&&b.n===12&&b.scope==='person')"))
    # goals: every kid, minutes of music, chore picker etc.
    await pg.click('[data-a=bdgside][data-id=goals]');await pg.wait_for_timeout(200);await pg.click('[data-a=bdgadd]');await pg.wait_for_timeout(300);await pg.click('[data-a=bdgown]');await pg.wait_for_timeout(300)
    await pg.click('[data-a=bwwho][data-id=kids]');await pg.wait_for_timeout(200)
    print('goal tiles:',await pg.locator('.gkind b').all_inner_texts())
    await pg.click('[data-a=bwwhat][data-id=gmin]');await pg.wait_for_timeout(200);await pg.select_option('[data-bw=gkind]','music');await pg.wait_for_timeout(200)
    print('goal sentence:',await pg.locator('.bdg-sentence').inner_text())
    await pg.fill('[data-bw=n]','300');await pg.click('[data-a=bwnext]');await pg.wait_for_timeout(200);await pg.click('[data-a=bwsend]');await pg.wait_for_timeout(800)
    print('goal added:',await pg.evaluate("BADGES.some(b=>b.stat==='every'&&b.of==='gmin'&&b.gkind==='music'&&b.n===300)"))
    # pinned buttons: open the long achievement editor, member editor, goal editor
    k=await pg.evaluate("BADGES[0].k");await pg.evaluate(f"A.bdgedit({{id:'{k}'}})");await pg.wait_for_timeout(300)
    print('achievement editor Save pinned:',await pg.evaluate(VIS,'.sheet .sfoot [data-a=bdgsave]'))
    await pg.evaluate("state.sheet=null;renderLayer();A.atab({id:'members'})");await pg.wait_for_timeout(300);await pg.click('[data-a=editmem] >> nth=1');await pg.wait_for_timeout(400)
    print('member editor Save pinned:',await pg.evaluate(VIS,'.sheet [data-a=msave]'))
    await pg.evaluate("state.sheet=null;renderLayer()")
    for k2 in ['every','best']: pass
    print(errs or 'no errors');await b.close()
asyncio.run(main())
