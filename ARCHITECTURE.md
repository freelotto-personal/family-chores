# Architecture

The full Stage 1 plan, with diagrams, lives in the "Family Chore App — Stage 1 Architecture & Plan" doc. This file records what was actually built in v1 and where it deliberately differs from that plan.

## Request flow

```
Browser (public/app.js) ──HTTPS, same origin──▶ Cloudflare Worker (src/index.ts) ──binding──▶ Cloudflare D1 (SQLite)
```

- Static files are served by Workers Assets. Anything under `/api/*` runs the Worker.
- *Deviation from the plan:* the database is Cloudflare D1, not Supabase. There's one platform, no database credentials, nothing to keep from pausing, and backups come from D1 Time Travel plus a weekly export workflow. The browser can't reach D1 at all; only the Worker's `DB` binding can.
- D1 is SQLite: JSON columns are TEXT, booleans are 0/1, IDs are UUIDs made in the Worker, and times are ISO strings in UTC.
- D1 has no interactive transactions. Multi-row changes (swap, trade, setup, pause) go through `db.batch()`, which D1 runs atomically. Races are prevented by conditional updates: completion requires `status = 'open' AND version = ?`, and claiming requires `who IS NULL`.
- Reads are kept low for the free plan. `households.version` increases on every change, and idle screens poll `GET /api/state?v=&d=&m=`, which answers `{unchanged:true}` from one row. Streaks and badge counts are cached in `households.stats_cache` and recomputed only when the version or day changes.
- Every response is `no-store`. The service worker caches only the app shell and never `/api/*`, so a shared iPad never holds stale household data.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/state` | Everything the app needs (or `{unchanged:true}` when `v`, `d` and `m` still match): household, members, chores, occurrences (last 8 weeks + 2 weeks ahead + anything still open), trades, notifications, activity (parents only), pauses, stats |
| `POST /api/setup` | First run only. Needs `SETUP_TOKEN`. Refused once a household exists |
| `POST /api/join` | Household passphrase → long-lived device cookie |
| `POST /api/unlock` | PIN → session cookie for that device |
| `POST /api/lock` | Ends the device's session |
| `POST /api/action` | `{type, ...}`. One transaction per action. Returns the fresh state plus `result` |

Action types: `complete`, `uncomplete`, `sub`, `move`, `swap`, `trade_request`, `trade_answer`, `trade_approve`, `excuse`, `unexcuse`, `reopen`, `return`, `reassign_occ`, `reset_subs`, `claim`, `oneoff_create`, `claimable_toggle`, `chore_save`, `chore_reassign`, `chore_archive`, `member_save`, `rules_save`, `household_save`, `pause_create`, `pause_delete`, `notes_read`.

## Authentication

- **Device:** `dev` cookie (HttpOnly, Secure, SameSite=Strict, 180 days). Only its SHA-256 is stored (`devices`). Without it every API call returns `{join:true}`.
- **Member:** `ses` cookie, SHA-256 stored in `sessions`. It expires after `rules.timeout` minutes idle (default 5) on shared devices, or 120 on personal ones. Background polling sends `x-poll: 1` and does not extend the session.
- **PINs and passphrase:** stored as `HMAC-SHA256(PIN_PEPPER, …)`. *Deviation from the plan:* there's no PBKDF2 on top. The Workers free plan allows about 10 ms of CPU per request, and a 4-digit PIN has only 10,000 values, so slow hashing adds little. Protection comes from the server-side pepper (a stolen database alone can't be brute-forced) plus rate limits: 5 wrong PINs per device in 5 minutes, 20 per household per hour, and 10 wrong passphrases per IP per hour. All PINs in a household have the same length (4, 5 or 6, chosen at setup). That lets the PIN pad submit on its own and lets the HMAC double as a uniqueness check.
- **Origin check:** POSTs with a foreign `Origin` header are refused.

## Occurrence generation

- `households.gen_through` records how far ahead occurrences exist. Each `GET /api/state` extends it to today + 14 days. This keeps working even if nobody opens the app for days, so no cron is needed. `households.swept` makes the daily "replace with the next one" sweep run once per day.
- Inserts use `INSERT OR IGNORE` with a unique `(chore_id, orig)`, so generation is idempotent.
- `chores.gen_from` stops a newly created or edited chore from back-filling past dates, which would otherwise appear overdue.
- Editing a chore deletes its *untouched* future open occurrences and regenerates them. Anything completed, partly done, or with a pending trade is kept. Each occurrence carries a `snap` (name, minutes, steps) so history never changes.
- Pauses: dates inside a pause are generated as `excused`. Creating a pause also excuses open occurrences already in range.

## Time

All calendar logic uses local `date` strings in the household timezone (default America/Chicago), computed with `Intl` in `src/lib.ts`. That handles daylight saving correctly. Timestamps are stored in UTC.

## Rewards
`src/rewards.ts` (pure engine) and `src/rewards-db.ts` (D1, actions, visibility). The engine runs inside the cached stats step, so it costs nothing on idle refreshes and judges last week on the first request each Monday. Full details: REWARDS.md.
