// Homebase Worker: serves the app (static assets) and the JSON API under /api/*.
// Every rule that matters is enforced here; the browser only hides buttons for convenience.
import postgres from 'postgres';
import * as L from './lib';

export interface Env {
  ASSETS?: { fetch(req: Request): Promise<Response> };
  DATABASE_URL: string;   // Supabase transaction-pooler connection string
  PIN_PEPPER: string;     // long random secret mixed into every PIN and passphrase hash
  SETUP_TOKEN?: string;   // one-time code for the first-run setup screen
}
type Sql = postgres.Sql<{}>;
type Ctx = { sql: Sql; hh: any; today: string; me: any; env: Env; dev?: any };

const DEFAULT_RULES = { selfMove: true, crossWeek: false, overdueMove: false, trades: true, tradeApproval: false, partialTrade: false, supersedeMiss: true, timeout: 5, pinLength: 4 };
const CATS = ['kitchen', 'bathroom', 'bedroom', 'living', 'laundry', 'outdoors', 'pets', 'garbage', 'maint', 'misc'];
const COLOR = /^#[0-9a-fA-F]{6}$/;

class HttpError extends Error { constructor(public status: number, msg: string, public extra: Record<string, unknown> = {}) { super(msg); } }
const fail = (msg: string, status = 400, extra: Record<string, unknown> = {}): never => { throw new HttpError(status, msg, extra); };
const waitText = (s: number) => s >= 90 ? `${Math.ceil(s / 60)} minutes` : `${s} seconds`;
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;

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

// ---------- entry ----------
export default {
  async fetch(req: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 });
    if (req.method === 'POST') { const o = req.headers.get('origin'); if (o && o !== url.origin) return json({ error: 'Request blocked.' }, 403); }
    if (!env.DATABASE_URL || !env.PIN_PEPPER) return json({ error: 'The server is missing DATABASE_URL or PIN_PEPPER. See the README.' }, 500);
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(env.DATABASE_URL);
    const sql = postgres(env.DATABASE_URL, {
      prepare: false, max: 1, idle_timeout: 2, connect_timeout: 10, fetch_types: false, ssl: local ? false : 'require',
      types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } } as any,
    });
    try { return await route(req, url, env, sql as unknown as Sql); }
    catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    } finally { ctx.waitUntil(sql.end({ timeout: 5 })); }
  },
};

async function route(req: Request, url: URL, env: Env, sql: Sql): Promise<Response> {
  const path = url.pathname, post = req.method === 'POST';
  const body: any = post ? await req.json().catch(() => ({})) : {};
  const hh = (await sql`select * from households order by created_at limit 1`)[0];
  if (path === '/api/setup' && post) return setup(sql, env, hh, body, req);
  if (!hh) return json({ setup: true });
  hh.rules = { ...DEFAULT_RULES, ...hh.rules };
  const today = L.localDate(hh.tz);
  const jar = cookies(req);
  if (path === '/api/join' && post) return join(sql, env, hh, today, body, req);

  const devHash = jar.dev ? await sha(jar.dev) : '';
  const dev = devHash ? (await sql`select * from devices where token_hash = ${devHash} and household_id = ${hh.id}`)[0] : null;
  if (!dev) return json({ join: true, household: hh.name }, 401);

  const poll = req.headers.get('x-poll') === '1'; // background refresh must not keep a shared device unlocked
  let me = await currentMember(sql, hh, dev, jar.ses, poll);
  const ctx: Ctx = { sql, hh, today, me, env, dev };

  if (path === '/api/state') return json(await buildState(ctx));
  if (path === '/api/unlock' && post) return unlock(ctx, dev, body);
  if (path === '/api/lock' && post) {
    await sql`delete from sessions where device_hash = ${dev.token_hash}`;
    ctx.me = null;
    return json(await buildState(ctx), 200, { 'set-cookie': cookie('ses', '', 0) });
  }
  if (path === '/api/action' && post) {
    if (!me) fail('This device locked itself. Enter your PIN again.', 401, { code: 'locked' });
    const result = await sql.begin(tx => doAction({ ...ctx, sql: tx as unknown as Sql }, body));
    ctx.hh = { ...(await sql`select * from households where id = ${hh.id}`)[0] };
    ctx.hh.rules = { ...DEFAULT_RULES, ...ctx.hh.rules };
    return json({ ...(await buildState(ctx)), result });
  }
  return json({ error: 'Not found' }, 404);
}

async function currentMember(sql: Sql, hh: any, dev: any, ses: string | undefined, poll: boolean) {
  if (!ses) return null;
  const h = await sha(ses);
  const row = (await sql`select s.last_seen, m.id, m.name, m.role from sessions s join members m on m.id = s.member_id
    where s.token_hash = ${h} and s.device_hash = ${dev.token_hash} and m.active`)[0];
  if (!row) return null;
  const minutes = dev.personal ? 120 : Number(hh.rules.timeout) || 5;
  if (Date.now() - new Date(row.last_seen).getTime() > minutes * 60000) { await sql`delete from sessions where token_hash = ${h}`; return null; }
  if (!poll) await sql`update sessions set last_seen = now() where token_hash = ${h}`;
  return { id: row.id, name: row.name, role: row.role };
}

