// The rewards store: things a kid is saving for. A parent (or the kid, as a suggestion) adds a product link or a gift card;
// once the kid's balance covers it they redeem it, the price comes off their balance, and a parent buys it outside the app.
// We never take payments. Kids never get the outbound link; only parents see "Buy it".
import * as L from './lib';
import { fail } from './errors';
import { cfgOf, noteStmt } from './rewards-db';
import type { Ctx } from './index';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const b = (s: unknown) => `<b>${esc(s)}</b>`;
const now = () => new Date().toISOString();
const uuid = () => crypto.randomUUID();
const usd = (c: number) => `$${(c / 100).toFixed(2).replace(/\.00$/, '')}`;

/** Only public web addresses: no local or private hosts, no odd ports. */
export function safeUrl(u: unknown): URL | null {
  try {
    const x = new URL(String(u || '').trim());
    if (!/^https?:$/.test(x.protocol) || x.username || x.password || (x.port && !['80', '443'].includes(x.port))) return null;
    const h = x.hostname.toLowerCase();
    if (!h.includes('.') || h.endsWith('.local') || h.endsWith('.internal') || h === 'localhost' || /^[\d.]+$/.test(h) || h.includes(':')) return null;
    return x;
  } catch { return null; }
}
const site = (u: URL) => u.hostname.replace(/^www\./, '');
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/\s+/g, ' ').trim();
const meta = (html: string, keys: string[]) => {
  for (const k of keys) {
    const re = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k.replace(/[:.]/g, '\\$&')}["'][^>]*>`, 'i'), m = html.match(re);
    const c = m && m[0].match(/content=["']([^"']*)["']/i); if (c && c[1].trim()) return decode(c[1]);
  }
  return '';
};
/** The price from structured data, when the page has it. */
function ldPrice(html: string): number | null {
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j: any; try { j = JSON.parse(m[1]); } catch { continue; }
    const stack = [j];
    while (stack.length) {
      const x = stack.pop(); if (!x || typeof x !== 'object') continue;
      if (Array.isArray(x)) { stack.push(...x); continue; }
      const o = x.offers; const list = Array.isArray(o) ? o : o ? [o] : [];
      for (const of of list) { const p = Number(of?.price ?? of?.lowPrice); if (p > 0) return p; }
      if (x['@graph']) stack.push(x['@graph']);
    }
  }
  return null;
}

/** Read a product page: its name, photo and price. Anything it can't find is left for the parent to type. */
export async function preview(raw: string) {
  const u = safeUrl(raw); if (!u) fail('That doesn’t look like a web address. Paste the product page link.');
  let html = '';
  try {
    const r = await fetch(u!.toString(), { headers: { 'user-agent': 'Mozilla/5.0 (compatible; HomebaseBot/1.0; +family chores app)', accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(7000) });
    if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) return { url: u!.toString(), site: site(u!), name: '', img: '', cents: 0, found: false };
    const reader = r.body!.getReader(); const dec = new TextDecoder(); let n = 0;
    while (n < 1_500_000) { const { done, value } = await reader.read(); if (done) break; n += value.length; html += dec.decode(value, { stream: true }); }
    reader.cancel().catch(() => {});
  } catch { return { url: u!.toString(), site: site(u!), name: '', img: '', cents: 0, found: false }; }
  let name = meta(html, ['og:title', 'twitter:title']) || decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  name = name.replace(/\s*[|–—-]\s*[^|–—-]{2,40}$/, '').slice(0, 80); // drop " | Store name"
  let img = meta(html, ['og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src']);
  if (img) { try { img = new URL(img, u!).toString(); } catch { img = ''; } }
  if (img && !safeUrl(img)) img = '';
  const p = Number(meta(html, ['product:price:amount', 'og:price:amount', 'price']).replace(/[^\d.]/g, '')) || ldPrice(html) || 0;
  const cents = p > 0 && p < 100000 ? Math.round(p * 100) : 0;
  return { url: u!.toString(), site: site(u!), name, img, cents, found: !!(name || img || cents) };
}

