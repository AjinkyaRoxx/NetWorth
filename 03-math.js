// ---------- Valuation Engines ----------
function r24() {
  if (S.manual > 0) return S.manual;
  return RATE && RATE.gram24 ? RATE.gram24 * (1 + (S.adj || 0) / 100) : null;
}

function getRateFromList(list, dateStr, fallback) {
  const sorted = (list || []).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (!sorted.length) return fallback;
  let r = +sorted[0].r;
  for (const item of sorted) { if (item.d <= dateStr) r = +item.r; else break; }
  return r;
}
function getSchemeRate(type, dateStr) {
  return getRateFromList((S.rates && S.rates[type]) || [], dateStr, type === "ssy" ? 8.2 : type === "epf" ? 8.25 : 7.1);
}

// PPF / SSY / EPF monthly compounding engine (compounds annually March 31)
function calcScheme(h, asOfStr = TK) {
  const anchor = +h.anchorBal || +h.cost || 0;
  if (!h.startDate || anchor <= 0) return null;
  const start = new Date(h.startDate + "T00:00"), end = new Date(asOfStr + "T00:00");
  if (end < start) return { total: anchor, balance: anchor, accrued: 0, contribs: 0, activeRate: getSchemeRate(h.type, asOfStr) };
  const contribs = Array.isArray(h.contribs) ? h.contribs.filter(c => c && c.d && +c.a > 0) : [];
  let bal = anchor, accrued = 0, totalAdded = 0, y = start.getFullYear(), m = start.getMonth(), ey = end.getFullYear(), em = end.getMonth(), first = true;
  let activeRate = getSchemeRate(h.type, h.startDate);
  while (y < ey || (y === ey && m <= em)) {
    const pfx = y + "-" + String(m + 1).padStart(2, "0");
    activeRate = getSchemeRate(h.type, pfx + "-15");
    contribs.forEach(c => { if (c.d.startsWith(pfx) && c.d > h.startDate && c.d <= asOfStr) { bal += +c.a; totalAdded += +c.a; } });
    const dim = new Date(y, m + 1, 0).getDate();
    const factor = first ? Math.max(0, (dim - start.getDate()) / dim) : (y === ey && m === em) ? Math.min(1, end.getDate() / dim) : 1;
    first = false;
    accrued += bal * (activeRate / 100 / 12) * factor;
    if (m === 2 && !(y === ey && m === em && end.getDate() < 31)) { bal += accrued; accrued = 0; }
    m++; if (m > 11) { m = 0; y++; }
  }
  return { total: bal + accrued, balance: bal, accrued, contribs: totalAdded, activeRate };
}

// FD compounding engine
function calcFD(h, asOfStr = TK) {
  const P = +h.anchorBal || +h.cost || 0;
  if (P <= 0 || !h.rate || !h.startDate) return null;
  const start = new Date(h.startDate + "T00:00"), today = new Date(asOfStr + "T00:00");
  const endCap = h.mat ? new Date(h.mat + "T00:00") : today;
  const end = today < endCap ? today : endCap;
  const t = Math.max(0, (end - start) / 864e5) / 365;
  const r = +h.rate / 100, comp = h.comp || "q";
  if (comp === "payout" || comp === "payout_q" || comp === "payout_m") {
    const isMo = comp === "payout_m";
    let nextP, perPayout;
    if (isMo) {
      // Calendar month-end payout
      const base = today >= start ? today : start;
      nextP = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      if (nextP < today) nextP = new Date(base.getFullYear(), base.getMonth() + 2, 0);
      const qStart = new Date(nextP.getFullYear(), nextP.getMonth(), 1);
      const effStart = start > qStart ? start : qStart;
      const effEnd = (h.mat && endCap < nextP) ? endCap : nextP;
      const dCount = Math.max(0, (effEnd - effStart) / 864e5 + 1);
      perPayout = (effStart.getTime() === qStart.getTime() && (!h.mat || nextP <= endCap))
        ? (P * r / 12) : (P * r * dCount / 365);
    } else {
      // Indian Financial Year quarter-end payouts: 30 Jun, 30 Sep, 31 Dec, 31 Mar
      const qEnds = [[2, 31], [5, 30], [8, 30], [11, 31]]; // [monthIndex, lastDay]
      const base = today >= start ? today : start;
      nextP = null;
      for (let yr = base.getFullYear(); yr <= base.getFullYear() + 1 && !nextP; yr++) {
        for (const [qm, qd] of qEnds) {
          const cand = new Date(yr, qm, qd);
          if (cand >= base) { nextP = cand; break; }
        }
      }
      // Compute exact FY quarter start for pro-rating mid-quarter start or maturity
      const qStart = new Date(nextP.getFullYear(), nextP.getMonth() - 2, 1);
      const effStart = start > qStart ? start : qStart;
      const effEnd = (h.mat && endCap < nextP) ? endCap : nextP;
      const dCount = Math.max(0, (effEnd - effStart) / 864e5 + 1);
      const isFullQtr = effStart.getTime() === qStart.getTime() && effEnd.getTime() === nextP.getTime();
      perPayout = isFullQtr ? (P * r / 4) : (P * r * dCount / 365);
    }
    const finalEnd = (h.mat && endCap < nextP) ? endCap : nextP;
    const nextPayoutDate = (h.mat && today >= endCap) ? "" : ymd(finalEnd);
    return {
      total: P, principal: P, interest: P * r * t,
      perPayout, payoutFreq: isMo ? "mo" : "qtr", nextPayoutDate,
      matured: h.mat && today >= endCap, isPayout: true
    };
  }
  if (comp === "s") { const int = P * r * t; return { total: P + int, principal: P, interest: int, matured: h.mat && today >= endCap }; }
  const n = comp === "m" ? 12 : comp === "y" ? 1 : 4;
  const tot = P * Math.pow(1 + r / n, n * t);
  return { total: tot, principal: P, interest: tot - P, matured: h.mat && today >= endCap };
}

