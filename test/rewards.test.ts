import { describe, it, expect } from 'vitest';
import * as L from '../src/lib';
import * as RW from '../src/rewards';

// Build one member's chores from a pattern, one letter per week starting Monday 2026-08-03:
// P = perfect week, M = missed (done late), N = nothing due, X = all excused.
const START = '2026-08-03';
function occsFrom(who: string, pattern: string, cid = 'c1'): RW.Occ[] {
  const out: RW.Occ[] = [];
  [...pattern].forEach((ch, i) => {
    const d = L.add(START, i * 7 + 2); // Wednesdays
    if (ch === 'N') return;
    out.push({ id: `${who}-${i}`, cid, who, orig: d, due: d, status: ch === 'X' ? 'excused' : 'done', on_time: ch === 'P', vol: false, done_date: ch === 'X' ? null : ch === 'P' ? d : L.add(d, 1), min: 10 });
  });
  return out;
}
const kid: RW.Member = { id: 'v', name: 'Vivi', role: 'member', active: true };
const kid2: RW.Member = { id: 'e', name: 'Ella', role: 'member', active: true };
const dad: RW.Member = { id: 'd', name: 'Dad', role: 'admin', active: true };
function facts(map: Record<string, string>, today: string, extra: Record<string, RW.Occ[]> = {}): RW.Facts {
  const members = [kid, kid2, dad].filter(m => map[m.id] !== undefined);
  const occs = new Map<string, RW.Occ[]>(), weeks = new Map<string, RW.Week[]>(), badges = new Map<string, Record<string, string | null>>();
  for (const m of members) {
    const o = [...occsFrom(m.id, map[m.id]), ...(extra[m.id] || [])];
    occs.set(m.id, o); const w = RW.weeksOf(o, today, true); weeks.set(m.id, w); badges.set(m.id, RW.badgeDates(o, w, today, 0));
  }
  return { today, members, occs, weeks, fam: RW.familyWeeks(weeks), badges };
}
const reward = (p: Partial<RW.Reward>): RW.Reward => ({ id: 'r', type: 'money', name: 'R', emoji: '', cents: 500, scope: 'individual', elig: { k: 'children' },
  trig: { k: 'streak', n: 4 }, freq: { k: 'every' }, start: '2026-01-01', end: null, trackFrom: null, approval: 'auto', status: 'active', goal: {}, ...p });
const cfg = { ...RW.DEFAULT_CFG, on: true };
const today = (weeks: number) => L.add(START, weeks * 7); // the Monday after `weeks` finished weeks

describe('streak rewards', () => {
  it('every 4 weeks pays at 4, 8 and 12 of one run, never in between', () => {
    const c = RW.candidates(reward({}), facts({ v: 'PPPPPPPPPPPP' }, today(12)));
    expect(c.map(x => x.akey)).toEqual(['v|run:2026-08-03|w4', 'v|run:2026-08-03|w8', 'v|run:2026-08-03|w12']);
    expect(c[0].qdate).toBe('2026-08-30'); // the Sunday the 4th week ended
  });
  it('a missed week starts a new run, which counts from 1 again', () => {
    const c = RW.candidates(reward({}), facts({ v: 'PPPPPMPPPP' }, today(10)));
    expect(c.map(x => x.akey)).toEqual(['v|run:2026-08-03|w4', 'v|run:2026-09-14|w4']);
  });
  it('weeks with nothing due neither add to nor break a run', () => {
    expect(RW.candidates(reward({}), facts({ v: 'PPNPP' }, today(5))).map(x => x.akey)).toEqual(['v|run:2026-08-03|w4']);
    expect(RW.candidates(reward({}), facts({ v: 'PPXPP' }, today(5))).length).toBe(1);
  });
  it('one-time pays only the first time ever', () => {
    expect(RW.candidates(reward({ freq: { k: 'once' } }), facts({ v: 'PPPPPPPPMPPPP' }, today(13))).length).toBe(1);
  });
  it('the current week is never judged early', () => {
    // 3 finished perfect weeks; the 4th is this week and still in progress
    expect(RW.candidates(reward({}), facts({ v: 'PPPP' }, L.add(START, 3 * 7 + 6))).length).toBe(0);
  });
  it('progress shows the live run', () => {
    const p = RW.progress(reward({}), 'v', facts({ v: 'PPPPPP' }, today(6)))!;
    expect(p).toMatchObject({ v: 2, n: 4, label: '2 of 4 weeks' });
    expect(RW.progress(reward({}), 'v', facts({ v: 'PPPM' }, today(4)))!.v).toBe(0);
  });
});

