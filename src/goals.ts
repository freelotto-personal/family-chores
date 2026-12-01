// Goals: storage, actions, what each person may see, and the facts goal achievements count.
// Kept apart from chores on purpose: goals are never late or missed, never traded, and never touch chore streaks or workload.
import * as L from './lib';
import { fail } from './errors';
import type { Ctx, Q } from './index';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;
const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const parse = (s: any, f: any) => { if (s === null || s === undefined) return f; try { return JSON.parse(s); } catch { return f; } };

export const KINDS = ['read', 'music', 'sport', 'learn', 'art', 'move', 'other'];
const UNITS = ['min', 'session', 'page'], FUNITS = ['min', 'session', 'page', 'chapter', 'step'];
const LADDER: Record<string, number[]> = { min: [100, 250, 500, 1000, 2500, 5000, 10000], session: [10, 25, 50, 100, 250, 500], page: [100, 250, 500, 1000, 2500, 5000] };
const plural = (w: string) => /(s|sh|ch|x|z)$/.test(w) ? w + 'es' : w + 's';
const unitWord = (u: string, n: number, sname = '') => u === 'session' && sname ? (n === 1 ? sname : plural(sname)) : u === 'min' ? (n === 1 ? 'minute' : 'minutes') : u === 'page' ? (n === 1 ? 'page' : 'pages') : u === 'step' ? (n === 1 ? 'step' : 'steps') : u === 'chapter' ? (n === 1 ? 'chapter' : 'chapters') : (n === 1 ? 'session' : 'sessions');
const dayLabel = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const amt = (u: string, n: number, sname = '') => `${n.toLocaleString('en-US')} ${unitWord(u, n, sname)}`;

export type Goal = { id: string; who: string; kind: string; name: string; emoji: string; unit: string; target: number; smin: number; ask: string; why: string;
  status: string; start: string; ended: string | null; until: string | null; pauses: { from: string; to: string }[]; by: string | null;
  mode: string; due: string | null; steps: { t: string; d: string | null; lid?: string }[]; done: string | null; sname: string };
export type Step = Goal['steps'][number];
export type Log = { id: string; gid: string; date: string; amt: number; note: string; by: string | null; at: string; react: string | null; rby: string | null };
const goalRow = (r: any): Goal => ({ id: r.id, who: r.who, kind: r.kind, name: r.name, emoji: r.emoji, unit: r.unit, target: r.target, smin: r.smin, ask: r.ask, why: r.why,
  status: r.status, start: r.start_date, ended: r.ended, until: r.until, pauses: parse(r.pauses, []), by: r.by_id,
  mode: r.mode === 'finish' ? 'finish' : 'week', due: r.due || null, steps: parse(r.steps, []), done: r.done || null, sname: r.sname || '' });
const logRow = (r: any): Log => ({ id: r.id, gid: r.goal_id, date: r.date, amt: r.amt, note: r.note, by: r.by_id, at: r.at, react: r.react || null, rby: r.react_by || null });

export async function loadAll(db: Q, hhId: string) {
  const [g, l] = await Promise.all([db.all('select * from goals where household_id = ?', hhId), db.all('select * from goal_logs where household_id = ? order by date, at', hhId)]);
  return { goals: g.map(goalRow), logs: l.map(logRow) };
}

/** What a viewer may see: parents see everyone's goals; a kid sees their own, plus their parents' goals (parents lead by example);
 *  a locked screen sees none. */
export function forViewer(all: { goals: Goal[]; logs: Log[] }, me: any, parentIds: Set<string> = new Set()) {
  if (!me) return { goals: [], glogs: [] };
  const goals = all.goals.filter(g => g.status !== 'removed' && (me.role === 'admin' || g.who === me.id || (parentIds.has(g.who) && g.status !== 'pending')));
  const ids = new Set(goals.map(g => g.id));
  return { goals: goals.map(g => ({ ...g, created: g.start })), glogs: all.logs.filter(l => ids.has(l.gid)) };
}

