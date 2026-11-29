# Homebase

Our family's chores, schedule and streaks. An installable web app (PWA) that runs on one Cloudflare Worker with a Supabase Postgres database. Nothing to install on your computer: GitHub Actions tests and deploys every change to `main`.

- **Anyone at home can look** once a device has joined with the household passphrase.
- **A PIN is needed to change anything.** Shared devices lock after 5 minutes; personal phones after 2 hours.
- **Chores are only ever assigned by a parent.** Nothing is assigned, rotated or redistributed automatically.

Email isn't wired up yet. In-app notifications work.

---

## Going live (one-time, about 20 minutes)

You need: this GitHub repo, a Cloudflare account, and a free Supabase account.

### 1. Create the database (Supabase)

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and click **New project**.
2. Name it `family-chores`. For **Database password**, use letters and numbers only (no symbols; it goes inside a URL). Save it in your password manager.
3. Region: **East US (Ohio)**, the closest to Minnesota. Click **Create new project** and wait a minute.
4. Click **Connect** at the top of the project page. Under **Transaction pooler**, copy the URI. It looks like:
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-us-east-2.pooler.supabase.com:6543/postgres`
5. Replace `[YOUR-PASSWORD]` (brackets included) with your database password. This full line is your **DATABASE_URL**.

You don't need to create any tables. The deploy does that.

### 2. Get two values from Cloudflare

1. **Account ID:** in the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages**. Copy the **Account ID** from the right side.
2. **API token:** click your profile icon → **My Profile** → **API Tokens** → **Create Token**. Next to **Edit Cloudflare Workers**, click **Use template**. Under **Account Resources**, pick your account. Under **Zone Resources**, choose **All zones**. Click **Continue to summary** → **Create Token**, then copy the token. Cloudflare only shows it once.

### 3. Add five secrets to GitHub

In this repo: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Add each of these:

| Name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | The token from step 2 |
| `CLOUDFLARE_ACCOUNT_ID` | The account ID from step 2 |
| `DATABASE_URL` | The full connection string from step 1 |
| `PIN_PEPPER` | A random string of **40 or more** letters and numbers. Use your password manager's generator. **Save it and never change it**: changing it makes every PIN and the passphrase stop working. |
| `SETUP_TOKEN` | Any code you'll type once on the setup screen, e.g. `blue-canoe-48`. |

### 4. Deploy

Open the **Actions** tab → **Test and deploy** → **Run workflow** → **Run workflow**. It runs the tests, creates the database tables, and deploys. When it turns green, open the **Deploy to Cloudflare Workers** step. Your address is listed there:
`https://family-chores.<your-subdomain>.workers.dev`

From now on, every change merged into `main` deploys automatically.

### 5. Set up the household (on your iPhone)

1. Open the address. You'll see **Set up your household**.
2. Enter the setup code (`SETUP_TOKEN`), a household name, and a **household passphrase**. Everyone types the passphrase once per device, so make it easy to say out loud but hard to guess. Then add your name, color and PIN. Check **This is my personal phone**.
3. In **Admin → Members**, add Mom, Vivi, Ella and Vince, each with their own PIN. Make Mom an **Administrator**.
4. In **Admin → Chores**, use **From a template** to add chores quickly and pick who does each one. The workload bars show how fair it is as you go.
5. Install it on every device. In Safari, tap **Share** → **Add to Home Screen**. On the family iPad, leave **personal phone** unchecked so it locks after 5 minutes.

---

## How it fits together

| Piece | What it does |
|---|---|
| `public/` | The app: `index.html`, `app.css`, `app.js` (plain JavaScript, no build step), manifest, icons, service worker |
| `src/index.ts` | The Worker: API under `/api/*`, sign-in, every rule and permission check |
| `src/lib.ts` | Pure logic with unit tests: dates, recurrence, streaks |
| `migrations/*.sql` | Database schema, applied in order by `scripts/migrate.mjs` during each deploy |
| `.github/workflows/deploy.yml` | Typecheck, tests, migrations, deploy |

More detail: [ARCHITECTURE.md](ARCHITECTURE.md) · [BUSINESS-RULES.md](BUSINESS-RULES.md) · [CHANGELOG.md](CHANGELOG.md)

## Costs

Everything fits in free tiers: Workers free (100,000 requests a day), Supabase free (500 MB), GitHub Actions free. Supabase pauses a free project after about a week with no use. Daily family use keeps it awake. If it ever pauses, click **Restore** in Supabase.

## Backups

Keep your own copy of the data. Once a month, or before big changes, a developer can run `pg_dump "$DATABASE_URL" > backup.sql` from any computer with Postgres tools installed. To restore into a fresh Supabase project, run `psql "$DATABASE_URL" < backup.sql`, then point the `DATABASE_URL` secret at the new project.

## Common fixes

- **Deploy fails at "Check secrets":** one of the five secrets is missing or misspelled.
- **Deploy fails at "Apply database migrations":** `DATABASE_URL` is wrong. Recheck the password and that you used the *Transaction pooler* (port 6543).
- **Someone forgot their PIN:** a parent sets a new one in **Admin → Members**.
- **"Too many tries":** wrong PINs lock that device for 5 minutes (20 wrong in an hour locks every device for an hour).
- **New phone:** open the address and enter the household passphrase.

## Local development (for a developer)

```bash
npm install
cp .dev.vars.example .dev.vars   # fill in a DATABASE_URL (a local Postgres works), PIN_PEPPER, SETUP_TOKEN
DATABASE_URL=... npm run migrate
npm run dev                      # http://localhost:8787
npm test && npm run typecheck
```
