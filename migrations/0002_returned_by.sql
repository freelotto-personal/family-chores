-- Who sent a chore back to redo, so the child sees "Mom sent this back". Additive; existing rows stay NULL.
ALTER TABLE occurrences ADD COLUMN returned_by TEXT;
