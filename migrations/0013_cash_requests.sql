-- A kid asking to cash out part of their balance. A parent pays it (a 'payment' ledger line) or says not now.
CREATE TABLE cash_requests (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id),
  cents INTEGER NOT NULL CHECK (cents > 0),
  status TEXT NOT NULL CHECK (status IN ('pending','paid','declined')),
  created_at TEXT NOT NULL,
  decided TEXT,
  by_id TEXT
);
CREATE INDEX cash_requests_hh ON cash_requests (household_id, status);
