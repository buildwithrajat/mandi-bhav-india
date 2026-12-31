# Mandi Bhav India
A mobile-friendly agricultural wholesale price dashboard backed by India's
AGMARKNET/data.gov.in commodity price resource. Independent project, not a Government
of India service. Prices are reported wholesale rates, not retail quotes.

## Included and verified

- Complete initial live Kangra district snapshot: 168 valid records, 7 reporting mandis,
  31 December 2026. No fake prices. Data is scoped to this district at first.
- Automatic State → District → Mandi → Commodity hierarchy from price records.
- Local filtering, search, sorting, per-kg and per-quintal prices, CSV download.
- Optional live API mode, using a same-origin Worker endpoint with automatically
  encoded query parameters. Defaults to static snapshot for efficient public delivery.
- Pagination, schema validation, coverage/drop checks and atomic snapshot generation.
- GitHub Actions for scheduled refresh and Cloudflare deployment. Disabled until
  ENABLE_CLOUDFLARE_DEPLOY is set to true.
- Unit tests, Cloudflare Worker configuration, and documented Windows setup.
- National coverage is supported by the synchronization code but depends on a
  dedicated key with sufficient page size and upstream coverage. It has not yet
  been fetched or verified. The public demo key returned only 10 rows per call.
- No historical database, full Hindi localization, or location-specific SEO pages yet.
  These can be added without changing the live-data architecture.

## 1. Create the project on Windows D:

Extract the supplied zip to D:\. This will create D:\mandi-bhav-india.
If the folder already exists, extract to a different location and merge deliberately,
rather than overwriting your existing work.

Install Node.js 24 LTS, Git for Windows, and GitHub CLI (gh) from their official pages:
- https://nodejs.org/
- https://git-scm.com/download/win
- https://cli.github.com/

Open PowerShell:

```powershell
cd D:\mandi-bhav-india
npm ci
npm test
npm run dev
```

Open http://localhost:4173. The initial snapshot is immediately usable.
Stop the server with Ctrl+C.

## 2. Test a live government sync

The sample key is publicly documented and automatically used by the sync script when
no private key is set. Do not use it for an excessive nationwide scan.

```powershell
npm run sync -- "--state=Himachal Pradesh" --district=Kangra
npm test
```

If you have a dedicated data.gov.in API key, set it privately in your environment
(or use a local .env loaded by Node and excluded from Git). Avoid pasting real
secrets into chat, source files, or terminal history.

To temporarily provide it in PowerShell 7 without displaying the value:

```powershell
$env:AGMARKNET_API_KEY = Read-Host "Government API key" -MaskInput
npm run dev
```

Enable Live API mode in the dashboard and change market or commodity. In live mode
the UI requests a single filtered page at a time from /api/prices; the backend
passes the actual state, district, market and commodity names to data.gov.in, validates
the returned rows and keeps the API key server-side. The static snapshot stays usable
when the live request fails.

Nationwide sync (only after receiving your own valid key):

```powershell
$env:AGMARKNET_API_KEY = Read-Host "Government API key" -MaskInput
$env:MANDI_PAGE_SIZE = "500"
npm run sync
npm test
```

A nationwide run requires at least 100 returned rows per page by default to avoid
overloading the API; check your permitted limits. A dedicated key is required, and
the actual granted limits must be verified. If national sync fails, the existing
Kangra snapshot stays intact. The catalogue is only as complete as the markets
and locations actually reporting to the upstream source, not all Indian cities.

## 3. Git & GitHub (public open-source repo)

The download includes project files; the Git history is initialized in the
development workspace but not embedded in the zip. Create a fresh local Git repo:

```powershell
git init -b main
git add .
git commit -m "Initial verified Mandi Bhav India application"
gh auth login
gh repo create mandi-bhav-india --public --source=. --remote=origin --push
```

If Git asks for an identity, configure your own Git name and email first.
If GitHub reports the name is taken, select a different repo name under your account.
**Public** repositories expose all non-secret source and cached public mandi data.
Use a private repo only if you prefer and check Actions quotas accordingly.
Never commit private credentials; .env and .dev.vars are ignored.

## 4. Deploy to Cloudflare Free

