-- Push notifications to phones (Web Push). Each person turns them on on their own phone.
CREATE TABLE push_subs (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,  -- one phone/browser; if someone else turns it on there, it moves to them
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  ua TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  last_ok TEXT,
  fails INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX push_subs_member ON push_subs(member_id);
-- one-off sends (the 6 pm reminder), so a push never goes twice
CREATE TABLE push_sent (key TEXT PRIMARY KEY, at TEXT NOT NULL);
-- which kinds of pushes each person wants (null = the defaults)
ALTER TABLE members ADD COLUMN push_prefs TEXT;
-- every notification is offered to push once; ones that already exist are treated as handled
ALTER TABLE notes ADD COLUMN pushed INTEGER NOT NULL DEFAULT 0;
UPDATE notes SET pushed = 1;
CREATE INDEX notes_unpushed ON notes(pushed, created_at);
-- the app's own push signing key, created on first use (kept with the phone sign-ups it's used with)
CREATE TABLE app_keys (name TEXT PRIMARY KEY, value TEXT NOT NULL, created_at TEXT NOT NULL);
