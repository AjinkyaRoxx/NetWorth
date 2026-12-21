// ---------- Sync ----------
let tm = null, busy = false, again = false, ready = false;
const NATIVE_GS = !!(window.google && google.script && google.script.run);
const hasApi = () => NATIVE_GS || !!getApiUrl();
let GS = hasApi();
function st(t, kind = "ok") {
  const e = $("#sync"), d = $("#sdot");
  if (e) e.textContent = t;
  if (d) d.className = "dot" + (kind === "warn" ? " warn" : kind === "err" ? " err" : "");
}
function srv(fn, a) {
  if (NATIVE_GS) {
    return new Promise((ok, no) => {
      const r = google.script.run.withSuccessHandler(ok).withFailureHandler(no);
      a === undefined ? r[fn]() : r[fn](a);
    });
  }
  const url = getApiUrl();
  if (!url) return Promise.reject(new Error("Google Sheet API URL not configured"));
  const tok = getApiToken();
  const req = (fn === "load" && (a === undefined || a === null))
    ? fetch(url + (url.includes("?") ? "&" : "?") + "api=1&fn=load&token=" + encodeURIComponent(tok) + "&_t=" + Date.now(), { method: "GET", redirect: "follow" })
    : fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ fn, arg: a === undefined ? null : a, token: tok }),
        redirect: "follow"
      });
  return req
    .then(async r => {
      const txt = await r.text();
      let j;
      try { j = JSON.parse(txt); }
      catch (e) { throw new Error("Server returned non-JSON (check Web App deployed as 'Anyone' & updated /exec URL)"); }
      if (j && j.ok) return j.data;
      throw new Error((j && j.error) || "API error");
    });
}
function save() { try { localStorage.setItem("nw1", JSON.stringify(S)); } catch (e) {} schedule(); }
function schedule() { if (!ready) return; st("Saving…", "warn"); clearTimeout(tm); tm = setTimeout(flush, 750); }
function flush() {
  tm = null; if (busy) { again = true; return; } busy = true;
  srv("saveAll", JSON.stringify(S)).then(() => {
    busy = false; if (again) { again = false; flush(); } else st("Synced to Sheet", "ok");
  }).catch(() => { busy = false; st("Save pending", "err"); });
}
function safeRender() { if (sheet || /INPUT|SELECT/.test((document.activeElement || {}).tagName || "")) return; render(); }
function setSpin(on) { const b = $("#refBtn"); if (b) b.classList.toggle("spinning", on); }
async function manualSync() {
  if (!GS) { toast("Preview mode — connect Google Sheet for live feeds"); return; }
  setSpin(true); st("Refreshing prices…", "warn");
  const tasks = [];
  if (S.holds.some(h => h.type === "gold" || h.type === "sgb")) tasks.push(getRate(0));
  if (S.holds.some(h => h.type === "mf" && h.mfCode)) tasks.push(getMFNavs(0));
  if (S.holds.some(h => (h.type === "stock" || h.type === "goldetf") && h.ticker)) tasks.push(getStockPrices(0));
  await Promise.allSettled(tasks);
  pull(); setSpin(false); toast("Live prices refreshed");
}
function pull() {
  if (!GS || tm || busy) return;
  st("Syncing…", "warn");
  srv("load").then(n => {
    if (!n.accs.length && !n.holds.length && !n.snaps.length && !(n.cf || []).length) {
      if (n.templateStatus === "cleared") {
        S = Object.assign(S, { mems: [{ id: 1, name: "Me", icon: "🙂" }], accs: [], holds: [], snaps: [], cf: [], sips: [], policies: [], bills: [], transfers: [], _cleared: true });
        try { localStorage.setItem("nw1", JSON.stringify(S)); } catch (e) {}
        ready = true; safeRender(); st("Sheet cleared · ready", "ok"); return;
      }
      ready = true; if (S.accs.length) flush(); else st("Connected to Sheet", "ok"); return;
    }
    n.holds.forEach(h => {
      if (!h.purity) h.purity = 22;
      if (!Array.isArray(h.contribs)) h.contribs = [];
      if (!Array.isArray(h.disb)) h.disb = [];
      if (!Array.isArray(h.loanRates)) h.loanRates = [];
      if (!Array.isArray(h.prepays)) h.prepays = [];
    });
    n.snaps.sort((a, b) => a.d < b.d ? -1 : 1);
    if (!n.cf) n.cf = [];
    S = Object.assign(S, n);
    ensureMem(); ready = true;
    try { localStorage.setItem("nw1", JSON.stringify(S)); } catch (e) {}
    safeRender(); st("Synced to Sheet", "ok");
    if (S.holds.some(h => h.type === "gold" || h.type === "sgb")) getRate(0);
    if (S.holds.some(h => h.type === "mf" && h.mfCode)) getMFNavs(0);
    if (S.holds.some(h => (h.type === "stock" || h.type === "goldetf") && h.ticker)) getStockPrices(0);
  }).catch(err => { const msg = (err && err.message) ? err.message : "Offline · cached"; st(msg.slice(0, 34), "err"); console.error("Sync error:", msg); if (msg.toLowerCase().includes("security code")) toast("Wrong Security Code in Settings"); else if (msg.toLowerCase().includes("non-json")) toast("Check Web App URL & Anyone access"); });
}
function getRate(m) {
  if (!GS) { if (m) toast("Connect Google Sheet for live rates"); return Promise.resolve(); }
  return srv("goldRate", S.ccy).then(r => {
    RATE = r; try { localStorage.setItem("nwrate", JSON.stringify(r)); } catch (e) {}
    if (m) toast("Gold rate updated"); safeRender();
  }).catch(() => { if (m) toast("Couldn't fetch gold rate"); });
}
function getMFNavs(m) {
  if (!GS) return Promise.resolve();
  const codes = [...new Set(S.holds.filter(h => h.type === "mf" && h.mfCode).map(h => h.mfCode))];
  if (!codes.length) return Promise.resolve();
  return srv("mfNavs", codes).then(r => {
    MFNAVS = Object.assign({}, MFNAVS, r || {}); try { localStorage.setItem("nwmf", JSON.stringify(MFNAVS)); } catch (e) {}
    if (m) toast("MF NAVs refreshed"); safeRender();
  }).catch(() => {});
}
function getStockPrices(m) {
  if (!GS) return Promise.resolve();
  const tickers = [...new Set(S.holds.filter(h => (h.type === "stock" || h.type === "goldetf") && h.ticker).map(h => h.ticker.toUpperCase()))];
  if (!tickers.length) return Promise.resolve();
  return srv("stockPrices", tickers).then(r => {
    STOCKS = Object.assign({}, STOCKS, r || {}); try { localStorage.setItem("nwstk", JSON.stringify(STOCKS)); } catch (e) {}
    if (m) toast("Prices refreshed"); safeRender();
  }).catch(() => {});
}

