// Homebase Worker: serves the app (static assets) and the JSON API under /api/*, backed by Cloudflare D1.
// Every rule that matters is enforced here; the browser only hides buttons for convenience.
import * as L from './lib';
import { HttpError, fail } from './errors';
import * as RDB from './rewards-db';
import * as RW from './rewards';
import * as G from './goals';
import * as ST from './store';
import * as CH from './cheers';
import * as PUSH from './push';

export interface Env {
  ASSETS?: { fetch(req: Request): Promise<Response> };
  DB: D1Database;
  PIN_PEPPER: string;     // long random secret mixed into every PIN and passphrase hash
  SETUP_TOKEN?: string;   // one-time code for the first-run setup screen
  VAPID_JWK?: string;     // optional: a P-256 JWK to sign push notifications with; otherwise the app keeps its own key in D1
}
export type Ctx = { db: Q; hh: any; today: string; me: any; env: Env; dev?: any };

const DEFAULT_RULES = { selfMove: true, crossWeek: false, overdueMove: false, trades: true, tradeApproval: false, partialTrade: false, supersedeMiss: true, timeout: 5, pinLength: 4, goals: false };
const CATS = ['kitchen', 'bathroom', 'bedroom', 'living', 'laundry', 'outdoors', 'pets', 'garbage', 'maint', 'misc'];
const COLOR = /^#[0-9a-fA-F]{6}$/;

const waitText = (s: number) => s >= 90 ? `${Math.ceil(s / 60)} minutes` : `${s} seconds`;
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;
const now = () => new Date().toISOString();
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const uuid = () => crypto.randomUUID();

// ---------- D1 helpers ----------
const norm = (v: unknown) => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : (v !== null && typeof v === 'object') ? JSON.stringify(v) : v;
export class Q {
  constructor(public db: D1Database) {}
  stmt(sql: string, ...p: unknown[]) { return this.db.prepare(sql).bind(...p.map(norm)); }
  async all<T = any>(sql: string, ...p: unknown[]) { return (await this.stmt(sql, ...p).all<T>()).results; }
  first<T = any>(sql: string, ...p: unknown[]) { return this.stmt(sql, ...p).first<T>(); }
  async run(sql: string, ...p: unknown[]) { return (await this.stmt(sql, ...p).run()).meta.changes ?? 0; }
  /** Runs statements in atomic groups of 50; returns how many rows changed. */
  async batch(stmts: D1PreparedStatement[]) { let n = 0; for (let i = 0; i < stmts.length; i += 50) for (const r of await this.db.batch(stmts.slice(i, i + 50))) n += r.meta?.changes ?? 0; return n; }
}
const reward_cfgOrNull = (hh: any, cfg: any) => hh.reward_cfg ? JSON.stringify(cfg) : null; // households that never set up rewards stay that way
const parse = (s: any, fallback: any) => { if (s === null || s === undefined) return fallback; try { return JSON.parse(s); } catch { return fallback; } };
const occRow = (o: any) => o && ({ ...o, subs: parse(o.subs, []), snap: parse(o.snap, {}), hist: parse(o.hist, []), vol: !!o.vol, on_time: o.on_time === null ? null : !!o.on_time });
const choreRow = (c: any) => c && ({ ...c, subs: parse(c.subs, []), rule: parse(c.rule, { k: 'daily' }), flex: !!c.flex, claimable: !!c.claimable, required: !!c.required, grab: parse(c.grab, null) as Grab | null });
/** Who can claim an up-for-grabs chore. null = anyone. */
type Grab = { k: 'children' } | { k: 'some'; ids: string[] };

// ---------- crypto ----------
const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
const pinHash = (env: Env, hhId: string, pin: string) => hmac(env.PIN_PEPPER, `pin:${hhId}:${pin}`);
const passHash = (env: Env, pass: string) => hmac(env.PIN_PEPPER, `passphrase:${pass.trim()}`);

function cookies(req: Request) {
  const out: Record<string, string> = {};
  for (const part of (req.headers.get('cookie') || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return out;
}
const cookie = (name: string, value: string, maxAge: number) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

// ---------- local time formatting ----------
function clock(iso: string, tz: string) {
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(new Date(iso)).replace(/[\s ]*(AM|PM)$/i, (_, x) => ' ' + x.toLowerCase());
}

// ---------- entry ----------
export default {
  // every 15 minutes: send any notifications held by quiet hours, and the 6 pm reminders
  async scheduled(_e: ScheduledController, env: Env, ectx: ExecutionContext) {
    const db = new Q(env.DB);
    ectx.waitUntil(Promise.all([PUSH.dispatch(db, env), PUSH.remind(db, env)]).catch(e => console.error('scheduled push', e)));
  },
  async fetch(req: Request, env: Env, ectx?: ExecutionContext) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 });
    if (req.method === 'POST') { const o = req.headers.get('origin'); if (o && o !== url.origin) return json({ error: 'Request blocked.' }, 403); }
    if (!env.DB || !env.PIN_PEPPER) return json({ error: 'The server is missing its database binding or PIN_PEPPER. See the README.' }, 500);
    try {
      const res = await route(req, url, env, new Q(env.DB));
      // new notifications from this request go out as pushes in the background
      if (ectx) ectx.waitUntil(PUSH.dispatch(new Q(env.DB), env).catch(e => console.error('push', e)));
      return res;
    }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};

const loadHousehold = async (db: Q) => {
  const hh = await db.first('select * from households order by created_at limit 1');
  if (hh) hh.rules = { ...DEFAULT_RULES, ...parse(hh.rules, {}) };
  return hh;
};
const bump = (db: Q, hh: any) => db.run('update households set version = version + 1 where id = ?', hh.id);

async function route(req: Request, url: URL, env: Env, db: Q): Promise<Response> {
  const path = url.pathname, post = req.method === 'POST';
  const body: any = post ? await req.json().catch(() => ({})) : {};
  const hh = await loadHousehold(db);
  if (path === '/api/setup' && post) return setup(db, env, hh, body);
  if (!hh) return json({ setup: true });
  const today = L.localDate(hh.tz);
  const jar = cookies(req);
  if (path === '/api/join' && post) return join(db, env, hh, today, body, req);

  const devHash = jar.dev ? await sha(jar.dev) : '';
  const dev = devHash ? await db.first('select * from devices where token_hash = ? and household_id = ?', devHash, hh.id) : null;
  if (!dev) return json({ join: true, household: hh.name }, 401);

  const poll = req.headers.get('x-poll') === '1'; // background refresh must not keep a shared device unlocked
  const me = await currentMember(db, hh, dev, jar.ses, poll);
  const ctx: Ctx = { db, hh, today, me, env, dev };

  if (path === '/api/state') {
    // Idle screens ask "anything new?" first. If nothing changed, answer without reading the household's data.
    const v = url.searchParams.get('v');
    if (v !== null && Number(v) === hh.version && url.searchParams.get('d') === today && (url.searchParams.get('m') || '') === (me?.id || '') && hh.gen_through >= L.add(today, 14) && hh.swept === today)
      return json({ unchanged: true });
    return json(await buildState(ctx));
  }
  if (path.startsWith('/api/store/img/')) return ST.image(ctx, path.slice(15));
  if (path === '/api/ledger') return json(await RDB.ledgerPage(ctx, url.searchParams.get('member') || '', url.searchParams.get('before') || ''));
  if (path === '/api/unlock' && post) return unlock(ctx, dev, body);
  if (path === '/api/lock' && post) {
    await db.run('delete from sessions where device_hash = ?', dev.token_hash);
    ctx.me = null;
    return json(await buildState(ctx), 200, { 'set-cookie': cookie('ses', '', 0) });
  }
  if (path === '/api/action' && post) {
    if (!me) fail('This device locked itself. Enter your PIN again.', 401, { code: 'locked' });
    const result = await doAction(ctx, body);
    if (body.type === 'store_preview') return json({ result }); // just reading a web page: nothing changed
    if (body.type !== 'notes_read') await bump(db, hh);
    // small taps (a step, a check-off, a cheer) get a quick "saved"; the app shows them already and refreshes everything a moment later
    if (body.light && ['sub', 'complete', 'uncomplete', 'cheer', 'goal_react'].includes(body.type)) return json({ result, saved: true });
    ctx.hh = await loadHousehold(db);
    return json({ ...(await buildState(ctx)), result });
  }
  return json({ error: 'Not found' }, 404);
}

async function currentMember(db: Q, hh: any, dev: any, ses: string | undefined, poll: boolean) {
  if (!ses) return null;
  const h = await sha(ses);
  const row = await db.first(`select s.last_seen, m.id, m.name, m.role from sessions s join members m on m.id = s.member_id
    where s.token_hash = ? and s.device_hash = ? and m.active = 1`, h, dev.token_hash);
  if (!row) return null;
  const minutes = dev.personal ? 120 : Number(hh.rules.timeout) || 5;
  if (Date.now() - new Date(row.last_seen).getTime() > minutes * 60000) { await db.run('delete from sessions where token_hash = ?', h); return null; }
  if (!poll) await db.run('update sessions set last_seen = ? where token_hash = ?', now(), h);
  return { id: row.id, name: row.name, role: row.role };
}

