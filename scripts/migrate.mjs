// Applies migrations/*.sql in order, once each. Runs in GitHub Actions before every deploy.
import postgres from 'postgres';
import { readdirSync, readFileSync } from 'node:fs';
const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set'); process.exit(1); }
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { prepare: false, max: 1, ssl: local ? false : 'require', onnotice: () => {} });
try {
  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`alter table schema_migrations enable row level security`;
  const done = new Set((await sql`select name from schema_migrations`).map(r => r.name));
  for (const f of readdirSync(new URL('../migrations', import.meta.url)).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(f)) continue;
    const text = readFileSync(new URL(`../migrations/${f}`, import.meta.url), 'utf8');
    await sql.begin(async tx => { await tx.unsafe(text); await tx`insert into schema_migrations (name) values (${f})`; });
    console.log(`applied ${f}`);
  }
  console.log('migrations up to date');
} finally { await sql.end(); }