// SGB valuation + 2.5% coupon
function calcSGB(h) {
  const rate = r24(), units = +h.grams || 0;
  const val = rate && units > 0 ? units * rate : null;
  const ip = +h.issuePrice || (units > 0 && h.cost > 0 ? h.cost / units : 0);
  const annualCoupon = ip > 0 && units > 0 ? units * ip * 0.025 : 0;
  return { val, annualCoupon, ip };
}

// True Day-by-Day Daily Reducing Balance Loan Ledger (matches Indian bank statements)
// Daily interest = bal * (activeRoI / 100 / 365), accumulated and posted at month-end.
// Disbursements, EMI day, prepayments, and floating RoI changes apply on their exact dates.
function calcLoan(h, asOfStr = TK) {
  const disb = (Array.isArray(h.disb) ? h.disb : []).filter(x => x && x.d && +x.a > 0).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (!disb.length) return null;
  const rates = (Array.isArray(h.loanRates) ? h.loanRates : []).filter(x => x && x.d && +x.r > 0).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  if (!rates.length && h.rate > 0) rates.push({ d: disb[0].d, r: +h.rate });
  const prepays = (Array.isArray(h.prepays) ? h.prepays : []).filter(x => x && x.d && +x.a > 0);
  const emis = (Array.isArray(h.loanEmis) ? h.loanEmis : []).filter(x => x && x.d && +x.a > 0).slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  if (!emis.length && h.emi > 0) emis.push({ d: disb[0].d, a: +h.emi });
  let emi = emis.length ? (+emis[0].a || 0) : (+h.emi || 0);
  const emiDay = Math.min(28, Math.max(1, +h.emiDay || 5));

  // Index events by YYYY-MM-DD for O(1) daily lookup
  const disbMap = {}, prepMap = {};
  disb.forEach(x => { disbMap[x.d] = (disbMap[x.d] || 0) + (+x.a); });
  prepays.forEach(x => { prepMap[x.d] = (prepMap[x.d] || 0) + (+x.a); });

  const start = new Date(disb[0].d + "T00:00");
  const end = new Date(asOfStr + "T00:00");
  let d = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let bal = 0, accruedMo = 0, totalDisb = 0, totalPrepaid = 0, totalIntPaid = 0;
  let lastMoInt = 0, lastMoPrin = 0, activeRate = getRateFromList(rates, disb[0].d, +h.rate || 8.5);
  let rIdx = 0, eIdx = 0;
  while (rIdx + 1 < rates.length && rates[rIdx + 1].d <= disb[0].d) rIdx++;
  while (eIdx + 1 < emis.length && emis[eIdx + 1].d <= disb[0].d) eIdx++;
  emi = +emis[eIdx]?.a || emi;

  const curYM = asOfStr.slice(0, 7);
  let guard = 0;
  while (d <= end && guard < 18500) {
    const ds = ymd(d);
    const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const isMonthEnd = d.getDate() === dim;
    while (rIdx + 1 < rates.length && rates[rIdx + 1].d <= ds) { rIdx++; }
    activeRate = +rates[rIdx]?.r || activeRate;
    while (eIdx + 1 < emis.length && emis[eIdx + 1].d <= ds) { eIdx++; }
    if (emis[eIdx] && +emis[eIdx].a > 0) emi = +emis[eIdx].a;

    if (disbMap[ds]) { bal += disbMap[ds]; totalDisb += disbMap[ds]; }

    // Daily reducing balance (Indian banks):
    // H1 (days 1..emiDay-1) accrues into accruedMo WITHOUT adding to bal.
    // On emiDay, EMI reduces principal (bal) directly; H2 (emiDay..monthEnd) does NOT compound H1 interest.
    // Total month interest (H1 + H2) is posted to bal once at month-end.
    if ((bal > 0 || accruedMo > 0) && d.getDate() === emiDay && emi > 0) {
      if (bal + accruedMo <= emi) {
        const pay = bal + accruedMo;
        const prinPortion = Math.max(0, pay - accruedMo);
        bal = 0;
        accruedMo = 0;
        if (ds.slice(0, 7) === curYM || lastMoPrin === 0) { lastMoPrin = prinPortion; }
      } else {
        const pay = Math.min(bal, emi);
        bal = Math.max(0, bal - pay);
        if (ds.slice(0, 7) === curYM || lastMoPrin === 0) { lastMoPrin = pay; }
      }
    }
    if (prepMap[ds] && bal > 0) {
      const pp = Math.min(bal, prepMap[ds]);
      bal = Math.max(0, bal - pp);
      totalPrepaid += pp;
    }

    const dailyInt = bal > 0 ? bal * (activeRate / 100 / 365) : 0;
    accruedMo += dailyInt;
    totalIntPaid += dailyInt;

    if (isMonthEnd) {
      lastMoInt = Math.max(lastMoInt, accruedMo);
      if (ds.slice(0, 7) === curYM) lastMoInt = accruedMo;
      bal += accruedMo;
      accruedMo = 0;
    }
    d.setDate(d.getDate() + 1);
    guard++;
  }

  const outstanding = Math.max(0, bal + accruedMo);
  const sanctioned = +h.sanctioned || 0;
  const origTenure = +h.origTenure || 0;
  const elapsedMonths = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()));
  const estCurMoInt = outstanding * (activeRate / 100 / 12);
  if (lastMoInt === 0) lastMoInt = estCurMoInt;
  if (emi > 0 && lastMoPrin === 0) lastMoPrin = Math.max(0, emi - estCurMoInt);

  // Next EMI date
  const nextDate = end.getDate() < emiDay
    ? new Date(end.getFullYear(), end.getMonth(), emiDay)
    : new Date(end.getFullYear(), end.getMonth() + 1, emiDay);

  // Project remaining tenure using monthly equivalent of active rate (capped 40 yrs)
  let pBal = outstanding, monthsLeft = 0, remInt = 0;
  if (pBal > 1 && emi > pBal * (activeRate / 100 / 12)) {
    while (pBal > 1 && monthsLeft < 480) {
      const mi = pBal * (activeRate / 100 / 12);
      remInt += mi;
      pBal = Math.max(0, pBal + mi - emi);
      monthsLeft++;
    }
  }
  const payoffDate = monthsLeft > 0 ? ymd(new Date(end.getFullYear(), end.getMonth() + monthsLeft, emiDay)) : (outstanding <= 1 ? asOfStr : "");
  const expectedTotalTenure = elapsedMonths + monthsLeft;
  const tenureDelta = origTenure > 0 && monthsLeft > 0 ? (expectedTotalTenure - origTenure) : 0;

  return {
    outstanding, principalBal: Math.max(0, bal), unpostedInt: Math.max(0, accruedMo),
    activeRate, activeEmi: emi, monthlyInt: estCurMoInt, monthlyPrin: Math.max(0, emi - estCurMoInt),
    nextEmiDate: emi > 0 ? ymd(nextDate) : "", monthsLeft, payoffDate, remInt,
    totalDisb, sanctioned, undisbursed: sanctioned > 0 ? Math.max(0, sanctioned - totalDisb) : 0,
    origTenure, elapsedMonths, expectedTotalTenure, tenureDelta,
    totalPrepaid, totalIntPaid, totalPrinPaid: Math.max(0, totalDisb - outstanding),
    totalPaid: Math.max(0, totalDisb - outstanding) + totalIntPaid,
    totalTenureInt: totalIntPaid + remInt,
    emi, emiDay
  };
}
const fmtMo = m => m >= 12 ? Math.floor(m / 12) + "y " + (m % 12) + "m" : m + "m";

