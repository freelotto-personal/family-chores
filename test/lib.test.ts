import { describe, it, expect } from 'vitest';
import * as L from '../src/lib';

describe('dates', () => {
  it('finds Mondays across month and year boundaries', () => {
    expect(L.monday('2026-11-28')).toBe('2026-11-23');
    expect(L.monday('2027-01-01')).toBe('2026-12-28');
    expect(L.add('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('gets the local date across a DST change and midnight in Chicago', () => {
    expect(L.localDate('America/Chicago', new Date('2026-11-01T05:30:00Z'))).toBe('2026-11-01'); // 12:30 am CDT
    expect(L.localDate('America/Chicago', new Date('2026-11-02T05:30:00Z'))).toBe('2026-11-01'); // 11:30 pm CST
    expect(L.localDate('America/Chicago', new Date('2026-03-08T08:30:00Z'))).toBe('2026-03-08'); // spring forward
  });
});

describe('recurrence', () => {
  it('daily, weekly and multiple days a week', () => {
    expect(L.datesFor({ k: 'daily' }, '2026-11-23', '2026-11-29')).toHaveLength(7);
    expect(L.datesFor({ k: 'weekly', d: [0, 3] }, '2026-11-23', '2026-12-06')).toEqual(['2026-11-23', '2026-11-26', '2026-11-30', '2026-12-03']);
  });
  it('every other week from the anchor week', () => {
    const r = L.cleanRule({ k: 'biweekly', d: [5] }, '2026-11-25');
    expect(L.datesFor(r, '2026-11-23', '2026-12-20')).toEqual(['2026-11-28', '2026-12-12']);
  });
  it('monthly on the 31st falls on the last day of shorter months', () => {
    const r: L.Rule = { k: 'monthly', day: 31 };
    expect(L.datesFor(r, '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  });
  it('one-time chores', () => {
    expect(L.datesFor({ k: 'once', date: '2026-12-05' }, '2026-11-23', '2026-12-31')).toEqual(['2026-12-05']);
    expect(L.datesFor({ k: 'once', date: '2026-12-05' }, '2026-12-06', '2026-12-31')).toEqual([]);
  });
  it('rejects bad rules', () => {
    expect(() => L.cleanRule({ k: 'weekly', d: [] }, '2026-11-23')).toThrow('Pick at least one day');
    expect(() => L.cleanRule({ k: 'monthly', day: 40 }, '2026-11-23')).toThrow();
  });
});

const o = (orig: string, status: string, extra: Partial<L.StatOcc> = {}): L.StatOcc =>
  ({ who: 'a', orig, due: orig, status, on_time: status === 'done' ? true : null, vol: false, done_date: status === 'done' ? orig : null, min: 10, ...extra });

describe('streaks', () => {
  const today = '2026-11-28'; // Saturday; current week starts 11-23
  it('counts consecutive perfect weeks and ignores weeks with nothing assigned', () => {
    const s = L.memberStats([o('2026-11-02', 'done'), o('2026-11-16', 'done'), o('2026-11-17', 'done')], today);
    expect(s.streak).toBe(2); // week of 11-09 had nothing: it neither adds nor breaks
    expect(s.perfect).toBe(2);
  });
  it('a late completion breaks the streak, an excused chore does not', () => {
    expect(L.memberStats([o('2026-11-09', 'done'), o('2026-11-16', 'done', { on_time: false })], today).streak).toBe(0);
    expect(L.memberStats([o('2026-11-09', 'done'), o('2026-11-16', 'done'), o('2026-11-17', 'excused')], today).streak).toBe(2);
  });
  it('a legitimate move keeps the chore in its original week', () => {
    expect(L.memberStats([o('2026-11-16', 'done', { due: '2026-11-19', done_date: '2026-11-19' })], today).streak).toBe(1);
  });
  it('bonus chores never break a streak', () => {
    expect(L.memberStats([o('2026-11-16', 'done'), o('2026-11-17', 'open', { vol: true })], today).streak).toBe(1);
  });
  it('a superseded chore counts as missed unless the household turns that off', () => {
    const list = [o('2026-11-09', 'done'), o('2026-11-16', 'superseded'), o('2026-11-19', 'done')];
    expect(L.memberStats(list, today).streak).toBe(0);
    expect(L.memberStats(list, today, { supersedeMiss: false }).streak).toBe(2);
  });
  it('the current week is never counted until it is over', () => {
    expect(L.weekOutcome([o('2026-11-23', 'done'), o('2026-11-29', 'open')], '2026-11-23', today)).toBe('track');
    expect(L.weekOutcome([o('2026-11-24', 'open')], '2026-11-23', today)).toBe('missed');
  });
  it('family streak needs nobody to miss', () => {
    const fam = new Map([['a', [o('2026-11-16', 'done')]], ['b', [o('2026-11-16', 'done', { who: 'b' })]], ['c', []]]);
    expect(L.familyStats(fam, today).streak).toBe(1);
    fam.set('c', [o('2026-11-17', 'open', { who: 'c' })]);
    expect(L.familyStats(fam, today).streak).toBe(0);
  });
});

describe('monthly by weekday', () => {
  it('first Saturday and first Sunday of each month', () => {
    const sat = L.cleanRule({ k: 'monthly', nth: 1, weekday: 5 }, '2026-11-29');
    expect(L.datesFor(sat, '2026-11-29', '2027-02-28')).toEqual(['2026-12-05', '2027-01-02', '2027-02-06']);
    const sun = L.cleanRule({ k: 'monthly', nth: 1, weekday: 6 }, '2026-11-29');
    expect(L.datesFor(sun, '2026-11-29', '2027-01-31')).toEqual(['2026-12-06', '2027-01-03']);
  });
  it('last weekday of the month', () => {
    expect(L.datesFor({ k: 'monthly', nth: -1, weekday: 4 }, '2026-12-01', '2027-01-31')).toEqual(['2026-12-25', '2027-01-29']);
  });
});

describe('redo after a send-back', () => {
  const base = { who: 'v', vol: false, done_date: null, min: 10, on_time: null };
  it('a sent-back chore is not late until its week ends', () => {
    // Washed Friday Nov 27 (due that day), sent back Sunday Nov 29: still on time that Sunday
    const o = { ...base, orig: '2026-11-27', due: '2026-11-27', status: 'open', returned: true };
    expect(L.onTimeUntil(o)).toBe('2026-11-29');
    expect(L.weekOutcome([o], '2026-11-23', '2026-11-29')).toBe('track');
    expect(L.weekOutcome([o], '2026-11-23', '2026-11-30')).toBe('missed');
  });
  it('without a send-back, the due date still applies', () => {
    const o = { ...base, orig: '2026-11-27', due: '2026-11-27', status: 'open' };
    expect(L.weekOutcome([o], '2026-11-23', '2026-11-28')).toBe('missed');
  });
});
