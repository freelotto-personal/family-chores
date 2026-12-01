"""Builds the demo family (Dad, Mom, Vivi, Ella, Vince) with six weeks of history, then exports it to SQL.

Runs the real app locally (wrangler dev) and uses its own actions, so every record is shaped exactly as the app makes it.
Only the past is written with SQL: chores and rewards are backdated, the history is checked off, and then the app's
own engine works out the streaks, badges and rewards from that history.

  python3 scripts/demo/build.py            # writes demo.sql at the repo root

Needs .dev.vars with PIN_PEPPER and SETUP_TOKEN (the demo site is deployed with the same PIN_PEPPER).
"""
import json, os, random, shutil, subprocess, sys, time, urllib.request, urllib.error, uuid
from datetime import date, datetime, timedelta, time as dtime
from zoneinfo import ZoneInfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
STATE = os.path.join(ROOT, '.demo-state')
PORT = 8799
BASE = f'http://127.0.0.1:{PORT}'
TZ = ZoneInfo('America/Chicago')
PASS = 'homebase demo'
PINS = {'Dad': '1111', 'Mom': '2222', 'Vivi': '3333', 'Ella': '4444', 'Vince': '5555'}
random.seed(7)

def env_vars():
  out = {}
  for line in open(os.path.join(ROOT, '.dev.vars')):
    if '=' in line and not line.strip().startswith('#'):
      k, v = line.strip().split('=', 1); out[k] = v.strip().strip('"')
  return out

def run(args, **kw):
  return subprocess.run(args, cwd=ROOT, capture_output=True, text=True, check=True, **kw)

def sql(q):
  path = os.path.join(STATE, 'q.sql')
  open(path, 'w').write(q)
  try: run(['npx', 'wrangler', 'd1', 'execute', 'family-chores', '--local', '--persist-to', STATE, '--file', path, '-y'])
  except subprocess.CalledProcessError as e: sys.exit(f'SQL failed: {e.stdout}\n{e.stderr}\n{q[:500]}')

def rows(q):
  r = run(['npx', 'wrangler', 'd1', 'execute', 'family-chores', '--local', '--persist-to', STATE, '--command', q, '--json'])
  return json.loads(r.stdout[r.stdout.index('['):])[0]['results']

def lit(v):
  if v is None: return 'null'
  if isinstance(v, bool): return '1' if v else '0'
  if isinstance(v, (int, float)): return str(v)
  return "'" + str(v).replace("'", "''") + "'"

class Dev:
  def __init__(s): s.c = {}
  def req(s, path, body=None, ok=True):
    h = {'content-type': 'application/json', 'origin': BASE}
    if s.c: h['cookie'] = '; '.join(f'{k}={v}' for k, v in s.c.items())
    r = urllib.request.Request(BASE + '/api/' + path, data=json.dumps(body).encode() if body is not None else None, headers=h)
    try: resp = urllib.request.urlopen(r); code = resp.status
    except urllib.error.HTTPError as e: resp = e; code = e.code
    for sc in resp.headers.get_all('set-cookie') or []:
      k, v = sc.split(';')[0].split('=', 1); s.c[k] = v
    out = json.loads(resp.read())
    if ok and code != 200: sys.exit(f'{path} {body} -> {code} {out}')
    return out
  def act(s, t, **k): return s.req('action', {'type': t, **k}).get('result', {})
  def state(s): return s.req('state')

# ---------- dates ----------
TODAY = datetime.now(TZ).date()
MON = TODAY - timedelta(days=TODAY.weekday())
W0 = MON - timedelta(weeks=6)              # six full weeks of history, then this week so far
iso = lambda d: d.isoformat()
def moment(d, h, m=0):                     # a local time on a day, as the UTC string the app stores
  return datetime.combine(d, dtime(h, m), TZ).astimezone(ZoneInfo('UTC')).strftime('%Y-%m-%dT%H:%M:%S.000Z')

def main():
  v = env_vars()
  shutil.rmtree(STATE, ignore_errors=True); os.makedirs(STATE)
  run(['npx', 'wrangler', 'd1', 'migrations', 'apply', 'family-chores', '--local', '--persist-to', STATE], input='y\n')
  log = open(os.path.join(STATE, 'dev.log'), 'w')
  srv = subprocess.Popen(['npx', 'wrangler', 'dev', '--port', str(PORT), '--ip', '127.0.0.1', '--persist-to', STATE], cwd=ROOT, stdout=log, stderr=log)
  try:
    for _ in range(60):
      try: urllib.request.urlopen(BASE + '/api/state'); break
      except urllib.error.HTTPError: break
      except Exception: time.sleep(1)
    build(v)
  finally:
    srv.terminate(); srv.wait()
  export()