function lastV(h) {
  for (let i = S.snaps.length - 1; i >= 0; i--) {
    const v = S.snaps[i].v[h.id];
    if (v !== undefined) return v;
  }
  return 0;
}

function valMode(h) {
  if ((h.type === "gold" || h.type === "sgb") && r24() && h.grams > 0) return "live";
  if (h.type === "mf" && h.mfCode && h.units > 0 && MFNAVS[h.mfCode]) return "live";
  if ((h.type === "stock" || h.type === "goldetf") && h.ticker && h.units > 0 && STOCKS[h.ticker.toUpperCase()]) return "live";
  if (h.type === "fd" && calcFD(h)) return "auto";
  if ((h.type === "ppf" || h.type === "ssy" || h.type === "epf") && calcScheme(h)) return "auto";
  if (h.type === "loan" && calcLoan(h)) return "auto";
  return "";
}
const isAutoOrLive = h => !!valMode(h);

function cur(h) {
  if (h.type === "gold") { const r = r24(); if (r && h.grams > 0) return h.grams * (h.purity || 22) / 24 * r; }
  if (h.type === "sgb") { const s = calcSGB(h); if (s.val !== null) return s.val; }
  if (h.type === "mf" && h.mfCode && h.units > 0 && MFNAVS[h.mfCode]) return h.units * MFNAVS[h.mfCode].nav;
  if ((h.type === "stock" || h.type === "goldetf") && h.ticker && h.units > 0) {
    const q = STOCKS[h.ticker.toUpperCase()]; if (q && q.price) return h.units * q.price;
  }
  if (h.type === "nps" && h.units > 0 && h.anchorBal > 0) return h.units * h.anchorBal;
  if (h.type === "fd") { const f = calcFD(h); if (f) return f.total; }
  if (h.type === "ppf" || h.type === "ssy" || h.type === "epf") { const sc = calcScheme(h); if (sc) return sc.total; }
  if (h.type === "loan") { const ln = calcLoan(h); if (ln) return ln.outstanding; }
  return lastV(h);
}

