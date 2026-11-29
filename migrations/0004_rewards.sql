-- Rewards (see REWARDS.md). Additive only: existing rows are not touched, and rewards start switched off
-- because households.reward_cfg is NULL until a parent turns them on. No reward is created here.

ALTER TABLE households ADD COLUMN reward_cfg TEXT;   -- JSON settings; NULL = rewards off

-- What a parent configures.
CREATE TABLE rewards (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('money','experience','privilege','item','custom')),
  name TEXT NOT NULL,
  descr TEXT NOT NULL DEFAULT '',
  emoji TEXT NOT NULL DEFAULT '',
  img TEXT,                               -- small data: URL, like member photos
  cents INTEGER NOT NULL DEFAULT 0 CHECK (cents >= 0),
  scope TEXT NOT NULL CHECK (scope IN ('individual','family')),
  elig TEXT NOT NULL DEFAULT '{"k":"all"}',   -- JSON {k:'all'|'children'|'some', ids:[]}
  trig TEXT NOT NULL,                     -- JSON trigger, e.g. {"k":"streak","n":4}
  freq TEXT NOT NULL,                     -- JSON {k:'once'|'every'|'period'|'each', maxEach, maxTotal}
  start_date TEXT NOT NULL,               -- milestones reached before this day are never paid
  end_date TEXT,
  track_from TEXT,                        -- progress counts from this day; NULL = count existing progress
  approval TEXT NOT NULL DEFAULT 'auto' CHECK (approval IN ('auto','manual')),
  show_on_chore INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','archived')),
  version INTEGER NOT NULL DEFAULT 1,
  goal TEXT NOT NULL DEFAULT '{}',        -- JSON {recipient: progress} for hand-tracked goals
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX rewards_household ON rewards (household_id, status);

-- One row per reward earned. The terms are frozen in snap, so editing a reward never changes history.
CREATE TABLE reward_awards (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  reward_id TEXT NOT NULL,                -- a rewards.id, or 'manual' for a reward given by hand
  reward_version INTEGER NOT NULL DEFAULT 1,
  recipient TEXT NOT NULL,                -- a members.id, or 'family'
  akey TEXT NOT NULL,                     -- what it was earned for, e.g. 'vivi|run:2026-10-05|w8' or 'occ:<id>'
  qdate TEXT NOT NULL,                    -- the day it was earned (a week's Sunday, a completion day…)
  status TEXT NOT NULL CHECK (status IN ('pending','approved','declined','reversed','canceled','fulfilled','review')),
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '',
  cents INTEGER NOT NULL DEFAULT 0 CHECK (cents >= 0),
  why TEXT NOT NULL DEFAULT '',
  src_occ TEXT,                           -- the chore occurrence, for chore rewards
  cycle INTEGER NOT NULL DEFAULT 0,       -- bumped when a canceled award comes back (chore redone)
  requested TEXT, planned TEXT, fulfilled TEXT,
  decided TEXT, decided_by TEXT, note TEXT, flag TEXT,
  hist TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  UNIQUE (household_id, reward_id, akey)  -- the duplicate guard: the same thing can't be awarded twice
);
CREATE INDEX reward_awards_recipient ON reward_awards (household_id, recipient, status);
CREATE INDEX reward_awards_occ ON reward_awards (src_occ);

-- Money only. The balance is the sum of a member's lines; nothing here is ever edited or deleted.
CREATE TABLE reward_ledger (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id),
  cents INTEGER NOT NULL CHECK (cents <> 0),
  kind TEXT NOT NULL CHECK (kind IN ('award','payment','bonus','adjust','reversal')),
  award_id TEXT,
  cycle INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL,
  by_id TEXT,
  at TEXT NOT NULL,                       -- local date it applies to
  idem TEXT UNIQUE,                       -- request id from the app, so a double-tapped payment records once
  created_at TEXT NOT NULL,
  UNIQUE (award_id, kind, cycle)          -- an award is credited, or reversed, at most once per cycle
);
CREATE INDEX reward_ledger_member ON reward_ledger (household_id, member_id, at);