Create or sign into your free account: https://dash.cloudflare.com/
In Workers & Pages, choose an available workers.dev account subdomain, e.g.
indiamarkets (availability unverified). Worker name in wrangler.jsonc is mandibhav.
The resulting website will be:

https://mandibhav.YOUR_ACCOUNT_SUBDOMAIN.workers.dev

No purchased domain, DNS setup, R2 subscription, paid plan, or D1 database is needed.

```powershell
npx wrangler login
npx wrangler whoami
npx wrangler deploy
```

Open the exact URL printed by Wrangler. Verify the page and the data filters.
Configure the Worker secret (you'll be prompted, not echoed):

```powershell
npx wrangler secret put AGMARKNET_API_KEY
```

Test the live endpoint through the app, and check that a request to /api/prices
with no filters returns 400 rather than exposing anything. The site's source link and
reporting dates must remain visible.

## 5. Enable automatic sync and deploy with GitHub Actions

First create a Cloudflare API token restricted to your intended account's Worker
deployment permissions. This is separate from the government API key. Find the
Cloudflare account ID in the dashboard. Follow:
https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/

Under repository Settings → Secrets and variables → Actions, add repository Secrets:
- AGMARKNET_API_KEY — government key
- CLOUDFLARE_ACCOUNT_ID — account ID
- CLOUDFLARE_API_TOKEN — restricted deploy token

Variables:
- MANDI_STATE = Himachal Pradesh (pilot only; leave unset for nationwide)
- MANDI_DISTRICT = Kangra (pilot only; leave unset for nationwide)
- MANDI_PAGE_SIZE = 500 (dedicated API key; adjust to permitted page size)
- ENABLE_CLOUDFLARE_DEPLOY = true (only when credentials and pilot are ready)

Alternatively use GitHub CLI, which prompts for secret values:

```powershell
gh secret set AGMARKNET_API_KEY
gh secret set CLOUDFLARE_ACCOUNT_ID
gh secret set CLOUDFLARE_API_TOKEN
gh variable set MANDI_STATE --body "Himachal Pradesh"
gh variable set MANDI_DISTRICT --body "Kangra"
gh variable set ENABLE_CLOUDFLARE_DEPLOY --body "true"
gh workflow run daily-sync.yml
```

Visit the repository Actions tab and inspect the run. It starts four times per day
(8:15, 12:15, 16:15, 20:15 IST), with delays possible. A validated snapshot deploys
first and is then committed for recovery. Failed syncs do not deploy. The workflow
has a 30-minute timeout and can be run manually. Watch for failures and adjust the
frequency/page size to government API usage rules.

Once your national sync is validated, remove MANDI_STATE and MANDI_DISTRICT from
repository Variables and run the workflow again. After national coverage is
deployed, switching back to a district is intentionally blocked unless you
explicitly override the scope locally.

## 6. Safeguards

- Static HTML, CSS, JavaScript, and JSON do not consume Worker invocations.
- Runtime live endpoint only loads one bounded page per request. Live mode is optional.
  Dedicated key remains a Worker secret. If live access has heavy traffic, disable it
  or add rate limiting before increasing quota; static snapshots still work.
- Public repo source contains only public demo key and data, not private secrets.
- Sync validates response, dates and min/modal/max, checks pagination consistency,
  refuses empty or sharply reduced snapshots, and writes to a staged directory.
- Upstream filters can return extra candidate rows; the live handler applies exact
  filter matching before returning records.
- The source's reporting date is shown for each row, independently of time fetched.
- If the scheduled runner stops, manual workflow dispatch can restart updates.
- Free tiers have usage limits and no guaranteed uptime; do not upgrade plans or buy
  an optional domain unless you explicitly choose to.

## Project files

public/         UI and generated static snapshots
src/data.mjs    API parameter encoding, date/price validation, hierarchy generation
src/worker.mjs  Cloudflare same-origin live API handler
scripts/sync.mjs   government data sync, pagination and snapshot generation
scripts/dev.mjs    local HTTP server
test/           tests
.github/workflows/ scheduled sync and deployment
wrangler.jsonc  free Workers hosting configuration

## Verification

npm test
npx wrangler deploy --dry-run

Use the official source attributions and open government data licensing information:
https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi
https://data.gov.in/Godl