const unpaidCC = () => CF().filter(c => c.type === "cc_bill" && c.status !== "paid");
function tot() {
  let a = 0, l = 0;
  HS().forEach(h => { const v = cur(h); h.type === "loan" ? l += v : a += v; });
  const ccDue = unpaidCC().reduce((s, c) => s + (+c.amt || 0), 0);
  l += ccDue;
  return { a, l, n: a - l, ccDue };
}
function snapBreakdown(s) {
  let a = 0, l = 0;
  HS().forEach(h => { const v = s.v[h.id]; if (v !== undefined) { h.type === "loan" ? l += v : a += v; } });
  return { a, l, n: a - l };
}
const snapNW = s => snapBreakdown(s).n;
function memNW(m) {
  let n = 0;
  S.holds.forEach(h => { if (accMem(h.acc) == m.id) { const v = cur(h); n += h.type === "loan" ? -v : v; } });
  (S.cf || []).forEach(c => { if (c.type === "cc_bill" && c.status !== "paid" && c.mem == m.id) n -= (+c.amt || 0); });
  return n;
}
function series() {
  const p = S.snaps.map(s => { const b = snapBreakdown(s); return { d: s.d, n: b.n, a: b.a, l: b.l }; });
  if (HS().length) {
    const t = tot(), last = p[p.length - 1];
    if (last && last.d === TK) { last.n = t.n; last.a = t.a; last.l = t.l; }
    else if (!last || Math.abs(last.n - t.n) > 0.5) p.push({ d: TK, n: t.n, a: t.a, l: t.l });
  }
  const cutoffMap = { "1M": 30, "3M": 90, "6M": 182, "1Y": 365 };
  if (cutoffMap[range] && p.length > 2) {
    const cut = p.filter(q => days(q.d) <= cutoffMap[range]);
    if (cut.length >= 2) return cut;
  }
  return p;
}
function todaySnap() {
  let s = S.snaps.find(x => x.d === TK);
  if (!s) {
    const l = S.snaps[S.snaps.length - 1];
    s = { d: TK, v: l ? Object.assign({}, l.v) : {} };
    S.holds.forEach(h => { if (isAutoOrLive(h)) s.v[h.id] = Math.round(cur(h)); });
    S.snaps.push(s); S.snaps.sort((a, b) => a.d < b.d ? -1 : 1);
  }
  return s;
}
function alloc() {
  const m = {};
  HS().forEach(h => {
    if (h.type === "loan") return;
    const key = (h.type === "goldetf") ? "gold" : h.type;
    m[key] = (m[key] || 0) + cur(h);
  });
  return Object.keys(m).map(k => ({
    k, v: m[k], color: TYPES[k].color, bg: TYPES[k].bg, label: k === "gold" ? "Gold (all)" : TYPES[k].label
  })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
}


// ---------- SIP Schedule & Holiday Rollover Engine ----------
function isOffDay(ds) {
  const dt = new Date(ds + "T00:00");
  const dow = dt.getDay();
  if (dow === 0 || dow === 6) return true; // Sat/Sun weekly off
  return (S.holidays || []).includes(ds);
}
function nextBizDay(ds) {
  let dt = new Date(ds + "T00:00");
  let guard = 0;
  while (isOffDay(ymd(dt)) && guard < 15) {
    dt.setDate(dt.getDate() + 1);
    guard++;
  }
  return ymd(dt);
}
function monthSIPSchedule(ymStr) {
  const [yy, mm] = ymStr.split("-").map(Number);
  const mStart = new Date(yy, mm - 1, 1);
  const mEnd = new Date(yy, mm, 0);
  // Scan slightly before month start so weekend/holiday rollovers into this month are captured
  const scanStart = new Date(yy, mm - 1, -9);
  const activeSips = (S.sips || []).filter(s => s && s.active !== false && +s.amt > 0 && (view === "all" || !s.mem || s.mem == view));
  const events = [];

  const pushIfInMonth = (s, orig) => {
    const eff = nextBizDay(orig);
    if (eff.startsWith(ymStr)) {
      events.push({ sip: s, orig, d: eff, shifted: eff !== orig, amt: +s.amt });
    }
  };

  activeSips.forEach(s => {
    const freq = s.freq || "monthly";
    if (freq === "monthly") {
      // Check previous month and current month in case prev month's end rolled into this month
      [[yy, mm - 2], [yy, mm - 1]].forEach(([py, pm]) => {
        const dtEnd = new Date(py, pm + 1, 0).getDate();
        const day = Math.min(dtEnd, Math.max(1, parseInt(s.day, 10) || 1));
        pushIfInMonth(s, ymd(new Date(py, pm, day)));
      });
    } else if (freq === "weekly") {
      const parsedDow = parseInt(s.dow, 10);
      const dow = Number.isFinite(parsedDow) ? Math.min(6, Math.max(0, parsedDow)) : 1;
      let curD = new Date(scanStart);
      while (curD <= mEnd) {
        if (curD.getDay() === dow) pushIfInMonth(s, ymd(curD));
        curD.setDate(curD.getDate() + 1);
      }
    } else if (freq === "fortnightly") {
      const anchor = s.startDate ? new Date(s.startDate + "T00:00") : new Date(yy, mm - 1, Math.max(1, parseInt(s.day, 10) || 1));
      let curD = new Date(anchor);
      if (curD > mEnd) {
        while (curD > scanStart) curD.setDate(curD.getDate() - 14);
      }
      while (curD < scanStart) curD.setDate(curD.getDate() + 14);
      while (curD <= mEnd) {
        pushIfInMonth(s, ymd(curD));
        curD.setDate(curD.getDate() + 14);
      }
    }
  });

  events.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  let total = 0, doneAmt = 0, pendAmt = 0, doneCnt = 0, pendCnt = 0;
  events.forEach(ev => {
    total += ev.amt;
    const isPast = ev.d <= TK;
    ev.done = isPast;
    if (isPast) { doneAmt += ev.amt; doneCnt++; }
    else { pendAmt += ev.amt; pendCnt++; }
  });
  return { events, total, doneAmt, pendAmt, doneCnt, pendCnt, pct: total > 0 ? Math.round(doneAmt / total * 100) : 0 };
}

function monthCashPlan(ymStr) {
  const bankBal = HS().filter(h => h.type === "bank").reduce((s, h) => s + cur(h), 0);
  const mc = monthCF(ymStr);
  const sip = monthSIPSchedule(ymStr);
  const curYM = TK.slice(0, 7);
  // Avoid double-counting: already-paid income is assumed to be inside bankBal
  const paidInc = mc.items.filter(c => CF_TYPES[c.type]?.dir === "in" && c.status === "paid").reduce((s, c) => s + (+c.amt || 0), 0);
  const pendInc = mc.items.filter(c => CF_TYPES[c.type]?.dir === "in" && c.status !== "paid").reduce((s, c) => s + (+c.amt || 0), 0);
  const [yy, mm] = ymStr.split("-").map(Number);
  const mEndDay = new Date(yy, mm, 0).getDate();
  const totalEmi = HS().filter(h => h.type === "loan").reduce((s, h) => s + (+h.emi || 0), 0);
  const remEmi = HS().filter(h => h.type === "loan" && +h.emi > 0).reduce((s, h) => {
    if (ymStr > curYM) return s + (+h.emi || 0);
    if (ymStr < curYM) return s;
    const ed = Math.min(mEndDay, Math.max(1, parseInt(h.emiDay, 10) || 5));
    const effEmi = nextBizDay(ymd(new Date(yy, mm - 1, ed)));
    return s + (effEmi > TK ? +h.emi : 0);
  }, 0);
  const ccDue = unpaidCC().reduce((s, c) => s + (+c.amt || 0), 0);
  const totalCommitted = sip.total + totalEmi + ccDue;
  const monthNet = mc.inc - totalCommitted;
  const remNeeded = sip.pendAmt + remEmi + ccDue;
  const nowGap = (bankBal + pendInc) - remNeeded;
  return { bankBal, inc: mc.inc, paidInc, pendInc, sip, totalEmi, remEmi, ccDue, totalCommitted, monthNet, remNeeded, nowGap };
}

function normCardMK_(x) {
  const mk = String((x && x.monthKey) || "").trim();
  return /^\d{4}-\d{2}$/.test(mk) ? mk : String((x && x.d) || "").slice(0, 7);
}
function activeViewMemberName_() {
  if (typeof view === "undefined" || view === "all") return "";
  const m = (S.mems || []).find(x => x.id == view);
  return m ? String(m.name || "").trim().toLowerCase() : "";
}
function getCardSetting(bank, last4) {
  const b = String(bank || "").toUpperCase(), l = String(last4 || "");
  return (S.cardSettings || []).find(c => String(c.bank || "").toUpperCase() === b && String(c.last4 || "") === l) || null;
}
function cardMatchesView(bank, last4) {
  if (typeof view === "undefined" || view === "all") return true;
  const vm = activeViewMemberName_();
  if (!vm) return true;
  const cfg = getCardSetting(bank, last4);
  if (!cfg || !cfg.member) return false;
  return String(cfg.member).trim().toLowerCase() === vm;
}
function bankAlertMatchesView(x) {
  if (typeof view === "undefined" || view === "all") return true;
  const vm = activeViewMemberName_();
  if (!vm) return true;
  return String((x && x.member) || "").trim().toLowerCase() === vm;
}
function monthCF(ymStr) {
  const items = CF().filter(c => c.d && c.d.startsWith(ymStr));
  let inc = 0, directOut = 0, ccBill = 0, divs = 0;
  items.forEach(c => {
    const a = +c.amt || 0;
    if (CF_TYPES[c.type]?.dir === "in") { inc += a; if (c.type === "dividend") divs += a; }
    else if (c.type === "cc_bill") ccBill += a;
    else directOut += a;
  });
  const mCards = (S.cardAlerts || []).filter(x => cardMatchesView(x.bank, x.last4) && normCardMK_(x) === ymStr);
  const cardSpend = Math.max(0, mCards.reduce((s, x) => s + (x.txnType === "refund" || x.txnType === "credit" ? -(+x.amt || 0) : (+x.amt || 0)), 0));
  const cardCnt = mCards.length;
  // Never double-count cc_bill payments when live CardAlerts exist for the same month
  const out = cardCnt > 0 ? (directOut + cardSpend) : (directOut + ccBill);
  const saved = inc - out;
  return {
    items, inc, out, directOut, ccBill, cardSpend, cardCnt,
    saved, rate: inc > 0 ? Math.round(saved / inc * 100) : 0, divs
  };
}



function bankLast4_(h) {
  if (!h) return "";
  const accObj = (typeof S !== "undefined" && Array.isArray(S.accs)) ? S.accs.find(a => a.id == h.acc) : null;
  const hay = [h.name || "", accObj ? (accObj.name || "") : "", typeof h.acc === "string" ? h.acc : ""].join(" ");
  const m = hay.match(/(?:[xX*]{1,6}[\s\-]*|ending\s+|a\/c\s+|acct\s+)(\d{3,4})\b/i)
    || String(h.name || "").match(/\b(\d{3,4})\s*$/)
    || String(accObj ? accObj.name : "").match(/\b(\d{3,4})\s*$/);
  return m ? m[1] : "";
}
function isLeapYear_(y) { return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0); }
function calcSavingsInterest(h, refDate) {
  if (!h || h.type !== "bank") return null;
  const rate = parseFloat(h.rate) || 0;
  if (!(rate > 0)) return null;
  const parseD = s => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || "").slice(0, 10));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  const fmtD = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const today = refDate instanceof Date ? new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()) : (parseD(TK) || new Date());
  const y = today.getFullYear(), qIdx = Math.floor(today.getMonth() / 3);
  const qStart = new Date(y, qIdx * 3, 1);
  const qEnd = new Date(y, qIdx * 3 + 3, 0);
  const daysTotal = Math.round((qEnd - qStart) / 86400000) + 1;

  const last4 = bankLast4_(h);
  const rawStart = parseD(h.startDate);
  const baseBal = Math.max(0, h.val !== undefined && h.val !== "" && h.val !== null ? (parseFloat(h.val) || 0) : (typeof cur === "function" && h.id ? cur(h) : 0));

  // Group BankAlerts by date for this account's last4
  const alertsByDay = {};
  if (last4 && typeof S !== "undefined" && Array.isArray(S.bankAlerts)) {
    S.bankAlerts.forEach(a => {
      if (String(a.last4 || "").trim() !== last4) return;
      const ad = String(a.d || (a.ts || "").slice(0, 10)).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(ad)) return;
      (alertsByDay[ad] = alertsByDay[ad] || []).push(a);
    });
    Object.keys(alertsByDay).forEach(k => alertsByDay[k].sort((a, b) => String(a.ts || "") < String(b.ts || "") ? -1 : 1));
  }

  // Walk from min(rawStart, qStart) if rawStart is before qStart, else from max(rawStart, qStart)
  const simStart = rawStart ? (rawStart < qStart ? rawStart : rawStart) : qStart;
  let bal = baseBal, accrued = 0, daysAccrued = 0, txnCount = 0, snappedCount = 0;
  let curD = new Date(simStart.getFullYear(), simStart.getMonth(), simStart.getDate());
  while (curD <= today) {
    const ds = fmtD(curD);
    const dayAlerts = alertsByDay[ds];
    if (dayAlerts && dayAlerts.length) {
      let exactSnap = null;
      dayAlerts.forEach(a => {
        txnCount++;
        const amt = +a.amt || 0;
        if (a.txnType === "credit") bal += amt;
        else if (a.txnType === "debit") bal = Math.max(0, bal - amt);
        if (+a.bal > 0) exactSnap = +a.bal;
      });
      if (exactSnap !== null) { bal = exactSnap; snappedCount++; }
    }
    if (curD >= qStart && curD <= qEnd) {
      const diy = isLeapYear_(curD.getFullYear()) ? 366 : 365;
      accrued += Math.max(0, bal) * (rate / 100) / diy;
      daysAccrued++;
    }
    curD.setDate(curD.getDate() + 1);
  }

  // Project remaining quarter days at latest closing balance (display-only estimate)
  let projRem = 0;
  if (today < qEnd) {
    const projStart = rawStart && rawStart > today ? new Date(rawStart.getFullYear(), rawStart.getMonth(), rawStart.getDate()) : new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    let pD = new Date(projStart.getTime());
    while (pD <= qEnd) {
      const diy = isLeapYear_(pD.getFullYear()) ? 366 : 365;
      projRem += Math.max(0, bal) * (rate / 100) / diy;
      pD.setDate(pD.getDate() + 1);
    }
  }
  const qLabels = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"];
  return {
    rate, balDate: h.startDate || "", last4,
    qLabel: qLabels[qIdx] + " " + y,
    qStart: fmtD(qStart), qEnd: fmtD(qEnd),
    daysAccrued, daysTotal,
    accrued: Math.round(accrued * 100) / 100,
    projQtr: Math.round((accrued + projRem) * 100) / 100,
    closingBal: Math.round(bal * 100) / 100,
    txnCount, snappedCount
  };
}

