// Push notifications (Web Push, RFC 8030/8291/8292) sent straight from the Worker with WebCrypto: no outside service.
// Every in-app notification is offered to push exactly once. Whether it buzzes a phone depends on the person's
// choices (categories), quiet hours (8:30 pm – 7:00 am, household time; held ones go out after 7 as one summary),
// and whether they turned push on for that phone. The 6 pm "chores left" reminder is sent by the scheduled job.
import * as L from './lib';
import type { Q, Env } from './index';

const enc = new TextEncoder();
const b64u = (a: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(a as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const now = () => new Date().toISOString();
const strip = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, '\'');

// ---------- what can be pushed, and the defaults ----------
export const CATS = {
  kid: [['remind', 'Daily reminder at 6 pm', 'Only when chores are left that day'], ['redo', 'Chores sent back', ''], ['trade', 'Trades', 'Requests and answers'],
    ['reward', 'Rewards', 'Earned, approved, paid'], ['goal', 'Goals', 'Approved, milestones, goal met'], ['badge', 'New badges', '']],
  parent: [['needs', 'Things that need you', 'Rewards to approve, goal ideas, trades'], ['progress', 'Kids’ progress', 'Goals met, milestones, notes'], ['recap', 'Weekly recap', 'Sunday summary']],
} as const;
const DEFAULTS: Record<string, boolean> = { remind: true, redo: true, trade: true, reward: true, goal: true, badge: true, needs: true, progress: false, recap: false, other: true };
export const prefsOf = (m: any) => ({ ...DEFAULTS, ...(typeof m.push_prefs === 'string' ? JSON.parse(m.push_prefs || '{}') : m.push_prefs || {}) });
/** Which push category a notification belongs to, for one recipient. */
function categoryOf(n: any) {
  if (!n.to_id) { // to the parents
    if (n.kind === 'goalidea' || n.kind === 'trade' || (n.kind === 'reward' && n.link === 'admin') || n.kind === 'admin') return 'needs';
    if (n.kind === 'info') return 'recap';
    return 'progress';
  }
  return ({ redo: 'redo', trade: 'trade', reward: 'reward', goal: 'goal', badge: 'badge' } as Record<string, string>)[n.kind] || 'other';
}

// ---------- quiet hours ----------
const QUIET_FROM = '20:30', QUIET_TO = '07:00';
const localTime = (tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
export const quiet = (tz: string) => { const t = localTime(tz); return t >= QUIET_FROM || t < QUIET_TO; };

// ---------- VAPID + encryption ----------
/** The signing key: VAPID_JWK if set as a secret, otherwise the app's own key in D1, created the first time it's needed. */
async function vapidJwk(db: Q, env: Env): Promise<any> {
  if (env.VAPID_JWK) return JSON.parse(env.VAPID_JWK);
  let row = await db.first(`select value from app_keys where name = 'vapid'`);
  if (!row) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']) as CryptoKeyPair;
    const j: any = await crypto.subtle.exportKey('jwk', k.privateKey); delete j.key_ops; delete j.ext;
    await db.run(`insert or ignore into app_keys (name, value, created_at) values ('vapid', ?, ?)`, JSON.stringify(j), now()); // two at once: the first one wins
    row = await db.first(`select value from app_keys where name = 'vapid'`);
  }
  return JSON.parse(row.value);
}
async function vapid(db: Q, env: Env) {
  const jwk = await vapidJwk(db, env);
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return { key, pub: b64u(cat(new Uint8Array([4]), unb64u(jwk.x), unb64u(jwk.y))) };
}
export async function publicKey(db: Q, env: Env) { try { return (await vapid(db, env)).pub; } catch (e) { console.error('push key', e); return null; } }
export async function jwt(key: CryptoKey, aud: string) {
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:homebase@brandonvogt.workers.dev' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(sig)}`;
}
const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) =>
  new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), len * 8));
