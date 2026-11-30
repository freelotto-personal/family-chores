-- What one session of a goal is called ("class", "practice", "lesson"); blank means "session".
ALTER TABLE goals ADD COLUMN sname TEXT NOT NULL DEFAULT '';
-- A parent's reaction to a logged entry (an emoji), and who reacted.
ALTER TABLE goal_logs ADD COLUMN react TEXT;
ALTER TABLE goal_logs ADD COLUMN react_by TEXT;
