// ========== GITHUB PAGES + CUSTOM LOGO CONFIG ==========
const API_URL = "";          // Paste your deployed Google Apps Script Web App URL (ends in /exec)
const CUSTOM_LOGO_URL = "./logo.png";  // Just upload logo.png next to index.html on GitHub
// =======================================================
function getApiUrl() {
  try { return (localStorage.getItem("nw_api_url") || API_URL || "").trim(); } catch (e) { return (API_URL || "").trim(); }
}
function getApiToken() {
  try { return (localStorage.getItem("nw_api_token") || "").trim(); } catch (e) { return ""; }
}
function applyCustomLogo() {
  if (!CUSTOM_LOGO_URL) return;
  const fav = document.getElementById("favIcon");
  const app = document.getElementById("appleIcon");
  if (fav) { fav.removeAttribute("type"); fav.href = CUSTOM_LOGO_URL; }
  if (app) app.href = CUSTOM_LOGO_URL;
  const lg = document.querySelector(".logo");
  if (lg) lg.innerHTML = `<img src="${CUSTOM_LOGO_URL}" alt="Logo" style="width:100%;height:100%;object-fit:cover;border-radius:12px" onerror="this.remove()">`;
}
const IC = {
  home:`<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>`,
  layers:`<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>`,
  plus:`<path d="M12 5v14M5 12h14"/>`,
  wallet:`<path d="M20 7H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 13h.01"/><path d="M2 9l14-4 2 2"/>`,
  spark:`<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>`,
  settings:`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
  eye:`<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>`,
  eyeOff:`<path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 4.2A10 10 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2"/><path d="M1 1l22 22"/>`,
  refresh:`<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>`,
  search:`<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>`,
  bank:`<path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 21h20M12 3l9 5H3l9-5z"/>`,
  fd:`<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>`,
  stock:`<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>`,
  mf:`<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.6A9 9 0 0 1 20.4 9H15z"/>`,
  crypto:`<circle cx="12" cy="12" r="9"/><path d="M9.5 8h4a2 2 0 0 1 0 4h-4m0 0h4.5a2 2 0 0 1 0 4H9.5m0-8v8m2-10v2m0 8v2"/>`,
  gold:`<path d="M6 17h12l-2-5H8l-2 5z"/><path d="M9 12h6l-1.5-4h-3L9 12z"/>`,
  shield:`<path d="M12 3l8 4v5c0 5-3.4 8.2-8 9-4.6-.8-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/>`,
  re:`<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>`,
  other:`<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`,
  loan:`<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>`,
  trendUp:`<path d="M22 7l-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>`,
  trendDown:`<path d="M22 17l-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>`,
  drop:`<path d="M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z"/>`,
  target:`<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>`,
  clock:`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  scale:`<path d="M12 3v18M5 7h14M5 7l-2 6h4l-2-6zM19 7l-2 6h4l-2-6z"/>`,
  download:`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>`,
  upload:`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>`,
  chev:`<path d="M9 18l6-6-6-6"/>`,
  chevL:`<path d="M15 18l-6-6 6-6"/>`,
  trash:`<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>`,
  users:`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>`,
  check:`<path d="M20 6L9 17l-5-5"/>`,
  pct:`<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>`,
  card:`<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>`,
  bolt:`<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>`,
  brief:`<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>`
};
const ic = (name, size = 18, sw = 1.9) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IC[name] || IC.other}</svg>`;

// ---------- Asset & Liability Types ----------
const TYPES = {
  bank:    { label: "Bank & cash",  color: "#5fa8f5", bg: "#dbeeff", icon: "bank",   group: "liquid" },
  fd:      { label: "FD & bonds",   color: "#7cc2f2", bg: "#e2f2ff", icon: "fd",     group: "liquid" },
  mf:      { label: "Mutual funds", color: "#9b72cf", bg: "#ece2f7", icon: "mf",     group: "invest" },
  stock:   { label: "Stocks & ETF", color: "#2d9f89", bg: "#dcf4ee", icon: "stock",  group: "invest" },
  epf:     { label: "EPF",          color: "#437fe0", bg: "#dce9ff", icon: "shield", group: "govt" },
  ppf:     { label: "PPF",          color: "#6b9af7", bg: "#e5efff", icon: "shield", group: "govt" },
  ssy:     { label: "SSY",          color: "#d86b99", bg: "#ffe6f0", icon: "shield", group: "govt" },
  nps:     { label: "NPS",          color: "#7d68d6", bg: "#eae5ff", icon: "shield", group: "govt" },
  sgb:     { label: "SGB",          color: "#cf9615", bg: "#fff4cc", icon: "gold",   group: "gold" },
  gold:    { label: "Phys. gold",   color: "#c99b18", bg: "#fbf3d1", icon: "gold",   group: "gold" },
  goldetf: { label: "Gold ETF",     color: "#b8860b", bg: "#faefc2", icon: "gold",   group: "gold" },
  crypto:  { label: "Crypto",       color: "#d9922b", bg: "#fdf0d8", icon: "crypto", group: "invest" },
  re:      { label: "Real estate",  color: "#e07a9e", bg: "#fde6ee", icon: "re",     group: "hard" },
  other:   { label: "Other",        color: "#6b7d99", bg: "#eaeff6", icon: "other",  group: "hard" },
  loan:    { label: "Loan",         color: "#cf3c62", bg: "#ffe3ea", icon: "loan",   group: "debt" }
};
const LIQ = ["bank", "fd", "stock", "mf", "crypto", "sgb", "goldetf"];
const GOAL_COLORS = ["#a2d2ff", "#cdb4db", "#ffc8dd", "#bde0fe", "#ffafcc", "#99e2d2"];
const CF_TYPES = {
  salary:    { label: "Salary",          dir: "in",  bg: "#dcf4ee", col: "#0f766e", ic: "brief" },
  dividend:  { label: "Dividend",        dir: "in",  bg: "#ece2f7", col: "#5b21b6", ic: "trendUp" },
  other_inc: { label: "Other income",    dir: "in",  bg: "#dbeeff", col: "#0f3a63", ic: "plus" },
  cc_bill:   { label: "Credit card bill",dir: "out", bg: "#ffe3ea", col: "#be123c", ic: "card" },
  upi:       { label: "Monthly UPI",     dir: "out", bg: "#fef6dc", col: "#a16207", ic: "bolt" },
  other_exp: { label: "Other bill",      dir: "out", bg: "#eaeff6", col: "#334155", ic: "other" }
};
const UPI_CATS = ["Groceries", "Dining", "Fuel & Travel", "Utilities", "Shopping", "Misc"];

const DEFAULT_RATES = {
  ppf: [{ d: "2018-04-01", r: 7.6 }, { d: "2018-10-01", r: 8.0 }, { d: "2019-07-01", r: 7.9 }, { d: "2020-04-01", r: 7.1 }],
  ssy: [{ d: "2018-04-01", r: 8.1 }, { d: "2018-10-01", r: 8.5 }, { d: "2019-07-01", r: 8.4 }, { d: "2020-04-01", r: 7.6 }, { d: "2023-04-01", r: 8.0 }, { d: "2024-01-01", r: 8.2 }],
  epf: [{ d: "2019-04-01", r: 8.5 }, { d: "2021-04-01", r: 8.1 }, { d: "2022-04-01", r: 8.15 }, { d: "2023-04-01", r: 8.25 }]
};

const DEFAULT_HOLIDAYS = [
  "2026-01-26","2026-03-03","2026-03-26","2026-03-31","2026-04-03","2026-04-14","2026-05-01","2026-08-15","2026-10-02","2026-10-20","2026-11-24","2026-12-25",
  "2027-01-26","2027-03-22","2027-04-14","2027-05-01","2027-08-15","2027-10-02","2027-12-25"
];
const DOW_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function ym(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); }
const TK = ymd(new Date());

