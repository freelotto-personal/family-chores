-- Homebase: initial schema (Cloudflare D1 / SQLite).
-- One household per deployment today; household_id is kept on every table so more could be added later.
-- Calendar dates are 'YYYY-MM-DD' text in the household's local timezone. Moments are ISO-8601 UTC text.
-- JSON columns are TEXT holding JSON. Booleans are INTEGER 0/1. IDs are UUIDs made by the Worker.

CREATE TABLE households (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tz TEXT NOT NULL DEFAULT 'America/Chicago',
  passphrase_hmac TEXT NOT NULL,
  rules TEXT NOT NULL DEFAULT '{}',
  gen_through TEXT,                 -- occurrences have been generated through this local date
  swept TEXT,                       -- last local date the "replace with the next one" sweep ran
  version INTEGER NOT NULL DEFAULT 0, -- bumped on every change; lets idle screens skip reloading
  stats_cache TEXT,                 -- JSON of streaks/badge counts, valid for stats_key
  stats_key TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member')),
  color TEXT NOT NULL DEFAULT '#2F6BD8',
  email TEXT,
  target INTEGER NOT NULL DEFAULT 60,
  active INTEGER NOT NULL DEFAULT 1,
  photo TEXT,                       -- small JPEG data URL (about 30 KB), cropped in the browser
  pin_hmac TEXT NOT NULL,           -- HMAC-SHA256(PIN_PEPPER, household + PIN); unique per household
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE (household_id, pin_hmac)
);

CREATE TABLE devices (
  token_hash TEXT PRIMARY KEY,      -- SHA-256 of the HttpOnly device cookie
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  personal INTEGER NOT NULL DEFAULT 0, -- personal phones lock after 2 hours, shared devices per household rule
  created_at TEXT NOT NULL,
  last_seen TEXT NOT NULL
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,      -- SHA-256 of the HttpOnly session cookie
  device_hash TEXT NOT NULL REFERENCES devices(token_hash) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  last_seen TEXT NOT NULL
);

CREATE TABLE auth_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL,              -- 'pin-device' | 'pin-household' | 'passphrase'
  key TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX auth_attempts_lookup ON auth_attempts (scope, key, at);

CREATE TABLE chores (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'recurring' CHECK (kind IN ('recurring','oneoff')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  cat TEXT NOT NULL DEFAULT 'misc',
  min INTEGER NOT NULL DEFAULT 10 CHECK (min BETWEEN 1 AND 600),
  diff TEXT NOT NULL DEFAULT 'easy' CHECK (diff IN ('easy','medium','hard')),
  ins TEXT NOT NULL DEFAULT '',
  subs TEXT NOT NULL DEFAULT '[]',  -- current list of step names
  rule TEXT NOT NULL,               -- {k:'daily'} | {k:'weekly',d} | {k:'biweekly',d,anchor} | {k:'monthly',day} | {k:'once',date}
  who TEXT REFERENCES members(id),  -- manual assignment only; NULL = up for grabs (one-off)
  flex INTEGER NOT NULL DEFAULT 1,  -- 0 = fixed day: members can't move, swap or trade it
  policy TEXT NOT NULL DEFAULT 'keep' CHECK (policy IN ('keep','supersede')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
  start_date TEXT NOT NULL,
  end_date TEXT,
  gen_from TEXT NOT NULL,           -- never generate occurrences before this date (set on create/edit)
  claimable INTEGER NOT NULL DEFAULT 0,
  required INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE occurrences (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  chore_id TEXT NOT NULL REFERENCES chores(id) ON DELETE CASCADE,
  orig TEXT NOT NULL,               -- original scheduled date (decides the streak week)
  due TEXT NOT NULL,                -- current effective due date
  who TEXT REFERENCES members(id),
  orig_who TEXT REFERENCES members(id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','excused','canceled','superseded')),
  subs TEXT NOT NULL DEFAULT '[]',  -- step progress, 0/1 per step
  snap TEXT NOT NULL,               -- snapshot of name, min, diff, cat, ins, subs when generated
  completed_at TEXT,
  done_date TEXT,
  completed_by TEXT REFERENCES members(id),
  on_time INTEGER,
  vol INTEGER NOT NULL DEFAULT 0,   -- bonus chore: never counts against a streak
  returned TEXT,
  pending TEXT,                     -- trade waiting on an answer
  hist TEXT NOT NULL DEFAULT '[]',  -- human-readable history lines
  version INTEGER NOT NULL DEFAULT 0,
  UNIQUE (chore_id, orig)
);
CREATE INDEX occurrences_due ON occurrences (household_id, due);
CREATE INDEX occurrences_status ON occurrences (household_id, status, due);
CREATE INDEX occurrences_chore ON occurrences (chore_id, orig);

CREATE TABLE trades (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  from_id TEXT NOT NULL REFERENCES members(id),
  to_id TEXT NOT NULL REFERENCES members(id),
  a TEXT NOT NULL REFERENCES occurrences(id) ON DELETE CASCADE,
  b TEXT NOT NULL REFERENCES occurrences(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','accepted','applied','declined','expired')),
  created_at TEXT NOT NULL
);
CREATE INDEX trades_recent ON trades (household_id, created_at);

CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  to_id TEXT REFERENCES members(id),  -- NULL = all administrators
  kind TEXT NOT NULL,
  body TEXT NOT NULL,               -- small HTML fragment; values escaped by the Worker
  trade_id TEXT REFERENCES trades(id) ON DELETE SET NULL,
  unread INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE INDEX notes_recent ON notes (household_id, created_at);

CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  who TEXT REFERENCES members(id),
  body TEXT NOT NULL,               -- small HTML fragment; values escaped by the Worker
  at TEXT NOT NULL
);
CREATE INDEX activity_recent ON activity (household_id, at);

CREATE TABLE pauses (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  who TEXT REFERENCES members(id),  -- NULL = whole family
  label TEXT NOT NULL,
  from_date TEXT NOT NULL,
  to_date TEXT NOT NULL CHECK (to_date >= from_date),
  created_at TEXT NOT NULL
);
