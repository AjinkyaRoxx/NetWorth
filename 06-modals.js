// ---------- Bottom Sheets ----------
const sheetWrap = (title, body) => `<div class="sheet-bg" onclick="if(event.target===this){sheet=null;render()}"><div class="sheet"><div class="grabber"></div><div class="row" style="margin-bottom:8px"><h2 style="margin:0;font-size:18px">${title}</h2><button class="btn alt sm" onclick="sheet=null;render()">Close</button></div>${body}</div></div>`;

function vAct() {
  return sheetWrap("Quick Action", `<div class="act-grid">
    <button class="act-tile" onclick="go('upd')"><div class="li-ic" style="background:var(--ice)">${ic("refresh", 17)}</div><div><b>Update Balances</b><span>Manual accounts</span></div></button>
    <button class="act-tile" onclick="openHold(null,'bank')"><div class="li-ic" style="background:var(--thistle)">${ic("layers", 17)}</div><div><b>Add Asset</b><span>Stock, MF, EPF, Gold</span></div></button>
    <button class="act-tile" onclick="openHold(null,'loan')"><div class="li-ic" style="background:var(--pink)">${ic("loan", 17)}</div><div><b>Add Loan</b><span>Full EMI ledger</span></div></button>
    <button class="act-tile" onclick="openCF(null,'salary')"><div class="li-ic" style="background:#dcf4ee">${ic("brief", 17)}</div><div><b>Log Salary</b><span>Monthly income</span></div></button>
    <button class="act-tile" onclick="openCF(null,'dividend')"><div class="li-ic" style="background:#ece2f7">${ic("trendUp", 17)}</div><div><b>Log Dividend</b><span>Link to stock/MF</span></div></button>
    <button class="act-tile" onclick="openCF(null,'cc_bill')"><div class="li-ic" style="background:#ffe3ea">${ic("card", 17)}</div><div><b>Credit Card Bill</b><span>Tracks due status</span></div></button>
    <button class="act-tile" onclick="openSIP()"><div class="li-ic" style="background:#ece2f7">${ic("clock", 17)}</div><div><b>Add SIP Schedule</b><span>Weekly / fortnight / mo</span></div></button>
    <button class="act-tile" onclick="openCF(null,'upi')"><div class="li-ic" style="background:#fef6dc">${ic("bolt", 17)}</div><div><b>Log Monthly UPI Spend</b><span>Quick category summary (Groceries, Travel, Dining, Misc)</span></div></button>
  </div>`);
}


function setHoldType(k) {
  dr.type = k;
  if (k === "loan") {
    if (!Array.isArray(dr.disb) || !dr.disb.length) dr.disb = [{ d: TK, a: "" }];
    if (!Array.isArray(dr.loanRates) || !dr.loanRates.length) dr.loanRates = [{ d: TK, r: "" }];
    if (!Array.isArray(dr.loanEmis)) dr.loanEmis = [];
  }
  if (["fd", "ppf", "ssy", "epf", "sgb"].includes(k) && !dr.startDate) dr.startDate = TK;
  if (k === "fd" && !dr.comp) dr.comp = "q";
  render();
}
function updateFDPrev() {
  const box = $("#fdPrevBox"); if (!box) return;
  const f = calcFD(dr);
  if (f) {
    box.style.display = "";
    box.innerHTML = f.isPayout
      ? `Principal stays: <b class="num">${fm(f.principal)}</b><br><span class="sub">Est. ${f.payoutFreq === "mo" ? "monthly" : "quarterly"} payout: <b style="color:var(--ok)">${fm(f.perPayout)}</b>${f.nextPayoutDate ? " · Next ~" + fdShort(f.nextPayoutDate) : ""}${f.matured ? " · Matured" : ""}</span>`
      : `Auto value today: <b class="num">${fm(f.total)}</b> (+${fm(f.interest)} accrued${f.matured ? " · Matured" : ""})`;
  } else {
    box.style.display = "none";
  }
}
function setCFType(k) {
  dr.type = k;
  dr.status = k === "cc_bill" ? "unpaid" : "paid";
  if (!dr.cat || Object.values(CF_TYPES).some(t => t.label === dr.cat) || dr.cat === "Monthly Salary" || dr.cat === "Credit Card Bill") {
    dr.cat = k === "salary" ? "Monthly Salary" : k === "cc_bill" ? "Credit Card Bill" : k === "upi" ? "Groceries" : "";
  }
  render();
}

function openHold(id, defType) {
  const h = S.holds.find(x => x.id == id);
  const initMem = h ? (accMem(h.acc) || dm()) : dm();
  const memAccs = S.accs.filter(a => a.mem == initMem);
  dr = h ? {
    ...h,
    mem: initMem,
    contribs: (h.contribs || []).map(c => ({ ...c })),
    disb: (h.disb || []).map(c => ({ ...c })),
    loanRates: (h.loanRates || []).map(c => ({ ...c })),
    prepays: (h.prepays || []).map(c => ({ ...c })),
    val: lastV(h) || "", val0: lastV(h) || ""
  } : {
    mem: initMem, acc: memAccs.length ? memAccs[0].id : "new", type: defType || "bank", name: "", cost: "",
    grams: "", purity: 22, units: "", mfCode: "", ticker: "", rate: "", mat: "",
    startDate: TK, comp: "q", anchorBal: "", issuePrice: "", divPerShare: "", contribs: [],
    sanctioned: "", origTenure: "", emi: "", emiDay: 5, disb: defType === "loan" ? [{ d: TK, a: "" }] : [], loanRates: defType === "loan" ? [{ d: TK, r: "" }] : [], prepays: [], val: ""
  };
  sheet = "hold"; render();
}
function addRow(key, obj) { if (!Array.isArray(dr[key])) dr[key] = []; dr[key].push(obj); render(); }
function remRow(key, i) { dr[key].splice(i, 1); render(); }

