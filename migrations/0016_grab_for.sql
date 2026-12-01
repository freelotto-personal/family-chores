-- Who can claim an up-for-grabs chore: JSON {"k":"children"} or {"k":"some","ids":[...]}; NULL = anyone.
ALTER TABLE chores ADD COLUMN grab TEXT;
UPDATE households SET version = version + 1;
