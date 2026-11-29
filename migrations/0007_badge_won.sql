-- Family "everyone reaches" milestones keep the day they were earned, so they stay earned (JSON map: achievement key -> date).
ALTER TABLE households ADD COLUMN badge_won TEXT;
UPDATE households SET version = version + 1;