// ---------- week facts (shared by notifications and goal achievements) ----------
const weekSum = (logs: Log[], gid: string, ws: string) => { const we = L.add(ws, 6); let t = 0; for (const l of logs) if (l.gid === gid && l.date >= ws && l.date <= we) t += l.amt; return t; };
const pausedIn = (g: Goal, ws: string) => g.pauses.some(p => p.from <= p.to && p.from <= L.add(ws, 6) && p.to >= ws);
/** Each week a goal was met (week's Monday), skipping paused weeks; the current week counts once it's met. */
export function weeksMet(g: Goal, logs: Log[], today: string) {
  if (g.mode === 'finish') return [];
  const out: { ws: string; met: boolean; paused: boolean }[] = [], last = g.ended ? L.monday(g.ended) : L.monday(today);
  for (let ws = L.monday(g.start); ws <= last; ws = L.add(ws, 7)) out.push({ ws, met: weekSum(logs, g.id, ws) >= g.target, paused: pausedIn(g, ws) });
  return out;
}
/** Best run of weeks in a row, and the Sunday (or today, for this week) each run length was first reached. */
export function streakFacts(g: Goal, logs: Log[], today: string) {
  const reached: Record<number, string> = {}; let run = 0, best = 0; const cws = L.monday(today);
  for (const w of weeksMet(g, logs, today)) {
    if (w.paused) continue;
    if (w.met) { run++; best = Math.max(best, run); if (!reached[run]) reached[run] = w.ws === cws ? today : L.add(w.ws, 6); }
    else if (w.ws < cws) run = 0;
  }
  return { best, reached };
}
/** The facts goal achievements count for one person: dated amounts by kind+unit, weeks any goal was met, and goal streak dates. */
export function personFacts(memberId: string, all: { goals: Goal[]; logs: Log[] }, today: string) {
  const goals = all.goals.filter(g => g.who === memberId && ['active', 'paused', 'ended'].includes(g.status));
  const ids = new Map(goals.map(g => [g.id, g]));
  const logs = all.logs.filter(l => ids.has(l.gid)).map(l => ({ date: l.date, amt: l.amt, kind: ids.get(l.gid)!.kind, unit: ids.get(l.gid)!.unit }));
  const met = new Map<string, string>(); // week Monday -> date it counts as met
  const strk: Record<number, string> = {}; let best = 0;
  for (const g of goals) {
    for (const w of weeksMet(g, all.logs, today)) if (w.met && !w.paused) { const d = w.ws === L.monday(today) ? today : L.add(w.ws, 6); if (!met.has(w.ws) || met.get(w.ws)! > d) met.set(w.ws, d); }
    const s = streakFacts(g, all.logs, today); best = Math.max(best, s.best);
    for (const [n, d] of Object.entries(s.reached)) if (!strk[+n] || strk[+n] > d) strk[+n] = d;
  }
  // finish goals: the days they were finished, and those finished on or before their date
  const fin = goals.filter(g => g.mode === 'finish' && g.done).map(g => g.done!).sort();
  const fint = goals.filter(g => g.mode === 'finish' && g.done && (!g.due || g.done <= g.due)).map(g => g.done!).sort();
  return { has: goals.map(g => ({ kind: g.kind, unit: g.unit, mode: g.mode })), logs, weeks: [...met.values()].sort(), best, strk, weekSet: new Set(met.keys()), fin, fint };
}
export type PersonFacts = ReturnType<typeof personFacts>;
/** Weeks when every kid who has a goal met one of theirs (needs at least two kids). */
export function famSameWeeks(kidFacts: PersonFacts[]) {
  const withGoals = kidFacts.filter(f => f.has.some(h => h.mode !== 'finish')); if (withGoals.length < 2) return 0;
  return [...withGoals[0].weekSet].filter(w => withGoals.every(f => f.weekSet.has(w))).length;
}

