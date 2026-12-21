// ---------- HOME ----------
function vHome() {
  if (!S.holds.length && !(S.cf || []).length) {
    return `<div class="card empty" style="margin-top:10px">
      <div class="empty-ic">${ic("trendUp", 26, 2)}</div>
      <h2 style="margin:0 0 6px;font-size:20px">Your private finance OS</h2>
      <p class="sub" style="max-width:360px;margin:0 auto 18px">Separate Assets & Liabilities, live Stocks / MF / Gold ETF / SGB, auto-compounding FD / PPF / SSY / EPF, full Loan Ledgers, and Cash Flow — all in your own Google Sheet.</p>
      <div class="btn-row" style="max-width:340px;margin:0 auto;flex-direction:column">
        <button class="btn" onclick="openHold()">${ic("plus", 17, 2.3)} Add your first asset or loan</button>
        <button class="btn alt" onclick="loadDemo()">Load sample demo data</button>
      </div>
    </div>`;
  }
  const t = tot(), al = alloc(), pts = series();
  const basePt = pts.length >= 2 ? pts[0] : (S.snaps.length ? snapBreakdown(S.snaps[S.snaps.length - 1]) : null);
  const deltaKey = chartMode === "a" ? "a" : chartMode === "l" ? "l" : "n";
  const heroVal = chartMode === "a" ? t.a : chartMode === "l" ? t.l : t.n;
  const delta = basePt ? heroVal - basePt[deltaKey] : 0;
  const deltaPct = basePt && Math.abs(basePt[deltaKey]) > 0.5 ? delta / Math.abs(basePt[deltaKey]) * 100 : null;
  const isGood = chartMode === "l" ? delta <= 0 : delta >= 0;
  const mc = monthCF(ym(new Date()));
  const debtRatio = t.a > 0 ? Math.round(t.l / t.a * 100) : 0;
  const goal = S.goals && S.goals[0];
  const goalPct = goal && goal.target > 0 ? Math.min(100, Math.max(0, t.n / goal.target * 100)) : 0;

  return `${mbar()}
  <div class="bento bento-home">
    <div class="card hero">
      <div class="row">
        <span class="hero-kicker">${esc(memName())} ${chartMode === "a" ? "assets" : chartMode === "l" ? "liabilities" : "net worth"}</span>
        <div class="seg">${[["n", "NW"], ["a", "Assets"], ["l", "Debt"]].map(([k, l]) => `<button class="${chartMode === k ? "on" : ""}" onclick="chartMode='${k}';render()">${l}</button>`).join("")}</div>
      </div>
      <div class="hero-val num">${fm(heroVal)}</div>
      <div class="row" style="flex-wrap:wrap;gap:6px">
        ${basePt ? `<span class="badge ${isGood ? "ok" : "bad"}">${delta >= 0 ? "▲" : "▼"} ${fc(Math.abs(delta))}${deltaPct !== null ? " (" + pc(deltaPct) + ")" : ""}</span>` : `<span class="badge soft">Record 1st snapshot</span>`}
        <div class="seg">${["1M", "3M", "6M", "1Y", "ALL"].map(r => `<button class="${range === r ? "on" : ""}" onclick="range='${r}';render()">${r}</button>`).join("")}</div>
      </div>
      ${areaChart(pts)}
    </div>

    <div class="grid2" style="align-content:start">
      <div class="kpi" onclick="go('wealth','assets')" style="cursor:pointer">
        <div class="kpi-top"><span class="kpi-label">Total Assets</span><div class="kpi-ic" style="background:var(--ice)">${ic("trendUp", 15)}</div></div>
        <div class="kpi-val num">${fc(t.a)}</div>
        <div class="kpi-sub">${HS().filter(h => h.type !== "loan").length} holdings ›</div>
      </div>
      <div class="kpi" onclick="go('wealth','liab')" style="cursor:pointer">
        <div class="kpi-top"><span class="kpi-label">Liabilities</span><div class="kpi-ic" style="background:var(--pink)">${ic("loan", 15)}</div></div>
        <div class="kpi-val num">${fc(t.l)}</div>
        <div class="kpi-sub">${t.l > 0 ? debtRatio + "% of assets ›" : "Debt free"}</div>
      </div>
      <div class="kpi" onclick="go('cf')" style="cursor:pointer">
        <div class="kpi-top"><span class="kpi-label">This Month</span><div class="kpi-ic" style="background:#dcf4ee">${ic("wallet", 15)}</div></div>
        <div class="kpi-val num">${mc.inc > 0 ? mc.rate + "%" : fc(mc.out)}</div>
        <div class="kpi-sub">${mc.inc > 0 ? "Savings rate" : "Outflow logged"}</div>
      </div>
      <div class="kpi" onclick="go('ins')" style="cursor:pointer">
        <div class="kpi-top"><span class="kpi-label">Top Mix</span><div class="kpi-ic" style="background:var(--thistle)">${ic("mf", 15)}</div></div>
        <div class="row" style="gap:6px">${al.length ? `<div><div class="kpi-val num" style="font-size:17px">${Math.round(al[0].v / (t.a || 1) * 100)}%</div><div class="kpi-sub">${al[0].label}</div></div>${donutSVG(al, 44, 10)}` : `<div class="kpi-sub">—</div>`}</div>
      </div>
      ${goal ? `<div class="kpi" style="grid-column:1 / -1;cursor:pointer" onclick="openGoal(${goal.id})">
        <div class="row"><span class="kpi-label">${esc(goal.name)}</span><span class="badge thistle num">${Math.round(goalPct)}%</span></div>
        <div class="bar"><i style="width:${goalPct}%;background:${goal.color || "var(--thistle)"}"></i></div>
        <div class="row kpi-sub num"><span>${fc(t.n)}</span><span>Goal ${fc(goal.target)}</span></div>
      </div>` : `<div class="kpi" style="grid-column:1 / -1;cursor:pointer;flex-direction:row;align-items:center" onclick="openGoal()">
        <div class="kpi-ic" style="background:var(--thistle)">${ic("target", 15)}</div>
        <div style="flex:1"><div style="font-size:13px;font-weight:700">Set a net-worth goal</div><div class="kpi-sub">Track progress to your target corpus</div></div>
        ${ic("chev", 15)}
      </div>`}
    </div>
  </div>

  ${t.ccDue > 0 ? `<div class="banner" style="margin-top:12px;border-color:#fda4af;background:#ffe9ef">
    <div class="row-start"><div class="kpi-ic" style="background:#fecdd3">${ic("card", 15)}</div><div><b style="font-size:13.5px">${unpaidCC().length} unpaid credit card bill${unpaidCC().length > 1 ? "s" : ""}</b><div class="sub num">Total due: ${fc(t.ccDue)}</div></div></div>
    <button class="btn sm" onclick="go('wealth','liab')">View</button>
  </div>` : ""}

  ${(() => {
    const sp = monthSIPSchedule(ym(new Date()));
    if (!sp.total) return "";
    const pl = monthCashPlan(ym(new Date()));
    return `<div class="card" style="margin-top:12px;cursor:pointer" onclick="go('cf')">
      <div class="row"><b style="font-size:13.5px">Monthly SIP Progress</b><span class="badge ${pl.nowGap >= 0 ? "ok" : "bad"}">${pl.nowGap >= 0 ? "Buffer +" + fc(pl.nowGap) : "Short " + fc(-pl.nowGap)}</span></div>
      <div class="bar" style="height:8px;margin:7px 0"><i style="width:${sp.pct}%;background:linear-gradient(90deg,var(--sky),#2d9f89)"></i></div>
      <div class="row kpi-sub num"><span>Done: ${fc(sp.doneAmt)} (${sp.doneCnt})</span><span>Pending: <b>${fc(sp.pendAmt)}</b> (${sp.pendCnt}) · Target ${fc(sp.total)}</span></div>
    </div>`;
  })()}
  ${memberSplitCard()}
  <div class="sec-h"><h2>Highlights</h2><button class="link-btn" onclick="go('ins')">All insights ${ic("chev", 14)}</button></div>
  <div class="card">${insights().slice(0, 3).map(insRow).join("") || `<div class="sub">Insights appear after you add holdings.</div>`}</div>`;
}
function insRow(x) {
  return `<div class="ins-item"><div class="ins-ic" style="background:${x.bg};color:${x.col}">${ic(x.ic, 16)}</div><div><b>${x.h}</b><span>${x.t}</span></div></div>`;
}