def build(v):
  # ---------- household and people ----------
  dad = Dev()
  dad.req('setup', {'token': v['SETUP_TOKEN'], 'household': 'The Vogts', 'passphrase': PASS, 'name': 'Dad', 'pin': PINS['Dad'], 'color': '#2F6BD8', 'personal': True})
  people = [('Mom', 'admin', '#C2410C', 90), ('Vivi', 'member', '#7C3AED', 60), ('Ella', 'member', '#DB2777', 60), ('Vince', 'member', '#059669', 45)]
  for n, role, color, target in people:
    dad.act('member_save', member={'name': n, 'role': role, 'color': color, 'target': target, 'pin': PINS[n]})
  st = dad.state(); ID = {m['name']: m['id'] for m in st['members']}
  def who(n):
    d = Dev(); d.req('join', {'passphrase': PASS, 'personal': True}); d.req('unlock', {'pin': PINS[n]}); return d
  mom, vivi, ella, vince = who('Mom'), who('Vivi'), who('Ella'), who('Vince')

  # ---------- chores (Mon=0 … Sun=6) ----------
  daily = {'k': 'daily'}; wk = lambda *d: {'k': 'weekly', 'd': list(d)}
  CH = [
    ('Vivi', 'Make my bed', 'bedroom', 3, 'easy', daily, []),
    ('Vivi', 'Unload the dishwasher', 'kitchen', 10, 'easy', wk(0, 2, 4), []),
    ('Vivi', 'Clean the bathroom sink', 'bathroom', 10, 'medium', wk(5), ['Clear the counter', 'Scrub the sink', 'Wipe the mirror']),
    ('Vivi', 'Fold and put away laundry', 'laundry', 15, 'medium', wk(6), []),
    ('Ella', 'Make my bed', 'bedroom', 3, 'easy', daily, []),
    ('Ella', 'Set the table', 'kitchen', 5, 'easy', wk(0, 1, 2, 3), []),
    ('Ella', 'Walk Monty', 'pets', 20, 'easy', wk(1, 3, 5), []),
    ('Ella', 'Vacuum my room', 'bedroom', 15, 'medium', wk(5), []),
    ('Vince', 'Make my bed', 'bedroom', 3, 'easy', daily, []),
    ('Vince', 'Feed Monty', 'pets', 5, 'easy', daily, []),
    ('Vince', 'Take out the recycling', 'garbage', 10, 'easy', wk(0), []),
    ('Vince', 'Pick up toys', 'living', 10, 'easy', wk(2, 4), []),
    ('Dad', 'Bins to the curb', 'garbage', 10, 'easy', wk(0), []),
    ('Dad', 'Clean out the cars', 'maint', 30, 'hard', wk(5), []),
    ('Mom', 'Plan the week’s meals', 'kitchen', 30, 'medium', wk(6), []),
    ('Mom', 'Water the plants', 'living', 10, 'easy', wk(2), []),
  ]
  for n, name, cat, mins, diff, rule, subs in CH:
    dad.act('chore_save', chore={'name': name, 'who': ID[n], 'rule': rule, 'min': mins, 'diff': diff, 'cat': cat, 'subs': subs, 'ins': ''})

  # The family has been using it for six weeks: start everything then and rebuild the to-dos from there.
  start = iso(W0 - timedelta(days=1))
  sql(f"""delete from occurrences;
  update chores set start_date = {lit(iso(W0))}, gen_from = {lit(iso(W0))}, created_at = {lit(moment(W0 - timedelta(days=2), 19))};
  update households set gen_through = {lit(start)}, created_at = {lit(moment(W0 - timedelta(days=2), 19))}, stats_key = null, version = version + 1;
  update members set created_at = {lit(moment(W0 - timedelta(days=2), 19))};""")
  dad.state()

  # ---------- six weeks of chores done ----------
  occ = rows('select o.id, o.who, o.due, o.subs, c.name from occurrences o join chores c on c.id = o.chore_id order by o.due')
  N = {i: n for n, i in ID.items()}
  late = {('Ella', 2), ('Vince', 1), ('Vince', 4), ('Mom', 4)}   # one late chore breaks that person's week
  lateDone = set()
  todayDone = {'Vivi': 1.0, 'Ella': 0.5, 'Vince': 0.0, 'Dad': 1.0, 'Mom': 0.0}
  S = []; act = []
  for o in occ:
    d = date.fromisoformat(o['due']); n = N[o['who']]; w = (d - W0).days // 7
    if d > TODAY: continue
    if d == TODAY:
      mine = [x for x in occ if x['who'] == o['who'] and x['due'] == o['due']]
      if mine.index(o) >= round(len(mine) * todayDone[n]): continue
    subs = json.dumps([1] * len(json.loads(o['subs'])))
    if (n, w) in late and d.weekday() < 5 and (n, w) not in lateDone:
      lateDone.add((n, w)); dd = d + timedelta(days=1); ot = 0
    elif n == 'Vivi' and d < TODAY and random.random() < 0.3 and d.weekday() not in (0,) and d - timedelta(days=1) >= W0:
      dd = d - timedelta(days=1); ot = 1   # Vivi often gets ahead (Early bird)
    else:
      dd = d; ot = 1
    at = moment(dd, random.choice([7, 16, 17, 18, 19]), random.randint(0, 59))
    if dd > TODAY or (dd == TODAY and datetime.now(TZ).hour < 7): dd, at = d, moment(d, 7, 5)
    S.append(f"update occurrences set status='done', done_date={lit(iso(dd))}, completed_at={lit(at)}, completed_by={lit(o['who'])}, on_time={ot}, subs={lit(subs)} where id={lit(o['id'])};")
    if (TODAY - dd).days <= 3:
      act.append((o['who'], f"completed <b>{o['name']}</b>{'' if ot else ' (late)'}", at))
  sql('\n'.join(S))

  # ---------- rewards ----------
  dad.act('rw_settings', key='on', value=True)
  kids = {'k': 'children'}
  R = [
    {'type': 'money', 'name': 'Perfect week bonus', 'emoji': '⭐', 'cents': 200, 'scope': 'individual', 'elig': kids, 'trig': {'k': 'week', 'pct': 100}, 'freq': {'k': 'period'}, 'approval': 'auto'},
    {'type': 'money', 'name': '4-week streak', 'emoji': '🔥', 'cents': 500, 'scope': 'individual', 'elig': kids, 'trig': {'k': 'streak', 'n': 4}, 'freq': {'k': 'every'}, 'approval': 'auto'},
    {'type': 'experience', 'name': 'Pick Friday’s movie', 'emoji': '🎬', 'scope': 'individual', 'elig': kids, 'trig': {'k': 'badge', 'badge': 'pw'}, 'freq': {'k': 'once'}, 'approval': 'manual'},
    {'type': 'privilege', 'name': 'Stay up 30 minutes late', 'emoji': '🌙', 'scope': 'individual', 'elig': kids, 'trig': {'k': 'count', 'n': 50, 'count': 'all'}, 'freq': {'k': 'once'}, 'approval': 'auto'},
    {'type': 'experience', 'name': 'Pizza and game night', 'emoji': '🍕', 'scope': 'family', 'trig': {'k': 'fam_total', 'n': 3}, 'freq': {'k': 'once'}, 'approval': 'auto'},
    {'type': 'experience', 'name': 'Waterpark day', 'emoji': '🌊', 'scope': 'family', 'trig': {'k': 'fam_total', 'n': 8}, 'freq': {'k': 'once'}, 'approval': 'auto'},
  ]
  for r in R: dad.act('rw_save', reward={**r, 'start': iso(TODAY), 'trackFrom': 'existing'})
  # bonus chores up for grabs, with money on them: one done last weekend, one waiting today
  car_day = MON - timedelta(days=2)
  dad.act('oneoff_create', name='Wash the car', cat='outdoors', min=45, diff='medium', date=iso(TODAY), grab={'k': 'children'})
  dad.act('oneoff_create', name='Rake the front yard', cat='outdoors', min=30, diff='medium', date=iso(TODAY), grab={'k': 'some', 'ids': [ID['Vivi'], ID['Ella']]})
  st = dad.state(); C = {c['name']: c['id'] for c in st['chores']}
  dad.act('rw_save', reward={'type': 'money', 'name': 'Wash the car', 'emoji': '🚗', 'cents': 500, 'scope': 'individual', 'elig': kids, 'trig': {'k': 'chore', 'chore': C['Wash the car']}, 'freq': {'k': 'each'}, 'approval': 'manual'})
  dad.act('rw_save', reward={'type': 'money', 'name': 'Rake the front yard', 'emoji': '🍂', 'cents': 400, 'scope': 'individual', 'elig': {'k': 'some', 'ids': [ID['Vivi'], ID['Ella']]}, 'trig': {'k': 'chore', 'chore': C['Rake the front yard']}, 'freq': {'k': 'each'}, 'approval': 'auto'})
  vince.act('claim', id=C['Wash the car'])
  st = vince.state(); car = [o for o in st['occs'] if o['cid'] == C['Wash the car']][0]
  vince.act('complete', id=car['id'])
  sql(f"""update rewards set start_date = {lit(iso(W0))}, track_from = null, created_at = {lit(moment(W0, 8))}, updated_at = {lit(moment(W0, 8))};
  update chores set start_date = {lit(iso(car_day))}, gen_from = {lit(iso(car_day))}, rule = json_set(rule, '$.date', {lit(iso(car_day))}) where id = {lit(C['Wash the car'])};
  update occurrences set orig = {lit(iso(car_day))}, due = {lit(iso(car_day))}, done_date = {lit(iso(car_day))}, completed_at = {lit(moment(car_day, 11, 20))} where id = {lit(car['id'])};
  delete from reward_awards; delete from reward_ledger; delete from notes;
  update households set reward_cfg = json_set(reward_cfg, '$.since', {lit(iso(W0))}), stats_key = null, version = version + 1;""")
  st = dad.state()   # the app awards everything earned in those six weeks

  aw = st['rewards']['awards']
  def find(name, n): return [a for a in aw if a['name'] == name and a['to'] == ID[n]]
  for a in find('Wash the car', 'Vince'): dad.act('rw_decide', id=a['id'], approve=True)
  for a in find('Pick Friday’s movie', 'Vivi'): dad.act('rw_decide', id=a['id'], approve=True); dad.act('rw_fulfill', id=a['id'], date=iso(MON - timedelta(days=3)))
  for a in find('Pick Friday’s movie', 'Vince'): dad.act('rw_decide', id=a['id'], approve=True)
  # Ella's movie pick is left waiting, so a parent has something to approve

  # ---------- money: a bonus, a payout, and a cash-out request ----------
  dad.act('rw_adjust', to=ID['Vivi'], cents=300, kind='bonus', note='Helped carry in the groceries', idem=str(uuid.uuid4()))
  mom.act('rw_adjust', to=ID['Ella'], cents=200, kind='bonus', note='Read to Vince at bedtime', idem=str(uuid.uuid4()))
  dad.act('rw_pay', to=ID['Vivi'], cents=500, idem=str(uuid.uuid4()))
  dad.act('rw_pay', to=ID['Vince'], cents=300, idem=str(uuid.uuid4()))

  # ---------- the store: something each kid is saving for ----------
  def item(n, name, cents, site):
    return dad.act('store_save', item={'for': ID[n], 'kind': 'item', 'name': name, 'cents': cents, 'site': site})['id']
  book = item('Vivi', 'Wings of Fire: The Dark Secret', 899, 'Target')
  vivi.act('store_redeem', id=book); dad.act('store_ordered', id=book); dad.act('store_done', id=book)
  item('Vivi', 'LEGO Friends Heartlake Café', 2999, 'LEGO')
  item('Ella', 'Crayola Super Tips markers (100)', 2499, 'Amazon')
  item('Ella', 'Taylor Swift friendship bracelet kit', 1599, 'Target')
  item('Vince', 'Nerf Elite 2.0 blaster', 2499, 'Walmart')
  vince.act('store_save', item={'for': ID['Vince'], 'kind': 'item', 'name': 'Pokémon card booster pack', 'cents': 1099, 'site': 'Target', 'why': 'I want to trade with Max'})
  ella.act('store_cashreq', cents=500)

  # ---------- goals ----------
  sql("update households set rules = json_set(rules, '$.goals', json('true')), version = version + 1;")
  g = {}
  g['read'] = dad.act('goal_save', goal={'who': ID['Vivi'], 'kind': 'read', 'name': 'Read every week', 'emoji': '📚', 'unit': 'min', 'target': 120, 'ask': 'What are you reading?'})['id']
  g['piano'] = mom.act('goal_save', goal={'who': ID['Ella'], 'kind': 'music', 'name': 'Piano practice', 'emoji': '🎹', 'unit': 'session', 'sname': 'practice', 'target': 3, 'smin': 15})['id']
  g['dogman'] = dad.act('goal_save', goal={'who': ID['Vince'], 'mode': 'finish', 'kind': 'read', 'name': 'Finish Dog Man: Mothering Heights', 'emoji': '📖', 'unit': 'page', 'target': 240, 'due': iso(TODAY + timedelta(days=12))})['id']
  g['soccer'] = dad.act('goal_save', goal={'who': ID['Vince'], 'kind': 'sport', 'name': 'Soccer drills', 'emoji': '⚽', 'unit': 'min', 'target': 60})['id']
  g['run'] = dad.act('goal_save', goal={'who': ID['Dad'], 'kind': 'move', 'name': 'Run', 'emoji': '🏃', 'unit': 'min', 'target': 90})['id']
  ella.act('goal_save', goal={'kind': 'learn', 'name': 'Learn to juggle', 'emoji': '🤹', 'unit': 'session', 'target': 2, 'why': 'Grandpa can do it and I want to show him'})
  books = ['Wings of Fire #2', 'Wings of Fire #2', 'Wings of Fire #3', 'Wings of Fire #3', 'Wonder', 'Wonder', 'Wings of Fire #4']
  L = []
  def log_(gid, d, amt, n, note='', react=None, by=None):
    L.append((str(uuid.uuid4()), gid, d, amt, note, ID[n], react, ID[by] if by else None))
  dog_start = TODAY - timedelta(days=16); pages = 0
  for wi in range(7):
    ws = W0 + timedelta(weeks=wi)
    for dd, mins in zip([0, 2, 4, 6], [35, 30, 40, 30] if wi < 6 else [25, 30]):
      d = ws + timedelta(days=dd)
      if d <= TODAY: log_(g['read'], d, mins + random.choice([0, 5, 10]), 'Vivi', books[wi], '❤️' if dd == 6 else None, 'Mom' if dd == 6 else None)
    for dd in ([0, 2, 4] if wi not in (2,) else [1, 4]) if wi < 6 else [0, 1]:
      d = ws + timedelta(days=dd)
      if d <= TODAY: log_(g['piano'], d, 1, 'Ella', '', '🎉' if dd == 4 else None, 'Dad' if dd == 4 else None)
    for dd in [1, 3, 5]:
      d = ws + timedelta(days=dd)
      if d <= TODAY and wi >= 2: log_(g['soccer'], d, random.choice([15, 20, 25]), 'Vince')
    for dd in [0, 2, 5]:
      d = ws + timedelta(days=dd)
      if d <= TODAY: log_(g['run'], d, random.choice([25, 30, 35]), 'Dad', '', '💪' if dd == 5 and wi > 3 else None, 'Vivi' if dd == 5 and wi > 3 else None)
  for i in range(8):
    d = dog_start + timedelta(days=i * 2)
    if d <= TODAY: n = random.choice([15, 20, 22]); pages += n; log_(g['dogman'], d, n, 'Vince')
  S = [f"update goals set start_date = {lit(iso(W0))}, created_at = {lit(moment(W0, 9))} where id in ({','.join(lit(x) for k, x in g.items() if k not in ('dogman', 'soccer'))});",
       f"update goals set start_date = {lit(iso(W0 + timedelta(weeks=2)))}, created_at = {lit(moment(W0 + timedelta(weeks=2), 9))} where id = {lit(g['soccer'])};",
       f"update goals set start_date = {lit(iso(dog_start))}, created_at = {lit(moment(dog_start, 9))} where id = {lit(g['dogman'])};",
       "update households set stats_key = null, version = version + 1;"]
  hid = rows('select id from households')[0]['id']
  for lid, gid, d, amt, note, by, react, rby in L:
    S.append(f"insert into goal_logs (id, household_id, goal_id, date, amt, note, by_id, at, react, react_by) values ({lit(lid)}, {lit(hid)}, {lit(gid)}, {lit(iso(d))}, {amt}, {lit(note)}, {lit(by)}, {lit(moment(d, 19, 30))}, {lit(react)}, {lit(rby)});")
  sql('\n'.join(S))
  st = dad.state()

  # ---------- cheers on badges and today's chores ----------
  def cheer(dev, kind, target, emoji):
    dev.req('action', {'type': 'cheer', 'kind': kind, 'target': target, 'emoji': emoji}, ok=False)
  bv = st['bv']
  for n, dev, e in [('Vivi', mom, '🎉'), ('Vivi', ella, '🔥'), ('Ella', dad, '⭐'), ('Vince', vivi, '👏'), ('Vince', mom, '❤️')]:
    for k in ('s4', 'pw', 'c50', 'early', 'c25', 'first'):
      b = next((x for x in st['badges'] if x['k'] == k), None)
      if b and bv.get(ID[n], {}).get(k, 0) >= b['n']: cheer(dev, 'badge', f'{k}:{ID[n]}', e); break
  for o in [o for o in st['occs'] if o['due'] == iso(TODAY) and o['status'] == 'done' and o['who'] in (ID['Vivi'], ID['Ella'])][:3]:
    cheer(mom, 'chore', o['id'], '❤️')

  # ---------- tidy: a believable activity feed and older notifications read ----------
  S = ['delete from activity;', "update notes set unread = 0; update notes set unread = 1 where id in (select id from (select id, row_number() over (partition by coalesce(to_id, 'admins') order by created_at desc) as r from notes) where r <= 3);"]
  for w_, body, at in act: S.append(f"insert into activity (household_id, who, body, at) values ({lit(hid)}, {lit(w_)}, {lit(body)}, {lit(at)});")
  # money moves dated across the six weeks instead of all today
  S.append("update reward_ledger set at = (select a.qdate from reward_awards a where a.id = reward_ledger.award_id), created_at = (select a.qdate || 'T23:00:00.000Z' from reward_awards a where a.id = reward_ledger.award_id) where kind = 'award';")
  S.append(f"update reward_ledger set at = {lit(iso(MON - timedelta(days=1)))} where kind = 'payment' and member_id = {lit(ID['Vivi'])} and text not like '%Wings%';")
  S.append(f"update reward_ledger set at = {lit(iso(MON - timedelta(days=8)))} where kind = 'bonus' and member_id = {lit(ID['Vivi'])};")
  S.append(f"update store_items set created_at = {lit(moment(W0 + timedelta(weeks=1), 20))}, redeemed = {lit(moment(W0 + timedelta(weeks=3), 18))}, ordered = {lit(moment(W0 + timedelta(weeks=3), 21))}, done = {lit(moment(W0 + timedelta(weeks=4), 16))} where id = {lit(book)};")
  S.append(f"update reward_ledger set at = {lit(iso(W0 + timedelta(weeks=3, days=1)))} where text like '%Wings of Fire%';")
  S.append("update households set stats_key = null, version = version + 1;")
  sql('\n'.join(S))
  st = dad.state()
  money = st['rewards']['money']
  print('Built the demo family for', iso(TODAY))
  for n in ('Vivi', 'Ella', 'Vince'):
    s = st['stats'][ID[n]]; m = money.get(ID[n], {})
    print(f"  {n}: {s['total']} chores, {s['streak']}-week streak, balance ${m.get('balance', 0)/100:.2f}")
  print('  family:', st['fam']['streak'], 'week streak,', st['fam']['perfect'], 'perfect family weeks; awards:', len(st['rewards']['awards']))

