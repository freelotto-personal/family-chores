# Changelog

## 0.3.1 — 2026-11-29
- Schedule board (Admin › Chores): change the days and person for many chores on one screen, see minutes per person per day as you go, and save once, starting next Monday or today. Upcoming to-dos are rebuilt; moved, traded or started ones are kept.
- Admin › Chores lists active chores first; archived ones load 20 at a time on request.
- Recently completed (Admin › Overview) with Send back; sending back a chore from a finished week keeps that week's results unless you choose otherwise.
- Printable chart: PDF + share sheet on iPhone/iPad, print dialog elsewhere.

## 0.3.0 — 2026-11-29
- **Rewards** (optional, off until a parent turns it on): money, experiences, privileges, items and custom rewards for streaks, perfect weeks, months, badges, bonus chores, chore counts, hand-tracked goals and family goals. Approval queue on the Admin overview, a money ledger with payments and corrections, "ready to use" rewards, a Rewards page per child with balance and money history, and reward tags on chores. See REWARDS.md.
- Badges are now defined on the server (same thresholds and look).
- Sending a chore back: write your own reason; the child sees who sent it back and why; a redo by Sunday still counts as on time.
- Notifications: private to each person (none on a locked screen), buttons that go where the action is, old ones cleared after 30/60 days, and parents are only told about late or extra chores.
- "Bonus" tag on extra chores renamed "Extra chore".
- Preview workflow: the `rewards` branch deploys to a test copy running on a copy of the live database.

## 0.2.0 — 2026-11-29
- Moved the database from Supabase Postgres to Cloudflare D1. Setup no longer needs a Supabase account or a DATABASE_URL secret, and the deploy creates the database automatically.
- Idle screens only reload when something changed. Streak stats are cached between changes.
- Weekly database export workflow (artifact kept 90 days).

## 0.1.0 — 2026-11-29
First live version.

- Household setup screen, device passphrase, PIN unlock with auto-lock (5 minutes shared, 2 hours personal), rate limiting.
- Family dashboard, individual dashboards, weekly schedule (agenda on phones, grid on desktop), achievements, weekly report, workload balance, printable chart.
- Recurring chores (daily, weekly on chosen days, every other week, monthly) with steps, instructions, fixed or flexible days, and a "replace if missed" option.
- One-time chores, either up for grabs or given to one person (required or bonus).
- Move, swap and trade (with optional parent approval). Parent tools: excuse, reopen, send back, give to someone for a day, reset steps.
- Pauses and vacation mode. Profile photos. In-app notifications. Activity log for parents.
- Installable PWA (manifest, icons, service worker that never caches household data). Light and dark mode.
- Not yet: email (ZeptoMail), photo proof of chores.