// ---------- WEALTH (SEPARATED ASSETS | LIABILITIES) ----------
function holdSubtitle(h) {
  const T = TYPES[h.type], m = valMode(h);
  const pill = m === "live" ? `<span class="badge live">LIVE</span> ` : m === "auto" ? `<span class="badge auto">AUTO</span> ` : "";
  if (h.type === "gold") return pill + `${h.grams}g · ${h.purity}K`;
  if (h.type === "goldetf") {
    const q = STOCKS[(h.ticker || "").toUpperCase()];
    return pill + `${esc((h.ticker || "").toUpperCase())}${q ? " · " + S.cur + q.price.toFixed(1) : ""} · ${h.units}u`;
  }
  if (h.type === "sgb") { const s = calcSGB(h); return pill + `${h.grams}g${s.annualCoupon > 0 ? " · 2.5% " + fc(s.annualCoupon) + "/yr" : ""}`; }
  if (h.type === "mf" && h.mfCode) return pill + `NAV ${MFNAVS[h.mfCode] ? S.cur + MFNAVS[h.mfCode].nav.toFixed(1) : "—"} · ${h.units}u`;
  if (h.type === "stock" && h.ticker) { const q = STOCKS[h.ticker.toUpperCase()]; return pill + `${esc(h.ticker.toUpperCase())}${q ? " · " + S.cur + q.price.toFixed(1) : ""} · ${h.units} sh`; }
  if (h.type === "fd") {
    const f = calcFD(h);
    if (!f) return pill + T.label;
    if (f.isPayout) return pill + `${h.rate}% · ${fc(f.perPayout)}/${f.payoutFreq}${f.nextPayoutDate ? " · next " + fdShort(f.nextPayoutDate) : ""}`;
    return pill + `${h.rate}% · +${fc(f.interest)} int${h.mat ? " · mat " + fdShort(h.mat) : ""}`;
  }
  if (h.type === "ppf" || h.type === "ssy" || h.type === "epf") { const sc = calcScheme(h); return pill + (sc ? `${sc.activeRate}% RoI · +${fc(sc.accrued)} FY int` : T.label); }
  if (h.type === "nps") return pill + (h.units > 0 ? `${h.units}u · NAV ${S.cur}${h.anchorBal || 0}` : "Statement balance");
  if (h.type === "bank") { const si = calcSavingsInterest(h); if (si) return pill + `${si.rate}% p.a. · Est. Qtr Int ${fc(si.accrued)}`; return pill + (h.startDate ? `${T.label} · as of ${fdShort(h.startDate)}` : T.label); }
  return pill + (h.mat ? `${T.label} · mat. ${fdShort(h.mat)}` : T.label);
}

function vWealth() {
  const t = tot();
  const switcher = `<div class="seg-lg">
    <button class="${wTab === "assets" ? "on" : ""}" onclick="wTab='assets';render()">Assets · ${fc(t.a)}</button>
    <button class="${wTab === "liab" ? "on" : ""}" onclick="wTab='liab';render()">Liabilities · ${fc(t.l)}</button>
  </div>`;
  return `${mbar()}${switcher}${wTab === "liab" ? vLiabilities() : vAssetsOnly()}`;
}

let COLL = {};
try { COLL = JSON.parse(localStorage.getItem("nw_coll") || "{}") || {}; } catch {}
const isColl = k => !!COLL[k];
function togColl(k) {
  COLL[k] = !COLL[k];
  try { localStorage.setItem("nw_coll", JSON.stringify(COLL)); } catch {}
  render();
}
function setAllColl(keys, state) {
  keys.forEach(k => { COLL[k] = !!state; });
  try { localStorage.setItem("nw_coll", JSON.stringify(COLL)); } catch {}
  render();
}
const chev = open => `<span class="chev-rot ${open ? "open" : ""}">${ic("chev", 14)}</span>`;

