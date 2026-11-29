// One-time import of the family's paper chore lists (November 2026) into D1.
// Usage (CI): node scripts/import-chores.mjs --remote     Local test: node scripts/import-chores.mjs --local
// Safe to run twice: a chore is skipped if the same person already has an active recurring chore with that name.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const target = process.argv.includes('--local') ? '--local' : '--remote';
const SAT = [5], WASH = [0, 3], PUTAWAY = [1, 4], GARBAGE = [1], DAILY = 'daily';

const bathSteps = ['Wipe the top of the light fixture', 'Clean the mirrors', 'Wipe the tile ledge all the way around',
  'Clear the counter, wipe it down and wipe the cabinet front', 'Wipe down the toilet top',
  'Clean the toilet inside and out, lid and behind the seat', 'Wash the sink, faucet and base',
  'Wipe the floor edges all the way around', 'Check light switches, door knob, door and tile for spots to wipe',
  'Wipe down the window sill and shelf'];
const entrySteps = (front) => ['Organize shoes and coats; put all other items away', 'Dust the ledges', 'Vacuum the floors (wash if needed)',
  'Clean light switches and door knobs', 'Dust or wash doors, paneling and woodwork, including baseboards and bump-outs',
  ...(front ? ['Oil the wood in the front entry and rug room'] : [])];
const laundry = [
  { name: 'Wash laundry', cat: 'laundry', min: 15, diff: 'easy', days: WASH },
  { name: 'Put away laundry', cat: 'laundry', min: 10, diff: 'easy', days: PUTAWAY },
];
const bedroom = { name: 'Bedroom', cat: 'bedroom', min: 20, diff: 'medium', days: SAT };

const PLAN = {
  brandon: [
    { name: 'Garbage & recycling', cat: 'garbage', min: 15, diff: 'easy', days: GARBAGE, flex: false },
    { name: 'Feed Monty', cat: 'pets', min: 5, diff: 'easy', days: DAILY, flex: false, subs: ['Fresh water', 'Change the food bowls'] },
    { name: 'High dusting', cat: 'living', min: 30, diff: 'medium', days: SAT },
    { name: 'Gym', cat: 'misc', min: 20, diff: 'easy', days: SAT },
    { name: 'Kitchen deep clean (fridge, coffee area, stove)', cat: 'kitchen', min: 45, diff: 'hard', days: SAT, subs: [
      'Refrigerator: wash the shelves, drawers and bottom', 'Coffee area: wash everything on top', 'Coffee area: clean the floor underneath',
      'Clean the tile behind and around the stove', 'Oil the wood'] },
    { name: 'Shower', cat: 'bathroom', min: 20, diff: 'medium', days: SAT },
    bedroom, ...laundry,
  ],
  sarah: [
    { name: 'Fireplace room', cat: 'living', min: 45, diff: 'hard', days: SAT, subs: [
      'Clear any items that don’t belong', 'Straighten pillows and blankets', 'Wipe down the coffee table, side table and large mirror (white marble)',
      'Vacuum edges and under all furniture', 'Dust the radiators: on top, under and between', 'Wash the windows on the doors', 'Clean the light switches',
      'Oil and dust wood walls, doors and baseboards', 'Dust the wall light fixtures, fireplace front and mantle', 'Vacuum the rug (use the rug vacuum)'] },
    { name: 'Kitchen deep clean (sink, cabinets, shelves, island)', cat: 'kitchen', min: 45, diff: 'hard', days: SAT, subs: [
      'Wash the sink area with a magic eraser', 'Wash all cabinets by the sink and dishwasher', 'Remove items and dust the bowl shelves',
      'Remove items and dust the coffee cup shelves', 'Clean inside the toaster and air fryer area and wash the drawer fronts', 'Polish and clean the island'] },
    { name: 'Tub', cat: 'bathroom', min: 20, diff: 'medium', days: SAT },
    { name: 'Office landing', cat: 'misc', min: 15, diff: 'easy', days: SAT },
    { name: 'Glass porch', cat: 'living', min: 20, diff: 'medium', days: SAT },
    bedroom, ...laundry,
  ],
  vivi: [
    { name: 'Upstairs bathroom', cat: 'bathroom', min: 30, diff: 'hard', days: SAT, subs: [
      'Wipe the top of the gold light', 'Clean both mirrors', 'Wipe the tile ledge all the way around', 'Clear the cabinet countertop, wipe it down and wipe the front',
      'Wipe down the toilet top', 'Clean the toilet inside and out, lid and behind the seat', 'Wash the sink, faucet and base',
      'Wipe the floor edges all the way around', 'Check light switches, door knob, door and tile for spots to wipe', 'Wipe down the window sill and shelf'] },
    { name: 'Laundry room', cat: 'laundry', min: 15, diff: 'easy', days: SAT },
    { name: 'Stainless steel appliances & mid dusting', cat: 'kitchen', min: 20, diff: 'medium', days: SAT, subs: [
      'Wipe down the stainless steel fridge, dishwasher and stove', 'Dust the ledges and doors', 'Clean all the light switches'] },
    bedroom, ...laundry,
  ],
  ella: [
    { name: 'Half bath', cat: 'bathroom', min: 20, diff: 'medium', days: SAT, subs: bathSteps },
    { name: 'Back entry', cat: 'misc', min: 20, diff: 'medium', days: SAT, subs: entrySteps(false) },
    { name: 'Dining room', cat: 'living', min: 45, diff: 'hard', days: SAT, subs: [
      'Clear off the table, chairs and floor; dust and oil the table', 'Clear off the buffet counter; dust and oil the top and front',
      'Clear off the built-in; dust and oil the top and front', 'Clean all wood ledges, wood walls and doors',
      'Vacuum the rug, under the buffet and around all edges', 'Wash light switches and door handles', 'Organize the craft closet',
      'Water the plants', 'Clean the windows and ledges'] },
    { name: 'Butler’s pantry', cat: 'kitchen', min: 25, diff: 'medium', days: SAT, subs: [
      'Wash the sink with a magic eraser and shine the faucet', 'Wipe down the countertops', 'Vacuum the floor', 'Clean Monty’s area',
      'Oil the wood walls and doors', 'Oil the cabinets'] },
    bedroom, ...laundry,
  ],
  vince: [
    { name: 'Basement bath', cat: 'bathroom', min: 20, diff: 'medium', days: SAT, subs: bathSteps },
    { name: 'Front entry', cat: 'misc', min: 25, diff: 'medium', days: SAT, subs: entrySteps(true) },
    { name: 'TV room', cat: 'living', min: 20, diff: 'medium', days: SAT },
    { name: 'Vacuum all stairs and hallway', cat: 'living', min: 20, diff: 'medium', days: SAT },
    { name: 'Kitchen low edges & pantry', cat: 'kitchen', min: 15, diff: 'easy', days: SAT, subs: [
      'Vacuum and dust under and around the cabinet feet', 'Dust the kitchen baseboards', 'Dust the pantry baseboards and low edges'] },
    bedroom, ...laundry,
  ],
};
const ALIASES = { brandon: ['brandon', 'dad'], sarah: ['sarah', 'mom'], vivi: ['vivi', 'viv', 'vivian'], ella: ['ella'], vince: ['vince', 'vinny', 'vincent'] };

