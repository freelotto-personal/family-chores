// Rewards: storage, the money ledger, parent actions and what each screen is allowed to see.
// The decisions (who earned what) come from rewards.ts; this file applies them to D1 safely:
// every award has a unique key, every money line is written once, and nothing here runs read-then-write
// for anything that must not duplicate. See REWARDS.md.
import * as L from './lib';
import * as RW from './rewards';
import { fail } from './errors';
import type { Ctx, Q } from './index';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;
const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const parse = (s: any, f: any) => { if (s === null || s === undefined) return f; try { return JSON.parse(s); } catch { return f; } };
const usd = (c: number) => `$${(c / 100).toFixed(2)}`;
const USABLE = ['privilege', 'experience'];
const LIVE = `status not in ('declined','reversed','canceled')`;

export const cfgOf = (hh: any): RW.Cfg => ({ ...RW.DEFAULT_CFG, ...parse(hh.reward_cfg, {}) });
export const rewardRow = (r: any) => ({
  id: r.id, type: r.type, name: r.name, descr: r.descr, emoji: r.emoji, img: r.img, cents: r.cents, scope: r.scope,
  elig: parse(r.elig, { k: 'all' }), trig: parse(r.trig, {}), freq: parse(r.freq, { k: 'once' }), start: r.start_date, end: r.end_date || null,
  trackFrom: r.track_from || null, approval: r.approval, status: r.status, goal: parse(r.goal, {}), showOnChore: !!r.show_on_chore, version: r.version,
} as RW.Reward & { descr: string; img: string | null; showOnChore: boolean; version: number });

/** A notification, written at most once (the id says what it is about). */
export const noteStmt = (db: Q, hhId: string, id: string, to: string | null, text: string, link: string | null, kind = 'reward') =>
  db.stmt('insert or ignore into notes (id, household_id, to_id, kind, body, link, created_at) values (?, ?, ?, ?, ?, ?, ?)', id, hhId, to, kind, text, link, now());

/** How much of each money award has been paid: payments are applied to the oldest money first. */
async function paidByAward(db: Q, hhId: string) {
  const rows = await db.all(`select member_id, kind, award_id, cents, at, created_at from reward_ledger where household_id = ? order by at, created_at`, hhId);
  const out = new Map<string, number>(), byMember = new Map<string, any[]>();
  for (const r of rows) { if (!byMember.has(r.member_id)) byMember.set(r.member_id, []); byMember.get(r.member_id)!.push(r); }
  for (const list of byMember.values()) {
    let pool = -list.filter(r => r.kind === 'payment').reduce((t, r) => t + r.cents, 0);
    const net = new Map<string, number>(), order: string[] = [];
    for (const r of list) {
      const key = r.award_id || `line:${r.at}:${r.created_at}`;
      if (r.kind === 'award' || r.kind === 'bonus' || (r.kind === 'adjust' && r.cents > 0)) { if (!net.has(key)) order.push(key); net.set(key, (net.get(key) || 0) + r.cents); }
      if (r.kind === 'reversal' && r.award_id) net.set(r.award_id, (net.get(r.award_id) || 0) + r.cents);
    }
    for (const k of order) { const c = Math.max(0, net.get(k) || 0), p = Math.min(c, Math.max(0, pool)); pool -= p; if (!k.startsWith('line:')) out.set(k, p); }
  }
  return out;
}