function vAssetsOnly() {
  const filters = [["all", "All"], ["liquid", "Liquid"], ["invest", "Equity/MF"], ["govt", "EPF/PPF/NPS"], ["gold", "Gold/SGB"]];
  const ta = tot().a || 1;
  const matchH = h => {
    if (h.type === "loan") return false;
    if (aFilter !== "all" && TYPES[h.type].group !== aFilter) return false;
    if (aSearch.trim()) {
      const q = aSearch.toLowerCase();
      const accN = ((S.accs.find(a => a.id == h.acc) || {}).name || "").toLowerCase();
      if (!h.name.toLowerCase().includes(q) && !TYPES[h.type].label.toLowerCase().includes(q) && !accN.includes(q) && !(h.ticker || "").toLowerCase().includes(q)) return false;
    }
    return true;
  };
  const sortFn = (a, b) => aSort === "name" ? a.name.localeCompare(b.name) : aSort === "gain" ? ((b.cost > 0 ? (cur(b) - b.cost) / b.cost : -999) - (a.cost > 0 ? (cur(a) - a.cost) / a.cost : -999)) : cur(b) - cur(a);
  const fmtN = p => p > 0 ? Math.round(p).toLocaleString("en-IN") : "—";
  const holdRow = h => {
    const T = TYPES[h.type], v = cur(h);
    const hasGain = h.cost > 0 && !["ppf", "ssy", "epf"].includes(h.type);
    const gPct = hasGain ? (v - h.cost) / h.cost * 100 : 0;
    const m = ["stock", "goldetf", "mf"].includes(h.type) ? holdUnitMetrics(h) : null;
    if (m) {
      const _tk = (h.ticker || "").toUpperCase();
      const _q = STOCKS[_tk] || STOCKS[baseTicker(_tk)] || null;
      return kiteRowHTML({
        onclick: "openHold(" + h.id + ")",
        title: h.name,
        qty: m.qty, avgBuy: m.avgBuy, ltp: m.ltp, cost: m.cost, curVal: v,
        dayChg: _q && typeof _q.chg === "number" ? _q.chg : null,
        pf: groupPerfStats({ items: [h], curVal: v, cost: m.cost }),
        splits: (h.type === "stock" || h.type === "goldetf") ? splitsForHolding(h.ticker, h.acc) : []
      });
    }
    return `<div class="li" onclick="openHold(${h.id})">
      <div class="li-ic" style="background:${T.bg}">${ic(T.icon, 17)}</div>
      <div class="li-m"><b>${esc(h.name)}</b><div class="sub">${holdSubtitle(h)}</div>
        <div class="bar" style="height:4px;margin-top:5px;max-width:120px"><i style="width:${Math.max(3, Math.min(100, v / ta * 100))}%;background:${T.color}"></i></div>
      </div>
      <div class="li-r"><b class="num">${fm(v)}</b>${hasGain ? `<span class="sub num" style="color:${gPct >= 0 ? "var(--ok)" : "var(--bad)"};font-weight:650">${pc(gPct)}</span>` : ""}</div>
    </div>`;
  };
  const SEC_ORDER = ["stock", "mf", "goldetf", "sgb", "crypto", "bank", "fd", "epf", "ppf", "ssy", "nps", "gold", "re", "cash"];
  const SEC_LABEL = { stock: "Stocks", mf: "Mutual Funds", goldetf: "Gold ETFs", sgb: "SGBs", crypto: "Crypto", bank: "Bank", fd: "Fixed Deposits", epf: "EPF", ppf: "PPF", ssy: "SSY", nps: "NPS", gold: "Physical Gold", re: "Real Estate", cash: "Cash" };
  const secHdr = (t, cnt, sumVal, cKey) => {
    const open = !isColl(cKey);
    return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;margin-top:8px;border-radius:8px;background:var(--surface-2);font-size:10.5px;font-weight:700;color:var(--muted);letter-spacing:.02em;cursor:pointer;user-select:none" onclick="togColl('${cKey}')"><span style="display:inline-flex;align-items:center;gap:4px">${chev(open)}${(SEC_LABEL[t] || (TYPES[t] && TYPES[t].label) || t).toUpperCase()} · ${cnt}</span><span class="num" style="color:var(--ink)">${fc(sumVal)}</span></div>`;
  };
  const allCardKeys = [];
  let famCard = "";
  if (view === "all") {
    const groups = buildFamGroups(matchH);
    const gSort = (a, b) => aSort === "name" ? a.name.localeCompare(b.name) : aSort === "gain" ? (b.pnlPct - a.pnlPct) : (b.curVal - a.curVal);
    if (groups.length) {
      const byType = {};
      groups.forEach(g => { (byType[g.type] = byType[g.type] || []).push(g); });
      const orderedTypes = [...SEC_ORDER.filter(t => byType[t]), ...Object.keys(byType).filter(t => !SEC_ORDER.includes(t))];
      allCardKeys.push("fam_root");
      const famOpen = !isColl("fam_root");
      const famTot = groups.reduce((s, g) => s + g.curVal, 0);
      const sectionsHtml = famOpen ? orderedTypes.map(t => {
        const list = byType[t].sort(gSort);
        const sVal = list.reduce((s, g) => s + g.curVal, 0);
        const sKey = "fam_" + t;
        const sOpen = orderedTypes.length <= 1 || !isColl(sKey);
        return (orderedTypes.length > 1 ? secHdr(t, list.length, sVal, sKey) : "") + (sOpen ? list.map(g => {
          const memCnt = new Set(g.items.map(it => accMem(it.acc))).size;
          const _tk = (g.ticker || "").toUpperCase();
          const _q = STOCKS[_tk] || STOCKS[baseTicker(_tk)] || null;
          return kiteRowHTML({
            onclick: "openFamHold('" + escAttr(g.key) + "')",
            title: g.name,
            tag: memCnt > 1 ? (memCnt + " members") : "",
            qty: g.qty, avgBuy: g.avgBuy, ltp: g.ltp, cost: g.cost, curVal: g.curVal,
            dayChg: _q && typeof _q.chg === "number" ? _q.chg : null,
            pf: groupPerfStats(g),
            splits: (g.type === "stock" || g.type === "goldetf") ? splitsForHolding(g.ticker, null) : []
          });
        }).join("") : "");
      }).join("") : "";
      famCard = `<div class="card" style="margin-top:12px;padding:10px 12px">
        <div class="row" style="cursor:pointer;user-select:none;margin-bottom:${famOpen ? "2px" : "0"}" onclick="togColl('fam_root')">
          <span class="row-start" style="gap:6px">${chev(famOpen)}<b style="font-size:12.5px">Family Consolidated (${groups.length})</b></span>
          <span class="row-start" style="gap:6px"><b class="num" style="font-size:12.5px">${fc(famTot)}</b></span>
        </div>
        ${sectionsHtml}
      </div>`;
    }
  }
  const cards = famCard + VA().map(a => {
    const hs = S.holds.filter(h => h.acc == a.id && matchH(h));
    if (!hs.length) return "";
    const tv = hs.reduce((s, h) => s + cur(h), 0);
    const owner = view === "all" ? S.mems.find(m => m.id == a.mem) : null;
    const byType = {};
    hs.forEach(h => { (byType[h.type] = byType[h.type] || []).push(h); });
    const orderedTypes = [...SEC_ORDER.filter(t => byType[t]), ...Object.keys(byType).filter(t => !SEC_ORDER.includes(t))];
    const cKey = "acc_" + a.id;
    allCardKeys.push(cKey);
    const aOpen = !isColl(cKey);
    const innerHtml = aOpen ? orderedTypes.map(t => {
      const list = byType[t].sort(sortFn);
      const sVal = list.reduce((s, h) => s + cur(h), 0);
      const sKey = cKey + "_" + t;
      const sOpen = orderedTypes.length <= 1 || !isColl(sKey);
      return (orderedTypes.length > 1 ? secHdr(t, list.length, sVal, sKey) : "") + (sOpen ? list.map(holdRow).join("") : "");
    }).join("") : "";
    return `<div class="card" style="margin-top:12px">
      <div class="row" style="cursor:pointer;user-select:none;margin-bottom:${aOpen ? "6px" : "0"}" onclick="togColl('${cKey}')">
        <div class="row-start" style="gap:6px">${chev(aOpen)}<span style="font-size:17px">${esc(a.icon || "🏦")}</span><b>${esc(a.name)}</b>${owner ? `<span class="badge soft">${esc(owner.name)}</span>` : ""}</div>
        <div class="row-start" style="gap:6px"><b class="num">${fm(tv)}</b><button type="button" class="link-btn" style="font-size:11px;padding:2px 4px" onclick="event.stopPropagation();openAcc(${a.id})">Edit</button></div>
      </div>
      ${innerHtml}
    </div>`;
  }).join("");

  return `<div class="search-wrap">${ic("search", 16)}<input placeholder="Search holdings, tickers, accounts…" value="${esc(aSearch)}" oninput="aSearch=this.value;render();const s=$('.search-wrap input');if(s){s.focus();s.setSelectionRange(s.value.length,s.value.length)}"></div>
  <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:4px">
    <div class="chips" style="margin:0">${filters.map(([k, l]) => `<button class="chip-btn ${aFilter === k ? "on" : ""}" onclick="aFilter='${k}';render()">${l}</button>`).join("")}</div>
    <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
    ${allCardKeys.length ? (() => { const anyOpen = allCardKeys.some(k => !isColl(k)); return `<button type="button" class="chip-btn" style="padding:6px 10px;font-size:11.5px" onclick="setAllColl(${JSON.stringify(allCardKeys).replace(/"/g, "'")},${anyOpen})">${anyOpen ? "Collapse all" : "Expand all"}</button>`; })() : ""}
    <select style="width:auto;padding:7px 10px;font-size:12.5px;border-radius:999px;background:var(--surface)" onchange="aSort=this.value;render()">
      <option value="val" ${aSort === "val" ? "selected" : ""}>Value</option>
      <option value="gain" ${aSort === "gain" ? "selected" : ""}>Gain %</option>
      <option value="name" ${aSort === "name" ? "selected" : ""}>Name</option>
    </select></div>
  </div>
  ${cards || `<div class="card empty" style="margin-top:12px"><div class="sub">No matching assets yet.</div></div>`}
  <div class="btn-row" style="margin-top:16px">
    <button class="btn" onclick="openHold(null,'bank')">${ic("plus", 16, 2.3)} Add Asset</button>
    <button class="btn alt" onclick="openCSVImport()">Import CSV</button>
    <button class="btn alt" onclick="openAcc()">${ic("plus", 16)} Account</button>
  </div>`;
}

function vLiabilities() {
  const loans = HS().filter(h => h.type === "loan");
  const cc = unpaidCC();
  const totalEmi = loans.reduce((s, h) => s + (+h.emi || 0), 0);
  const loanTot = loans.reduce((s, h) => s + cur(h), 0);
  const ccTot = cc.reduce((s, c) => s + (+c.amt || 0), 0);
  let wSum = 0, wAmt = 0;
  loans.forEach(h => {
    const ln = calcLoan(h), r = ln ? ln.activeRate : (+h.rate || 0), v = cur(h);
    if (r > 0 && v > 0) { wSum += r * v; wAmt += v; }
  });
  const avgRate = wAmt > 0 ? (wSum / wAmt).toFixed(2) : "—";

  const loanCards = loans.map(h => {
    const ln = calcLoan(h), bal = cur(h);
    const repaidPct = ln && ln.totalDisb > 0 ? Math.min(100, Math.max(0, (ln.totalDisb - bal) / ln.totalDisb * 100)) : 0;
    return `<div class="card" style="margin-top:12px;cursor:pointer" onclick="openHold(${h.id})">
      <div class="row">
        <div class="row-start"><div class="li-ic" style="background:#ffe3ea">${ic("loan", 17)}</div><div><b style="font-size:15px">${esc(h.name)}</b><div class="sub">${ln ? `<span class="badge auto">LEDGER</span> ${ln.activeRate}% p.a.` : (h.rate ? h.rate + "% p.a." : "Manual balance")}</div></div></div>
        <div class="li-r"><b class="num" style="font-size:16px;color:var(--bad)">${fm(bal)}</b>${h.emi > 0 ? `<div class="sub num">EMI ${fm(h.emi)}</div>` : ""}</div>
      </div>
      ${ln ? `<div class="bar" style="margin-top:10px"><i style="width:${repaidPct}%;background:linear-gradient(90deg,#a2d2ff,#0f766e)"></i></div>
      <div class="row kpi-sub" style="margin-top:6px;flex-wrap:wrap;gap:4px">
        <span>Paid ${Math.round(repaidPct)}% of ${fc(ln.totalDisb)}${ln.sanctioned > 0 ? " (Sanc. " + fc(ln.sanctioned) + ")" : ""}</span>
        ${ln.nextEmiDate ? `<span>Next EMI: <b>${fdShort(ln.nextEmiDate)}</b></span>` : ""}
      </div>
      <div class="muted-box" style="margin-top:8px;font-size:12px;display:grid;gap:4px">
        ${ln.sanctioned > 0 ? `<div class="row"><span>Disbursed: <b>${fc(ln.totalDisb)}</b></span><span style="color:${ln.undisbursed > 0 ? "var(--warn)" : "var(--ok)"};font-weight:650">${ln.undisbursed > 0 ? "Pending to disb: " + fc(ln.undisbursed) : "Fully disbursed"}</span></div>` : ""}
        <div class="row"><span>Daily-reducing Int: <b>${fc(ln.monthlyInt)}/mo</b></span><span>Prin: <b>${fc(ln.monthlyPrin)}/mo</b></span></div>
        <div class="row" style="flex-wrap:wrap;gap:4px"><span>Paid till today: <b>Prin ${fc(ln.totalPrinPaid)}</b> · <b>Int ${fc(ln.totalIntPaid)}</b></span><span>Full Int: <b>${fc(ln.totalTenureInt)}</b></span></div>
        <div class="row">
          <span>${ln.monthsLeft > 0 ? `Left: <b>${fmtMo(ln.monthsLeft)}</b> · Ends <b>${fdMY(ln.payoffDate)}</b>` : (ln.outstanding <= 1 ? "Closed" : "EMI too low for RoI")}</span>
          ${ln.origTenure > 0 && ln.monthsLeft > 0 ? (() => {
            const emiAmt = +h.emi || 0;
            const moneySaved = ln.tenureDelta < 0 && emiAmt > 0 ? Math.max(0, (-ln.tenureDelta) * emiAmt - (ln.totalPrepaid || 0)) : 0;
            return `<span style="text-align:right;line-height:1.15"><span style="display:block;color:${ln.tenureDelta <= 0 ? "var(--ok)" : "var(--bad)"};font-weight:650">${ln.tenureDelta <= 0 ? fmtMo(-ln.tenureDelta) + " saved" : "+" + fmtMo(ln.tenureDelta) + " ext."}</span>${moneySaved > 0 ? `<span class="num" style="display:block;font-size:9.5px;color:var(--muted);font-weight:500">${fc(moneySaved)} saved</span>` : ""}</span>`;
          })() : (ln.totalPrepaid > 0 ? `<span style="color:var(--ok)">Prepaid ${fc(ln.totalPrepaid)}</span>` : "")}
        </div>
      </div>
      <div class="btn-row" style="margin-top:8px">
        <button type="button" class="btn alt sm" style="flex:1;padding:6px 8px;font-size:11px" onclick="event.stopPropagation();openLoanDet(${h.id},'sim')">Simulator</button>
        <button type="button" class="btn alt sm" style="flex:1;padding:6px 8px;font-size:11px" onclick="event.stopPropagation();openLoanDet(${h.id},'sched')">Schedule</button>
        <button type="button" class="btn alt sm" style="flex:1;padding:6px 8px;font-size:11px" onclick="event.stopPropagation();openLoanDet(${h.id},'tax')">FY Tax</button>
      </div>` : ""}
    </div>`;
  }).join("");

  const ccCard = cc.length ? `<div class="sec-h"><h2>Unpaid Credit Card Bills</h2></div>
  <div class="card">${cc.map(c => `<div class="li" style="cursor:default">
    <div class="li-ic" style="background:#ffe3ea">${ic("card", 16)}</div>
    <div class="li-m" onclick="openCF(${c.id})" style="cursor:pointer"><b>${esc(c.cat || "Credit Card Bill")}</b><div class="sub">Due ${fd(c.d)}${c.note ? " · " + esc(c.note) : ""}</div></div>
    <b class="num" style="margin-right:8px">${fm(c.amt)}</b>
    <button class="btn ok sm" onclick="toggleCFPaid(${c.id})">${ic("check", 13, 2.5)} Paid</button>
  </div>`).join("")}</div>` : "";

  return `<div class="grid3">
    <div class="kpi"><span class="kpi-label">Loans</span><div class="kpi-val num" style="font-size:17px">${fc(loanTot)}</div><div class="kpi-sub">${loans.length} active</div></div>
    <div class="kpi"><span class="kpi-label">Monthly EMI</span><div class="kpi-val num" style="font-size:17px">${fc(totalEmi)}</div><div class="kpi-sub">Avg ${avgRate}%</div></div>
    <div class="kpi"><span class="kpi-label">Card Dues</span><div class="kpi-val num" style="font-size:17px">${fc(ccTot)}</div><div class="kpi-sub">${cc.length} unpaid</div></div>
  </div>
  ${loanCards || `<div class="card empty" style="margin-top:12px"><div class="sub">No active loans. Debt-free!</div></div>`}
  ${ccCard}
  <div class="btn-row" style="margin-top:16px">
    <button class="btn" onclick="openHold(null,'loan')">${ic("plus", 16, 2.3)} Add Loan</button>
    <button class="btn alt" onclick="openCF(null,'cc_bill')">${ic("card", 15)} Add Card Bill</button>
  </div>`;
}


// ---------- UPDATE BALANCES ----------
function uvCalc() {
  let n = 0, prev = 0;
  HS().forEach(h => {
    const pv = lastV(h), v = isAutoOrLive(h) ? cur(h) : (uv[h.id] ?? pv), s = h.type === "loan" ? -1 : 1;
    n += s * v; prev += s * pv;
  });
  const cc = unpaidCC().reduce((s, c) => s + (+c.amt || 0), 0);
  return { n: n - cc, diff: n - prev };
}
function onUpdInput(id, raw) {
  const val = evalMath(raw); uv[id] = val;
  const h = S.holds.find(x => x.id == id), dEl = document.getElementById("d_" + id);
  if (h && dEl) {
    const diff = (val - lastV(h)) * (h.type === "loan" ? -1 : 1);
    dEl.textContent = Math.abs(diff) < 1 ? "no change" : (diff >= 0 ? "+" : "−") + fc(Math.abs(diff));
    dEl.style.color = Math.abs(diff) < 1 ? "var(--muted)" : diff >= 0 ? "var(--ok)" : "var(--bad)";
  }
  const { n, diff } = uvCalc();
  if ($("#uvt")) $("#uvt").textContent = fm(n);
  if ($("#uvd")) { $("#uvd").textContent = (diff >= 0 ? "+" : "−") + fc(Math.abs(diff)) + " vs last"; $("#uvd").style.color = diff >= 0 ? "#6ee7b7" : "#fda4af"; }
}
function vUpd() {
  if (!S.holds.length) return `<div class="card empty"><b>No holdings yet</b><button class="btn" onclick="openHold()">Add holding</button></div>`;
  const { n, diff } = uvCalc();
  const rows = VA().map(a => {
    const hs = S.holds.filter(h => h.acc == a.id); if (!hs.length) return "";
    return `<div class="card" style="margin-top:12px">
      <div class="row-start" style="margin-bottom:8px"><span>${esc(a.icon || "🏦")}</span><b>${esc(a.name)}</b></div>
      ${hs.map(h => {
        const T = TYPES[h.type], m = valMode(h), lv = lastV(h), curDiff = ((uv[h.id] ?? lv) - lv) * (h.type === "loan" ? -1 : 1);
        return `<div class="li" style="cursor:default"><div class="li-ic" style="background:${T.bg}">${ic(T.icon, 16)}</div>
          <div class="li-m"><b>${esc(h.name)}</b><div class="sub num">${m ? m.toUpperCase() + " calculated" : "Last: " + fm(lv)}</div>${!m ? `<div id="d_${h.id}" style="font-size:11.5px;font-weight:650;color:${Math.abs(curDiff) < 1 ? "var(--muted)" : curDiff >= 0 ? "var(--ok)" : "var(--bad)"}">${Math.abs(curDiff) < 1 ? "no change" : (curDiff >= 0 ? "+" : "−") + fc(Math.abs(curDiff))}</div>` : ""}</div>
          ${m ? `<b class="num">${h.type === "loan" ? "−" : ""}${fm(cur(h))}</b>` : `<input class="upd-in" type="text" inputmode="decimal" value="${uv[h.id] ?? ""}" oninput="onUpdInput(${h.id},this.value)" onblur="this.value=uv[${h.id}]||0">`}
        </div>`;
      }).join("")}
    </div>`;
  }).join("");
  return `${mbar()}<div class="card"><div class="row"><div><h2 style="margin:0;font-size:18px">Update balances</h2><div class="sub">Math supported (e.g. 50000+12000)</div></div><button class="btn alt sm" onclick="S.holds.forEach(h=>uv[h.id]=Math.round(lastV(h)*100)/100);render()">Reset</button></div><label>Snapshot Date</label><div class="date-wrap"><input type="date" value="${uDate}" max="${TK}" onchange="uDate=this.value||TK"></div></div>${rows}
  <div class="sticky-bar"><div><div class="sub">Projected Net Worth</div><b class="num" style="font-size:20px" id="uvt">${fm(n)}</b><div id="uvd" style="font-size:12px;font-weight:650;color:${diff >= 0 ? "#6ee7b7" : "#fda4af"}">${(diff >= 0 ? "+" : "−") + fc(Math.abs(diff))} vs last</div></div><button class="btn pastel sm" style="padding:11px 16px" onclick="saveUpd()">${ic("check", 16, 2.5)} Save</button></div>`;
}
function saveUpd() {
  const s = { d: uDate, v: {} };
  S.holds.forEach(h => { s.v[h.id] = isAutoOrLive(h) ? Math.round(cur(h)) : (uv[h.id] !== undefined ? uv[h.id] : lastV(h)); });
  S.snaps = S.snaps.filter(x => x.d !== uDate); S.snaps.push(s); S.snaps.sort((a, b) => a.d < b.d ? -1 : 1);
  save(); toast("Snapshot saved"); go("home");
}