// ---------- actions ----------
function clean(d: any, adminView: boolean, mode: string, today: string, oldDue?: string | null) {
  const name = String(d?.name || '').trim().slice(0, 40); if (!name) fail('Give the goal a name.');
  const emoji = String(d?.emoji || '🌱').trim(); if (!emoji || emoji.length > 16 || /[<>&"'\\\sA-Za-z0-9]/.test(emoji)) fail('Pick an emoji.');
  const fin = mode === 'finish';
  const unit = (fin ? FUNITS : UNITS).includes(d?.unit) ? d.unit : fin ? 'step' : 'min';
  let steps: string[] = [], target: number, due: string | null = null;
  if (fin) {
    if (!L.isDate(d?.due) || (d.due < today && d.due !== oldDue)) fail('Pick a finish date (today or later).');
    due = d.due;
  }
  if (unit === 'step') {
    steps = (Array.isArray(d?.steps) ? d.steps : []).map((x: any) => String(typeof x === 'string' ? x : x?.t || '').trim().slice(0, 60)).filter(Boolean).slice(0, 12);
    if (!steps.length) fail('Add at least one step.');
    target = steps.length;
  } else {
    target = Math.round(Number(d?.target));
    if (!(target >= 1 && target <= (fin ? 100000 : 10000))) fail(fin ? 'Enter how much it takes to finish.' : 'Enter a weekly amount.');
  }
  const smin = unit === 'session' ? Math.max(0, Math.min(300, Math.round(Number(d?.smin) || 0))) : 0;
  const sname = unit === 'session' ? String(d?.sname || '').toLowerCase().replace(/[^a-z ]/g, '').trim().slice(0, 16).replace(/^sessions?$/, '') : '';
  return { sname, name, emoji, unit, target, smin, mode: fin ? 'finish' : 'week', due, steps, kind: KINDS.includes(d?.kind) ? d.kind : 'other', ask: String(d?.ask || '').trim().slice(0, 60), why: adminView ? '' : String(d?.why || '').trim().slice(0, 140) };
}
/** How a goal reads in a note: "2 hours a week" or "by Dec 20". */
const goalTerms = (v: { mode: string; unit: string; target: number; due: string | null; sname: string }) => v.mode === 'finish' ? `by ${dayLabel(v.due!)}` : `${amt(v.unit, v.target, v.sname)} a week`;
/** Keep checked steps checked when a parent edits the list (matched by their words). */
function mergeSteps(old: Step[], texts: string[]) { const pool = old.slice(); return texts.map(t => { const i = pool.findIndex(x => x.t.toLowerCase() === t.toLowerCase()); if (i < 0) return { t, d: null }; const [x] = pool.splice(i, 1); return { ...x, t }; }); }

export async function goalAction(ctx: Ctx, a: any, logAct: (t: string) => Promise<unknown>): Promise<unknown> {
  const { db, hh, today, me } = ctx, admin = me.role === 'admin';
  if (!hh.rules.goals) fail('Goals are turned off for this family.', 403);
  const needAdmin = () => { if (!admin) fail('Only a parent can do that.', 403); };
  const goal = async (id: unknown) => { const r = await db.first('select * from goals where id = ? and household_id = ?', String(id), hh.id); if (!r) fail('That goal is gone. Refresh and try again.', 404); return goalRow(r); };
  const nameOf = async (id: string) => (await db.first('select name from members where id = ?', id))?.name || 'Someone';
  const note = (id: string, to: string | null, kind: string, text: string, link: string | null) =>
    db.stmt('insert or ignore into notes (id, household_id, to_id, kind, body, link, created_at) values (?, ?, ?, ?, ?, ?, ?)', id, hh.id, to, kind, text, link, now());
  /** A finish goal reached its total or its last step: celebrate it and move it to Past goals. */
  const finishStmts = async (g: Goal) => {
    const kid = await nameOf(g.who), late = g.due && today > g.due;
    return [db.stmt(`update goals set status = 'ended', ended = ?, done = ? where id = ? and done is null`, today, today, g.id),
      note(`goal:${g.id}:done`, g.who, 'goal', `🏁 You finished ${b(g.name)}! ${late ? 'You stuck with it. That’s what counts.' : 'Right on time.'}`, `goal:${g.id}`),
      note(`goal:${g.id}:done:p`, null, 'goal', `🏁 ${b(kid)} finished ${b(g.name)}${g.due ? (late ? ` (finish date was ${dayLabel(g.due)})` : ' on time') : ''}!`, `goal:${g.id}`)];
  };
  const totalOf = async (gid: string) => (await db.first('select coalesce(sum(amt), 0) as t from goal_logs where goal_id = ?', gid))?.t || 0;
  const ideaHandled = (gid: string) => db.stmt(`update notes set unread = 0 where household_id = ? and to_id is null and id = ?`, hh.id, `goal:${gid}:idea`);

  switch (a.type) {
    case 'goal_save': {
      const d = a.goal || {};
      if (d.id) { // change a goal (parents), or approve a kid's idea with changes
        needAdmin(); const g = await goal(d.id); if (g.status === 'removed' || g.status === 'ended') fail('That goal has ended.');
        const v = clean(d, admin, g.mode, today, g.due), approve = g.status === 'pending';
        if (g.mode === 'finish' && g.unit !== v.unit && (await totalOf(g.id)) > 0) fail('This goal already has progress, so it keeps counting the same way.');
        const steps = v.unit === 'step' ? mergeSteps(g.steps, v.steps) : [];
        const gone = g.steps.filter(x => x.lid && !steps.some(y => y.lid === x.lid)).map(x => x.lid!);
        await db.batch([db.stmt(`update goals set name = ?, emoji = ?, unit = ?, target = ?, smin = ?, ask = ?, due = ?, steps = ?, sname = ?, kind = coalesce(?, kind)${approve ? `, status = 'active', start_date = ?` : ', start_date = start_date'} where id = ?`,
          v.name, v.emoji, v.unit, v.target, v.smin, v.ask, v.due, JSON.stringify(steps), v.sname, KINDS.includes(d.kind) ? d.kind : null, ...(approve ? [today] : []), g.id),
          ...gone.map(id => db.stmt('delete from goal_logs where id = ?', id)),
          ...(approve ? [ideaHandled(g.id), note(`goal:${g.id}:yes`, g.who, 'goal', `${b(me.name)} said yes to your goal ${b(v.name)} (with a few changes). Let’s go!`, `goal:${g.id}`)] : [])]);
        // a smaller total (or fewer steps) can finish it
        if (!approve && g.status === 'active' && g.mode === 'finish') {
          const g2 = await goal(g.id), have = g2.unit === 'step' ? g2.steps.filter(x => x.d).length : await totalOf(g.id);
          if (have >= g2.target) await db.batch(await finishStmts(g2));
        }
        await logAct(approve ? `approved ${b(v.name)} for ${esc(await nameOf(g.who))}` : `changed the goal ${b(v.name)}`);
        return { id: g.id };
      }
      const v = clean(d, admin, d.mode === 'finish' ? 'finish' : 'week', today);
      const who = String(d.who || me.id);
      if (!admin && who !== me.id) fail('You can only suggest goals for yourself.', 403);
      const m = await db.first('select id, name, active from members where id = ? and household_id = ?', who, hh.id); if (!m || !m.active) fail('Unknown family member.', 404);
      const id = uuid(), status = admin ? 'active' : 'pending';
      await db.batch([db.stmt(`insert into goals (id, household_id, who, kind, name, emoji, unit, target, smin, ask, why, status, start_date, by_id, created_at, mode, due, steps, sname) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, hh.id, who, v.kind, v.name, v.emoji, v.unit, v.target, v.smin, v.ask, v.why, status, today, me.id, now(), v.mode, v.due, JSON.stringify(v.steps.map(t => ({ t, d: null }))), v.sname),
        admin ? note(`goal:${id}:added`, who, 'goal', `${b(me.name)} added a goal for you: ${b(v.name)}, ${goalTerms(v)}.`, `goal:${id}`)
          : note(`goal:${id}:idea`, null, 'goalidea', `${b(me.name)} suggested a goal: ${b(v.name)}${v.why ? ` · “${esc(v.why)}”` : ''}`, `goal:${id}`)]);
      await logAct(admin ? `added the goal ${b(v.name)} for ${esc(m.name)}` : `suggested the goal ${b(v.name)}`);
      return { id };
    }
    case 'goal_decide': {
      needAdmin(); const g = await goal(a.gid); if (g.status !== 'pending') fail('Someone already answered this one.', 409);
      const ok = !!a.ok;
      await db.batch([db.stmt(`update goals set status = ?, start_date = ? where id = ? and status = 'pending'`, ok ? 'active' : 'removed', today, g.id), ideaHandled(g.id),
        note(`goal:${g.id}:${ok ? 'yes' : 'talk'}`, g.who, 'goal', ok ? `${b(me.name)} said yes to your goal ${b(g.name)}! 🎉` : `${b(me.name)} wants to talk about your goal idea ${b(g.name)} first.`, ok ? `goal:${g.id}` : null)]);
      await logAct(`${ok ? 'said yes to' : 'wants to talk about'} ${b(g.name)} for ${esc(await nameOf(g.who))}`);
      return {};
    }
    case 'goal_pause': {
      needAdmin(); const g = await goal(a.gid);
      if (a.until) {
        if (g.status !== 'active') fail('Only an active goal can be paused.');
        const until = L.isDate(a.until) && a.until > today ? a.until : L.add(today, 90);
        await db.batch([db.stmt(`update goals set status = 'paused', until = ?, pauses = ? where id = ?`, until, JSON.stringify([...g.pauses, { from: today, to: until }]), g.id),
          note(`goal:${g.id}:pause:${today}`, g.who, 'goal', `${b(g.name)} is paused for now. Your streak is safe.`, `goal:${g.id}`)]);
      } else {
        if (g.status !== 'paused') fail('That goal isn’t paused.');
        // the last pause ends yesterday; a pause resumed the same day it started is dropped
        const p = g.pauses.slice(); if (p.length) { const last = { ...p[p.length - 1], to: L.add(today, -1) }; if (last.to < last.from) p.pop(); else p[p.length - 1] = last; }
        await db.batch([db.stmt(`update goals set status = 'active', until = null, pauses = ? where id = ?`, JSON.stringify(p), g.id),
          note(`goal:${g.id}:resume:${today}`, g.who, 'goal', `${b(g.name)} is back on. Welcome back!`, `goal:${g.id}`)]);
      }
      return {};
    }
    case 'goal_remove': {
      needAdmin(); const g = await goal(a.gid); if (g.status === 'ended') return {};
      // made by mistake (nothing logged): delete it outright, along with its notifications
      if (!(await db.first('select 1 from goal_logs where goal_id = ? limit 1', g.id))) {
        await db.batch([db.stmt('delete from goals where id = ?', g.id), db.stmt(`delete from notes where household_id = ? and (id like ? or link = ?)`, hh.id, `goal:${g.id}:%`, `goal:${g.id}`)]);
        await logAct(`deleted the goal ${b(g.name)} for ${esc(await nameOf(g.who))} (nothing was logged)`);
        return { deleted: true };
      }
      await db.run(`update goals set status = 'ended', ended = ? where id = ?`, today, g.id);
      await logAct(`ended the goal ${b(g.name)} for ${esc(await nameOf(g.who))} (its history is kept)`);
      return {};
    }
    case 'goal_log': {
      const g = await goal(a.gid);
      if (g.who !== me.id && !admin) fail('Only they or a parent can log this.', 403);
      if (g.status !== 'active') fail(g.status === 'paused' ? 'This goal is paused.' : 'This goal isn’t active.');
      if (g.unit === 'step') fail('Check off a step instead.');
      const n = Math.round(Number(a.amt)); if (!(n >= 1 && n <= (g.mode === 'finish' ? 5000 : 1000))) fail('Enter how many.');
      const date = L.isDate(a.date) && a.date <= today && a.date >= L.add(today, -7) ? a.date : today;
      const logs = (await db.all('select * from goal_logs where goal_id = ?', g.id)).map(logRow);
      const total0 = logs.reduce((t, l) => t + l.amt, 0), ws = L.monday(today), week0 = weekSum(logs, g.id, ws);
      const add: Log = { id: uuid(), gid: g.id, date, amt: n, note: String(a.note || '').trim().slice(0, 140), by: me.id, at: now(), react: null, rby: null };
      const S = [db.stmt('insert into goal_logs (id, household_id, goal_id, date, amt, note, by_id, at) values (?, ?, ?, ?, ?, ?, ?, ?)', add.id, hh.id, g.id, add.date, add.amt, add.note, add.by, add.at)];
      const kid = await nameOf(g.who), total1 = total0 + n, week1 = date >= ws ? week0 + n : week0;
      if (g.mode === 'finish') { // no weekly target or ladder: it's done when the total is reached
        if (add.note && me.id === g.who) S.push(note(`goal:${add.id}:note`, null, 'goalnote', `${b(kid)} on ${esc(g.name)}: “${esc(add.note)}”`, `goal:${g.id}`));
        if (total1 >= g.target) S.push(...await finishStmts(g));
        await db.batch(S);
        return { id: add.id, finished: total1 >= g.target };
      }
      // goal met this week (once a week), and a new total milestone
      if (week0 < g.target && week1 >= g.target) S.push(note(`goal:${g.id}:met:${ws}`, g.who, 'goal', `🎉 You met your ${b(g.name)} goal this week!`, `goal:${g.id}`),
        note(`goal:${g.id}:met:${ws}:p`, null, 'goal', `${b(kid)} met their ${b(g.name)} goal this week (${week1.toLocaleString('en-US')} of ${g.target.toLocaleString('en-US')}).`, `goal:${g.id}`));
      const hit = (LADDER[g.unit] || []).filter(x => total0 < x && total1 >= x).at(-1);
      if (hit) S.push(note(`goal:${g.id}:mile:${hit}`, g.who, 'goal', `🏅 New milestone: ${b(amt(g.unit, hit, g.sname))} of ${esc(g.name.toLowerCase())}!`, `goal:${g.id}`),
        note(`goal:${g.id}:mile:${hit}:p`, null, 'goal', `🏅 ${b(kid)} reached ${b(amt(g.unit, hit, g.sname))} of ${esc(g.name.toLowerCase())}.`, `goal:${g.id}`));
      if (add.note && me.id === g.who) S.push(note(`goal:${add.id}:note`, null, 'goalnote', `${b(kid)} on ${esc(g.name)}: “${esc(add.note)}”`, `goal:${g.id}`));
      await db.batch(S);
      return { id: add.id };
    }
    case 'goal_unlog': {
      const l = await db.first('select l.*, g.who from goal_logs l join goals g on g.id = l.goal_id where l.id = ? and l.household_id = ?', String(a.id), hh.id);
      if (!l) fail('That entry is gone.', 404);
      if (!admin && !(l.who === me.id && l.by_id === me.id)) fail('Only a parent can remove someone else’s entry.', 403);
      if (!admin && l.date < L.add(today, -7)) fail('That entry is too old to remove.');
      await db.run('delete from goal_logs where id = ?', l.id);
      const g = await goal(l.goal_id);
      if (g.steps.some(x => x.lid === l.id)) await db.run('update goals set steps = ? where id = ?', JSON.stringify(g.steps.map(x => x.lid === l.id ? { t: x.t } : x)), g.id);
      return {};
    }
    case 'goal_step': { // check (or uncheck) one step of a finish goal
      const g = await goal(a.gid);
      if (g.who !== me.id && !admin) fail('Only they or a parent can check this off.', 403);
      if (g.status !== 'active') fail(g.status === 'paused' ? 'This goal is paused.' : 'This goal isn’t active.');
      const i = Math.round(Number(a.i)), st = g.steps[i]; if (!st) fail('That step is gone. Refresh and try again.', 404);
      const steps = g.steps.map(x => ({ ...x })), S: D1PreparedStatement[] = [];
      if (a.on) {
        if (st.d) return {};
        const lid = uuid(); steps[i] = { t: st.t, d: today, lid };
        S.push(db.stmt('insert into goal_logs (id, household_id, goal_id, date, amt, note, by_id, at) values (?, ?, ?, ?, ?, ?, ?, ?)', lid, hh.id, g.id, today, 1, `✓ ${st.t}`, me.id, now()));
      } else {
        if (!st.d) return {};
        steps[i] = { t: st.t, d: null }; if (st.lid) S.push(db.stmt('delete from goal_logs where id = ?', st.lid));
      }
      S.push(db.stmt('update goals set steps = ? where id = ?', JSON.stringify(steps), g.id));
      const finished = steps.every(x => x.d);
      if (finished) S.push(...await finishStmts(g));
      await db.batch(S);
      return { finished };
    }
    case 'goal_react': { // a parent cheers a kid's entry, and anyone can cheer a parent's; the owner hears about it once
      const l = await db.first('select l.*, g.who, g.name, m.role as owner_role from goal_logs l join goals g on g.id = l.goal_id join members m on m.id = g.who where l.id = ? and l.household_id = ?', String(a.id), hh.id);
      if (!l) fail('That entry is gone.', 404);
      if (l.who === me.id) fail('Cheer someone else’s entry.');
      if (!admin && l.owner_role !== 'admin') fail('Only a parent can do that.', 403);
      const e = a.emoji ? String(a.emoji) : null; if (e && !['❤️', '🎉', '👏', '🔥', '⭐'].includes(e)) fail('Pick a reaction.');
      const S = [db.stmt('update goal_logs set react = ?, react_by = ? where id = ?', e, e ? me.id : null, l.id)];
      if (e && l.who !== me.id) S.push(note(`goal:${l.id}:react`, l.who, 'goal', `${b(me.name)} ${e} ${l.note ? `your note on ${b(l.name)}: “${esc(l.note)}”` : `your ${b(l.name)} entry`}`, `goal:${l.goal_id}`));
      await db.batch(S);
      return {};
    }
    case 'goal_reopen': { // finished by mistake: back to active (the kid within a week, or a parent)
      const g = await goal(a.gid); if (g.mode !== 'finish' || !g.done) fail('That goal isn’t finished.');
      if (!admin && !(g.who === me.id && g.done! >= L.add(today, -7))) fail('Ask a parent to reopen it.', 403);
      await db.run(`update goals set status = 'active', ended = null, done = null where id = ?`, g.id);
      await logAct(`reopened ${b(g.name)}`);
      return {};
    }
  }
  return fail('Unknown action.');
}