// ---------- the engine, applied ----------
/** Bring reward_awards in line with the facts. Idempotent: running it twice changes nothing the second time. */
export async function reconcile(ctx: Ctx, f: RW.Facts): Promise<number> {
  const { db, hh, today } = ctx, cfg = cfgOf(hh);
  const rewards = (await db.all('select * from rewards where household_id = ?', hh.id)).map(rewardRow);
  if (!rewards.length) return 0;
  const awards = await db.all(`select * from reward_awards where household_id = ? and reward_id <> 'manual'`, hh.id);
  const have = new Map(awards.map((a: any) => [`${a.reward_id}|${a.akey}`, a]));
  const paid = await paidByAward(db, hh.id);
  const S: D1PreparedStatement[] = [], members = f.members;
  const hist = (text: string) => JSON.stringify({ at: today, text });
  const notify = cfg.on && cfg.notes;

  for (const r of rewards) {
    const facts = RW.candidates(r, f), factKeys = new Set(facts.map(c => c.akey));
    // 1. New awards the facts support and the gates allow.
    for (const c of RW.payable(r, cfg, facts, members)) {
      const old = have.get(`${r.id}|${c.akey}`);
      const status = r.approval === 'manual' ? 'pending' : 'approved';
      if (old) {
        if (old.status !== 'canceled') continue;
        // A canceled award (chore sent back) comes back when the chore is done again: same row, next cycle.
        const cycle = old.cycle + 1;
        S.push(db.stmt(`update reward_awards set status = ?, recipient = ?, qdate = ?, why = ?, cycle = ?, hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = 'canceled'`,
          status, c.to, c.qdate, c.why, cycle, hist('Chore redone'), old.id));
        if (status === 'approved' && old.type === 'money') S.push(creditStmt(db, hh.id, old.id, cycle, today));
        if (notify) S.push(status === 'pending'
          ? noteStmt(db, hh.id, `rw:${old.id}:needs:${cycle}`, null, `${b('A reward needs you:')} ${esc(memberName(members, c.to))} redid ${b(r.name)}${old.type === 'money' ? ` (${usd(old.cents)})` : ''}.`, 'admin')
          : noteStmt(db, hh.id, `rw:${old.id}:earned:${cycle}`, c.to, `${b('You earned it!')} ${esc(r.name)}${old.type === 'money' ? ` · ${b(usd(old.cents))} added to your balance` : ''}.`, 'rewards'));
        continue;
      }
      const id = uuid();
      const f1 = r.freq.maxEach ?? null, f2 = r.freq.maxTotal ?? null;
      // The limits are checked inside the insert itself, so two requests at once can't both squeeze past them.
      S.push(db.stmt(`insert or ignore into reward_awards (id, household_id, reward_id, reward_version, recipient, akey, qdate, status, type, name, emoji, cents, why, src_occ, hist, created_at)
        select ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, json_array(json(?)), ?
        where (? is null or (select count(*) from reward_awards where reward_id = ? and recipient = ? and ${LIVE}) < ?)
          and (? is null or (select count(*) from reward_awards where reward_id = ? and ${LIVE}) < ?)`,
        id, hh.id, r.id, (r as any).version || 1, c.to, c.akey, c.qdate, status, r.type, r.name, r.emoji, r.cents, c.why, c.occ || null,
        JSON.stringify({ at: today, text: status === 'approved' ? 'Earned and approved automatically' : 'Earned' }), now(),
        f1, r.id, c.to, f1, f2, r.id, f2));
      if (status === 'approved' && r.type === 'money') S.push(creditStmt(db, hh.id, id, 0, today));
      if (notify) {
        if (status === 'pending') S.push(noteIfAward(db, hh.id, `rw:${id}:needs`, id, null, `${b('A reward needs you:')} ${esc(memberName(members, c.to))} · ${b(r.name)}${r.type === 'money' ? ` (${usd(r.cents)})` : ''}. ${esc(c.why)}.`, 'admin'));
        else for (const to of c.to === 'family' ? members.filter(m => m.active).map(m => m.id) : [c.to])
          S.push(noteIfAward(db, hh.id, `rw:${id}:earned:${to}`, id, to, c.to === 'family'
            ? `${b('You did it together!')} The family earned ${b(r.name)}.` : `${b('You earned it!')} ${esc(r.name)}${r.type === 'money' ? ` · ${b(usd(r.cents))} added to your balance` : USABLE.includes(r.type) ? ' is ready to use' : ''}.`, 'rewards'));
      }
    }
    // 2. Awards whose reason is gone (a chore reopened, a week corrected). Never silently take paid money back.
    for (const a of awards.filter((x: any) => x.reward_id === r.id && !factKeys.has(x.akey))) {
      const isChore = a.akey.startsWith('occ:'), p = paid.get(a.id) || 0;
      const why = isChore ? 'The chore was reopened' : 'The reason it was earned changed (a past chore was corrected)';
      if (a.status === 'pending') S.push(setStatus(db, a, isChore ? 'canceled' : 'reversed', hist(isChore ? 'Chore sent back or reopened' : why)));
      else if (a.status === 'approved' && a.type === 'money' && p === 0) {
        S.push(setStatus(db, a, isChore ? 'canceled' : 'reversed', hist(isChore ? 'Chore sent back or reopened' : why)));
        S.push(db.stmt(`insert or ignore into reward_ledger (id, household_id, member_id, cents, kind, award_id, cycle, text, at, created_at)
          select ?, ?, recipient, -cents, 'reversal', id, cycle, ?, ?, ? from reward_awards where id = ? and cents > 0
            and exists (select 1 from reward_ledger where award_id = reward_awards.id and kind = 'award' and cycle = reward_awards.cycle)`,
          uuid(), hh.id, `${a.name} · ${isChore ? 'chore sent back' : 'taken back'}`, today, now(), a.id));
      } else if (a.status === 'approved' && a.type !== 'money' && !a.requested) S.push(setStatus(db, a, isChore ? 'canceled' : 'reversed', hist(why)));
      else if (a.status === 'approved' || a.status === 'fulfilled')
        S.push(db.stmt(`update reward_awards set status = 'review', flag = ?, hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = ?`,
          `${why} after it was ${a.type === 'money' ? 'paid' : 'received'}.`, hist('Flagged for review'), a.id, a.status));
    }
  }
  if (notify) S.push(...await extraNotes(ctx, f));
  return S.length ? db.batch(S) : 0;
}
const memberName = (ms: RW.Member[], id: string) => (id === 'family' ? 'The family' : ms.find(m => m.id === id)?.name || 'Someone');
const setStatus = (db: Q, a: any, status: string, h: string) =>
  db.stmt(`update reward_awards set status = ?, hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = ?`, status, h, a.id, a.status);
