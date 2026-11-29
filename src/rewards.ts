// Reward engine. Pure functions only: given the reward definitions and the household's chore records,
// work out which awards should exist and how far everyone is toward each reward.
// The Worker (index.ts) reconciles that list with the reward_awards table. See REWARDS.md.
import * as L from './lib';

export type Cfg = {
  on: boolean; since: string | null; money: boolean; goods: boolean; indiv: boolean; family: boolean; bonus: boolean; notes: boolean;
  peersAvail: boolean; peersEarned: boolean; peersMoney: boolean; onChores: boolean; upcoming: boolean; approval: 'smart' | 'manual'; budget: number;
};
export const DEFAULT_CFG: Cfg = {
  on: false, since: null, money: true, goods: true, indiv: true, family: true, bonus: true, notes: true,
  peersAvail: true, peersEarned: true, peersMoney: false, onChores: true, upcoming: true, approval: 'smart', budget: 0,
};
export const TYPES = ['money', 'experience', 'privilege', 'item', 'custom'] as const;
export type Trig = { k: string; n?: number; pct?: number; chore?: string; occ?: string; badge?: string; count?: 'all' | 'req' | 'vol' | 'ontime'; label?: string };
export type Freq = { k: 'once' | 'every' | 'period' | 'each'; maxEach?: number | null; maxTotal?: number | null };
export type Reward = {
  id: string; type: string; name: string; emoji: string; cents: number; scope: 'individual' | 'family';
  elig: { k: 'all' | 'children' | 'some'; ids?: string[] }; trig: Trig; freq: Freq; start: string; end: string | null; trackFrom: string | null;
  approval: 'auto' | 'manual'; status: string; goal: Record<string, number>;
};
export type Member = { id: string; name: string; role: string; active: boolean };
export type Occ = L.StatOcc & { id: string; cid: string };
export type Candidate = { rid: string; to: string; akey: string; qdate: string; why: string; occ?: string };

// Triggers allowed for each scope, and frequencies allowed for each trigger (the editor offers the same).
export const TRIGS: Record<string, string[]> = {
  individual: ['streak', 'perfect_total', 'week', 'month', 'badge', 'chore', 'count', 'goal'],
  family: ['fam_streak', 'fam_total', 'count', 'goal'],
};
export const FREQS: Record<string, string[]> = {
  streak: ['once', 'every'], perfect_total: ['once', 'every'], fam_streak: ['once', 'every'], fam_total: ['once', 'every'],
  count: ['once', 'every'], goal: ['once', 'every'], week: ['period'], month: ['period'], badge: ['once'], chore: ['each', 'once'],
};

// ---------- badges (moved here from the browser so the server can reward them; thresholds unchanged) ----------
export const BADGES = [
  { k: 'first', name: 'First chore', ic: 'check', stat: 'total', n: 1 },
  { k: 'c25', name: '25 chores', ic: 'check', stat: 'total', n: 25 },
  { k: 'c50', name: '50 chores', ic: 'check', stat: 'total', n: 50 },
  { k: 'c100', name: '100 chores', ic: 'star', stat: 'total', n: 100 },
  { k: 'c250', name: '250 chores', ic: 'star', stat: 'total', n: 250 },
  { k: 'c500', name: '500 chores', ic: 'trophy', stat: 'total', n: 500 },
  { k: 'pw', name: 'First perfect week', ic: 'star', stat: 'perfect', n: 1 },
  { k: 's4', name: '4-week streak', ic: 'flame', stat: 'best', n: 4 },
  { k: 's8', name: '8-week streak', ic: 'flame', stat: 'best', n: 8 },
  { k: 's12', name: '12-week streak', ic: 'flame', stat: 'best', n: 12 },
  { k: 'pm', name: 'Perfect month', ic: 'cal', stat: 'months', n: 1 },
  { k: 'team', name: 'Team player', ic: 'hand', d: 'Trades or bonus chores', stat: 'team', n: 5 },
  { k: 'early', name: 'Early bird', ic: 'sun', d: 'Done a day early', stat: 'early', n: 10 },
] as const;