def export():
  """Dumps the local database as SQL that D1 can import (no transactions or SQLite internals)."""
  import glob, sqlite3
  db = sqlite3.connect(glob.glob(os.path.join(STATE, 'v3', 'd1', '*', '*.sqlite'))[0])
  skip = ('devices', 'sessions', 'auth_attempts', 'app_keys', 'push_subs', 'push_sent')
  out = []
  for line in db.iterdump():
    if line in ('BEGIN TRANSACTION;', 'COMMIT;') or line.startswith('PRAGMA'): continue
    if '"sqlite_sequence"' in line or '_cf_' in line or 'sqlite_sequence' in line: continue
    if line.startswith('INSERT INTO') and any(line.startswith(f'INSERT INTO "{t}"') for t in skip): continue
    out.append(line)
  # every table first, then the rows (rows can point at tables that sort later), then indexes
  tables = [l for l in out if l.startswith('CREATE TABLE')]
  first = ['households', 'members', 'chores', 'occurrences', 'trades', 'rewards', 'reward_awards']
  rank = lambda l: next((i for i, t in enumerate(first) if l.startswith(f'INSERT INTO "{t}"')), len(first))
  inserts = sorted([l for l in out if l.startswith('INSERT')], key=rank)
  out = tables + inserts + [l for l in out if l not in tables and l not in inserts]
  path = os.path.join(ROOT, 'demo.sql')
  open(path, 'w').write('PRAGMA defer_foreign_keys = true;\n' + '\n'.join(out) + '\n')
  print('Wrote', path, f'({len(out)} statements)')

if __name__ == '__main__': main()