// ---------- INSIGHTS ----------
function calcEmergencyFund() {
  const bank = HS().filter(h => h.type === "bank").reduce((s, h) => s + cur(h), 0);
  const fd = HS().filter(h => h.type === "fd").reduce((s, h) => s + cur(h), 0);
  const liquid = bank + fd;
  const emi = HS().filter(h => h.type === "loan").reduce((s, h) => s + (+h.emi || 0), 0);
  const mc = monthCF(ym(new Date()));
  const baseExp = (+S.exp || 0) > 0 ? +S.exp : mc.out;
  const annualBillsMo = (S.bills || []).reduce((s, b) => s + (+b.amt || 0), 0) / 12;
  const insMo = (S.policies || []).reduce((s, p) => s + (+p.premium || 0), 0) / 12;
  const burn = emi + baseExp + annualBillsMo + insMo;
  const targetMo = Math.max(1, +S.efMonths || 6);
  const targetAmt = burn * targetMo;
  const monthsCovered = burn > 0 ? liquid / burn : 0;
  const pct = targetAmt > 0 ? Math.min(100, Math.round(liquid / targetAmt * 100)) : 0;
  return { bank, fd, liquid, emi, baseExp, annualBillsMo, insMo, burn, targetMo, targetAmt, monthsCovered, pct, gap: liquid - targetAmt };
}

