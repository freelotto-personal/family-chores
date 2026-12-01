// Cheers: positive emojis on real moments. Parents cheer finished chores; anyone cheers an earned achievement;
// parents cheer goal finishes and milestones (and kids can cheer a parent's). Siblings never cheer each other's chores.
// Notifications are bundled: one per giver, per person, per day, kept up to date as more cheers arrive (it only buzzes once).
import { fail } from './errors';
import type { Ctx } from './index';
import { badgeList } from './rewards';

export const CHEERS = ['❤️', '🎉', '👏'];
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;
const now = () => new Date().toISOString();

export async function cheersState(ctx: Ctx, from: string) {
  return (await ctx.db.all('select kind, target, owner_id, by_id, emoji from cheers where household_id = ? and at >= ?', ctx.hh.id, from))
    .map((r: any) => ({ kind: r.kind, t: r.target, owner: r.owner_id, by: r.by_id, e: r.emoji }));
}

export async function cheer(ctx: Ctx, a: any) {
  const { db, hh, me, today } = ctx, admin = me.role === 'admin';
  const kind = String(a.kind || ''), target = String(a.target || '').slice(0, 120), emoji = a.emoji ? String(a.emoji) : null;
  if (emoji && !CHEERS.includes(emoji)) fail('Pick a cheer.');
  const member = async (id: string) => db.first('select id, name, role from members where id = ? and household_id = ? and active = 1', id, hh.id);
  let owner: any, label = '';
  if (kind === 'chore') {
    if (!admin) fail('Parents cheer finished chores.', 403);
    const o = await db.first(`select o.who, o.status, coalesce(json_extract(o.snap, '$.name'), c.name) as name from occurrences o join chores c on c.id = o.chore_id where o.id = ? and o.household_id = ?`, target, hh.id);
    if (!o) fail('That chore is gone.', 404);
    if (o.status !== 'done') fail('Cheer it once it’s done.');
    owner = await member(o.who); label = o.name;
  } else if (kind === 'badge') {
    const [k, mid] = target.split(':');
    const bd = badgeList(hh.badge_cfg).find(x => x.k === k);
    owner = await member(mid); label = bd?.name || 'an achievement';
  } else if (kind === 'goal') {
    const [gid, ...rest] = target.split(':');
    const g = await db.first('select who, name from goals where id = ? and household_id = ?', gid, hh.id);
    if (!g) fail('That goal is gone.', 404);
    owner = await member(g.who); label = `${g.name}${rest.length ? ` (${rest.join(':')})` : ''}`;
    if (!admin && owner?.role !== 'admin') fail('Only a parent can cheer this.', 403);
  } else fail('Unknown cheer.');
  if (!owner) fail('They’re not in the family anymore.', 404);
  if (owner.id === me.id) fail('Cheer someone else.');
  if (!emoji) { await db.run('delete from cheers where household_id = ? and kind = ? and target = ? and by_id = ?', hh.id, kind, target, me.id); return {}; }
  await db.run(`insert into cheers (id, household_id, kind, target, owner_id, by_id, emoji, label, at, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    on conflict (household_id, kind, target, by_id) do update set emoji = excluded.emoji, at = excluded.at, created_at = excluded.created_at`, crypto.randomUUID(), hh.id, kind, target, owner.id, me.id, emoji, label, today, now());
  // one notification per giver, per person, per day: "Dad cheered your Dishes ❤️", then "Dad sent you 3 cheers today ❤️🎉"
  const day = await db.all('select emoji, label, kind from cheers where household_id = ? and owner_id = ? and by_id = ? and at = ? order by created_at', hh.id, owner.id, me.id, today);
  const what = (c: any) => c.kind === 'chore' ? `your ${b(c.label)}` : c.kind === 'badge' ? `your ${b(c.label)} achievement` : b(c.label);
  const body = day.length === 1 ? `${b(me.name)} cheered ${what(day[0])} ${day[0].emoji}` : `${b(me.name)} sent you ${day.length} cheers today ${[...new Set(day.map((c: any) => c.emoji))].join('')}`;
  const link = kind === 'chore' ? 'mine' : kind === 'badge' ? 'achievements' : `goal:${target.split(':')[0]}`;
  await db.run(`insert into notes (id, household_id, to_id, kind, body, link, created_at) values (?, ?, ?, 'cheer', ?, ?, ?)
    on conflict (id) do update set body = excluded.body, unread = 1`, `cheer:${owner.id}:${me.id}:${today}`, hh.id, owner.id, body, link, now());
  return {};
}
