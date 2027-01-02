# Mandi Bhav India

Compare wholesale produce prices across reporting mandis. The dashboard opens on a saved AGMARKNET snapshot and works without an API key. The initial coverage is Kangra, Himachal Pradesh. It is an independent project.

## Local setup

Use Node 24 LTS and npm. On Windows, from PowerShell run

```powershell
Set-Location D:\Projects\mandi-bhav-india
npm ci
npm run dev
```

Open http://localhost:3000. For local live requests, set AGMARKNET_API_KEY in the shell before starting the server. For Wrangler preview, use a git-ignored .dev.vars file. Never use a NEXT_PUBLIC_ variable for a secret.

## How prices work

- Each gallery card shows the lowest and highest modal rates on the latest reporting date for that crop within the filtered records. Select a crop for the individual reports.
- The table shows minimum, modal and maximum values by variety and grade. One quintal is 100 kg. CSV exports use rupees per quintal and include all matching loaded records.
- Live requests load one upstream page at a time. The Worker checks exact filter matches and keeps the key server-side. An unavailable API falls back to saved prices.
- State, district, mandi and crop selections are shareable in the URL.

## Project structure

| Path | Purpose |
| --- | --- |
| app/ | Next.js App Router, server-rendered shell, client filters, gallery and table |
| src/prices.js | Filtering, grouping, formatting and CSV output |
| src/data.js | Government API parameters, record validation and geographic hierarchy |
| src/worker.js | Cloudflare endpoint for /api/prices and static asset fallback |
| scripts/dev.js | Next development server with the same API handler |
| scripts/sync.js | Paginated import with staged writes and coverage checks |
| public/data/ | Validated snapshots. Rebuild after a sync to update the embedded hierarchy |
| test/ and e2e/ | Unit tests and Playwright browser checks |

## Verify and publish

```sh
npm test
npm run build
npx wrangler deploy --dry-run
npm run test:e2e
npm run preview
```

Browser tests use installed Chrome locally and Playwright Chromium in CI. They start their own local Worker on port 8787. Stop any existing preview first. Next exports static files to out/. Wrangler serves those files and handles /api/prices. No Node server is required in production.

To deploy manually, run `npx wrangler login`, verify the account with `npx wrangler whoami`, then run `npm run deploy`. The configured Worker is mandibhav. Use the URL Wrangler prints. To enable live lookup, run `npx wrangler secret put AGMARKNET_API_KEY` once for that Worker. Check /api/prices returns 400 without filters, then try Check live in the dashboard.

## GitHub Actions

[Market dashboard](https://github.com/buildwithrajat/mandi-bhav-india/actions/workflows/market.yml) runs tests, builds the export, checks the Worker bundle and runs desktop and mobile browser tests. Pull requests never deploy. Successful main builds upload a seven-day artifact.

In [Actions secrets](https://github.com/buildwithrajat/mandi-bhav-india/settings/secrets/actions), add CLOUDFLARE_ACCOUNT_ID and a narrowly scoped CLOUDFLARE_API_TOKEN for Workers deployment. In [Actions variables](https://github.com/buildwithrajat/mandi-bhav-india/settings/variables/actions), set ENABLE_CLOUDFLARE_DEPLOY to true. Run the workflow manually on main or push a change to publish the verified artifact. Leave this switch unset for validation only.

For reliable automated updates, add a dedicated AGMARKNET_API_KEY as an Actions secret separately from the Worker secret. Without one, only Kangra is eligible for a limited daily import using the public sample key, capped at 30 pages with sequential requests and rate-limit backoff. Run the workflow on main with refresh checked. After verifying the snapshot, set ENABLE_MARKET_SYNC to true. Scheduled runs target 20:15 IST. GitHub may delay scheduled jobs. The bot needs permission to push public/data to main. Failed validation prevents deployment. A refresh saves the validated data to Git after the optional deploy step.

The workflow defaults to Himachal Pradesh, Kangra and a page size of 500 with a dedicated key or 10 with the public sample key. Override MANDI_STATE, MANDI_DISTRICT and MANDI_PAGE_SIZE as needed for the API quota. To refresh locally, run

```sh
npm run sync -- "--state=Himachal Pradesh" --district=Kangra
```

Without a dedicated key the local script uses a limited public demo key. For nationwide ingestion, use a dedicated key and run npm run sync locally without location variables. Verify API capacity, coverage and Worker asset limits before expanding the scheduled job. The importer blocks sharp coverage drops and unintended scope replacements.

The deployed Worker serves /api/snapshot from the validated Kangra file on main, cached for 15 minutes. The dashboard checks on load, on returning to the tab and every 15 minutes while visible. The bundled snapshot remains available during an outage. Updating prices does not require Cloudflare deployment credentials. Code and coverage changes still require a deployment.

For rollback, redeploy the last good Worker version from Cloudflare and revert the corresponding Git commit before enabling subsequent releases.

## Credits

[AGMARKNET via data.gov.in](https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi) · [Open Government Data Licence](https://data.gov.in/Godl). Produce illustrations come from [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) under the [MIT licence](public/produce/LICENSE.txt).
