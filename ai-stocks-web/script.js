
/*
  script.js for AI Stocks
  - Tries to fetch live data from a configurable NSE-proxy endpoint.
  - If no endpoint configured, falls back to demo data (bundled CSV in /data/demo.csv).
  - Stores all fetched snapshots in localStorage (one "full day" log).
  - Provides CSV download of stored day.

  IMPORTANT: Most official NSE endpoints block CORS. You must run a simple proxy on your server
  to fetch NSE data and expose a CORS-enabled API. Set `LIVE_API_ENDPOINT` below.
*/

const LIVE_API_ENDPOINT = ""; // <-- PUT your API endpoint here, e.g. https://your-server.example.com/api/nse/top
const STORAGE_KEY = "ai-stocks-day-log-v1";

document.addEventListener("DOMContentLoaded", () => {
  const darkToggle = document.getElementById("darkToggle");
  const fetchBtn = document.getElementById("fetchBtn");
  const downloadCsv = document.getElementById("downloadCsv");
  const clearStorage = document.getElementById("clearStorage");

  darkToggle.addEventListener("change", (e) => {
    document.body.classList.toggle("dark", e.target.checked);
    localStorage.setItem("ai-stocks-dark", e.target.checked ? "1" : "0");
  });

  // restore dark preference
  const pref = localStorage.getItem("ai-stocks-dark");
  if(pref === "0") { darkToggle.checked = false; document.body.classList.remove("dark"); }
  else { darkToggle.checked = true; document.body.classList.add("dark"); }

  fetchBtn.addEventListener("click", () => fetchAndRender(true));
  downloadCsv.addEventListener("click", downloadDayCsv);
  clearStorage.addEventListener("click", () => {
    if(confirm("Clear stored day data? This cannot be undone.")) {
      localStorage.removeItem(STORAGE_KEY);
      renderLog();
      alert("Cleared.");
    }
  });

  // initial load: render stored log and attempt silent fetch if endpoint present
  renderLog();
  if(LIVE_API_ENDPOINT) fetchAndRender(false);
});

async function fetchAndRender(interactive=true){
  try{
    let data;
    if(LIVE_API_ENDPOINT){
      const resp = await fetch(LIVE_API_ENDPOINT);
      if(!resp.ok) throw new Error("API fetch failed: "+resp.status);
      data = await resp.json();
    } else {
      // fallback: load demo CSV (bundled) and parse
      const csv = await fetch('data/demo.csv').then(r=>r.text());
      data = csvToJson(csv);
    }

    // expected data format (flexible):
    // { gainers: [{symbol,ltp,change,volume,sector}], losers: [...], sectors: [{sector, symbol, change, ltp}] }
    // We'll try to be flexible with common shapes.
    const gainers = data.gainers || data.topGainers || data.gain || [];
    const losers  = data.losers || data.topLosers || data.loss || [];
    const sectors = data.sectors || data.sector || [];

    renderTable("gainersWrap", gainers, true);
    renderTable("losersWrap", losers, false);
    renderSector("sectorWrap", sectors);
    storeSnapshot({time:new Date().toISOString(), gainers, losers, sectors});
    renderLog();
    if(interactive) alert("Fetched and stored snapshot.");
  } catch(err){
    console.error(err);
    alert("Fetch error: " + err.message + "\nMake sure you configured LIVE_API_ENDPOINT or place demo CSV at data/demo.csv");
  }
}

function renderTable(containerId, arr, positive){
  const wrap = document.getElementById(containerId);
  if(!wrap) return;
  if(!arr || arr.length===0){ wrap.innerHTML = '<div class="muted">No data</div>'; return; }
  const html = [];
  html.push('<table><thead><tr><th>Symbol</th><th>LTP</th><th>Change%</th><th>Volume</th><th>Sector</th></tr></thead><tbody>');
  for(const r of arr){
    const sym = r.symbol || r.Symbol || r.ticker || r.code || '';
    const ltp = r.ltp || r.LTP || r.last || r.price || '';
    const ch  = r.change || r.chg || r.changePercent || r.pct || r.pctChange || '';
    const vol = r.volume || r.vol || r.V || '';
    const sec = r.sector || r.Sector || r.cat || '';
    const cls = (typeof ch === 'string' && ch.includes('-')) || (typeof ch === 'number' && ch<0) ? 'tr-negative' : 'tr-positive';
    html.push(`<tr><td>${sym}</td><td>${ltp}</td><td class="${cls}">${ch}</td><td>${vol}</td><td>${sec}</td></tr>`);
  }
  html.push('</tbody></table>');
  wrap.innerHTML = html.join('');
}

