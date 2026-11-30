-- Goals: self-improvement kids track toward a weekly target (minutes, sessions or pages). Never "late", never part of chores.
CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  who TEXT NOT NULL,                 -- the kid (or parent) the goal belongs to
  kind TEXT NOT NULL DEFAULT 'other',-- read, music, sport, learn, art, move, other (goal achievements count by kind)
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '🌱',
  unit TEXT NOT NULL DEFAULT 'min',  -- min, session, page
  target INTEGER NOT NULL,           -- per week
  smin INTEGER NOT NULL DEFAULT 0,   -- for sessions: suggested minimum minutes (a guide, not a timer)
  ask TEXT NOT NULL DEFAULT '',      -- optional question when logging
  why TEXT NOT NULL DEFAULT '',      -- a kid's reason when suggesting it
  status TEXT NOT NULL,              -- pending, active, paused, ended, removed (an idea a parent said "not now" to)
  start_date TEXT NOT NULL,          -- weeks count from here
  ended TEXT,                        -- date it ended
  until TEXT,                        -- paused until (optional)
  pauses TEXT NOT NULL DEFAULT '[]', -- [{from,to}] weeks inside a pause never break a streak
  by_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX goals_hh ON goals(household_id, who);
CREATE TABLE goal_logs (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  goal_id TEXT NOT NULL,
  date TEXT NOT NULL,
  amt INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by_id TEXT,
  at TEXT NOT NULL
);
CREATE INDEX goal_logs_goal ON goal_logs(goal_id, date);
CREATE INDEX goal_logs_hh ON goal_logs(household_id, date);
-- Goals are a household setting (off for new families). This household asked for it, so it starts on here.
UPDATE households SET rules = json_set(coalesce(rules, '{}'), '$.goals', json('true')), version = version + 1;