// ---------- Charts ----------
function areaChart(pts) {
  lastChartPts = pts;
  if (pts.length < 2) return `<div class="muted-box" style="text-align:center;padding:24px 12px;margin-top:10px">Add at least two snapshots to visualize your trend.</div>`;
  const key = chartMode === "a" ? "a" : chartMode === "l" ? "l" : "n";
  const stroke = chartMode === "l" ? "#cf3c62" : chartMode === "a" ? "#2d9f89" : "#0f172a";
  const gradC = chartMode === "l" ? "#ffafcc" : chartMode === "a" ? "#a2d2ff" : "#cdb4db";
  const W = 420, H = 148, pL = 8, pR = 8, pT = 16, pB = 26;
  const xs = pts.map(q => new Date(q.d + "T00:00").getTime());
  const vals = pts.map(q => q[key]);
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = (mx - mn) || Math.max(Math.abs(mx) * 0.1, 1);
  const x0 = xs[0], x1 = xs[xs.length - 1];
  const X = t => pL + (x1 === x0 ? 0 : (t - x0) / (x1 - x0)) * (W - pL - pR);
  const Y = v => H - pB - (v - mn) / rg * (H - pT - pB);
  const path = pts.map((q, i) => (i ? "L" : "M") + X(xs[i]).toFixed(1) + "," + Y(q[key]).toFixed(1)).join("");
  const last = pts[pts.length - 1];
  return `<div class="chart-wrap" onmousemove="chartHover(event,this)" onmouseleave="chartLeave(this)" ontouchmove="chartHover(event,this)" ontouchend="chartLeave(this)">
    <div class="chart-tip"></div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;overflow:visible">
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${gradC}" stop-opacity=".55"/><stop offset="1" stop-color="${gradC}" stop-opacity="0"/></linearGradient></defs>
      <line x1="${pL}" y1="${Y(mn).toFixed(1)}" x2="${W - pR}" y2="${Y(mn).toFixed(1)}" stroke="rgba(15,23,42,.08)" stroke-dasharray="3 4"/>
      <line x1="${pL}" y1="${Y(mx).toFixed(1)}" x2="${W - pR}" y2="${Y(mx).toFixed(1)}" stroke="rgba(15,23,42,.08)" stroke-dasharray="3 4"/>
      <path d="${path}L${X(x1).toFixed(1)},${H - pB}L${X(x0).toFixed(1)},${H - pB}Z" fill="url(#cg)"/>
      <path d="${path}" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <line class="cx" x1="0" y1="${pT}" x2="0" y2="${H - pB}" stroke="rgba(15,23,42,.25)" stroke-dasharray="3 3" opacity="0"/>
      <circle class="cd" cx="${X(x1)}" cy="${Y(last[key])}" r="5" fill="${stroke}" stroke="#fff" stroke-width="2.5"/>
      <text x="${pL}" y="${H - 6}" font-size="10.5" fill="#64748b" font-weight="600">${fdShort(pts[0].d)}</text>
      <text x="${W / 2}" y="${H - 6}" font-size="10.5" fill="#94a3b8" text-anchor="middle">${hide ? "" : fc(mn) + " – " + fc(mx)}</text>
      <text x="${W - pR}" y="${H - 6}" font-size="10.5" fill="#64748b" font-weight="600" text-anchor="end">${fdShort(last.d)}</text>
    </svg>
  </div>`;
}
function chartHover(e, el) {
  const pts = lastChartPts; if (pts.length < 2) return;
  const svg = el.querySelector("svg"), rect = svg.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left) / rect.width));
  const idx = Math.round(ratio * (pts.length - 1)), q = pts[idx];
  const key = chartMode === "a" ? "a" : chartMode === "l" ? "l" : "n";
  const vals = pts.map(p => p[key]), mn = Math.min(...vals), mx = Math.max(...vals), rg = (mx - mn) || 1;
  const px = 8 + (idx / (pts.length - 1)) * (420 - 16), py = 148 - 26 - (q[key] - mn) / rg * (148 - 42);
  const line = el.querySelector(".cx"), dot = el.querySelector(".cd"), tip = el.querySelector(".chart-tip");
  if (line) { line.setAttribute("x1", px); line.setAttribute("x2", px); line.setAttribute("opacity", 1); }
  if (dot) { dot.setAttribute("cx", px); dot.setAttribute("cy", py); }
  if (tip) {
    tip.textContent = `${fdShort(q.d)} · ${fc(q[key])}`;
    tip.style.left = Math.max(18, Math.min(82, px / 420 * 100)) + "%";
    tip.style.top = Math.max(18, py / 148 * 100) + "%";
    tip.classList.add("on");
  }
}
function chartLeave(el) {
  const tip = el.querySelector(".chart-tip"), line = el.querySelector(".cx");
  if (tip) tip.classList.remove("on");
  if (line) line.setAttribute("opacity", 0);
}
function donutSVG(parts, size = 128, sw = 18, centerTop = "", centerBot = "") {
  const R = 48, C = 2 * Math.PI * R, total = parts.reduce((a, p) => a + p.v, 0) || 1;
  let off = 0;
  const arcs = parts.map(p => {
    const l = Math.max(0.5, p.v / total * C - (parts.length > 1 ? 1.5 : 0));
    const s = `<circle r="${R}" cx="64" cy="64" fill="none" stroke="${p.color}" stroke-width="${sw}" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}"/>`;
    off += p.v / total * C; return s;
  }).join("");
  return `<svg viewBox="0 0 128 128" width="${size}" height="${size}" style="flex:none"><g transform="rotate(-90 64 64)"><circle r="${R}" cx="64" cy="64" fill="none" stroke="#f0f4fa" stroke-width="${sw}"/>${arcs}</g>${centerTop ? `<text x="64" y="61" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">${centerTop}</text>` : ""}${centerBot ? `<text x="64" y="76" text-anchor="middle" font-size="9.5" font-weight="600" fill="#64748b">${centerBot}</text>` : ""}</svg>`;
}