function vIns() {
  const switcher = `<div class="seg-lg">
    <button class="${insTab === "overview" ? "on" : ""}" onclick="insTab='overview';render()">Overview</button>
    <button class="${insTab === "plan" ? "on" : ""}" onclick="insTab='plan';render()">Plan & Docs</button>
  </div>`;

  if (insTab === "plan") {
    const ef = calcEmergencyFund();
    const pols = (S.policies || []).slice().sort((a, b) => (a.renewal || "9999").localeCompare(b.renewal || "9999"));
    const totalCover = pols.reduce((s, p) => s + (+p.cover || 0), 0);
    const totalPrem = pols.reduce((s, p) => s + (+p.premium || 0), 0);
    const bills = (S.bills || []).slice().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const totalBills = bills.reduce((s, b) => s + (+b.amt || 0), 0);
    const billsMo = totalBills / 12;
    const polIc = t => t === "term" ? "shield" : t === "health" ? "heart" : t === "motor" ? "car" : "file";

    return `${mbar()}${switcher}
    <div class="sec-h" style="margin-top:2px"><h2>Emergency Fund</h2><button class="link-btn" onclick="const v=prompt('Target runway in months:',S.efMonths||6);if(v&&+v>0){S.efMonths=+v;save();render()}">Target: ${ef.targetMo} mo</button></div>
    <div class="card">
      <div class="row">
        <div>
          <div style="font-size:20px;font-weight:760" class="num">${ef.burn > 0 ? ef.monthsCovered.toFixed(1) + " mo" : "—"}</div>
          <div class="kpi-sub">Liquid: ${fc(ef.liquid)} (Bank ${fc(ef.bank)} + FD ${fc(ef.fd)})</div>
        </div>
        <span class="badge ${ef.monthsCovered >= ef.targetMo ? "ok" : "warn"}">${ef.monthsCovered >= ef.targetMo ? "Funded" : "Building"}</span>
      </div>
      <div class="bar" style="height:8px;margin:8px 0 6px"><i style="width:${ef.pct}%;background:${ef.monthsCovered >= ef.targetMo ? "#2d9f89" : "linear-gradient(90deg,var(--sky),var(--thistle))"}"></i></div>
      <div class="row kpi-sub num">
        <span>Burn: ${fc(ef.burn)}/mo</span>
        <span>Target: ${fc(ef.targetAmt)} (${ef.gap >= 0 ? "+" + fc(ef.gap) : "−" + fc(-ef.gap)})</span>
      </div>
      <div class="sub" style="font-size:10.5px;margin-top:4px">Includes EMIs (${fc(ef.emi)}), monthly expenses (${fc(ef.baseExp)}), annual bills (${fc(ef.annualBillsMo)}/mo) & insurance (${fc(ef.insMo)}/mo).</div>
    </div>

    <div class="sec-h"><h2>Insurance & Renewals</h2><button class="link-btn" onclick="openPolicy()">${ic("plus", 13, 2.3)} Add Policy</button></div>
    <div class="card">
      ${pols.length ? `<div class="row kpi-sub num" style="padding-bottom:8px;border-bottom:1px solid var(--line);margin-bottom:4px">
        <span>Total Cover: <b style="color:var(--ink)">${fc(totalCover)}</b></span>
        <span>Premium: <b style="color:var(--ink)">${fc(totalPrem)}/yr</b></span>
      </div>` + pols.map(p => `<div class="li" onclick="openPolicy(${p.id})">
        <div class="li-ic" style="background:var(--ice)">${ic("card", 14)}</div>
        <div class="li-m"><b>${esc(p.name)} <span class="badge soft" style="font-size:9.5px;padding:1px 5px">${esc((p.type || "other").toUpperCase())}</span></b>
          <div class="sub">${p.insurer ? esc(p.insurer) + " · " : ""}${p.renewal ? "Renews " + fdShort(p.renewal) : "No renewal date"}${p.nominee ? " · " + esc(p.nominee) : ""}</div>
        </div>
        <div class="li-r">
          <b class="num">${fc(p.premium || 0)}/yr</b>
          ${p.docUrl ? `<a href="${esc(p.docUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="badge ok" style="font-size:9.5px;text-decoration:none;margin-top:2px">Doc ↗</a>` : `<div class="sub" style="font-size:10px">Cover ${fc(p.cover || 0)}</div>`}
        </div>
      </div>`).join("") : `<div class="sub" style="padding:8px 0">Add Term, Health, Motor, or Home policies and scan PDFs/photos directly to your Google Drive.</div>`}
    </div>

    <div class="sec-h"><h2>Recurring Annual Bills</h2><button class="link-btn" onclick="openBill()">${ic("plus", 13, 2.3)} Add Bill</button></div>
    <div class="card">
      ${bills.length ? `<div class="row kpi-sub num" style="padding-bottom:8px;border-bottom:1px solid var(--line);margin-bottom:4px">
        <span>Annual Total: <b style="color:var(--ink)">${fc(totalBills)}</b></span>
        <span>Monthly Reserve: <b style="color:var(--ok)">${fc(billsMo)}/mo</b></span>
      </div>` + bills.map(b => `<div class="li" onclick="openBill(${b.id})">
        <div class="li-ic" style="background:var(--petal)">${ic("clock", 14)}</div>
        <div class="li-m"><b>${esc(b.name)}</b>
          <div class="sub">${esc(b.cat || "Annual")}${b.due ? " · Due " + fdShort(b.due) : ""} · ${fc((+b.amt || 0) / 12)}/mo reserve</div>
        </div>
        <div class="li-r">
          <b class="num">${fm(b.amt || 0)}</b>
          ${b.docUrl ? `<a href="${esc(b.docUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="badge ok" style="font-size:9.5px;text-decoration:none;margin-top:2px">Doc ↗</a>` : ""}
        </div>
      </div>`).join("") : `<div class="sub" style="padding:8px 0">Add school fees, property tax, car service, or annual subscriptions to reserve 1/12th each month and store receipts.</div>`}
    </div>
    ${(S.transfers || []).length ? `<div class="sec-h"><h2>Recent Family Transfers</h2><span class="kpi-sub">${S.transfers.length}</span></div>
    <div class="card">${S.transfers.slice().reverse().slice(0, 10).map(t => `<div class="li" style="cursor:default">
      <div class="li-ic" style="background:var(--thistle)">${ic("users", 14)}</div>
      <div class="li-m"><b>${esc(t.name)}</b><div class="sub">${fdShort(t.d)} · ${esc(t.fromMem)} → ${esc(t.toMem)}${t.note ? " · " + esc(t.note) : ""}</div></div>
      <div class="li-r"><b class="num">${(t.unit === S.cur || t.unit === "₹") ? fm(t.qty) : (Number(t.qty).toFixed(t.qty % 1 ? 2 : 0) + " " + esc(t.unit))}</b><div class="sub" style="font-size:10px">Cost ${fc(t.cost || 0)}</div></div>
    </div>`).join("")}</div>` : ""}`;
  }

  const al = alloc(), ta = al.reduce((a, x) => a + x.v, 0);
  const hist = S.snaps.slice().reverse().map((s, i, arr) => {
    const n = snapNW(s), p = arr[i + 1] ? snapNW(arr[i + 1]) : null, d = p !== null ? n - p : null;
    return `<div class="li" style="cursor:default"><div class="li-m"><b>${fd(s.d)}</b>${d !== null ? `<div class="sub num" style="color:${d >= 0 ? "var(--ok)" : "var(--bad)"};font-weight:650">${d >= 0 ? "▲" : "▼"} ${fc(Math.abs(d))}</div>` : `<div class="sub">Initial</div>`}</div><b class="num" style="margin-right:6px">${fm(n)}</b><button class="btn bad sm" style="padding:5px 9px" onclick="delSnap('${s.d}',this)">${ic("trash", 13)}</button></div>`;
  }).join("");
  return `${mbar()}${switcher}
  <div class="sec-h" style="margin-top:2px"><h2>Actionable Insights</h2></div>
  <div class="card">${insights().map(insRow).join("") || `<div class="sub">Add holdings to unlock insights.</div>`}</div>
  ${divFYCard()}
  ${foFYCard()}
  ${ta > 0 ? `<div class="sec-h"><h2>Allocation & Rebalancing</h2><button class="link-btn" onclick="openTargets()">Set targets ${ic("chev", 14)}</button></div>
  <div class="card"><div class="row" style="align-items:center;gap:16px;flex-wrap:wrap">
    ${donutSVG(al, 128, 18, hide ? "••••" : fc(ta), "Assets")}
    <div style="flex:1;min-width:190px;display:grid;gap:9px">
      ${al.map(x => {
        const curP = x.v / ta * 100, tgtP = +(S.targets[x.k] || 0), diffAmt = tgtP > 0 ? (tgtP / 100 * ta) - x.v : 0;
        return `<div><div class="row" style="font-size:13px"><span class="row-start"><i style="width:9px;height:9px;border-radius:50%;background:${x.color}"></i><b>${x.label}</b></span><span class="num"><b>${Math.round(curP)}%</b>${tgtP > 0 ? ` <span class="sub">/ ${tgtP}%</span>` : ""}</span></div>
          ${tgtP > 0 ? `<div class="bar" style="height:5px;margin-top:4px"><i style="width:${Math.min(100, curP)}%;background:${x.color}"></i></div><div class="sub" style="font-size:11px;color:${Math.abs(diffAmt) < ta * 0.02 ? "var(--ok)" : "var(--muted)"}">${Math.abs(diffAmt) < ta * 0.02 ? "On target" : (diffAmt > 0 ? "Add " + fc(diffAmt) : "Over by " + fc(-diffAmt))}</div>` : ""}</div>`;
      }).join("")}
    </div>
  </div></div>` : ""}
  ${memberSplitCard()}
  ${hist ? `<div class="sec-h" style="cursor:pointer;user-select:none" onclick="togColl('ins_hist')"><h2 style="display:inline-flex;align-items:center;gap:4px">${chev(!isColl('ins_hist'))}Snapshot History (${S.snaps.length})</h2></div>${!isColl('ins_hist') ? `<div class="card">${hist}</div>` : ""}` : ""}`;
}
function delSnap(d, btn) {
  if (!btn.dataset.c) { btn.dataset.c = "1"; btn.textContent = "Confirm?"; setTimeout(() => { if (btn && btn.isConnected) { btn.dataset.c = ""; btn.innerHTML = ic("trash", 13); } }, 3200); return; }
  S.snaps = S.snaps.filter(s => s.d !== d); save(); toast("Deleted"); render();
}

