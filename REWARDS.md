# Rewards

Optional rewards for consistency, achievements, bonus chores and family goals: money, experiences, privileges, items or anything custom.
Off until a parent turns it on (Admin › Rewards › Settings). This file is enough to maintain and extend the feature.

## Files

| File | What it does |
| --- | --- |
| `migrations/0004_rewards.sql` | `households.reward_cfg`, `rewards`, `reward_awards`, `reward_ledger` |
| `src/rewards.ts` | Pure engine: triggers, frequencies, progress, badge dates, validation. Unit tested in `test/rewards.test.ts` |
| `src/rewards-db.ts` | Applies the engine to D1 (`reconcile`), parent/child actions (`rewardAction`), what each viewer may see (`rewardsState`), older ledger pages (`ledgerPage`) |
| `src/index.ts` | Calls `reconcile` inside the cached stats step, adds `rewards` and `badges` to `/api/state`, routes `rw_*` actions and `GET /api/ledger` |
| `public/rewards.js` | All reward screens. Shares `app.js`'s globals; loaded after it |
| `test/e2e/*.py` | API, concurrency and browser scenarios against `wrangler dev` (see the header of each) |
| `preview/` | The sample-data preview used for design review. Never deployed |

## Data

- **`households.reward_cfg`** (JSON, NULL = off): `on`, `since` (day rewards were last turned on), `money`, `goods`, `indiv`, `family`, `bonus`, `notes`, `peersAvail`, `peersEarned`, `peersMoney`, `onChores`, `upcoming`, `approval` (`smart` | `manual`), `budget` (cents/month, 0 = none). Defaults in `RW.DEFAULT_CFG`.
- **`rewards`**: a parent's definition. `trig` and `freq` are JSON (see below). `start_date` = nothing earned before it is paid. `track_from` = progress counts from this day (NULL = "count existing progress"). `goal` holds hand-tracked progress per recipient. `version` bumps on every edit.
- **`reward_awards`**: one row per reward earned. `UNIQUE(household_id, reward_id, akey)` is the duplicate guard. The terms are frozen on the row (`name`, `type`, `emoji`, `cents`, `why`, `reward_version`), so editing a reward never changes history. `reward_id = 'manual'` for rewards given by hand. `cycle` bumps when a canceled chore award comes back.
- **`reward_ledger`**: money only, signed integer cents. `award` (+), `payment` (−), `bonus` (+), `adjust` (±, reason required), `reversal` (−). **A balance is the sum of a member's lines**; nothing is ever edited or deleted. `UNIQUE(award_id, kind, cycle)` = an award is credited or reversed at most once per cycle; `UNIQUE(idem)` = a double-tapped payment records once.

## Triggers (`trig.k`) and frequencies (`freq.k`)

| Trigger | Settings | Award key (`akey`) | Frequencies |
| --- | --- | --- | --- |
| `streak` | `n` weeks in a row | `<member>|run:<first Monday of the run>|w<k>` | `once`, `every` (at n, 2n, 3n of one run) |
| `perfect_total` | `n` perfect weeks, any order | `<member>|pw:<k>` | `once`, `every` |
| `fam_streak`, `fam_total` | as above, for the family week | `family|…` | `once`, `every` |
| `week` | `pct` 100/95/90/80 | `<member>|wk:<Monday>` | `period` |
| `month` | `pct` (perfect month = same rule as the badge) | `<member>|mo:<YYYY-MM>` | `period` |
| `badge` | `badge` key | `<member>|badge:<key>` | `once` |
| `chore` | `chore` id, optional `occ` | `occ:<occurrence id>` (no member: one award per to-do, whoever finishes it) | `each`, `once` |
| `count` | `n`, `count` all/req/vol/ontime; individual or family | `<who>|n:<k>` | `once`, `every` |
| `goal` | `n`, `label`; a parent sets progress | `<who>|goal:<k>` | `once`, `every` |

Limits: `freq.maxEach`, `freq.maxTotal` are checked **inside the insert** (`insert … select … where (select count(*) …) < max`), so concurrent requests can't exceed them.

