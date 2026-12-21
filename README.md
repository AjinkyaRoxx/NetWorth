# Net Worth OS — Modular Package

## Folder Structure
- `index.html` — Minimal shell (`?v=1` cache-busting tags)
- `css/styles.css` — Light pastel Bento styles (mobile `<960px` + desktop `>=960px`)
- `js/01-core.js` — Types, state `S`, icons, helpers
- `js/02-sync.js` — Google Sheets sync (`pull`/`saveAll`), live gold/NAV/stocks/splits
- `js/03-math.js` — Valuations, FIFO, XIRR/CAGR, loans, `monthCF()` with **True Monthly Outgo**
- `js/04-views-home.js` — Home, Wealth, Assets, Liabilities, Insights, Update, Settings
- `js/05-views-cash.js` — Cash, SIPs, Cards & UPI (Month / Cycle / All Months), Entries
- `js/06-modals.js` — All edit modals, Loan details, CSV import, Card Settings
- `js/07-app.js` — Router, `render()`, startup
- `apps_script/01_Config.gs` .. `05_Alerts.gs` — Clean 5-file Google Apps Script backend

## Deploy Frontend (GitHub Pages)
Upload `index.html`, `css/`, and `js/` to your GitHub Pages repo.

## Deploy Backend (Google Apps Script)
Delete the old single `Code.gs` contents and create 5 Script files (`+ -> Script`):
`01_Config.gs`, `02_API.gs`, `03_DataSync.gs`, `04_MarketFeeds.gs`, `05_Alerts.gs`.
Paste each matching file, then click **Deploy -> Manage deployments -> Edit -> New version -> Deploy**.