// ---------- State ----------
let S = {
  cur: "₹", ccy: "INR", every: 30, adj: 0, manual: 0, exp: 0,
  goals: [], targets: {}, rates: JSON.parse(JSON.stringify(DEFAULT_RATES)),
  sips: [], holidays: DEFAULT_HOLIDAYS.slice(), policies: [], bills: [], transfers: [], trades: [], mfTrades: [], foTrades: [], efMonths: 6,
  mems: [], accs: [], holds: [], snaps: [], cf: []
};
let view = "all", RATE = null, MFNAVS = {}, STOCKS = {}, hide = false, tab = "home", wTab = "assets", cfTab = "overview", insTab = "overview", sheet = null;
let dr = {}, uv = {}, uDate = TK, range = "ALL", chartMode = "nw", cfMonth = ym(new Date());
let cardFilter = "", cardMode = "calendar", cycleScope = "current", allTxKind = "all";
let aSearch = "", aFilter = "all", aSort = "val", lastChartPts = [];

try {
  const r = localStorage.getItem("nw1"); if (r) S = Object.assign(S, JSON.parse(r));
  const g = localStorage.getItem("nwrate"); if (g) RATE = JSON.parse(g);
  const m = localStorage.getItem("nwmf"); if (m) MFNAVS = JSON.parse(m);
  const st = localStorage.getItem("nwstk"); if (st) STOCKS = JSON.parse(st);
  hide = localStorage.getItem("nwhide") == "1";
  view = localStorage.getItem("nwview") || "all";
} catch (e) {}