// ---------- week and month facts, using the same rules as streaks ----------
export type Week = { ws: string; out: L.Outcome; elig: number; ontime: number };
const sunday = (ws: string) => L.add(ws, 6);
const monthEnd = (ym: string) => L.add(L.add(ym + '-01', 32).slice(0, 7) + '-01', -1);

/** Every finished week (before this one) for one member, oldest first. */
export function weeksOf(occs: L.StatOcc[], today: string, supersedeMiss: boolean): Week[] {
  const cws = L.monday(today), by = new Map<string, L.StatOcc[]>();
  for (const o of occs) { const w = L.monday(o.orig); if (w < cws) { if (!by.has(w)) by.set(w, []); by.get(w)!.push(o); } }
  return [...by.keys()].sort().map(ws => {
    const list = by.get(ws)!;
    const elig = list.filter(o => !o.vol && o.status !== 'excused' && o.status !== 'canceled' && !(o.status === 'superseded' && !supersedeMiss));
    return { ws, out: L.weekOutcome(list, ws, today, supersedeMiss), elig: elig.length, ontime: elig.filter(o => o.status === 'done' && o.on_time).length };
  });
}
/** Family weeks: nobody missed and at least one person perfect (same rule as the family streak). */
export function familyWeeks(per: Map<string, Week[]>): Week[] {
  const all = new Set<string>();
  for (const ws of per.values()) for (const w of ws) all.add(w.ws);
  return [...all].sort().map(ws => {
    const outs = [...per.values()].map(list => list.find(w => w.ws === ws)?.out || 'none');
    const out: L.Outcome = outs.includes('missed') ? 'missed' : outs.includes('pending') ? 'pending' : outs.includes('perfect') ? 'perfect' : 'none';
    return { ws, out, elig: 0, ontime: 0 };
  });
}
/** Streak runs: each unbroken run of perfect weeks, with the Sunday each run reached k weeks. */
function runs(weeks: Week[], from: string | null) {
  const out: { start: string; hits: string[] }[] = []; let cur: { start: string; hits: string[] } | null = null;
  for (const w of weeks) {
    if (from && w.ws < L.monday(from)) continue;
    if (w.out === 'perfect') { if (!cur) { cur = { start: w.ws, hits: [] }; out.push(cur); } cur.hits.push(sunday(w.ws)); }
    else if (w.out === 'missed') cur = null; // 'none' and 'pending' weeks neither add nor break
  }
  return out;
}
const weekPct = (w: Week) => (w.elig ? Math.floor((w.ontime / w.elig) * 100) : 0);
function monthsOf(weeks: Week[], today: string) {
  const by = new Map<string, Week[]>();
  for (const w of weeks) { const k = w.ws.slice(0, 7); if (!by.has(k)) by.set(k, []); by.get(k)!.push(w); }
  return [...by.entries()].filter(([k, ws]) => monthEnd(k) < today && !ws.some(w => w.out === 'pending'))
    .map(([k, ws]) => {
      const perfect = ws.some(w => w.out === 'perfect') && ws.every(w => w.out === 'perfect' || w.out === 'none');
      const elig = ws.reduce((t, w) => t + w.elig, 0), ontime = ws.reduce((t, w) => t + w.ontime, 0);
      return { ym: k, end: monthEnd(k), perfect, pct: elig ? Math.floor((ontime / elig) * 100) : 0, weeks: ws.length, perfectWeeks: ws.filter(w => w.out === 'perfect').length };
    }).sort((a, b) => (a.ym < b.ym ? -1 : 1));
}
const doneOf = (occs: L.StatOcc[], kind: Trig['count'] = 'all') => occs
  .filter(o => o.status === 'done' && o.done_date && (kind === 'all' || (kind === 'req' && !o.vol) || (kind === 'vol' && o.vol) || (kind === 'ontime' && o.on_time)))
  .map(o => o.done_date!).sort();

