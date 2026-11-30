-- The rewards store: things a kid is saving for (a product link or a gift card).
-- Redeeming takes the price out of their balance as a 'payment' ledger line; a parent then buys it outside the app.
CREATE TABLE store_items (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  for_id TEXT NOT NULL REFERENCES members(id),
  kind TEXT NOT NULL DEFAULT 'item' CHECK (kind IN ('item','gift')),
  name TEXT NOT NULL,
  url TEXT,                 -- where a parent buys it (kids never get the link)
  img TEXT,                 -- the product photo's address; the app shows it through /api/store/img/<id>
  site TEXT,                -- the store's name or domain, for display
  cents INTEGER NOT NULL CHECK (cents > 0),
  status TEXT NOT NULL CHECK (status IN ('idea','active','redeemed','ordered','done','removed')),
  why TEXT,                 -- a kid's reason when they suggest it
  by_id TEXT,
  ledger_id TEXT,           -- the payment line written when it was redeemed
  created_at TEXT NOT NULL,
  redeemed TEXT, ordered TEXT, done TEXT
);
CREATE INDEX store_items_hh ON store_items (household_id, status);
