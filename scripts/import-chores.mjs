// Imports the family's chore schedule from a CSV into D1.
//   node scripts/import-chores.mjs data/chores.csv --remote [--replace]
//   (use --local to test against the local dev database)
// CSV columns: Chore, Family Member, Day, Frequency. A row with only "Chore" filled is a step of the chore above it.
// --replace archives every active recurring chore first and cancels its open to-dos; completed history is kept.
// Without --replace, a chore is skipped if that person already has an active one with the same name.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const args = process.argv.slice(2);
const target = args.includes('--local') ? '--local' : '--remote';
const replace = args.includes('--replace');
const file = args.find(a => !a.startsWith('--')) || 'data/chores.csv';

// ---- CSV ----
function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}
const DAYS = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };
const dayOf = (s) => DAYS[s.toLowerCase().replace(/[^a-z]/g, '').slice(0, 3)];
// Estimates for the workload view (category, minutes, difficulty). Anything not listed: misc, 15 min, easy.
const EST = {
  'take out garbage': ['garbage', 10, 'easy', false], 'take out recycling': ['garbage', 10, 'easy', false],
  'clean the gym': ['misc', 30, 'medium'], 'clean the main shower': ['bathroom', 20, 'medium'], 'clean bedroom': ['bedroom', 20, 'medium'],
  'wash laundry': ['laundry', 15, 'easy'], 'put laundry away': ['laundry', 15, 'easy'], 'clean basement': ['misc', 45, 'hard'],
  'dust high ledges throughout house': ['living', 30, 'medium'], 'deep clean coffee station': ['kitchen', 20, 'medium'],
  'clean fireplace room': ['living', 45, 'hard'], 'clean kitchen': ['kitchen', 60, 'hard'], 'clean main bathroom tub': ['bathroom', 20, 'medium'],
  'clean main bathroom': ['bathroom', 30, 'hard'], 'clean laundry room': ['laundry', 15, 'easy'],
  'clean stainless steel appliances': ['kitchen', 15, 'easy'], 'wipe down kitchen edges': ['kitchen', 15, 'easy'],
  'clean front entry': ['misc', 25, 'medium'], 'clean tv room': ['living', 20, 'medium'], 'vacuum all stairs and hallway': ['living', 20, 'medium'],
  'clean basement bedroom': ['bedroom', 20, 'medium'], 'clean back entry bathroom': ['bathroom', 25, 'medium'],
  'clean dining room': ['living', 45, 'hard'], 'clean pantry': ['kitchen', 25, 'medium'],
};
const ALIASES = { brandon: ['brandon', 'dad'], sarah: ['sarah', 'mom'], vivi: ['vivi', 'viv', 'vivian'], ella: ['ella'], vince: ['vince', 'vinny', 'vincent'] };
const DEFAULT_DAY = 2; // Wednesday, for rows that give a person but no day

const rows = parseCsv(readFileSync(file, 'utf8'));
const header = rows.shift().map(h => h.toLowerCase());
const col = (name) => header.findIndex(h => h.startsWith(name));
const [cChore, cWho, cDay, cFreq] = [col('chore'), col('family'), col('day'), col('freq')];
const plan = [], notes = [];
for (const r of rows) {
  const name = r[cChore], who = r[cWho] || '', day = r[cDay] || '', freq = (r[cFreq] || '').toLowerCase();
  if (!name) continue;
  if (!who) { if (!plan.length) throw new Error(`Step "${name}" has no chore above it`); plan.at(-1).subs.push(name); continue; }
  let d = day ? dayOf(day) : undefined;
  if (day && d === undefined) throw new Error(`Can't read the day "${day}" for ${name}`);
  if (d === undefined) { d = DEFAULT_DAY; notes.push(`${who}: "${name}" had no day, set to Wednesday`); }
  let rule;
  if (freq.startsWith('daily')) rule = { k: 'daily' };
  else if (freq.startsWith('month')) rule = { k: 'monthly', nth: 1, weekday: d };
  else if (freq.includes('other') || freq.startsWith('bi')) rule = { k: 'biweekly', d: [d] };
  else { rule = { k: 'weekly', d: [d] }; if (!freq) notes.push(`${who}: "${name}" had no frequency, set to weekly`); }
  const [cat, min, diff, flex] = EST[name.toLowerCase()] || ['misc', 15, 'easy'];
  plan.push({ name, who: who.toLowerCase(), rule, cat, min, diff, flex: flex !== false, subs: [] });
}

