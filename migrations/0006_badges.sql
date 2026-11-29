-- Household achievements: NULL means the standard set; otherwise a JSON list the parents edited (see src/rewards.ts BADGE defaults).
ALTER TABLE households ADD COLUMN badge_cfg TEXT;
UPDATE households SET version = version + 1;
