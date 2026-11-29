-- Where a notification's button goes (e.g. 'occ:<id>', 'admin', 'rewards'). Additive; old notes stay NULL.
ALTER TABLE notes ADD COLUMN link TEXT;