/** The day each badge was earned (or null), so a badge reward is dated, not guessed. */
export function badgeDates(occs: L.StatOcc[], weeks: Week[], today: string, trades: number): Record<string, string | null> {
  const done = doneOf(occs), early = occs.filter(o => o.status === 'done' && o.done_date && o.done_date < o.due).map(o => o.done_date!).sort();
  const vol = doneOf(occs, 'vol'), perfect = weeks.filter(w => w.out === 'perfect').map(w => sunday(w.ws));
  const bestHit = (n: number) => { for (const r of runs(weeks, null)) if (r.hits.length >= n) return r.hits[n - 1]; return null; };
  const months = monthsOf(weeks, today).filter(m => m.perfect).map(m => m.end);
  const nth = (list: string[], n: number) => list[n - 1] || null;
  const out: Record<string, string | null> = {};
  for (const b of BADGES) {
    out[b.k] = b.stat === 'total' ? nth(done, b.n) : b.stat === 'perfect' ? nth(perfect, b.n) : b.stat === 'best' ? bestHit(b.n)
      : b.stat === 'months' ? nth(months, b.n) : b.stat === 'early' ? nth(early, b.n)
      : /* team: bonus chores plus trades (trades carry no date, so they count as today) */ (vol.length >= b.n ? vol[b.n - 1] : vol.length + trades >= b.n ? today : null);
  }
  return out;
}

// ---------- who can earn ----------
export function eligible(r: Reward, m: Member) {
  if (!m.active) return false;
  const e = r.elig || { k: 'all' };
  return e.k === 'all' || (e.k === 'children' && m.role !== 'admin') || (e.k === 'some' && (e.ids || []).includes(m.id));
}
/** Settings that let a reward create new awards right now (the facts are checked separately). */
export function kindOn(r: Reward, c: Cfg) {
  return (r.type === 'money' ? c.money : c.goods) && (r.scope === 'family' ? c.family : c.indiv) && (r.trig.k !== 'chore' || c.bonus);
}

// ---------- candidates: every award the facts support ----------
export type Facts = {
  today: string; members: Member[]; occs: Map<string, Occ[]>; weeks: Map<string, Week[]>; fam: Week[];
  badges: Map<string, Record<string, string | null>>;
};
const md = (s: string) => `${L.dayLabel(s).split(', ')[1]}`;
const ord = (n: number) => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