/** The product photo, fetched on the family's behalf so kids' devices never load other sites. Cached at the edge. */
export async function image(ctx: Ctx, id: string): Promise<Response> {
  const it = await ctx.db.first('select img from store_items where id = ? and household_id = ?', id, ctx.hh.id);
  const u = it && safeUrl(it.img); if (!u) return new Response('Not found', { status: 404 });
  const cache = (globalThis as any).caches?.default, key = new Request(`https://store-img.homebase/${encodeURIComponent(u.toString())}`);
  const hit = cache && await cache.match(key); if (hit) return hit;
  try {
    const r = await fetch(u.toString(), { headers: { 'user-agent': 'Mozilla/5.0 (compatible; HomebaseBot/1.0)', accept: 'image/*' }, signal: AbortSignal.timeout(8000) });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/') || type.includes('svg')) return new Response('Not found', { status: 404 });
    const buf = await r.arrayBuffer(); if (buf.byteLength > 4_000_000) return new Response('Too big', { status: 404 });
    const out = new Response(buf, { headers: { 'content-type': type, 'cache-control': 'private, max-age=604800' } });
    if (cache) await cache.put(key, new Response(buf, { headers: { 'content-type': type, 'cache-control': 'public, max-age=604800' } }));
    return out;
  } catch { return new Response('Not found', { status: 404 }); }
}

/** What each person sees: parents see everything (with buy links); kids see their own items, without links. */
export async function storeState(ctx: Ctx) {
  const { db, hh, me, today } = ctx, cfg = cfgOf(hh), admin = me?.role === 'admin';
  if (!cfg.on || !cfg.money || !me) return { items: [], cash: [] };
  const rows = await db.all(`select * from store_items where household_id = ? and status <> 'removed' and (status <> 'done' or done >= ?) ${admin ? '' : 'and for_id = ?'} order by created_at`,
    hh.id, L.add(today, -90), ...(admin ? [] : [me.id]));
  const cash = (await db.all(`select * from cash_requests where household_id = ? and status = 'pending' ${admin ? '' : 'and member_id = ?'} order by created_at`, hh.id, ...(admin ? [] : [me.id])))
    .map((r: any) => ({ id: r.id, for: r.member_id, cents: r.cents, at: r.created_at.slice(0, 10) }));
  return { cash, items: rows.map((r: any) => ({ id: r.id, for: r.for_id, kind: r.kind, name: r.name, url: admin ? r.url : undefined, img: r.img ? `/api/store/img/${r.id}` : null, site: r.site,
    cents: r.cents, status: r.status, why: r.why, by: r.by_id, created: r.created_at.slice(0, 10), redeemed: r.redeemed, ordered: r.ordered, done: r.done })) };
}

