# Mandi Bhav India

[Open the dashboard](https://buildwithrajat.github.io/mandi-bhav-india/) · [Check the latest import and deployment](https://github.com/buildwithrajat/mandi-bhav-india/actions/workflows/market.yml)

Compare wholesale market prices in Kangra, Himachal Pradesh. Data comes from [AGMARKNET via data.gov.in](https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi). This is an independent project. Reporting dates reflect the source and can lag behind the import date.

The gallery shows the lowest and highest modal price on each crop’s latest reporting date. Open a card to compare mandis, varieties and grades. The table shows all matching reports. One quintal equals 100 kg. CSV exports use rupees per quintal.

## Local development

Use Node 24 and npm. Run `npm ci` followed by `npm run dev` and open http://localhost:3000.

Run `npm test`, then `npm run build`. Use `npm run preview` to check the production export at http://127.0.0.1:8787/mandi-bhav-india/. Stop the preview before running `npm run test:e2e`, which starts its own server. Local browser tests use Chrome.

## Where to make changes

| Task | File or folder |
| --- | --- |
| Page layout and metadata | app/page.jsx and app/layout.jsx |
| Appearance | app/styles/ with separate files for the hero, controls, gallery, table and responsive rules |
| Dashboard composition | components/Dashboard.jsx |
| Loading placeholders and Load more | components/PriceSkeleton.jsx, components/PriceResults.jsx and app/styles/results.css |
| Filters and search | components/MarketFilters.jsx and components/PriceToolbar.jsx |
| Gallery and comparison | components/PriceGallery.jsx, PriceCard.jsx, ComparisonDialog.jsx and PriceTable.jsx |
| Filter state and shareable URLs | hooks/useMarketFilters.js |
| Background updates and retry state | hooks/useSnapshot.js |
| Browser requests for published JSON | src/api/client.js |
| Government API parameters | src/api/agmarknet.js |
| Price calculations, formatting and CSV | src/lib/prices.js, format.js and csv.js |
| Import pipeline | scripts/sync.js calls options, fetchReports, validate and storage in scripts/sync/ |
| Reporting date validation and grouping | src/lib/normalize.js and hierarchy.js |
| Saved price files | public/data/ |
| Tests | test/ and e2e/ |

## Automatic publishing

GitHub Pages uses the GitHub Actions source. The workflow tests every pull request. On main it builds the Next.js static export, runs desktop and mobile tests against the project path, then publishes out/ to Pages.

With ENABLE_MARKET_SYNC set to true the daily run is scheduled for 20:15 IST. GitHub may delay scheduled runs. To request an import manually, select Market dashboard in Actions, choose Run workflow on main and enable refresh. Only a successful import and build replaces the published site. The workflow saves the validated snapshot to main after publishing. An open tab checks for newer published prices every 15 minutes and when it becomes visible. Refresh checks the same published file.

For reliable imports, add AGMARKNET_API_KEY under repository Settings → Secrets and variables → Actions → Secrets. The importer reads the key only on the runner. Without it, the workflow uses the public sample key for Kangra only, with a 30-page cap, sequential requests and backoff. Rate limits can prevent a full import. Failed or partial imports leave the previous site available.

For a local refresh run `npm run sync -- "--state=Himachal Pradesh" --district=Kangra`. With a dedicated key, MANDI_PAGE_SIZE can be set to match the permitted limit. The importer checks date regression, location, duplicates, pagination and coverage before replacing data.

## Credits

[Open Government Data Licence](https://data.gov.in/Godl) · [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) under the [MIT licence](public/produce/LICENSE.txt).