describe('existing progress and activation', () => {
  it('by default nothing before the start date is paid', () => {
    const r = reward({ start: '2026-09-01', trackFrom: '2026-09-01' }); // created mid-streak
    const f = facts({ v: 'PPPPPPPP' }, today(8));
    const pay = RW.payable(r, cfg, RW.candidates(r, f), f.members);
    expect(pay.map(x => x.akey)).toEqual(['v|run:2026-08-31|w4']); // counting restarted on Sep 1's week
  });
  it('"count existing progress" counts the whole streak, but milestones already passed are not paid', () => {
    const r = reward({ start: '2026-09-07', trackFrom: null, trig: { k: 'streak', n: 8 }, freq: { k: 'once' } });
    const f = facts({ v: 'PPPPPPPP' }, today(8)); // already 6 weeks in on Sep 7, reaches 8 on Sep 27
    expect(RW.payable(r, cfg, RW.candidates(r, f), f.members).map(x => x.qdate)).toEqual(['2026-09-27']);
  });
  it('milestones reached while rewards were off are skipped', () => {
    const r = reward({});
    const f = facts({ v: 'PPPPPPPP' }, today(8));
    expect(RW.payable(r, { ...cfg, since: '2026-09-10' }, RW.candidates(r, f), f.members).map(x => x.akey)).toEqual(['v|run:2026-08-03|w8']);
  });
  it('paused, archived, ended or turned-off rewards create nothing new', () => {
    const f = facts({ v: 'PPPP' }, today(4));
    for (const r of [reward({ status: 'paused' }), reward({ status: 'archived' }), reward({ end: '2026-08-20' })])
      expect(RW.payable(r, cfg, RW.candidates(r, f), f.members)).toEqual([]);
    expect(RW.payable(reward({}), { ...cfg, money: false }, RW.candidates(reward({}), f), f.members)).toEqual([]);
    expect(RW.payable(reward({}), { ...cfg, on: false }, RW.candidates(reward({}), f), f.members)).toEqual([]);
  });
  it('eligibility: children only, or chosen people', () => {
    const f = facts({ v: 'PPPP', e: 'PPPP', d: 'PPPP' }, today(4));
    expect(RW.payable(reward({}), cfg, RW.candidates(reward({}), f), f.members).map(x => x.to).sort()).toEqual(['e', 'v']);
    const some = reward({ elig: { k: 'some', ids: ['e'] } });
    expect(RW.payable(some, cfg, RW.candidates(some, f), f.members).map(x => x.to)).toEqual(['e']);
  });
});

describe('cumulative and family rewards', () => {
  it('perfect weeks in total are not erased by a missed week', () => {
    const r = reward({ trig: { k: 'perfect_total', n: 5 }, freq: { k: 'once' } });
    expect(RW.candidates(r, facts({ v: 'PPMPPMP' }, today(7))).map(x => x.qdate)).toEqual([L.add(START, 6 * 7 + 6)]);
  });
  it('a family reward is awarded once for everyone, not once per person', () => {
    const r = reward({ type: 'experience', cents: 0, scope: 'family', trig: { k: 'fam_streak', n: 2 }, freq: { k: 'every' } });
    const c = RW.candidates(r, facts({ v: 'PPPP', e: 'PNPP' }, today(4)));
    expect(c.map(x => x.to)).toEqual(['family', 'family']);
    expect(c.map(x => x.akey)).toEqual(['family|run:2026-08-03|w2', 'family|run:2026-08-03|w4']);
  });
  it('one person missing breaks the family week', () => {
    const r = reward({ type: 'experience', cents: 0, scope: 'family', trig: { k: 'fam_total', n: 3 }, freq: { k: 'once' } });
    expect(RW.candidates(r, facts({ v: 'PPPP', e: 'PMPM' }, today(4))).length).toBe(0);
    expect(RW.candidates(r, facts({ v: 'PPPP', e: 'PMPP' }, today(4))).length).toBe(1);
  });
});

