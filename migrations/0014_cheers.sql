-- Cheers: a positive emoji on a moment: a finished chore (parents), an earned achievement (anyone),
-- a goal finish or milestone (parents; kids for a parent's goal). One cheer per person per moment.
CREATE TABLE cheers (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('chore','badge','goal')),
  target TEXT NOT NULL,      -- occurrence id; "<badge key>:<member id>"; "<goal id>:<moment>"
  owner_id TEXT NOT NULL REFERENCES members(id),
  by_id TEXT NOT NULL REFERENCES members(id),
  emoji TEXT NOT NULL,
  label TEXT NOT NULL,       -- what it was for, for the notification ("Dishes")
  at TEXT NOT NULL,          -- household date
  created_at TEXT NOT NULL,
  UNIQUE (household_id, kind, target, by_id)
);
CREATE INDEX cheers_hh ON cheers (household_id, at);