Week rules are the app's own (`L.weekOutcome`): a chore belongs to the week of its original date, excused/paused chores don't count, a week is judged only after Sunday ends (household time zone), and "nothing due" or "pending" weeks neither add to nor break a run. A missed week starts a new run; repeat milestones count again from the new run (the run's first Monday is in the key).

## How awards happen (`reconcile`)

Runs inside `statsFor`, i.e. once per household change and once per new day (that is how Monday judges last week with no cron). It is idempotent.

1. `RW.candidates(reward, facts)` lists every award the chore records support, with the day each was earned (`qdate`). No gates.
2. `RW.payable` keeps those allowed **now**: rewards on, the reward `active`, its kind allowed by settings, the recipient eligible, and `qdate` within `[max(start_date, cfg.since), end_date]`.
3. New ones are inserted (`insert or ignore`), `approved` for automatic rewards (money is credited in the same batch) or `pending` for manual ones. A `canceled` chore award whose chore is done again comes back (same row, next `cycle`).
4. **Gates vs facts:** turning rewards off, pausing or archiving never takes anything back. Only lost facts do (a chore reopened or sent back, a past week corrected). Then: pending → `reversed` (chore: `canceled`); approved and unpaid → reversal line + `reversed`/`canceled`; **paid or received → `review`** with a flag, never deducted. The parent chooses Keep it or Take back (a reasoned `adjust` line).
5. Errors are caught and logged; chores keep working.

**Re-enabling:** `cfg.since` is set when rewards are turned on. Milestones reached while off are skipped, never paid later; progress itself keeps counting.

**Editing:** once a reward has been earned, its trigger, scope, kind and frequency are locked (the editor offers Duplicate). Name, amount, wording, eligibility, dates, limits and approval apply from then on. New rewards never start in the past.

## Life cycle

`pending` (needs approval) → `approved` → `fulfilled` (non-money) / paid (money, derived). Exceptions: `declined` (chore stays done), `reversed`, `canceled` (chore sent back; returns when redone), `review`.
Non-money: privileges and experiences show as "Ready to use"; the child taps **Use it** (`requested`), a parent marks it used or plans a date. Items are "received".
**Paid** is derived, not stored: payments are applied to the oldest money first (`paidByAward`), so partial payments need no bookkeeping.

## Money

- A payment is one statement that only inserts if the balance covers it, so a payment can't overdraw. Only an `adjust` with a reason can go below zero.
- `idem` (a request id from the app) makes payments, adjustments and hand-given rewards safe to retry.
- `/api/state` carries the last ~3 months of ledger lines; `GET /api/ledger?member=&before=YYYY-MM-DD` returns earlier months.

## Visibility and permissions (server-side)

- Rewards off: family screens get nothing; parents still see balances and items owed.
- Every reward action except `rw_request` (a child using their own reward) requires a parent session. A parent can't approve their own award.
- Money (balances, ledger, money awards) is sent only to parents, to the person after their PIN, or to other unlocked members if `peersMoney`.
- Others' rewards in progress / earned follow `peersAvail` / `peersEarned`. Notifications go only to their owner, and a locked screen gets none.

## Notifications

In-app, written with deterministic ids (`insert or ignore`), so each is sent once: earned, needs you (with a link to Admin), approved/declined (with reason), paid, bonus, planned, family reward earned, badge earned, budget 80%/100%, Monday recap. Read notifications are deleted after 30 days, unread after 60. Push notifications are a later phase.

## Recovery

- Code: revert the merge on `main`; the tables sit unused.
- Data: D1 Time Travel (any minute in the last 7 days on the free plan) or a Monday export (Actions › Weekly backup).
- Feature: Admin › Rewards › Settings › Rewards off hides everything and deletes nothing.

## Testing

`npm test` runs the engine and rules tests. For end to end: `npx wrangler d1 migrations apply family-chores --local`, `npx wrangler dev --port 8788`, then `python3 test/e2e/api_rewards.py` (51 checks), `api_concurrency.py`, and `ui_rewards.py off|on` (Playwright, phone and iPad sizes). The **Preview** workflow deploys the `rewards` branch to `family-chores-preview` on a fresh copy of the live database.
