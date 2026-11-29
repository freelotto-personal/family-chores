# Homebase

Our family's chores, schedule and streaks. An installable web app (PWA) that runs entirely on Cloudflare: one Worker for the app and API, and a D1 database. Nothing to install on your computer: GitHub Actions tests and deploys every change to `main`.

- **Anyone at home can look** once a device has joined with the household passphrase.
- **A PIN is needed to change anything.** Shared devices lock after 5 minutes; personal phones after 2 hours.
- **Chores are only ever assigned by a parent.** Nothing is assigned, rotated or redistributed automatically.

Email isn't wired up yet. In-app notifications work.

---

## Going live (one-time, about 10 minutes)

You need this GitHub repo and your Cloudflare account. The deploy creates the database for you.

### 1. Get two values from Cloudflare

1. **Account ID:** in the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages**. Copy the **Account ID** from the right side.
2. **API token:** click your profile icon → **My Profile** → **API Tokens** → **Create Token**. Next to **Edit Cloudflare Workers**, click **Use template**. Then:
   - Under **Permissions**, click **+ Add more** and add **Account** → **D1** → **Edit**. This lets the deploy create and update the database.
   - Under **Account Resources**, pick your account. Under **Zone Resources**, choose **All zones**.
   - Click **Continue to summary** → **Create Token**, then copy the token. Cloudflare only shows it once.

### 2. Add four secrets to GitHub

In this repo: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Add each of these:

| Name | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | The token from step 1 |
| `CLOUDFLARE_ACCOUNT_ID` | The account ID from step 1 |
| `PIN_PEPPER` | A random string of **40 or more** letters and numbers. Use your password manager's generator. **Save it and never change it**: changing it makes every PIN and the passphrase stop working. |
| `SETUP_TOKEN` | Any code you'll type once on the setup screen, e.g. `blue-canoe-48`. |

### 3. Deploy

Open the **Actions** tab → **Test and deploy** → **Run workflow** → **Run workflow**. The first run creates a D1 database called `family-chores`, sets up its tables, and deploys the app. When it turns green, open the **Deploy to Cloudflare Workers** step. Your address is listed there:
`https://family-chores.<your-subdomain>.workers.dev`

From now on, every change merged into `main` deploys automatically.

### 4. Set up the household (on your iPhone)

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
| `migrations/*.sql` | D1 schema, applied in order during each deploy |
| `.github/workflows/deploy.yml` | Typecheck, tests, find-or-create the D1 database, migrations, deploy |
| `.github/workflows/backup.yml` | Weekly database export |

More detail: [ARCHITECTURE.md](ARCHITECTURE.md) · [BUSINESS-RULES.md](BUSINESS-RULES.md) · [CHANGELOG.md](CHANGELOG.md)

## Rewards
Optional and off by default. Turn them on in Admin › Rewards › Settings. How they work, and how to maintain them: [REWARDS.md](REWARDS.md).

## Costs

Free. Workers free plan: 100,000 requests a day. D1 free plan: 5 GB storage, 5 million rows read and 100,000 written a day. A family uses a tiny fraction of that. Idle screens check "anything new?" each minute, and that check reads one row.

## Backups

- **Automatic:** every Monday morning the **Back up database** workflow exports everything to a `.sql` file. Find it under **Actions** → **Back up database** → the latest run → **Artifacts**. Each file is kept for 90 days and is private to this repo. You can also run it any time with **Run workflow**.
- **Undo a mistake:** D1's Time Travel can restore the database to any minute in the recent past (7 days on the free plan). Cloudflare dashboard → **Storage & Databases** → **D1** → `family-chores` → **Time Travel**.

## Common fixes

- **Deploy fails at "Check secrets":** one of the four secrets is missing or misspelled.
- **Deploy fails at "Find or create the D1 database":** the API token is missing the **D1 → Edit** permission. Edit the token in Cloudflare and add it.
- **Someone forgot their PIN:** a parent sets a new one in **Admin → Members**.
- **"Too many tries":** wrong PINs lock that device for 5 minutes (20 wrong in an hour locks every device for an hour).
- **New phone:** open the address and enter the household passphrase.

## Local development (for a developer)

```bash
npm install
cp .dev.vars.example .dev.vars    # PIN_PEPPER and SETUP_TOKEN for local use
npm run db:migrate:local          # creates a local D1 database under .wrangler/
npm run dev                       # http://localhost:8787
npm test && npm run typecheck
```