// ---- D1 ----
const wrangler = (...a) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'family-chores', target, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const query = (sql) => { const raw = wrangler('--json', '--command', sql); const out = JSON.parse(raw.slice(raw.search(/^[\[{]/m))); return (Array.isArray(out) ? out[0] : out).results; };
const q = (v) => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

const hh = query('select id, tz from households order by created_at limit 1')[0];
if (!hh) throw new Error('No household yet. Finish the setup screen first.');
const members = query(`select id, name from members where household_id = '${hh.id}' and active = 1`);
const idFor = {};
for (const key of new Set(plan.map(p => p.who))) {
  const names = ALIASES[key] || [key];
  const m = members.find(m => names.includes(m.name.trim().toLowerCase()));
  if (!m) throw new Error(`Couldn't match "${key}" to a family member. Members are: ${members.map(m => m.name).join(', ')}`);
  idFor[key] = m.id;
}
const today = new Intl.DateTimeFormat('en-CA', { timeZone: hh.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const now = new Date().toISOString();
const admin = idFor.brandon || members[0].id;

const sql = [];
if (replace) {
  sql.push(`update occurrences set status = 'canceled', pending = NULL, hist = json_insert(hist, '$[#]', 'Replaced by the new chore schedule')
    where household_id = ${q(hh.id)} and status = 'open' and chore_id in (select id from chores where household_id = ${q(hh.id)} and kind = 'recurring' and status = 'active');`);
  sql.push(`update occurrences set status = 'canceled', hist = json_insert(hist, '$[#]', 'Replaced by the new chore schedule')
    where household_id = ${q(hh.id)} and status = 'excused' and due >= ${q(today)} and exists (select 1 from json_each(occurrences.hist) where value like 'Paused: %')
    and chore_id in (select id from chores where household_id = ${q(hh.id)} and kind = 'recurring' and status = 'active');`);
  sql.push(`update trades set status = 'expired' where household_id = ${q(hh.id)} and status in ('requested','accepted');`);
  sql.push(`update chores set status = 'archived' where household_id = ${q(hh.id)} and kind = 'recurring' and status = 'active';`);
}
for (const c of plan) {
  sql.push(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, status, start_date, gen_from, created_at)
select ${q(randomUUID())}, ${q(hh.id)}, 'recurring', ${q(c.name)}, ${q(c.cat)}, ${c.min}, ${q(c.diff)}, '', ${q(JSON.stringify(c.subs))}, ${q(JSON.stringify(c.rule))},
  ${q(idFor[c.who])}, ${c.flex ? 1 : 0}, 'keep', 'active', ${q(today)}, ${q(today)}, ${q(now)}
where not exists (select 1 from chores where household_id = ${q(hh.id)} and who = ${q(idFor[c.who])} and name = ${q(c.name)} and kind = 'recurring' and status = 'active');`);
}
// The Worker regenerates the next two weeks of to-dos on the next page load (idempotent); every screen refreshes.
sql.push(`update households set gen_through = ${q(yesterday)}, version = version + 1, stats_key = NULL where id = ${q(hh.id)};`);
sql.push(`insert into activity (household_id, who, body, at) values (${q(hh.id)}, ${q(admin)}, ${q(`${replace ? 'replaced the chore schedule with' : 'imported'} ${plan.length} chores from a spreadsheet`)}, ${q(now)});`);
writeFileSync('import-chores.sql', sql.join('\n'));
wrangler('--file', 'import-chores.sql');

for (const n of notes) console.log('Note: ' + n);
const after = query(`select m.name, count(c.id) as chores from members m left join chores c on c.who = m.id and c.status = 'active' and c.kind = 'recurring'
  where m.household_id = '${hh.id}' group by m.id order by m.sort`);
console.log(`${replace ? 'Replaced the schedule with' : 'Imported'} ${plan.length} chores (${plan.reduce((t, c) => t + c.subs.length, 0)} steps). Active chores per person:`);
for (const r of after) console.log(`  ${r.name}: ${r.chores}`);