function renderSector(containerId, arr){
  const wrap = document.getElementById(containerId);
  if(!wrap) return;
  if(!arr || arr.length===0){ wrap.innerHTML = '<div class="muted">No sector data</div>'; return; }
  const html = [];
  html.push('<table><thead><tr><th>Sector</th><th>Symbol</th><th>LTP</th><th>Change%</th></tr></thead><tbody>');
  for(const r of arr){
    const sec = r.sector || r.Sector || r.cat || '';
    const sym = r.symbol || r.code || '';
    const ltp = r.ltp || r.price || '';
    const ch  = r.change || r.pct || r.chg || '';
    const cls = (typeof ch === 'string' && ch.includes('-')) || (typeof ch === 'number' && ch<0) ? 'tr-negative' : 'tr-positive';
    html.push(`<tr><td>${sec}</td><td>${sym}</td><td>${ltp}</td><td class="${cls}">${ch}</td></tr>`);
  }
  html.push('</tbody></table>');
  wrap.innerHTML = html.join('');
}

// store snapshot in localStorage (per day)
// structure: { dateYYYYMMDD: [ snapshots... ] }
function storeSnapshot(snapshot){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : {};
    const day = new Date().toISOString().slice(0,10);
    if(!d[day]) d[day] = [];
    d[day].push(snapshot);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  }catch(e){ console.error("storeSnapshot",e); }
}

function renderLog(){
  const wrap = document.getElementById("logWrap");
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw){ wrap.innerHTML = '<div class="muted">No stored snapshots for today.</div>'; return; }
  const d = JSON.parse(raw);
  const day = new Date().toISOString().slice(0,10);
  const arr = d[day] || [];
  if(arr.length===0){ wrap.innerHTML = '<div class="muted">No stored snapshots for today.</div>'; return; }
  const html = [];
  html.push('<table><thead><tr><th>#</th><th>Time</th><th>Gainers</th><th>Losers</th></tr></thead><tbody>');
  arr.forEach((s,i)=>{
    html.push(`<tr><td>${i+1}</td><td>${s.time}</td><td>${(s.gainers||[]).length}</td><td>${(s.losers||[]).length}</td></tr>`);
  });
  html.push('</tbody></table>');
  wrap.innerHTML = html.join('');
}

// CSV download for today's stored snapshots (flattens primary arrays)
function downloadDayCsv(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(!raw){ alert("No data stored today."); return; }
  const d = JSON.parse(raw);
  const day = new Date().toISOString().slice(0,10);
  const arr = d[day] || [];
  if(arr.length===0){ alert("No data stored today."); return; }
  // build rows
  const rows = [["snapshotTime","type","symbol","ltp","change","volume","sector"]];
  arr.forEach(s => {
    (s.gainers||[]).forEach(g=> rows.push([s.time,"gainer", g.symbol||"", g.ltp||"", g.change||g.pct||"", g.volume||"", g.sector||""]));
    (s.losers||[]).forEach(g=> rows.push([s.time,"loser", g.symbol||"", g.ltp||"", g.change||g.pct||"", g.volume||"", g.sector||""]));
  });
  const csv = rows.map(r=> r.map(cell => '"'+String(cell||"").replace(/"/g,'""')+'"').join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ai-stocks-day-${day}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// small CSV parser for demo
function csvToJson(csv){
  const lines = csv.trim().split(/\r?\n/).filter(Boolean);
  const header = lines[0].split(',');
  const data = lines.slice(1).map(l=>{
    const parts = l.split(',');
    const obj = {};
    header.forEach((h,i)=> obj[h.trim()] = parts[i] ? parts[i].trim() : '');
    return obj;
  });
  // attempt to split into gainers/losers by a header column 'type' if present
  const gainers = data.filter(r=> (r.type||'').toLowerCase()==='gainer');
  const losers  = data.filter(r=> (r.type||'').toLowerCase()==='loser');
  if(gainers.length || losers.length) return {gainers, losers, sectors: []};
  // fallback: return first half as gainers last half losers
  const mid = Math.ceil(data.length/2);
  return {gainers: data.slice(0,mid), losers: data.slice(mid), sectors: []};
}