const wrangler = (...args) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'family-chores', target, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const query = (sql) => { const raw = wrangler('--json', '--command', sql); const out = JSON.parse(raw.slice(raw.search(/^[\[{]/m))); return (Array.isArray(out) ? out[0] : out).results; };
const q = (v) => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

const hh = query('select id, tz from households order by created_at limit 1')[0];
if (!hh) throw new Error('No household yet. Finish the setup screen first.');
const members = query(`select id, name from members where household_id = '${hh.id}' and active = 1`);
const who = {};
for (const [key, names] of Object.entries(ALIASES)) {
  const m = members.find(m => names.includes(m.name.trim().toLowerCase()));
  if (!m) throw new Error(`Couldn't find a family member for "${key}". Members are: ${members.map(m => m.name).join(', ')}`);
  who[key] = m.id;
}
const today = new Intl.DateTimeFormat('en-CA', { timeZone: hh.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10);
const now = new Date().toISOString();

const lines = [];
let count = 0;
for (const [key, list] of Object.entries(PLAN)) for (const c of list) {
  const rule = c.days === DAILY ? { k: 'daily' } : { k: 'weekly', d: c.days };
  lines.push(`insert into chores (id, household_id, kind, name, cat, min, diff, ins, subs, rule, who, flex, policy, status, start_date, gen_from, created_at)
select ${q(randomUUID())}, ${q(hh.id)}, 'recurring', ${q(c.name)}, ${q(c.cat)}, ${c.min}, ${q(c.diff)}, '', ${q(JSON.stringify(c.subs || []))}, ${q(JSON.stringify(rule))},
  ${q(who[key])}, ${c.flex === false ? 0 : 1}, 'keep', 'active', ${q(today)}, ${q(today)}, ${q(now)}
where not exists (select 1 from chores where household_id = ${q(hh.id)} and who = ${q(who[key])} and name = ${q(c.name)} and kind = 'recurring' and status = 'active');`);
  count++;
}
// Let the Worker generate this week's and next week's occurrences on the next page load (idempotent), and refresh every screen.
lines.push(`update households set gen_through = ${q(yesterday)}, version = version + 1, stats_key = NULL where id = ${q(hh.id)};`);
lines.push(`insert into activity (household_id, who, body, at) values (${q(hh.id)}, ${q(who.brandon)}, ${q(`imported the family’s chore lists (${count} chores)`)}, ${q(now)});`);
writeFileSync('import-chores.sql', lines.join('\n'));
wrangler('--file', 'import-chores.sql');
const after = query(`select m.name, count(c.id) as chores, sum(c.min * case when json_extract(c.rule, '$.k') = 'daily' then 7 else json_array_length(c.rule, '$.d') end) as minutes
  from members m left join chores c on c.who = m.id and c.status = 'active' and c.kind = 'recurring' where m.household_id = '${hh.id}' group by m.id order by m.sort`);
console.log(`Imported up to ${count} chores (existing ones skipped). Per person now:`);
for (const r of after) console.log(`  ${r.name}: ${r.chores} chores, ${r.minutes || 0} min/week`);
