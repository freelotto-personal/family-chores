// Pure, dependency-free logic shared by the Worker and the tests: dates, recurrence, streaks.
// Dates are 'YYYY-MM-DD' strings in the household's local calendar. Weeks start on Monday.

export const D = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const S = (d: Date) => d.toISOString().slice(0, 10);
export const add = (s: string, n: number) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return S(d); };
export const dow = (s: string) => (D(s).getUTCDay() + 6) % 7; // Mon=0 … Sun=6
export const monday = (s: string) => add(s, -dow(s));
export const diff = (a: string, b: string) => Math.round((D(a).getTime() - D(b).getTime()) / 864e5);
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && S(D(s)) === s;
const DS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayLabel = (s: string) => `${DS[dow(s)]}, ${MS[D(s).getUTCMonth()]} ${D(s).getUTCDate()}`;
export const dayShort = (s: string) => DS[dow(s)];

/** Today's date in a timezone (handles daylight saving through Intl). */
export function localDate(tz: string, now = new Date()): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const g = (t: string) => p.find(x => x.type === t)!.value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}

export type Rule =
  | { k: 'daily' }
  | { k: 'weekly'; d: number[] }
  | { k: 'biweekly'; d: number[]; anchor: string }
  | { k: 'monthly'; day: number }
  | { k: 'monthly'; nth: number; weekday: number } // e.g. first Saturday: nth 1, weekday 5; last = -1
  | { k: 'once'; date: string };

/** Validates and normalises a rule from the client. Throws a readable message. */
export function cleanRule(r: any, start: string): Rule {
  const days = (d: any) => {
    if (!Array.isArray(d) || !d.length) throw new Error('Pick at least one day');
    const out = [...new Set(d.map(Number))].filter(n => Number.isInteger(n) && n >= 0 && n <= 6).sort();
    if (!out.length) throw new Error('Pick at least one day');
    return out;
  };
  switch (r?.k) {
    case 'daily': return { k: 'daily' };
    case 'weekly': return { k: 'weekly', d: days(r.d) };
    case 'biweekly': return { k: 'biweekly', d: days(r.d), anchor: isDate(r.anchor) ? monday(r.anchor) : monday(start) };
    case 'monthly': {
      if (r.weekday !== undefined && r.weekday !== null) {
        const nth = Number(r.nth), wd = Number(r.weekday);
        if (![1, 2, 3, 4, -1].includes(nth) || !Number.isInteger(wd) || wd < 0 || wd > 6) throw new Error('Pick which weekday of the month');
        return { k: 'monthly', nth, weekday: wd };
      }
      const day = Number(r.day); if (!Number.isInteger(day) || day < 1 || day > 31) throw new Error('Pick a day of the month from 1 to 31'); return { k: 'monthly', day }; }
    case 'once': if (!isDate(r.date)) throw new Error('Pick a date'); return { k: 'once', date: r.date };
  }
  throw new Error('Choose how often it repeats');
}

export function matches(rule: Rule, date: string): boolean {
  const i = dow(date);
  switch (rule.k) {
    case 'daily': return true;
    case 'weekly': return rule.d.includes(i);
    case 'biweekly': {
      const weeks = Math.floor(diff(monday(date), monday(rule.anchor)) / 7);
      return rule.d.includes(i) && ((weeks % 2) + 2) % 2 === 0;
    }
    case 'monthly': {
      const d = D(date);
      if ('weekday' in rule) {
        if (i !== rule.weekday) return false;
        const dom = d.getUTCDate(), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
        return rule.nth === -1 ? dom + 7 > last : Math.ceil(dom / 7) === rule.nth;
      }
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      return d.getUTCDate() === Math.min((rule as { day: number }).day, last); // the 31st falls on the last day of shorter months
    }
    case 'once': return rule.date === date;
  }
}

/** Every date in [from, to] on which the rule produces an occurrence. */
export function datesFor(rule: Rule, from: string, to: string): string[] {
  const out: string[] = [];
  if (from > to) return out;
  if (rule.k === 'once') return rule.date >= from && rule.date <= to ? [rule.date] : out;
  for (let d = from; d <= to; d = add(d, 1)) if (matches(rule, d)) out.push(d);
  return out;
}

// ---------- streaks ----------
export type StatOcc = { who: string; orig: string; due: string; status: string; on_time: boolean | null; vol: boolean; done_date: string | null; min: number; returned?: boolean; cat?: string | null; name?: string | null; cname?: string | null };