/** All awards one reward's facts support, for each possible recipient. No gates: dates, status and settings are applied by the caller. */
export function candidates(r: Reward, f: Facts): Candidate[] {
  const out: Candidate[] = [], t = r.trig, n = Math.max(1, Number(t.n) || 1), every = r.freq.k === 'every';
  const from = r.trackFrom;
  const milestones = (to: string, hits: string[], key: string, what: (k: number) => string) => {
    // hits = the date of the 1st, 2nd, 3rd… qualifying thing. 'once' pays at n; 'every' at n, 2n, 3n…
    for (let k = n; k <= hits.length; k += n) { out.push({ rid: r.id, to, akey: `${to}|${key}${k}`, qdate: hits[k - 1], why: what(k) }); if (!every) break; }
  };
  const people = r.scope === 'family' ? [] : f.members;
  switch (t.k) {
    case 'streak':
      for (const m of people) for (const run of runs(f.weeks.get(m.id) || [], from)) {
        for (let k = n; k <= run.hits.length; k += n) {
          out.push({ rid: r.id, to: m.id, akey: `${m.id}|run:${run.start}|w${k}`, qdate: run.hits[k - 1], why: `${k} perfect weeks in a row, ${md(run.start)} to ${md(run.hits[k - 1])}` });
          if (!every) break;
        }
        if (!every && out.some(c => c.to === m.id)) break; // 'once' = only the first time ever
      }
      break;
    case 'fam_streak':
      for (const run of runs(f.fam, from)) {
        for (let k = n; k <= run.hits.length; k += n) {
          out.push({ rid: r.id, to: 'family', akey: `family|run:${run.start}|w${k}`, qdate: run.hits[k - 1], why: `${k} perfect family weeks in a row, ${md(run.start)} to ${md(run.hits[k - 1])}` });
          if (!every) break;
        }
        if (!every && out.length) break;
      }
      break;
    case 'perfect_total':
      for (const m of people) milestones(m.id, (f.weeks.get(m.id) || []).filter(w => w.out === 'perfect' && (!from || w.ws >= L.monday(from))).map(w => sunday(w.ws)), 'pw:', k => `${k} perfect weeks in total`);
      break;
    case 'fam_total':
      milestones('family', f.fam.filter(w => w.out === 'perfect' && (!from || w.ws >= L.monday(from))).map(w => sunday(w.ws)), 'pw:', k => `${k} perfect family weeks in total`);
      break;
    case 'week': {
      const need = Math.min(100, Math.max(1, t.pct || 100));
      for (const m of people) for (const w of f.weeks.get(m.id) || []) {
        if (w.out === 'pending' || w.out === 'none' || !w.elig) continue;
        if (need === 100 ? w.out === 'perfect' : weekPct(w) >= need)
          out.push({ rid: r.id, to: m.id, akey: `${m.id}|wk:${w.ws}`, qdate: sunday(w.ws), why: `${w.out === 'perfect' ? 'Perfect week' : `${weekPct(w)}% on time`}, week of ${md(w.ws)}` });
      }
      break;
    }
    case 'month': {
      const need = Math.min(100, Math.max(1, t.pct || 100));
      for (const m of people) for (const mo of monthsOf(f.weeks.get(m.id) || [], f.today)) {
        if (need === 100 ? mo.perfect : mo.pct >= need)
          out.push({ rid: r.id, to: m.id, akey: `${m.id}|mo:${mo.ym}`, qdate: mo.end, why: `${need === 100 ? 'Perfect month' : `${mo.pct}% on time`}: ${L.dayLabel(mo.ym + '-01').split(', ')[1].split(' ')[0]} ${mo.ym.slice(0, 4)}` });
      }
      break;
    }
    case 'badge':
      for (const m of people) { const d = f.badges.get(m.id)?.[t.badge || ''];
        if (d) out.push({ rid: r.id, to: m.id, akey: `${m.id}|badge:${t.badge}`, qdate: d, why: `Earned the ${BADGES.find(b => b.k === t.badge)?.name || ''} badge` }); }
      break;
    case 'count': {
      const kind = t.count || 'all';
      if (r.scope === 'family') {
        const all = f.members.flatMap(m => doneOf((f.occs.get(m.id) || []).filter(o => !from || (o.done_date || '') >= from), kind)).sort();
        milestones('family', all, 'n:', k => `${k.toLocaleString()} chores done together`);
      } else for (const m of people) milestones(m.id, doneOf((f.occs.get(m.id) || []).filter(o => !from || (o.done_date || '') >= from), kind), 'n:', k => `${k.toLocaleString()} chores done`);
      break;
    }
    case 'chore':
      for (const m of people) for (const o of f.occs.get(m.id) || []) {
        if (o.cid !== t.chore || (t.occ && o.id !== t.occ) || o.status !== 'done' || !o.done_date) continue;
        out.push({ rid: r.id, to: m.id, akey: `occ:${o.id}`, qdate: o.done_date, why: `Finished ${r.name} on ${L.dayLabel(o.done_date)}`, occ: o.id });
      }
      if (r.freq.k === 'once') { out.sort((a, b) => (a.qdate < b.qdate ? -1 : 1)); out.splice(1); }
      break;
    case 'goal':
      for (const to of r.scope === 'family' ? ['family'] : people.map(m => m.id)) {
        const v = Number(r.goal?.[to]) || 0;
        for (let k = n; k <= v; k += n) { out.push({ rid: r.id, to, akey: `${to}|goal:${k}`, qdate: f.today, why: `${t.label || 'Goal'}: ${k} of ${k}` }); if (!every) break; }
      }
      break;
  }
  return out;
}