// ---------- SETTINGS ----------
function saveGitHubConn() {
  const u = (document.getElementById("apiUrlIn")?.value || "").trim();
  const tk = (document.getElementById("apiTokIn")?.value || "").trim();
  try { localStorage.setItem("nw_api_url", u); localStorage.setItem("nw_api_token", tk); } catch (e) {}
  GS = hasApi();
  if (GS) { pull(); toast("Connected! Syncing…"); }
  else { st("Preview mode · local", "warn"); toast("Disconnected"); }
  render();
}
function seedTemplate() {
  if (!GS) { loadDemo(); return; }
  st("Creating template…", "warn");
  srv("setupDummyTemplate").then(() => { pull(); toast("Template + dummy data created in Sheet"); }).catch(() => toast("Could not create template"));
}
function clearSheetData(btn) {
  if (!btn.dataset.c) {
    btn.dataset.c = "1"; btn.textContent = "Tap again to clear";
    setTimeout(() => { if (btn && btn.isConnected) { btn.dataset.c = ""; btn.textContent = "Clear All Data"; } }, 3500);
    return;
  }
  const wipeLocal = () => {
    S.mems = [{ id: 1, name: "Me", icon: "🙂" }];
    S.accs = []; S.holds = []; S.snaps = []; S.cf = []; S.sips = []; S.policies = []; S.bills = [];
    S._cleared = true;
    try { localStorage.setItem("nw1", JSON.stringify(S)); } catch (e) {}
    view = "all"; toast("All dummy data cleared (headers kept)"); go("home");
  };
  if (!GS) { wipeLocal(); return; }
  st("Clearing Sheet…", "warn");
  srv("clearAllData").then(() => { wipeLocal(); st("Cleared · ready for your data", "ok"); }).catch(() => toast("Could not clear Sheet"));
}
function setSetting(k, val, isNum) {
  S[k] = isNum ? (parseFloat(val) || 0) : val;
  save(); toast("Saved"); render();
}
function sf(l, k, extra = "", isNum = 0, hint = "") {
  return `<label>${l}</label><input ${extra} value="${esc(S[k] ?? "")}" onchange="setSetting('${k}',this.value,${isNum ? 1 : 0})">${hint ? `<div class="sub" style="margin-top:4px;font-size:11.5px">${hint}</div>` : ""}`;
}
function vSet() {
  const N = 'type="number" step="any" inputmode="decimal"';
  return `<h2 style="margin:6px 2px 10px;font-size:19px">Settings</h2>
  ${!NATIVE_GS ? `<div class="card" style="margin-bottom:10px;border-color:rgba(15,118,110,.25);background:#f5fcfb">
    <b style="font-size:13.5px">GitHub ↔ Google Sheet Connection</b>
    <div class="sub" style="margin-top:3px">Stored <b>only on this phone</b> (never inside public GitHub code). Enter your Apps Script Web App URL &amp; Security Code:</div>
    <label style="margin-top:8px">Web App URL (ends in /exec)</label>
    <input id="apiUrlIn" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(getApiUrl())}" style="font-size:12px">
    <label style="margin-top:8px">Security Code</label>
    <div class="ledger-row" style="margin-top:4px">
      <input id="apiTokIn" type="password" placeholder="Your secret code from code.gs" value="${esc(getApiToken())}" style="flex:1;font-size:12px">
      <button class="btn sm" onclick="saveGitHubConn()">Connect</button>
    </div>
  </div>` : ""}
  <div class="card" style="margin-bottom:10px;border-color:rgba(162,210,255,.55);background:#f7fbff">
    <b style="font-size:13.5px">Sheet Template & Dummy Data</b>
    <div class="sub" style="margin-top:3px">On first run, all tabs (<b>Members, Accounts, Holdings, CashFlow, SIPs, Policies, AnnualBills, Snapshots, History</b>) are created with 2 members, multiple accounts &amp; 2 loans so you can bulk-replace rows in Google Sheets.</div>
    <div class="btn-row" style="margin-top:10px">
      <button class="btn alt sm" style="flex:1" onclick="seedTemplate()">Load Template</button>
      <button class="btn bad sm" style="flex:1" onclick="clearSheetData(this)">Clear All Data</button>
    </div>
  </div>
  <div class="card"><b style="font-size:14.5px">Profile & Currency</b>
    <div class="grid2"><div>${sf("Symbol", "cur", 'maxlength="3"')}</div><div>${sf("Code (INR/USD)", "ccy", 'maxlength="3"')}</div></div>
    <div class="grid2"><div>${sf("Remind (days)", "every", N, 1)}</div><div>${sf("Monthly expenses", "exp", N, 1)}</div></div>
  </div>
  <div class="sec-h"><h2>Govt Scheme Rates (PPF / SSY / EPF)</h2><button class="link-btn" onclick="openRates()">Manage ${ic("chev", 14)}</button></div>
  <div class="card row" style="cursor:pointer" onclick="openRates()">
    <div class="row-start"><div class="li-ic" style="background:#e2edff">${ic("pct", 16)}</div><div><b style="font-size:13.5px">RoI % History</b><div class="sub">PPF <b>${getSchemeRate("ppf", TK)}%</b> · SSY <b>${getSchemeRate("ssy", TK)}%</b> · EPF <b>${getSchemeRate("epf", TK)}%</b></div></div></div>
    ${ic("chev", 15)}
  </div>
  <div class="sec-h"><h2>SIP Schedule & Market Holidays</h2><button class="link-btn" onclick="openHolidays()">Holidays ${ic("chev", 14)}</button></div>
  <div class="card row" style="cursor:pointer" onclick="openSIP()">
    <div class="row-start"><div class="li-ic" style="background:#ece2f7">${ic("clock", 16)}</div><div><b style="font-size:13.5px">${(S.sips || []).length} active SIP${(S.sips || []).length === 1 ? "" : "s"}</b><div class="sub">Sat/Sun + ${(S.holidays || []).length} holidays roll forward to next working day</div></div></div>
    <button type="button" class="btn alt sm" onclick="event.stopPropagation();openSIP()">+ SIP</button>
  </div>
  <div class="sec-h"><h2>Live Gold / SGB Rate</h2></div>
  <div class="card">
    <div class="grid2"><div>${sf("Local adj. (%)", "adj", N, 1)}</div><div>${sf("Manual 24K /g", "manual", N, 1)}</div></div>
    <button class="btn alt" style="margin-top:12px" onclick="manualSync()">${ic("refresh", 15)} Refresh Gold, MF, Stocks & ETFs</button>
  </div>
  <div class="sec-h"><h2>Family Members</h2><button class="link-btn" onclick="openMem()">${ic("plus", 13, 2.3)} Add</button></div>
  <div class="card">${S.mems.map(m => `<div class="li" onclick="openMem(${m.id})"><div class="li-ic" style="background:var(--surface-2);font-size:18px">${esc(m.icon)}</div><div class="li-m"><b>${esc(m.name)}</b><div class="sub">${S.accs.filter(a => a.mem == m.id).length} accounts</div></div>${ic("chev", 15)}</div>`).join("")}</div>
  <div class="sec-h"><h2>Data & Backup</h2></div>
  <div class="card">
    <div class="sub" style="margin-bottom:10px">100% owned by you in Google Sheets (<code>Holdings</code>, <code>CashFlow</code>, <code>Snapshots</code>, <code>History</code>, <code>LivePrices</code>).</div>
    <div class="btn-row" style="margin-top:0">
      <button class="btn alt sm" style="flex:1" onclick="exportJSON()">${ic("download", 14)} JSON</button>
      <button class="btn alt sm" style="flex:1" onclick="exportCSV()">${ic("download", 14)} CSV</button>
      <button class="btn alt sm" style="flex:1" onclick="$('#impFile').click()">${ic("upload", 14)} Import</button>
    </div>
  </div>`;
}