describe('weekly, monthly, badge, chore, count and goal rewards', () => {
  it('weekly: perfect, or a percentage threshold', () => {
    const extra = { v: [{ id: 'x', cid: 'c2', who: 'v', orig: '2026-08-04', due: '2026-08-04', status: 'done', on_time: true, vol: false, done_date: '2026-08-04', min: 5 } as RW.Occ] };
    // week 1: 1 late of 2 = 50%; week 2: perfect
    expect(RW.candidates(reward({ trig: { k: 'week' }, freq: { k: 'period' } }), facts({ v: 'MP' }, today(2), extra)).map(x => x.akey)).toEqual(['v|wk:2026-08-10']);
    expect(RW.candidates(reward({ trig: { k: 'week', pct: 80 }, freq: { k: 'period' } }), facts({ v: 'MP' }, today(2), extra)).length).toBe(1);
  });
  it('monthly: a perfect month only once it has ended', () => {
    const r = reward({ trig: { k: 'month' }, freq: { k: 'period' } });
    expect(RW.candidates(r, facts({ v: 'PPPPP' }, '2026-08-31')).length).toBe(0); // August not over
    expect(RW.candidates(r, facts({ v: 'PPPPP' }, '2026-09-07')).map(x => x.akey)).toEqual(['v|mo:2026-08']);
  });
  it('badge: dated the day the badge was earned', () => {
    const r = reward({ trig: { k: 'badge', badge: 'pw' }, freq: { k: 'once' } });
    expect(RW.candidates(r, facts({ v: 'MP' }, today(2))).map(x => x.qdate)).toEqual(['2026-08-16']);
  });
  it('chore: once per finished to-do, keyed to the to-do so a trade or redo cannot duplicate it', () => {
    const r = reward({ trig: { k: 'chore', chore: 'c1' }, freq: { k: 'each' }, approval: 'manual' });
    const c = RW.candidates(r, facts({ v: 'PP', e: 'P' }, today(2)));
    expect(c.map(x => x.akey).sort()).toEqual(['occ:e-0', 'occ:v-0', 'occ:v-1']);
    expect(RW.candidates({ ...r, freq: { k: 'once' } }, facts({ v: 'PP', e: 'P' }, today(2))).length).toBe(1);
  });
  it('chore count: every 2 chores together', () => {
    const r = reward({ type: 'experience', cents: 0, scope: 'family', trig: { k: 'count', n: 2, count: 'all' }, freq: { k: 'every' } });
    expect(RW.candidates(r, facts({ v: 'PPP', e: 'PM' }, today(3))).map(x => x.akey)).toEqual(['family|n:2', 'family|n:4']);
  });
  it('goal: progress set by a parent', () => {
    const r = reward({ type: 'item', cents: 0, trig: { k: 'goal', n: 5, label: 'Projects' }, freq: { k: 'once' }, goal: { v: 5 } });
    expect(RW.candidates(r, facts({ v: 'P' }, today(1))).map(x => x.akey)).toEqual(['v|goal:5']);
  });
});

describe('idempotency and validation', () => {
  it('the same facts always give the same awards', () => {
    const f = facts({ v: 'PPPPMPPPP', e: 'PPPP' }, today(9));
    expect(RW.candidates(reward({}), f)).toEqual(RW.candidates(reward({}), f));
  });
  it('rejects money for the whole family, missing amounts and bad triggers', () => {
    expect(() => RW.cleanReward({ type: 'money', scope: 'family', name: 'x', cents: 100, trig: { k: 'fam_streak', n: 2 } }, '2026-11-29', [])).toThrow();
    expect(() => RW.cleanReward({ type: 'money', name: 'x', cents: 0, trig: { k: 'streak', n: 2 } }, '2026-11-29', [])).toThrow();
    expect(() => RW.cleanReward({ type: 'privilege', name: 'x', trig: { k: 'fam_streak', n: 2 } }, '2026-11-29', [])).toThrow();
    const ok = RW.cleanReward({ type: 'privilege', name: ' Movie ', trig: { k: 'month', pct: 95 }, freq: { k: 'once' } }, '2026-11-29', []);
    expect(ok).toMatchObject({ name: 'Movie', freq: { k: 'period' }, trig: { k: 'month', pct: 95 }, start: '2026-11-29', trackFrom: '2026-11-29', cents: 0 });
  });
});