function vHold() {
  if (dr.disb) dr.disb = sortByDate(dr.disb);
  if (dr.loanRates) dr.loanRates = sortByDate(dr.loanRates); if (dr.loanEmis) dr.loanEmis = sortByDate(dr.loanEmis);
  if (dr.prepays) dr.prepays = sortByDate(dr.prepays);
  if (dr.contribs) dr.contribs = sortByDate(dr.contribs);
  const tp = dr.type, gold = tp === "gold", sgb = tp === "sgb", loan = tp === "loan", nps = tp === "nps";
  const mf = tp === "mf", stk = tp === "stock" || tp === "goldetf", fdT = tp === "fd", sch = tp === "ppf" || tp === "ssy" || tp === "epf";
  const rate = r24();
  const gv = gold && rate ? (parseFloat(dr.grams) || 0) * (dr.purity || 22) / 24 * rate : 0;
  const sgbPrev = sgb ? calcSGB(dr) : null;
  const fdPrev = fdT ? calcFD(dr) : null;
  const schPrev = sch ? calcScheme(dr) : null;
  const savPrev = tp === "bank" ? calcSavingsInterest(dr) : null;
  const lnPrev = loan ? calcLoan(dr) : null;
  const holdMem = dr.mem || accMem(dr.acc) || dm();
  const memAccs = S.accs.filter(a => a.mem == holdMem);
  if (dr.acc !== "new" && !memAccs.some(a => a.id == dr.acc)) dr.acc = memAccs.length ? memAccs[0].id : "new";

  const hPerf = (stk || mf) && dr.id ? groupPerfStats({ items: [dr], curVal: cur(dr), cost: +dr.cost || 0 }) : null;
  const hCurV = (stk || mf) && dr.id ? cur(dr) : 0;
  const hAbsPct = (stk || mf) && +dr.cost > 0 && hCurV > 0 ? ((hCurV - (+dr.cost)) / (+dr.cost) * 100) : null;
  const hPerfStrip = (stk || mf) && dr.id && (hPerf || hAbsPct !== null)
    ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-bottom:10px;text-align:center;font-size:10.5px">
        <div class="muted-box" style="padding:5px 3px"><div class="sub" style="font-size:9px">Abs %</div><b class="num" style="color:${(hAbsPct||0)>=0?"var(--ok)":"var(--bad)"}">${hAbsPct !== null ? pc(hAbsPct) : "—"}</b></div>
        <div class="muted-box" style="padding:5px 3px"><div class="sub" style="font-size:9px">XIRR</div><b class="num" style="color:${(hPerf&&hPerf.xirr||0)>=0?"var(--ok)":"var(--bad)"}">${hPerf && hPerf.xirr !== null ? pc(hPerf.xirr) : "—"}</b></div>
        <div class="muted-box" style="padding:5px 3px"><div class="sub" style="font-size:9px">CAGR</div><b class="num" style="color:${(hPerf&&hPerf.cagr||0)>=0?"var(--ok)":"var(--bad)"}">${hPerf && hPerf.cagr !== null ? pc(hPerf.cagr) : "—"}</b></div>
        <div class="muted-box" style="padding:5px 3px"><div class="sub" style="font-size:9px">Trades</div><b class="num">${hPerf ? hPerf.tradeCnt : 0}</b></div>
      </div>`
    : "";
  const hSplits = stk && dr.id ? splitsForHolding(dr.ticker, dr.acc) : [];
  const hSplitNote = hSplits.length
    ? `<div class="muted-box" style="margin-bottom:10px;background:#fffbeb;color:#92400e;font-size:11px;display:flex;align-items:center;gap:6px"><span style="width:7px;height:7px;border-radius:50%;background:#d97706;flex-shrink:0"></span><span><b>Split/bonus:</b> ${hSplits.map(s => esc(s.d + " (" + s.ratio + ")")).join(", ")} — cross-check Qty &amp; Avg with Kite.</span></div>`
    : "";
  return sheetWrap(dr.id ? (loan ? "Edit Loan Ledger" : "Edit Holding") : (loan ? "New Loan Ledger" : "Add Holding"), `${hPerfStrip}${hSplitNote}
    <label>Type</label>
    <div class="type-grid">${Object.keys(TYPES).map(k => `<button type="button" class="type-tile ${tp === k ? "sel" : ""}" onclick="setHoldType('${k}')">${ic(TYPES[k].icon, 14)}<span>${TYPES[k].label}</span></button>`).join("")}</div>
    <div class="grid2">
      <div>
        <label>Member</label>
        <select onchange="const m=+this.value;dr.mem=m;const ma=S.accs.filter(a=>a.mem==m);dr.acc=ma.length?ma[0].id:'new';render()">
          ${S.mems.map(m => `<option value="${m.id}" ${holdMem == m.id ? "selected" : ""}>${esc(m.icon)} ${esc(m.name)}</option>`).join("")}
        </select>
      </div>
      <div>
        <label>Account</label>
        <select onchange="dr.acc=this.value==='new'?'new':+this.value;render()">
          ${memAccs.map(a => `<option value="${a.id}" ${dr.acc == a.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}
          <option value="new" ${dr.acc === "new" ? "selected" : ""}>+ New account…</option>
        </select>
      </div>
    </div>
    ${dr.acc === "new" ? `<input style="margin-top:8px" placeholder="Account name (e.g. HDFC Bank, Zerodha)" value="${esc(dr.newacc || "")}" oninput="dr.newacc=this.value">` : ""}
    <label>Name</label><input placeholder="${loan ? "e.g. Home Loan" : tp === "goldetf" ? "e.g. Gold BeES" : "e.g. Savings account"}" value="${esc(dr.name)}" oninput="dr.name=this.value">

    ${gold ? `<div class="grid2"><div><label>Weight (g)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.grams)}" oninput="dr.grams=this.value;const g=$('#gv');if(g)g.textContent=fm((parseFloat(this.value)||0)*dr.purity/24*(r24()||0))"></div><div><label>Purity</label><select onchange="dr.purity=+this.value;render()">${[24, 22, 18, 14].map(k => `<option value="${k}" ${dr.purity == k ? "selected" : ""}>${k}K</option>`).join("")}</select></div></div><div class="muted-box" style="margin-top:8px">${rate ? `Live value: <b id="gv" class="num">${fm(gv)}</b>` : "Set gold rate in Settings."}</div>`

    : sgb ? `<div class="grid2"><div><label>Units (g)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.grams)}" oninput="dr.grams=this.value;render()"></div><div><label>Issue price/g</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.issuePrice || "")}" oninput="dr.issuePrice=this.value"></div></div><label>Issue date (opt.)</label><div class="date-wrap"><input type="date" value="${esc(dr.startDate || "")}" oninput="dr.startDate=this.value"></div><div class="muted-box" style="margin-top:8px">${sgbPrev && sgbPrev.val !== null ? `Live: <b class="num">${fm(sgbPrev.val)}</b>${sgbPrev.annualCoupon > 0 ? ` · 2.5% coupon ${fm(sgbPrev.annualCoupon)}/yr` : ""}` : "Refresh gold rate to auto-value."}</div>`

    : stk ? `<div class="grid2"><div><label>Ticker</label><input placeholder="${tp === "goldetf" ? "NSE:GOLDBEES" : "NSE:RELIANCE"}" value="${esc(dr.ticker || "")}" oninput="dr.ticker=this.value.toUpperCase()"></div><div><label>Shares / Units</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.units || "")}" oninput="dr.units=this.value"></div></div><div class="muted-box" style="margin-top:6px">Auto-fetched via Google Sheets <code>LivePrices</code> tab on Refresh.</div><div class="grid2"><div><label>Est. Dividend / share / yr</label><input type="number" step="any" inputmode="decimal" placeholder="e.g. 10" value="${esc(dr.divPerShare || "")}" oninput="dr.divPerShare=this.value"></div><div><label>Manual fallback value</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value"></div></div>`

    : mf ? `<div class="grid2"><div><label>AMFI Scheme Code</label><input placeholder="e.g. 120716" value="${esc(dr.mfCode || "")}" oninput="dr.mfCode=this.value"></div><div><label>Units</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.units || "")}" oninput="dr.units=this.value"></div></div><label>Manual fallback value</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value">`

    : nps ? `<label>Current statement balance</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value"><div class="grid2"><div><label>Units (optional)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.units || "")}" oninput="dr.units=this.value"></div><div><label>NAV (optional)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.anchorBal || "")}" oninput="dr.anchorBal=this.value"></div></div>`

    : fdT ? `<div class="grid2"><div><label>Principal</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.anchorBal || dr.cost || "")}" oninput="dr.anchorBal=this.value;dr.cost=this.value;updateFDPrev()"></div><div><label>RoI (% p.a.)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.rate || "")}" oninput="dr.rate=this.value;updateFDPrev()"></div></div><div class="grid2"><div><label>Start date</label><div class="date-wrap"><input type="date" value="${esc(dr.startDate || "")}" oninput="dr.startDate=this.value;updateFDPrev()"></div></div><div><label>Maturity date</label><div class="date-wrap"><input type="date" value="${esc(dr.mat || "")}" oninput="dr.mat=this.value;updateFDPrev()"></div></div></div><label>Compounding</label><select onchange="dr.comp=this.value;updateFDPrev()"><option value="q" ${(dr.comp||"q")==="q"?"selected":""}>Quarterly</option><option value="m" ${dr.comp==="m"?"selected":""}>Monthly</option><option value="y" ${dr.comp==="y"?"selected":""}>Yearly</option><option value="s" ${dr.comp==="s"?"selected":""}>Simple</option><option value="payout_q" ${(dr.comp==="payout_q"||dr.comp==="payout")?"selected":""}>Quarterly payout — FY quarters (Mar/Jun/Sep/Dec)</option><option value="payout_m" ${dr.comp==="payout_m"?"selected":""}>Monthly payout — month-end</option></select><div id="fdPrevBox" class="muted-box" style="margin-top:8px;${fdPrev ? "" : "display:none"}">${fdPrev ? (fdPrev.isPayout ? `Principal stays: <b class="num">${fm(fdPrev.principal)}</b><br><span class="sub">Est. ${fdPrev.payoutFreq === "mo" ? "monthly" : "quarterly"} payout: <b style="color:var(--ok)">${fm(fdPrev.perPayout)}</b>${fdPrev.nextPayoutDate ? " · Next ~" + fdShort(fdPrev.nextPayoutDate) : ""}${fdPrev.matured ? " · Matured" : ""}</span>` : `Auto value today: <b class="num">${fm(fdPrev.total)}</b> (+${fm(fdPrev.interest)} accrued)`) : ""}</div>`

    : sch ? `<div class="grid2"><div><label>Balance as on date</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.anchorBal || dr.cost || "")}" oninput="dr.anchorBal=this.value;dr.cost=this.value"></div><div><label>As-on date</label><div class="date-wrap"><input type="date" value="${esc(dr.startDate || "")}" oninput="dr.startDate=this.value"></div></div></div>${schPrev ? `<div class="muted-box" style="margin-top:8px">Auto value today: <b class="num">${fm(schPrev.total)}</b><br><span class="sub">Compounded: ${fm(schPrev.balance)} · FY (${schPrev.activeRate}%): +${fm(schPrev.accrued)}</span></div>` : `<div class="muted-box" style="margin-top:8px">Uses <b>${tp.toUpperCase()} Rate History</b> in Settings automatically.</div>`}
    <div class="row" style="margin-top:12px"><label style="margin:0">Contributions</label><button class="btn alt sm" type="button" onclick="addRow('contribs',{d:TK,a:''})">${ic("plus", 12, 2.3)} Deposit</button></div>
    ${(dr.contribs || []).map((c, i) => `<div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(c.d||TK)}" onchange="dr.contribs[${i}].d=this.value;dr.contribs=sortByDate(dr.contribs);render()"></div><input type="number" step="any" placeholder="Amount" value="${esc(c.a||"")}" oninput="dr.contribs[${i}].a=parseFloat(this.value)||0"><button class="btn bad sm" style="padding:10px" type="button" onclick="remRow('contribs',${i})">${ic("trash",13)}</button></div>`).join("")}`

    : loan ? `${lnPrev ? `<div class="muted-box" style="margin-bottom:8px"><b>Outstanding (daily reducing): ${fm(lnPrev.outstanding)}</b><br><span class="sub">RoI ${lnPrev.activeRate}% · Int ${fc(lnPrev.monthlyInt)}/mo · Prin ${fc(lnPrev.monthlyPrin)}/mo${lnPrev.unpostedInt > 1 ? " · Unposted int " + fc(lnPrev.unpostedInt) : ""}${lnPrev.monthsLeft > 0 ? "<br>Expected tenure: <b>" + fmtMo(lnPrev.expectedTotalTenure) + "</b> (" + fmtMo(lnPrev.monthsLeft) + " left, ends " + fdMY(lnPrev.payoffDate) + ")" : ""}${lnPrev.origTenure > 0 && lnPrev.monthsLeft > 0 ? (lnPrev.tenureDelta <= 0 ? " · <b style='color:var(--ok)'>" + fmtMo(-lnPrev.tenureDelta) + " saved</b>" : " · <b style='color:var(--bad)'>+" + fmtMo(lnPrev.tenureDelta) + " extended</b>") : ""}</span></div>` : ""}
    <div class="grid2"><div><label>Sanctioned amount</label><input type="number" step="any" inputmode="decimal" placeholder="e.g. 3000000" value="${esc(dr.sanctioned || "")}" oninput="dr.sanctioned=this.value"></div><div><label>Original tenure (mo)</label><input type="number" min="1" max="480" placeholder="e.g. 240" value="${esc(dr.origTenure || "")}" oninput="dr.origTenure=this.value"></div></div>
    <div class="grid2"><div><label>Monthly EMI</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.emi || "")}" oninput="dr.emi=this.value"></div><div><label>EMI Day (1–28)</label><input type="number" min="1" max="28" value="${esc(dr.emiDay || 5)}" oninput="dr.emiDay=this.value"></div></div>
    <div class="row" style="margin-top:12px"><label style="margin:0">Disbursements (date-wise)</label><button class="btn alt sm" type="button" onclick="addRow('disb',{d:TK,a:''})">${ic("plus",12,2.3)} Tranche</button></div>
    ${(dr.disb || []).map((c, i) => `<div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(c.d||TK)}" onchange="dr.disb[${i}].d=this.value;dr.disb=sortByDate(dr.disb);render()"></div><input type="number" step="any" placeholder="Amount" value="${esc(c.a||"")}" oninput="dr.disb[${i}].a=parseFloat(this.value)||0"><button class="btn bad sm" style="padding:10px" type="button" onclick="remRow('disb',${i})">${ic("trash",13)}</button></div>`).join("")}
    <div class="row" style="margin-top:12px"><label style="margin:0">RoI % History (floating changes)</label><button class="btn alt sm" type="button" onclick="addRow('loanRates',{d:TK,r:''})">${ic("plus",12,2.3)} Rate</button></div>
    ${(dr.loanRates || []).map((c, i) => `<div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(c.d||TK)}" onchange="dr.loanRates[${i}].d=this.value;dr.loanRates=sortByDate(dr.loanRates);render()"></div><input type="number" step="0.05" placeholder="RoI %" value="${esc(c.r||"")}" oninput="dr.loanRates[${i}].r=parseFloat(this.value)||0"><button class="btn bad sm" style="padding:10px" type="button" onclick="remRow('loanRates',${i})">${ic("trash",13)}</button></div>`).join("")}
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><label style="margin:0">EMI Change History (optional)</label><button class="btn alt sm" style="padding:4px 10px;font-size:11px" type="button" onclick="if(!Array.isArray(dr.loanEmis))dr.loanEmis=[];dr.loanEmis.push({d:TK,a:+dr.emi||0});dr.loanEmis=sortByDate(dr.loanEmis);render()">${ic("plus",12,2.3)} EMI</button></div>
    <div class="sub" style="font-size:10.5px;margin:2px 0 6px">Past months stay on the old EMI; months from each effective date onward use the new EMI.</div>
    ${(dr.loanEmis || []).map((c, i) => `<div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(c.d||TK)}" onchange="dr.loanEmis[${i}].d=this.value;dr.loanEmis=sortByDate(dr.loanEmis);render()"></div><input type="number" step="any" placeholder="New EMI" value="${esc(c.a||"")}" oninput="dr.loanEmis[${i}].a=parseFloat(this.value)||0"><button class="btn bad sm" style="padding:10px" type="button" onclick="remRow('loanEmis',${i})">${ic("trash",13)}</button></div>`).join("")}
    <div class="row" style="margin-top:12px"><label style="margin:0">Prepayments (extra principal)</label><button class="btn alt sm" type="button" onclick="addRow('prepays',{d:TK,a:''})">${ic("plus",12,2.3)} Prepay</button></div>
    ${(dr.prepays || []).map((c, i) => `<div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(c.d||TK)}" onchange="dr.prepays[${i}].d=this.value;dr.prepays=sortByDate(dr.prepays);render()"></div><input type="number" step="any" placeholder="Amount" value="${esc(c.a||"")}" oninput="dr.prepays[${i}].a=parseFloat(this.value)||0"><button class="btn bad sm" style="padding:10px" type="button" onclick="remRow('prepays',${i})">${ic("trash",13)}</button></div>`).join("")}
    <label>Manual balance (only if no disbursements added)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value">`

    : tp === "bank" ? `<label>Current balance</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value;updateSavPrev()"><div class="grid2"><div><label>Balance as-of date</label><div class="date-wrap"><input type="date" value="${esc(dr.startDate || "")}" oninput="dr.startDate=this.value;updateSavPrev()"></div></div><div><label>Interest rate (% p.a.)</label><input type="number" step="0.05" inputmode="decimal" placeholder="e.g. 3.0" value="${esc(dr.rate || "")}" oninput="dr.rate=this.value;updateSavPrev()"></div></div><div id="savPrevBox" class="muted-box" style="margin-top:8px;${savPrev ? "" : "display:none"}">${savPrev ? `Est. ${savPrev.qLabel} interest: <b class="num" style="color:var(--ok)">${fm(savPrev.accrued)}</b> <span class="sub">(${savPrev.daysAccrued}/${savPrev.daysTotal}d) · ~${fm(savPrev.projQtr)} full qtr</span><br><span class="sub" style="font-size:10.5px">Display-only estimate based on daily closing balance${savPrev.last4 ? " (••" + esc(savPrev.last4) + ")" : ""} · Not added to assets.</span>` : ""}</div>`
    : `<label>Current value</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.val)}" oninput="dr.val=this.value">`}

    ${!loan && !fdT && !sch ? `<label>Purchase price / cost (optional)</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.cost || "")}" oninput="dr.cost=this.value">` : ""}
    <button class="btn" style="margin-top:16px" onclick="saveHold()">Save</button>
    ${(stk || mf) && dr.id ? renderHoldTradeHistory(dr) : ""}
    ${dr.id && !loan ? `<button type="button" class="btn pastel" style="margin-top:8px" onclick="openTransfer(${dr.id})">${ic("users", 15)} Transfer to Member / Account</button>` : ""}
    ${dr.id ? `<button class="btn bad" style="margin-top:8px" onclick="delHold(this)">Delete</button>` : ""}`);
}
function sortByDate(arr) { return (Array.isArray(arr) ? arr : []).slice().sort((a, b) => (a.d || "9999-99-99").localeCompare(b.d || "9999-99-99")); }
function updateSavPrev() {
  const box = $("#savPrevBox"); if (!box) return;
  const sp = calcSavingsInterest(dr);
  if (!sp) { box.style.display = "none"; return; }
  box.style.display = "";
  box.innerHTML = `Est. ${sp.qLabel} interest: <b class="num" style="color:var(--ok)">${fm(sp.accrued)}</b> <span class="sub">(${sp.daysAccrued}/${sp.daysTotal}d) · ~${fm(sp.projQtr)} full qtr</span><br><span class="sub" style="font-size:10.5px">Display-only estimate based on daily closing balance${sp.last4 ? " (••" + esc(sp.last4) + ")" : ""} · Not added to assets.</span>`;
}
function saveHold() {
  const n = (dr.name || "").trim(); if (!n) { toast("Enter a name"); return; }
  let acc = dr.acc;
  if (acc === "new") { const an = (dr.newacc || "").trim(); if (!an) { toast("Name the account"); return; } acc = uid(); S.accs.push({ id: acc, name: an, icon: "🏦", mem: dr.mem || dm() }); }
  const h = {
    id: dr.id || uid(), acc, type: dr.type, name: n,
    cost: parseFloat(dr.cost) || 0,
    grams: (dr.type === "gold" || dr.type === "sgb") ? parseFloat(dr.grams) || 0 : 0,
    purity: dr.purity || 22,
    units: ["mf", "stock", "goldetf", "nps"].includes(dr.type) ? parseFloat(dr.units) || 0 : 0,
    mfCode: dr.type === "mf" ? (dr.mfCode || "").trim() : "",
    ticker: (dr.type === "stock" || dr.type === "goldetf") ? (dr.ticker || "").trim().toUpperCase() : "",
    rate: parseFloat(dr.rate) || 0, mat: dr.mat || "",
    startDate: dr.startDate || "", comp: dr.comp || "q",
    anchorBal: parseFloat(dr.anchorBal) || (['fd','ppf','ssy','epf'].includes(dr.type) ? (parseFloat(dr.cost) || 0) : 0), issuePrice: parseFloat(dr.issuePrice) || 0, divPerShare: parseFloat(dr.divPerShare) || 0,
    contribs: sortByDate((dr.contribs || []).filter(c => c.d && +c.a > 0)),
    sanctioned: parseFloat(dr.sanctioned) || 0, origTenure: parseInt(dr.origTenure) || 0, emi: parseFloat(dr.emi) || 0, emiDay: Math.min(28, Math.max(1, parseInt(dr.emiDay) || 5)),
    disb: sortByDate((dr.disb || []).filter(c => c.d && +c.a > 0)),
    loanRates: sortByDate((dr.loanRates || []).filter(c => c.d && +c.r > 0)),
    loanEmis: sortByDate((dr.loanEmis || []).filter(c => c.d && +c.a > 0)),
    prepays: sortByDate((dr.prepays || []).filter(c => c.d && +c.a > 0))
  };
  if (dr.id) S.holds = S.holds.map(x => x.id == h.id ? h : x); else S.holds.push(h);
  if (isAutoOrLive(h)) todaySnap().v[h.id] = Math.round(cur(h));
  else if (dr.val !== "" && (!dr.id || parseFloat(dr.val) !== dr.val0)) todaySnap().v[h.id] = parseFloat(dr.val) || 0;
  sheet = null; save(); toast("Saved"); render();
  if ((h.type === "gold" || h.type === "sgb") && !RATE) getRate(0);
  if (h.type === "mf" && h.mfCode) getMFNavs(0);
  if ((h.type === "stock" || h.type === "goldetf") && h.ticker) getStockPrices(0);
}
function delHold(b) { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Tap again to delete"; return; } S.holds = S.holds.filter(h => h.id != dr.id); S.snaps.forEach(s => delete s.v[dr.id]); sheet = null; save(); toast("Deleted"); render(); }

// ---------- Cash Flow Entry Sheet ----------
function openCF(id, defType) {
  const c = (S.cf || []).find(x => x.id == id);
  dr = c ? { ...c } : {
    d: TK, type: defType || "upi",
    cat: defType === "salary" ? "Monthly Salary" : defType === "cc_bill" ? "Credit Card Bill" : defType === "upi" ? "Groceries" : "",
    amt: "", hid: 0, status: defType === "cc_bill" ? "unpaid" : "paid", mem: dm(), note: ""
  };
  sheet = "cf"; render();
}
function vCFEdit() {
  const divLinks = S.holds.filter(h => ["stock", "mf", "goldetf"].includes(h.type));
  return sheetWrap(dr.id ? "Edit Cash Flow Entry" : "Log Cash Flow", `
    <label>Type</label>
    <div class="chips">${Object.keys(CF_TYPES).map(k => `<button type="button" class="chip-btn ${dr.type === k ? "on" : ""}" onclick="setCFType('${k}')">${CF_TYPES[k].label}</button>`).join("")}</div>
    <div class="grid2">
      <div><label>${dr.type === "cc_bill" ? "Due date" : "Date"}</label><div class="date-wrap"><input type="date" value="${esc(dr.d || TK)}" oninput="dr.d=this.value"></div></div>
      <div><label>Amount (${esc(S.cur)})</label><input id="cfAmtIn" type="number" step="any" inputmode="decimal" value="${esc(dr.amt)}" oninput="dr.amt=this.value"></div>
    </div>
    ${dr.type === "upi" ? `<label>Quick category</label><div class="chips">${UPI_CATS.map(c => `<button class="chip-btn ${dr.cat === c ? "on" : ""}" onclick="dr.cat='${c}';render()">${c}</button>`).join("")}</div>` : ""}
    <label>Description / Label</label><input placeholder="${dr.type === "salary" ? "e.g. Monthly Salary" : dr.type === "cc_bill" ? "e.g. HDFC Regalia Bill" : "e.g. Description"}" value="${esc(dr.cat)}" oninput="dr.cat=this.value">
    ${dr.type === "dividend" && divLinks.length ? `<label>Linked stock / MF (optional)</label><select onchange="dr.hid=+this.value;const h=S.holds.find(x=>x.id==dr.hid);if(h&&!dr.cat)dr.cat=h.name+' Dividend';render()"><option value="0">— None —</option>${divLinks.map(h => `<option value="${h.id}" ${dr.hid == h.id ? "selected" : ""}>${esc(h.name)}${h.units > 0 ? " (" + h.units + " qty)" : ""}</option>`).join("")}</select>
    ${(() => { const lh = S.holds.find(x => x.id == dr.hid); if (!lh || !(lh.units > 0)) return ""; return `<div class="grid2" style="margin-top:4px"><div><label>Declared ₹ / share</label><input type="number" step="any" inputmode="decimal" placeholder="e.g. 10" value="${esc(dr.dps || "")}" oninput="dr.dps=this.value;const g=(parseFloat(this.value)||0)*${lh.units};dr.amt=Math.round(g*(dr.tds?0.9:1)*100)/100;const ai=document.getElementById('cfAmtIn');if(ai)ai.value=dr.amt||''"></div><div><label>Tax (10% TDS)</label><button type="button" class="chip-btn ${dr.tds ? "on" : ""}" style="width:100%;justify-content:center;padding:10px" onclick="dr.tds=!dr.tds;const g=(parseFloat(dr.dps)||0)*${lh.units};if(g>0)dr.amt=Math.round(g*(dr.tds?0.9:1)*100)/100;render()">${dr.tds ? "−10% TDS applied" : "No TDS (gross)"}</button></div></div>`; })()}` : ""}
    ${dr.type === "cc_bill" ? `<label>Payment status</label><select onchange="dr.status=this.value"><option value="unpaid" ${dr.status !== "paid" ? "selected" : ""}>Unpaid (counts in Liabilities)</option><option value="paid" ${dr.status === "paid" ? "selected" : ""}>Paid</option></select>` : ""}
    <label>Note (optional)</label><input value="${esc(dr.note || "")}" oninput="dr.note=this.value">
    <button class="btn" style="margin-top:16px" onclick="saveCF()">Save entry</button>
    ${dr.id ? `<button class="btn bad" style="margin-top:8px" onclick="S.cf=S.cf.filter(x=>x.id!=${dr.id});sheet=null;save();toast('Deleted');render()">Delete</button>` : ""}`);
}
function saveCF() {
  const amt = parseFloat(dr.amt) || 0; if (amt <= 0) { toast("Enter an amount"); return; }
  const c = { id: dr.id || uid(), d: dr.d || TK, type: dr.type, cat: (dr.cat || CF_TYPES[dr.type].label).trim(), amt, hid: +dr.hid || 0, status: dr.status || "paid", mem: dr.mem || dm(), note: dr.note || "" };
  if (!S.cf) S.cf = [];
  if (!Array.isArray(S.sips)) S.sips = [];
  if (!Array.isArray(S.holidays)) S.holidays = DEFAULT_HOLIDAYS.slice();
  if (dr.id) S.cf = S.cf.map(x => x.id == c.id ? c : x); else S.cf.push(c);
  cfMonth = c.d.slice(0, 7);
  sheet = null; save(); toast("Logged"); render();
}

// ---------- PPF / SSY / EPF Rate History ----------

function openSIP(id) {
  const s = (S.sips || []).find(x => x.id == id);
  dr = s ? { ...s } : { name: "", amt: "", freq: "monthly", day: 5, dow: 1, startDate: TK, mem: dm(), active: true };
  sheet = "sip"; render();
}
function vSIP() {
  return sheetWrap(dr.id ? "Edit SIP Schedule" : "Add SIP Schedule", `
    <label>Fund / SIP Name</label>
    <input placeholder="e.g. Nifty 50 Index Fund" value="${esc(dr.name)}" oninput="dr.name=this.value">
    <div class="grid2">
      <div><label>SIP Amount (${esc(S.cur)})</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.amt)}" oninput="dr.amt=this.value"></div>
      <div><label>Frequency</label><select onchange="dr.freq=this.value;render()">
        <option value="monthly" ${dr.freq === "monthly" ? "selected" : ""}>Monthly</option>
        <option value="fortnightly" ${dr.freq === "fortnightly" ? "selected" : ""}>Fortnightly (14d)</option>
        <option value="weekly" ${dr.freq === "weekly" ? "selected" : ""}>Weekly</option>
      </select></div>
    </div>
    ${dr.freq === "monthly" ? `<label>Debit day of month (1–31)</label><input type="number" min="1" max="31" value="${esc(dr.day || 5)}" oninput="dr.day=this.value">`
      : dr.freq === "weekly" ? `<label>Debit weekday</label><select onchange="dr.dow=+this.value">${DOW_NAMES.map((n, i) => `<option value="${i}" ${+dr.dow === i ? "selected" : ""}>Every ${n}</option>`).join("")}</select>`
      : `<label>Anchor / Start date (repeats every 14 days)</label><div class="date-wrap"><input type="date" value="${esc(dr.startDate || TK)}" oninput="dr.startDate=this.value"></div>`}
    <div class="muted-box" style="margin-top:8px">If a debit lands on <b>Saturday, Sunday, or a listed Holiday</b>, it automatically shifts to the next working day.</div>
    <button type="button" class="btn" style="margin-top:14px" onclick="saveSIP()">Save SIP</button>
    ${dr.id ? `<button type="button" class="btn bad" style="margin-top:8px" onclick="S.sips=S.sips.filter(x=>x.id!=${dr.id});sheet=null;save();toast('SIP removed');render()">Delete SIP</button>` : ""}`);
}
function saveSIP() {
  const name = (dr.name || "").trim(), amt = parseFloat(dr.amt) || 0;
  if (!name || amt <= 0) { toast("Enter fund name and amount"); return; }
  const s = { id: dr.id || uid(), name, amt, freq: dr.freq || "monthly", day: Math.min(31, Math.max(1, parseInt(dr.day) || 5)), dow: Number.isFinite(parseInt(dr.dow, 10)) ? parseInt(dr.dow, 10) : 1, startDate: dr.startDate || TK, mem: dr.mem || dm(), active: true };
  if (!S.sips) S.sips = [];
  if (dr.id) S.sips = S.sips.map(x => x.id == s.id ? s : x); else S.sips.push(s);
  sheet = null; save(); toast("SIP saved"); render();
}

function openHolidays() {
  dr = { list: (S.holidays || []).slice().sort(), nd: TK };
  sheet = "holidays"; render();
}
function vHolidays() {
  return sheetWrap("Market Holidays & Offs", `
    <div class="muted-box" style="margin-bottom:10px"><b>Saturdays & Sundays</b> are always skipped automatically. Add market/bank holidays below:</div>
    <div class="ledger-row">
      <div class="date-wrap"><input type="date" value="${esc(dr.nd)}" onchange="dr.nd=this.value"></div>
      <button type="button" class="btn sm" onclick="if(dr.nd&&!dr.list.includes(dr.nd)){dr.list.push(dr.nd);dr.list.sort();render()}">${ic("plus", 14, 2.3)} Add</button>
    </div>
    <div style="margin-top:10px;max-height:260px;overflow:auto">
      ${dr.list.map(d => `<div class="li" style="cursor:default;padding:7px 0"><div class="li-m"><b>${fd(d)}</b></div><button type="button" class="btn bad sm" style="padding:4px 8px" onclick="dr.list=dr.list.filter(x=>x!=='${d}');render()">${ic("trash", 12)}</button></div>`).join("")}
    </div>
    <button type="button" class="btn" style="margin-top:14px" onclick="S.holidays=dr.list;sheet=null;save();toast('Holidays saved');render()">Save Holidays</button>`);
}

// ---------- Document Scanner (Google Drive) + Insurance & Annual Bills ----------
let docBusy = false;
function pickAndUploadDoc(prefix) {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*,application/pdf";
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    if (!file) return;
    if (!GS) {
      dr.docName = file.name;
      dr.docUrl = URL.createObjectURL(file);
      toast("Preview attached — deploy Apps Script for Drive save");
      render();
      return;
    }
    docBusy = true; render();
    const finishUpload = (b64, mime, name) => {
      st("Uploading to Drive…", "warn");
      srv("uploadDoc", JSON.stringify({ name, mime, data: b64 }))
        .then(res => {
          docBusy = false;
          dr.docUrl = res.url;
          dr.docName = res.name;
          st("Synced to Sheet", "ok");
          toast("Saved to Drive (NetWorth_Docs)");
          render();
        })
        .catch(err => {
          docBusy = false;
          st("Upload failed", "err");
          toast("Drive upload failed: " + (err && err.message ? err.message : "check permissions"));
          render();
        });
    };
    const safePrefix = (prefix || "doc").replace(/[^a-zA-Z0-9_-]/g, "_");
    if (file.type && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1600;
          let w = img.width, h = img.height;
          if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
          const cv = document.createElement("canvas");
          cv.width = w; cv.height = h;
          cv.getContext("2d").drawImage(img, 0, 0, w, h);
          const dataUrl = cv.toDataURL("image/jpeg", 0.78);
          finishUpload(dataUrl.split(",")[1], "image/jpeg", `${safePrefix}_${TK}.jpg`);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = ev => {
        const b64 = String(ev.target.result || "").split(",")[1] || "";
        finishUpload(b64, file.type || "application/pdf", `${safePrefix}_${TK}_${file.name}`);
      };
      reader.readAsDataURL(file);
    }
  };
  inp.click();
}

function docFieldUI(prefix) {
  const safeP = String(prefix || "doc").replace(/[^a-zA-Z0-9_-]/g, "_");
  return `<label>Scanned Policy / Receipt Document</label>
  <div class="muted-box" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
    <div style="min-width:0;flex:1;font-size:11.5px">${dr.docUrl ? `<a href="${esc(dr.docUrl)}" target="_blank" rel="noopener" style="color:var(--ok);font-weight:700;text-decoration:none">📄 ${esc(dr.docName || "View saved doc")} ↗</a>` : `No document attached yet`}</div>
    <button type="button" class="btn alt sm" ${docBusy ? "disabled" : ""} onclick="pickAndUploadDoc('${safeP}')">${docBusy ? "Uploading…" : (dr.docUrl ? "Replace" : "Scan / Upload")}</button>
  </div>`;
}

function openPolicy(id) {
  const p = (S.policies || []).find(x => x.id == id);
  dr = p ? { ...p } : { name: "", type: "health", insurer: "", policyNo: "", cover: "", premium: "", renewal: TK, nominee: "", docUrl: "", docName: "" };
  sheet = "policy"; render();
}
function vPolicy() {
  return sheetWrap(dr.id ? "Edit Insurance Policy" : "Add Insurance Policy", `
    <label>Policy Name</label>
    <input placeholder="e.g. Family Floater Health" value="${esc(dr.name)}" oninput="dr.name=this.value">
    <div class="grid2">
      <div><label>Type</label><select onchange="dr.type=this.value">
        <option value="term" ${dr.type === "term" ? "selected" : ""}>Term Life</option>
        <option value="health" ${dr.type === "health" ? "selected" : ""}>Health</option>
        <option value="motor" ${dr.type === "motor" ? "selected" : ""}>Motor</option>
        <option value="home" ${dr.type === "home" ? "selected" : ""}>Home</option>
        <option value="other" ${dr.type === "other" ? "selected" : ""}>Other</option>
      </select></div>
      <div><label>Insurer</label><input placeholder="e.g. HDFC Ergo" value="${esc(dr.insurer || "")}" oninput="dr.insurer=this.value"></div>
    </div>
    <div class="grid2">
      <div><label>Sum Assured (${esc(S.cur)})</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.cover)}" oninput="dr.cover=this.value"></div>
      <div><label>Annual Premium (${esc(S.cur)})</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.premium)}" oninput="dr.premium=this.value"></div>
    </div>
    <div class="grid2">
      <div><label>Renewal Date</label><div class="date-wrap"><input type="date" value="${esc(dr.renewal || TK)}" oninput="dr.renewal=this.value"></div></div>
      <div><label>Nominee</label><input placeholder="Name" value="${esc(dr.nominee || "")}" oninput="dr.nominee=this.value"></div>
    </div>
    ${docFieldUI("Policy_" + (dr.name || dr.type || "ins"))}
    <button type="button" class="btn" style="margin-top:14px" onclick="savePolicy()">Save Policy</button>
    ${dr.id ? `<button type="button" class="btn bad" style="margin-top:8px" onclick="S.policies=S.policies.filter(x=>x.id!=${dr.id});sheet=null;save();toast('Removed');render()">Delete Policy</button>` : ""}`);
}
function savePolicy() {
  const name = (dr.name || "").trim();
  if (!name) { toast("Enter policy name"); return; }
  const p = {
    id: dr.id || uid(), name, type: dr.type || "health",
    insurer: (dr.insurer || "").trim(), policyNo: (dr.policyNo || "").trim(),
    cover: parseFloat(dr.cover) || 0, premium: parseFloat(dr.premium) || 0,
    renewal: dr.renewal || "", nominee: (dr.nominee || "").trim(),
    docUrl: dr.docUrl || "", docName: dr.docName || ""
  };
  if (!Array.isArray(S.policies)) S.policies = [];
  if (dr.id) S.policies = S.policies.map(x => x.id == p.id ? p : x); else S.policies.push(p);
  sheet = null; save(); toast("Policy saved"); render();
}

function openBill(id) {
  const b = (S.bills || []).find(x => x.id == id);
  dr = b ? { ...b } : { name: "", cat: "Property Tax", amt: "", due: TK, note: "", docUrl: "", docName: "" };
  sheet = "bill"; render();
}
function vBill() {
  const mo = (parseFloat(dr.amt) || 0) / 12;
  return sheetWrap(dr.id ? "Edit Annual Bill" : "Add Annual Bill", `
    <label>Bill Name</label>
    <input placeholder="e.g. School Fees / Property Tax" value="${esc(dr.name)}" oninput="dr.name=this.value">
    <div class="grid2">
      <div><label>Category</label><select onchange="dr.cat=this.value">
        ${["School Fees", "Property Tax", "Car Service", "Subscription", "Society", "Other"].map(c => `<option value="${c}" ${dr.cat === c ? "selected" : ""}>${c}</option>`).join("")}
      </select></div>
      <div><label>Annual Amount (${esc(S.cur)})</label><input type="number" step="any" inputmode="decimal" value="${esc(dr.amt)}" oninput="dr.amt=this.value;document.getElementById('bmr').textContent=fc((parseFloat(this.value)||0)/12)+'/mo'"></div>
    </div>
    <div class="row kpi-sub" style="margin-top:4px"><span>Monthly reserve needed:</span><b id="bmr" class="num">${fc(mo)}/mo</b></div>
    <label>Due Date</label>
    <div class="date-wrap"><input type="date" value="${esc(dr.due || TK)}" oninput="dr.due=this.value"></div>
    ${docFieldUI("Bill_" + (dr.name || dr.cat || "annual"))}
    <button type="button" class="btn" style="margin-top:14px" onclick="saveBill()">Save Bill</button>
    ${dr.id ? `<button type="button" class="btn bad" style="margin-top:8px" onclick="S.bills=S.bills.filter(x=>x.id!=${dr.id});sheet=null;save();toast('Removed');render()">Delete Bill</button>` : ""}`);
}
function saveBill() {
  const name = (dr.name || "").trim(), amt = parseFloat(dr.amt) || 0;
  if (!name || amt <= 0) { toast("Enter bill name and amount"); return; }
  const b = { id: dr.id || uid(), name, cat: dr.cat || "Other", amt, due: dr.due || "", note: dr.note || "", docUrl: dr.docUrl || "", docName: dr.docName || "" };
  if (!Array.isArray(S.bills)) S.bills = [];
  if (dr.id) S.bills = S.bills.map(x => x.id == b.id ? b : x); else S.bills.push(b);
  sheet = null; save(); toast("Bill saved"); render();
}

// ---------- Family / Account Asset Transfer (Non-Sale) ----------
function transferUnitInfo(h) {
  if (h.type === "stock" || h.type === "goldetf" || h.type === "mf") return { mode: "units", max: +h.units || 0, label: h.type === "stock" ? "shares" : "units" };
  if (h.type === "nps" && (+h.units || 0) > 0) return { mode: "units", max: +h.units || 0, label: "units" };
  if (h.type === "gold" || h.type === "sgb") return { mode: "grams", max: +h.grams || 0, label: "g" };
  return { mode: "amt", max: cur(h), label: S.cur };
}
function openTransfer(hid) {
  const h = S.holds.find(x => x.id == hid);
  if (!h || h.type === "loan") return;
  const info = transferUnitInfo(h);
  const accOpts = S.accs.filter(a => a.id != h.acc);
  dr = {
    hid: h.id,
    toAcc: accOpts.length ? accOpts[0].id : "",
    qty: "",
    d: TK,
    note: "",
    mode: info.mode,
    max: info.max,
    label: info.label
  };
  sheet = "transfer"; render();
}
function setTransferPct(pct) {
  const v = dr.mode === "amt" ? Math.round(dr.max * pct / 100) : Math.round(dr.max * pct / 100 * 1000) / 1000;
  dr.qty = String(v);
  render();
}
function vTransfer() {
  const h = S.holds.find(x => x.id == dr.hid);
  if (!h) return sheetWrap("Transfer Asset", `<div class="sub">Holding not found.</div>`);
  const srcAcc = S.accs.find(a => a.id == h.acc);
  const srcMem = srcAcc ? S.mems.find(m => m.id == srcAcc.mem) : null;
  const accOpts = S.accs.filter(a => a.id != h.acc);
  const q = Math.min(dr.max, Math.max(0, parseFloat(dr.qty) || 0));
  const frac = dr.max > 0 ? q / dr.max : 0;
  const moveCost = (+h.cost || 0) * frac;
  const keepQty = Math.max(0, dr.max - q);
  const fmtQ = v => dr.mode === "amt" ? fm(v) : (Math.round(v * 1000) / 1000) + " " + dr.label;

  return sheetWrap("Transfer Asset", `
    <div class="muted-box" style="margin-bottom:10px">
      <div class="row"><b>${esc(h.name)}</b><span class="badge soft">${TYPES[h.type]?.label || h.type}</span></div>
      <div class="sub" style="margin-top:3px">From: <b>${srcMem ? esc(srcMem.name) + " · " : ""}${srcAcc ? esc(srcAcc.name) : "—"}</b> · Available: <b class="num">${fmtQ(dr.max)}</b></div>
    </div>
    <label>Destination Member / Account</label>
    ${accOpts.length ? `<select onchange="dr.toAcc=+this.value">${accOpts.map(a => {
      const m = S.mems.find(x => x.id == a.mem);
      return `<option value="${a.id}" ${dr.toAcc == a.id ? "selected" : ""}>${m ? esc(m.name) + " · " : ""}${esc(a.name)}</option>`;
    }).join("")}</select>` : `<div class="muted-box" style="color:var(--bad)">Add another member or account first (Settings → Members / Wealth → + Account).</div>`}
    <label>Quantity to Transfer (${esc(dr.label)})</label>
    <input type="number" step="any" inputmode="decimal" placeholder="Enter ${esc(dr.label)} to transfer" value="${esc(dr.qty)}" oninput="dr.qty=this.value;const b=document.getElementById('trPrev');if(b){const qv=Math.min(${dr.max},Math.max(0,parseFloat(this.value)||0));const fr=${dr.max}>0?qv/${dr.max}:0;const mc=${+h.cost||0}*fr;const kp=Math.max(0,${dr.max}-qv);const fq=v=>${dr.mode === "amt" ? "fm(v)" : "(Math.round(v*1000)/1000)+' " + dr.label + "'"};b.innerHTML='Moving <b>'+fq(qv)+'</b> (cost '+fm(mc)+') · Keeping <b>'+fq(kp)+'</b>';}">
    <div class="chips" style="margin-top:6px">
      <button type="button" class="chip-btn" onclick="setTransferPct(25)">25%</button>
      <button type="button" class="chip-btn" onclick="setTransferPct(50)">50%</button>
      <button type="button" class="chip-btn" onclick="setTransferPct(70)">70%</button>
      <button type="button" class="chip-btn" onclick="setTransferPct(100)">100% (All)</button>
    </div>
    <div class="muted-box" id="trPrev" style="margin-top:10px;background:#f5fcfb;border:1px solid rgba(15,118,110,.2)">
      Moving <b>${fmtQ(q)}</b> (cost ${fm(moveCost)}) · Keeping <b>${fmtQ(keepQty)}</b>
    </div>
    <div class="grid2" style="margin-top:4px">
      <div><label>Transfer Date</label><div class="date-wrap"><input type="date" value="${esc(dr.d || TK)}" oninput="dr.d=this.value"></div></div>
      <div><label>Note (optional)</label><input placeholder="e.g. Gift to child" value="${esc(dr.note || "")}" oninput="dr.note=this.value"></div>
    </div>
    <div class="sub" style="margin-top:8px;font-size:11px">Internal transfer only — <b>not recorded as a sale</b>. Your total family Net Worth stays unchanged, and proportional purchase cost moves with the asset.</div>
    <button type="button" class="btn" style="margin-top:14px" ${!accOpts.length ? "disabled" : ""} onclick="execTransfer()">Confirm Transfer</button>`);
}
function execTransfer() {
  const h = S.holds.find(x => x.id == dr.hid);
  const toAcc = S.accs.find(a => a.id == dr.toAcc);
  if (!h || !toAcc) { toast("Select a valid destination account"); return; }
  const info = transferUnitInfo(h);
  const q = parseFloat(dr.qty) || 0;
  if (q <= 0 || q > info.max + 1e-6) { toast("Enter a valid quantity up to " + info.max); return; }
  const clampedQ = Math.min(info.max, q);
  const isAll = Math.abs(info.max - clampedQ) < 1e-6;
  const frac = info.max > 0 ? clampedQ / info.max : 1;
  const moveCost = Math.round(((+h.cost || 0) * frac) * 100) / 100;
  const srcAcc = S.accs.find(a => a.id == h.acc);
  const fromMem = srcAcc ? (S.mems.find(m => m.id == srcAcc.mem)?.name || "") : "";
  const toMem = S.mems.find(m => m.id == toAcc.mem)?.name || "";

  // Try to merge with an identical holding already in the destination account
  const matchDest = S.holds.find(x => {
    if (x.id == h.id || x.acc != toAcc.id || x.type !== h.type) return false;
    if ((h.type === "stock" || h.type === "goldetf") && h.ticker) return (x.ticker || "").toUpperCase() === h.ticker.toUpperCase();
    if (h.type === "mf" && h.mfCode) return String(x.mfCode) === String(h.mfCode);
    if (h.type === "gold") return x.name.toLowerCase() === h.name.toLowerCase() && (+x.purity || 22) === (+h.purity || 22);
    return x.name.toLowerCase() === h.name.toLowerCase();
  });

  if (info.mode === "units" || info.mode === "grams") {
    const field = info.mode; // "units" or "grams"
    if (matchDest) {
      matchDest[field] = Math.round(((+matchDest[field] || 0) + clampedQ) * 10000) / 10000;
      matchDest.cost = Math.round(((+matchDest.cost || 0) + moveCost) * 100) / 100;
      if (isAll) S.holds = S.holds.filter(x => x.id != h.id);
      else {
        h[field] = Math.round(((+h[field] || 0) - clampedQ) * 10000) / 10000;
        h.cost = Math.max(0, Math.round(((+h.cost || 0) - moveCost) * 100) / 100);
      }
    } else if (isAll) {
      h.acc = toAcc.id;
    } else {
      const nh = JSON.parse(JSON.stringify(h));
      nh.id = uid(); nh.acc = toAcc.id;
      nh[field] = Math.round(clampedQ * 10000) / 10000;
      nh.cost = moveCost;
      S.holds.push(nh);
      h[field] = Math.round(((+h[field] || 0) - clampedQ) * 10000) / 10000;
      h.cost = Math.max(0, Math.round(((+h.cost || 0) - moveCost) * 100) / 100);
    }
  } else {
    // Amount-based transfer (bank, fd, other, etc.): adjust latest snapshot values cleanly
    const lastS = S.snaps.length ? S.snaps[S.snaps.length - 1] : null;
    const ensureSnap = () => {
      if (lastS && lastS.d === TK) return lastS;
      const ns = { d: TK, v: lastS ? { ...lastS.v } : {} };
      S.snaps.push(ns);
      return ns;
    };
    const sn = ensureSnap();
    const curSrc = +sn.v[h.id] || cur(h);
    if (matchDest) {
      const curDst = +sn.v[matchDest.id] || cur(matchDest);
      sn.v[matchDest.id] = Math.round(curDst + clampedQ);
      matchDest.cost = Math.round(((+matchDest.cost || 0) + moveCost) * 100) / 100;
      if (isAll) { delete sn.v[h.id]; S.holds = S.holds.filter(x => x.id != h.id); }
      else { sn.v[h.id] = Math.max(0, Math.round(curSrc - clampedQ)); h.cost = Math.max(0, Math.round(((+h.cost || 0) - moveCost) * 100) / 100); }
    } else if (isAll) {
      h.acc = toAcc.id;
      sn.v[h.id] = Math.round(curSrc);
    } else {
      const nh = JSON.parse(JSON.stringify(h));
      nh.id = uid(); nh.acc = toAcc.id; nh.cost = moveCost;
      S.holds.push(nh);
      sn.v[nh.id] = Math.round(clampedQ);
      sn.v[h.id] = Math.max(0, Math.round(curSrc - clampedQ));
      h.cost = Math.max(0, Math.round(((+h.cost || 0) - moveCost) * 100) / 100);
    }
  }

  if (!Array.isArray(S.transfers)) S.transfers = [];
  S.transfers.push({
    id: uid(), d: dr.d || TK, name: h.name, type: h.type,
    qty: Math.round(clampedQ * 1000) / 1000, unit: info.label,
    cost: moveCost, fromMem, fromAcc: srcAcc ? srcAcc.name : "",
    toMem, toAcc: toAcc.name, note: (dr.note || "").trim()
  });

  sheet = null; save(); toast(`Transferred ${info.mode === "amt" ? fm(clampedQ) : clampedQ + " " + info.label} to ${toMem || toAcc.name}`); render();
}

// ---------- Loan Details: Prepayment Simulator, Amortization Schedule & FY Tax ----------
function calcLoanSchedule(h) {
  const disb = sortByDate((Array.isArray(h.disb) ? h.disb : []).filter(x => x && x.d && +x.a > 0));
  if (!disb.length) return [];
  const rates = sortByDate((Array.isArray(h.loanRates) ? h.loanRates : []).filter(x => x && x.d && +x.r > 0));
  if (!rates.length && h.rate > 0) rates.push({ d: disb[0].d, r: +h.rate });
  const prepays = sortByDate((Array.isArray(h.prepays) ? h.prepays : []).filter(x => x && x.d && +x.a > 0));
  const emis = sortByDate((Array.isArray(h.loanEmis) ? h.loanEmis : []).filter(x => x && x.d && +x.a > 0));
  if (!emis.length && h.emi > 0) emis.push({ d: disb[0].d, a: +h.emi });
  let emi = emis.length ? (+emis[0].a || 0) : (+h.emi || 0);
  const emiDay = Math.min(28, Math.max(1, +h.emiDay || 5));

  const disbMap = {}, prepMap = {};
  disb.forEach(x => { disbMap[x.d] = (disbMap[x.d] || 0) + (+x.a); });
  prepays.forEach(x => { prepMap[x.d] = (prepMap[x.d] || 0) + (+x.a); });

  const start = new Date(disb[0].d + "T00:00");
  let d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let bal = 0, accruedMo = 0, rIdx = 0, eIdx = 0;
  let activeRate = getRateFromList(rates, disb[0].d, +h.rate || 8.5);
  while (rIdx + 1 < rates.length && rates[rIdx + 1].d <= disb[0].d) rIdx++;
  while (eIdx + 1 < emis.length && emis[eIdx + 1].d <= disb[0].d) eIdx++;
  if (emis[eIdx] && +emis[eIdx].a > 0) emi = +emis[eIdx].a;

  const rows = [];
  let curYM = ymd(d).slice(0, 7);
  let moEmi = 0, moInt = 0, moPrin = 0, moDisb = 0, moPrep = 0, moRate = activeRate;
  const maxDate = new Date(start.getFullYear() + 40, start.getMonth(), 28);
  let guard = 0;

  while (d <= maxDate && guard < 15000) {
    const ds = ymd(d);
    const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const isMonthEnd = d.getDate() === dim;
    while (rIdx + 1 < rates.length && rates[rIdx + 1].d <= ds) rIdx++;
    activeRate = +rates[rIdx]?.r || activeRate;
    moRate = activeRate;
    while (eIdx + 1 < emis.length && emis[eIdx + 1].d <= ds) eIdx++;
    if (emis[eIdx] && +emis[eIdx].a > 0) emi = +emis[eIdx].a;

    if (disbMap[ds]) { bal += disbMap[ds]; moDisb += disbMap[ds]; }
    if ((bal > 0 || accruedMo > 0) && d.getDate() === emiDay && emi > 0) {
      if (bal + accruedMo <= emi) {
        const pay = bal + accruedMo;
        bal = 0;
        accruedMo = 0;
        moEmi += pay;
      } else {
        // Reduce principal directly; keep H1 accruedMo separate until month-end (no H1->H2 compounding)
        const pay = Math.min(bal, emi);
        bal = Math.max(0, bal - pay);
        moEmi += pay;
      }
    }
    if (prepMap[ds] && bal > 0) {
      const pp = Math.min(bal, prepMap[ds]);
      bal = Math.max(0, bal - pp);
      moPrep += pp;
    }
    const dailyInt = bal > 0 ? bal * (activeRate / 100 / 365) : 0;
    accruedMo += dailyInt;
    moInt += dailyInt;

    if (isMonthEnd) {
      bal += accruedMo; accruedMo = 0;
      rows.push({
        ym: curYM, emi: Math.round(moEmi), int: Math.round(moInt),
        prin: Math.round(Math.max(0, moEmi + moPrep - moInt)),
        disb: Math.round(moDisb), prepay: Math.round(moPrep),
        rate: moRate, closing: Math.round(Math.max(0, bal))
      });
      if (bal <= 1 && ds > disb[disb.length - 1].d) break;
      moEmi = 0; moInt = 0; moPrin = 0; moDisb = 0; moPrep = 0;
      const nd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      curYM = ymd(nd).slice(0, 7);
    }
    d.setDate(d.getDate() + 1);
    guard++;
  }
  return rows;
}

function loanSimCalc(ln, lump, extraMo) {
  let baseBal = ln.outstanding, baseMo = 0, baseInt = 0;
  const r = ln.activeRate / 100 / 12, emi = ln.emi;
  if (emi <= baseBal * r) return null;
  while (baseBal > 1 && baseMo < 480) {
    const mi = baseBal * r; baseInt += mi;
    baseBal = Math.max(0, baseBal + mi - emi); baseMo++;
  }
  const actualLump = Math.min(ln.outstanding, Math.max(0, lump || 0));
  const excessLump = Math.max(0, (lump || 0) - ln.outstanding);
  let simBal = Math.max(0, ln.outstanding - actualLump), simMo = 0, simInt = 0;
  const simEmi = emi + (extraMo || 0);
  while (simBal > 1 && simMo < 480) {
    const mi = simBal * r; simInt += mi;
    simBal = Math.max(0, simBal + mi - simEmi); simMo++;
  }
  const end = new Date(TK + "T00:00");
  const baseEnd = ymd(new Date(end.getFullYear(), end.getMonth() + baseMo, ln.emiDay));
  const simEnd = simMo > 0 ? ymd(new Date(end.getFullYear(), end.getMonth() + simMo, ln.emiDay)) : TK;
  return { baseMo, simMo, moSaved: Math.max(0, baseMo - simMo), baseInt, simInt, intSaved: Math.max(0, baseInt - simInt), baseEnd, simEnd, actualLump, excessLump, paidOffNow: simMo === 0 && ln.outstanding > 0 };
}

function renderLoanSimRes(ln) {
  const lump = Math.max(0, parseFloat(dr.lump) || 0);
  const extraMo = Math.max(0, parseFloat(dr.extraMo) || 0);
  const sim = loanSimCalc(ln, lump, extraMo);
  if (!sim) return `<div class="muted-box" style="margin-top:10px;color:var(--bad)">Current EMI is too low to cover monthly interest.</div>`;
  const exactPay = Math.ceil(sim.actualLump);
  const excessBanner = sim.excessLump > 0.5 ? `<div class="muted-box" style="margin-top:10px;background:#fff8eb;border:1px solid rgba(180,83,9,.28);color:#92400e">
    <b>Pay only ${fm(exactPay)}</b> to close this loan — not ${fm(lump)}.<br>
    <span style="font-size:11.5px">Excess ${fm(sim.excessLump)} isn't needed.</span>
    <div style="margin-top:6px"><button type="button" class="btn alt sm" onclick="dr.lump=${exactPay};document.getElementById('simLumpIn').value=${exactPay};updLoanSim()">Use exact ${fm(exactPay)}</button></div>
  </div>` : sim.paidOffNow ? `<div class="muted-box" style="margin-top:10px;background:#f0fdf4;border:1px solid rgba(15,118,110,.25);color:var(--ok)"><b>Loan fully closed today!</b></div>` : "";
  return `${excessBanner}<div class="card" style="margin-top:10px;background:#f5fcfb;border-color:rgba(15,118,110,.25)">
    <div class="row"><span class="kpi-label">Interest Saved</span><b class="num" style="font-size:19px;color:var(--ok)">${fm(sim.intSaved)}</b></div>
    <div class="row" style="margin-top:6px;font-size:12.5px"><span>Tenure Saved</span><b style="color:var(--ok)">${fmtMo(sim.moSaved)} (${sim.baseMo} → ${sim.simMo} mo)</b></div>
    <div class="row" style="margin-top:4px;font-size:12.5px"><span>New Payoff Date</span><b>${sim.paidOffNow ? "Closed today" : fdMY(sim.simEnd)} <span class="sub">(was ${fdMY(sim.baseEnd)})</span></b></div>
    <div class="row" style="margin-top:4px;font-size:12px"><span>Remaining Interest</span><span class="num"><b>${fc(sim.simInt)}</b> <span class="sub">(was ${fc(sim.baseInt)})</span></span></div>
    <div class="row" style="margin-top:4px;font-size:12px"><span>Entire Tenure Int</span><span class="num"><b>${fc((ln.totalIntPaid || 0) + sim.simInt)}</b> <span class="sub">(was ${fc((ln.totalIntPaid || 0) + sim.baseInt)})</span></span></div>
  </div>`;
}
function updLoanSim() {
  const h = S.holds.find(x => x.id == dr.hid);
  const ln = h ? calcLoan(h) : null;
  const el = document.getElementById("simRes");
  if (ln && el) el.innerHTML = renderLoanSimRes(ln);
  document.querySelectorAll(".sim-lump-chip").forEach(b => b.classList.toggle("on", +b.dataset.v === +dr.lump));
  document.querySelectorAll(".sim-extra-chip").forEach(b => b.classList.toggle("on", +b.dataset.v === +dr.extraMo));
}

function openLoanDet(id, sub = "sim") {
  dr = { hid: id, sub, lump: 0, extraMo: 0, filter: "fy", asOf: TK };
  sheet = "loandet"; render();
}

function vLoanDet() {
  const h = S.holds.find(x => x.id == dr.hid);
  if (!h) return sheetWrap("Loan Details", `<div class="sub">Loan not found.</div>`);
  const ln = calcLoan(h);
  if (!ln) return sheetWrap(esc(h.name), `<div class="sub">Add at least one disbursement tranche to unlock simulator, schedule, and FY tax summary.</div>`);

  const tabs = `<div class="seg-lg">
    <button class="${dr.sub === "sim" ? "on" : ""}" onclick="dr.sub='sim';render()">Simulator</button>
    <button class="${dr.sub === "sched" ? "on" : ""}" onclick="dr.sub='sched';render()">Schedule</button>
    <button class="${dr.sub === "tax" ? "on" : ""}" onclick="dr.sub='tax';render()">FY Tax</button>
  </div>`;

  if (dr.sub === "sim") {
    return sheetWrap(esc(h.name), `${tabs}
      <div class="muted-box" style="margin-bottom:10px">
        <div class="row"><span>Outstanding today</span><b class="num">${fm(ln.outstanding)}</b></div>
        <div class="row" style="margin-top:3px"><span>Current EMI · RoI</span><b class="num">${fm(ln.emi)} · ${ln.activeRate}% p.a.</b></div>
        <div class="row" style="margin-top:3px;font-size:11.5px"><span>Paid till today</span><span class="num">Prin <b>${fc(ln.totalPrinPaid)}</b> · Int <b>${fc(ln.totalIntPaid)}</b></span></div>
        <div class="row" style="margin-top:3px;font-size:11.5px"><span>Est. Total Int (full tenure)</span><b class="num">${fm(ln.totalTenureInt)}</b></div>
      </div>
      <label>One-time Lump Sum Prepayment (${esc(S.cur)})</label>
      <input id="simLumpIn" type="number" step="any" inputmode="decimal" placeholder="0" value="${dr.lump || ""}" oninput="dr.lump=this.value;updLoanSim()">
      <div class="chips" style="margin-top:5px">${[50000, 100000, 200000, 500000].map(v => `<button type="button" class="chip-btn sim-lump-chip ${+dr.lump === v ? "on" : ""}" data-v="${v}" onclick="dr.lump=${v};document.getElementById('simLumpIn').value=${v};updLoanSim()">${fc(v)}</button>`).join("")}</div>
      <label>Extra Monthly EMI (${esc(S.cur)}/month)</label>
      <input id="simExtraIn" type="number" step="any" inputmode="decimal" placeholder="0" value="${dr.extraMo || ""}" oninput="dr.extraMo=this.value;updLoanSim()">
      <div class="chips" style="margin-top:5px">${[2000, 5000, 10000, 20000].map(v => `<button type="button" class="chip-btn sim-extra-chip ${+dr.extraMo === v ? "on" : ""}" data-v="${v}" onclick="dr.extraMo=${v};document.getElementById('simExtraIn').value=${v};updLoanSim()">+${fc(v)}</button>`).join("")}</div>
      <div id="simRes">${renderLoanSimRes(ln)}</div>
      <button type="button" class="btn alt" style="margin-top:12px" onclick="openHold(${h.id})">Edit Loan / Log Actual Prepayment</button>`);
  }

  if (dr.sub === "sched") {
    const all = calcLoanSchedule(h);
    const curY = new Date(TK + "T00:00").getFullYear();
    const curM = new Date(TK + "T00:00").getMonth() + 1;
    const fyStartY = curM >= 4 ? curY : curY - 1;
    const fyStart = `${fyStartY}-04`, fyEnd = `${fyStartY + 1}-03`;
    const curYM = TK.slice(0, 7);
    const next12End = ymd(new Date(curY, curM + 11, 1)).slice(0, 7);
    const rows = dr.filter === "fy" ? all.filter(r => r.ym >= fyStart && r.ym <= fyEnd)
      : dr.filter === "12m" ? all.filter(r => r.ym >= curYM && r.ym <= next12End)
      : all;
    const totInt = rows.reduce((s, r) => s + (+r.int || 0), 0);
    const totPrin = rows.reduce((s, r) => s + (+r.prin || 0), 0);
    const endClosing = rows.length ? (+rows[rows.length - 1].closing || 0) : 0;
    const totLbl = dr.filter === "fy" ? "FY Total" : dr.filter === "12m" ? "12M Total" : "Total";
    return sheetWrap(esc(h.name), `${tabs}
      <div class="chips" style="margin-bottom:8px">
        <button type="button" class="chip-btn ${dr.filter === "fy" ? "on" : ""}" onclick="dr.filter='fy';render()">This FY</button>
        <button type="button" class="chip-btn ${dr.filter === "12m" ? "on" : ""}" onclick="dr.filter='12m';render()">Next 12M</button>
        <button type="button" class="chip-btn ${dr.filter === "all" ? "on" : ""}" onclick="dr.filter='all';render()">All (${all.length} mo)</button>
      </div>
      <div style="overflow-x:auto;max-height:52vh;border:1px solid var(--line);border-radius:12px">
        <table style="width:100%;border-collapse:collapse;font-size:10px;text-align:right">
          <thead style="position:sticky;top:0;background:var(--surface-2);z-index:1">
            <tr>
              <th style="text-align:left;padding:6px 6px">Month</th>
              <th style="padding:6px 4px">RoI</th>
              <th style="padding:6px 4px">Int</th>
              <th style="padding:6px 4px">Prin</th>
              <th style="padding:6px 6px">Closing</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `<tr style="border-top:1px solid var(--line);${r.ym === curYM ? "background:#f0f7ff;font-weight:700" : ""}">
              <td style="text-align:left;padding:6px 6px;white-space:nowrap">${monthLbl(r.ym).slice(0, 3) + " " + r.ym.slice(2, 4)}</td>
              <td style="padding:6px 4px;white-space:nowrap" class="num">${r.rate}%</td>
              <td style="padding:6px 4px;white-space:nowrap" class="num">${fm(r.int)}</td>
              <td style="padding:6px 4px;white-space:nowrap" class="num">${fm(r.prin)}</td>
              <td style="padding:6px 6px;white-space:nowrap" class="num">${fm(r.closing)}</td>
            </tr>`).join("")}
          </tbody>
          ${rows.length ? `<tfoot style="position:sticky;bottom:0;background:var(--surface-2);border-top:1.5px solid var(--line);font-weight:700;z-index:1">
            <tr>
              <td colspan="2" style="text-align:left;padding:7px 6px;white-space:nowrap">${totLbl}</td>
              <td style="padding:7px 4px;white-space:nowrap" class="num">${fm(totInt)}</td>
              <td style="padding:7px 4px;white-space:nowrap" class="num">${fm(totPrin)}</td>
              <td style="padding:7px 6px;white-space:nowrap" class="num">${fm(endClosing)}</td>
            </tr>
          </tfoot>` : ""}
        </table>
      </div>`);
  }

  // FY Tax & As-Of Date Balance Picker
  const all = calcLoanSchedule(h);
  const fyMap = {};
  all.forEach(r => {
    const [yy, mm] = r.ym.split("-").map(Number);
    const fyY = mm >= 4 ? yy : yy - 1;
    const lbl = `FY ${fyY}-${String(fyY + 1).slice(-2)}`;
    if (!fyMap[lbl]) fyMap[lbl] = { lbl, int: 0, prin: 0, prepay: 0 };
    fyMap[lbl].int += r.int;
    fyMap[lbl].prin += r.prin;
    fyMap[lbl].prepay += r.prepay;
  });
  const curY = new Date(TK + "T00:00").getFullYear();
  const curM = new Date(TK + "T00:00").getMonth() + 1;
  const curFYStart = curM >= 4 ? curY : curY - 1;
  const fyList = Object.values(fyMap).filter(x => {
    const y = parseInt(x.lbl.slice(3, 7), 10);
    return y <= curFYStart + 1;
  }).reverse().slice(0, 5);
  const asOfLn = calcLoan(h, dr.asOf || TK);

  return sheetWrap(esc(h.name), `${tabs}
    <div class="card" style="margin-bottom:10px">
      <label style="margin-top:0">Check Balance on Any Date (As-Of)</label>
      <div class="ledger-row" style="margin-top:4px">
        <div class="date-wrap"><input type="date" value="${esc(dr.asOf || TK)}" onchange="dr.asOf=this.value;render()"></div>
        <button type="button" class="btn alt sm" onclick="dr.asOf='${curY}-12-31';render()">31 Dec</button>
        <button type="button" class="btn alt sm" onclick="dr.asOf='${curFYStart + 1}-03-31';render()">31 Mar</button>
      </div>
      ${asOfLn ? `<div class="muted-box" style="margin-top:8px">
        <div class="row"><span>Balance on <b>${fd(dr.asOf || TK)}</b></span><b class="num" style="font-size:15px">${fm(asOfLn.outstanding)}</b></div>
        <div class="sub" style="margin-top:2px">Principal: ${fm(asOfLn.principalBal)} · Unposted int: ${fm(asOfLn.unpostedInt)} · RoI: ${asOfLn.activeRate}%</div>
      </div>` : ""}
    </div>
    <div class="card" style="margin-bottom:10px">
      <div class="kpi-label" style="margin-bottom:6px">Lifetime &amp; Full Tenure Summary</div>
      <div class="row" style="font-size:12.5px"><span>Principal paid till today</span><b class="num" style="color:var(--ok)">${fm(ln.totalPrinPaid)}</b></div>
      <div class="row" style="margin-top:4px;font-size:12.5px"><span>Interest paid till today</span><b class="num">${fm(ln.totalIntPaid)}</b></div>
      <div class="row" style="margin-top:4px;font-size:12.5px"><span>Projected remaining interest</span><b class="num">${fm(ln.remInt)}</b></div>
      <div class="row" style="margin-top:6px;padding-top:6px;border-top:1px solid var(--line);font-size:13px"><b>Total Interest (Entire Tenure)</b><b class="num" style="color:var(--bad)">${fm(ln.totalTenureInt)}</b></div>
    </div>
    <div class="sec-h" style="margin-top:4px"><h2>FY Tax Summary (Sec 24b &amp; 80C)</h2></div>
    <div class="card">
      ${fyList.map(x => `<div class="li" style="cursor:default">
        <div class="li-m"><b>${x.lbl}</b><div class="sub">${x.prepay > 0 ? "Includes " + fc(x.prepay) + " prepaid" : "Regular EMIs"}</div></div>
        <div class="li-r" style="font-size:11.5px">
          <div class="num">Int (24b): <b>${fc(x.int)}</b></div>
          <div class="num" style="color:var(--ok)">Prin (80C): <b>${fc(x.prin)}</b></div>
        </div>
      </div>`).join("")}
    </div>`);
}

// ---------- Family Consolidated Stocks / ETFs / MFs ----------
const fmtQty = q => {
  const n = +q || 0;
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000);
};
const fmP = p => {
  const n = +p || 0;
  if (!isFinite(n) || n <= 0) return "—";
  return S.cur + n.toLocaleString("en-IN", { minimumFractionDigits: n < 100 ? 2 : 0, maximumFractionDigits: 2 });
};
const escAttr = s => String(s || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'");
function holdUnitMetrics(h) {
  const qty = +h.units || 0;
  const curVal = cur(h);
  const cost = +h.cost || 0;
  let ltp = 0;
  if ((h.type === "stock" || h.type === "goldetf") && h.ticker && STOCKS[h.ticker.toUpperCase()]) {
    ltp = +STOCKS[h.ticker.toUpperCase()].price || 0;
  } else if (h.type === "mf" && h.mfCode && MFNAVS[h.mfCode]) {
    ltp = +MFNAVS[h.mfCode].nav || 0;
  } else if (qty > 0 && curVal > 0) {
    ltp = curVal / qty;
  }
  const avgBuy = qty > 0 && cost > 0 ? cost / qty : 0;
  const pnl = cost > 0 ? curVal - cost : 0;
  const pnlPct = cost > 0 ? pnl / cost * 100 : 0;
  const unitLbl = h.type === "stock" ? "sh" : "u";
  return { qty, curVal, cost, ltp, avgBuy, pnl, pnlPct, unitLbl };
}
function famGroupKey(h) {
  if (h.type === "stock" || h.type === "goldetf") {
    const code = (h.ticker || "").trim().toUpperCase();
    return h.type + "|" + (code || (h.name || "").trim().toLowerCase());
  }
  if (h.type === "mf") {
    const code = (h.mfCode || "").trim();
    return "mf|" + (code || (h.name || "").trim().toLowerCase());
  }
  return null;
}
function buildFamGroups(filterFn) {
  const map = {};
  S.holds.forEach(h => {
    const key = famGroupKey(h);
    if (!key) return;
    if (filterFn && !filterFn(h)) return;
    const m = holdUnitMetrics(h);
    if (!map[key]) {
      map[key] = {
        key, type: h.type, name: h.name,
        ticker: (h.ticker || "").trim().toUpperCase(),
        mfCode: (h.mfCode || "").trim(),
        unitLbl: m.unitLbl, qty: 0, cost: 0, curVal: 0, ltp: 0, items: []
      };
    }
    const g = map[key];
    g.qty += m.qty;
    g.cost += m.cost;
    g.curVal += m.curVal;
    if (m.ltp > 0) g.ltp = m.ltp;
    g.items.push(h);
  });
  return Object.values(map).map(g => {
    if (!g.ltp && g.qty > 0 && g.curVal > 0) g.ltp = g.curVal / g.qty;
    g.avgBuy = g.qty > 0 && g.cost > 0 ? g.cost / g.qty : 0;
    g.pnl = g.cost > 0 ? g.curVal - g.cost : 0;
    g.pnlPct = g.cost > 0 ? g.pnl / g.cost * 100 : 0;
    return g;
  });
}
function openFamHold(key) {
  dr = { famKey: key };
  sheet = "famhold"; render();
}
function vFamHold() {
  const g = buildFamGroups().find(x => x.key === dr.famKey);
  if (!g) return sheetWrap("Holding Breakdown", `<div class="sub">No holdings found.</div>`);
  const barColors = ["#2d9f89", "#4f8df7", "#f59e0b", "#a855f7", "#ef4444", "#06b6d4"];
  const fmtN = p => p > 0 ? Math.round(p).toLocaleString("en-IN") : "—";
  const memMap = {};
  g.items.forEach(h => {
    const mid = accMem(h.acc) || 0;
    const mem = S.mems.find(x => x.id == mid) || { id: mid, name: "Member", icon: "🙂" };
    const m = holdUnitMetrics(h);
    if (!memMap[mid]) memMap[mid] = { mem, qty: 0, cost: 0, curVal: 0 };
    memMap[mid].qty += m.qty; memMap[mid].cost += m.cost; memMap[mid].curVal += m.curVal;
  });
  const memList = Object.values(memMap).sort((a, b) => (b.qty - a.qty) || (b.curVal - a.curVal));
  const denom = g.qty > 0 ? g.qty : (g.curVal || 1);
  const rows = g.items.slice().sort((a, b) => ((+b.units || 0) - (+a.units || 0)) || (cur(b) - cur(a))).map(h => {
    const acc = S.accs.find(a => a.id == h.acc);
    const mem = acc ? S.mems.find(x => x.id == acc.mem) : null;
    const m = holdUnitMetrics(h);
    const pct = g.qty > 0 ? (m.qty / g.qty * 100) : (g.curVal > 0 ? m.curVal / g.curVal * 100 : 0);
    return `<tr style="border-top:1px solid var(--line);cursor:pointer" onclick="openHold(${h.id})">
      <td style="text-align:left;padding:7px 6px"><b style="font-size:11.5px">${esc(mem ? mem.name : "Member")}</b><div style="font-size:9.5px;color:var(--muted)">${esc(acc ? acc.name : "—")}</div></td>
      <td style="padding:7px 4px" class="num"><b>${fmtQty(m.qty)}</b><div style="font-size:9.5px;color:var(--muted)">${pct.toFixed(0)}%</div></td>
      <td style="padding:7px 4px" class="num"><div>${fmtN(m.avgBuy)}</div><div style="font-size:9.5px;color:var(--muted)">${fmtN(m.ltp)}</div></td>
      <td style="padding:7px 4px" class="num"><div>${fc(m.curVal)}</div><div style="font-size:9.5px;color:var(--muted)">${fc(m.cost)}</div></td>
      <td style="padding:7px 6px" class="num">${m.cost > 0 ? `<b style="color:${m.pnlPct >= 0 ? "var(--ok)" : "var(--bad)"}">${pc(m.pnlPct)}</b>` : "—"}</td>
    </tr>`;
  }).join("");

  return sheetWrap(esc(g.name), `
    <div class="card" style="padding:10px 12px;background:#f7faff;border-color:rgba(79,141,247,.2)">
      <div class="row" style="align-items:baseline">
        <span class="sub" style="font-size:11px">Total <b>${fmtQty(g.qty)} ${g.unitLbl}</b>${g.ticker ? " · " + esc(g.ticker) : ""}</span>
        <b class="num" style="font-size:15px">${fc(g.curVal)} ${g.cost > 0 ? `<span style="font-size:11px;color:${g.pnlPct >= 0 ? "var(--ok)" : "var(--bad)"}">${pc(g.pnlPct)}</span>` : ""}</b>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:8px;text-align:center;font-size:10.5px">
        <div class="muted-box" style="padding:5px 4px"><div class="sub" style="font-size:9px">LTP</div><b class="num">${fmtN(g.ltp)}</b></div>
        <div class="muted-box" style="padding:5px 4px"><div class="sub" style="font-size:9px">Avg</div><b class="num">${fmtN(g.avgBuy)}</b></div>
        <div class="muted-box" style="padding:5px 4px"><div class="sub" style="font-size:9px">Inv</div><b class="num">${fc(g.cost)}</b></div>
        <div class="muted-box" style="padding:5px 4px"><div class="sub" style="font-size:9px">P&amp;L</div><b class="num" style="color:${g.pnl >= 0 ? "var(--ok)" : "var(--bad)"}">${g.cost > 0 ? (g.pnl >= 0 ? "+" : "") + fc(g.pnl) : "—"}</b></div>
      </div>
      ${(() => { const pf = groupPerfStats(g); if (!pf || (pf.xirr === null && pf.cagr === null)) return ""; return `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin-top:4px;text-align:center;font-size:10.5px"><div class="muted-box" style="padding:4px"><div class="sub" style="font-size:9px">XIRR</div><b class="num" style="color:${(pf.xirr||0)>=0?"var(--ok)":"var(--bad)"}">${pf.xirr !== null ? pc(pf.xirr) : "—"}</b></div><div class="muted-box" style="padding:4px"><div class="sub" style="font-size:9px">CAGR (${pf.yrs.toFixed(1)}y)</div><b class="num" style="color:${(pf.cagr||0)>=0?"var(--ok)":"var(--bad)"}">${pf.cagr !== null ? pc(pf.cagr) : "—"}</b></div></div>`; })()}
      <div style="display:flex;height:6px;border-radius:999px;overflow:hidden;margin-top:8px;background:var(--surface-2)">
        ${memList.map((mm, i) => `<div style="width:${Math.max(2, (g.qty > 0 ? mm.qty : mm.curVal) / denom * 100)}%;background:${barColors[i % barColors.length]}"></div>`).join("")}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;font-size:10px;color:var(--muted)">
        ${memList.map((mm, i) => {
          const pct = (g.qty > 0 ? mm.qty : mm.curVal) / denom * 100;
          return `<span style="display:inline-flex;align-items:center;gap:3px"><i style="width:7px;height:7px;border-radius:50%;background:${barColors[i % barColors.length]};display:inline-block"></i>${esc(mm.mem.name)} <b>${fmtQty(mm.qty)}</b> (${pct.toFixed(0)}%)</span>`;
        }).join("")}
      </div>
    </div>
    <div style="margin-top:10px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface)">
      <table style="width:100%;border-collapse:collapse;font-size:11px;text-align:right">
        <thead style="background:var(--surface-2);color:var(--muted);font-size:9.5px">
          <tr>
            <th style="text-align:left;padding:6px">Member / Acct</th>
            <th style="padding:6px 4px">Qty (%)</th>
            <th style="padding:6px 4px">Avg/LTP</th>
            <th style="padding:6px 4px">Cur/Inv</th>
            <th style="padding:6px">P&amp;L</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="sub" style="margin-top:6px;font-size:10px;text-align:center">Tap any row to edit that holding</div>`);
}


// ---------- Tradebook CSV Importer, FIFO Lots, T+2/T+1 Dividends & XIRR/CAGR ----------
function parseCSVLine(line) {
  const out = []; let cur = "", inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ',') { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function normDateISO(s) {
  s = String(s || "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
  if (m) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  return "";
}

function parseZerodhaTradeCSV(text, fileName) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  let hdrIdx = -1, headers = [];
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    const cols = parseCSVLine(lines[i]).map(c => c.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    if (cols.includes("symbol") && (cols.includes("trade_date") || cols.includes("tradedate")) && cols.includes("quantity")) {
      hdrIdx = i; headers = cols; break;
    }
  }
  if (hdrIdx === -1) return { error: "Could not find Zerodha tradebook headers (symbol, trade_date, quantity, price)." };
  const idx = (...names) => names.map(n => headers.indexOf(n)).find(i => i >= 0) ?? -1;
  const iSym = idx("symbol"), iDate = idx("trade_date", "tradedate"), iEx = idx("exchange"),
        iType = idx("trade_type", "tradetype", "type"), iQty = idx("quantity", "qty"),
        iPrice = idx("price", "trade_price"), iIsin = idx("isin"), iTid = idx("trade_id", "tradeid"),
        iSeg = idx("segment");
  const rows = [];
  for (let i = hdrIdx + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const sym = String(cols[iSym] || "").trim().toUpperCase().replace(/-EQ$|-BE$/i, "");
    const d = normDateISO(cols[iDate]);
    const qty = parseFloat(String(cols[iQty] || "").replace(/[^0-9.\-]/g, "")) || 0;
    const price = parseFloat(String(cols[iPrice] || "").replace(/[^0-9.\-]/g, "")) || 0;
    const side = String(cols[iType] || "buy").trim().toLowerCase();
    const ex = String(iEx >= 0 ? cols[iEx] : "NSE").trim().toUpperCase() || "NSE";
    const seg = String(iSeg >= 0 ? cols[iSeg] : "EQ").trim().toUpperCase();
    if (!sym || !d || qty <= 0 || (side !== "buy" && side !== "sell")) continue;
    if (seg && seg !== "EQ") continue;
    rows.push({
      d, exchange: ex === "BSE" ? "BSE" : "NSE",
      symbol: sym, ticker: (ex === "BSE" ? "BSE:" : "NSE:") + sym,
      side, qty, price,
      isin: iIsin >= 0 ? String(cols[iIsin] || "").trim().toUpperCase() : "",
      tradeId: iTid >= 0 ? String(cols[iTid] || "").trim() : ""
    });
  }
  const fnMatch = String(fileName || "").toUpperCase().match(/TRADEBOOK[_-]([A-Z0-9]{4,10})[_-]/);
  const detectedCode = fnMatch ? fnMatch[1] : "";
  return { rows, detectedCode };
}

function fifoLotsForTicker(trades) {
  const sorted = trades.slice().sort((a, b) => a.d !== b.d ? (a.d < b.d ? -1 : 1) : (a.side === "buy" ? -1 : 1));
  const lots = [];
  sorted.forEach(tr => {
    const q = +tr.qty || 0, p = +tr.price || 0;
    if (tr.side === "buy" && q > 0) {
      lots.push({ d: tr.d, qty: q, price: p });
    } else if (tr.side === "sell" && q > 0) {
      let rem = q;
      while (rem > 1e-8 && lots.length) {
        if (lots[0].qty <= rem + 1e-8) { rem -= lots[0].qty; lots.shift(); }
        else { lots[0].qty -= rem; rem = 0; }
      }
    }
  });
  const totalQty = lots.reduce((s, l) => s + l.qty, 0);
  const totalCost = lots.reduce((s, l) => s + l.qty * l.price, 0);
  return { lots, totalQty, totalCost };
}

function eligibleQtyOnExDate(accId, ticker, exDate) {
  const tUp = String(ticker || "").trim().toUpperCase();
  const prior = (S.trades || []).filter(tr => tr.acc == accId && baseTicker(tr.ticker) === baseTicker(tUp) && tr.d && tr.d < exDate);
  return Math.max(0, Math.round(fifoLotsForTicker(prior).totalQty * 10000) / 10000);
}

function rebuildHoldingsFromTrades(accId) {
  const accTrades = (S.trades || []).filter(tr => tr.acc == accId);
  // Group by base symbol (exchange-agnostic) so NSE buy + BSE sell net to zero!
  const byKey = {};
  accTrades.forEach(tr => {
    const bt = baseTicker(tr.symbol || tr.ticker);
    if (!bt) return;
    (byKey[bt] = byKey[bt] || []).push(tr);
  });
  let created = 0, updated = 0, removed = 0;
  Object.keys(byKey).forEach(bt => {
    const list = byKey[bt];
    const { totalQty, totalCost } = fifoLotsForTicker(list);
    // Prefer latest buy exchange/ticker if open, else first row
    const openRef = list.slice().reverse().find(tr => tr.side === "buy") || list[0];
    const tk = (openRef.ticker || ("NSE:" + bt)).toUpperCase();
    const sym = openRef.symbol || bt;
    const isGoldETF = /GOLDBEES|GOLDCASE|SETFGOLD|AXISGOLD|HDFCGOLD|ICICIGOLD|NIPPON.*GOLD|KOTAKGOLD|SBIGOLD/i.test(sym);
    const matching = S.holds.filter(h => h.acc == accId && (h.type === "stock" || h.type === "goldetf") && baseTicker(h.ticker || h.name) === bt);
    const ex = matching[0];
    // Remove any duplicate holding rows for the same base symbol in the same account
    if (matching.length > 1) {
      const dropIds = new Set(matching.slice(1).map(h => h.id));
      S.holds = S.holds.filter(h => !dropIds.has(h.id));
      removed += dropIds.size;
    }
    if (totalQty > 0.0001) {
      if (ex) {
        ex.units = Math.round(totalQty * 10000) / 10000;
        ex.cost = Math.round(totalCost * 100) / 100;
        if (!ex.ticker) ex.ticker = tk;
        updated++;
      } else {
        S.holds.push({
          id: uid(), acc: accId, type: isGoldETF ? "goldetf" : "stock",
          name: sym, ticker: tk,
          units: Math.round(totalQty * 10000) / 10000,
          cost: Math.round(totalCost * 100) / 100
        });
        created++;
      }
    } else if (ex) {
      // Fully sold across NSE/BSE — remove ghost holding (trades remain for past dividends & history)
      S.holds = S.holds.filter(h => h.id !== ex.id);
      removed++;
    }
  });
  return { created, updated, removed };
}

function calcXIRR(flows) {
  if (!Array.isArray(flows) || flows.length < 2) return null;
  const hasNeg = flows.some(f => f.amt < 0), hasPos = flows.some(f => f.amt > 0);
  if (!hasNeg || !hasPos) return null;
  const t0 = new Date(flows[0].d + "T00:00").getTime();
  const data = flows.map(f => ({ a: f.amt, t: (new Date(f.d + "T00:00").getTime() - t0) / (365 * 86400000) }));
  const npv = r => data.reduce((s, x) => s + x.a / Math.pow(1 + r, x.t), 0);
  const dnpv = r => data.reduce((s, x) => s - x.t * x.a / Math.pow(1 + r, x.t + 1), 0);
  let r = 0.12;
  for (let i = 0; i < 60; i++) {
    const f = npv(r), df = dnpv(r);
    if (!isFinite(f) || !isFinite(df) || Math.abs(df) < 1e-10) break;
    const nr = r - f / df;
    if (nr <= -0.99 || nr > 100) break;
    if (Math.abs(nr - r) < 1e-6) return nr * 100;
    r = nr;
  }
  let lo = -0.95, hi = 10.0, flo = npv(lo), fhi = npv(hi);
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2, fm = npv(mid);
    if (Math.abs(fm) < 1e-4 || (hi - lo) < 1e-6) return mid * 100;
    if (flo * fm <= 0) { hi = mid; fhi = fm; } else { lo = mid; flo = fm; }
  }
  return null;
}

const baseTicker = t => String(t || "").trim().toUpperCase().replace(/^(NSE|BSE|BOM):/i, "");

function inlineRetChips(pf, absPct, hasCost, curVal) {
  if (hasCost && curVal !== undefined && !(curVal > 0)) {
    return '<div style="margin-top:2px;font-size:10px;color:var(--warn);font-weight:600">No live NAV · tap to add AMFI code</div>';
  }
  const parts = [];
  if (hasCost) parts.push('<span style="color:' + (absPct >= 0 ? "var(--ok)" : "var(--bad)") + '">Abs ' + pc(absPct) + '</span>');
  if (pf && pf.xirr !== null && isFinite(pf.xirr)) parts.push('<span style="color:' + (pf.xirr >= 0 ? "var(--ok)" : "var(--bad)") + '">XIRR ' + pc(pf.xirr) + '</span>');
  if (pf && pf.cagr !== null && isFinite(pf.cagr)) parts.push('<span style="color:' + (pf.cagr >= 0 ? "var(--ok)" : "var(--bad)") + '">CAGR ' + pc(pf.cagr) + '</span>');
  return parts.length ? '<div class="num" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:2px;font-size:10px;font-weight:700">' + parts.join('<span style="color:var(--line)">·</span>') + '</div>' : "";
}

let SPLITS = {};
try { const _sp = localStorage.getItem("nw_splits"); if (_sp) SPLITS = JSON.parse(_sp) || {}; } catch (e) {}

function syncSplits(tickers) {
  if (!GS) return;
  const list = tickers && tickers.length
    ? [...new Set(tickers.map(t => String(t || "").trim().toUpperCase()).filter(Boolean))]
    : [...new Set((S.holds || []).filter(h => (h.type === "stock" || h.type === "goldetf") && h.ticker).map(h => h.ticker.toUpperCase()))];
  if (!list.length) return;
  srv("fetchSplits", list).then(res => {
    if (!res || typeof res !== "object") return;
    Object.keys(res).forEach(k => {
      const bt = baseTicker(k);
      if (Array.isArray(res[k]) && res[k].length) {
        SPLITS[k.toUpperCase()] = res[k];
        if (bt) SPLITS[bt] = res[k];
      }
    });
    try { localStorage.setItem("nw_splits", JSON.stringify(SPLITS)); } catch (e) {}
    render();
  }).catch(() => {});
}

function splitsForHolding(ticker, accId) {
  const tk = String(ticker || "").trim().toUpperCase();
  const bt = baseTicker(tk);
  if (!bt) return [];
  const evs = SPLITS[tk] || SPLITS[bt] || [];
  if (!evs.length) return [];
  const trs = (S.trades || []).filter(tr => (accId == null || tr.acc == accId) && baseTicker(tr.symbol || tr.ticker) === bt && tr.d);
  if (!trs.length) return [];
  let minD = trs[0].d, maxD = trs[0].d;
  trs.forEach(tr => { if (tr.d < minD) minD = tr.d; if (tr.d > maxD) maxD = tr.d; });
  return evs.filter(ev => ev && ev.d && ev.d >= minD && ev.d <= maxD);
}

function holdingTradesList(h) {
  if (!h || !h.id) return [];
  if (h.type === "mf") {
    return (S.mfTrades || []).filter(tr => tr.acc == h.acc && ((h.mfCode && tr.mfCode && tr.mfCode === h.mfCode) || normFundName(tr.fundName) === normFundName(h.name)))
      .slice().sort((a, b) => a.d < b.d ? 1 : (a.d > b.d ? -1 : 0));
  }
  const bt = baseTicker(h.ticker || h.name);
  return (S.trades || []).filter(tr => tr.acc == h.acc && bt && baseTicker(tr.symbol || tr.ticker) === bt)
    .slice().sort((a, b) => a.d < b.d ? 1 : (a.d > b.d ? -1 : 0));
}

function startEditHoldTrade(tid, isMf) {
  if (tid === "new") {
    dr.editTrade = { id: null, isMf: !!isMf, d: TK, side: "buy", qty: "", price: "", note: "" };
  } else {
    const arr = isMf ? (S.mfTrades || []) : (S.trades || []);
    const tr = arr.find(x => x.id == tid);
    if (!tr) return;
    dr.editTrade = {
      id: tr.id, isMf: !!isMf, d: tr.d || TK, side: tr.side || "buy",
      qty: isMf ? (tr.units || "") : (tr.qty || ""),
      price: isMf ? (tr.nav || "") : (tr.price || ""),
      note: tr.tradeId || ""
    };
  }
  render();
}

function syncDrFromHold() {
  if (!dr.id) return;
  const fresh = S.holds.find(x => x.id == dr.id);
  if (fresh) { dr.units = fresh.units; dr.cost = fresh.cost; }
}

function saveHoldTrade() {
  const et = dr.editTrade;
  if (!et || !dr.id) return;
  const d = String(et.d || "").trim();
  const side = et.side === "sell" ? "sell" : "buy";
  const qty = parseFloat(et.qty) || 0;
  const price = parseFloat(et.price);
  if (!d || qty <= 0 || isNaN(price) || price < 0) { toast("Enter valid date, qty > 0, and price >= 0"); return; }
  const acc = S.accs.find(a => a.id == dr.acc);
  if (et.isMf) {
    if (!Array.isArray(S.mfTrades)) S.mfTrades = [];
    const amt = Math.round(qty * price * 100) / 100;
    if (et.id) {
      const tr = S.mfTrades.find(x => x.id == et.id);
      if (tr) { tr.d = d; tr.side = side; tr.units = qty; tr.nav = price; tr.amt = amt; if (et.note !== undefined) tr.tradeId = et.note; }
    } else {
      S.mfTrades.push({
        id: uid(), acc: dr.acc, mem: acc ? acc.mem : dm(), tradeCode: acc ? (acc.tradeCode || "") : "",
        d, fundName: dr.name, mfCode: dr.mfCode || "", isin: "", side, units: qty, nav: price, amt, tradeId: et.note || "MANUAL"
      });
    }
    rebuildMFHoldingsFromTrades(dr.acc);
  } else {
    if (!Array.isArray(S.trades)) S.trades = [];
    const tk = String(dr.ticker || ("NSE:" + baseTicker(dr.name))).trim().toUpperCase();
    const sym = baseTicker(tk);
    const ex = tk.startsWith("BSE:") || tk.startsWith("BOM:") ? "BSE" : "NSE";
    if (et.id) {
      const tr = S.trades.find(x => x.id == et.id);
      if (tr) { tr.d = d; tr.side = side; tr.qty = qty; tr.price = price; if (et.note !== undefined) tr.tradeId = et.note; }
    } else {
      S.trades.push({
        id: uid(), acc: dr.acc, mem: acc ? acc.mem : dm(), tradeCode: acc ? (acc.tradeCode || "") : "",
        d, exchange: ex, symbol: sym, ticker: tk, side, qty, price, isin: "", tradeId: et.note || "MANUAL"
      });
    }
    rebuildHoldingsFromTrades(dr.acc);
  }
  dr.editTrade = null;
  syncDrFromHold();
  save(); toast("Trade saved · FIFO rebuilt"); render();
}

function delHoldTrade(tid, isMf) {
  if (!confirm("Delete this trade row and rebuild FIFO?")) return;
  if (isMf) {
    S.mfTrades = (S.mfTrades || []).filter(x => x.id != tid);
    rebuildMFHoldingsFromTrades(dr.acc);
  } else {
    S.trades = (S.trades || []).filter(x => x.id != tid);
    rebuildHoldingsFromTrades(dr.acc);
  }
  syncDrFromHold();
  save(); toast("Trade deleted · FIFO rebuilt"); render();
}

function renderHoldTradeHistory(h) {
  if (!h || !h.id || (h.type !== "stock" && h.type !== "goldetf" && h.type !== "mf")) return "";
  const isMf = h.type === "mf";
  const list = holdingTradesList(h);
  const et = dr.editTrade;
  const formHtml = et ? `<div class="muted-box" style="margin:8px 0;padding:8px;background:#f8fafc;border:1px solid var(--line)">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <div><label style="margin:0 0 2px;font-size:10px">Date</label><input type="date" style="margin:0;padding:5px;font-size:12px" value="${esc(et.d)}" oninput="dr.editTrade.d=this.value"></div>
      <div><label style="margin:0 0 2px;font-size:10px">Type</label><select style="margin:0;padding:5px;font-size:12px" onchange="dr.editTrade.side=this.value"><option value="buy" ${et.side==="buy"?"selected":""}>BUY</option><option value="sell" ${et.side==="sell"?"selected":""}>SELL</option></select></div>
      <div><label style="margin:0 0 2px;font-size:10px">${isMf?"Units":"Qty"}</label><input type="number" step="any" inputmode="decimal" style="margin:0;padding:5px;font-size:12px" value="${esc(et.qty)}" oninput="dr.editTrade.qty=this.value"></div>
      <div><label style="margin:0 0 2px;font-size:10px">${isMf?"NAV":"Price"} (0 = bonus/split)</label><input type="number" step="any" inputmode="decimal" style="margin:0;padding:5px;font-size:12px" value="${esc(et.price)}" oninput="dr.editTrade.price=this.value"></div>
    </div>
    <div style="margin-top:6px"><label style="margin:0 0 2px;font-size:10px">Tag / Trade ID (optional: IPO, BONUS, SPLIT)</label><input type="text" style="margin:0;padding:5px;font-size:12px" value="${esc(et.note)}" oninput="dr.editTrade.note=this.value"></div>
    <div style="display:flex;gap:6px;margin-top:8px">
      <button type="button" class="btn" style="padding:6px;font-size:12px;margin:0" onclick="saveHoldTrade()">Save trade</button>
      <button type="button" class="btn alt" style="padding:6px;font-size:12px;margin:0" onclick="dr.editTrade=null;render()">Cancel</button>
    </div>
  </div>` : "";
  const rowsHtml = list.length ? list.map(tr => {
    const q = isMf ? (+tr.units || 0) : (+tr.qty || 0);
    const p = isMf ? (+tr.nav || 0) : (+tr.price || 0);
    const val = isMf ? (+tr.amt || q * p) : (q * p);
    const isBuy = tr.side !== "sell";
    const tag = tr.tradeId && /^IPO$|^BONUS$|^SPLIT$|^MANUAL$|^CAS/i.test(String(tr.tradeId)) ? ` <span style="font-size:9px;color:var(--muted)">${esc(String(tr.tradeId).slice(0,8))}</span>` : "";
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 0;border-top:1px solid var(--line);font-size:11px">
      <div style="min-width:0">
        <div><span class="num" style="color:var(--muted)">${esc(tr.d)}</span> <b style="font-size:10px;color:${isBuy?"var(--ok)":"var(--bad)"}">${isBuy?"BUY":"SELL"}</b>${tag}</div>
        <div class="num" style="font-weight:600">${fmtQty(q)} @ ${fmt2(p)} <span style="color:var(--muted);font-weight:400">· ${S.cur}${fmt2(val)}</span></div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0">
        <button type="button" style="background:none;border:1px solid var(--line);border-radius:6px;padding:2px 7px;font-size:10.5px;cursor:pointer;color:var(--ink)" onclick="startEditHoldTrade('${tr.id}',${isMf})">Edit</button>
        <button type="button" style="background:none;border:none;color:var(--bad);font-size:14px;font-weight:700;cursor:pointer;padding:0 4px" onclick="delHoldTrade('${tr.id}',${isMf})">×</button>
      </div>
    </div>`;
  }).join("") : `<div class="sub" style="padding:8px 0">No imported trades yet. Tap <b>+ Add</b> to log a buy, IPO, bonus, or split.</div>`;

  return `<div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
      <b style="font-size:12.5px">Buy / Sell History (${list.length})</b>
      <button type="button" class="chip-btn" style="padding:3px 9px;font-size:11px" onclick="startEditHoldTrade('new',${isMf})">+ Add</button>
    </div>
    ${formHtml}
    <div style="max-height:280px;overflow-y:auto">${rowsHtml}</div>
  </div>`;
}

