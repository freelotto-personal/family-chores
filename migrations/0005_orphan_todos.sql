-- One-time cleanup: upcoming to-dos that belong to archived chores.
-- They came back when a pause was removed after the chore list had been replaced (fixed in the code alongside this).
-- Only untouched ones are removed: no steps checked, nothing waiting for approval. Past to-dos and history are kept.
DELETE FROM occurrences
WHERE status = 'open' AND due >= '2026-11-29' AND pending IS NULL
  AND NOT EXISTS (SELECT 1 FROM json_each(occurrences.subs) WHERE value = 1)
  AND chore_id IN (SELECT id FROM chores WHERE kind = 'recurring' AND status = 'archived');
UPDATE households SET version = version + 1;
