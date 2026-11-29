import asyncio, subprocess
from playwright.async_api import async_playwright
URL='http://localhost:8788/'
def sql(q): subprocess.run(['npx','wrangler','d1','execute','family-chores','--local','--command',q],cwd='/home/claude/family-chores',capture_output=True,check=True)
async def boot(b,w,h,errs,name):
  ctx=await b.new_context(viewport={'width':w,'height':h});pg=await ctx.new_page()
  pg.on('pageerror',lambda e:errs.append(f'{name}: {e}'));pg.on('console',lambda m:m.type=='error' and errs.append(f'{name} console: {m.text}'))
  await pg.goto(URL);await pg.wait_for_timeout(800)
  if await pg.query_selector('[data-form=join]') or await pg.query_selector('[data-j=passphrase]'):
    await pg.fill('[data-j=passphrase]','correct horse battery');await pg.keyboard.press('Enter');await pg.wait_for_timeout(800)
  return pg
async def pin(pg,c):
  await pg.evaluate("A.unlock()");await pg.wait_for_timeout(300)
  for d in c:await pg.click(f'[data-a=key][data-k="{d}"]');await pg.wait_for_timeout(60)
  await pg.wait_for_timeout(700);await pg.evaluate("state.toast=null;renderLayer()")
async def main(phase):
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome');errs=[];out=[]
    for name,(w,h) in {'phone':(390,844),'ipad':(820,1180)}.items():
      pg=await boot(b,w,h,errs,name)
      if phase=='off':
        await pin(pg,'3333')
        out.append((name,'chip',bool(await pg.query_selector('.rw-chip'))))
        await pg.click('[data-a=tab][data-t=achievements]');await pg.wait_for_timeout(300)
        out.append((name,'rewards sections',len(await pg.query_selector_all('.rw-card,.rw-ticket,.rw-famsec .sh'))))
        out.append((name,'badges',len(await pg.query_selector_all('.badge'))))
        await pg.screenshot(path=f'/home/claude/shots/rw/live-off-{name}.png',full_page=True)
      else:
        await pin(pg,'3333')
        out.append((name,'chip',await pg.inner_text('.rw-chip') if await pg.query_selector('.rw-chip') else None))
        await pg.click('.rw-chip');await pg.wait_for_timeout(400);await pg.screenshot(path=f'/home/claude/shots/rw/live-page-{name}.png',full_page=True)
        await pg.click('[data-a=tab][data-t=notifications]');await pg.wait_for_timeout(300);await pg.screenshot(path=f'/home/claude/shots/rw/live-notes-{name}.png',full_page=True)
        await pg.evaluate("A.lock()");await pg.wait_for_timeout(300);await pin(pg,'1111')
        for t in ['overview','rewards','money','owed','history','settings']:
          await pg.evaluate(f"A.rwtab({{id:'{t}'}})");await pg.wait_for_timeout(250)
          if t in('overview','rewards'):await pg.screenshot(path=f'/home/claude/shots/rw/live-admin-{t}-{name}.png',full_page=True)
        await pg.evaluate("A.rwtab({id:'rewards'})");await pg.click('[data-a=rwtpl]');await pg.wait_for_timeout(300)
        await pg.click('[data-a=rwusetpl][data-id="4"]');await pg.wait_for_timeout(300);await pg.click('[data-a=rwsave]');await pg.wait_for_timeout(700)
        out.append((name,'templates saved',await pg.evaluate("rw.list.filter(r=>r.name==='Family ice cream night').length")))
        await pg.evaluate("A.atab({id:'overview'})");await pg.wait_for_timeout(300);await pg.screenshot(path=f'/home/claude/shots/rw/live-admin-home-{name}.png',full_page=True)
      await pg.close()
    print(out);print(errs or 'no errors');await b.close()
import sys;asyncio.run(main(sys.argv[1]))