const fmt2 = n => (+n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function kiteRowHTML(o) {
  const hasCost = o.cost > 0;
  const noNav = hasCost && !(o.curVal > 0);
  const pnl = hasCost && o.curVal > 0 ? (o.curVal - o.cost) : 0;
  const absPct = hasCost && o.curVal > 0 ? (pnl / o.cost * 100) : 0;
  const topRight = noNav
    ? '<span style="font-size:10.5px;font-weight:600;color:var(--warn)">No live NAV</span>'
    : (hasCost ? '<span class="num" style="font-size:11.5px;font-weight:600;color:' + (absPct >= 0 ? "var(--ok)" : "var(--bad)") + '">' + (absPct >= 0 ? "+" : "−") + Math.abs(absPct).toFixed(2) + '%</span>' : '');
  const midRight = (hasCost && !noNav)
    ? '<span class="num" style="font-size:14px;font-weight:600;color:' + (pnl >= 0 ? "var(--ok)" : "var(--bad)") + ';white-space:nowrap;flex-shrink:0">' + (pnl >= 0 ? "+" : "−") + fmt2(Math.abs(pnl)) + '</span>'
    : '<span class="num" style="font-size:14px;font-weight:600;color:var(--ink);white-space:nowrap;flex-shrink:0">' + (o.curVal > 0 ? fmt2(o.curVal) : "—") + '</span>';
  const chgHtml = (typeof o.dayChg === "number" && isFinite(o.dayChg) && o.ltp > 0)
    ? ' <span style="color:' + (o.dayChg >= 0 ? "var(--ok)" : "var(--bad)") + '">(' + (o.dayChg >= 0 ? "+" : "−") + Math.abs(o.dayChg).toFixed(2) + '%)</span>'
    : '';
  const extraParts = [];
  if (o.pf && o.pf.xirr !== null && isFinite(o.pf.xirr)) extraParts.push('<span style="color:' + (o.pf.xirr >= 0 ? "var(--ok)" : "var(--bad)") + '">XIRR ' + (o.pf.xirr >= 0 ? "+" : "−") + Math.abs(o.pf.xirr).toFixed(1) + '%</span>');
  if (o.pf && o.pf.cagr !== null && isFinite(o.pf.cagr)) extraParts.push('<span style="color:' + (o.pf.cagr >= 0 ? "var(--ok)" : "var(--bad)") + '">CAGR ' + (o.pf.cagr >= 0 ? "+" : "−") + Math.abs(o.pf.cagr).toFixed(1) + '%</span>');
  const qtyStr = o.qty > 0 ? fmtQty(o.qty) : "—";
  const avgStr = o.avgBuy > 0 ? fmt2(o.avgBuy) : "—";
  const ltpStr = o.ltp > 0 ? fmt2(o.ltp) : "—";
  const invStr = hasCost ? ("Inv. " + fmt2(o.cost)) : "Inv. —";
  const curStr = "Cur. " + (o.curVal > 0 ? fmt2(o.curVal) : "—");
  return '<div class="li" style="padding:11px 0;gap:0;cursor:pointer" onclick="' + o.onclick + '">' +
    '<div class="li-m" style="min-width:0;width:100%">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
        '<span class="num" style="font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Qty. ' + qtyStr + ' &nbsp;•&nbsp; Avg. ' + avgStr + (o.tag ? ' &nbsp;•&nbsp; ' + esc(o.tag) : '') + '</span>' +
        topRight +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:3px">' +
        '<span style="display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden">' +
          '<span style="font-size:14px;font-weight:600;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em">' + esc(o.title) + '</span>' +
          (o.splits && o.splits.length ? '<span title="' + esc("Split/bonus: " + o.splits.map(s => s.d + " (" + s.ratio + ")").join(", ") + " — cross-check Qty/Avg") + '" style="width:7px;height:7px;border-radius:50%;background:#d97706;flex-shrink:0;display:inline-block"></span>' : '') +
        '</span>' +
        midRight +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:3px;font-size:11px;color:var(--muted)">' +
        '<span class="num" style="white-space:nowrap">' + invStr + '</span>' +
        '<span class="num" style="white-space:nowrap">' + curStr + '</span>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:2px;font-size:10.5px;color:var(--muted)">' +
        '<span class="num" style="white-space:nowrap">LTP ' + ltpStr + chgHtml + '</span>' +
        (extraParts.length ? '<span class="num" style="display:inline-flex;gap:6px;font-size:10px;font-weight:600;white-space:nowrap">' + extraParts.join('<span style="color:var(--line)">·</span>') + '</span>' : '') +
      '</div>' +
    '</div>' +
  '</div>';
}

function groupPerfStats(g) {
  if (!g || !g.items || !g.items.length) return null;
  const flows = [];
  let minD = null, tradeCnt = 0;
  g.items.forEach(h => {
    const bt = baseTicker(h.ticker);
    const hTrades = h.type === "mf"
      ? (S.mfTrades || []).filter(tr => tr.acc == h.acc && ((h.mfCode && tr.mfCode && tr.mfCode === h.mfCode) || normFundName(tr.fundName) === normFundName(h.name)))
      : (S.trades || []).filter(tr => tr.acc == h.acc && bt && baseTicker(tr.ticker) === bt);
    hTrades.forEach(tr => {
      const val = h.type === "mf" ? (+tr.amt || (+tr.units * +tr.nav)) : (tr.qty * tr.price);
      if (!(val > 0)) return;
      const amt = tr.side === "buy" ? -val : val;
      flows.push({ d: tr.d, amt });
      if (!minD || tr.d < minD) minD = tr.d;
      tradeCnt++;
    });
    (S.cf || []).filter(c => c.type === "dividend" && c.hid == h.id && +c.amt > 0).forEach(c => {
      flows.push({ d: c.d, amt: +c.amt });
    });
  });
  if (!flows.length) return null;
  const curVal = g.curVal > 0 ? g.curVal : 0;
  flows.push({ d: TK, amt: curVal });
  flows.sort((a, b) => a.d < b.d ? -1 : 1);
  const xirr = calcXIRR(flows);
  const yrs = minD ? Math.max(0.01, (new Date(TK + "T00:00") - new Date(minD + "T00:00")) / (365 * 86400000)) : 0;
  const cagr = g.cost > 0 && curVal > 0 && yrs >= 0.08 ? (Math.pow(curVal / g.cost, 1 / yrs) - 1) * 100 : null;
  return { xirr, cagr, yrs, tradeCnt };
}

const normFundName = s => String(s || "").toLowerCase().replace(/direct|regular|plan|growth|option|idcw|dividend|fund|[-–—]/g, " ").replace(/\s+/g, " ").trim();

function parseZerodhaMFCSV(text, fileName) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  let hdrIdx = -1, headers = [];
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    const cols = parseCSVLine(lines[i]).map(c => c.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    if ((cols.includes("symbol") || cols.includes("fund_name") || cols.includes("fundname") || cols.includes("scheme_name") || cols.includes("schemename") || cols.includes("scheme") || cols.includes("fund")) && (cols.includes("trade_date") || cols.includes("tradedate") || cols.includes("date")) && (cols.includes("quantity") || cols.includes("units"))) {
      hdrIdx = i; headers = cols; break;
    }
  }
  if (hdrIdx === -1) return { error: "Could not find MF CSV headers (fund_name/symbol, trade_date/date, units/quantity, nav/price)." };
  const idx = (...names) => names.map(n => headers.indexOf(n)).find(i => i >= 0) ?? -1;
  const iSym = idx("fund_name", "fundname", "symbol", "scheme_name", "schemename", "scheme", "fund"),
        iDate = idx("trade_date", "tradedate", "date"),
        iType = idx("trade_type", "tradetype", "type"),
        iQty = idx("units", "quantity"),
        iPrice = idx("nav", "price"),
        iAmt = idx("amount", "value"),
        iIsin = idx("isin"),
        iAmfi = idx("mf_code", "mfcode", "amfi", "amficode"),
        iFolio = idx("folio", "folio_number", "folionumber"),
        iTid = idx("trade_id", "tradeid", "order_id");
  const rows = [];
  for (let i = hdrIdx + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const fundName = String(cols[iSym] || "").trim();
    const d = normDateISO(cols[iDate]);
    const sideRaw = String(cols[iType] || "buy").trim().toLowerCase();
    if (/stamp|stt|tds|charge|tax/.test(sideRaw)) continue;
    const rawUnits = parseFloat(String(cols[iQty] || "").replace(/[^0-9.\-]/g, "")) || 0;
    const units = Math.abs(rawUnits);
    const nav = Math.abs(parseFloat(String(iPrice >= 0 ? cols[iPrice] : 0).replace(/[^0-9.\-]/g, "")) || 0);
    const rawAmt = iAmt >= 0 ? Math.abs(parseFloat(String(cols[iAmt] || "").replace(/[^0-9.\-]/g, "")) || 0) : 0;
    const amt = rawAmt > 0 ? rawAmt : (units * nav);
    const side = (/sell|redeem|swp|switch.?out/.test(sideRaw) || rawUnits < 0) ? "sell" : "buy";
    if (!fundName || !d || units <= 0) continue;
    const folio = iFolio >= 0 ? String(cols[iFolio] || "").trim() : "";
    const rawTid = iTid >= 0 ? String(cols[iTid] || "").trim() : "";
    rows.push({
      d, fundName,
      mfCode: iAmfi >= 0 ? String(cols[iAmfi] || "").trim() : "",
      isin: iIsin >= 0 ? String(cols[iIsin] || "").trim().toUpperCase() : "",
      side, units, nav: nav > 0 ? nav : (units > 0 ? amt / units : 0),
      amt: Math.round(amt * 100) / 100,
      tradeId: rawTid || (folio ? ("F-" + folio + "-" + d + "-" + side + "-" + units.toFixed(4)) : "")
    });
  }
  const fnMatch = String(fileName || "").toUpperCase().match(/TRADEBOOK[_-]([A-Z0-9]{4,10})[_-]/);
  return { rows, detectedCode: fnMatch ? fnMatch[1] : "" };
}