const creditStmt = (db: Q, hhId: string, awardId: string, cycle: number, today: string) =>
  db.stmt(`insert or ignore into reward_ledger (id, household_id, member_id, cents, kind, award_id, cycle, text, at, created_at)
    select ?, household_id, recipient, cents, 'award', id, ?, name, ?, ? from reward_awards where id = ? and status = 'approved' and type = 'money' and cents > 0`,
    uuid(), cycle, today, now(), awardId);
const noteIfAward = (db: Q, hhId: string, id: string, awardId: string, to: string | null, text: string, link: string) =>
  db.stmt(`insert or ignore into notes (id, household_id, to_id, kind, body, link, created_at) select ?, ?, ?, 'reward', ?, ?, ? where exists (select 1 from reward_awards where id = ?)`,
    id, hhId, to, text, link, now(), awardId);

/** Budget warnings, badge notes and the Monday recap. Each is keyed, so it is sent once. */
async function extraNotes(ctx: Ctx, f: RW.Facts) {
  const { db, hh, today } = ctx, cfg = cfgOf(hh), S: D1PreparedStatement[] = [];
  const ym = today.slice(0, 7);
  if (cfg.money && cfg.budget > 0) {
    const used = (await db.first(`select coalesce(sum(cents), 0) as c from reward_awards where household_id = ? and type = 'money' and substr(qdate, 1, 7) = ? and ${LIVE}`, hh.id, ym))?.c || 0;
    for (const [pct, text] of [[100, 'is over'], [80, 'is at 80% of']] as const) if (used >= cfg.budget * pct / 100) {
      S.push(noteStmt(db, hh.id, `rw:budget:${ym}:${pct}`, null, `Money rewards this month ${text} your ${b(usd(cfg.budget))} budget (${usd(used)} earned). Earned rewards are still owed.`, 'admin'));
      break;
    }
  }
  for (const m of f.members) for (const [k, d] of Object.entries(f.badges.get(m.id) || {}))
    if (d && d >= L.add(today, -1)) S.push(noteStmt(db, hh.id, `badge:${m.id}:${k}`, m.id, `${b('New badge!')} You earned ${b((f.badgeDefs || RW.DEFAULT_BADGES).find(x => x.k === k)?.name)}.`, 'achievements', 'badge'));
  if (L.dow(today) === 0) {
    const ws = L.add(today, -7);
    const perfect = f.members.filter(m => f.weeks.get(m.id)?.find(w => w.ws === ws)?.out === 'perfect').map(m => m.name);
    const got = await db.first(`select count(*) as n, coalesce(sum(case when type = 'money' then cents end), 0) as c from reward_awards where household_id = ? and qdate between ? and ? and ${LIVE}`, hh.id, ws, L.add(ws, 6));
    const owed = await db.all(`select m.name, sum(l.cents) as c from reward_ledger l join members m on m.id = l.member_id where l.household_id = ? group by l.member_id having c > 0 order by m.sort`, hh.id);
    S.push(noteStmt(db, hh.id, `rw:recap:${ws}`, null, `${b(`Weekly recap, ${L.dayLabel(ws).split(', ')[1]}–${L.dayLabel(L.add(ws, 6)).split(', ')[1]}:`)} ${perfect.length ? `perfect weeks for ${esc(perfect.join(', '))}` : 'no perfect weeks this time'}. ${got?.n || 0} reward${got?.n === 1 ? '' : 's'} earned${got?.c ? ` (${usd(got.c)})` : ''}.${owed.length ? ` Owed now: ${esc(owed.map((o: any) => `${o.name} ${usd(o.c)}`).join(', '))}.` : ''}`, 'admin', 'info'));
  }
  return S;
}

