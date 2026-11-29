# Changelog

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