// ---------- first run, joining a device, PIN ----------
async function setup(sql: Sql, env: Env, hh: any, body: any, req: Request) {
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
  const [h] = await sql`insert into households (name, tz, passphrase_hmac, rules, gen_through)
    values (${name}, ${tz}, ${await passHash(env, pass)}, ${sql.json({ ...DEFAULT_RULES, pinLength })}, ${L.add(today, -1)}) returning *`;
  const [m] = await sql`insert into members (household_id, name, role, color, target, pin_hmac)
    values (${h.id}, ${admin}, 'admin', ${COLOR.test(body.color) ? body.color : '#2F6BD8'}, 90, ${await pinHash(env, h.id, pin)}) returning *`;
  await sql`insert into activity (household_id, who, body) values (${h.id}, ${m.id}, ${'set up the household'})`;
  const dt = token(), st = token();
  await sql`insert into devices (token_hash, household_id, personal) values (${await sha(dt)}, ${h.id}, ${!!body.personal})`;
  await sql`insert into sessions (token_hash, device_hash, member_id) values (${await sha(st)}, ${await sha(dt)}, ${m.id})`;
  h.rules = { ...DEFAULT_RULES, ...h.rules };
  const state = await buildState({ sql, hh: h, today, me: { id: m.id, name: m.name, role: 'admin' }, env, dev: { personal: !!body.personal } });
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  headers.append('set-cookie', cookie('dev', dt, 15552000));
  headers.append('set-cookie', cookie('ses', st, 604800));
  return new Response(JSON.stringify(state), { headers });
}

async function tooMany(sql: Sql, scope: string, key: string, limit: number, minutes: number) {
  const [{ n, first }] = await sql`select count(*)::int as n, min(at) as first from auth_attempts where scope = ${scope} and key = ${key} and at > now() - make_interval(mins => ${minutes})`;
  if (n >= limit) return Math.max(5, Math.ceil((new Date(first).getTime() + minutes * 60000 - Date.now()) / 1000));
  return 0;
}

async function join(sql: Sql, env: Env, hh: any, today: string, body: any, req: Request) {
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const wait = await tooMany(sql, 'passphrase', ip, 10, 60);
  if (wait) fail(`Too many tries. Try again in ${Math.ceil(wait / 60)} minutes.`, 429, { wait });
  if ((await passHash(env, String(body.passphrase || ''))) !== hh.passphrase_hmac) {
    await sql`insert into auth_attempts (scope, key) values ('passphrase', ${ip})`;
    fail('That passphrase didn’t match.', 403);
  }
  const dt = token();
  await sql`insert into devices (token_hash, household_id, personal) values (${await sha(dt)}, ${hh.id}, ${!!body.personal})`;
  await sql`delete from auth_attempts where at < now() - interval '1 day'`;
  return json(await buildState({ sql, hh, today, me: null, env, dev: { personal: !!body.personal } }), 200, { 'set-cookie': cookie('dev', dt, 15552000) });
}

async function unlock(ctx: Ctx, dev: any, body: any) {
  const { sql, hh, env } = ctx;
  const len = Number(hh.rules.pinLength) || 4;
  const pin = String(body.pin || '');
  let wait = await tooMany(sql, 'pin-device', dev.token_hash, 5, 5) || await tooMany(sql, 'pin-household', hh.id, 20, 60);
  if (wait) fail(`Too many tries. Wait ${waitText(wait)}.`, 429, { wait });
  const m = new RegExp(`^\\d{${len}}$`).test(pin) ? (await sql`select id, name, role from members where household_id = ${hh.id} and pin_hmac = ${await pinHash(env, hh.id, pin)} and active`)[0] : null;
  if (!m) {
    await sql`insert into auth_attempts (scope, key) values ('pin-device', ${dev.token_hash}), ('pin-household', ${hh.id})`;
    wait = await tooMany(sql, 'pin-device', dev.token_hash, 5, 5);
    fail(wait ? `That PIN didn’t match. Wait ${waitText(wait)} before trying again.` : 'That PIN didn’t match.', wait ? 429 : 403, { wait });
  }
  await sql`delete from sessions where device_hash = ${dev.token_hash}`;
  const st = token();
  await sql`insert into sessions (token_hash, device_hash, member_id) values (${await sha(st)}, ${dev.token_hash}, ${m!.id})`;
  ctx.me = { id: m!.id, name: m!.name, role: m!.role };
  return json(await buildState(ctx), 200, { 'set-cookie': cookie('ses', st, 604800) });
}

// ---------- occurrence generation ----------
function snapOf(c: any) { return { name: c.name, min: c.min, diff: c.diff, cat: c.cat, ins: c.ins, subs: c.subs }; }