function parseZerodhaFOCSV(text, fileName) {
  const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(l => l.trim());
  let hdrIdx = -1, headers = [];
  for (let i = 0; i < Math.min(20, lines.length); i++) {
    const cols = parseCSVLine(lines[i]).map(c => c.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    if (cols.includes("symbol") && (cols.includes("trade_date") || cols.includes("tradedate")) && cols.includes("quantity")) {
      hdrIdx = i; headers = cols; break;
    }
  }
  if (hdrIdx === -1) return { error: "Could not find Zerodha F&O tradebook headers (symbol, trade_date, quantity, price)." };
  const idx = (...names) => names.map(n => headers.indexOf(n)).find(i => i >= 0) ?? -1;
  const iSym = idx("symbol"), iDate = idx("trade_date", "tradedate"), iEx = idx("exchange"),
        iType = idx("trade_type", "tradetype", "type"), iQty = idx("quantity", "qty"),
        iPrice = idx("price", "trade_price"), iTid = idx("trade_id", "tradeid"), iSeg = idx("segment");
  const rows = [];
  for (let i = hdrIdx + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    const sym = String(cols[iSym] || "").trim().toUpperCase();
    const d = normDateISO(cols[iDate]);
    const qty = parseFloat(String(cols[iQty] || "").replace(/[^0-9.\-]/g, "")) || 0;
    const price = parseFloat(String(cols[iPrice] || "").replace(/[^0-9.\-]/g, "")) || 0;
    const side = String(cols[iType] || "buy").trim().toLowerCase();
    const ex = String(iEx >= 0 ? cols[iEx] : "NSE").trim().toUpperCase() || "NSE";
    const seg = String(iSeg >= 0 ? cols[iSeg] : "FO").trim().toUpperCase();
    if (!sym || !d || qty <= 0 || (side !== "buy" && side !== "sell")) continue;
    if (seg && seg !== "FO" && seg !== "NFO" && seg !== "BFO" && seg !== "CDS" && seg !== "MCX") continue;
    rows.push({ d, exchange: ex, symbol: sym, side, qty, price, tradeId: iTid >= 0 ? String(cols[iTid] || "").trim() : "" });
  }
  const fnMatch = String(fileName || "").toUpperCase().match(/TRADEBOOK[_-]([A-Z0-9]{4,10})[_-]/);
  return { rows, detectedCode: fnMatch ? fnMatch[1] : "" };
}

function rebuildMFHoldingsFromTrades(accId) {
  const list = (S.mfTrades || []).filter(tr => tr.acc == accId);
  const byFund = {};
  list.forEach(tr => {
    const key = tr.mfCode || tr.isin || normFundName(tr.fundName);
    if (!key) return;
    (byFund[key] = byFund[key] || []).push(tr);
  });
  let created = 0, updated = 0;
  Object.keys(byFund).forEach(k => {
    const trs = byFund[k].slice().sort((a, b) => a.d !== b.d ? (a.d < b.d ? -1 : 1) : (a.side === "buy" ? -1 : 1));
    const lots = [];
    trs.forEach(tr => {
      const u = +tr.units || 0, n = +tr.nav || (u > 0 ? (+tr.amt || 0) / u : 0);
      if (tr.side === "buy" && u > 0) lots.push({ u, n });
      else if (tr.side === "sell" && u > 0) {
        let rem = u;
        while (rem > 1e-8 && lots.length) {
          if (lots[0].u <= rem + 1e-8) { rem -= lots[0].u; lots.shift(); }
          else { lots[0].u -= rem; rem = 0; }
        }
      }
    });
    const totalUnits = Math.round(lots.reduce((s, l) => s + l.u, 0) * 10000) / 10000;
    const totalCost = Math.round(lots.reduce((s, l) => s + l.u * l.n, 0) * 100) / 100;
    const sample = trs[0];
    const ex = S.holds.find(h => h.acc == accId && h.type === "mf" && ((sample.mfCode && h.mfCode === sample.mfCode) || normFundName(h.name) === normFundName(sample.fundName)));
    if (ex) {
      ex.units = totalUnits;
      ex.cost = totalCost;
      if (!ex.mfCode && sample.mfCode) ex.mfCode = sample.mfCode;
      updated++;
    } else if (totalUnits > 0.0001) {
      S.holds.push({ id: uid(), acc: accId, type: "mf", name: sample.fundName, mfCode: sample.mfCode || "", units: totalUnits, cost: totalCost });
      created++;
    }
  });
  return { created, updated };
}

function foFYCard() {
  const all = (S.foTrades || []).filter(t => t && t.d && +t.qty > 0);
  if (!all.length) return "";
  const scoped = view === "all" ? all : all.filter(t => t.mem == view);
  if (!scoped.length) return "";
  const byKey = {};
  scoped.forEach(t => {
    const k = t.acc + "|" + t.symbol;
    (byKey[k] = byKey[k] || []).push(t);
  });
  const fyMap = {};
  Object.values(byKey).forEach(list => {
    const sorted = list.slice().sort((a, b) => a.d < b.d ? -1 : 1);
    const longs = [], shorts = [];
    sorted.forEach(t => {
      let rem = +t.qty || 0; const p = +t.price || 0;
      const [yy, mm] = String(t.d).slice(0, 7).split("-").map(Number);
      const fyY = mm >= 4 ? yy : yy - 1;
      const lbl = "FY " + fyY + "-" + String(fyY + 1).slice(-2);
      const addPnl = pnl => {
        if (!fyMap[lbl]) fyMap[lbl] = { lbl, fyY, pnl: 0, trades: 0 };
        fyMap[lbl].pnl += pnl; fyMap[lbl].trades++;
      };
      if (t.side === "buy") {
        while (rem > 0 && shorts.length) {
          const s = shorts[0], m = Math.min(rem, s.q);
          addPnl((s.p - p) * m);
          s.q -= m; rem -= m; if (s.q <= 0) shorts.shift();
        }
        if (rem > 0) longs.push({ q: rem, p });
      } else {
        while (rem > 0 && longs.length) {
          const l = longs[0], m = Math.min(rem, l.q);
          addPnl((p - l.p) * m);
          l.q -= m; rem -= m; if (l.q <= 0) longs.shift();
        }
        if (rem > 0) shorts.push({ q: rem, p });
      }
    });
  });
  const fys = Object.values(fyMap).sort((a, b) => b.fyY - a.fyY);
  if (!fys.length) return "";
  const totPnl = fys.reduce((s, f) => s + f.pnl, 0);
  return "<div class=\"sec-h\"><h2>F&amp;O Realized P&amp;L (FY)</h2><span class=\"sub num\" style=\"color:" + (totPnl >= 0 ? "var(--ok)" : "var(--bad)") + "\">Total " + (totPnl >= 0 ? "+" : "") + fc(totPnl) + "</span></div>" +
    "<div class=\"card\" style=\"padding:10px 12px\">" +
    fys.map(f => "<div class=\"row\" style=\"padding:6px 0;border-bottom:1px solid var(--line);font-size:12.5px\"><span><b>" + f.lbl + "</b> <span class=\"sub\">(" + f.trades + " matched)</span></span><b class=\"num\" style=\"color:" + (f.pnl >= 0 ? "var(--ok)" : "var(--bad)") + "\">" + (f.pnl >= 0 ? "+" : "") + fm(f.pnl) + "</b></div>").join("") +
    "<div class=\"sub\" style=\"margin-top:6px;font-size:10px\">Gross realized P&amp;L before brokerage/STT/GST. Kept separate from Net Worth assets.</div></div>";
}

function logDueSIPAllotments() {
  const ym = TK.slice(0, 7);
  const sch = monthSIPSchedule(ym);
  const due = (sch.events || []).filter(e => e.d <= TK);
  if (!due.length) { toast("No due SIPs up to today in " + monthLbl(ym)); return; }
  if (!Array.isArray(S.mfTrades)) S.mfTrades = [];
  let added = 0, skipped = 0, noNav = 0;
  const touchedAccs = new Set();
  due.forEach(e => {
    const s = e.sip;
    const h = S.holds.find(x => x.type === "mf" && (view === "all" || accMem(x.acc) == s.mem) && normFundName(x.name) === normFundName(s.name));
    if (!h) { noNav++; return; }
    const nav = h.mfCode && MFNAVS[h.mfCode] ? +MFNAVS[h.mfCode].nav : 0;
    if (!(nav > 0)) { noNav++; return; }
    const dup = S.mfTrades.some(tr => tr.acc == h.acc && tr.d === e.d && tr.side === "buy" && Math.abs((+tr.amt || 0) - (+e.amt || 0)) < 1 && normFundName(tr.fundName) === normFundName(h.name));
    if (dup) { skipped++; return; }
    const units = Math.round(((+e.amt || 0) / nav) * 10000) / 10000;
    S.mfTrades.push({
      id: uid(), acc: h.acc, mem: accMem(h.acc) || s.mem || dm(),
      tradeCode: (S.accs.find(a => a.id == h.acc) || {}).tradeCode || "",
      d: e.d, fundName: h.name, mfCode: h.mfCode || "", isin: "",
      side: "buy", units, nav, amt: +e.amt || 0, tradeId: "SIP-" + s.id + "-" + e.d
    });
    touchedAccs.add(h.acc);
    added++;
  });
  touchedAccs.forEach(aid => rebuildMFHoldingsFromTrades(aid));
  if (added > 0) save();
  toast("Logged " + added + " SIP allotment" + (added === 1 ? "" : "s") + (skipped ? " · " + skipped + " already logged" : "") + (noNav ? " · " + noNav + " missing fund/NAV" : ""));
  render();
}

function openCSVImport(sub = "eq") {
  const firstDem = S.accs.find(a => a.tradeCode) || S.accs[0];
  dr = { sub, accId: firstDem ? firstDem.id : 0, fileName: "", rows: [], detectedCode: "", err: "" };
  sheet = "csvimp"; render();
}

function onTradeCSVFile(inp) {
  const files = inp.files ? Array.from(inp.files) : [];
  if (!files.length) return;
  const readOne = file => new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = dr.sub === "mf" ? parseZerodhaMFCSV(reader.result, file.name)
        : dr.sub === "fo" ? parseZerodhaFOCSV(reader.result, file.name)
        : parseZerodhaTradeCSV(reader.result, file.name);
      resolve({ name: file.name, parsed });
    };
    reader.onerror = () => resolve({ name: file.name, parsed: { error: "Could not read file" } });
    reader.readAsText(file);
  });
  Promise.all(files.map(readOne)).then(results => {
    const allRows = [], errs = [], codes = new Set();
    let okFiles = 0;
    results.forEach(({ name, parsed }) => {
      if (parsed.error) { errs.push(name + ": " + parsed.error); return; }
      okFiles++;
      if (parsed.detectedCode) codes.add(parsed.detectedCode);
      (parsed.rows || []).forEach(r => allRows.push(r));
    });
    const codeArr = Array.from(codes);
    if (codeArr.length > 1) {
      errs.push("Multiple trade codes detected (" + codeArr.join(", ") + ") — upload one person's account at a time.");
    }
    dr.rows = allRows;
    dr.fileCount = okFiles;
    dr.fileName = files.length === 1 ? files[0].name : (okFiles + " files");
    dr.detectedCode = codeArr.length === 1 ? codeArr[0] : "";
    dr.err = errs.join(" | ");
    if (dr.detectedCode) {
      const match = S.accs.find(a => (a.tradeCode || "").toUpperCase() === dr.detectedCode.toUpperCase());
      if (match) dr.accId = match.id;
    }
    render();
  });
}

