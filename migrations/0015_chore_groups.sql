-- Chores made together for several people ("Clip nails" for each kid) share a group, so a later change can be applied to all of them.
ALTER TABLE chores ADD COLUMN grp TEXT;
