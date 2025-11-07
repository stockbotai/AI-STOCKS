
# AI Stocks — GitHub-ready package (HTML/CSS/JS)

This is a lightweight client-side web app (no Python required) that displays **Top Gainers / Top Losers / Sector snapshot**
and stores **full-day snapshots** locally (in browser localStorage). It includes dark-mode and CSV download of today's stored snapshots.

IMPORTANT: **NSE official endpoints usually block CORS**. To fetch live NSE data you will need to run a small proxy on a server
that fetches from NSE and exposes a CORS-enabled endpoint. Alternatively use any paid/third-party API that exposes NSE data.

## How to use (quick)

1. Unzip the folder and open `index.html` in your browser (Chrome/Edge/Firefox).
2. By default the app uses `data/demo.csv`. To use LIVE data:
   - Open `script.js` and set `LIVE_API_ENDPOINT` to your API/proxy URL, e.g. `https://your-server.example.com/api/nse/top`
   - The endpoint should return JSON in the shape:
     ```json
     { "gainers":[{"symbol":"INFY","ltp":1200,"change":1.2,"volume":12345,"sector":"IT"}], "losers":[ ... ], "sectors":[ ... ] }
     ```
   - If your API returns a different shape the app attempts to be flexible (look for keys like `topGainers`, `topLosers`, etc.).
3. Click **Fetch Live NSE** to pull data from the endpoint. Snapshots are saved to localStorage under key `ai-stocks-day-log-v1`.
4. Use **Download CSV** to export today's stored snapshots as a CSV file.
5. Upload the whole folder to GitHub (or drag & drop zip) — it's already structured for GitHub.

## Notes for a simple proxy
A small Node/Express proxy can fetch NSE pages and return JSON. Important: add CORS headers.

Example (pseudo):
```js
const express = require('express');
const fetch = require('node-fetch');
const app = express();
app.use(require('cors')());
app.get('/api/nse/top', async (req,res)=>{
  const resp = await fetch('https://www.nseindia.com/api/...'); // NSE endpoint
  const json = await resp.json();
  // convert to the shape used by the UI then res.json(json)
});
```

## Files included
- index.html
- style.css
- script.js
- data/demo.csv (sample)
- README.md

---
If you want, I can:
- add a simple Node.js proxy example (ready-to-run) that scrapes NSE and adds CORS headers,
- or build the frontend to directly use a paid NSE API (you provide the URL/key) — tell me which.
