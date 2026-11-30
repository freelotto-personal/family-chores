-- Finish goals: one-time goals with a finish date ("finish Wonder by Dec 20", "build a website").
-- mode 'week' is the original weekly goal; 'finish' counts to a total (target) or checks off steps.
ALTER TABLE goals ADD COLUMN mode TEXT NOT NULL DEFAULT 'week';
ALTER TABLE goals ADD COLUMN due TEXT;                       -- finish by (finish goals)
ALTER TABLE goals ADD COLUMN steps TEXT NOT NULL DEFAULT '[]'; -- [{t, d (date checked), lid (its log entry)}] when unit = 'step'
ALTER TABLE goals ADD COLUMN done TEXT;                      -- the day a finish goal was finished
