-- Homebase: initial schema.
-- One household per deployment today; household_id is kept on every table so more could be added later.
-- Calendar dates are plain `date` values in the household's local timezone. Moments are timestamptz (UTC).
-- The Worker connects as the database owner. Row Level Security is enabled with no policies, so Supabase's
-- public anon/authenticated API keys can read nothing.

create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tz text not null default 'America/Chicago',
  passphrase_hmac text not null,
  rules jsonb not null default '{}'::jsonb,
  gen_through date,                       -- occurrences have been generated through this local date
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null check (length(name) between 1 and 40),
  role text not null default 'member' check (role in ('admin','member')),
  color text not null default '#2F6BD8',
  email text,
  target int not null default 60 check (target >= 0),
  active boolean not null default true,
  photo text,                              -- small JPEG data URL (about 30 KB), cropped in the browser
  pin_hmac text not null,                  -- HMAC-SHA256(PIN_PEPPER, household + PIN). Unique per household.
  sort int not null default 0,
  created_at timestamptz not null default now(),
  unique (household_id, pin_hmac)
);

create table devices (
  token_hash text primary key,             -- SHA-256 of the HttpOnly device cookie
  household_id uuid not null references households(id) on delete cascade,
  personal boolean not null default false, -- personal phones lock after 2 hours, shared devices per household rule
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);

create table sessions (
  token_hash text primary key,             -- SHA-256 of the HttpOnly session cookie
  device_hash text not null references devices(token_hash) on delete cascade,
  member_id uuid not null references members(id) on delete cascade,
  last_seen timestamptz not null default now()
);

create table auth_attempts (
  id bigserial primary key,
  scope text not null,                     -- 'pin-device' | 'pin-household' | 'passphrase'
  key text not null,
  at timestamptz not null default now()
);
create index auth_attempts_lookup on auth_attempts (scope, key, at);

create table chores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  kind text not null default 'recurring' check (kind in ('recurring','oneoff')),
  name text not null check (length(name) between 1 and 80),
  cat text not null default 'misc',
  min int not null default 10 check (min between 1 and 600),
  diff text not null default 'easy' check (diff in ('easy','medium','hard')),
  ins text not null default '',
  subs jsonb not null default '[]'::jsonb,  -- current list of step names
  rule jsonb not null,                      -- {k:'daily'} | {k:'weekly',d:[0..6]} | {k:'biweekly',d,anchor} | {k:'monthly',day} | {k:'once',date}
  who uuid references members(id) on delete set null,  -- manual assignment only; null = up for grabs (one-off)
  flex boolean not null default true,       -- false = fixed day, can't be moved, swapped or traded by members
  policy text not null default 'keep' check (policy in ('keep','supersede')),
  status text not null default 'active' check (status in ('active','archived')),
  start_date date not null,
  end_date date,
  gen_from date not null,                   -- never generate occurrences before this date (set on create/edit)
  claimable boolean not null default false, -- one-offs: anyone may claim
  required boolean not null default true,   -- one-offs given to someone: counts toward their streak
  created_at timestamptz not null default now()
);

create table occurrences (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  chore_id uuid not null references chores(id) on delete cascade,
  orig date not null,                       -- original scheduled date (decides the streak week)
  due date not null,                        -- current effective due date
  who uuid references members(id) on delete set null,
  orig_who uuid references members(id) on delete set null,
  status text not null default 'open' check (status in ('open','done','excused','canceled','superseded')),
  subs jsonb not null default '[]'::jsonb,  -- step progress, 0/1 per step
  snap jsonb not null,                      -- snapshot of name, min, diff, cat, ins, subs at generation time
  completed_at timestamptz,
  done_date date,
  completed_by uuid references members(id) on delete set null,
  on_time boolean,
  vol boolean not null default false,       -- bonus chore: never counts against a streak
  returned text,                            -- reason when a parent sent it back
  pending uuid,                             -- trade waiting on an answer
  hist jsonb not null default '[]'::jsonb,  -- human-readable history lines
  version int not null default 0,
  unique (chore_id, orig)
);
create index occurrences_window on occurrences (household_id, due);
create index occurrences_who on occurrences (household_id, who, orig);

create table trades (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  from_id uuid not null references members(id) on delete cascade,
  to_id uuid not null references members(id) on delete cascade,
  a uuid not null references occurrences(id) on delete cascade,
  b uuid not null references occurrences(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested','accepted','applied','declined','expired')),
  created_at timestamptz not null default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  to_id uuid references members(id) on delete cascade,  -- null = all administrators
  kind text not null,
  body text not null,                       -- small HTML fragment, values escaped by the server
  trade_id uuid references trades(id) on delete set null,
  unread boolean not null default true,
  created_at timestamptz not null default now()
);
create index notes_recent on notes (household_id, created_at desc);

create table activity (
  id bigserial primary key,
  household_id uuid not null references households(id) on delete cascade,
  who uuid references members(id) on delete set null,
  body text not null,                       -- small HTML fragment, values escaped by the server
  at timestamptz not null default now()
);
create index activity_recent on activity (household_id, at desc);

create table pauses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  who uuid references members(id) on delete cascade,     -- null = whole family
  label text not null,
  from_date date not null,
  to_date date not null check (to_date >= from_date),
  created_at timestamptz not null default now()
);

alter table households enable row level security;
alter table members enable row level security;
alter table devices enable row level security;
alter table sessions enable row level security;
alter table auth_attempts enable row level security;
alter table chores enable row level security;
alter table occurrences enable row level security;
alter table trades enable row level security;
alter table notes enable row level security;
alter table activity enable row level security;
alter table pauses enable row level security;
