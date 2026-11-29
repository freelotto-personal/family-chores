# Business rules

These are the household rules the Worker enforces. The client mirrors some of them only to show friendly messages.

## Assignment
- Chores are assigned only by a parent (when creating or editing a chore, or from the Workload screen). The app never assigns, rotates or redistributes chores, and that includes when someone is paused or deactivated.
- An occurrence changes owner only through: a parent's "Give to…" (that one day only), an accepted trade, or a parent changing the recurring owner (applies from today on).
- Deactivating a member removes their untouched future open chores. Their history stays.

## Completion
- Honor system: no approval needed.
- `on_time` = completed on or before the occurrence's effective due date, in household-local time.
- A chore with steps completes automatically when the last step is checked.
- A completion uses optimistic locking (`version`), so two taps can't produce two completions.
- The person who completed a chore can undo it within 3 minutes. Parents can reopen it any time, or send it back with a reason (steps reset, a note goes to the owner).

## Overdue and "replace with the next one"
- Overdue is calculated, not stored: `status = open` and `due < today`.
- **Sent back to redo:** when a parent returns a completed chore (with a quick or written reason the child sees), it can be redone on time until the end of its original week (Sunday), as long as the first try was on time. It isn't overdue, and isn't replaced by the next one, until that Sunday has passed. Reopening without a reason does not get this grace.
- **Sending back a chore from a finished week** (after its Sunday): that week keeps its results (streak, perfect weeks, badges, rewards). The child gets a separate redo as an extra chore today, with the reason and who sent it. A parent can choose "Also count that week as missed" instead, which reopens the original chore: the week becomes missed, unpaid rewards from it are taken back and paid ones are flagged for review. A chore can only be sent back once this way.
- Per chore, a parent chooses **Keep both** (default) or **Replace**. With Replace, an overdue occurrence becomes `superseded` once a newer one of the same chore is due. It stays in history.

## Schedule changes (defaults in brackets, all set in Admin → Settings)
- Members may move their own flexible chores to today or later [on], within the chore's original week [cross-week off].
- Late chores can't be moved by members [off], so lateness can't be erased.
- Fixed chores can't be moved, swapped or traded by members.
- A swap exchanges the dates of two of the same person's open chores in the same week.
- A trade needs the other person to accept [always]. A parent's approval is optional [off]. Half-done chores can't be traded [off]. Trades swap owners for those two occurrences only and are checked again at apply time. If either chore has changed, the trade is canceled.
- Parents can override everything.

## Streaks
- Weekly, Monday to Sunday. An occurrence counts in the week of its **original** date, so a legitimate move never changes which week it belongs to.
- Eligible: required (non-bonus) occurrences, not excused or canceled.
- **Perfect week:** at least one eligible chore, and all of them done on time.
- **Missed:** anything late, still open after its due date, done late, or replaced (unless the "replaced counts as missed" setting is off).
- Weeks with nothing eligible neither add to nor break a streak. The current week only counts once it's over.
- **Family perfect week:** nobody missed and at least one person was perfect.
- Everything is recomputed from records on every load, so reopening or excusing an old chore corrects streaks automatically.

## Bonus and one-time chores
- One-time chores can be posted **up for grabs** (first to claim gets it; it never counts against anyone) or **given to one person**. A parent chooses whether that one is *Required* (counts toward their streak) or a *Bonus* (doesn't).
- Claiming is a single conditional update, so two people can't claim the same chore.

## Badges
Calculated from records: total chores (1/25/50/100/250/500), first perfect week, best streak 4/8/12, perfect calendar month, team player (5 trades or bonus chores), early bird (10 chores done a day or more early). No leaderboards.

## Notifications
- In-app only (push comes later). Notifications are private: each person sees only their own after entering their PIN, and a locked screen shows none.
- Parents are told about late and extra-chore completions only; on-time regular chores go to the activity feed.
- Read notifications are deleted after 30 days, unread ones after 60, during the daily cleanup.