// ---------- first run, joining a device, PIN ----------
async function setup(db: Q, env: Env, hh: any, body: any) {
  if (hh) fail('This household is already set up.', 409);
  if (!env.SETUP_TOKEN) fail('Add a SETUP_TOKEN secret first. See the README.', 400);
  if (String(body.token || '').trim() !== env.SETUP_TOKEN) fail('That setup code is wrong.', 403);
  const name = String(body.household || '').trim(), pass = String(body.passphrase || ''), admin = String(body.name || '').trim();
  const pinLength = [4, 5, 6].includes(Number(body.pinLength)) ? Number(body.pinLength) : 4;
  const pin = String(body.pin || ''), tz = String(body.tz || 'America/Chicago');
  if (!name) fail('Give your household a name.');
  if (pass.trim().length < 8) fail('The household passphrase needs at least 8 characters.');
  if (!admin) fail('Add your name.');
  if (!new RegExp(`^\\d{${pinLength}}$`).test(pin)) fail(`Your PIN must be ${pinLength} digits.`);
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { fail('Unknown timezone.'); }
  const today = L.localDate(tz);
  const hid = uuid(), mid = uuid(), dt = token(), st = token(), t = now();
  const dh = await sha(dt);
  await db.batch([
    db.stmt('insert into households (id, name, tz, passphrase_hmac, rules, gen_through, created_at) values (?, ?, ?, ?, ?, ?, ?)',
      hid, name.slice(0, 60), tz, await passHash(env, pass), { ...DEFAULT_RULES, pinLength }, L.add(today, -1), t),
    db.stmt(`insert into members (id, household_id, name, role, color, target, pin_hmac, created_at) values (?, ?, ?, 'admin', ?, 90, ?, ?)`,
      mid, hid, admin.slice(0, 40), COLOR.test(body.color) ? body.color : '#2F6BD8', await pinHash(env, hid, pin), t),
    db.stmt('insert into activity (household_id, who, body, at) values (?, ?, ?, ?)', hid, mid, 'set up the household', t),
    db.stmt('insert into devices (token_hash, household_id, personal, created_at, last_seen) values (?, ?, ?, ?, ?)', dh, hid, !!body.personal, t, t),
    db.stmt('insert into sessions (token_hash, device_hash, member_id, last_seen) values (?, ?, ?, ?)', await sha(st), dh, mid, t),
  ]);
  const h = await loadHousehold(db);
  const state = await buildState({ db, hh: h, today, me: { id: mid, name: admin, role: 'admin' }, env, dev: { personal: !!body.personal } });
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  headers.append('set-cookie', cookie('dev', dt, 15552000));
  headers.append('set-cookie', cookie('ses', st, 604800));
  return new Response(JSON.stringify(state), { headers });
}

async function tooMany(db: Q, scope: string, key: string, limit: number, minutes: number) {
  const r = await db.first<{ n: number; first: string }>('select count(*) as n, min(at) as first from auth_attempts where scope = ? and key = ? and at > ?', scope, key, ago(minutes * 60000));
  if (r && r.n >= limit) return Math.max(5, Math.ceil((new Date(r.first).getTime() + minutes * 60000 - Date.now()) / 1000));
  return 0;
}

async function join(db: Q, env: Env, hh: any, today: string, body: any, req: Request) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const wait = await tooMany(db, 'passphrase', ip, 10, 60);
  if (wait) fail(`Too many tries. Try again in ${waitText(wait)}.`, 429, { wait });
  if ((await passHash(env, String(body.passphrase || ''))) !== hh.passphrase_hmac) {
    await db.run('insert into auth_attempts (scope, key, at) values (?, ?, ?)', 'passphrase', ip, now());
    fail('That passphrase didn’t match.', 403);
  }
  const dt = token(), t = now();
  await db.run('insert into devices (token_hash, household_id, personal, created_at, last_seen) values (?, ?, ?, ?, ?)', await sha(dt), hh.id, !!body.personal, t, t);
  await db.run('delete from auth_attempts where at < ?', ago(86400000));
  return json(await buildState({ db, hh, today, me: null, env, dev: { personal: !!body.personal } }), 200, { 'set-cookie': cookie('dev', dt, 15552000) });
}

async function unlock(ctx: Ctx, dev: any, body: any) {
  const { db, hh, env } = ctx;
  const len = Number(hh.rules.pinLength) || 4;
  const pin = String(body.pin || '');
  let wait = await tooMany(db, 'pin-device', dev.token_hash, 5, 5) || await tooMany(db, 'pin-household', hh.id, 20, 60);
  if (wait) fail(`Too many tries. Wait ${waitText(wait)}.`, 429, { wait });
  const m = new RegExp(`^\\d{${len}}$`).test(pin)
    ? await db.first('select id, name, role from members where household_id = ? and pin_hmac = ? and active = 1', hh.id, await pinHash(env, hh.id, pin)) : null;
  if (!m) {
    const t = now();
    await db.batch([db.stmt('insert into auth_attempts (scope, key, at) values (?, ?, ?)', 'pin-device', dev.token_hash, t),
      db.stmt('insert into auth_attempts (scope, key, at) values (?, ?, ?)', 'pin-household', hh.id, t)]);
    wait = await tooMany(db, 'pin-device', dev.token_hash, 5, 5);
    fail(wait ? `That PIN didn’t match. Wait ${waitText(wait)} before trying again.` : 'That PIN didn’t match.', wait ? 429 : 403, { wait });
  }
  const st = token();
  await db.batch([db.stmt('delete from sessions where device_hash = ?', dev.token_hash),
    db.stmt('insert into sessions (token_hash, device_hash, member_id, last_seen) values (?, ?, ?, ?)', await sha(st), dev.token_hash, m.id, now())]);
  ctx.me = { id: m.id, name: m.name, role: m.role };
  return json(await buildState(ctx), 200, { 'set-cookie': cookie('ses', st, 604800) });
}

// ---------- occurrence generation ----------
const snapOf = (c: any) => ({ name: c.name, min: c.min, diff: c.diff, cat: c.cat, ins: c.ins, subs: c.subs });