function clearAccountTrades(accId, kind) {
  const acc = S.accs.find(a => a.id == accId);
  if (!acc) return;
  const label = kind === "mf" ? "MFTrades" : kind === "fo" ? "FOTrades" : "Equity Trades";
  if (!confirm("Delete all imported " + label + " for " + acc.name + "?")) return;
  if (kind === "mf") S.mfTrades = (S.mfTrades || []).filter(t => t.acc != accId);
  else if (kind === "fo") S.foTrades = (S.foTrades || []).filter(t => t.acc != accId);
  else S.trades = (S.trades || []).filter(t => t.acc != accId);
  save(); toast("Cleared " + label + " for " + acc.name); render();
}

function commitTradeCSV() {
  const acc = S.accs.find(a => a.id == dr.accId);
  if (!acc) { toast("Select an account first"); return; }
  if (!dr.rows || !dr.rows.length) { toast("Upload a CSV first"); return; }
  if (dr.detectedCode && !acc.tradeCode) acc.tradeCode = dr.detectedCode;

  if (dr.sub === "mf") {
    if (!Array.isArray(S.mfTrades)) S.mfTrades = [];
    const seen = new Set(S.mfTrades.map(t => t.acc + "|" + t.d + "|" + normFundName(t.fundName) + "|" + t.side + "|" + t.units + "|" + t.nav + "|" + (t.tradeId || "")));
    let added = 0, skipped = 0;
    dr.rows.forEach(r => {
      const k = acc.id + "|" + r.d + "|" + normFundName(r.fundName) + "|" + r.side + "|" + r.units + "|" + r.nav + "|" + (r.tradeId || "");
      if (seen.has(k)) { skipped++; return; }
      seen.add(k);
      const matchH = S.holds.find(h => h.acc == acc.id && h.type === "mf" && ((r.mfCode && h.mfCode === r.mfCode) || normFundName(h.name) === normFundName(r.fundName)));
      S.mfTrades.push({
        id: uid(), acc: acc.id, mem: acc.mem || dm(),
        tradeCode: acc.tradeCode || dr.detectedCode || "",
        d: r.d, fundName: r.fundName, mfCode: r.mfCode || (matchH ? (matchH.mfCode || "") : ""),
        isin: r.isin, side: r.side, units: r.units, nav: r.nav, amt: r.amt, tradeId: r.tradeId
      });
      added++;
    });
    const rb = rebuildMFHoldingsFromTrades(acc.id);
    sheet = null; save();
    toast("MF: " + added + " imported (" + skipped + " dup) · " + rb.created + " new, " + rb.updated + " updated");
    render(); return;
  }

  if (dr.sub === "fo") {
    if (!Array.isArray(S.foTrades)) S.foTrades = [];
    const seen = new Set(S.foTrades.map(t => t.acc + "|" + t.d + "|" + t.symbol + "|" + t.side + "|" + t.qty + "|" + t.price + "|" + (t.tradeId || "")));
    let added = 0, skipped = 0;
    dr.rows.forEach(r => {
      const k = acc.id + "|" + r.d + "|" + r.symbol + "|" + r.side + "|" + r.qty + "|" + r.price + "|" + (r.tradeId || "");
      if (seen.has(k)) { skipped++; return; }
      seen.add(k);
      S.foTrades.push({
        id: uid(), acc: acc.id, mem: acc.mem || dm(),
        tradeCode: acc.tradeCode || dr.detectedCode || "",
        d: r.d, exchange: r.exchange, symbol: r.symbol, side: r.side, qty: r.qty, price: r.price, tradeId: r.tradeId
      });
      added++;
    });
    sheet = null; save();
    toast("F&O: " + added + " imported (" + skipped + " dup) · Check Insights for FY P&L");
    render(); return;
  }

  if (!Array.isArray(S.trades)) S.trades = [];
  const isUniqueTid = tid => tid && !/^IPO$|^OFS$|^BONUS$|^SPLIT$|^BUYBACK$|^CORP/i.test(String(tid).trim());
  const existKey = new Set(S.trades.map(t => t.acc + "|" + t.d + "|" + t.ticker + "|" + t.side + "|" + t.qty + "|" + t.price + "|" + (t.tradeId || "")));
  const globalTid = new Map();
  S.trades.forEach(t => { if (isUniqueTid(t.tradeId)) globalTid.set(String(t.tradeId).trim(), t.acc); });
  let added = 0, skipped = 0, crossAcc = 0;
  dr.rows.forEach(r => {
    const k = acc.id + "|" + r.d + "|" + r.ticker + "|" + r.side + "|" + r.qty + "|" + r.price + "|" + (r.tradeId || "");
    if (existKey.has(k)) { skipped++; return; }
    const tid = String(r.tradeId || "").trim();
    if (isUniqueTid(tid) && globalTid.has(tid) && globalTid.get(tid) != acc.id) { crossAcc++; return; }
    existKey.add(k);
    if (isUniqueTid(tid)) globalTid.set(tid, acc.id);
    S.trades.push({
      id: uid(), acc: acc.id, mem: acc.mem || dm(),
      tradeCode: acc.tradeCode || dr.detectedCode || "",
      d: r.d, exchange: r.exchange, symbol: r.symbol, ticker: r.ticker,
      side: r.side, qty: r.qty, price: r.price, isin: r.isin, tradeId: r.tradeId
    });
    added++;
  });
  const rb = rebuildHoldingsFromTrades(acc.id);
  sheet = null; save();
  toast("EQ: " + added + " imported (" + skipped + " dup" + (crossAcc ? ", " + crossAcc + " blocked" : "") + ") · " + rb.created + " new, " + rb.updated + " updated" + (rb.removed ? ", " + rb.removed + " sold/closed" : ""));
  syncSplits(); render();
}