/** A chore a parent sent back can be redone on time until the end of its original week (Sunday). */
export const redoBy = (orig: string) => add(monday(orig), 6);
/** The last day an open chore still counts as on time. */
export const onTimeUntil = (o: { orig: string; due: string; returned?: unknown }) => (o.returned ? redoBy(o.orig) : o.due);
export type Outcome = 'perfect' | 'missed' | 'none' | 'pending' | 'track';

/**
 * Outcome of one member's week. An occurrence belongs to the week of its ORIGINAL date,
 * so a legitimate move later in the same week can never help or hurt a streak.
 */
export function weekOutcome(list: StatOcc[], ws: string, today: string, supersedeMiss = true): Outcome {
  const eligible = list.filter(o => !o.vol && o.status !== 'excused' && o.status !== 'canceled' && !(o.status === 'superseded' && !supersedeMiss));
  if (!eligible.length) return 'none';
  const failed = eligible.some(o => (o.status === 'open' && onTimeUntil(o) < today) || (o.status === 'done' && !o.on_time) || o.status === 'superseded');
  if (failed) return 'missed';
  if (ws >= monday(today)) return 'track';
  return eligible.every(o => o.status === 'done') ? 'perfect' : 'pending';
}

export type MemberStats = { streak: number; best: number; perfect: number; total: number; ontime: number; hours: number; months: number; team: number; early: number };

function streakOver(outcomes: Outcome[]) {
  let run = 0, best = 0, perfect = 0;
  for (const o of outcomes) {
    if (o === 'perfect') { run++; perfect++; best = Math.max(best, run); }
    else if (o === 'missed') run = 0; // 'none' and 'pending' weeks neither add nor break
  }
  return { streak: run, best, perfect };
}

export function memberStats(occs: StatOcc[], today: string, opts: { supersedeMiss?: boolean; trades?: number } = {}): MemberStats {
  const cws = monday(today);
  const byWeek = new Map<string, StatOcc[]>();
  for (const o of occs) { const w = monday(o.orig); if (!byWeek.has(w)) byWeek.set(w, []); byWeek.get(w)!.push(o); }
  const weeks = [...byWeek.keys()].filter(w => w < cws).sort();
  const outs = weeks.map(w => weekOutcome(byWeek.get(w)!, w, today, opts.supersedeMiss ?? true));
  const s = streakOver(outs);
  // perfect calendar months (by each week's Monday), only months that have fully ended
  const months = new Map<string, Outcome[]>();
  weeks.forEach((w, i) => { const k = w.slice(0, 7); if (!months.has(k)) months.set(k, []); months.get(k)!.push(outs[i]); });
  let perfectMonths = 0;
  for (const [k, list] of months) {
    const lastDay = add(add(k + '-01', 32).slice(0, 7) + '-01', -1);
    if (lastDay >= today) continue;
    if (list.some(o => o === 'perfect') && list.every(o => o === 'perfect' || o === 'none')) perfectMonths++;
  }
  const done = occs.filter(o => o.status === 'done');
  const reqDone = done.filter(o => !o.vol);
  return {
    ...s,
    total: done.length,
    ontime: reqDone.length ? Math.round(reqDone.filter(o => o.on_time).length / reqDone.length * 100) : 100,
    hours: Math.round(done.reduce((t, o) => t + (o.min || 0), 0) / 60),
    months: perfectMonths,
    team: (opts.trades || 0) + done.filter(o => o.vol).length,
    early: done.filter(o => o.done_date && o.done_date < o.due).length,
  };
}

/** Family perfect week: nobody missed and at least one person had a perfect week. */
export function familyStats(byMember: Map<string, StatOcc[]>, today: string, supersedeMiss = true) {
  const cws = monday(today);
  const weeks = new Set<string>();
  for (const list of byMember.values()) for (const o of list) if (monday(o.orig) < cws) weeks.add(monday(o.orig));
  const outs: Outcome[] = [...weeks].sort().map(w => {
    const per = [...byMember.values()].map(list => weekOutcome(list.filter(o => monday(o.orig) === w), w, today, supersedeMiss));
    if (per.includes('missed')) return 'missed';
    if (per.includes('pending')) return 'pending';
    return per.includes('perfect') ? 'perfect' : 'none';
  });
  return streakOver(outs);
}