/** Candidates that may become new awards now: the reward is active and allowed, the person is eligible, and the day is inside its window. */
export function payable(r: Reward, c: Cfg, list: Candidate[], members: Member[]) {
  if (!c.on || r.status !== 'active' || !kindOn(r, c)) return [];
  const from = [r.start, c.since].filter(Boolean).sort().pop()!;
  return list.filter(x => x.qdate >= from && (!r.end || x.qdate <= r.end)
    && (x.to === 'family' || eligible(r, members.find(m => m.id === x.to) || ({ active: false } as Member))));
}

// ---------- progress toward each reward, for the screens ----------
export type Prog = { v: number; n: number; label: string; hint?: string; weeks?: string[] };
const hintLeft = (left: number, what: string) => (left <= 0 ? 'Earned' : left === 1 ? `One more ${what}!` : `${left} more ${what}s`);
export function progress(r: Reward, to: string, f: Facts): Prog | null {
  const t = r.trig, n = Math.max(1, Number(t.n) || 1), every = r.freq.k === 'every', from = r.trackFrom;
  const occs = to === 'family' ? f.members.flatMap(m => f.occs.get(m.id) || []) : f.occs.get(to) || [];
  const weeks = to === 'family' ? f.fam : f.weeks.get(to) || [];
  const cur = (list: number) => (every ? list % n : Math.min(list, n));
  switch (t.k) {
    case 'streak': case 'fam_streak': {
      const rs = runs(weeks, from), last = rs[rs.length - 1];
      // the latest run is still alive if no week after its last perfect one was missed ('none'/'pending' keep it going)
      const alive = last && weeks.slice(weeks.findIndex(w => sunday(w.ws) === last.hits[last.hits.length - 1]) + 1).every(w => w.out !== 'missed') ? last.hits.length : 0;
      const v = cur(alive);
      return { v, n, weeks: [...Array(v)].map(() => 'perfect').concat('track'), label: `${v} of ${n} weeks`, hint: hintLeft(n - v, t.k === 'fam_streak' ? 'perfect family week' : 'perfect week') };
    }
    case 'perfect_total': case 'fam_total': {
      const all = weeks.filter(w => w.out === 'perfect' && (!from || w.ws >= L.monday(from))).length, v = cur(all);
      return { v, n, label: `${v} of ${n} perfect ${t.k === 'fam_total' ? 'family ' : ''}weeks`, hint: n - v <= 3 && n - v > 0 ? 'Almost there!' : 'Every perfect week counts. A missed one never erases progress.' };
    }
    case 'week': {
      const ws = L.monday(f.today);
      const list = occs.filter(o => L.monday(o.orig) === ws && !o.vol && o.status !== 'excused' && o.status !== 'canceled');
      const d = list.filter(o => o.status === 'done' && o.on_time).length;
      return { v: d, n: list.length || 1, label: `${d} of ${list.length} chores this week`, hint: list.length && d === list.length ? 'Perfect so far!' : 'Finish them all by Sunday' };
    }
    case 'month': {
      const ym = f.today.slice(0, 7), ws = weeks.filter(w => w.ws.slice(0, 7) === ym);
      let mondays = 0; for (let d = ym + '-01'; d <= monthEnd(ym); d = L.add(d, 1)) if (L.dow(d) === 0) mondays++;
      const p = ws.filter(w => w.out === 'perfect').length, total = Math.max(p, mondays);
      return { v: p, n: total, label: `${p} of ${total} weeks perfect this month`, hint: 'Counted after the month ends' };
    }
    case 'badge': {
      const b = BADGES.find(x => x.k === t.badge); if (!b) return null;
      const date = f.badges.get(to)?.[b.k];
      if (b.stat === 'total') { const v = Math.min(doneOf(occs).length, b.n); return { v, n: b.n, label: `${v} of ${b.n} chores`, hint: date ? 'Earned' : `${b.n - v} to go` }; }
      return { v: date ? 1 : 0, n: 1, label: date ? 'Badge earned' : `Earn the ${b.name} badge` };
    }
    case 'count': { const all = doneOf(occs.filter(o => !from || (o.done_date || '') >= from), t.count || 'all').length, v = cur(all);
      return { v, n, label: `${v.toLocaleString()} of ${n.toLocaleString()} chores${to === 'family' ? ' together' : ''}` }; }
    case 'goal': { const all = Number(r.goal?.[to]) || 0, v = cur(all); return { v, n, label: `${v} of ${n}`, hint: t.label || '' }; }
  }
  return null;
}