// ---------- Export / Import / Demo ----------
function dlFile(name, text, mime) { const b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
function exportJSON() { dlFile(`networth-os-backup-${TK}.json`, JSON.stringify(S, null, 2), "application/json"); toast("Backup downloaded"); }
function exportCSV() {
  const lines = ["date,holding,type,value"];
  S.snaps.forEach(s => Object.keys(s.v).forEach(id => { const h = S.holds.find(x => x.id == id); if (h) lines.push(`${s.d},"${h.name.replace(/"/g, '""')}",${h.type},${s.v[id]}`); }));
  dlFile(`networth-${TK}.csv`, lines.join("\n"), "text/csv"); toast("CSV exported");
}
function handleImport(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => { try { const d = JSON.parse(r.result); if (!d.accs) throw 0; S = Object.assign(S, d); ensureMem(); save(); toast("Restored"); render(); } catch (e) { toast("Invalid JSON"); } inp.value = ""; };
  r.readAsText(f);
}
function loadDemo() {
  const m1 = uid(), m2 = m1 + 1, a1 = m1 + 10, a2 = m1 + 11, a3 = m1 + 12, a4 = m1 + 13;
  const h = [m1+100,m1+101,m1+102,m1+103,m1+104,m1+105,m1+106,m1+107,m1+108,m1+109];
  const cm = ym(new Date());
  S = {
    cur: "₹", ccy: "INR", every: 30, adj: 6, manual: 7850, exp: 68000,
    goals: [{ id: m1 + 50, name: "₹1 Crore Milestone", target: 10000000, color: "#cdb4db" }],
    targets: { mf: 30, stock: 15, epf: 15, ppf: 10, fd: 10, gold: 10, nps: 10 },
    rates: JSON.parse(JSON.stringify(DEFAULT_RATES)),
    mems: [{ id: m1, name: "Aarav", icon: "🙂" }, { id: m2, name: "Meera", icon: "✨" }],
    accs: [
      { id: a1, name: "HDFC Bank", icon: "🏦", mem: m1 },
      { id: a2, name: "Zerodha", icon: "📈", mem: m1 },
      { id: a3, name: "Govt & Gold", icon: "🛡️", mem: m2 },
      { id: a4, name: "Loans", icon: "🏠", mem: m1 }
    ],
    holds: [
      { id: h[0], acc: a1, type: "bank", name: "Savings Account", cost: 0 },
      { id: h[1], acc: a1, type: "fd", name: "HDFC FD (7.25%)", cost: 500000, anchorBal: 500000, rate: 7.25, startDate: "2025-10-01", mat: "2027-10-01", comp: "q" },
      { id: h[2], acc: a2, type: "mf", name: "Nifty 50 Index Fund", cost: 1100000, units: 0, mfCode: "120716" },
      { id: h[3], acc: a2, type: "stock", name: "Reliance Industries", cost: 240000, units: 100, ticker: "NSE:RELIANCE" },
      { id: h[4], acc: a2, type: "goldetf", name: "Nippon Gold BeES ETF", cost: 110000, units: 2000, ticker: "NSE:GOLDBEES" },
      { id: h[5], acc: a3, type: "epf", name: "EPF Account", cost: 680000, anchorBal: 680000, startDate: "2024-04-01", contribs: [{ d: "2025-04-01", a: 180000 }, { d: "2026-04-01", a: 190000 }] },
      { id: h[6], acc: a3, type: "ppf", name: "PPF Account", cost: 450000, anchorBal: 450000, startDate: "2023-04-01", contribs: [{ d: "2024-04-05", a: 150000 }, { d: "2025-04-05", a: 150000 }] },
      { id: h[7], acc: a3, type: "nps", name: "NPS Tier I", cost: 320000, units: 0, anchorBal: 0 },
      { id: h[8], acc: a3, type: "sgb", name: "SGB 2023-24", cost: 120000, grams: 20, issuePrice: 6000, startDate: "2023-12-01" },
      { id: h[9], acc: a4, type: "loan", name: "Home Loan (Floating)", sanctioned: 4999000, origTenure: 300, emi: 41000, emiDay: 15, disb: [{ d: "2023-07-31", a: 3750000 }], loanRates: [{ d: "2023-07-31", r: 8.65 }], prepays: [] }
    ],
    snaps: [
      { d: "2026-06-01", v: { [h[0]]: 240000, [h[2]]: 1210000, [h[3]]: 268000, [h[4]]: 126000, [h[7]]: 345000 } },
      { d: "2026-09-01", v: { [h[0]]: 285000, [h[2]]: 1290000, [h[3]]: 282000, [h[4]]: 134000, [h[7]]: 362000 } },
      { d: TK,           v: { [h[0]]: 320000, [h[2]]: 1350000, [h[3]]: 295000, [h[4]]: 141000, [h[7]]: 380000 } }
    ],
    cf: [
      { id: m1+200, d: cm+"-01", type: "salary", cat: "Monthly Salary", amt: 145000, status: "paid", mem: m1, note: "Net credit" },
      { id: m1+201, d: cm+"-08", type: "dividend", cat: "Reliance Dividend", amt: 1200, hid: h[3], status: "paid", mem: m1, note: "" },
      { id: m1+202, d: cm+"-22", type: "cc_bill", cat: "HDFC Regalia Card", amt: 28400, status: "unpaid", mem: m1, note: "Statement generated" },
      { id: m1+203, d: cm+"-15", type: "upi", cat: "Groceries", amt: 14200, status: "paid", mem: m1, note: "Monthly summary" },
      { id: m1+204, d: cm+"-15", type: "upi", cat: "Fuel & Travel", amt: 8500, status: "paid", mem: m1, note: "Monthly summary" }
    ],
    sips: [
      { id: m1+301, name: "Nifty 50 Index Fund", amt: 15000, freq: "monthly", day: 5, mem: m1, active: true },
      { id: m1+302, name: "Midcap 150 Fund", amt: 2500, freq: "weekly", dow: 1, mem: m1, active: true },
      { id: m1+303, name: "Flexi Cap Fund", amt: 5000, freq: "fortnightly", startDate: "2026-12-03", mem: m1, active: true }
    ],
    holidays: DEFAULT_HOLIDAYS.slice(),
    efMonths: 6,
    policies: [
      { id: m1+401, name: "Term Life Cover", type: "term", insurer: "HDFC Life", cover: 15000000, premium: 18500, renewal: "2027-03-15", nominee: "Spouse", docUrl: "", docName: "" },
      { id: m1+402, name: "Family Floater Health", type: "health", insurer: "HDFC Ergo", cover: 1000000, premium: 24000, renewal: "2027-06-01", nominee: "Spouse", docUrl: "", docName: "" }
    ],
    bills: [
      { id: m1+501, name: "Property Tax", cat: "Property Tax", amt: 18000, due: "2027-03-31", docUrl: "", docName: "" },
      { id: m1+502, name: "Annual Car Service", cat: "Car Service", amt: 12000, due: "2027-05-10", docUrl: "", docName: "" }
    ]
  };
  view = "all"; save(); toast("Demo data loaded"); go("home");
}