/** Creates occurrences for recurring chores between two dates. Safe to run repeatedly (unique chore+date). */
async function generate(sql: Sql, hh: any, from: string, to: string, choreId?: string) {
  const chores = choreId
    ? await sql`select c.* from chores c join members m on m.id = c.who where c.id = ${choreId} and c.status = 'active' and c.kind = 'recurring' and m.active`
    : await sql`select c.* from chores c join members m on m.id = c.who where c.household_id = ${hh.id} and c.status = 'active' and c.kind = 'recurring' and m.active`;
  if (!chores.length) return;
  const pauses = await sql`select * from pauses where household_id = ${hh.id} and to_date >= ${from} and from_date <= ${to}`;
  const rows: any[] = [];
  for (const c of chores) {
    const start = [from, c.start_date, c.gen_from].sort().at(-1)!;
    const end = c.end_date && c.end_date < to ? c.end_date : to;
    for (const d of L.datesFor(c.rule, start, end)) {
      const p = pauses.find((p: any) => (!p.who || p.who === c.who) && d >= p.from_date && d <= p.to_date);
      rows.push({ household_id: hh.id, chore_id: c.id, orig: d, due: d, who: c.who, orig_who: c.who, status: p ? 'excused' : 'open',
        subs: sql.json(c.subs.map(() => 0)), snap: sql.json(snapOf(c)), hist: sql.json(p ? [`Paused: ${p.label}`] : []) });
    }
  }
  for (let i = 0; i < rows.length; i += 200)
    await sql`insert into occurrences ${sql(rows.slice(i, i + 200))} on conflict (chore_id, orig) do nothing`;
}

async function ensureOccurrences(ctx: Ctx) {
  const { sql, hh, today } = ctx;
  const through = L.add(today, 14);
  if (!hh.gen_through || hh.gen_through < through) {
    await generate(sql, hh, hh.gen_through ? L.add(hh.gen_through, 1) : today, through);
    await sql`update households set gen_through = ${through} where id = ${hh.id}`;
    hh.gen_through = through;
  }
  // "Replace with the next one": an overdue occurrence is superseded once a newer one of the same chore is due.
  await sql`update occurrences o set status = 'superseded', hist = o.hist || ${sql.json(['Replaced by the next one'])}
    where o.household_id = ${hh.id} and o.status = 'open' and o.due < ${today}
      and o.chore_id in (select id from chores where household_id = ${hh.id} and policy = 'supersede')
      and exists (select 1 from occurrences n where n.chore_id = o.chore_id and n.orig > o.orig and n.orig <= ${today})`;
}

/** After a chore is edited, drop future occurrences nobody has touched and regenerate them from the new definition. */
async function regenerate(ctx: Ctx, choreId: string) {
  const { sql, hh, today } = ctx;
  await sql`delete from occurrences where chore_id = ${choreId} and status = 'open' and due >= ${today} and pending is null
    and not exists (select 1 from jsonb_array_elements(subs) x where x::text = '1')`;
  await generate(sql, hh, today, hh.gen_through || L.add(today, 14), choreId);
}

// ---------- state ----------
async function buildState(ctx: Ctx) {
  const { sql, hh, today, me } = ctx;
  await ensureOccurrences(ctx);
  const tz = hh.tz, from = L.add(L.monday(today), -56);
  const admin = me?.role === 'admin';
  const [members, chores, occs, statRows, trades, notes, activity, pauses] = await Promise.all([
    sql`select id, name, role, color, email, target, active, photo from members where household_id = ${hh.id} order by sort, created_at`,
    sql`select * from chores where household_id = ${hh.id} order by created_at`,
    sql`select o.*, to_char(o.completed_at at time zone ${tz}, 'FMHH12:MI am') as at from occurrences o
        where o.household_id = ${hh.id} and (o.orig >= ${from} or o.due >= ${from} or o.status = 'open')`,
    sql`select who, orig, due, status, on_time, vol, done_date, coalesce((snap->>'min')::int, 0) as min from occurrences where household_id = ${hh.id} and who is not null`,
    sql`select t.*, to_char(t.created_at at time zone ${tz}, 'YYYY-MM-DD') as d, to_char(t.created_at at time zone ${tz}, 'FMHH12:MI am') as t
        from trades t where household_id = ${hh.id} and (created_at > now() - interval '45 days' or status in ('requested','accepted'))`,
    sql`select n.*, to_char(n.created_at at time zone ${tz}, 'YYYY-MM-DD') as d, to_char(n.created_at at time zone ${tz}, 'FMHH12:MI am') as t
        from notes n where household_id = ${hh.id} order by created_at desc limit 60`,
    admin ? sql`select a.who, a.body, to_char(a.at at time zone ${tz}, 'YYYY-MM-DD') as d, to_char(a.at at time zone ${tz}, 'FMHH12:MI am') as t
        from activity a where household_id = ${hh.id} order by at desc limit 150` : Promise.resolve([] as any[]),
    sql`select * from pauses where household_id = ${hh.id} and to_date >= ${L.add(today, -7)} order by from_date`,
  ]);
  const when = (d: string, t: string) => (d === today ? '' : (d === L.add(today, -1) ? 'Yesterday' : L.dayLabel(d)) + ' · ') + t;
  const byMember = new Map<string, L.StatOcc[]>();
  for (const m of members) if (m.active) byMember.set(m.id, []);
  for (const r of statRows) byMember.get(r.who)?.push(r as any);
  const applied = trades.filter((t: any) => t.status === 'applied');
  const stats: Record<string, L.MemberStats> = {};
  for (const m of members) stats[m.id] = L.memberStats(byMember.get(m.id) || statRows.filter((r: any) => r.who === m.id) as any, today,
    { supersedeMiss: hh.rules.supersedeMiss, trades: applied.filter((t: any) => t.from_id === m.id || t.to_id === m.id).length });
  const visible = (n: any) => !me || n.to_id === me.id || (!n.to_id && admin);
  return {
    household: { name: hh.name, tz, rules: hh.rules, today, personal: !!ctx.dev?.personal },
    me,
    members: members.map((m: any) => ({ ...m, email: admin || me?.id === m.id ? m.email : undefined })),
    chores: chores.map((c: any) => ({ id: c.id, kind: c.kind, name: c.name, cat: c.cat, min: c.min, diff: c.diff, ins: c.ins, subs: c.subs, rule: c.rule,
      who: c.who, flex: c.flex, policy: c.policy, status: c.status, start: c.start_date, end: c.end_date || '', claimable: c.claimable, required: c.required })),
    occs: occs.map((o: any) => ({ id: o.id, cid: o.chore_id, orig: o.orig, due: o.due, who: o.who, origWho: o.orig_who, status: o.status, subs: o.subs,
      snap: o.snap, at: o.at, doneDate: o.done_date, by: o.completed_by, onTime: o.on_time, vol: o.vol, returned: o.returned, pending: o.pending, hist: o.hist, version: o.version })),
    stats, fam: L.familyStats(byMember, today, hh.rules.supersedeMiss),
    trades: trades.map((t: any) => ({ id: t.id, from: t.from_id, to: t.to_id, a: t.a, b: t.b, status: t.status, when: when(t.d, t.t) })),
    notes: notes.filter(visible).map((n: any) => ({ id: n.id, to: n.to_id || 'admins', kind: n.kind, text: n.body, trade: n.trade_id, unread: n.unread, when: when(n.d, n.t) })),
    log: activity.map((a: any) => ({ who: a.who, text: a.body, when: when(a.d, a.t) })),
    pauses: pauses.map((p: any) => ({ id: p.id, who: p.who, label: p.label, from: p.from_date, to: p.to_date })),
  };
}