function vCSVImport() {
  const sub = dr.sub || "eq";
  const tabs = "<div class=\"seg-lg\" style=\"margin-bottom:10px\">" +
    "<button class=\"" + (sub === "eq" ? "on" : "") + "\" onclick=\"openCSVImport('eq')\">Equity</button>" +
    "<button class=\"" + (sub === "mf" ? "on" : "") + "\" onclick=\"openCSVImport('mf')\">Mutual Funds</button>" +
    "<button class=\"" + (sub === "fo" ? "on" : "") + "\" onclick=\"openCSVImport('fo')\">F&amp;O</button>" +
  "</div>";
  const desc = sub === "mf"
    ? "Accepts <b>Zerodha Console MF CSV</b> (Coin) or <b>CAS CSV</b> (Paytm Money / MFU via <code>cas_to_csv.py</code>). Rebuilds FIFO units, Avg NAV, Invested cost, <b>XIRR &amp; CAGR</b>."
    : sub === "fo"
    ? "Export from <b>Zerodha Console → Reports → Tradebook → F&amp;O → CSV</b>. Logs gross realized P&amp;L by FY under <b>Insights</b> (separate from Net Worth)."
    : "Export from <b>Zerodha Console → Reports → Tradebook → Equity → CSV</b>. Rebuilds FIFO lots, Avg Buy, <b>T+2/T+1 dividends</b>, and <b>XIRR &amp; CAGR</b>.";
  const accOpts = S.accs.map(a => {
    const m = S.mems.find(x => x.id == a.mem);
    return "<option value=\"" + a.id + "\" " + (dr.accId == a.id ? "selected" : "") + ">" + (m ? esc(m.name) + " · " : "") + esc(a.name) + (a.tradeCode ? " [" + esc(a.tradeCode) + "]" : "") + "</option>";
  }).join("");
  const matched = dr.detectedCode ? S.accs.find(a => (a.tradeCode || "").toUpperCase() === dr.detectedCode.toUpperCase()) : null;
  const uniqueCnt = dr.rows && dr.rows.length ? [...new Set(dr.rows.map(r => r.symbol || r.fundName))].length : 0;
  return sheetWrap("Import Zerodha Tradebook CSV", tabs +
    "<div class=\"muted-box\" style=\"margin-bottom:10px;font-size:11.5px\">" + desc + "</div>" +
    "<label>Upload " + (sub === "mf" ? "MF" : sub === "fo" ? "F&amp;O" : "Equity") + " CSV(s) — select multiple</label><input type=\"file\" accept=\".csv,text/csv\" multiple onchange=\"onTradeCSVFile(this)\">" +
    (dr.err ? "<div class=\"muted-box\" style=\"margin-top:8px;color:var(--bad)\">" + esc(dr.err) + "</div>" : "") +
    (dr.detectedCode ? "<div class=\"muted-box\" style=\"margin-top:8px;background:#f0fdf4;color:var(--ok);font-size:11.5px\">Detected trade code: <b>" + esc(dr.detectedCode) + "</b>" + (matched ? " → matched <b>" + esc(matched.name) + "</b>" : " (pick account below to link)") + "</div>" : "") +
    "<label style=\"margin-top:10px\">Assign to Member / Account</label><select onchange=\"dr.accId=+this.value;render()\">" + (accOpts || "<option value=\"0\">No accounts yet</option>") + "</select>" +
    (dr.rows && dr.rows.length ? "<div class=\"card\" style=\"margin-top:10px;padding:10px 12px;background:#f7faff\"><div class=\"row\" style=\"font-size:12px\"><span>Ready to import</span><b>" + dr.rows.length + " rows</b></div><div class=\"sub\" style=\"margin-top:3px\">" + esc(dr.fileName) + " · " + uniqueCnt + " unique instruments</div></div>" : "") +
    "<button type=\"button\" class=\"btn\" style=\"margin-top:14px\" " + (dr.rows && dr.rows.length && dr.accId ? "" : "disabled") + " onclick=\"commitTradeCSV()\">Import " + (sub === "mf" ? "MF Trades" : sub === "fo" ? "F&amp;O Trades" : "&amp; Rebuild Holdings") + "</button>");
}

