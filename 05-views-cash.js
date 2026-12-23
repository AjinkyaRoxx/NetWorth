// ---------- CASH FLOW TAB ----------
function shiftMonth(delta) {
  const [y, m] = cfMonth.split("-").map(Number);
  cfMonth = ym(new Date(y, m - 1 + delta, 1));
  render();
}
function detectBankAlertGaps(alerts) {
  const gaps = new Map();
  const byAcct = {};
  (alerts || []).forEach(x => {
    const b = String(x.bank || "").trim().toUpperCase();
    const l = String(x.last4 || "").trim();
    if (!b || !l || !(+x.bal > 0) || (x.txnType !== "debit" && x.txnType !== "credit")) return;
    const k = b + "|" + l;
    (byAcct[k] = byAcct[k] || []).push(x);
  });
  Object.values(byAcct).forEach(list => {
    const asc = list.slice().sort((a, b) => String(a.ts || a.d) < String(b.ts || b.d) ? -1 : 1);
    for (let i = 1; i < asc.length; i++) {
      const curr = asc[i];
      const delta = curr.txnType === "credit" ? (+curr.amt || 0) : -(+curr.amt || 0);
      const neededPrev = (+curr.bal || 0) - delta;
      // Check adjacent previous row first, then any other alert in the same account (handles out-of-order SMS bursts)
      const hasMatch = asc.some((cand, j) => j !== i && Math.abs((+cand.bal || 0) - neededPrev) <= 1.0);
      if (hasMatch) continue;
      const prev = asc[i - 1];
      const expected = (+prev.bal || 0) + delta;
      const diff = Math.round(((+curr.bal || 0) - expected) * 100) / 100;
      if (Math.abs(diff) > 1.0) gaps.set(curr, diff);
    }
  });
  return gaps;
}
function vCF() {
  const mc = monthCF(cfMonth);
  const pl = monthCashPlan(cfMonth), sp = pl.sip;
  const isSurp = pl.nowGap >= 0;
  const ytdDiv = CF().filter(c => c.type === "dividend" && c.d.startsWith(cfMonth.slice(0, 4))).reduce((s, c) => s + (+c.amt || 0), 0);
  const estDiv = HS().filter(x => (x.type === "stock" || x.type === "goldetf") && x.units > 0 && x.divPerShare > 0).reduce((s, x) => s + x.units * x.divPerShare, 0);
  const ratioIn = (mc.inc + mc.out) > 0 ? mc.inc / (mc.inc + mc.out) * 100 : 50;

  const viewCardAll = (S.cardAlerts || []).filter(x => cardMatchesView(x.bank, x.last4));
  const viewBankAll = (S.bankAlerts || []).filter(x => bankAlertMatchesView(x));
  const normMK_ = normCardMK_;
  const mCardAll = viewCardAll.filter(x => normMK_(x) === cfMonth);
  const mCardNet = mCardAll.reduce((s, x) => s + (x.txnType === "refund" || x.txnType === "credit" ? -(+x.amt || 0) : (+x.amt || 0)), 0);
  const mBankAll = viewBankAll.filter(x => String(x.d || x.ts || "").slice(0, 7) === cfMonth);
  const switcher = `<div class="seg-lg">
    <button class="${cfTab === "overview" ? "on" : ""}" onclick="cfTab='overview';render()">Overview</button>
    <button class="${cfTab === "sips" ? "on" : ""}" onclick="cfTab='sips';render()">SIPs${sp.pendCnt ? " · " + sp.pendCnt : ""}</button>
    <button class="${cfTab === "cards" ? "on" : ""}" onclick="cfTab='cards';render()">Cards</button>
    <button class="${cfTab === "entries" ? "on" : ""}" onclick="cfTab='entries';render()">Entries · ${mc.items.length}</button>
  </div>`;

  const monthHdr = `<div class="row" style="margin:0 0 8px">
    <button class="icon-btn" style="width:32px;height:32px;border-radius:10px" onclick="shiftMonth(-1)">${ic("chevL", 15)}</button>
    <b style="font-size:14px;font-weight:700">${monthLbl(cfMonth)}</b>
    <button class="icon-btn" style="width:32px;height:32px;border-radius:10px" onclick="shiftMonth(1)">${ic("chev", 15)}</button>
  </div>`;

  const quickChips = `<div class="chips" style="margin:8px 0 10px">
    <button class="chip-btn" onclick="openCF(null,'salary')">+ Salary</button>
    <button class="chip-btn" onclick="openCF(null,'dividend')">+ Dividend</button>
    <button class="chip-btn" onclick="openCF(null,'cc_bill')">+ Card Bill</button>
    <button class="chip-btn" onclick="openCF(null,'upi')">+ UPI</button>
    <button class="chip-btn" onclick="syncDividends()">${ic("refresh", 11)} Sync Div</button>
  </div>`;

  if (cfTab === "sips") {
    const pendEv = sp.events.filter(e => !e.done), doneEv = sp.events.filter(e => e.done);
    const evRow = ev => `<div class="li" onclick="openSIP(${ev.sip.id})">
      <div class="li-ic" style="background:${ev.done ? "#dcf4ee" : "#ece2f7"};color:${ev.done ? "var(--ok)" : "#3c2352"}">${ev.done ? ic("check", 13, 2.5) : ic("clock", 13)}</div>
      <div class="li-m"><b>${esc(ev.sip.name)}</b><div class="sub">${fdShort(ev.d)}${ev.shifted ? ` · moved from ${fdShort(ev.orig)}` : ""} · ${ev.sip.freq}</div></div>
      <div class="li-r"><b class="num" style="color:${ev.done ? "var(--ok)" : "var(--ink)"}">${fm(ev.amt)}</b></div>
    </div>`;
    return `${mbar()}${monthHdr}${switcher}
    <div class="card">
      <div class="row"><span class="kpi-label">Monthly SIP Target</span><b class="num" style="font-size:15px">${fm(sp.total)}</b></div>
      <div class="bar" style="height:8px;margin:7px 0"><i style="width:${sp.pct}%;background:linear-gradient(90deg,var(--sky),#2d9f89)"></i></div>
      <div class="row kpi-sub num">
        <span style="color:var(--ok);font-weight:650">Done: ${fm(sp.doneAmt)} (${sp.doneCnt})</span>
        <span>Pending: <b>${fm(sp.pendAmt)}</b> (${sp.pendCnt})</span>
      </div>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn alt sm" style="flex:1" onclick="logDueSIPAllotments()">Log Due SIPs</button><button class="btn alt sm" style="flex:1" onclick="openHolidays()">Holidays & Offs</button>
        <button class="btn sm" style="flex:1" onclick="openSIP()">${ic("plus", 13, 2.3)} Add SIP</button>
      </div>
    </div>
    ${sp.events.length === 0 ? `<div class="card empty" style="margin-top:10px"><div class="sub">Add monthly, weekly, or fortnightly SIPs to track debits & holiday rollovers.</div></div>` : `
      ${pendEv.length ? `<div class="sec-h"><h2>Pending · ${pendEv.length}</h2><span class="kpi-sub num">${fm(sp.pendAmt)}</span></div><div class="card">${pendEv.map(evRow).join("")}</div>` : ""}
      ${doneEv.length ? `<div class="sec-h"><h2>Done · ${doneEv.length}</h2><span class="kpi-sub num">${fm(sp.doneAmt)}</span></div><div class="card">${doneEv.map(evRow).join("")}</div>` : ""}
    `}`;
  }

  if (cfTab === "cards") {
    const allCardTxns = viewCardAll;
    const keySet = new Set();
    allCardTxns.forEach(x => keySet.add((x.bank || "CARD").toUpperCase() + "|" + (x.last4 || "UNKNOWN")));
    (S.cardSettings || []).forEach(c => { if (c.last4 && cardMatchesView(c.bank, c.last4)) keySet.add((c.bank || "CARD").toUpperCase() + "|" + c.last4); });
    const allKeys = [...keySet].sort();

    const refToday = new Date();
    const cardStats = allKeys.map(k => {
      const [b, l] = k.split("|");
      const cfg = getCardSetting(b, l);
      const bDay = Math.min(28, Math.max(1, +(cfg && cfg.billingDay) || 1));
      const dDay = Math.min(28, Math.max(1, +(cfg && cfg.dueDay) || 20));
      const limit = +(cfg && cfg.limit) || 0;
      const curCyc = cardCycleRange(bDay, refToday, 0);
      const lastCyc = cardCycleRange(bDay, refToday, -1);
      const lastDue = nextDueDateAfter(lastCyc.end, dDay);

      const txnsAll = allCardTxns.filter(x => ((x.bank || "CARD").toUpperCase() + "|" + (x.last4 || "UNKNOWN")) === k);
      const calTxns = txnsAll.filter(x => normMK_(x) === cfMonth);
      const curTxns = txnsAll.filter(x => x.d >= curCyc.start && x.d <= curCyc.end);
      const lastTxns = txnsAll.filter(x => x.d >= lastCyc.start && x.d <= lastCyc.end);

      const sumTx = arr => arr.reduce((o, x) => {
        const a = +x.amt || 0;
        if (x.txnType === "refund" || x.txnType === "credit") { o.ref += a; }
        else {
          o.gross += a;
          if (isUpiCardTxn(x)) o.upi += a; else o.direct += a;
        }
        o.cnt++;
        return o;
      }, { cnt: 0, gross: 0, ref: 0, upi: 0, direct: 0 });

      const cal = sumTx(calTxns); cal.net = cal.gross - cal.ref;
      const cur = sumTx(curTxns); cur.net = cur.gross - cur.ref;
      const lst = sumTx(lastTxns); lst.net = lst.gross - lst.ref;
      const utilPct = limit > 0 ? Math.max(0, (cur.net / limit) * 100) : 0;

      return {
        key: k, bank: b, last4: l,
        label: (cfg && cfg.name) ? cfg.name : (b + " •• " + l),
        member: (cfg && cfg.member) || "",
        hasCfg: !!cfg, bDay, dDay, limit,
        curCyc, lastCyc, lastDue,
        cal, cur, lst, utilPct,
        txnsAll, calTxns, curTxns, lastTxns
      };
    });

    const visibleCards = cardMode === "calendar"
      ? cardStats.filter(c => c.cal.cnt > 0 || c.hasCfg).sort((a, b) => b.cal.net - a.cal.net)
      : cardStats.filter(c => c.cur.cnt > 0 || c.lst.cnt > 0 || c.hasCfg).sort((a, b) => b.cur.net - a.cur.net);

    const activeCards = cardFilter && !allKeys.includes(cardFilter) ? "" : cardFilter;
    const barColors = ["#5b6ef5", "#2d9f89", "#e08e45", "#a855f7", "#0ea5e9"];

    // KPIs
    const calUpiTotal = mCardAll.reduce((s, x) => s + ((x.txnType !== "refund" && x.txnType !== "credit" && isUpiCardTxn(x)) ? (+x.amt || 0) : 0), 0);
    const totalUnbilled = cardStats.reduce((s, c) => s + Math.max(0, c.cur.net), 0);
    const totalLastStmt = cardStats.reduce((s, c) => s + Math.max(0, c.lst.net), 0);
    const peakUtil = cardStats.reduce((m, c) => Math.max(m, c.utilPct), 0);
    const maxCalNet = Math.max(mCardNet, ...visibleCards.map(c => c.cal.net), 1);

    // Filtered transaction list
    let shownCardTxns = [];
    if (cardMode === "calendar") {
      shownCardTxns = mCardAll.filter(x => !activeCards || (((x.bank || "CARD").toUpperCase() + "|" + (x.last4 || "UNKNOWN")) === activeCards));
    } else {
      const targetCards = activeCards ? cardStats.filter(c => c.key === activeCards) : cardStats;
      targetCards.forEach(c => {
        if (cycleScope === "current") shownCardTxns.push(...c.curTxns);
        else if (cycleScope === "last") shownCardTxns.push(...c.lstTxns);
        else shownCardTxns.push(...c.txnsAll);
      });
    }
    shownCardTxns.sort((a, b) => (a.d < b.d ? 1 : -1));
    const shownBankAlerts = mBankAll.slice().sort((a, b) => (String(a.ts || a.d) < String(b.ts || b.d) ? 1 : -1));

    const hiddenUnassigned = (view !== "all" && (S.cardAlerts || []).length > 0 && viewCardAll.length === 0)
      ? `<div class="muted-box" style="margin:6px 0;padding:8px 10px;background:#fff8eb;border:1px solid rgba(217,119,6,.3);font-size:11.5px"><b>${(S.cardAlerts || []).length}</b> card alert${(S.cardAlerts || []).length === 1 ? "" : "s"} found in Sheet, but not assigned to this member yet. Tap <b>Family</b> above, then <b>Edit</b> on each card to assign its member.</div>`
      : "";
    const modeBar = `<div class="seg-lg" style="margin:8px 0">
      <button class="${cardMode === "calendar" ? "on" : ""}" onclick="cardMode='calendar';render()">Month</button>
      <button class="${cardMode === "cycle" ? "on" : ""}" onclick="cardMode='cycle';render()">Cycle</button>
      <button class="${cardMode === "allmonths" ? "on" : ""}" onclick="cardMode='allmonths';render()">All Months</button>
    </div>`;

    const kpiHtml = cardMode === "calendar"
      ? `<div class="grid3">
          <div class="kpi"><span class="kpi-label">Card Spend</span><div class="kpi-val num" style="color:var(--bad)">${fc(Math.max(0, mCardNet))}</div><div class="kpi-sub">${mCardAll.length} txn${mCardAll.length === 1 ? "" : "s"}</div></div>
          <div class="kpi"><span class="kpi-label">RuPay UPI</span><div class="kpi-val num">${fc(calUpiTotal)}</div><div class="kpi-sub">${mCardNet > 0 ? Math.round((calUpiTotal / mCardNet) * 100) : 0}% of card</div></div>
          <div class="kpi"><span class="kpi-label">Bank SMS</span><div class="kpi-val num">${mBankAll.length}</div><div class="kpi-sub">${monthLbl(cfMonth)}</div></div>
        </div>`
      : `<div class="grid3">
          <div class="kpi"><span class="kpi-label">Unbilled</span><div class="kpi-val num" style="color:var(--bad)">${fc(totalUnbilled)}</div><div class="kpi-sub">Current cycle</div></div>
          <div class="kpi"><span class="kpi-label">Last Stmt</span><div class="kpi-val num">${fc(totalLastStmt)}</div><div class="kpi-sub">Closed cycle</div></div>
          <div class="kpi"><span class="kpi-label">Peak Util.</span><div class="kpi-val num" style="color:${peakUtil > 70 ? "var(--bad)" : peakUtil > 30 ? "#d97706" : "var(--ok)"}">${cardStats.some(c => c.limit > 0) ? Math.round(peakUtil) + "%" : "—"}</div><div class="kpi-sub">${cardStats.some(c => c.limit > 0) ? "Keep < 30%" : "Set limit"}</div></div>
        </div>`;

    const cardsListHtml = visibleCards.length ? visibleCards.map((c, i) => {
      const isSel = activeCards === c.key;
      const selStyle = isSel ? "background:rgba(91,110,245,.07);border-radius:10px;padding:9px 8px;margin:0 -4px" : "";
      if (cardMode === "calendar") {
        const pct = Math.max(0, Math.min(100, (c.cal.net / maxCalNet) * 100));
        return `<div class="li" style="cursor:pointer;${selStyle}" onclick="cardFilter=(cardFilter==='${esc(c.key)}'?'':'${esc(c.key)}');render()">
          <div class="li-m">
            <div class="row">
              <div style="display:flex;align-items:center;gap:6px;min-width:0">
                <b style="font-size:13px">${esc(c.label)}</b>
                ${c.member ? `<span class="badge" style="font-size:9.5px;padding:1px 6px">${esc(c.member)}</span>` : ""}
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <b class="num" style="font-size:13px">${fm(c.cal.net)}</b>
                <button class="link-btn" style="padding:0;font-size:11px" onclick="event.stopPropagation();openCardSet('${esc(c.bank)}','${esc(c.last4)}')">Edit</button>
              </div>
            </div>
            <div class="bar" style="height:6px;margin:5px 0"><i style="width:${pct.toFixed(1)}%;background:${barColors[i % barColors.length]}"></i></div>
            <div class="sub">${c.bank} •• ${c.last4} · ${c.cal.cnt} txn${c.cal.cnt === 1 ? "" : "s"}${c.cal.upi > 0 ? ` · UPI ${fc(c.cal.upi)}` : ""}${c.cal.ref > 0 ? ` · Ref −${fc(c.cal.ref)}` : ""}</div>
          </div>
        </div>`;
      } else {
        const uCol = c.utilPct > 70 ? "var(--bad)" : c.utilPct > 30 ? "#d97706" : "var(--ok)";
        return `<div class="li" style="cursor:pointer;${selStyle}" onclick="cardFilter=(cardFilter==='${esc(c.key)}'?'':'${esc(c.key)}');render()">
          <div class="li-m">
            <div class="row">
              <div style="display:flex;align-items:center;gap:6px;min-width:0">
                <b style="font-size:13px">${esc(c.label)}</b>
                ${c.member ? `<span class="badge" style="font-size:9.5px;padding:1px 6px">${esc(c.member)}</span>` : ""}
              </div>
              <button class="link-btn" style="padding:0;font-size:11px" onclick="event.stopPropagation();openCardSet('${esc(c.bank)}','${esc(c.last4)}')">${c.hasCfg ? "Edit cycle" : "Set cycle"}</button>
            </div>
            <div class="row" style="margin-top:5px;font-size:11.5px">
              <span class="sub">Current (${fdShort(c.curCyc.start)} – ${fdShort(c.curCyc.end)})</span>
              <b class="num" style="color:var(--bad)">${fm(c.cur.net)}</b>
            </div>
            <div class="row" style="margin-top:3px;font-size:11.5px">
              <span class="sub">Last stmt (${fdShort(c.lastCyc.start)} – ${fdShort(c.lastCyc.end)}) · Due ${fdShort(c.lastDue)}</span>
              <b class="num">${fm(c.lst.net)}</b>
            </div>
            ${c.limit > 0 ? `<div class="bar" style="height:6px;margin:6px 0 3px"><i style="width:${Math.min(100, c.utilPct).toFixed(1)}%;background:${uCol}"></i></div>
            <div class="sub" style="display:flex;justify-content:space-between"><span>Utilization <b style="color:${uCol}">${c.utilPct.toFixed(1)}%</b></span><span>Limit ${fc(c.limit)}</span></div>`
            : `<div class="sub" style="margin-top:4px;font-size:10.5px">Billing day ${c.bDay} · Due day ${c.dDay} · Tap <b>Set cycle</b> to add credit limit</div>`}
          </div>
        </div>`;
      }
    }).join("") : `<div class="empty" style="padding:14px 8px"><div class="sub">No credit card alerts assigned to this member yet. Switch to <b>Family</b> and tap <b>Edit</b> on each card to assign its member.</div></div>`;

    const cycFilterChips = cardMode === "cycle" ? `<div class="chips" style="margin:6px 0 2px">
      <button class="chip-btn ${cycleScope === "current" ? "on" : ""}" onclick="cycleScope='current';render()">Current Cycle</button>
      <button class="chip-btn ${cycleScope === "last" ? "on" : ""}" onclick="cycleScope='last';render()">Last Statement</button>
      <button class="chip-btn ${cycleScope === "all" ? "on" : ""}" onclick="cycleScope='all';render()">All</button>
    </div>` : "";

    if (cardMode === "allmonths") {
      const combined = [];
      if (allTxKind === "all" || allTxKind === "cards") {
        viewCardAll.forEach(x => {
          const mk = normMK_(x) || "Unknown";
          const isRef = x.txnType === "refund" || x.txnType === "credit";
          combined.push({
            mk, sortKey: String(x.d || "") + " 00:00:00", kind: "card",
            title: x.merchant || x.subject || (x.bank + " Card Txn"),
            sub: `${fdShort(x.d)} · ${esc(x.bank)} •• ${esc(x.last4)}${isUpiCardTxn(x) ? ` <span class="badge" style="font-size:9px;padding:1px 5px;vertical-align:1px">UPI</span>` : ""}`,
            amt: +x.amt || 0, isIn: isRef, isOut: !isRef, icName: isRef ? "check" : "card"
          });
        });
      }
      if (allTxKind === "all" || allTxKind === "bank") {
        viewBankAll.forEach(x => {
          const dt = String(x.d || (x.ts || "").slice(0, 10));
          const mk = dt.slice(0, 7) || "Unknown";
          const isCr = x.txnType === "credit", isDb = x.txnType === "debit";
          combined.push({
            mk, sortKey: String(x.ts || dt), kind: "bank",
            title: `${x.bank || "BANK"}${x.last4 ? " •• " + x.last4 : ""} UPI/SMS`,
            sub: `${dt ? fdShort(dt) : ""}${x.ts && x.ts.length >= 16 ? " " + x.ts.slice(11, 16) : ""}${x.member ? " · " + esc(x.member) : ""}${x.bal > 0 ? " · Bal " + fm(x.bal) : ""}`,
            amt: +x.amt || 0, isIn: isCr, isOut: isDb, icName: "bank"
          });
        });
      }
      const byMK = {};
      combined.forEach(t => { (byMK[t.mk] = byMK[t.mk] || []).push(t); });
      const mks = Object.keys(byMK).sort().reverse();
      const totalCardNetAll = viewCardAll.reduce((s, x) => s + (x.txnType === "refund" || x.txnType === "credit" ? -(+x.amt || 0) : (+x.amt || 0)), 0);
      const totalBankDebitAll = viewBankAll.reduce((s, x) => s + (x.txnType === "debit" ? (+x.amt || 0) : 0), 0);

      const groupsHtml = mks.length ? mks.map(mk => {
        const items = byMK[mk].sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));
        const mCard = items.filter(t => t.kind === "card").reduce((s, t) => s + (t.isIn ? -t.amt : t.amt), 0);
        const mBankD = items.filter(t => t.kind === "bank" && t.isOut).reduce((s, t) => s + t.amt, 0);
        const mLabel = /^\d{4}-\d{2}$/.test(mk) ? monthLbl(mk) : mk;
        return `<div class="sec-h"><h2>${esc(mLabel)} · ${items.length}</h2><span class="kpi-sub num">${mCard > 0 ? "Card " + fc(mCard) : ""}${mCard > 0 && mBankD > 0 ? " · " : ""}${mBankD > 0 ? "UPI " + fc(mBankD) : ""}</span></div>
        <div class="card">${items.map(t => `<div class="li" style="cursor:default">
          <div class="li-ic" style="background:${t.isIn ? "#dcf4ee" : t.kind === "card" ? "#ffe8ee" : "#eef2ff"};color:${t.isIn ? "var(--ok)" : t.isOut ? "var(--bad)" : "var(--ink)"}">${ic(t.icName, 13)}</div>
          <div class="li-m"><b>${esc(t.title)}</b><div class="sub">${t.sub}</div></div>
          <div class="li-r"><b class="num" style="color:${t.isIn ? "var(--ok)" : t.isOut ? "var(--bad)" : "var(--ink)"}">${t.isIn ? "+" : t.isOut ? "−" : ""}${fm(t.amt)}</b></div>
        </div>`).join("")}</div>`;
      }).join("") : `<div class="card empty" style="padding:18px 8px"><div class="sub">No card or UPI transactions found for this member yet.</div></div>`;

      return `${mbar()}${switcher}${modeBar}
      <div class="grid3">
        <div class="kpi"><span class="kpi-label">Months</span><div class="kpi-val num">${mks.length}</div><div class="kpi-sub">${combined.length} txns</div></div>
        <div class="kpi"><span class="kpi-label">Card Total</span><div class="kpi-val num" style="color:var(--bad)">${fc(Math.max(0, totalCardNetAll))}</div><div class="kpi-sub">All months</div></div>
        <div class="kpi"><span class="kpi-label">UPI Debits</span><div class="kpi-val num">${fc(totalBankDebitAll)}</div><div class="kpi-sub">All months</div></div>
      </div>
      <div class="chips" style="margin:8px 0">
        <button class="chip-btn ${allTxKind === "all" ? "on" : ""}" onclick="allTxKind='all';render()">All</button>
        <button class="chip-btn ${allTxKind === "cards" ? "on" : ""}" onclick="allTxKind='cards';render()">Credit Cards</button>
        <button class="chip-btn ${allTxKind === "bank" ? "on" : ""}" onclick="allTxKind='bank';render()">Bank UPI / SMS</button>
        <button class="chip-btn" onclick="syncCardAlertsUI()">${ic("refresh", 11)} Sync Gmail</button>
      </div>
      ${groupsHtml}`;
    }

    return `${mbar()}${cardMode === "calendar" ? monthHdr : ""}${switcher}${modeBar}${hiddenUnassigned}${kpiHtml}

    <div class="btn-row" style="margin:8px 0">
      <button class="btn alt sm" style="flex:1" onclick="syncCardAlertsUI()">${ic("refresh", 12)} Sync Gmail Cards</button>
      <button class="btn alt sm" style="flex:1" onclick="pull();toast('Refreshed from Sheet')">${ic("refresh", 12)} Refresh Sheet</button>
    </div>

    <div class="sec-h"><h2>${cardMode === "calendar" ? "Card-Wise Spend · " + monthLbl(cfMonth) : "Cards & Billing Cycles"}</h2>${activeCards ? `<button class="link-btn" style="padding:0;font-size:11px" onclick="cardFilter='';render()">Show all</button>` : `<span class="kpi-sub">${visibleCards.length} card${visibleCards.length === 1 ? "" : "s"}</span>`}</div>
    <div class="card">${cardsListHtml}</div>

    <div class="sec-h"><h2>Card Transactions${activeCards ? " · " + esc(activeCards.replace("|", " •• ")) : ""} (${shownCardTxns.length})</h2></div>
    ${cycFilterChips}
    <div class="card">
      ${shownCardTxns.length ? shownCardTxns.map(x => {
        const isRef = x.txnType === "refund" || x.txnType === "credit";
        const isUpi = isUpiCardTxn(x);
        const label = x.merchant || x.subject || (x.bank + " Card Txn");
        return `<div class="li" style="cursor:default">
          <div class="li-ic" style="background:${isRef ? "#dcf4ee" : "#ffe8ee"};color:${isRef ? "var(--ok)" : "var(--bad)"}">${ic(isRef ? "check" : "card", 13)}</div>
          <div class="li-m"><b>${esc(label)}</b><div class="sub">${fdShort(x.d)} · ${esc(x.bank)} •• ${esc(x.last4)}${isUpi ? ` <span class="badge" style="font-size:9px;padding:1px 5px;vertical-align:1px">UPI</span>` : ""}</div></div>
          <div class="li-r"><b class="num" style="color:${isRef ? "var(--ok)" : "var(--bad)"}">${isRef ? "+" : "−"}${fm(x.amt)}</b></div>
        </div>`;
      }).join("") : `<div class="empty" style="padding:14px 8px"><div class="sub">No card transactions found for this filter.</div></div>`}
    </div>

    ${(() => {
      const gapMap = detectBankAlertGaps(viewBankAll);
      const shownGaps = shownBankAlerts.filter(x => gapMap.has(x)).length;
      const banner = shownGaps > 0
        ? `<div class="muted-box" style="margin:0 0 6px;padding:7px 10px;background:#fff8eb;border:1px solid rgba(217,119,6,.35);font-size:11px;color:#92400e"><b>⚠ ${shownGaps} balance gap${shownGaps === 1 ? "" : "s"} detected</b> — likely a skipped SMS when multiple alerts arrived together.</div>`
        : "";
      return `<div class="sec-h"><h2>Bank UPI / SMS Alerts (${shownBankAlerts.length})</h2></div>${banner}
    <div class="card">
      ${shownBankAlerts.length ? shownBankAlerts.map(x => {
        const isCr = x.txnType === "credit";
        const isDb = x.txnType === "debit";
        const gap = gapMap.get(x);
        const gapBadge = gap !== undefined
          ? ` <span class="badge" style="background:#fef3c7;color:#92400e;font-size:9.5px;padding:1px 5px;vertical-align:1px">⚠ Gap ${gap > 0 ? "+" : "−"}${fm(Math.abs(gap))}</span>`
          : "";
        const sub = `${x.d ? fdShort(x.d) : ""}${x.ts && x.ts.length >= 16 ? " " + x.ts.slice(11, 16) : ""}${x.member ? " · " + esc(x.member) : ""}${x.bal > 0 ? " · Bal " + fm(x.bal) : ""}`;
        return `<div class="li" style="cursor:default;${gap !== undefined ? "border-left:3px solid #d97706;padding-left:9px" : ""}">
          <div class="li-ic" style="background:${isCr ? "#dcf4ee" : "#eef2ff"};color:${isCr ? "var(--ok)" : "var(--ink)"}">${ic("bank", 13)}</div>
          <div class="li-m"><b>${esc(x.bank || "BANK")}${x.last4 ? " •• " + esc(x.last4) : ""}</b>${gapBadge}<div class="sub">${sub}</div></div>
          <div class="li-r"><b class="num" style="color:${isCr ? "var(--ok)" : isDb ? "var(--bad)" : "var(--ink)"}">${isCr ? "+" : isDb ? "−" : ""}${fm(x.amt)}</b></div>
        </div>`;
      }).join("") : `<div class="empty" style="padding:14px 8px"><div class="sub">No bank SMS alerts logged for ${monthLbl(cfMonth)} yet.</div></div>`}
    </div>`;
    })()}`;
  }

  if (cfTab === "entries") {
    const rows = mc.items.slice().sort((a, b) => a.d < b.d ? 1 : -1).map(c => {
      const T = CF_TYPES[c.type] || CF_TYPES.other_exp;
      const h = c.hid ? S.holds.find(x => x.id == c.hid) : null;
      return `<div class="li" style="cursor:default">
        <div class="li-ic" style="background:${T.bg};color:${T.col}">${ic(T.ic, 14)}</div>
        <div class="li-m" onclick="openCF(${c.id})" style="cursor:pointer">
          <b>${esc(c.cat || T.label)}</b>
          <div class="sub">${fdShort(c.d)}${h ? " · " + esc(h.name) : ""}${c.note ? " · " + esc(c.note) : ""}</div>
        </div>
        <div class="li-r" style="display:flex;align-items:center;gap:6px">
          <b class="num" style="color:${T.dir === "in" ? "var(--ok)" : "var(--ink)"}">${T.dir === "in" ? "+" : "−"}${fm(c.amt)}</b>
          ${c.type === "cc_bill" ? `<button class="btn ${c.status === "paid" ? "alt" : "ok"} sm" style="padding:3px 7px;font-size:10.5px" onclick="toggleCFPaid(${c.id})">${c.status === "paid" ? "Paid" : "Pay"}</button>` : ""}
        </div>
      </div>`;
    }).join("");
    return `${mbar()}${monthHdr}${switcher}${quickChips}
    <div class="card">${rows || `<div class="empty" style="padding:18px 8px"><div class="sub">No entries for ${monthLbl(cfMonth)}.</div></div>`}</div>`;
  }

  return `${mbar()}${monthHdr}${switcher}
  <div class="grid3">
    <div class="kpi"><span class="kpi-label">Income</span><div class="kpi-val num" style="color:var(--ok)">${fc(mc.inc)}</div><div class="kpi-sub">Salary & div</div></div>
    <div class="kpi"><span class="kpi-label">Outflow</span><div class="kpi-val num" style="color:var(--bad)">${fc(mc.out)}</div><div class="kpi-sub">${mc.cardCnt > 0 ? "Direct + Cards" : "Bills & UPI"}</div></div>
    <div class="kpi"><span class="kpi-label">Saved</span><div class="kpi-val num">${fc(mc.saved)}</div><div class="kpi-sub">${mc.rate}% rate</div></div>
  </div>
  <div class="card" style="margin-top:8px">
    <div class="row kpi-sub" style="margin-bottom:5px"><span>Income vs Outflow</span><span>Div YTD: <b class="num">${fc(ytdDiv)}</b>${estDiv > 0 ? ` · Est ${fc(estDiv)}/yr` : ""}</span></div>
    <div class="bar-stack" style="height:8px"><i style="width:${ratioIn}%;background:#2d9f89"></i><i style="width:${100 - ratioIn}%;background:#ffafcc"></i></div>
    ${mc.cardCnt > 0 ? `<div class="sub" style="margin-top:6px;font-size:10.5px">Outflow breakdown: Direct <b>${fc(mc.directOut)}</b> + Cards <b>${fc(mc.cardSpend)}</b> (${mc.cardCnt} txns)${mc.ccBill > 0 ? ` · Card bill ${fc(mc.ccBill)} excluded to prevent double-counting` : ""}</div>` : ""}
  </div>
  <div class="card" style="margin-top:8px;border-color:${isSurp ? "rgba(15,118,110,.22)" : "rgba(190,18,60,.28)"};background:${isSurp ? "#f5fcfb" : "#fff7f9"}">
    <div class="row">
      <div>
        <span class="kpi-label">Bank Balance Check</span>
        <div style="font-size:18px;font-weight:760;color:${isSurp ? "var(--ok)" : "var(--bad)"};line-height:1.2" class="num">${isSurp ? "Surplus " : "Short "}${fm(Math.abs(pl.nowGap))}</div>
      </div>
      <span class="badge ${isSurp ? "ok" : "bad"}" style="font-size:10.5px">${isSurp ? "Covered" : "Top up"}</span>
    </div>
    <div class="muted-box" style="margin-top:8px;font-size:11.5px;padding:8px 10px;background:rgba(255,255,255,.8)">
      <div class="row"><span>Bank balance</span><b class="num">${fm(pl.bankBal)}</b></div>
      ${pl.pendInc > 0 ? `<div class="row" style="margin-top:3px"><span>Upcoming income</span><b class="num" style="color:var(--ok)">+${fm(pl.pendInc)}</b></div>` : ""}
      <div class="row" style="margin-top:3px"><span>Pending SIPs (${sp.pendCnt})</span><b class="num">−${fm(sp.pendAmt)}</b></div>
      <div class="row" style="margin-top:3px"><span>Remaining EMIs</span><b class="num">−${fm(pl.remEmi)}</b></div>
      <div class="row" style="margin-top:3px"><span>Unpaid Card Bills</span><b class="num">−${fm(pl.ccDue)}</b></div>
    </div>
    <div class="sub" style="margin-top:6px;font-size:10.5px">Month plan: Income <b>${fc(pl.inc)}</b> vs Commitments <b>${fc(pl.totalCommitted)}</b> (${pl.monthNet >= 0 ? "+" + fc(pl.monthNet) : "−" + fc(-pl.monthNet)})${pl.paidInc > 0 ? " · Paid income in bank" : ""}${(() => { const br = (S.bills || []).reduce((a, b) => a + (+b.amt || 0), 0) / 12; return br > 0 ? ` · Annual bills reserve: <b>${fc(br)}/mo</b>` : ""; })()}</div>
  </div>
  <div class="card" style="margin-top:8px;cursor:pointer" onclick="cfTab='sips';render()">
    <div class="row"><b style="font-size:12.5px">Monthly SIP Progress</b><span class="link-btn" style="padding:0;font-size:11.5px">${sp.pct}% · View ›</span></div>
    <div class="bar" style="height:7px;margin:6px 0"><i style="width:${sp.pct}%;background:linear-gradient(90deg,var(--sky),#2d9f89)"></i></div>
    <div class="row kpi-sub num">
      <span style="color:var(--ok);font-weight:600">Done ${fc(sp.doneAmt)} (${sp.doneCnt})</span>
      <span>Pending <b>${fc(sp.pendAmt)}</b> (${sp.pendCnt})</span>
    </div>
  </div>
  <div class="card" style="margin-top:8px;cursor:pointer" onclick="cfTab='cards';render()">
    <div class="row"><b style="font-size:12.5px">Card Spend · ${monthLbl(cfMonth)}</b><span class="link-btn" style="padding:0;font-size:11.5px">${mCardAll.length} txns · View ›</span></div>
    <div class="row" style="margin-top:4px"><span class="sub">${mBankAll.length} Bank UPI SMS alert${mBankAll.length === 1 ? "" : "s"}</span><b class="num" style="color:${mCardNet > 0 ? "var(--bad)" : "var(--ink)"}">${fm(Math.max(0, mCardNet))}</b></div>
  </div>
  ${quickChips}`;
}
function syncCardAlertsUI() {
  if (!GS) { toast("Connect Google Sheet first"); return; }
  toast("Scanning Gmail for card alerts…");
  srv("syncCardAlerts", 45).then(res => {
    if (!res || !res.ok) { toast((res && res.error) || "Sync failed"); return; }
    toast(`Synced · +${res.added || 0} new card alert${(res.added || 0) === 1 ? "" : "s"}`);
    pull();
  }).catch(err => toast("Sync error: " + (err && err.message || err)));
}
function isUpiCardTxn(x) {
  return /\b(upi|rupay)\b/i.test(String((x.merchant || "") + " " + (x.subject || "")));
}
function fmtYMD_(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}
function cardCycleRange(billingDay, refDate, offsetCycles) {
  const bd = Math.min(28, Math.max(1, parseInt(billingDay, 10) || 1));
  const ref = refDate instanceof Date ? new Date(refDate.getTime()) : new Date();
  let endY = ref.getFullYear(), endM = ref.getMonth();
  if (ref.getDate() > bd) endM += 1;
  endM += (offsetCycles || 0);
  const end = new Date(endY, endM, bd);
  const prevEnd = new Date(endY, endM - 1, bd);
  const start = new Date(prevEnd.getFullYear(), prevEnd.getMonth(), prevEnd.getDate() + 1);
  return { start: fmtYMD_(start), end: fmtYMD_(end) };
}
function nextDueDateAfter(cycleEndYMD, dueDay) {
  const dd = Math.min(28, Math.max(1, parseInt(dueDay, 10) || 20));
  const parts = String(cycleEndYMD || "").split("-").map(Number);
  const end = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  let y = end.getFullYear(), m = end.getMonth();
  if (dd <= end.getDate()) m += 1;
  return fmtYMD_(new Date(y, m, dd));
}
function openCardSet(bank, last4) {
  const existing = getCardSetting(bank, last4);
  dr = existing ? { ...existing } : { bank: String(bank || "CARD").toUpperCase(), last4: String(last4 || ""), name: "", billingDay: 15, dueDay: 5, limit: "", member: "" };
  sheet = "cardset";
  render();
}
function vCardSet() {
  const memOpts = [`<option value="">—</option>`].concat((S.mems || []).map(m => `<option value="${esc(m.name)}" ${dr.member === m.name ? "selected" : ""}>${esc(m.name)}</option>`)).join("");
  return sheetWrap(`Card Settings · ${esc(dr.bank)} •• ${esc(dr.last4)}`, `
    <div class="field"><label>Card Nickname</label><input id="cs_name" value="${esc(dr.name || "")}" placeholder="e.g. HDFC Tata Neu RuPay"></div>
    <div class="grid2" style="gap:8px">
      <div class="field"><label>Statement / Billing Day (1–28)</label><input id="cs_bday" type="number" min="1" max="28" value="${dr.billingDay || 15}"></div>
      <div class="field"><label>Payment Due Day (1–28)</label><input id="cs_dday" type="number" min="1" max="28" value="${dr.dueDay || 5}"></div>
    </div>
    <div class="grid2" style="gap:8px">
      <div class="field"><label>Credit Limit (${esc(S.cur || "₹")})</label><input id="cs_lim" type="number" value="${dr.limit || ""}" placeholder="e.g. 200000"></div>
      <div class="field"><label>Member</label><select id="cs_mem">${memOpts}</select></div>
    </div>
    <button class="btn" style="margin-top:12px" onclick="saveCardSet()">Save Card Settings</button>`);
}
function saveCardSet() {
  if (!Array.isArray(S.cardSettings)) S.cardSettings = [];
  const obj = {
    bank: String(dr.bank || "CARD").toUpperCase(),
    last4: String(dr.last4 || "").trim(),
    name: ($("#cs_name").value || "").trim(),
    billingDay: Math.min(28, Math.max(1, parseInt($("#cs_bday").value, 10) || 15)),
    dueDay: Math.min(28, Math.max(1, parseInt($("#cs_dday").value, 10) || 5)),
    limit: Math.max(0, +$("#cs_lim").value || 0),
    member: ($("#cs_mem").value || "").trim()
  };
  const idx = S.cardSettings.findIndex(c => String(c.bank || "").toUpperCase() === obj.bank && String(c.last4 || "") === obj.last4);
  if (idx >= 0) S.cardSettings[idx] = obj; else S.cardSettings.push(obj);
  sheet = null; save(); toast("Card settings saved"); render();
}
function toggleCFPaid(id) {
  const c = S.cf.find(x => x.id == id); if (!c) return;
  c.status = c.status === "paid" ? "unpaid" : "paid";
  save(); toast(c.status === "paid" ? "Marked Paid" : "Marked Unpaid"); render();
}