/** Creates occurrences for recurring chores between two dates. Safe to repeat (unique chore + original date). */
async function generate(db: Q, hh: any, from: string, to: string, choreId?: string) {
  const chores = (choreId
    ? await db.all(`select c.* from chores c join members m on m.id = c.who where c.id = ? and c.status = 'active' and c.kind = 'recurring' and m.active = 1`, choreId)
    : await db.all(`select c.* from chores c join members m on m.id = c.who where c.household_id = ? and c.status = 'active' and c.kind = 'recurring' and m.active = 1`, hh.id)).map(choreRow);
  if (!chores.length) return 0;
  const pauses = await db.all('select * from pauses where household_id = ? and to_date >= ? and from_date <= ?', hh.id, from, to);
  const stmts: D1PreparedStatement[] = [];
  for (const c of chores) {
    const start = [from, c.start_date, c.gen_from].sort().at(-1)!;
    const end = c.end_date && c.end_date < to ? c.end_date : to;
    for (const d of L.datesFor(c.rule, start, end)) {
      const p = pauses.find((p: any) => (!p.who || p.who === c.who) && d >= p.from_date && d <= p.to_date);
      stmts.push(db.stmt(`insert or ignore into occurrences (id, household_id, chore_id, orig, due, who, orig_who, status, subs, snap, hist)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, uuid(), hh.id, c.id, d, d, c.who, c.who, p ? 'excused' : 'open',
        c.subs.map(() => 0), snapOf(c), p ? [`Paused: ${p.label}`] : []));
    }
  }
  await db.batch(stmts);
  return stmts.length;
}

/** "Replace with the next one": an overdue occurrence is superseded once a newer one of the same chore is due. */
const sweep = (db: Q, hh: any, today: string) => db.run(`update occurrences set status = 'superseded', hist = json_insert(hist, '$[#]', 'Replaced by the next one'), version = version + 1
  where household_id = ? and status = 'open' and due < ?
    and (returned is null or date(orig, 'weekday 0') < ?)
    and chore_id in (select id from chores where household_id = ? and policy = 'supersede')
    and exists (select 1 from occurrences n where n.chore_id = occurrences.chore_id and n.orig > occurrences.orig and n.orig <= ?)`, hh.id, today, today, hh.id, today);

async function ensureOccurrences(ctx: Ctx) {
  const { db, hh, today } = ctx;
  const through = L.add(today, 14);
  let changed = false;
  if (!hh.gen_through || hh.gen_through < through) {
    changed = (await generate(db, hh, hh.gen_through ? L.add(hh.gen_through, 1) : today, through)) > 0 || changed;
    await db.run('update households set gen_through = ? where id = ?', through, hh.id);
    hh.gen_through = through;
  }
  if (hh.swept !== today) {
    changed = (await sweep(db, hh, today)) > 0 || changed;
    // Notifications fall off: read ones after 30 days, unread ones after 60.
    await db.run(`delete from notes where household_id = ? and ((unread = 0 and created_at < ?) or created_at < ?)`,
      hh.id, new Date(Date.now() - 30 * 864e5).toISOString(), new Date(Date.now() - 60 * 864e5).toISOString());
    await db.run('update households set swept = ? where id = ?', today, hh.id);
    hh.swept = today;
  }
  if (changed) { await bump(db, hh); hh.version++; }
}

/** After a chore is edited, drop future occurrences nobody has touched and regenerate them from the new definition. */
/** Upcoming to-dos nobody has touched: open, or excused only because of a pause. Safe to drop and rebuild from the current schedule. */
const UNTOUCHED = `pending is null and not exists (select 1 from json_each(occurrences.subs) where value = 1)
  and (status = 'open' or (status = 'excused' and exists (select 1 from json_each(occurrences.hist) where value like 'Paused: %')))`;

async function regenerate(ctx: Ctx, choreId: string) {
  const { db, hh, today } = ctx;
  await db.run(`delete from occurrences where chore_id = ? and due >= ? and ${UNTOUCHED}`, choreId, today);
  await generate(db, hh, today, hh.gen_through || L.add(today, 14), choreId);
  await sweep(db, hh, today);
}

// ---------- state ----------
async function statsFor(ctx: Ctx, members: any[], applied: any[]) {
  const { db, hh, today } = ctx;
  const key = `${hh.version}|${today}`;
  if (hh.stats_key === key && hh.stats_cache) return parse(hh.stats_cache, null);
  const rows = (await db.all(`select id, chore_id as cid, who, orig, due, status, on_time, vol, done_date, returned is not null as returned, coalesce(json_extract(snap, '$.min'), 0) as min,
    json_extract(snap, '$.cat') as cat, json_extract(snap, '$.name') as name,
    (select c.name from chores c where c.id = occurrences.chore_id) as cname
    from occurrences where household_id = ? and who is not null`, hh.id)).map((r: any) => ({ ...r, vol: !!r.vol, returned: !!r.returned, on_time: r.on_time === null ? null : !!r.on_time }));
  const byMember = new Map<string, L.StatOcc[]>();
  for (const m of members) if (m.active) byMember.set(m.id, []);
  for (const r of rows) byMember.get(r.who)?.push(r);
  const stats: Record<string, L.MemberStats> = {};
  for (const m of members) stats[m.id] = L.memberStats(byMember.get(m.id) || rows.filter((r: any) => r.who === m.id), today,
    { supersedeMiss: hh.rules.supersedeMiss, trades: applied.filter((t: any) => t.from_id === m.id || t.to_id === m.id).length });
  const out: any = { stats, fam: L.familyStats(byMember, today, hh.rules.supersedeMiss), prog: {} };
  // Achievements: the household's own list (or the standard set). Progress for each person, and for the family together.
  const defs = RW.badgeList(hh.badge_cfg), weeks = new Map<string, RW.Week[]>(), bfacts = new Map<string, Record<string, { v: number; d: string | null }>>();
  const gall = hh.rules.goals ? await G.loadAll(db, hh.id) : { goals: [], logs: [] }, gfx = new Map<string, G.PersonFacts>();
  for (const m of members) if (m.active) gfx.set(m.id, G.personFacts(m.id, gall, today));
  for (const [id, list] of byMember) {
    const w = RW.weeksOf(list, today, hh.rules.supersedeMiss); weeks.set(id, w);
    bfacts.set(id, RW.badgeFacts(list, w, today, applied.filter((t: any) => t.from_id === id || t.to_id === id).length, defs, gfx.get(id)));
  }
  const allDone = [...byMember.values()].flat().filter(o => o.status === 'done');
  const fv: Record<string, number> = { ftotal: allDone.length, fhours: Math.floor(allDone.reduce((t, o) => t + (o.min || 0), 0) / 60), fperfect: out.fam.perfect, fbest: out.fam.best,
    fgsame: G.famSameWeeks(members.filter((m: any) => m.active && m.role !== 'admin').map((m: any) => gfx.get(m.id)!).filter(Boolean)) };
  out.bv = Object.fromEntries([...bfacts].map(([id, x]) => [id, Object.fromEntries(Object.entries(x).map(([k, y]) => [k, y.v]))]));
  out.fbv = Object.fromEntries(defs.filter(b => b.scope === 'family' && b.stat !== 'every').map(b => [b.k, fv[b.stat] || 0]));
  // "Everyone reaches…" milestones: earned the day the last counted person gets there, then kept (badge_won) even if someone joins later.
  const won: Record<string, string> = parse(hh.badge_won, {}); const fresh: RW.Badge[] = []; out.fev = {};
  for (const bd of defs.filter(x => x.stat === 'every' && x.of)) {
    const ppl = members.filter((m: any) => m.active && (bd.who === 'all' || m.role !== 'admin'));
    const inner: RW.Badge = { ...bd, k: 'x', scope: 'person', stat: bd.of! };
    const res = ppl.map((m: any) => { const f = RW.badgeFacts(byMember.get(m.id) || [], weeks.get(m.id) || [], today,
      applied.filter((t: any) => t.from_id === m.id || t.to_id === m.id).length, [inner], gfx.get(m.id)).x; return { id: m.id as string, ok: f.v >= bd.n, d: f.d }; });
    let d: string | null = won[bd.k] || null;
    if (!d && ppl.length && res.every(r => r.ok)) { d = res.map(r => r.d || today).sort().at(-1)!; won[bd.k] = d; fresh.push(bd); }
    out.fev[bd.k] = { r: d ? ppl.length : res.filter(r => r.ok).length, t: ppl.length, d, ok: res.filter(r => r.ok).map(r => r.id) };
  }
  if (fresh.length) {
    await db.run('update households set badge_won = ? where id = ?', JSON.stringify(won), hh.id);
    const S = fresh.filter(bd => won[bd.k] >= L.add(today, -1)).flatMap(bd => members.filter((m: any) => m.active).map((m: any) =>
      RDB.noteStmt(db, hh.id, `fam:${bd.k}:${m.id}`, m.id, `${b('Family milestone!')} Everyone reached ${b(bd.name)}.`, 'achievements', 'badge')));
    if (S.length) await db.batch(S);
  }
  // Rewards read the very same records and week rules, then the engine brings awards up to date (see rewards-db.ts).
  const rewards = (await db.all('select * from rewards where household_id = ?', hh.id)).map(RDB.rewardRow);
  if (rewards.length || hh.reward_cfg) {
    const badges = new Map<string, Record<string, string | null>>(), occs = new Map<string, RW.Occ[]>();
    for (const [id, list] of byMember) { occs.set(id, list as RW.Occ[]); badges.set(id, Object.fromEntries(Object.entries(bfacts.get(id) || {}).map(([k, y]) => [k, y.d]))); }
    const facts: RW.Facts = { today, members: members.map((m: any) => ({ id: m.id, name: m.name, role: m.role, active: !!m.active })), occs, weeks, fam: RW.familyWeeks(weeks), badges, badgeDefs: defs };
    try {
      if (await RDB.reconcile(ctx, facts)) { await bump(db, hh); hh.version++; }
      out.prog = RDB.progressAll(rewards, facts);
    } catch (e) { console.error('rewards', e); } // a rewards problem must never stop the chore app
  }
  await db.run('update households set stats_cache = ?, stats_key = ? where id = ?', out, `${hh.version}|${today}`, hh.id);
  return out;
}

async function buildState(ctx: Ctx) {
  const { db, hh, today, me } = ctx;
  await ensureOccurrences(ctx);
  const tz = hh.tz, from = L.add(L.monday(today), -56);
  const admin = me?.role === 'admin';
  const [members, chores, recent, older, trades, notes, activity, pauses, applied] = await Promise.all([
    db.all('select id, name, role, color, email, target, active, photo from members where household_id = ? order by sort, created_at', hh.id),
    db.all('select * from chores where household_id = ? order by created_at', hh.id),
    db.all('select * from occurrences where household_id = ? and due >= ?', hh.id, from),
    db.all(`select * from occurrences where household_id = ? and status = 'open' and due < ?`, hh.id, from),
    db.all(`select * from trades where household_id = ? and (created_at > ? or status in ('requested','accepted'))`, hh.id, ago(45 * 86400000)),
    me ? db.all('select * from notes where household_id = ? and (to_id = ? or (to_id is null and ?)) order by created_at desc limit 60', hh.id, me.id, admin ? 1 : 0)
      : Promise.resolve([] as any[]), // locked screens show no notifications; each person unlocks to see their own
    admin ? db.all('select who, body, at from activity where household_id = ? order by at desc limit 150', hh.id) : Promise.resolve([] as any[]),
    db.all('select * from pauses where household_id = ? and to_date >= ? order by from_date', hh.id, L.add(today, -7)),
    db.all(`select from_id, to_id from trades where household_id = ? and status = 'applied'`, hh.id),
  ]);
  const when = (iso: string) => { const d = L.localDate(tz, new Date(iso)); return (d === today ? '' : (d === L.add(today, -1) ? 'Yesterday' : L.dayLabel(d)) + ' · ') + clock(iso, tz); };
  for (const m of members) m.active = !!m.active;
  const { stats, fam, prog, bv, fbv, fev } = await statsFor(ctx, members, applied);
  let rewards: any = { on: false, list: [], awards: [], money: {}, ledger: [], prog: {} };
  try { rewards = await RDB.rewardsState(ctx, members, prog); } catch (e) { console.error('rewards state', e); }
  const visible = (n: any) => !me || n.to_id === me.id || (!n.to_id && admin);
  return {
    household: { name: hh.name, tz, rules: hh.rules, today, personal: !!ctx.dev?.personal, version: hh.version },
    me,
    members: members.map((m: any) => ({ ...m, email: admin || me?.id === m.id ? m.email : undefined })),
    chores: chores.map(choreRow).map((c: any) => ({ id: c.id, kind: c.kind, name: c.name, cat: c.cat, min: c.min, diff: c.diff, ins: c.ins, subs: c.subs, rule: c.rule,
      who: c.who, flex: c.flex, policy: c.policy, status: c.status, start: c.start_date, end: c.end_date || '', claimable: c.claimable, required: c.required, grp: c.grp || null, grab: c.grab || null })),
    occs: [...recent, ...older].map(occRow).map((o: any) => ({ id: o.id, cid: o.chore_id, orig: o.orig, due: o.due, who: o.who, origWho: o.orig_who, status: o.status, subs: o.subs,
      snap: o.snap, at: o.completed_at ? clock(o.completed_at, tz) : null, doneDate: o.done_date, by: o.completed_by, onTime: o.on_time, vol: o.vol, returned: o.returned, returnedBy: o.returned_by,
      pending: o.pending, hist: o.hist, version: o.version })),
    stats, fam,
    trades: trades.map((t: any) => ({ id: t.id, from: t.from_id, to: t.to_id, a: t.a, b: t.b, status: t.status, when: when(t.created_at) })),
    notes: notes.filter(visible).map((n: any) => ({ id: n.id, to: n.to_id || 'admins', kind: n.kind, text: n.body, trade: n.trade_id, link: n.link, unread: !!n.unread, when: when(n.created_at) })),
    log: activity.map((a: any) => ({ who: a.who, text: a.body, when: when(a.at) })),
    pauses: pauses.map((p: any) => ({ id: p.id, who: p.who, label: p.label, from: p.from_date, to: p.to_date })),
    ...(hh.rules.goals ? G.forViewer(await G.loadAll(db, hh.id), me, new Set(members.filter((m: any) => m.role === 'admin').map((m: any) => m.id))) : { goals: null, glogs: [] }),
    push: await (async () => { const key = await PUSH.publicKey(db, ctx.env); if (!key || !me) return { key };
      const row = await db.first('select push_prefs from members where id = ?', me.id), eps = (await db.all('select endpoint from push_subs where member_id = ?', me.id)).map((r: any) => r.endpoint as string);
      return { key, prefs: PUSH.prefsOf(row || {}), cats: admin ? [...PUSH.CATS.parent, ...PUSH.CATS.kid.filter(c => c[0] !== 'remind')] : PUSH.CATS.kid, eps }; })(),
    badges: RW.badgeList(hh.badge_cfg), measures: RW.MEASURES, bv: bv || {}, fbv: fbv || {},
    // who has reached an 'everyone' milestone is for parents only; kids just see how many are there
    fev: Object.fromEntries(Object.entries(fev || {}).map(([k, x]: [string, any]) => [k, admin ? x : { ...x, ok: undefined }])), rewards,
    cheers: me ? await CH.cheersState(ctx, L.add(today, -60)) : [],
    store: await ST.storeState(ctx).catch(e => { console.error('store state', e); return { items: [], cash: [] }; }),
  };
}

// ---------- actions ----------
async function doAction(ctx: Ctx, a: any): Promise<unknown> {
  const { db, hh, today, me } = ctx;
  const R = hh.rules, admin = me.role === 'admin';
  const needAdmin = () => { if (!admin) fail('Only a parent can do that.', 403); };
  const log = (text: string, who = me.id) => db.run('insert into activity (household_id, who, body, at) values (?, ?, ?, ?)', hh.id, who, text, now());
  const note = (to: string | null, kind: string, text: string, trade: string | null = null, link: string | null = null) =>
    db.run('insert into notes (id, household_id, to_id, kind, body, trade_id, link, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)', uuid(), hh.id, to, kind, text, trade, link, now());
  const member = async (id: string) => (await db.first('select * from members where id = ? and household_id = ?', id, hh.id)) || fail('Unknown family member.', 404);
  const occ = async (id: string) => occRow(await db.first(`select o.*, c.flex, c.policy, c.name as cname from occurrences o join chores c on c.id = o.chore_id
    where o.id = ? and o.household_id = ?`, id, hh.id)) || fail('That chore no longer exists. Refresh and try again.', 404);
  const ownerOrAdmin = (o: any) => { if (o.who !== me.id && !admin) fail('Only the person it belongs to, or a parent, can change this.', 403); };
  const name = (o: any) => o.snap?.name || o.cname;
  if (String(a.type || '').startsWith('goal_')) return G.goalAction(ctx, a, log);
  if (String(a.type || '').startsWith('store_')) return ST.storeAction(ctx, a, log);
  if (a.type === 'cheer') return CH.cheer(ctx, a);
  // push notifications: each person turns them on for their own phone and picks what buzzes
  if (a.type === 'push_sub') {
    const s = a.sub || {}, ep = String(s.endpoint || ''), k = s.keys || {};
    if (!/^https:\/\//.test(ep) || ep.length > 1000 || !k.p256dh || !k.auth) fail('That phone couldn’t be set up for notifications.');
    await db.run(`insert into push_subs (id, household_id, member_id, endpoint, p256dh, auth, ua, created_at) values (?, ?, ?, ?, ?, ?, ?, ?)
      on conflict(endpoint) do update set member_id = excluded.member_id, p256dh = excluded.p256dh, auth = excluded.auth, ua = excluded.ua, fails = 0`,
      uuid(), hh.id, me.id, ep, String(k.p256dh).slice(0, 200), String(k.auth).slice(0, 100), String(a.ua || '').slice(0, 120), now());
    return {};
  }
  // Start fresh: erase everything that happened (to-dos, trades, notifications, activity, goal entries, rewards earned)
  // and start every current chore and goal on the chosen day. People, PINs, settings, chores, goals and setups are kept.
  if (a.type === 'fresh_start') {
    needAdmin();
    const from = L.isDate(a.from) && a.from >= today && a.from <= L.add(today, 14) ? a.from : L.add(today, 1);
    const counts = await db.first(`select
      (select count(*) from occurrences where household_id = ?1) as todos,
      (select count(*) from occurrences where household_id = ?1 and status = 'done') as done,
      (select count(*) from trades where household_id = ?1) as trades,
      (select count(*) from notes where household_id = ?1) as notes,
      (select count(*) from activity where household_id = ?1) as activity,
      (select count(*) from goal_logs where household_id = ?1) as goal_entries,
      (select count(*) from goals where household_id = ?1 and status in ('ended','removed')) as old_goals,
      (select count(*) from reward_awards where household_id = ?1) as awards,
      (select count(*) from reward_ledger where household_id = ?1) as money_lines,
      (select count(*) from chores where household_id = ?1 and status = 'active' and kind = 'recurring') as chores,
      (select count(*) from goals where household_id = ?1 and status in ('active','paused','pending')) as goals`, hh.id);
    if (!a.confirm) return { from, counts };
    const cfg = { ...parse(hh.reward_cfg, {}), since: from };
    await db.batch([
      db.stmt('delete from occurrences where household_id = ?', hh.id),
      db.stmt('delete from trades where household_id = ?', hh.id),
      db.stmt('delete from notes where household_id = ?', hh.id),
      db.stmt('delete from activity where household_id = ?', hh.id),
      db.stmt('delete from goal_logs where household_id = ?', hh.id),
      db.stmt(`delete from goals where household_id = ? and status in ('ended','removed')`, hh.id),
      db.stmt(`update goals set start_date = ?, pauses = '[]', until = null, status = case when status = 'paused' then 'active' else status end,
        steps = (select coalesce(json_group_array(json_object('t', json_extract(value, '$.t'))), '[]') from json_each(goals.steps)) where household_id = ?`, from, hh.id),
      db.stmt('delete from reward_ledger where household_id = ?', hh.id),
      db.stmt(`delete from store_items where household_id = ? and status in ('redeemed','ordered','done')`, hh.id), // wishlists stay; what was bought goes with the money
      db.stmt('delete from cash_requests where household_id = ?', hh.id),
      db.stmt('delete from cheers where household_id = ?', hh.id),
      db.stmt('delete from reward_awards where household_id = ?', hh.id),
      db.stmt('delete from pauses where household_id = ? and to_date < ?', hh.id, from),
      db.stmt('delete from push_sent'),
      db.stmt(`update chores set start_date = ?, gen_from = ? where household_id = ? and kind = 'recurring' and status = 'active'`, from, from, hh.id),
      // one-time chores dated before day one move to day one
      db.stmt(`update chores set rule = json_set(rule, '$.date', ?), start_date = ? where household_id = ? and kind = 'oneoff' and status = 'active' and json_extract(rule, '$.date') < ?`, from, from, hh.id, from),
      db.stmt('update households set reward_cfg = ?, badge_won = null, stats_cache = null, stats_key = null, gen_through = null where id = ?', reward_cfgOrNull(hh, cfg), hh.id),
    ]);
    hh.gen_through = null; hh.reward_cfg = reward_cfgOrNull(hh, cfg);
    // one-time chores: "Redo" ones from before are archived; ones already given to someone get their to-do back on their (new) date
    await db.run(`update chores set status = 'archived' where household_id = ? and kind = 'oneoff' and status = 'active' and name like 'Redo:%'`, hh.id);
    const ones = (await db.all(`select * from chores where household_id = ? and kind = 'oneoff' and status = 'active' and who is not null`, hh.id)).map(choreRow);
    if (ones.length) await db.batch(ones.map((c: any) => db.stmt(`insert into occurrences (id, household_id, chore_id, orig, due, who, orig_who, vol, snap, hist) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      uuid(), hh.id, c.id, c.rule.date, c.rule.date, c.who, c.who, !c.required, snapOf(c), ['Kept when the family started fresh'])));
    await generate(db, hh, from, L.add(from, 14));
    await db.run('update households set gen_through = ? where id = ?', L.add(from, 14), hh.id);
    await log(`started fresh: everything begins ${L.dayLabel(from)}`);
    return { from, counts };
  }
  if (a.type === 'push_unsub') { await db.run('delete from push_subs where endpoint = ? and member_id = ?', String(a.endpoint || ''), me.id); return {}; }
  if (a.type === 'push_prefs') {
    const cur = PUSH.prefsOf(await db.first('select push_prefs from members where id = ?', me.id) || {}), next: Record<string, boolean> = {};
    for (const [k] of [...PUSH.CATS.kid, ...PUSH.CATS.parent]) next[k] = k in (a.prefs || {}) ? !!a.prefs[k] : cur[k];
    await db.run('update members set push_prefs = ? where id = ?', JSON.stringify(next), me.id);
    return {};
  }
  if (a.type === 'push_test') return { sent: await PUSH.test(db, ctx.env, me.id) };
  if (String(a.type || '').startsWith('rw_')) {
    const ms = (await db.all('select id, name, role, active from members where household_id = ?', hh.id)).map((m: any) => ({ ...m, active: !!m.active }));
    const r = await RDB.rewardAction(ctx, a, ms);
    if (r !== undefined) return r;
  }
  const nameOf = async (id: string) => (await member(id)).name;
  /** Kids only, a few people, or anyone (null). Unknown or inactive people are dropped; nobody left means kids only. */
  const cleanGrab = async (g: any): Promise<Grab | null> => {
    if (!g || g.k === 'all') return null;
    if (g.k === 'some') {
      const act = new Set((await db.all('select id from members where household_id = ? and active = 1', hh.id)).map((m: any) => m.id as string));
      const ids: string[] = [...new Set<string>((Array.isArray(g.ids) ? g.ids : []).map((x: any) => String(x)))].filter(id => act.has(id));
      if (ids.length) return { k: 'some', ids };
    }
    return { k: 'children' };
  };
  // A reward set while making a one-time or bonus chore: the same chore reward a parent could make under Rewards, kept in step with the chore.
  const rwMembers = async () => (await db.all('select id, name, role, active from members where household_id = ?', hh.id)).map((m: any) => ({ ...m, active: !!m.active }));
  const RW_EMOJI: Record<string, string> = { money: '💵', privilege: '⭐', experience: '🎉', item: '🎁', custom: '✨' };
  const rewardOf = (cid: string, who: string | null, cname: string, r: any, grab: Grab | null = null) => ({ type: RW_EMOJI[r.type] ? r.type : 'item', name: r.type === 'money' ? cname : String(r.name || '').trim(),
    emoji: RW_EMOJI[r.type] || '🎁', cents: Math.round(Number(r.cents) || 0), scope: 'individual', elig: who ? { k: 'some', ids: [who] } : grab || { k: 'all' },
    trig: { k: 'chore', chore: cid }, freq: { k: 'once' }, approval: r.approval === 'auto' ? 'auto' : 'manual', showOnChore: true });
  const rewardCheck = async (r: any) => { if (!r || !r.type) return; try { RW.cleanReward(rewardOf('check', null, 'check', r), today, await rwMembers()); } catch (e: any) { fail(e.message); } };
  const choreReward = async (cid: string, who: string | null, cname: string, r: any, grab: Grab | null = null) => {
    const ms = await rwMembers();
    const linked = (await db.all(`select id, trig from rewards where household_id = ? and status <> 'archived'`, hh.id)).filter((x: any) => { const t = parse(x.trig, {}); return t.k === 'chore' && t.chore === cid; });
    if (!r || !r.type) { for (const x of linked) await RDB.rewardAction(ctx, { type: 'rw_status', id: x.id, status: 'archived' }, ms); return; }
    await RDB.rewardAction(ctx, { type: 'rw_save', id: linked[0]?.id, reward: rewardOf(cid, who, cname, r, grab) }, ms);
  };
  const isLate = (o: any) => o.status === 'open' && o.due < today;
  const addHist = (id: string, line: string) => db.stmt(`update occurrences set hist = json_insert(hist, '$[#]', ?), version = version + 1 where id = ?`, line, id);

  async function complete(o: any) {
    if (o.status !== 'open') fail(o.status === 'done' ? 'Already done.' : 'This chore can’t be completed right now.', 409);
    // A redo after a send-back is on time until the end of the chore's week, unless the first try was already late.
    const onTime = o.returned ? o.on_time !== false && today <= L.redoBy(o.orig) : today <= o.due;
    // Conditional on status and version, so two taps at the same moment produce exactly one completion.
    const changed = await db.run(`update occurrences set status = 'done', completed_at = ?, done_date = ?, completed_by = ?, on_time = ?, subs = ?, returned = null, returned_by = null, version = version + 1
      where id = ? and status = 'open' and version = ?`, now(), today, me.id, onTime, o.subs.map(() => 1), o.id, o.version);
    if (!changed) fail('Someone else just changed this chore. Refresh and try again.', 409);
    const owner = await nameOf(o.who);
    await log(`completed ${b(name(o))}${o.who !== me.id ? ` for ${esc(owner)}` : ''}${onTime ? '' : ' (late)'}`);
    // Parents hear about late and extra chores only; everything else is in the activity feed.
    if (!onTime || o.vol) await note(null, 'done', `${b(owner)} finished ${b(name(o))}${onTime ? '' : ' (late)'}.`, null, `occ:${o.id}`);
    return { completed: true, onTime };
  }
  function movable(o: any, trade = false) {
    if (o.vol) fail('Bonus chores can’t be moved.');
    if (!o.flex && !admin) fail('This chore is fixed to its day.');
    if (o.status !== 'open') fail('Only open chores can be changed.');
    if (isLate(o) && !R.overdueMove && !admin) fail('Late chores can’t be moved, so lateness can’t be erased.');
    if (!trade && !R.selfMove && !admin) fail('Moving chores is turned off in this household.');
    if (o.pending) fail('This chore already has a trade waiting for an answer.');
    if (trade && !R.partialTrade && o.subs.some((x: number) => x)) fail('Half-done chores can’t be traded.');
  }

  switch (a.type) {
    case 'complete': { const o = await occ(a.id); ownerOrAdmin(o); return complete(o); }
    case 'uncomplete': {
      const o = await occ(a.id);
      const recent = o.completed_by === me.id && Date.now() - new Date(o.completed_at).getTime() < 3 * 60000;
      if (!admin && !recent) fail('Ask a parent to reopen it.', 403);
      if (o.status !== 'done') return {};
      await db.run(`update occurrences set status = 'open', completed_at = null, done_date = null, completed_by = null, on_time = null, version = version + 1 where id = ?`, o.id);
      await log(`undid completing ${b(name(o))}`);
      return {};
    }
    case 'sub': {
      const o = await occ(a.id); ownerOrAdmin(o);
      if (o.status !== 'open') fail('This chore isn’t open.', 409);
      const i = Number(a.i); if (!(i >= 0 && i < o.subs.length)) fail('Unknown step.');
      const subs = [...o.subs]; subs[i] = subs[i] ? 0 : 1;
      if (!(await db.run('update occurrences set subs = ?, version = version + 1 where id = ? and version = ?', subs, o.id, o.version))) fail('Someone else just changed this chore. Refresh and try again.', 409);
      // the last step finishes the chore for its owner; a parent ticking steps on someone else's chore finishes it with "Mark done" instead
      if (subs.every((x: number) => x)) return me.id !== o.who && admin ? { allSteps: true } : complete({ ...o, subs, version: o.version + 1 });
      return {};
    }
    case 'move': {
      const o = await occ(a.id); ownerOrAdmin(o); movable(o);
      if (!L.isDate(a.date) || a.date < today) fail('Pick today or a later day.');
      if (!R.crossWeek && !admin && L.monday(a.date) !== L.monday(o.orig)) fail('Chores can only move within their own week.');
      await db.batch([db.stmt('update occurrences set due = ? where id = ?', a.date, o.id), addHist(o.id, `${me.name} moved this from ${L.dayShort(o.due)} to ${L.dayShort(a.date)}`)]);
      await log(`moved ${b(name(o))} from ${L.dayShort(o.due)} to ${L.dayShort(a.date)}`);
      return {};
    }
    case 'swap': {
      const o1 = await occ(a.a), o2 = await occ(a.b);
      ownerOrAdmin(o1); movable(o1); movable(o2);
      if (o1.who !== o2.who) fail('You can only swap days between your own chores. Use Trade for someone else’s.');
      if (L.monday(o1.orig) !== L.monday(o2.orig)) fail('Both chores need to be in the same week.');
      if (o1.due < today || o2.due < today) fail('Late chores can’t be swapped.');
      await db.batch([ // one batch = one atomic transaction in D1
        db.stmt('update occurrences set due = ? where id = ?', o2.due, o1.id), addHist(o1.id, `${me.name} swapped days with ${name(o2)}`),
        db.stmt('update occurrences set due = ? where id = ?', o1.due, o2.id), addHist(o2.id, `${me.name} swapped days with ${name(o1)}`)]);
      await log(`swapped ${b(name(o1))} and ${b(name(o2))}`);
      return {};
    }
    case 'trade_request': {
      if (!R.trades) fail('Trades are turned off in this household.');
      const o1 = await occ(a.a), o2 = await occ(a.b);
      ownerOrAdmin(o1); movable(o1, true); movable(o2, true);
      if (o1.who === o2.who) fail('Pick someone else’s chore.');
      if (o2.due < today || o2.due > L.add(today, 13)) fail('Pick a chore in the next two weeks.');
      const tid = uuid();
      await db.batch([
        db.stmt('insert into trades (id, household_id, from_id, to_id, a, b, created_at) values (?, ?, ?, ?, ?, ?, ?)', tid, hh.id, o1.who, o2.who, o1.id, o2.id, now()),
        db.stmt('update occurrences set pending = ? where id in (?, ?)', tid, o1.id, o2.id)]);
      const from = await nameOf(o1.who);
      await note(o2.who, 'trade', `${b(from)} wants to trade ${b(name(o1))} (${L.dayLabel(o1.due)}) for your ${b(name(o2))} (${L.dayLabel(o2.due)}).`, tid);
      await log(`asked ${esc(await nameOf(o2.who))} to trade ${b(name(o1))} for ${b(name(o2))}`);
      return {};
    }
    case 'trade_answer': case 'trade_approve': {
      const t = (await db.first('select * from trades where id = ? and household_id = ?', a.id, hh.id)) || fail('That trade is gone.', 404);
      if (a.type === 'trade_answer') { if (t.to_id !== me.id && !admin) fail('Only the person asked can answer.', 403); if (t.status !== 'requested') fail('That trade was already answered.', 409); }
      else { needAdmin(); if (t.status !== 'accepted') fail('That trade isn’t waiting for approval.', 409); }
      const o1 = await occ(t.a), o2 = await occ(t.b);
      const clear = db.stmt('update occurrences set pending = null where id in (?, ?)', o1.id, o2.id);
      const fromName = await nameOf(t.from_id), toName = await nameOf(t.to_id);
      if (!a.accept) {
        await db.batch([clear, db.stmt(`update trades set status = 'declined' where id = ?`, t.id)]);
        await note(t.from_id, 'trade', a.type === 'trade_approve' ? `A parent didn’t approve your trade with ${b(toName)}.` : `${b(toName)} said no to the trade this time.`);
        await log(`${a.type === 'trade_approve' ? 'didn’t approve' : 'declined'} a trade between ${esc(fromName)} and ${esc(toName)}`);
        return {};
      }
      if (a.type === 'trade_answer' && R.tradeApproval && !admin) {
        await db.run(`update trades set status = 'accepted' where id = ?`, t.id);
        await note(null, 'trade', `${b(toName)} and ${b(fromName)} want to trade ${b(name(o1))} and ${b(name(o2))}. It needs your OK.`, t.id, 'admin');
        await log(`accepted a trade with ${esc(fromName)} (waiting for a parent)`);
        return {};
      }
      if (o1.status !== 'open' || o2.status !== 'open' || o1.who !== t.from_id || o2.who !== t.to_id) {
        await db.batch([clear, db.stmt(`update trades set status = 'expired' where id = ?`, t.id)]);
        fail('One of those chores changed, so the trade was canceled.', 409);
      }
      await db.batch([ // atomic: both owners swap and the trade is marked applied together
        db.stmt('update occurrences set who = ?, pending = null where id = ?', t.to_id, o1.id), addHist(o1.id, `Traded to ${toName}`),
        db.stmt('update occurrences set who = ?, pending = null where id = ?', t.from_id, o2.id), addHist(o2.id, `Traded to ${fromName}`),
        db.stmt(`update trades set status = 'applied' where id = ?`, t.id)]);
      await note(t.from_id, 'trade', `${b(toName)} accepted your trade. You now have ${b(name(o2))} on ${L.dayLabel(o2.due)}.`);
      await log(`${a.type === 'trade_approve' ? 'approved' : 'accepted'} a trade between ${esc(fromName)} and ${esc(toName)}`);
      return {};
    }
    case 'excuse': case 'unexcuse': {
      needAdmin(); const o = await occ(a.id);
      const to = a.type === 'excuse' ? 'excused' : 'open';
      if (a.type === 'excuse' && o.status !== 'open') fail('Only open chores can be excused.');
      await db.batch([db.stmt('update occurrences set status = ? where id = ?', to, o.id), addHist(o.id, `${to === 'excused' ? 'Excused' : 'Un-excused'} by ${me.name}`)]);
      await log(`${to === 'excused' ? 'excused' : 'un-excused'} ${b(`${await nameOf(o.who)}’s ${name(o)}`)}`);
      return {};
    }
    case 'reopen': case 'return': {
      needAdmin(); const o = await occ(a.id);
      if (o.status !== 'done') fail('Only completed chores can be reopened.');
      const reason = a.type === 'return' ? String(a.reason || 'Please redo it').slice(0, 120) : null;
      // A finished week (after its Sunday) keeps its results: the chore stays done for streaks, badges and rewards,
      // and the child gets a separate redo as an extra chore. A parent can choose to count the week as missed instead.
      if (reason && today > L.redoBy(o.orig) && !a.missed) {
        if (o.returned) fail('This one was already sent back. Its redo is on their list.', 409);
        const snap = o.snap?.name ? o.snap : { name: o.cname, min: 10, diff: 'medium', cat: 'misc', ins: '', subs: [] };
        const c = { id: uuid(), name: `Redo: ${snap.name}`.slice(0, 80), cat: snap.cat || 'misc', min: snap.min || 10, diff: snap.diff || 'medium', ins: snap.ins || '', subs: snap.subs || [] };
        const oid = uuid();
        await db.batch([
          db.stmt(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, start_date, gen_from, claimable, required, created_at)
            values (?, ?, 'oneoff', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`, c.id, hh.id, c.name, c.cat, c.min, c.diff, c.ins, c.subs, { k: 'once', date: today }, o.who, today, today, now()),
          db.stmt(`insert into occurrences (id, household_id, chore_id, orig, due, who, orig_who, vol, snap, subs, returned, returned_by, hist) values (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
            oid, hh.id, c.id, today, today, o.who, o.who, c, c.subs.map(() => 0), reason, me.id, [`Sent back by ${me.name}: ${reason}. ${L.dayLabel(o.orig)}'s week keeps its results.`]),
          db.stmt('update occurrences set returned = ?, returned_by = ? where id = ?', reason, me.id, o.id),
          addHist(o.id, `Sent back by ${me.name}: ${reason} (redo added; the week keeps its results)`)]);
        await note(o.who, 'redo', `${b(me.name)} sent back ${b(name(o))} from last week: “${esc(reason)}”. It’s on your list as an extra chore.`, null, `occ:${oid}`);
        await log(`sent ${b(name(o))} back to ${esc(await nameOf(o.who))} as a redo: “${esc(reason)}”`);
        return { redo: oid };
      }
      await db.batch([db.stmt(`update occurrences set status = 'open', completed_at = null, done_date = null, completed_by = null, on_time = case when ? is null then null else on_time end, subs = ?, returned = ?, returned_by = ? where id = ?`,
        reason, reason ? o.subs.map(() => 0) : o.subs, reason, reason ? me.id : null, o.id), addHist(o.id, reason ? `Sent back by ${me.name}: ${reason}` : `Reopened by ${me.name}`)]);
      if (reason) await note(o.who, 'redo', `${b(me.name)} sent back ${b(name(o))}: “${esc(reason)}”`, null, `occ:${o.id}`);
      await log(reason ? `sent ${b(name(o))} back to ${esc(await nameOf(o.who))}: “${esc(reason)}”` : `reopened ${b(name(o))}`);
      return {};
    }
    case 'reassign_occ': {
      needAdmin(); const o = await occ(a.id); const m = await member(a.who);
      if (o.status !== 'open') fail('Only open chores can be given to someone else.');
      await db.batch([db.stmt('update occurrences set who = ? where id = ?', m.id, o.id), addHist(o.id, `Given to ${m.name} for this day by ${me.name}`)]);
      await log(`gave ${esc(await nameOf(o.who))}’s ${b(name(o))} on ${L.dayShort(o.due)} to ${esc(m.name)}`);
      return {};
    }
    case 'reset_subs': {
      needAdmin(); const o = await occ(a.id);
      await db.run('update occurrences set subs = ?, version = version + 1 where id = ?', o.subs.map(() => 0), o.id);
      await log(`reset the steps on ${b(name(o))}`);
      return {};
    }
    case 'claim': {
      const g = choreRow(await db.first(`select * from chores where id = ? and household_id = ? and kind = 'oneoff'`, a.id, hh.id));
      if (g?.grab?.k === 'children' && admin) fail('This one is for the kids.', 403);
      if (g?.grab?.k === 'some' && !g.grab.ids.includes(me.id)) {
        const names = (await Promise.all(g.grab.ids.map(id => nameOf(id).catch(() => '')))).filter(Boolean);
        fail(`This one is for ${names.length ? names.join(' and ') : 'someone else'}.`, 403);
      }
      // A single conditional update: if two people claim at once, only one gets it.
      const c = choreRow(await db.first(`update chores set who = ?, claimable = 0 where id = ? and household_id = ? and kind = 'oneoff' and claimable = 1 and who is null and status = 'active' returning *`, me.id, a.id, hh.id));
      if (!c) fail('Someone just claimed that one.', 409);
      const date = c.rule.date > today ? c.rule.date : today;
      await db.run(`insert into occurrences (id, household_id, chore_id, orig, due, who, orig_who, vol, snap, hist) values (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        uuid(), hh.id, c.id, date, date, me.id, me.id, snapOf(c), [`Claimed by ${me.name}`]);
      await log(`claimed ${b(c.name)}`);
      return {};
    }
    case 'oneoff_create': {
      needAdmin(); await rewardCheck(a.reward);
      const n = String(a.name || '').trim(); if (!n) fail('Give the chore a name.');
      if (!L.isDate(a.date) || a.date < today) fail('Pick today or a later date.');
      const who = a.who ? (await member(a.who)).id : null;
      const required = !!who && !!a.required;
      const c = { id: uuid(), name: n.slice(0, 80), cat: CATS.includes(a.cat) ? a.cat : 'misc', min: Math.min(600, Math.max(1, Number(a.min) || 10)),
        diff: ['easy', 'medium', 'hard'].includes(a.diff) ? a.diff : 'medium', ins: String(a.ins || '').slice(0, 1000), subs: [] as string[] };
      const grab = who ? null : await cleanGrab(a.grab);
      const stmts = [db.stmt(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, rule, who, start_date, gen_from, claimable, required, grab, created_at)
        values (?, ?, 'oneoff', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, c.id, hh.id, c.name, c.cat, c.min, c.diff, c.ins, { k: 'once', date: a.date }, who, a.date, a.date, !who, required, grab, now())];
      if (who) stmts.push(db.stmt(`insert into occurrences (id, household_id, chore_id, orig, due, who, orig_who, vol, snap, hist) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        uuid(), hh.id, c.id, a.date, a.date, who, who, !required, snapOf(c), [`Added by ${me.name}`]));
      await db.batch(stmts);
      if (who) {
        await note(who, 'info', `${b(me.name)} added ${required ? 'a chore' : 'a bonus chore'} for you: ${b(n)}, ${L.dayLabel(a.date)}.`, null, 'mine');
        await log(`gave ${esc(await nameOf(who))} a one-time ${required ? '' : 'bonus '}chore: ${b(n)} (${L.dayLabel(a.date)})`);
      } else await log(`posted ${b(n)} as up for grabs`);
      await choreReward(c.id, who, c.name, a.reward, grab);
      return { id: c.id };
    }
    case 'oneoff_save': {
      needAdmin(); await rewardCheck(a.reward);
      const c0 = choreRow(await db.first(`select * from chores where id = ? and household_id = ? and kind = 'oneoff'`, a.id, hh.id)) || fail('Chore not found.', 404);
      const n = String(a.name || '').trim(); if (!n) fail('Give the chore a name.');
      if (!L.isDate(a.date) || (a.date < today && a.date !== c0.rule.date)) fail('Pick today or a later date.');
      const who = a.who ? (await member(a.who)).id : null;
      const required = !!who && !!a.required;
      const c = { name: n.slice(0, 80), cat: CATS.includes(a.cat) ? a.cat : 'misc', min: Math.min(600, Math.max(1, Number(a.min) || 10)),
        diff: ['easy', 'medium', 'hard'].includes(a.diff) ? a.diff : 'medium', ins: String(a.ins || '').slice(0, 1000), subs: c0.subs || [] };
      const grab = who ? null : a.grab !== undefined ? await cleanGrab(a.grab) : c0.grab;
      await db.run(`update chores set name = ?, cat = ?, min = ?, diff = ?, ins = ?, rule = ?, who = ?, start_date = ?, gen_from = ?, claimable = ?, required = ?, grab = ? where id = ?`,
        c.name, c.cat, c.min, c.diff, c.ins, { k: 'once', date: a.date }, who, a.date, a.date, !who && a.claimable !== false, required, grab, c0.id);
      // its to-do follows along, unless someone already started or finished it
      if (who && who === c0.who && await db.first(`select 1 from occurrences where chore_id = ? and ${UNTOUCHED}`, c0.id))
        await db.run(`update occurrences set orig = ?, due = ?, vol = ?, snap = ?, version = version + 1 where chore_id = ? and ${UNTOUCHED}`, a.date, a.date, !required, snapOf(c), c0.id);
      else {
        await db.run(`delete from occurrences where chore_id = ? and ${UNTOUCHED}`, c0.id);
        if (who && !(await db.first('select 1 from occurrences where chore_id = ?', c0.id)))
          await db.run(`insert into occurrences (id, household_id, chore_id, orig, due, who, orig_who, vol, snap, hist) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            uuid(), hh.id, c0.id, a.date, a.date, who, who, !required, snapOf(c), [`Added by ${me.name}`]);
      }
      if (who && who !== c0.who) await note(who, 'info', `${b(me.name)} added ${required ? 'a chore' : 'a bonus chore'} for you: ${b(n)}, ${L.dayLabel(a.date)}.`, null, 'mine');
      if (a.reward !== undefined) await choreReward(c0.id, who, c.name, a.reward, grab);
      else if (!who && JSON.stringify(grab) !== JSON.stringify(c0.grab)) // the reward follows who can grab it
        for (const x of await db.all(`select id, trig from rewards where household_id = ? and status <> 'archived'`, hh.id))
          if (parse(x.trig, {} as any).chore === c0.id) await db.run('update rewards set elig = ?, version = version + 1 where id = ?', JSON.stringify(grab || { k: 'all' }), x.id);
      await log(`edited ${b(n)}`);
      return {};
    }
    case 'oneoff_remove': {
      needAdmin();
      const c = (await db.first(`select * from chores where id = ? and household_id = ? and kind = 'oneoff'`, a.id, hh.id)) || fail('Chore not found.', 404);
      await db.batch([db.stmt(`update chores set status = 'archived', claimable = 0 where id = ?`, c.id), db.stmt(`delete from occurrences where chore_id = ? and ${UNTOUCHED}`, c.id)]);
      await choreReward(c.id, null, c.name, null);
      await log(`removed ${b(c.name)}`);
      return {};
    }
    case 'claimable_toggle': {
      needAdmin();
      await db.run(`update chores set claimable = 1 - claimable where id = ? and household_id = ? and kind = 'oneoff' and who is null`, a.id, hh.id);
      return {};
    }
    case 'chore_save': {
      needAdmin();
      const d = a.chore || {};
      const n = String(d.name || '').trim(); if (!n) fail('Give the chore a name.');
      const start = L.isDate(d.start) ? d.start : today;
      let rule: L.Rule; try { rule = L.cleanRule(d.rule, start); } catch (e: any) { fail(e.message); }
      // several people at once ("each of them does it"): one chore per person, linked so later changes can go to all of them
      const whos: string[] = [...new Set<string>((Array.isArray(d.whos) && d.whos.length ? d.whos : [d.who]).map(String))];
      for (const w of whos) await member(w);
      const who = whos[0];
      const v = { name: n.slice(0, 80), cat: CATS.includes(d.cat) ? d.cat : 'misc', min: Math.min(600, Math.max(1, Math.round(Number(d.min) || 1))),
        diff: ['easy', 'medium', 'hard'].includes(d.diff) ? d.diff : 'easy', ins: String(d.ins || '').slice(0, 2000),
        subs: (Array.isArray(d.subs) ? d.subs : []).map((s: unknown) => String(s).trim().slice(0, 80)).filter(Boolean).slice(0, 20),
        flex: d.flex !== false, policy: d.policy === 'supersede' ? 'supersede' : 'keep', end: L.isDate(d.end) && d.end >= start ? d.end : null };
      let id = a.id;
      if (id) {
        const old = (await db.first(`select * from chores where id = ? and household_id = ? and kind = 'recurring'`, id, hh.id)) || fail('Chore not found.', 404);
        await db.run(`update chores set name = ?, cat = ?, min = ?, diff = ?, ins = ?, subs = ?, rule = ?, who = ?, flex = ?, policy = ?, start_date = ?, end_date = ?, gen_from = ? where id = ?`,
          v.name, v.cat, v.min, v.diff, v.ins, v.subs, rule!, who, v.flex, v.policy, start, v.end, today, id);
        await log(old.who !== who ? `changed ${b(v.name)} from ${esc(await nameOf(old.who))} to ${esc(await nameOf(who))}, from today on` : `edited ${b(v.name)}`);
        if (a.group && old.grp) { // "also apply to the others": same chore, their own person
          const sibs = await db.all(`select id, who from chores where household_id = ? and grp = ? and id <> ? and kind = 'recurring' and status <> 'archived'`, hh.id, old.grp, id);
          for (const sb of sibs) {
            await db.run(`update chores set name = ?, cat = ?, min = ?, diff = ?, ins = ?, subs = ?, rule = ?, flex = ?, policy = ?, start_date = ?, end_date = ?, gen_from = ? where id = ?`,
              v.name, v.cat, v.min, v.diff, v.ins, v.subs, rule!, v.flex, v.policy, start, v.end, today, sb.id);
            await regenerate(ctx, sb.id);
          }
          if (sibs.length) await log(`applied the same change to ${sibs.length} other ${sibs.length === 1 ? 'copy' : 'copies'} of ${b(v.name)}`);
        }
      } else if (whos.length > 1) {
        const grp = uuid(), ids: string[] = [];
        for (const w of whos) {
          const cid = uuid(); ids.push(cid);
          await db.run(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, start_date, end_date, gen_from, created_at, grp)
            values (?, ?, 'recurring', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, cid, hh.id, v.name, v.cat, v.min, v.diff, v.ins, v.subs, rule!, w, v.flex, v.policy,
            start, v.end, today > start ? today : start, now(), grp);
          await regenerate(ctx, cid);
        }
        const names = await Promise.all(whos.map(nameOf));
        await log(`created ${b(v.name)} for ${esc(names.length < 3 ? names.join(' and ') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1))}`);
        return { id: ids[0], ids };
      } else {
        id = uuid();
        await db.run(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, start_date, end_date, gen_from, created_at)
          values (?, ?, 'recurring', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, id, hh.id, v.name, v.cat, v.min, v.diff, v.ins, v.subs, rule!, who, v.flex, v.policy,
          start, v.end, today > start ? today : start, now());
        await log(`created ${b(v.name)} for ${esc(await nameOf(who))}`);
      }
      await regenerate(ctx, id);
      return { id };
    }
    case 'badge_save': case 'badge_delete': case 'badge_move': case 'badge_reset': {
      // Achievements are the parents' to define: add, edit, remove, reorder, or go back to the standard set.
      needAdmin();
      let list = RW.badgeList(hh.badge_cfg), text = '';
      const used = async (k: string) => (await db.all(`select name, trig from rewards where household_id = ? and status <> 'archived'`, hh.id))
        .filter((r: any) => parse(r.trig, {} as any).badge === k).map((r: any) => r.name as string);
      if (a.type === 'badge_reset') {
        const keep = new Set(RW.DEFAULT_BADGES.map(b => b.k));
        for (const b of list) if (!keep.has(b.k)) { const u = await used(b.k); if (u.length) fail(`“${b.name}” is used by the reward ${u[0]}. Archive that reward first.`); }
        list = RW.DEFAULT_BADGES.map(b => ({ ...b })); text = 'restored the standard achievements';
      } else if (a.type === 'badge_delete') {
        const gone = list.find(x => x.k === a.k) || fail('That achievement is gone.', 404);
        const u = await used(gone.k); if (u.length) fail(`The reward ${u[0]} is earned with this badge. Archive that reward first, or edit this badge instead.`);
        list = list.filter(x => x.k !== gone.k); text = `removed the achievement ${b(gone.name)}`;
      } else if (a.type === 'badge_move') {
        const i = list.findIndex(x => x.k === a.k); if (i < 0) fail('That achievement is gone.', 404);
        // swap with the nearest achievement in the same section (personal or family)
        const step = a.dir === 'up' ? -1 : 1; let j = i + step;
        while (j >= 0 && j < list.length && list[j].scope !== list[i].scope) j += step;
        if (j < 0 || j >= list.length) return {};
        [list[i], list[j]] = [list[j], list[i]];
      } else {
        let nb: RW.Badge; try { nb = RW.cleanBadge(a.badge, list, CATS); } catch (e: any) { return fail(e.message); }
        const i = list.findIndex(x => x.k === nb.k);
        if (i >= 0) {
          if (list[i].scope !== nb.scope && (await used(nb.k)).length) fail('A reward is earned with this badge, so it has to stay a personal one.');
          list[i] = nb; text = `edited the achievement ${b(nb.name)}`;
        } else {
          if (list.length >= 60) fail('That’s the most achievements a family can have. Remove one first.');
          list.push(nb); text = `added the achievement ${b(nb.name)}`;
        }
      }
      if (list.length > 60) fail('Too many achievements.');
      // an 'everyone' milestone keeps its earned day unless what it measures changes, or it's removed
      const won: Record<string, string> = parse(hh.badge_won, {}), before = RW.badgeList(hh.badge_cfg);
      for (const k of Object.keys(won)) { const nb = list.find(x => x.k === k), ob = before.find(x => x.k === k);
        if (!nb || nb.stat !== 'every' || !ob || RW.everySig(nb) !== RW.everySig(ob)) delete won[k]; }
      await db.run('update households set badge_cfg = ?, badge_won = ? where id = ?', JSON.stringify(list), JSON.stringify(won), hh.id);
      if (text) await log(text);
      return {};
    }
    case 'chore_import': {
      // Spreadsheet import (Admin › Chores › Import). Adds chores, or replaces the current ones (archived; history kept).
      needAdmin();
      const list = Array.isArray(a.chores) ? a.chores.slice(0, 300) : [];
      if (!list.length) fail('There are no chores to import.');
      const start = a.from === 'next' ? L.add(L.monday(today), 7) : today;
      const ms = await db.all('select id from members where household_id = ? and active = 1', hh.id);
      const S: D1PreparedStatement[] = [];
      if (a.mode === 'replace') {
        S.push(db.stmt(`update occurrences set status = 'canceled', pending = null, hist = json_insert(hist, '$[#]', 'Replaced by an imported schedule')
          where household_id = ? and status = 'open' and chore_id in (select id from chores where household_id = ? and kind = 'recurring' and status = 'active')`, hh.id, hh.id));
        S.push(db.stmt(`update occurrences set status = 'canceled', hist = json_insert(hist, '$[#]', 'Replaced by an imported schedule')
          where household_id = ? and status = 'excused' and due >= ? and exists (select 1 from json_each(occurrences.hist) where value like 'Paused: %')
          and chore_id in (select id from chores where household_id = ? and kind = 'recurring' and status = 'active')`, hh.id, today, hh.id));
        S.push(db.stmt(`update trades set status = 'expired' where household_id = ? and status in ('requested','accepted')`, hh.id));
        S.push(db.stmt(`update chores set status = 'archived' where household_id = ? and kind = 'recurring' and status = 'active'`, hh.id));
      }
      list.forEach((d: any, i: number) => {
        const where = `Row ${i + 1}${d.name ? ` (${String(d.name).slice(0, 40)})` : ''}`;
        const n = String(d.name || '').trim(); if (!n) fail(`${where}: needs a chore name.`);
        if (!ms.some((m: any) => m.id === d.who)) fail(`${where}: pick who does it.`);
        let rule: L.Rule; try { rule = L.cleanRule(d.rule, start); } catch (e: any) { return fail(`${where}: ${e.message}`); }
        const subs = (Array.isArray(d.subs) ? d.subs : []).map((x: unknown) => String(x).trim().slice(0, 80)).filter(Boolean).slice(0, 20);
        S.push(db.stmt(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, start_date, gen_from, created_at)
          values (?, ?, 'recurring', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'keep', ?, ?, ?)`, uuid(), hh.id, n.slice(0, 80), CATS.includes(d.cat) ? d.cat : 'misc',
          Math.min(600, Math.max(1, Math.round(Number(d.min) || 15))), ['easy', 'medium', 'hard'].includes(d.diff) ? d.diff : 'easy', String(d.ins || '').slice(0, 2000),
          subs, rule!, d.who, d.flex !== false, start, start, now()));
      });
      S.push(db.stmt('insert into activity (household_id, who, body, at) values (?, ?, ?, ?)', hh.id, me.id,
        `${a.mode === 'replace' ? 'replaced the chore list with' : 'imported'} ${list.length} chore${list.length === 1 ? '' : 's'} from a spreadsheet`, now()));
      await db.batch(S);
      await generate(db, hh, start, hh.gen_through || L.add(today, 14));
      return { count: list.length, from: start };
    }
    case 'chore_bulk': {
      // Schedule board: new days and/or a new person for many chores at once, starting today or next Monday.
      needAdmin();
      const list = Array.isArray(a.changes) ? a.changes.slice(0, 300) : [];
      if (!list.length) fail('Nothing to save.');
      const from = a.from === 'today' ? today : L.add(L.monday(today), 7);
      const ids = list.map((c: any) => String(c.id));
      const rows = await db.all(`select * from chores where household_id = ? and kind = 'recurring' and status = 'active' and id in (${ids.map(() => '?').join(',')})`, hh.id, ...ids);
      const ms = await db.all('select id, name from members where household_id = ? and active = 1', hh.id);
      const S: D1PreparedStatement[] = [];
      for (const ch of list) {
        const c = rows.find((r: any) => r.id === String(ch.id)) || fail('One of these chores was changed or archived. Refresh and try again.', 409);
        let rule = parse(c.rule, { k: 'daily' });
        if (ch.rule) { try { rule = L.cleanRule(ch.rule, from); } catch (e: any) { fail(`${c.name}: ${e.message}`); } }
        const who = ch.who ? (ms.find((m: any) => m.id === ch.who) || fail('Unknown family member.', 404)).id : c.who;
        S.push(db.stmt('update chores set rule = ?, who = ?, gen_from = ? where id = ?', rule, who, from, c.id));
        // drop upcoming to-dos nobody has touched yet; they are rebuilt from the new schedule below
        S.push(db.stmt(`delete from occurrences where chore_id = ? and due >= ? and ${UNTOUCHED}`, c.id, from));
      }
      S.push(db.stmt('insert into activity (household_id, who, body, at) values (?, ?, ?, ?)', hh.id, me.id,
        `updated the schedule for ${list.length} chore${list.length === 1 ? '' : 's'}, from ${L.dayLabel(from)}`, now()));
      await db.batch(S);
      await generate(db, hh, from, hh.gen_through || L.add(today, 14));
      await sweep(db, hh, today);
      return { from, count: list.length };
    }
    case 'chore_reassign': {
      needAdmin();
      const c = (await db.first('select * from chores where id = ? and household_id = ?', a.id, hh.id)) || fail('Chore not found.', 404);
      const m = await member(a.who);
      await db.run('update chores set who = ?, gen_from = ? where id = ?', m.id, today, c.id);
      await log(`changed ${b(c.name)} from ${esc(await nameOf(c.who))} to ${esc(m.name)}, from today on`);
      await regenerate(ctx, c.id);
      return {};
    }
    case 'chore_archive': {
      needAdmin();
      const c = (await db.first('select * from chores where id = ? and household_id = ?', a.id, hh.id)) || fail('Chore not found.', 404);
      const to = c.status === 'active' ? 'archived' : 'active';
      await db.run('update chores set status = ?, gen_from = ? where id = ?', to, today, c.id);
      await log(`${to === 'archived' ? 'archived' : 'restored'} ${b(c.name)}`);
      await regenerate(ctx, c.id);
      return {};
    }
    case 'member_save': {
      const d = a.member || {};
      if (!admin && d.id !== me.id) fail('Only a parent can change family members.', 403);
      const n = String(d.name || '').trim(); if (!n) fail('Add a name.');
      const photo = d.photo ? String(d.photo) : null;
      if (photo && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 300000)) fail('That photo couldn’t be saved. Try a smaller one.');
      if (!admin) { // a member may only change their own photo
        await db.run('update members set photo = ? where id = ?', photo, me.id);
        await log('updated their photo');
        return {};
      }
      let pinH: string | null = null;
      if (d.pin) {
        const len = Number(R.pinLength) || 4;
        if (!new RegExp(`^\\d{${len}}$`).test(String(d.pin))) fail(`PINs are ${len} digits.`);
        pinH = await pinHash(ctx.env, hh.id, String(d.pin));
        const taken = await db.first('select id from members where household_id = ? and pin_hmac = ? and id <> ?', hh.id, pinH, d.id || '');
        if (taken) fail('Someone else already uses that PIN. Pick a different one.');
      }
      const role = d.role === 'admin' ? 'admin' : 'member', active = d.active !== false;
      const v = { name: n.slice(0, 40), color: COLOR.test(d.color) ? d.color : '#4B5563', email: d.email ? String(d.email).trim().slice(0, 200) : null,
        target: Math.max(0, Math.min(2000, Math.round(Number(d.target) || 0))) };
      if (d.id) {
        const old = await member(d.id);
        if (old.role === 'admin' && (role !== 'admin' || !active)) {
          const r = await db.first<{ n: number }>(`select count(*) as n from members where household_id = ? and role = 'admin' and active = 1 and id <> ?`, hh.id, old.id);
          if (!r?.n) fail('Keep at least one active parent.');
        }
        await db.run(`update members set name = ?, color = ?, email = ?, target = ?, role = ?, active = ?, photo = ?, pin_hmac = coalesce(?, pin_hmac) where id = ?`,
          v.name, v.color, v.email, v.target, role, active, photo, pinH, old.id);
        if (pinH) await db.run('delete from sessions where member_id = ? and member_id <> ?', old.id, me.id);
        if (old.active && !active) await db.run(`delete from occurrences where who = ? and status = 'open' and due >= ? and pending is null`, old.id, today);
        await log(`updated ${esc(v.name)}${pinH ? ' (new PIN)' : ''}`);
        if (!old.active && active) {
          await db.run('update chores set gen_from = ? where who = ?', today, old.id);
          for (const c of await db.all(`select id from chores where who = ? and kind = 'recurring' and status = 'active'`, old.id)) await regenerate(ctx, c.id);
        }
      } else {
        if (!pinH) fail('Set a PIN for them.');
        const r = await db.first<{ n: number }>('select count(*) as n from members where household_id = ?', hh.id);
        await db.run(`insert into members (id, household_id, name, role, color, email, target, active, photo, pin_hmac, sort, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          uuid(), hh.id, v.name, role, v.color, v.email, v.target, active, photo, pinH, r?.n || 0, now());
        await log(`added ${esc(v.name)}`);
      }
      return {};
    }
    case 'rules_save': {
      needAdmin();
      const next = { ...R };
      for (const k of ['selfMove', 'crossWeek', 'overdueMove', 'trades', 'tradeApproval', 'partialTrade', 'supersedeMiss', 'goals'])
        if (k in (a.rules || {})) next[k] = !!a.rules[k];
      if ('timeout' in (a.rules || {})) next.timeout = [2, 5, 10, 30].includes(Number(a.rules.timeout)) ? Number(a.rules.timeout) : 5;
      await db.run('update households set rules = ? where id = ?', next, hh.id);
      await log('changed household settings');
      return {};
    }
    case 'household_save': {
      needAdmin(); const n = String(a.name || '').trim(); if (!n) fail('Add a household name.');
      await db.run('update households set name = ? where id = ?', n.slice(0, 60), hh.id);
      return {};
    }
    case 'pause_create': {
      needAdmin();
      if (!L.isDate(a.from) || !L.isDate(a.to) || a.to < a.from) fail('Pick a valid date range.');
      const who = a.who ? (await member(a.who)).id : null;
      const label = String(a.label || 'Paused').trim().slice(0, 80) || 'Paused';
      await db.batch([
        db.stmt('insert into pauses (id, household_id, who, label, from_date, to_date, created_at) values (?, ?, ?, ?, ?, ?, ?)', uuid(), hh.id, who, label, a.from, a.to, now()),
        db.stmt(`update occurrences set status = 'excused', hist = json_insert(hist, '$[#]', ?), version = version + 1
          where household_id = ? and status = 'open' and due between ? and ? and (? is null or who = ?)`, `Paused: ${label}`, hh.id, a.from, a.to, who, who)]);
      await log(`paused ${who ? esc(await nameOf(who)) + '’s chores' : 'all chores'} ${L.dayLabel(a.from)} – ${L.dayLabel(a.to)} (${esc(label)})`);
      return {};
    }
    case 'pause_delete': {
      needAdmin();
      const p = (await db.first('delete from pauses where id = ? and household_id = ? returning *', a.id, hh.id)) || fail('Pause not found.', 404);
      const from = p.from_date > today ? p.from_date : today, tag = `Paused: ${p.label}`;
      const inPause = `household_id = ? and status = 'excused' and due between ? and ? and (? is null or who = ?)
        and exists (select 1 from json_each(occurrences.hist) where value = ?)`;
      const stale = `chore_id in (select c.id from chores c where c.household_id = occurrences.household_id
        and (c.status <> 'active' or (c.kind = 'recurring' and c.who is not occurrences.orig_who)))`;
      await db.batch([
        // chores archived or given to someone else while paused: those days are rebuilt from the current schedule below
        db.stmt(`delete from occurrences where ${inPause} and ${stale} and pending is null
          and not exists (select 1 from json_each(occurrences.subs) where value = 1)`, hh.id, from, p.to_date, p.who, p.who, tag),
        db.stmt(`update occurrences set status = 'open', hist = json_insert(hist, '$[#]', 'Pause removed'), version = version + 1
          where ${inPause} and not ${stale}`, hh.id, from, p.to_date, p.who, p.who, tag)]);
      await generate(db, hh, from, hh.gen_through || L.add(today, 14));
      await log(`removed the pause “${esc(p.label)}”`);
      return {};
    }
    case 'notes_read': {
      await db.run('update notes set unread = 0 where household_id = ? and unread = 1 and (to_id = ? or (? and to_id is null))', hh.id, me.id, admin);
      return {};
    }
  }
  fail('Unknown action.');
}