function openRates() { dr = { tab: "ppf", list: JSON.parse(JSON.stringify(S.rates)), nd: TK, nr: "" }; sheet = "rates"; render(); }
function addRateRow() {
  const r = parseFloat(dr.nr); if (!dr.nd || !isFinite(r) || r <= 0) { toast("Enter date & RoI %"); return; }
  dr.list[dr.tab] = dr.list[dr.tab].filter(x => x.d !== dr.nd); dr.list[dr.tab].push({ d: dr.nd, r }); dr.list[dr.tab].sort((a, b) => a.d < b.d ? -1 : 1); dr.nr = ""; render();
}
function vRates() {
  const list = (dr.list[dr.tab] || []).slice().sort((a, b) => a.d < b.d ? 1 : -1);
  return sheetWrap("PPF, SSY & EPF Rate History", `
    <div class="seg" style="width:100%;margin-bottom:10px">${["ppf", "ssy", "epf"].map(k => `<button style="flex:1" class="${dr.tab === k ? "on" : ""}" onclick="dr.tab='${k}';render()">${k.toUpperCase()}</button>`).join("")}</div>
    <div class="ledger-row"><div class="date-wrap"><input type="date" value="${esc(dr.nd)}" onchange="dr.nd=this.value"></div><input type="number" step="0.05" placeholder="RoI %" value="${esc(dr.nr)}" oninput="dr.nr=this.value"><button class="btn sm" onclick="addRateRow()">${ic("plus", 14, 2.3)} Add</button></div>
    <div style="margin-top:12px">${list.map((x, i) => `<div class="li" style="cursor:default"><div class="li-m"><b>From ${fd(x.d)}</b><div class="sub">${i === 0 ? "Active rate" : "Historical rate"}</div></div><b class="num" style="margin-right:8px">${x.r}%</b>${list.length > 1 ? `<button class="btn bad sm" style="padding:5px 8px" onclick="dr.list['${dr.tab}']=dr.list['${dr.tab}'].filter(z=>z.d!=='${x.d}');render()">${ic("trash", 12)}</button>` : ""}</div>`).join("")}</div>
    <button class="btn" style="margin-top:14px" onclick="S.rates=dr.list;sheet=null;save();toast('Rates saved & recalculated');render()">Save & Recalculate</button>`);
}

