// ---------- Navigation & Render ----------
function go(t, sub) {
  if (t === "upd") { uv = {}; S.holds.forEach(h => uv[h.id] = Math.round(cur(h) * 100) / 100); uDate = TK; }
  if (sub) wTab = sub;
  tab = t; sheet = null; render(); window.scrollTo(0, 0);
}
function render() {
  $("#eyeBtn").innerHTML = ic(hide ? "eyeOff" : "eye", 18);
  $("#refBtn").innerHTML = ic("refresh", 17);
  $("#setBtn").innerHTML = ic("settings", 17);
  $("#setBtn").classList.toggle("on", tab === "set");
  const T = [
    ["home", "home", "Home"],
    ["wealth", "layers", "Wealth"],
    ["act", "plus", ""],
    ["cf", "wallet", "Cash"],
    ["ins", "spark", "Insights"]
  ];
  $("#nav").innerHTML = T.map(t =>
    t[0] === "act"
      ? `<button class="mid" title="Quick add" onclick="sheet='act';render()">${ic("plus", 22, 2.5)}</button>`
      : `<button class="${tab === t[0] ? "on" : ""}" onclick="go('${t[0]}')">${ic(t[1], 19)}<span>${t[2]}</span></button>`
  ).join("");
  const viewFn = { home: vHome, wealth: vWealth, upd: vUpd, cf: vCF, ins: vIns, set: vSet }[tab] || vHome;
  $("#app").innerHTML = viewFn();
  $("#sh").innerHTML = sheet === "act" ? vAct() : sheet === "hold" ? vHold() : sheet === "acc" ? vAcc() : sheet === "mem" ? vMem() : sheet === "goal" ? vGoal() : sheet === "targets" ? vTargets() : sheet === "rates" ? vRates() : sheet === "cf" ? vCFEdit() : sheet === "divsync" ? vDivSync() : sheet === "sip" ? vSIP() : sheet === "holidays" ? vHolidays() : sheet === "policy" ? vPolicy() : sheet === "bill" ? vBill() : sheet === "transfer" ? vTransfer() : sheet === "loandet" ? vLoanDet() : sheet === "famhold" ? vFamHold() : sheet === "csvimp" ? vCSVImport() : sheet === "cardset" ? vCardSet() : sheet === "stmtcsv" ? vStmtImport() : "";
}
function mbar() {
  return `<div class="mbar">
    ${S.mems.length > 1 ? `<button class="mpill ${view === "all" ? "on" : ""}" onclick="setView('all')">${ic("users", 14)} Family</button>` : ""}
    ${S.mems.map(m => `<button class="mpill ${(view == m.id || S.mems.length === 1) ? "on" : ""}" onclick="setView(${m.id})"><span>${esc(m.icon)}</span>${esc(m.name)}</button>`).join("")}
    <button class="mpill add" onclick="openMem()">${ic("plus", 13, 2.3)} Member</button>
  </div>`;
}
function divFYCard() {
  const allDivs = (S.cf || []).filter(c => c && c.type === "dividend" && +c.amt > 0 && c.d);
  if (!allDivs.length) return "";
  const getMemId = c => {
    if (c.mem) return +c.mem;
    if (c.hid) {
      const h = S.holds.find(x => x.id == c.hid);
      if (h) return +accMem(h.acc) || 0;
    }
    return 0;
  };
  const scoped = view === "all" ? allDivs : allDivs.filter(c => getMemId(c) == view);
  if (!scoped.length) return "";

  const fyMap = {};
  scoped.forEach(c => {
    const [yy, mm] = String(c.d).slice(0, 7).split("-").map(Number);
    if (!yy || !mm) return;
    const fyY = mm >= 4 ? yy : yy - 1;
    const lbl = `FY ${fyY}-${String(fyY + 1).slice(-2)}`;
    if (!fyMap[lbl]) fyMap[lbl] = { lbl, fyY, total: 0, cnt: 0, byMem: {} };
    const mid = getMemId(c);
    fyMap[lbl].total += +c.amt || 0;
    fyMap[lbl].cnt += 1;
    fyMap[lbl].byMem[mid] = (fyMap[lbl].byMem[mid] || 0) + (+c.amt || 0);
  });
  const fys = Object.values(fyMap).sort((a, b) => b.fyY - a.fyY);
  if (!fys.length) return "";
  const grandTotal = fys.reduce((s, f) => s + f.total, 0);

  if (view !== "all") {
    return `<div class="sec-h"><h2>Dividends (FY Summary)</h2><span class="sub num">Total ${fc(grandTotal)}</span></div>
    <div class="card" style="padding:10px 12px">
      ${fys.map(f => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px">
        <span><b>${f.lbl}</b> <span class="sub">(${f.cnt} ${f.cnt === 1 ? "payout" : "payouts"})</span></span>
        <b class="num" style="color:var(--ok)">${fm(f.total)}</b>
      </div>`).join("")}
      <div class="row" style="padding-top:8px;font-size:12.5px"><b>All-Time Total</b><b class="num" style="color:var(--ok)">${fm(grandTotal)}</b></div>
    </div>`;
  }

  // Family table: FY | Member cols... | Total
  const memIds = S.mems.filter(m => scoped.some(c => getMemId(c) == m.id));
  const memTotals = {};
  memIds.forEach(m => { memTotals[m.id] = fys.reduce((s, f) => s + (f.byMem[m.id] || 0), 0); });
  return `<div class="sec-h"><h2>Dividends (FY Summary)</h2><button class="link-btn" onclick="syncDividends()">Sync ${ic("chev", 14)}</button></div>
  <div style="border:1px solid var(--line);border-radius:14px;overflow-x:auto;background:var(--surface)">
    <table style="width:100%;border-collapse:collapse;font-size:11.5px;text-align:right">
      <thead style="background:var(--surface-2);color:var(--muted);font-size:10px">
        <tr>
          <th style="text-align:left;padding:7px 8px">FY (Apr–Mar)</th>
          ${memIds.map(m => `<th style="padding:7px 6px;white-space:nowrap">${esc(m.name)}</th>`).join("")}
          <th style="padding:7px 8px">Family</th>
        </tr>
      </thead>
      <tbody>
        ${fys.map(f => `<tr style="border-top:1px solid var(--line)">
          <td style="text-align:left;padding:7px 8px;white-space:nowrap"><b>${f.lbl}</b><div style="font-size:9.5px;color:var(--muted)">${f.cnt} ${f.cnt === 1 ? "payout" : "payouts"}</div></td>
          ${memIds.map(m => `<td style="padding:7px 6px" class="num">${f.byMem[m.id] ? fc(f.byMem[m.id]) : "—"}</td>`).join("")}
          <td style="padding:7px 8px" class="num"><b style="color:var(--ok)">${fc(f.total)}</b></td>
        </tr>`).join("")}
        <tr style="border-top:2px solid var(--line);background:var(--surface-2);font-weight:700">
          <td style="text-align:left;padding:7px 8px">All-Time</td>
          ${memIds.map(m => `<td style="padding:7px 6px" class="num">${memTotals[m.id] ? fc(memTotals[m.id]) : "—"}</td>`).join("")}
          <td style="padding:7px 8px" class="num" style="color:var(--ok)">${fc(grandTotal)}</td>
        </tr>
      </tbody>
    </table>
  </div>`;
}

function memberSplitCard() {
  if (view !== "all" || S.mems.length < 2) return "";
  const rows = S.mems.map(m => ({ m, v: memNW(m) })).sort((a, b) => b.v - a.v);
  const totalPos = rows.reduce((a, x) => a + Math.max(0, x.v), 0) || 1;
  const cols = ["#a2d2ff", "#cdb4db", "#ffafcc", "#99e2d2", "#fde09b"];
  return `<div class="sec-h"><h2>Family Split</h2></div>
  <div class="card">
    <div class="bar-stack">${rows.map((x, i) => `<i style="width:${Math.max(2, Math.max(0, x.v) / totalPos * 100)}%;background:${cols[i % cols.length]}"></i>`).join("")}</div>
    <div style="margin-top:12px;display:grid;gap:8px">
      ${rows.map((x, i) => `<div class="row" style="font-size:13.5px;cursor:pointer" onclick="setView(${x.m.id})">
        <span class="row-start"><i style="width:9px;height:9px;border-radius:50%;background:${cols[i % cols.length]}"></i>${esc(x.m.icon)} <b>${esc(x.m.name)}</b></span>
        <span class="num"><b>${fm(x.v)}</b> <span class="sub">${Math.round(x.v / (tot().n || 1) * 100)}%</span></span>
      </div>`).join("")}
    </div>
  </div>`;
}



applyCustomLogo();
render();
if (GS) pull(); else st("Preview mode · local", "warn");
document.addEventListener("visibilitychange", () => { if (!document.hidden && !sheet && tab !== "upd" && !/INPUT|SELECT/.test((document.activeElement || {}).tagName || "")) pull(); });