// ---------- validation of what a parent saves ----------
export function cleanReward(d: any, today: string, members: Member[]): Omit<Reward, 'id' | 'status' | 'goal'> & { descr: string; showOnChore: boolean } {
  const type = TYPES.includes(d.type) ? d.type : null; if (!type) throw new Error('Pick a kind of reward');
  const scope = d.scope === 'family' ? 'family' : 'individual';
  if (type === 'money' && scope === 'family') throw new Error('Money rewards go to one person at a time');
  const name = String(d.name || '').trim().slice(0, 60); if (!name) throw new Error('Give the reward a name');
  const cents = type === 'money' ? Math.round(Number(d.cents)) : 0;
  if (type === 'money' && !(cents > 0 && cents <= 1000000)) throw new Error('Enter an amount');
  const k = String(d.trig?.k || ''); if (!TRIGS[scope].includes(k)) throw new Error('Pick what earns it');
  const trig: Trig = { k };
  const n = Math.round(Number(d.trig?.n));
  if (['streak', 'fam_streak', 'perfect_total', 'fam_total', 'count', 'goal'].includes(k)) { if (!(n >= 1 && n <= 100000)) throw new Error('Enter how many'); trig.n = n; }
  if (k === 'week' || k === 'month') trig.pct = [100, 95, 90, 80].includes(Number(d.trig?.pct)) ? Number(d.trig.pct) : 100;
  if (k === 'badge') { if (!BADGES.some(b => b.k === d.trig?.badge)) throw new Error('Pick a badge'); trig.badge = d.trig.badge; }
  if (k === 'count') trig.count = ['all', 'req', 'vol', 'ontime'].includes(d.trig?.count) ? d.trig.count : 'all';
  if (k === 'chore') { if (!d.trig?.chore) throw new Error('Pick a chore'); trig.chore = String(d.trig.chore); if (d.trig.occ) trig.occ = String(d.trig.occ); }
  if (k === 'goal') trig.label = String(d.trig?.label || '').trim().slice(0, 80);
  const fk = FREQS[k].includes(d.freq?.k) ? d.freq.k : FREQS[k][0];
  const lim = (v: unknown) => { const x = Math.round(Number(v)); return x >= 1 && x <= 10000 ? x : null; };
  const freq: Freq = { k: fk, maxEach: scope === 'family' ? null : lim(d.freq?.maxEach), maxTotal: lim(d.freq?.maxTotal) };
  const ids = members.filter(m => (d.elig?.ids || []).includes(m.id)).map(m => m.id);
  const elig = scope === 'family' ? { k: 'all' as const } : d.elig?.k === 'some' ? { k: 'some' as const, ids } : d.elig?.k === 'all' ? { k: 'all' as const } : { k: 'children' as const };
  if (elig.k === 'some' && !ids.length) throw new Error('Pick at least one person');
  // A new reward never starts in the past: rewards are earned from now on, unless "count existing progress" is chosen.
  const start = L.isDate(d.start) && d.start > today ? d.start : today, end = L.isDate(d.end) ? d.end : null;
  if (end && end < start) throw new Error('The end date is before the start');
  const trackFrom = d.trackFrom === 'existing' ? null : start;
  return { type, name, descr: String(d.desc || '').trim().slice(0, 140), emoji: String(d.emoji || '').trim().slice(0, 8), cents, scope, elig, trig, freq,
    start, end, trackFrom, approval: d.approval === 'manual' ? 'manual' : 'auto', showOnChore: d.showOnChore !== false };
}