## Unreleased
- Up for grabs: choose who can grab it, Kids (the default), Anyone, or just the people you tap (e.g. Vivi and Ella). Only they see the Claim button, the server refuses anyone else, and the chore's reward follows the same list. Existing grabs stay open to anyone.
- Bonus chore tags say who can earn the bonus in plain words: "Kids only" or "Only Vivi and Ella" (was "Only Each child, separately").
- Space between the "things need you" card and the card below it.
- Demo site: a "Demo site" workflow builds the Vogt family with six weeks of history (streaks, badges, rewards, balances, money history, store items, goals and cheers) and deploys it to family-chores-demo, separate from the live site and the test copy.
- One look for picking an area and minutes: the one-time chore sheet and the chore editor now use the same Area chips and minute chips (plus a number box) as the add-chore wizard, and the "area" badge uses Area chips too. No more Category dropdowns.
- Adding a repeating chore: the Area chips start at the beginning instead of jumping to Other at the end.
- Schedule: filtered to one person, the add cards say "Add a chore for Vivi today" and open the add sheet already set to that person.
- Family streak card says "not on track" instead of "not this week".
- Achievements: a kid's person chips stay at the top of the Chores section whoever they're looking at (tapping your own no longer moves the row to the bottom).
- Up for grabs chores now also show on a kid's My Chores, with a Claim button, as soon as they're available.
- Phone alerts vs. in-app notifications: the row reads "Get phone alerts on your lock screen · Set up" (then "Phone alerts are on · Settings"); the sheet is titled Phone alerts and says everything always shows in the app; the switches are "Send phone alerts for".
- Notification settings moved off the Notifications page into their own sheet, opened from one slim row at the top: "Turn on notifications for this phone · Set up" until it's on, then "Notifications are on for this phone · Settings". Wording says "notified", not "buzz". Kids reach theirs the same way.
- Navigation: the current-tab tint is neutral for everyone, and tabs size to their labels so the tint covers the whole word (e.g. Achievements).
- Calmer navigation: no white edges or highlight lines; the current tab is a soft tint in the signed-in person's color (neutral when locked), with a colored icon and label.
- The current-tab pill slides to the new tab with a little spring when you switch pages (off for people who turn on Reduce Motion).
- Phone navigation is a floating glass pill (blurred, translucent, inset from the edges) with the current tab in its own lighter pill. The back-to-top arrow matches.
- Checking steps and chores is instant: it shows the moment you tap and saves in the background (one at a time, in order), with Undo as before. A failed save is undone with a message. The server answers these taps with a short "saved" and the app refreshes once they settle.
- A parent ticking the steps of someone else's chore no longer finishes it on the last step: the button becomes "Mark Vivi's chore done". Kids (and parents on their own chores) still finish with the last step.
- Parents checking off someone else's chore from a list tap twice: the circle becomes "Mark Vivi's done?" (resets after a few seconds). Your own chores stay one tap. Undo is still on the Done message.
- A person's page (parents): "+ Add a chore for Vivi" under Today, with Just this once or It repeats. Replaces the old "One-time chore" link.
- Rows that scroll sideways (name filters, chips, the person switcher) keep their place when you tap one, and the one you picked stays in view, instead of jumping back to the start.
- Schedule board: "+ Add a chore for Vivi" under each person (people with no chores show too). It opens New chore with that person picked; unsaved board changes stay put.
- Schedule: an "+ Add a chore on Thursday" row under each day (parents) to add a chore that day: just this once, or repeating (daily, some days each week, every other week, monthly) starting that day.
- New chore: pick several people (or All kids / Everyone) and each gets their own copy. Editing one offers "Also apply these changes to …" for the others.
- Cheers and goal-entry reactions show the moment you tap; saving happens in the background (undone with a message if it fails).
- Cheers (❤️ 🎉 👏) on real moments: parents tap ♡ on a finished chore; anyone can cheer an earned achievement; parents cheer a finished goal or its latest milestone (kids can cheer a parent's). One bundled notification per person per day ("Dad sent you 3 cheers today").
- Parents can set goals for themselves ("Lead by example" on their own page). Parents' goals are visible to the whole family, kids can cheer their entries (❤️ 🎉 👏), and parents earn goal achievements too. Kids' goals stay private to them and parents.
- On someone's page (from Family), a row of everyone at the top: tap to jump to another person, with how many chores they have left today (or ✓).
- Page header date is shorter: "Monday, Nov 30", and "Mon, Nov 30" on phones, so it stays on one line.
- Kids land on My Chores: when they unlock from the Family screen, and when they open the app already signed in on their own phone. Unlocking mid-action keeps them where they were; shared screens still rest on Family.
- Parents stay on Family, with the "Something needs you" bar moved to the top.
- Store is products only (no gift cards): saving for something real is the point.
- Rewards setting "How kids can use their money": Cash or store (kids can Ask to cash out; parents tap Paid once handed over) or Store only.
- Rewards store ("Saving for"): parents paste a product link (photo, name and price filled in when the store shares them) ; kids can ask for something too. A savings bar shows how close they are; when the balance covers it they redeem it (the price comes off their balance), and parents get Buy it ↗ → Mark ordered → Delivered, or Refund. Kids never see the outbound link. Product photos load through the app.
- Header: a kid's reward balance now sits inside their profile button (tap the amount for rewards, the lock still locks), and page titles get a little smaller on small phones, so long titles like "Achievements" no longer run under the buttons.
- Rewards on one-time and bonus chores offer every reward type (money, experience, privilege, item, custom), and editing keeps the reward's own type.
- One-time and bonus chores can carry a reward right when you make them (money or a prize, paid right away or after a parent checks). Editing or removing the chore keeps its reward in step. The regular chore editor shows any bonus linked to that chore, with a Change button.
- Practice timer on minute goals: ▶ Start, then Done fills in the minutes (survives closing the app on that device).
- Sessions can be named (practice, lesson, class, run, game): "+1 practice", "3 of 10 classes".
- Parents can react ❤️ 🎉 👏 to a goal entry; the kid sees it and gets a note.
- Goal cards get a third button: "+ Other" opens the log with the number box ready. Book goals ask "What page are you on?" (or "What chapter did you finish?") and work out how much was read.
- Finish goals for books can count chapters as well as pages ("About 1 chapter a day to finish on time").
- A goal with nothing logged is deleted outright ("Delete goal"), not kept under Past goals. Goals with history still "End goal" and stay in Past goals.
- Finish goals: one-time goals with a finish date ("Finish Wonder by Dec 20", "Build a website"). Count to a total (pages, sessions, minutes) or check off steps; a pace line shows what it takes to finish on time; finishing celebrates and moves it to Past goals; a missed date just says keep going (parents can move it). New goal achievements: Finisher and Right on time.
- The goal wizard asks "Every week" or "Finish something" first, and the goal name can be changed (it no longer has to be the built-in name).
- Fix: the "Homebase was updated · Refresh" button did nothing on iPhone (it waited on a service-worker check that can stall). It now reloads within a second, shows "Refreshing…", and sits at the top of the screen so toasts never cover it.
- Sheets keep their scroll position when they update (e.g. "Tap again to remove it" stays in view).
- Buttons show a spinner while their action is saving (small buttons and switches pulse).
- One-time and bonus chores can be edited or removed: tap one in Admin › Chores or Up for grabs, or use Edit on its to-do. "Open for claiming" moved into that sheet.
- The back-to-top arrow only shows while scrolling up, then fades, so it no longer covers switches.
- Open apps refresh themselves after an update (when they come back on screen, or within a minute while open), never mid-task; a small "Homebase was updated · Refresh" bar appears if someone is busy. The current screen is kept. Deploys stamp /version.json.
- New chore and New reward are now short steps (chore: what → who → how often → how big; reward: what → who → what earns it → how often / approval, with a preview). "More options" opens the full form; editing keeps the full form. Reward triggers say "in a row" vs "in total".
- Fix: the X on reward sheets now closes them (it only closed by tapping outside). Pause chores has an Everyone choice, and keeps your dates and reason when you change whose chores.
- Parents get a + in the header (any page) to add a chore, one-time chore, achievement, goal for a kid, reward or pause, or open the schedule board. Schedule has Edit schedule / New chore; Achievements has Add next to Edit.
- Achievements: "Make your own" is now four short steps (who earns it → for what → how many, with Easy / A stretch / Big goal → name it, with a live preview). Editing an existing achievement keeps the one-page form.
- Every sheet keeps its main buttons pinned to the bottom while it scrolls.
- Chore editor: Save is always in reach (a pinned Cancel / Save bar on phones and tablets; the side panel on wide screens).
- Admin › Settings › Start fresh: shows what will be erased (to-dos done or missed, trades, notifications, activity, goal entries, rewards earned) and what is kept, then starts every current chore and goal on day one (today or tomorrow) after a confirmation.
- **Push notifications** (More › Notifications › Notifications on this phone). Each person turns them on for their own phone (iPhone: Homebase must be on the Home Screen, iOS 16.4+) and picks what buzzes.
  - Kids: daily 6 pm reminder when chores are left that day, chores sent back, trades, rewards, goals, new badges. Parents: things that need them (on), kids' progress and the weekly recap (off by default).
  - Quiet hours 8:30 pm – 7:00 am household time: held notifications go out after 7 (several at once arrive as one). Already-read notifications never buzz.
  - Sent straight from the Worker (Web Push with VAPID, encrypted per RFC 8291); the signing key is created on first use and kept in D1. A scheduled job runs every 15 minutes. Tapping a notification opens the right screen; the app icon shows the unread count where supported.
  - The test copy never copies the family's phone sign-ups, so it can't buzz real phones. (migration 0009)
- Sheets close with a swipe down (grab bar, header, or anywhere once scrolled to the top); the page underneath no longer scrolls. Parents get an Edit button on a chore's and a goal's sheet.
- **Goals** (Admin › Settings › Goals for kids; on for this family, off for new ones): kids' self-improvement — reading, practice, learning — tracked toward a weekly target in minutes, sessions (with an optional minimum length) or pages. Never late or missed, never part of chore streaks, workload, trades or rewards-per-minute.
  - Kids suggest goals in four steps (kind → which one + emoji → how much → why); parents say yes, change it first, or "not now". Parents can add goals too, log for younger kids, pause for the off-season (paused weeks never break a streak) and end a goal (its history is kept under Past goals).
  - Goal cards: weekly ring, quick +15/+30 min or +1 session, own streak, next milestone. Goal sheet: lifetime totals, built-in milestones (100 → 10,000 minutes; 10 → 500 sessions; 4 → 52-week streaks), week circles by month, recent entries with notes.
  - Goal achievements: minutes or sessions of a kind of goal, weeks a goal was met, goal streak, and the family milestone "every kid meets a goal the same week". Goal badges only show for kids with that kind of goal.
  - Privacy: only the kid and parents see a kid's goals. Parents' Overview has a "Goals this week" check-in and a nudge for goals with nothing logged in 2 weeks.
  - Notifications for ideas, answers, goals added, paused/resumed, goal met for the week, milestones and kids' notes; handling an idea clears its note.
- Achievements page: labelled sections (Chores, Goals, Family) with jump links; a kid sees their own sections first. Rewards are linked rather than repeated. Admin › Achievements has Chores/Goals tabs.
- One "N things need you" banner for parents on the Family page (rewards and goal ideas). One-time chore button moved into the Today header. Back-to-top button on long pages.
- Fix: a pause resumed the same day no longer counts as paused. (migration 0008)
- "Family goals" on the home page is now "Family rewards", so "goals" can mean kids' own goals.
- The bell count drops as soon as a parent handles a reward: approving, declining, reviewing, planning or marking it used marks its "A reward needs you" note read for every parent.
- Adding an achievement starts with a gallery of ready-made ideas (built from the family's own chores; one tap adds it). "Make your own" reads as a sentence: who earns it (Each person, Every kid, Everyone, The family) + what for, with a live preview and an automatic name.
- Family milestones can be "Everyone reaches…": every kid (or everyone, parents too) reaches a personal measure, like a 4-week streak or 10 laundry chores. Earned the day the last person gets there and kept from then on; kids see how many are there, parents also see who's left; everyone gets a note when it's earned. The editor warns when someone doesn't have the chore it counts. (migration 0007)
- Achievements are now the family's own: Admin › Achievements lets parents add, edit, remove and reorder personal badges and family milestones, and pick any emoji. New things to count: chores on time, hours of help, chores in one area, or how many times one chore is done; family milestones for chores, hours, perfect weeks and streaks together. Progress is recounted from past chores. A badge that a reward uses can't be removed until that reward is archived. (migration 0006)
- Schedule board: "New chore" button (pre-filled with the person you're filtered to); the board now opens from Workload balance and returns there when closed or saved.
- Fix: removing a pause no longer brings back to-dos for chores that were archived, replaced or moved to someone else while the pause was on. One-time cleanup removes the leftover to-dos (migration 0005).
- Workload balance is parents-only, and its Assignments table is replaced by a card that opens the schedule board.
- Schedule board shows weekly balance against targets, with each person’s change in the save bar as you edit.
- Admin › Chores › Import spreadsheet: upload a CSV of chores (template in docs/homebase-chores-template.csv), match names to family members, get a one-time suggested fair split by weekly minutes targets, then add to or replace current chores from today or next Monday. Nothing is saved until Import; the suggestion never rotates chores later.