/** Progress toward every active reward, for each person (or the family). */
export function progressAll(rewards: ReturnType<typeof rewardRow>[], f: RW.Facts) {
  const out: Record<string, Record<string, RW.Prog>> = {};
  for (const r of rewards.filter(x => x.status === 'active' && x.trig.k !== 'chore')) {
    out[r.id] = {};
    if (r.scope === 'family') { const p = RW.progress(r, 'family', f); if (p) out[r.id].family = p; }
    else for (const m of f.members.filter(m => RW.eligible(r, m))) { const p = RW.progress(r, m.id, f); if (p) out[r.id][m.id] = p; }
  }
  return out;
}

// ---------- what each screen may see ----------
export async function rewardsState(ctx: Ctx, members: any[], prog: Record<string, any> | null) {
  const { db, hh, me, today } = ctx, cfg = cfgOf(hh), admin = me?.role === 'admin';
  if (!cfg.on && !admin) return { on: false, cfg, list: [], awards: [], money: {}, ledger: [], prog: {} };
  const canMoney = (id: string) => cfg.money && (admin || me?.id === id || (!!me && cfg.peersMoney));
  const rewards = (await db.all('select * from rewards where household_id = ? order by created_at', hh.id)).map(rewardRow);
  const counts = new Map((await db.all(`select reward_id, count(*) as n from reward_awards where household_id = ? and ${LIVE} group by reward_id`, hh.id)).map((r: any) => [r.reward_id, r.n]));
  const list = rewards.filter(r => admin || r.status === 'active').map(r => ({
    id: r.id, type: r.type, name: r.name, desc: r.descr, emoji: r.emoji, img: r.img, cents: r.cents, scope: r.scope, elig: r.elig, trig: r.trig, freq: r.freq,
    start: r.start, end: r.end || '', trackFrom: r.trackFrom ? 'new' : 'existing', approval: r.approval, status: r.status, showOnChore: r.showOnChore,
    goal: r.trig.k === 'goal' ? r.goal : undefined, earned: counts.get(r.id) || 0,
  }));
  // Awards: everything still open, plus the last 120 days of history.
  const rows = await db.all(`select * from reward_awards where household_id = ? and (status in ('pending','approved','review') or qdate >= ?) order by qdate desc, created_at desc limit 400`, hh.id, L.add(today, -120));
  const paid = await paidByAward(db, hh.id);
  const seeAw = (a: any) => admin || a.recipient === 'family' || me?.id === a.recipient || cfg.peersEarned;
  const awards = rows.filter((a: any) => seeAw(a) && (a.type !== 'money' || canMoney(a.recipient))).map((a: any) => ({
    id: a.id, rid: a.reward_id, to: a.recipient, name: a.name, type: a.type, emoji: a.emoji, cents: a.cents, earned: a.qdate, status: a.status, why: a.why,
    occ: a.src_occ, requested: a.requested, planned: a.planned, fulfilled: a.fulfilled, decided: a.decided, decidedBy: a.decided_by, note: a.note, flag: a.flag,
    hist: parse(a.hist, []), paid: paid.get(a.id) || 0,
  }));
  const money: Record<string, any> = {};
  const sums = await db.all(`select member_id, sum(cents) as bal, coalesce(-sum(case when kind = 'payment' then cents end), 0) as paid from reward_ledger where household_id = ? group by member_id`, hh.id);
  const pend = await db.all(`select recipient, sum(cents) as c from reward_awards where household_id = ? and status = 'pending' and type = 'money' group by recipient`, hh.id);
  for (const m of members.filter((m: any) => m.active || sums.some((s: any) => s.member_id === m.id))) {
    if (!canMoney(m.id)) continue;
    const s = sums.find((x: any) => x.member_id === m.id), p = pend.find((x: any) => x.recipient === m.id);
    if (!s && !p && m.role === 'admin') continue;
    money[m.id] = { balance: s?.bal || 0, paid: s?.paid || 0, earned: (s?.bal || 0) + (s?.paid || 0), pending: p?.c || 0 };
  }
  // Recent ledger lines; older months come from /api/ledger when someone asks for them.
  const ledgerFrom = L.add(today.slice(0, 7) + '-01', -62).slice(0, 7) + '-01';
  const ledger = (await db.all(`select * from reward_ledger where household_id = ? and at >= ? order by at desc, created_at desc`, hh.id, ledgerFrom))
    .filter((e: any) => money[e.member_id]).map(ledgerOut);
  let budget: any = null;
  if (admin && cfg.budget > 0) budget = { cents: cfg.budget };
  const progOut: Record<string, any> = {};
  for (const [rid, by] of Object.entries(prog || {})) {
    const r = rewards.find(x => x.id === rid); if (!r) continue;
    progOut[rid] = Object.fromEntries(Object.entries(by as Record<string, any>).filter(([who]) => who === 'family' || admin || me?.id === who || cfg.peersAvail));
  }
  return { on: cfg.on, cfg, list: cfg.on || admin ? list : [], awards, money, ledger, ledgerFrom, prog: progOut, budget };
}
const ledgerOut = (e: any) => ({ id: e.id, to: e.member_id, at: e.at, kind: e.kind, cents: e.cents, text: e.text, by: e.by_id, award: e.award_id });