const ensureRates = () => {
  if (!S.rates) S.rates = {};
  ["ppf", "ssy", "epf"].forEach(k => {
    if (!Array.isArray(S.rates[k]) || !S.rates[k].length) S.rates[k] = JSON.parse(JSON.stringify(DEFAULT_RATES[k]));
  });
};
function ensureMem() {
  if (!S.mems) S.mems = [];
  if (!S.goals) S.goals = [];
  if (!S.targets) S.targets = {};
  if (!S.cf) S.cf = [];
  if (!Array.isArray(S.sips)) S.sips = [];
  if (!Array.isArray(S.holidays)) S.holidays = DEFAULT_HOLIDAYS.slice();
  if (!Array.isArray(S.policies)) S.policies = [];
  if (!Array.isArray(S.bills)) S.bills = [];
  if (!Array.isArray(S.transfers)) S.transfers = [];
  if (!Array.isArray(S.trades)) S.trades = [];
  if (!Array.isArray(S.mfTrades)) S.mfTrades = [];
  if (!Array.isArray(S.foTrades)) S.foTrades = [];
  if (!S.efMonths) S.efMonths = 6;
  ensureRates();
  if (!S.mems.length) S.mems = [{ id: uid(), name: "Me", icon: "🙂" }];
  S.accs.forEach(a => { if (!a.mem || !S.mems.some(m => m.id == a.mem)) a.mem = S.mems[0].id; });
  if (view != "all" && !S.mems.some(m => m.id == view)) view = "all";
}
const $ = s => document.querySelector(s);
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const loc = () => S.ccy === "INR" ? "en-IN" : "en-US";
const num = n => Math.round(n).toLocaleString(loc());
const fm = n => hide ? S.cur + " ••••" : (n < 0 ? "−" : "") + S.cur + num(Math.abs(n));
function fc(n) {
  if (hide) return S.cur + "••••";
  const a = Math.abs(n), s = n < 0 ? "−" : "";
  let v;
  if (S.ccy === "INR") v = a >= 1e7 ? (a / 1e7).toFixed(2) + " Cr" : a >= 1e5 ? (a / 1e5).toFixed(2) + " L" : a >= 1e3 ? (a / 1e3).toFixed(1) + "K" : Math.round(a);
  else v = a >= 1e9 ? (a / 1e9).toFixed(2) + "B" : a >= 1e6 ? (a / 1e6).toFixed(2) + "M" : a >= 1e3 ? (a / 1e3).toFixed(1) + "K" : Math.round(a);
  return s + S.cur + v;
}
const pc = x => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(1) + "%";
const fd = d => { if (!d) return ""; return new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); };
const fdShort = d => new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" });
const fdMY = d => d ? new Date(d + "T00:00").toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "";
const monthLbl = ymStr => new Date(ymStr + "-01T00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" });
const days = d => Math.floor((new Date(TK + "T00:00") - new Date(d + "T00:00")) / 864e5);
const daysTo = d => Math.floor((new Date(d + "T00:00") - new Date(TK + "T00:00")) / 864e5);
const uid = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);
function toast(t) { const e = $("#toast"); e.textContent = t; e.className = "s"; setTimeout(() => e.className = "", 2000); }
function evalMath(str) {
  const clean = String(str).replace(/,/g, "").replace(/[^\d.+\-*/()]/g, "");
  if (!clean || !/^[0-9.+\-*/()]+$/.test(clean)) return parseFloat(clean) || 0;
  try { const v = Function('"use strict";return (' + clean + ')')(); return Number.isFinite(v) ? v : 0; }
  catch (e) { return parseFloat(clean) || 0; }
}
ensureMem();

const accMem = id => (S.accs.find(a => a.id == id) || {}).mem;
const HS = () => view == "all" ? S.holds : S.holds.filter(h => accMem(h.acc) == view);
const VA = () => view == "all" ? S.accs : S.accs.filter(a => a.mem == view);
const CF = () => view == "all" ? (S.cf || []) : (S.cf || []).filter(c => !c.mem || c.mem == view);
const memName = () => view == "all" ? (S.mems.length > 1 ? "Family" : "Your") : ((S.mems.find(m => m.id == view) || {}).name || "") + "'s";
const dm = () => dr.nmem || (view != "all" ? +view : S.mems[0].id);

function setView(v) { view = v; try { localStorage.setItem("nwview", v); } catch (e) {} render(); }
function toggleHide() { hide = !hide; try { localStorage.setItem("nwhide", hide ? 1 : 0); } catch (e) {} render(); }