export async function storeAction(ctx: Ctx, a: any, log: (t: string) => Promise<unknown>): Promise<unknown> {
  const { db, hh, me, today } = ctx, admin = me.role === 'admin', cfg = cfgOf(hh);
  if (!cfg.on || !cfg.money) fail('The store needs Rewards and money turned on.');
  const needAdmin = () => { if (!admin) fail('Only a parent can do that.', 403); };
  const item = async (id: string) => (await db.first('select * from store_items where id = ? and household_id = ?', String(id), hh.id)) || fail('That item is gone. Refresh and try again.', 404);
  const nameOf = async (id: string) => (await db.first('select name from members where id = ?', id))?.name || 'Someone';
  const note = (id: string, to: string | null, text: string) => noteStmt(db, hh.id, id, to, text, to ? 'store' : 'admin', 'reward');
  switch (a.type) {
    case 'store_preview': return preview(a.url);
    case 'store_save': {
      const d = a.item || {}, kind = 'item';
      const name = String(d.name || '').trim().slice(0, 80); if (!name) fail('Give it a name.');
      const cents = Math.round(Number(d.cents)); if (!(cents >= 100 && cents <= 1000000)) fail('Enter a price of at least $1.');
      const url = d.url ? safeUrl(d.url) : null; if (d.url && !url) fail('That link doesn’t look right.');
      const img = d.img && safeUrl(d.img) ? String(d.img) : null;
      const s = url ? site(url) : String(d.site || '').slice(0, 40) || null;
      if (d.id) { // parents change an item; kids can change their own idea while it waits
        const it = await item(d.id);
        if (!admin && !(it.for_id === me.id && it.status === 'idea')) fail('Only a parent can change this.', 403);
        if (!['idea', 'active'].includes(it.status)) fail('It’s already been redeemed.');
        const keepImg = d.img === undefined && kind === 'item';
        await db.run('update store_items set kind = ?, name = ?, url = ?, img = case when ? then img else ? end, site = ?, cents = ?, why = coalesce(?, why) where id = ?', kind, name, url?.toString() || null, keepImg ? 1 : 0, img, s, cents, admin ? null : String(d.why || '').slice(0, 140), it.id);
        await log(`changed ${b(name)} in the store`);
        return { id: it.id };
      }
      const forId = admin ? String(d.for || '') : me.id;
      const kid = await db.first('select id, name, role from members where id = ? and household_id = ? and active = 1', forId, hh.id); if (!kid) fail('Pick who it’s for.');
      const id = uuid(), status = admin ? 'active' : 'idea';
      await db.batch([db.stmt(`insert into store_items (id, household_id, for_id, kind, name, url, img, site, cents, status, why, by_id, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, hh.id, kid.id, kind, name, url?.toString() || null, img, s, cents, status, admin ? null : String(d.why || '').trim().slice(0, 140) || null, me.id, now()),
        admin ? note(`store:${id}:added`, kid.id, `${b(me.name)} added ${b(name)} (${usd(cents)}) to your store. Start saving!`)
          : note(`store:${id}:idea`, null, `${b(me.name)} wants to save for ${b(name)} (${usd(cents)}). Add it to their store?`)]);
      await log(admin ? `added ${b(name)} to ${esc(kid.name)}’s store` : `asked to save for ${b(name)}`);
      return { id };
    }
    case 'store_decide': {
      needAdmin(); const it = await item(a.id); if (it.status !== 'idea') return {};
      const ok = !!a.ok;
      await db.batch([db.stmt(`update store_items set status = ? where id = ? and status = 'idea'`, ok ? 'active' : 'removed', it.id),
        note(`store:${it.id}:decided`, it.for_id, ok ? `${b(me.name)} added ${b(it.name)} to your store. Start saving!` : `${b(me.name)} said not now to ${b(it.name)}.`)]);
      await log(`${ok ? 'added' : 'turned down'} ${b(it.name)} for ${esc(await nameOf(it.for_id))}`);
      return {};
    }
    case 'store_redeem': {
      const it = await item(a.id);
      if (it.for_id !== me.id && !admin) fail('Only they or a parent can redeem this.', 403);
      if (it.status !== 'active') fail(it.status === 'idea' ? 'A parent needs to add it first.' : 'It’s already been redeemed.');
      const lid = uuid(), who = await nameOf(it.for_id);
      // One statement: it only writes if the balance covers it, so redeeming can't make a balance negative.
      const n = await db.run(`insert into reward_ledger (id, household_id, member_id, cents, kind, text, by_id, at, created_at)
        select ?, ?, ?, ?, 'payment', ?, ?, ?, ? where (select coalesce(sum(cents), 0) from reward_ledger where household_id = ? and member_id = ?) >= ?`,
        lid, hh.id, it.for_id, -it.cents, `Spent on ${it.name}`, me.id, today, now(), hh.id, it.for_id, it.cents);
      if (!n) fail('Not enough saved yet. Keep going!', 409);
      if (!(await db.run(`update store_items set status = 'redeemed', redeemed = ?, ledger_id = ? where id = ? and status = 'active'`, today, lid, it.id))) {
        await db.run('delete from reward_ledger where id = ?', lid); fail('It’s already been redeemed.', 409);
      }
      await db.batch([note(`store:${it.id}:redeemed`, null, `🛍️ ${b(who)} redeemed ${b(it.name)} (${usd(it.cents)}). Time to buy it!`),
        ...(me.id !== it.for_id ? [note(`store:${it.id}:redeemed:k`, it.for_id, `${b(me.name)} redeemed ${b(it.name)} for you (${usd(it.cents)}).`)] : [])]);
      await log(`redeemed ${b(it.name)} (${usd(it.cents)})${me.id !== it.for_id ? ` for ${esc(who)}` : ''}`);
      return {};
    }
    case 'store_ordered': case 'store_done': {
      needAdmin(); const it = await item(a.id), done = a.type === 'store_done';
      if (!(done ? ['redeemed', 'ordered'] : ['redeemed']).includes(it.status)) return {};
      await db.batch([db.stmt(`update store_items set status = ?, ${done ? 'done' : 'ordered'} = ? where id = ?`, done ? 'done' : 'ordered', today, it.id),
        note(`store:${it.id}:${done ? 'done' : 'ordered'}`, it.for_id, done ? `🎉 ${b(it.name)} is yours! Enjoy.` : `📦 ${b(me.name)} ordered your ${b(it.name)}.`)]);
      await log(`${done ? 'marked' : 'ordered'} ${b(it.name)}${done ? ' as delivered' : ''}`);
      return {};
    }
    case 'store_cancel': { // a parent undoes a redemption: the money goes back
      needAdmin(); const it = await item(a.id); if (!['redeemed', 'ordered'].includes(it.status)) return {};
      if (!(await db.run(`update store_items set status = 'active', redeemed = null, ordered = null, ledger_id = null where id = ? and status in ('redeemed','ordered')`, it.id))) return {};
      await db.batch([db.stmt(`insert into reward_ledger (id, household_id, member_id, cents, kind, text, by_id, at, created_at) values (?, ?, ?, ?, 'adjust', ?, ?, ?, ?)`,
        uuid(), hh.id, it.for_id, it.cents, `Refund · ${it.name}`, me.id, today, now()),
        note(`store:${it.id}:refund:${Date.now()}`, it.for_id, `${b(me.name)} couldn’t get ${b(it.name)} right now, so ${b(usd(it.cents))} went back to your balance.`)]);
      await log(`refunded ${b(it.name)} (${usd(it.cents)})`);
      return {};
    }
    case 'store_cashreq': { // a kid asks to cash out (when the family allows it)
      if (cfg.cashout === false) fail('In this family, money is spent in the store.');
      if (admin) fail('Parents record payments from the Rewards page.');
      const cents = Math.round(Number(a.cents)); if (!(cents >= 100)) fail('Ask for at least $1.');
      const bal = (await db.first('select coalesce(sum(cents), 0) as c from reward_ledger where household_id = ? and member_id = ?', hh.id, me.id))?.c || 0;
      if (cents > bal) fail(`You have ${usd(bal)}.`);
      const id = uuid();
      await db.batch([db.stmt(`update cash_requests set status = 'declined', decided = ? where household_id = ? and member_id = ? and status = 'pending'`, today, hh.id, me.id), // one ask at a time: the new one replaces it
        db.stmt(`insert into cash_requests (id, household_id, member_id, cents, status, created_at) values (?, ?, ?, ?, 'pending', ?)`, id, hh.id, me.id, cents, now()),
        note(`cash:${id}`, null, `💵 ${b(me.name)} asked to cash out ${b(usd(cents))}.`)]);
      await log(`asked to cash out ${usd(cents)}`);
      return { id };
    }
    case 'store_cashpay': case 'store_cashno': {
      needAdmin();
      const r = (await db.first(`select * from cash_requests where id = ? and household_id = ?`, String(a.id), hh.id)) || fail('That request is gone.', 404);
      if (r.status !== 'pending') return {};
      const who = await nameOf(r.member_id);
      if (a.type === 'store_cashno') {
        await db.batch([db.stmt(`update cash_requests set status = 'declined', decided = ?, by_id = ? where id = ? and status = 'pending'`, today, me.id, r.id),
          note(`cash:${r.id}:no`, r.member_id, `${b(me.name)} said not now to cashing out ${b(usd(r.cents))}. It’s still in your balance.`)]);
        await log(`said not now to ${esc(who)}’s cash-out`);
        return {};
      }
      const n = await db.run(`insert or ignore into reward_ledger (id, household_id, member_id, cents, kind, text, by_id, at, idem, created_at)
        select ?, ?, ?, ?, 'payment', 'Payment · cashed out', ?, ?, ?, ? where (select coalesce(sum(cents), 0) from reward_ledger where household_id = ? and member_id = ?) >= ?`,
        uuid(), hh.id, r.member_id, -r.cents, me.id, today, `cash:${r.id}`, now(), hh.id, r.member_id, r.cents);
      if (!n && !(await db.first('select 1 as x from reward_ledger where idem = ?', `cash:${r.id}`))) fail(`${who} doesn’t have that much anymore.`, 409);
      await db.batch([db.stmt(`update cash_requests set status = 'paid', decided = ?, by_id = ? where id = ?`, today, me.id, r.id),
        note(`cash:${r.id}:paid`, r.member_id, `💵 ${b(me.name)} paid you ${b(usd(r.cents))}.`)]);
      await log(`paid ${esc(who)} ${usd(r.cents)} (cashed out)`);
      return {};
    }
    case 'store_remove': {
      const it = await item(a.id);
      if (!admin && !(it.for_id === me.id && it.status === 'idea')) fail('Only a parent can remove this.', 403);
      if (!['idea', 'active'].includes(it.status)) fail('It’s been redeemed. Refund it first.');
      await db.run(`update store_items set status = 'removed' where id = ?`, it.id);
      await log(`removed ${b(it.name)} from the store`);
      return {};
    }
  }
  fail('Unknown action.');
}