// ---------- Insights ----------
function insights() {
  const o = [], t = tot(), L = S.snaps, last = L[L.length - 1];
  if (!HS().length) return o;
  if (t.ccDue > 0) o.push({ ic: "card", bg: "#ffe3ea", col: "#be123c", h: `Unpaid credit card bills: ${fc(t.ccDue)}`, t: "Mark bills Paid in the Cash tab once cleared to update your net worth." });
  const loans = HS().filter(h => h.type === "loan");
  const totalEmi = loans.reduce((s, h) => s + (+h.emi || 0), 0);
  if (totalEmi > 0) o.push({ ic: "loan", bg: "#ffe9ef", col: "#be123c", h: `Monthly EMI commitment: ${fc(totalEmi)}`, t: `Across ${loans.length} loan${loans.length > 1 ? "s" : ""}. Add prepayments inside any loan to cut interest.` });
  const al = alloc(), ta = t.a;
  if (al.length && ta > 0) {
    const liqV = al.filter(x => LIQ.includes(x.k)).reduce((a, x) => a + x.v, 0);
    o.push({ ic: "drop", bg: "#dbeeff", col: "#0f3a63", h: `${Math.round(liqV / ta * 100)}% liquid assets (${fc(liqV)})`, t: S.exp > 0 ? `Covers ${(liqV / S.exp).toFixed(1)} months of ${fc(S.exp)}/mo expenses.` : "Add monthly expenses in Settings for emergency runway." });
  }
  const mc = monthCF(ym(new Date()));
  if (mc.inc > 0) o.push({ ic: "wallet", bg: mc.saved >= 0 ? "#e6f6f4" : "#ffe9ef", col: mc.saved >= 0 ? "#0f766e" : "#be123c", h: `This month's savings rate: ${mc.rate}%`, t: `${fc(mc.inc)} in · ${fc(mc.out)} out · ${mc.saved >= 0 ? "Saved " + fc(mc.saved) : "Deficit " + fc(-mc.saved)}.` });
  const payoutFDs = HS().filter(h => h.type === "fd").map(h => ({ h, f: calcFD(h) })).filter(x => x.f && x.f.isPayout && !x.f.matured);
  if (payoutFDs.length) {
    const ann = payoutFDs.reduce((s, x) => s + x.f.perPayout * (x.f.payoutFreq === "mo" ? 12 : 4), 0);
    o.push({ ic: "fd", bg: "#e2f2ff", col: "#0f3a63", h: `FD interest payouts: ${fc(ann)}/yr`, t: `${payoutFDs.length} payout FD${payoutFDs.length > 1 ? "s" : ""} generating ~${fc(ann / 4)} per quarter (pre-TDS).` });
  }
  const soon = HS().filter(h => h.mat && daysTo(h.mat) >= 0 && daysTo(h.mat) <= 90).sort((a, b) => a.mat < b.mat ? -1 : 1);
  if (soon.length) {
    const f = soon[0];
    o.push({ ic: "clock", bg: "#ece2f7", col: "#3c2352", h: `Maturing soon: ${esc(f.name)}`, t: `${fc(cur(f))} matures on ${fd(f.mat)} (in ${daysTo(f.mat)} days).` });
  }
  if (last) {
    const d = t.n - snapNW(last);
    if (Math.abs(d) >= 1) o.push({ ic: d >= 0 ? "trendUp" : "trendDown", bg: d >= 0 ? "#e6f6f4" : "#ffe9ef", col: d >= 0 ? "#0f766e" : "#be123c", h: `Net worth ${d >= 0 ? "up" : "down"} ${fc(Math.abs(d))}`, t: `Since your snapshot on ${fd(last.d)}.` });
  }
  return o;
}