// ---------- actions ----------
async function doAction(ctx: Ctx, a: any): Promise<unknown> {
  const { sql, hh, today, me } = ctx;
  const R = hh.rules, admin = me.role === 'admin';
  const needAdmin = () => { if (!admin) fail('Only a parent can do that.', 403); };
  const log = (text: string, who = me.id) => sql`insert into activity (household_id, who, body) values (${hh.id}, ${who}, ${text})`;
  const note = (to: string | null, kind: string, text: string, trade: string | null = null) =>
    sql`insert into notes (household_id, to_id, kind, body, trade_id) values (${hh.id}, ${to}, ${kind}, ${text}, ${trade})`;
  const member = async (id: string) => (await sql`select * from members where id = ${id} and household_id = ${hh.id}`)[0] || fail('Unknown family member.', 404);
  const occ = async (id: string) => (await sql`select o.*, c.flex, c.policy, c.name as cname from occurrences o join chores c on c.id = o.chore_id
    where o.id = ${id} and o.household_id = ${hh.id} for update of o`)[0] || fail('That chore no longer exists. Refresh and try again.', 404);
  const ownerOrAdmin = (o: any) => { if (o.who !== me.id && !admin) fail('Only the person it belongs to, or a parent, can change this.', 403); };
  const name = (o: any) => o.snap?.name || o.cname;
  const nameOf = async (id: string) => (await member(id)).name;
  const isLate = (o: any) => o.status === 'open' && o.due < today;
  const hist = (line: string) => sql.json([line]);

  async function complete(o: any) {
    if (o.status !== 'open') fail(o.status === 'done' ? 'Already done.' : 'This chore can’t be completed right now.', 409);
    const onTime = today <= o.due;
    const r = await sql`update occurrences set status = 'done', completed_at = now(), done_date = ${today}, completed_by = ${me.id},
      on_time = ${onTime}, subs = ${sql.json(o.subs.map(() => 1))}, returned = null, version = version + 1
      where id = ${o.id} and status = 'open' and version = ${o.version} returning id`;
    if (!r.length) fail('Someone else just changed this chore. Refresh and try again.', 409);
    const owner = await nameOf(o.who);
    await log(`completed ${b(name(o))}${o.who !== me.id ? ` for ${esc(owner)}` : ''}${onTime ? '' : ' (late)'}`);
    await note(null, 'done', `${b(owner)} finished ${b(name(o))}${onTime ? '' : ' (late)'}.`);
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
      await sql`update occurrences set status = 'open', completed_at = null, done_date = null, completed_by = null, on_time = null, version = version + 1 where id = ${o.id}`;
      await log(`undid completing ${b(name(o))}`);
      return {};
    }
    case 'sub': {
      const o = await occ(a.id); ownerOrAdmin(o);
      if (o.status !== 'open') fail('This chore isn’t open.', 409);
      const i = Number(a.i); if (!(i >= 0 && i < o.subs.length)) fail('Unknown step.');
      const subs = [...o.subs]; subs[i] = subs[i] ? 0 : 1;
      await sql`update occurrences set subs = ${sql.json(subs)}, version = version + 1 where id = ${o.id}`;
      if (subs.every((x: number) => x)) return complete({ ...o, subs, version: o.version + 1 });
      return {};
    }
    case 'move': {
      const o = await occ(a.id); ownerOrAdmin(o); movable(o);
      if (!L.isDate(a.date) || a.date < today) fail('Pick today or a later day.');
      if (!R.crossWeek && !admin && L.monday(a.date) !== L.monday(o.orig)) fail('Chores can only move within their own week.');
      await sql`update occurrences set due = ${a.date}, hist = hist || ${hist(`${me.name} moved this from ${L.dayShort(o.due)} to ${L.dayShort(a.date)}`)}, version = version + 1 where id = ${o.id}`;
      await log(`moved ${b(name(o))} from ${L.dayShort(o.due)} to ${L.dayShort(a.date)}`);
      return {};
    }
    case 'swap': {
      const [x, y] = [a.a, a.b].sort(); const o1 = await occ(x), o2 = await occ(y);
      ownerOrAdmin(o1); movable(o1); movable(o2);
      if (o1.who !== o2.who) fail('You can only swap days between your own chores. Use Trade for someone else’s.');
      if (L.monday(o1.orig) !== L.monday(o2.orig)) fail('Both chores need to be in the same week.');
      if (o1.due < today || o2.due < today) fail('Late chores can’t be swapped.');
      await sql`update occurrences set due = ${o2.due}, hist = hist || ${hist(`${me.name} swapped days with ${name(o2)}`)}, version = version + 1 where id = ${o1.id}`;
      await sql`update occurrences set due = ${o1.due}, hist = hist || ${hist(`${me.name} swapped days with ${name(o1)}`)}, version = version + 1 where id = ${o2.id}`;
      await log(`swapped ${b(name(o1))} and ${b(name(o2))}`);
      return {};
    }
    case 'trade_request': {
      if (!R.trades) fail('Trades are turned off in this household.');
      const o1 = await occ(a.a), o2 = await occ(a.b);
      ownerOrAdmin(o1); movable(o1, true); movable(o2, true);
      if (o1.who === o2.who) fail('Pick someone else’s chore.');
      if (o2.due < today || o2.due > L.add(today, 13)) fail('Pick a chore in the next two weeks.');
      const [t] = await sql`insert into trades (household_id, from_id, to_id, a, b) values (${hh.id}, ${o1.who}, ${o2.who}, ${o1.id}, ${o2.id}) returning id`;
      await sql`update occurrences set pending = ${t.id} where id in (${o1.id}, ${o2.id})`;
      const from = await nameOf(o1.who);
      await note(o2.who, 'trade', `${b(from)} wants to trade ${b(name(o1))} (${L.dayLabel(o1.due)}) for your ${b(name(o2))} (${L.dayLabel(o2.due)}).`, t.id);
      await log(`asked ${esc(await nameOf(o2.who))} to trade ${b(name(o1))} for ${b(name(o2))}`);
      return {};
    }
    case 'trade_answer': case 'trade_approve': {
      const t = (await sql`select * from trades where id = ${a.id} and household_id = ${hh.id} for update`)[0] || fail('That trade is gone.', 404);
      if (a.type === 'trade_answer') { if (t.to_id !== me.id && !admin) fail('Only the person asked can answer.', 403); if (t.status !== 'requested') fail('That trade was already answered.', 409); }
      else { needAdmin(); if (t.status !== 'accepted') fail('That trade isn’t waiting for approval.', 409); }
      const o1 = await occ(t.a), o2 = await occ(t.b);
      const clear = sql`update occurrences set pending = null where id in (${o1.id}, ${o2.id})`;
      const fromName = await nameOf(t.from_id), toName = await nameOf(t.to_id);
      if (!a.accept) {
        await clear; await sql`update trades set status = 'declined' where id = ${t.id}`;
        await note(t.from_id, 'trade', a.type === 'trade_approve' ? `A parent didn’t approve your trade with ${b(toName)}.` : `${b(toName)} said no to the trade this time.`);
        await log(`${a.type === 'trade_approve' ? 'declined approving' : 'declined'} a trade between ${esc(fromName)} and ${esc(toName)}`);
        return {};
      }
      if (a.type === 'trade_answer' && R.tradeApproval && !admin) {
        await sql`update trades set status = 'accepted' where id = ${t.id}`;
        await note(null, 'trade', `${b(toName)} and ${b(fromName)} want to trade ${b(name(o1))} and ${b(name(o2))}. It needs your OK.`, t.id);
        await log(`accepted a trade with ${esc(fromName)} (waiting for a parent)`);
        return {};
      }
      if (o1.status !== 'open' || o2.status !== 'open' || o1.who !== t.from_id || o2.who !== t.to_id) {
        await clear; await sql`update trades set status = 'expired' where id = ${t.id}`;
        fail('One of those chores changed, so the trade was canceled.', 409);
      }
      await sql`update occurrences set who = ${t.to_id}, pending = null, hist = hist || ${hist(`Traded to ${toName}`)}, version = version + 1 where id = ${o1.id}`;
      await sql`update occurrences set who = ${t.from_id}, pending = null, hist = hist || ${hist(`Traded to ${fromName}`)}, version = version + 1 where id = ${o2.id}`;
      await sql`update trades set status = 'applied' where id = ${t.id}`;
      await note(t.from_id, 'trade', `${b(toName)} accepted your trade. You now have ${b(name(o2))} on ${L.dayLabel(o2.due)}.`);
      await log(`${a.type === 'trade_approve' ? 'approved' : 'accepted'} a trade between ${esc(fromName)} and ${esc(toName)}`);
      return {};
    }
    case 'excuse': case 'unexcuse': {
      needAdmin(); const o = await occ(a.id);
      const to = a.type === 'excuse' ? 'excused' : 'open';
      if (a.type === 'excuse' && o.status !== 'open') fail('Only open chores can be excused.');
      await sql`update occurrences set status = ${to}, hist = hist || ${hist(`${to === 'excused' ? 'Excused' : 'Un-excused'} by ${me.name}`)}, version = version + 1 where id = ${o.id}`;
      await log(`${to === 'excused' ? 'excused' : 'un-excused'} ${b(`${await nameOf(o.who)}’s ${name(o)}`)}`);
      return {};
    }
    case 'reopen': case 'return': {
      needAdmin(); const o = await occ(a.id);
      if (o.status !== 'done') fail('Only completed chores can be reopened.');
      const reason = a.type === 'return' ? String(a.reason || 'Please redo it').slice(0, 120) : null;
      await sql`update occurrences set status = 'open', completed_at = null, done_date = null, completed_by = null, on_time = null,
        subs = ${sql.json(reason ? o.subs.map(() => 0) : o.subs)}, returned = ${reason},
        hist = hist || ${hist(reason ? `Sent back by ${me.name}: ${reason}` : `Reopened by ${me.name}`)}, version = version + 1 where id = ${o.id}`;
      if (reason) await note(o.who, 'redo', `${b(me.name)} sent back ${b(name(o))}: “${esc(reason)}”`);
      await log(reason ? `sent ${b(name(o))} back to ${esc(await nameOf(o.who))}: “${esc(reason)}”` : `reopened ${b(name(o))}`);
      return {};
    }
    case 'reassign_occ': {
      needAdmin(); const o = await occ(a.id); const m = await member(a.who);
      if (o.status !== 'open') fail('Only open chores can be given to someone else.');
      await sql`update occurrences set who = ${m.id}, hist = hist || ${hist(`Given to ${m.name} for this day by ${me.name}`)}, version = version + 1 where id = ${o.id}`;
      await log(`gave ${esc(await nameOf(o.who))}’s ${b(name(o))} on ${L.dayShort(o.due)} to ${esc(m.name)}`);
      return {};
    }
    case 'reset_subs': {
      needAdmin(); const o = await occ(a.id);
      await sql`update occurrences set subs = ${sql.json(o.subs.map(() => 0))}, version = version + 1 where id = ${o.id}`;
      await log(`reset the steps on ${b(name(o))}`);
      return {};
    }
    case 'claim': {
      const c = (await sql`update chores set who = ${me.id}, claimable = false where id = ${a.id} and household_id = ${hh.id}
        and kind = 'oneoff' and claimable and who is null and status = 'active' returning *`)[0];
      if (!c) fail('Someone just claimed that one.', 409);
      const date = c.rule.date > today ? c.rule.date : today;
      await sql`insert into occurrences (household_id, chore_id, orig, due, who, orig_who, vol, snap, hist)
        values (${hh.id}, ${c.id}, ${date}, ${date}, ${me.id}, ${me.id}, true, ${sql.json(snapOf(c))}, ${hist(`Claimed by ${me.name}`)})`;
      await log(`claimed ${b(c.name)}`);
      return {};
    }
    case 'oneoff_create': {
      needAdmin();
      const n = String(a.name || '').trim(); if (!n) fail('Give the chore a name.');
      if (!L.isDate(a.date) || a.date < today) fail('Pick today or a later date.');
      const who = a.who ? (await member(a.who)).id : null;
      const required = !!who && !!a.required;
      const [c] = await sql`insert into chores (household_id, kind, name, cat, min, diff, ins, rule, who, start_date, gen_from, claimable, required)
        values (${hh.id}, 'oneoff', ${n.slice(0, 80)}, ${CATS.includes(a.cat) ? a.cat : 'misc'}, ${Math.min(600, Math.max(1, Number(a.min) || 10))},
          ${['easy', 'medium', 'hard'].includes(a.diff) ? a.diff : 'medium'}, ${String(a.ins || '').slice(0, 1000)}, ${sql.json({ k: 'once', date: a.date })},
          ${who}, ${a.date}, ${a.date}, ${!who}, ${required}) returning *`;
      if (who) {
        await sql`insert into occurrences (household_id, chore_id, orig, due, who, orig_who, vol, snap, hist)
          values (${hh.id}, ${c.id}, ${a.date}, ${a.date}, ${who}, ${who}, ${!required}, ${sql.json(snapOf(c))}, ${hist(`Added by ${me.name}`)})`;
        await note(who, 'info', `${b(me.name)} added ${required ? 'a chore' : 'a bonus chore'} for you: ${b(n)}, ${L.dayLabel(a.date)}.`);
        await log(`gave ${esc(await nameOf(who))} a one-time ${required ? '' : 'bonus '}chore: ${b(n)} (${L.dayLabel(a.date)})`);
      } else await log(`posted ${b(n)} as up for grabs`);
      return {};
    }
    case 'claimable_toggle': {
      needAdmin();
      await sql`update chores set claimable = not claimable where id = ${a.id} and household_id = ${hh.id} and kind = 'oneoff' and who is null`;
      return {};
    }
    case 'chore_save': {
      needAdmin();
      const d = a.chore || {};
      const n = String(d.name || '').trim(); if (!n) fail('Give the chore a name.');
      const start = L.isDate(d.start) ? d.start : today;
      let rule: L.Rule; try { rule = L.cleanRule(d.rule, start); } catch (e: any) { fail(e.message); }
      const who = (await member(d.who)).id;
      const vals = { name: n.slice(0, 80), cat: CATS.includes(d.cat) ? d.cat : 'misc', min: Math.min(600, Math.max(1, Math.round(Number(d.min) || 1))),
        diff: ['easy', 'medium', 'hard'].includes(d.diff) ? d.diff : 'easy', ins: String(d.ins || '').slice(0, 2000),
        subs: (Array.isArray(d.subs) ? d.subs : []).map((s: unknown) => String(s).trim().slice(0, 80)).filter(Boolean).slice(0, 20),
        flex: d.flex !== false, policy: d.policy === 'supersede' ? 'supersede' : 'keep', end: L.isDate(d.end) && d.end >= start ? d.end : null };
      let id = a.id;
      if (id) {
        const old = (await sql`select * from chores where id = ${id} and household_id = ${hh.id} and kind = 'recurring'`)[0] || fail('Chore not found.', 404);
        await sql`update chores set name = ${vals.name}, cat = ${vals.cat}, min = ${vals.min}, diff = ${vals.diff}, ins = ${vals.ins}, subs = ${sql.json(vals.subs)},
          rule = ${sql.json(rule!)}, who = ${who}, flex = ${vals.flex}, policy = ${vals.policy}, start_date = ${start}, end_date = ${vals.end}, gen_from = ${today} where id = ${id}`;
        await log(old.who !== who ? `changed ${b(vals.name)} from ${esc(await nameOf(old.who))} to ${esc(await nameOf(who))}, from today on` : `edited ${b(vals.name)}`);
      } else {
        [{ id }] = await sql`insert into chores (household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, start_date, end_date, gen_from)
          values (${hh.id}, 'recurring', ${vals.name}, ${vals.cat}, ${vals.min}, ${vals.diff}, ${vals.ins}, ${sql.json(vals.subs)}, ${sql.json(rule!)}, ${who},
          ${vals.flex}, ${vals.policy}, ${start}, ${vals.end}, ${today > start ? today : start}) returning id`;
        await log(`created ${b(vals.name)} for ${esc(await nameOf(who))}`);
      }
      await regenerate(ctx, id);
      return { id };
    }
    case 'chore_reassign': {
      needAdmin();
      const c = (await sql`select * from chores where id = ${a.id} and household_id = ${hh.id}`)[0] || fail('Chore not found.', 404);
      const m = await member(a.who);
      await sql`update chores set who = ${m.id}, gen_from = ${today} where id = ${c.id}`;
      await log(`changed ${b(c.name)} from ${esc(await nameOf(c.who))} to ${esc(m.name)}, from today on`);
      await regenerate(ctx, c.id);
      return {};
    }
    case 'chore_archive': {
      needAdmin();
      const c = (await sql`select * from chores where id = ${a.id} and household_id = ${hh.id}`)[0] || fail('Chore not found.', 404);
      const to = c.status === 'active' ? 'archived' : 'active';
      await sql`update chores set status = ${to}, gen_from = ${today} where id = ${c.id}`;
      await log(`${to === 'archived' ? 'archived' : 'restored'} ${b(c.name)}`);
      await regenerate(ctx, c.id);
      return {};
    }
    case 'member_save': {
      const d = a.member || {};
      const self = d.id && d.id === me.id;
      if (!admin) { if (!self) fail('Only a parent can change family members.', 403); }
      const n = String(d.name || '').trim(); if (!n) fail('Add a name.');
      const photo = d.photo ? String(d.photo) : null;
      if (photo && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) || photo.length > 300000)) fail('That photo couldn’t be saved. Try a smaller one.');
      let pinH: string | null = null;
      if (d.pin) {
        const len = Number(R.pinLength) || 4;
        if (!new RegExp(`^\\d{${len}}$`).test(String(d.pin))) fail(`PINs are ${len} digits.`);
        pinH = await pinHash(ctx.env, hh.id, String(d.pin));
        const taken = (await sql`select id from members where household_id = ${hh.id} and pin_hmac = ${pinH} ${d.id ? sql`and id <> ${d.id}` : sql``}`)[0];
        if (taken) fail('Someone else already uses that PIN. Pick a different one.');
      }
      if (!admin) { // a member may only change their own photo
        await sql`update members set photo = ${photo} where id = ${me.id}`;
        await log(`updated their photo`);
        return {};
      }
      const role = d.role === 'admin' ? 'admin' : 'member', active = d.active !== false;
      const vals = { name: n.slice(0, 40), color: COLOR.test(d.color) ? d.color : '#4B5563', email: d.email ? String(d.email).trim().slice(0, 200) : null,
        target: Math.max(0, Math.min(2000, Math.round(Number(d.target) || 0))) };
      if (d.id) {
        const old = await member(d.id);
        if (old.role === 'admin' && (role !== 'admin' || !active)) {
          const [{ n: admins }] = await sql`select count(*)::int as n from members where household_id = ${hh.id} and role = 'admin' and active and id <> ${old.id}`;
          if (!admins) fail('Keep at least one active parent.');
        }
        await sql`update members set name = ${vals.name}, color = ${vals.color}, email = ${vals.email}, target = ${vals.target}, role = ${role},
          active = ${active}, photo = ${photo} ${pinH ? sql`, pin_hmac = ${pinH}` : sql``} where id = ${old.id}`;
        if (pinH) await sql`delete from sessions where member_id = ${old.id} and member_id <> ${me.id}`;
        if (old.active && !active) await sql`delete from occurrences where who = ${old.id} and status = 'open' and due >= ${today} and pending is null`;
        await log(`updated ${esc(vals.name)}${pinH ? ' (new PIN)' : ''}`);
      } else {
        if (!pinH) fail('Set a PIN for them.');
        const [{ n: count }] = await sql`select count(*)::int as n from members where household_id = ${hh.id}`;
        await sql`insert into members (household_id, name, role, color, email, target, active, photo, pin_hmac, sort)
          values (${hh.id}, ${vals.name}, ${role}, ${vals.color}, ${vals.email}, ${vals.target}, ${active}, ${photo}, ${pinH}, ${count})`;
        await log(`added ${esc(vals.name)}`);
      }
      return {};
    }
    case 'rules_save': {
      needAdmin();
      const next = { ...R };
      for (const k of ['selfMove', 'crossWeek', 'overdueMove', 'trades', 'tradeApproval', 'partialTrade', 'supersedeMiss'])
        if (k in (a.rules || {})) next[k] = !!a.rules[k];
      if ('timeout' in (a.rules || {})) next.timeout = [2, 5, 10, 30].includes(Number(a.rules.timeout)) ? Number(a.rules.timeout) : 5;
      await sql`update households set rules = ${sql.json(next)} where id = ${hh.id}`;
      await log('changed household settings');
      return {};
    }
    case 'household_save': {
      needAdmin(); const n = String(a.name || '').trim(); if (!n) fail('Add a household name.');
      await sql`update households set name = ${n.slice(0, 60)} where id = ${hh.id}`;
      return {};
    }
    case 'pause_create': {
      needAdmin();
      if (!L.isDate(a.from) || !L.isDate(a.to) || a.to < a.from) fail('Pick a valid date range.');
      const who = a.who ? (await member(a.who)).id : null;
      const label = String(a.label || 'Paused').trim().slice(0, 80) || 'Paused';
      await sql`insert into pauses (household_id, who, label, from_date, to_date) values (${hh.id}, ${who}, ${label}, ${a.from}, ${a.to})`;
      await sql`update occurrences set status = 'excused', hist = hist || ${hist(`Paused: ${label}`)}, version = version + 1
        where household_id = ${hh.id} and status = 'open' and due between ${a.from} and ${a.to} ${who ? sql`and who = ${who}` : sql``}`;
      await log(`paused ${who ? esc(await nameOf(who)) + '’s chores' : 'all chores'} ${L.dayLabel(a.from)} – ${L.dayLabel(a.to)} (${esc(label)})`);
      return {};
    }
    case 'pause_delete': {
      needAdmin();
      const p = (await sql`delete from pauses where id = ${a.id} and household_id = ${hh.id} returning *`)[0] || fail('Pause not found.', 404);
      await sql`update occurrences set status = 'open', hist = hist || ${hist('Pause removed')}, version = version + 1
        where household_id = ${hh.id} and status = 'excused' and due between ${p.from_date > today ? p.from_date : today} and ${p.to_date}
        and hist @> ${sql.json([`Paused: ${p.label}`])} ${p.who ? sql`and who = ${p.who}` : sql``}`;
      await log(`removed the pause “${esc(p.label)}”`);
      return {};
    }
    case 'notes_read': {
      await sql`update notes set unread = false where household_id = ${hh.id} and unread and (to_id = ${me.id} ${admin ? sql`or to_id is null` : sql``})`;
      return {};
    }
  }
  fail('Unknown action.');
}