/** Older money history for one person, one page of months at a time. */
export async function ledgerPage(ctx: Ctx, member: string, before: string) {
  const { db, hh, me } = ctx, cfg = cfgOf(hh), admin = me?.role === 'admin';
  if (!cfg.money || !(admin || me?.id === member || (!!me && cfg.peersMoney))) fail('That money history is private.', 403);
  if (!L.isDate(before)) fail('Bad date.');
  const from = L.add(before.slice(0, 7) + '-01', -62).slice(0, 7) + '-01';
  const rows = await db.all(`select * from reward_ledger where household_id = ? and member_id = ? and at >= ? and at < ? order by at desc, created_at desc`, hh.id, member, from, before);
  const more = await db.first(`select 1 as x from reward_ledger where household_id = ? and member_id = ? and at < ? limit 1`, hh.id, member, from);
  return { ledger: rows.map(ledgerOut), from, more: !!more };
}

// ---------- parent and child actions ----------
const BOOL_KEYS = ['money', 'goods', 'indiv', 'family', 'bonus', 'notes', 'peersAvail', 'peersEarned', 'peersMoney', 'onChores', 'upcoming', 'cashout'];
export async function rewardAction(ctx: Ctx, a: any, members: RW.Member[]): Promise<unknown> {
  const { db, hh, today, me } = ctx, admin = me.role === 'admin', cfg = cfgOf(hh);
  const needAdmin = () => { if (!admin) fail('Only a parent can do that.', 403); };
  const award = async (id: string) => (await db.first('select * from reward_awards where id = ? and household_id = ?', String(id), hh.id)) || fail('That reward is gone. Refresh and try again.', 404);
  const histJ = (text: string) => JSON.stringify({ at: today, text, by: me.id });
  const handled = (id: string) => db.run(`update notes set unread = 0 where household_id = ? and to_id is null and unread = 1 and (id like ? or id = ?)`, hh.id, `rw:${id}:needs%`, `rw:${id}:asked`);
  const log = (text: string) => db.stmt('insert into activity (household_id, who, body, at) values (?, ?, ?, ?)', hh.id, me.id, text, now());
  const nm = (id: string) => memberName(members, id);
  const notify = cfg.on && cfg.notes;
  switch (a.type) {
    // (handled(): once a parent deals with an award, its "A reward needs you" notes are marked read for every parent, so the bell count drops)
    case 'rw_settings': {
      needAdmin();
      const next = { ...cfg };
      if (a.key === 'on') { next.on = !!a.value; if (next.on && !cfg.on) next.since = today; }
      else if (BOOL_KEYS.includes(a.key)) (next as any)[a.key] = !!a.value;
      else if (a.key === 'approval') next.approval = a.value === 'manual' ? 'manual' : 'smart';
      else if (a.key === 'budget') next.budget = Math.max(0, Math.min(10000000, Math.round(Number(a.value) || 0)));
      else fail('Unknown setting.');
      await db.batch([db.stmt('update households set reward_cfg = ?, stats_key = null where id = ?', JSON.stringify(next), hh.id),
        log(a.key === 'on' ? (next.on ? 'turned rewards on' : 'turned rewards off') : 'changed reward settings')]);
      return {};
    }
    case 'rw_save': {
      needAdmin();
      let d: ReturnType<typeof RW.cleanReward>;
      try { d = RW.cleanReward(a.reward || {}, today, members, RW.badgeList(hh.badge_cfg)); } catch (e: any) { return fail(e.message); }
      if (d.trig.k === 'chore' && !(await db.first('select 1 as x from chores where id = ? and household_id = ?', d.trig.chore, hh.id))) fail('Pick a chore.');
      if (a.id) {
        const old = await db.first('select * from rewards where id = ? and household_id = ?', String(a.id), hh.id) || fail('That reward is gone.', 404);
        const earned = (await db.first(`select count(*) as n from reward_awards where reward_id = ?`, old.id))?.n || 0;
        // Once earned, the rule is locked (Duplicate to change it); name, amount, wording, who, dates and approval apply from now on.
        const trig = earned ? old.trig : JSON.stringify(d.trig), scope = earned ? old.scope : d.scope, type = earned ? old.type : d.type;
        const freq = earned ? JSON.stringify({ ...parse(old.freq, {}), maxEach: d.freq.maxEach, maxTotal: d.freq.maxTotal }) : JSON.stringify(d.freq);
        await db.batch([db.stmt(`update rewards set type = ?, name = ?, descr = ?, emoji = ?, cents = ?, scope = ?, elig = ?, trig = ?, freq = ?, start_date = ?, end_date = ?,
          approval = ?, show_on_chore = ?, version = version + 1, updated_at = ? where id = ?`,
          type, d.name, d.descr, d.emoji, type === 'money' ? d.cents : 0, scope, JSON.stringify(d.elig), trig, freq, earned ? old.start_date : d.start, d.end,
          d.approval, d.showOnChore ? 1 : 0, now(), old.id), log(`edited the reward ${b(d.name)}`)]);
        return { id: old.id };
      }
      const id = uuid();
      await db.batch([db.stmt(`insert into rewards (id, household_id, type, name, descr, emoji, cents, scope, elig, trig, freq, start_date, end_date, track_from, approval, show_on_chore, created_at, updated_at)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, id, hh.id, d.type, d.name, d.descr, d.emoji, d.cents, d.scope, JSON.stringify(d.elig), JSON.stringify(d.trig),
        JSON.stringify(d.freq), d.start, d.end, d.trackFrom, d.approval, d.showOnChore ? 1 : 0, now(), now()), log(`added the reward ${b(d.name)}`)]);
      return { id };
    }
    case 'rw_status': {
      needAdmin();
      if (!['active', 'paused', 'archived'].includes(a.status)) fail('Unknown status.');
      if (!(await db.run('update rewards set status = ?, updated_at = ? where id = ? and household_id = ?', a.status, now(), String(a.id), hh.id))) fail('That reward is gone.', 404);
      return {};
    }
    case 'rw_goal': {
      needAdmin();
      const r = await db.first('select * from rewards where id = ? and household_id = ?', String(a.id), hh.id) || fail('That reward is gone.', 404);
      const to = String(a.to || ''), goal = parse(r.goal, {});
      goal[to] = Math.max(0, Math.min(100000, Math.round(Number(a.value) || 0)));
      await db.run('update rewards set goal = ? where id = ?', JSON.stringify(goal), r.id);
      return {};
    }
    case 'rw_decide': {
      needAdmin();
      const x = await award(a.id);
      if (x.recipient === me.id) fail('Another parent needs to approve your own reward.', 403);
      const ok = !!a.approve, note = String(a.note || '').trim().slice(0, 120) || null;
      // The status change goes first and only from 'pending', so two parents tapping at once can't both decide.
      if (!(await db.run(`update reward_awards set status = ?, decided = ?, decided_by = ?, note = coalesce(?, note), hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = 'pending'`,
        ok ? 'approved' : 'declined', today, me.id, note, histJ(ok ? 'Approved' : `Not approved${note ? `: ${note}` : ''}`), x.id))) fail('Someone already decided this one. Refresh to see it.', 409);
      const S: D1PreparedStatement[] = [];
      if (ok && x.type === 'money') S.push(creditStmt(db, hh.id, x.id, x.cycle, today));
      if (notify && x.recipient !== 'family') S.push(noteStmt(db, hh.id, `rw:${x.id}:decided:${x.cycle}`, x.recipient, ok
        ? `${b(me.name)} approved ${b(x.name)}${x.type === 'money' ? ` · ${b(usd(x.cents))} added to your balance` : USABLE.includes(x.type) ? '. It’s ready to use' : ''}.`
        : `${b(me.name)} didn’t approve ${b(x.name)}${note ? `: “${esc(note)}”` : '.'}`, 'rewards'));
      S.push(log(`${ok ? 'approved' : 'declined'} ${b(x.name)} for ${esc(nm(x.recipient))}`));
      await db.batch(S); await handled(x.id);
      return {};
    }
    case 'rw_review': {
      needAdmin(); const x = await award(a.id);
      if (!(await db.run(`update reward_awards set status = ?, hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = 'review'`,
        x.fulfilled ? 'fulfilled' : 'approved', histJ('Reviewed: kept'), x.id))) fail('Already reviewed.', 409);
      await handled(x.id);
      return {};
    }
    case 'rw_pay': {
      needAdmin();
      const to = members.find(m => m.id === a.to) || fail('Unknown family member.', 404);
      const cents = Math.round(Number(a.cents)), at = L.isDate(a.date) ? a.date : today, idem = String(a.idem || '').slice(0, 64) || uuid();
      if (!(cents > 0)) fail('Enter an amount.');
      // One statement: it only writes if the balance covers it, so a payment can't make a balance negative.
      const n = await db.run(`insert or ignore into reward_ledger (id, household_id, member_id, cents, kind, text, by_id, at, idem, created_at)
        select ?, ?, ?, ?, 'payment', ?, ?, ?, ?, ? where (select coalesce(sum(cents), 0) from reward_ledger where household_id = ? and member_id = ?) >= ?`,
        uuid(), hh.id, to.id, -cents, `Payment${a.note ? ` · ${String(a.note).slice(0, 80)}` : ''}`, me.id, at, idem, now(), hh.id, to.id, cents);
      if (!n) {
        if (await db.first('select 1 as x from reward_ledger where idem = ?', idem)) return {}; // the same tap twice: already recorded
        fail('That’s more than is owed. Use a correction instead.', 409);
      }
      await db.batch([log(`recorded a payment of ${usd(cents)} to ${esc(to.name)}`),
        ...(notify ? [noteStmt(db, hh.id, `rw:pay:${idem}`, to.id, `${b(me.name)} paid you ${b(usd(cents))}.`, 'rewards')] : [])]);
      return {};
    }
    case 'rw_adjust': {
      needAdmin();
      const to = members.find(m => m.id === a.to) || fail('Unknown family member.', 404);
      const cents = Math.round(Number(a.cents)), kind = a.kind === 'bonus' ? 'bonus' : 'adjust', note = String(a.note || '').trim().slice(0, 100);
      if (!cents || (kind === 'bonus' && cents < 0)) fail('Enter an amount.');
      if (kind === 'adjust' && !note) fail('Add a reason for the ledger.');
      const idem = String(a.idem || '').slice(0, 64) || uuid();
      const S = [db.stmt(`insert or ignore into reward_ledger (id, household_id, member_id, cents, kind, text, by_id, at, idem, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        uuid(), hh.id, to.id, cents, kind, `${kind === 'bonus' ? 'Bonus' : 'Correction'}${note ? ` · ${note}` : ''}`, me.id, L.isDate(a.date) ? a.date : today, idem, now()),
        log(`${kind === 'bonus' ? 'gave a bonus of' : 'recorded a correction of'} ${usd(cents)} for ${esc(to.name)}`)];
      if (a.award) S.push(db.stmt(`update reward_awards set status = 'reversed', hist = json_insert(hist, '$[#]', json(?)) where id = ? and household_id = ? and status = 'review'`,
        histJ('Taken back with a correction'), String(a.award), hh.id));
      if (notify && kind === 'bonus') S.push(noteStmt(db, hh.id, `rw:bonus:${idem}`, to.id, `${b(me.name)} gave you a bonus of ${b(usd(cents))}${note ? `: ${esc(note)}` : ''}.`, 'rewards'));
      await db.batch(S);
      return {};
    }
    case 'rw_manual': {
      needAdmin();
      const to = a.to === 'family' ? 'family' : (members.find(m => m.id === a.to) || fail('Unknown family member.', 404)).id;
      const type = RW.TYPES.includes(a.rtype) ? a.rtype : fail('Pick a kind of reward.');
      if (type === 'money' && to === 'family') fail('Money rewards go to one person at a time.');
      const cents = type === 'money' ? Math.round(Number(a.cents)) : 0;
      if (type === 'money' && !(cents > 0)) fail('Enter an amount.');
      const name = type === 'money' ? `Bonus from ${me.name}` : String(a.name || '').trim().slice(0, 60) || fail('Say what the reward is.');
      const why = String(a.why || '').trim().slice(0, 140) || `Given by ${me.name}`, idem = String(a.idem || '').slice(0, 64) || uuid(), id = uuid();
      const emoji = ({ money: '💵', experience: '🎉', privilege: '⭐', item: '🎁', custom: '✨' } as any)[type];
      const S = [db.stmt(`insert or ignore into reward_awards (id, household_id, reward_id, recipient, akey, qdate, status, type, name, emoji, cents, why, decided, decided_by, hist, created_at)
        values (?, ?, 'manual', ?, ?, ?, 'approved', ?, ?, ?, ?, ?, ?, ?, json_array(json(?)), ?)`, id, hh.id, to, `manual:${idem}`, today, type, name, emoji, cents, why, today, me.id, histJ('Given'), now())];
      if (type === 'money') S.push(creditStmt(db, hh.id, id, 0, today));
      for (const t of to === 'family' ? members.filter(m => m.active).map(m => m.id) : [to])
        if (notify) S.push(noteIfAward(db, hh.id, `rw:${id}:given:${t}`, id, t, `${b(me.name)} gave ${to === 'family' ? 'the family' : 'you'} ${b(name)}${type === 'money' ? ` (${usd(cents)})` : ''}: ${esc(why)}`, 'rewards'));
      S.push(log(`gave ${b(name)} to ${esc(nm(to))}`));
      await db.batch(S);
      return {};
    }
    case 'rw_request': {
      const x = await award(a.id);
      if (x.recipient !== me.id && !admin) fail(`Only ${nm(x.recipient)} can use this one.`, 403);
      if (x.status !== 'approved' || x.type === 'money') fail('This one isn’t ready to use.');
      const n = await db.run(`update reward_awards set requested = ?, hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = 'approved' and requested is null`, today, histJ('Asked to use it'), x.id);
      if (n && notify) await noteStmt(db, hh.id, `rw:${x.id}:asked`, null, `${b('A reward needs you:')} ${esc(nm(x.recipient))} wants to use ${b(x.name)}.`, 'admin').run();
      return {};
    }
    case 'rw_fulfill': case 'rw_plan': {
      needAdmin(); const x = await award(a.id);
      if (!L.isDate(a.date)) fail('Pick a date.');
      if (x.type === 'money') fail('Money is paid from the Money tab.');
      const note = String(a.note || '').trim().slice(0, 120) || null, ful = a.type === 'rw_fulfill';
      const n = await db.run(ful
        ? `update reward_awards set status = 'fulfilled', fulfilled = ?, requested = null, note = coalesce(?, note), hist = json_insert(hist, '$[#]', json(?)) where id = ? and status in ('approved','review')`
        : `update reward_awards set planned = ?, note = coalesce(?, note), hist = json_insert(hist, '$[#]', json(?)) where id = ? and status = 'approved'`,
        a.date, note, histJ(ful ? (USABLE.includes(x.type) ? 'Used' : 'Received') : `Planned for ${L.dayLabel(a.date)}`), x.id);
      if (!n) fail('This one has changed. Refresh and try again.', 409);
      await handled(x.id);
      if (!ful && notify) for (const t of x.recipient === 'family' ? members.filter(m => m.active).map(m => m.id) : [x.recipient])
        await noteStmt(db, hh.id, `rw:${x.id}:plan:${a.date}:${t}`, t, `${b(x.name)} is planned for ${b(L.dayLabel(a.date))}.`, 'rewards').run();
      return {};
    }
  }
  return undefined;
}