function openAcc(id) { const a = S.accs.find(x => x.id == id); dr = a ? { ...a } : { name: "", icon: "🏦", mem: dm(), tradeCode: "" }; sheet = "acc"; render(); }
function vAcc() { return sheetWrap(dr.id ? "Edit account" : "New account", `<label>Account name</label><input value="${esc(dr.name)}" oninput="dr.name=this.value"><div class="grid2"><div><label>Icon (emoji)</label><input value="${esc(dr.icon)}" maxlength="4" oninput="dr.icon=this.value"></div>${S.mems.length > 1 ? `<div><label>Owner</label><select onchange="dr.mem=+this.value">${S.mems.map(m => `<option value="${m.id}" ${dr.mem == m.id ? "selected" : ""}>${esc(m.icon)} ${esc(m.name)}</option>`).join("")}</select></div>` : `<div></div>`}</div><label>Broker / Trade Code (for Zerodha CSV auto-match)</label><input placeholder="e.g. AB1234" style="text-transform:uppercase" value="${esc(dr.tradeCode || "")}" oninput="dr.tradeCode=this.value.toUpperCase()"><div class="sub" style="margin-top:4px;font-size:10.5px">Each member's Zerodha ID maps uploaded CSV tradebooks to the right account automatically.</div><button class="btn" style="margin-top:16px" onclick="saveAcc()">Save</button>${dr.id ? `<button class="btn bad" style="margin-top:8px" onclick="delAcc(this)">Delete account</button>` : ""}`); }
function saveAcc() { const n = (dr.name || "").trim(); if (!n) return; const tc = (dr.tradeCode || "").trim().toUpperCase(); if (dr.id) S.accs = S.accs.map(a => a.id == dr.id ? { id: a.id, name: n, icon: dr.icon || "🏦", mem: dr.mem || a.mem, tradeCode: tc } : a); else S.accs.push({ id: uid(), name: n, icon: dr.icon || "🏦", mem: dr.mem || S.mems[0].id, tradeCode: tc }); sheet = null; save(); toast("Saved"); render(); }
function delAcc(b) { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Tap again"; return; } const ids = S.holds.filter(h => h.acc == dr.id).map(h => h.id); S.holds = S.holds.filter(h => h.acc != dr.id); S.snaps.forEach(s => ids.forEach(i => delete s.v[i])); S.accs = S.accs.filter(a => a.id != dr.id); sheet = null; save(); render(); }

function openMem(id) { const m = S.mems.find(x => x.id == id); dr = m ? { ...m } : { name: "", icon: "🙂" }; sheet = "mem"; render(); }
function vMem() { return sheetWrap(dr.id ? "Edit member" : "Add member", `<label>Name</label><input value="${esc(dr.name)}" oninput="dr.name=this.value"><label>Icon</label><input value="${esc(dr.icon)}" maxlength="4" oninput="dr.icon=this.value"><button class="btn" style="margin-top:16px" onclick="saveMem()">Save</button>${dr.id && S.mems.length > 1 ? `<button class="btn bad" style="margin-top:8px" onclick="delMem(this)">Delete member</button>` : ""}`); }
function saveMem() { const n = (dr.name || "").trim(); if (!n) return; if (dr.id) S.mems = S.mems.map(m => m.id == dr.id ? { id: m.id, name: n, icon: dr.icon || "🙂" } : m); else { const m = { id: uid(), name: n, icon: dr.icon || "🙂" }; S.mems.push(m); view = m.id; } sheet = null; save(); render(); }
function delMem(b) { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Tap again"; return; } const as = S.accs.filter(a => a.mem == dr.id).map(a => a.id), ids = S.holds.filter(h => as.includes(h.acc)).map(h => h.id); S.holds = S.holds.filter(h => !ids.includes(h.id)); S.accs = S.accs.filter(a => !as.includes(a.id)); S.mems = S.mems.filter(m => m.id != dr.id); ensureMem(); sheet = null; save(); render(); }

function openGoal(id) { const g = (S.goals || []).find(x => x.id == id); dr = g ? { ...g } : { name: "", target: "", color: GOAL_COLORS[0] }; sheet = "goal"; render(); }
function vGoal() { return sheetWrap(dr.id ? "Edit goal" : "Add goal", `<label>Name</label><input value="${esc(dr.name)}" oninput="dr.name=this.value"><label>Target (${esc(S.cur)})</label><input type="number" value="${esc(dr.target)}" oninput="dr.target=this.value"><div class="chips">${GOAL_COLORS.map(c => `<button style="width:30px;height:30px;border-radius:50%;border:${dr.color===c?"2.5px solid var(--ink)":"1px solid var(--line)"};background:${c};cursor:pointer" onclick="dr.color='${c}';render()"></button>`).join("")}</div><button class="btn" style="margin-top:16px" onclick="saveGoal()">Save</button>${dr.id ? `<button class="btn bad" style="margin-top:8px" onclick="S.goals=S.goals.filter(x=>x.id!=${dr.id});sheet=null;save();render()">Delete</button>` : ""}`); }
function saveGoal() { const n = (dr.name || "").trim(), t = parseFloat(dr.target) || 0; if (!n || t <= 0) return; const g = { id: dr.id || uid(), name: n, target: t, color: dr.color || GOAL_COLORS[0] }; if (dr.id) S.goals = S.goals.map(x => x.id == g.id ? g : x); else S.goals.push(g); sheet = null; save(); render(); }

function openTargets() { dr = { t: Object.assign({}, S.targets || {}) }; sheet = "targets"; render(); }
function setTargetPct(k, val) {
  dr.t[k] = parseFloat(val) || 0;
  const keys = Object.keys(TYPES).filter(x => x !== "loan" && x !== "goldetf");
  const s = keys.reduce((a, x) => a + (+dr.t[x] || 0), 0);
  const el = $("#tsum");
  if (el) { el.textContent = s + "%"; el.style.color = s === 100 ? "var(--ok)" : "var(--warn)"; }
}
function vTargets() {
  const keys = Object.keys(TYPES).filter(k => k !== "loan" && k !== "goldetf");
  const sum = keys.reduce((a, k) => a + (+dr.t[k] || 0), 0);
  return sheetWrap("Target Allocation (%)", `<div class="muted-box">Aim for 100%. Current total: <b id="tsum" style="color:${sum === 100 ? "var(--ok)" : "var(--warn)"}">${sum}%</b></div><div class="grid2" style="margin-top:6px">${keys.map(k => `<div><label>${TYPES[k].label}</label><input type="number" min="0" max="100" value="${dr.t[k] || ""}" oninput="setTargetPct('${k}',this.value)"></div>`).join("")}</div><button type="button" class="btn" style="margin-top:16px" onclick="S.targets=dr.t;sheet=null;save();toast('Targets saved');render()">Save Targets</button>`);
}


function syncDividends() {
  const stks = HS().filter(h => (h.type === "stock" || h.type === "goldetf") && h.ticker && h.units > 0);
  if (!stks.length) { toast("Add a stock ticker & share qty first"); return; }
  if (!GS) { toast("Connect Google Sheet to fetch live dividend history"); return; }
  setSpin(true); st("Checking dividends…", "warn");
  const tickers = [...new Set(stks.map(h => h.ticker.toUpperCase()))];
  srv("fetchDividends", tickers).then(res => {
    setSpin(false); st("Synced to Sheet", "ok");
    const items = [];
    let rawCnt = 0, dupCnt = 0, eligSkip = 0;
    stks.forEach(h => {
      const evs = (res && res[h.ticker.toUpperCase()]) || [];
      rawCnt += evs.length;
      const bt = baseTicker(h.ticker);
      const hasTrades = (S.trades || []).some(tr => tr.acc == h.acc && baseTicker(tr.ticker) === bt);
      evs.forEach(ev => {
        const dup = (S.cf || []).some(c => c.type === "dividend" && c.hid == h.id && c.d === ev.d);
        if (dup) { dupCnt++; return; }
        const eligQty = hasTrades ? eligibleQtyOnExDate(h.acc, h.ticker, ev.d) : h.units;
        if (hasTrades && eligQty <= 0) { eligSkip++; return; }
        const gross = Math.round(ev.perShare * eligQty * 100) / 100;
        const settleTag = ev.d < "2023-01-27" ? "T+2" : "T+1";
        items.push({ sel: true, hid: h.id, name: h.name, ticker: h.ticker.toUpperCase(), d: ev.d, perShare: ev.perShare, qty: eligQty, gross, mem: accMem(h.acc) || dm(), fifo: hasTrades, settle: settleTag });
      });
    });
    items.sort((a, b) => a.d < b.d ? 1 : -1);
    syncSplits(tickers);
    dr = { items, tds: false, stats: { tickers: tickers.length, rawCnt, dupCnt, eligSkip } };
    sheet = "divsync"; render();
  }).catch(() => { setSpin(false); st("Synced to Sheet", "ok"); toast("Couldn't reach dividend feed"); });
}
function vDivSync() {
  const list = dr.items || [];
  if (!list.length) {
    const stInfo = dr.stats ? `Checked ${dr.stats.tickers} tickers · ${dr.stats.rawCnt} events returned by Yahoo (${dr.stats.dupCnt} already imported, ${dr.stats.eligSkip} before your buy date).` : "No new eligible dividends found.";
    const hint = dr.stats && dr.stats.rawCnt === 0 ? `<div class="sub" style="margin-top:8px">Make sure <code>code.gs</code> is re-deployed as a <b>New version</b> in Apps Script and your stock tickers use <code>NSE:SYMBOL</code> format.</div>` : "";
    return sheetWrap("Sync Dividends", `<div class="muted-box" style="text-align:center;padding:18px"><div>${stInfo}</div>${hint}</div><button class="btn alt" style="margin-top:12px" onclick="sheet=null;render()">Done</button>`);
  }
  return sheetWrap("Review & Import Dividends", `
    <div class="muted-box" style="margin-bottom:8px">Fetched from Yahoo Finance. Uncheck any dividend where you bought shares <b>after</b> the ex-dividend date.</div>
    <div class="row" style="margin-bottom:8px">
      <button class="chip-btn ${dr.tds ? "on" : ""}" onclick="dr.tds=!dr.tds;render()">${dr.tds ? "−10% TDS applied" : "Apply 10% TDS"}</button>
      <span class="sub">${list.filter(x => x.sel).length} selected</span>
    </div>
    ${list.map((x, i) => {
      const net = Math.round(x.gross * (dr.tds ? 0.9 : 1) * 100) / 100;
      return `<div class="li" onclick="dr.items[${i}].sel=!dr.items[${i}].sel;render()">
        <input type="checkbox" style="width:18px;height:18px;margin:0;flex:none" ${x.sel ? "checked" : ""} onclick="event.stopPropagation();dr.items[${i}].sel=this.checked;render()">
        <div class="li-m"><b>${esc(x.name)}</b><div class="sub">${fd(x.d)} · ${S.cur}${x.perShare.toFixed(2)}/sh × ${x.qty}</div></div>
        <b class="num" style="color:var(--ok)">+${fm(net)}</b>
      </div>`;
    }).join("")}
    <button class="btn" style="margin-top:14px" onclick="importSelectedDivs()">Import Selected</button>`);
}
function importSelectedDivs() {
  const picked = (dr.items || []).filter(x => x.sel);
  if (!picked.length) { toast("Select at least one"); return; }
  if (!S.cf) S.cf = [];
  if (!Array.isArray(S.sips)) S.sips = [];
  if (!Array.isArray(S.holidays)) S.holidays = DEFAULT_HOLIDAYS.slice();
  picked.forEach(x => {
    const amt = Math.round(x.gross * (dr.tds ? 0.9 : 1) * 100) / 100;
    S.cf.push({ id: uid(), d: x.d, type: "dividend", cat: x.name + " Dividend", amt, hid: x.hid, status: "paid", mem: x.mem, note: `${S.cur}${x.perShare.toFixed(2)}/sh × ${x.qty}${dr.tds ? " (net 10% TDS)" : ""}` });
  });
  sheet = null; save(); toast(`Imported ${picked.length} dividend${picked.length > 1 ? "s" : ""}`); render();
}