/** RFC 8291 aes128gcm body for one subscription. */
export async function encrypt(p256dh: string, auth: string, plaintext: Uint8Array) {
  const ua = unb64u(p256dh), secret = unb64u(auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey) as ArrayBuffer);
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey, $public: uaKey } as any, eph.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(plaintext, new Uint8Array([2]))));
  const rs = new Uint8Array(4); new DataView(rs.buffer).setUint32(0, 4096);
  return cat(salt, rs, new Uint8Array([as.length]), as, ct);
}
/** Send one message to one phone. Returns 'ok', 'gone' (remove the subscription) or 'fail'. */
async function sendOne(v: { key: CryptoKey; pub: string }, sub: any, msg: object, urgency = 'normal') {
  try {
    const u = new URL(sub.endpoint);
    const body = await encrypt(sub.p256dh, sub.auth, enc.encode(JSON.stringify(msg)));
    const r = await fetch(sub.endpoint, { method: 'POST', body, headers: { TTL: '43200', Urgency: urgency, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream',
      Authorization: `vapid t=${await jwt(v.key, `${u.protocol}//${u.host}`)}, k=${v.pub}` } });
    if (r.status === 404 || r.status === 410) return 'gone';
    return r.ok ? 'ok' : 'fail';
  } catch (e) { console.error('push', e); return 'fail'; }
}
async function sendTo(db: Q, v: { key: CryptoKey; pub: string }, memberId: string, msg: object) {
  const subs = await db.all('select * from push_subs where member_id = ?', memberId);
  let sent = 0;
  for (const s of subs) {
    const r = await sendOne(v, s, msg);
    if (r === 'ok') { sent++; await db.run('update push_subs set last_ok = ?, fails = 0 where id = ?', now(), s.id); }
    else if (r === 'gone') await db.run('delete from push_subs where id = ?', s.id);
    else await db.run('update push_subs set fails = fails + 1 where id = ?', s.id);
  }
  await db.run('delete from push_subs where member_id = ? and fails >= 10', memberId); // a phone that keeps failing is dropped
  return sent;
}

/** Offer every new notification to push once. Safe to run often and at the same time: each note is claimed before sending. */
export async function dispatch(db: Q, env: Env) {
  const v = await vapid(db, env).catch(() => null);
  const hh = await db.first('select id, name, tz from households limit 1'); if (!hh) return;
  const cutoff = new Date(Date.now() - 12 * 3600e3).toISOString();
  await db.run('update notes set pushed = 1 where pushed = 0 and created_at < ?', cutoff); // too old to be worth a buzz
  if (!v || quiet(hh.tz)) return; // held until 7:00
  const claimed = await db.all(`update notes set pushed = 1 where household_id = ? and pushed = 0 and id in (select id from notes where household_id = ? and pushed = 0 limit 100) returning *`, hh.id, hh.id);
  if (!claimed.length) return;
  const members = await db.all('select id, name, role, active, push_prefs from members where household_id = ? and active = 1', hh.id);
  const per = new Map<string, any[]>();
  for (const n of claimed) {
    if (!n.unread) continue; // already seen in the app
    const to = n.to_id ? members.filter((m: any) => m.id === n.to_id) : members.filter((m: any) => m.role === 'admin');
    for (const m of to) { if (!prefsOf(m)[categoryOf(n)]) continue; if (!per.has(m.id)) per.set(m.id, []); per.get(m.id)!.push(n); }
  }
  for (const [mid, list] of per) {
    list.sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
    const msg = list.length <= 2 && list.length === 1
      ? { title: 'Homebase', body: strip(list[0].body).slice(0, 180), tag: list[0].id, link: list[0].link || '' }
      : { title: 'Homebase', body: list.length <= 3 ? list.map((n: any) => strip(n.body)).join('\n').slice(0, 240) : `${list.length} new notifications · ${strip(list[list.length - 1].body).slice(0, 120)}`, tag: `sum:${Date.now()}`, link: '' };
    await sendTo(db, v, mid, msg);
  }
}

/** 6 pm reminder for kids with chores left today (once per day). Runs from the scheduled job. */
export async function remind(db: Q, env: Env) {
  const v = await vapid(db, env).catch(() => null);
  const hh = await db.first('select id, tz from households limit 1'); if (!v || !hh) return;
  const t = localTime(hh.tz); if (t < '18:00' || t >= '20:30') return;
  const today = L.localDate(hh.tz, new Date());
  const kids = await db.all(`select id, name, push_prefs from members where household_id = ? and active = 1 and role <> 'admin' and id in (select member_id from push_subs)`, hh.id);
  for (const k of kids) {
    if (!prefsOf(k).remind) continue;
    const left = await db.all(`select json_extract(o.snap, '$.name') as name from occurrences o where o.household_id = ? and o.who = ? and o.due = ? and o.status = 'open'`, hh.id, k.id, today);
    if (!left.length) continue;
    if (!(await db.run('insert or ignore into push_sent (key, at) values (?, ?)', `remind:${k.id}:${today}`, now()))) continue;
    const names = left.map((x: any) => x.name).filter(Boolean);
    await sendTo(db, v, k.id, { title: `${left.length} chore${left.length === 1 ? '' : 's'} left today`, body: names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`, tag: `remind:${today}`, link: 'mine' });
  }
  await db.run('delete from push_sent where at < ?', new Date(Date.now() - 14 * 864e5).toISOString());
}

/** A test push to one person's phones (from More › Notifications). */
export async function test(db: Q, env: Env, memberId: string) {
  const v = await vapid(db, env).catch(() => null); if (!v) return 0;
  return sendTo(db, v, memberId, { title: 'Homebase', body: 'Push notifications are on for this phone. 🎉', tag: 'test', link: '' });
}
