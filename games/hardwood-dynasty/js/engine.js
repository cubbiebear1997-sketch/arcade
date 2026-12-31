/* Hardwood Dynasty engine. You are the athletic director of a college basketball program.
   No DOM in this file: it runs headless under node for testing. */
(function () {
  const SD = globalThis.SD, D = SD.data, E = (SD.eng = {});
  let G = null;
  const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
  const S = (id) => D.byId[id], T = (id) => G.t[id];
  E.get = () => G; E.set = (g) => { G = g; }; E.T = T; E.S = S;
  E.money = (m) => (Math.abs(m) >= 100 ? '$' + Math.round(m) + 'M' : Math.abs(m) >= 1 ? '$' + m.toFixed(1) + 'M' : '$' + Math.round(m * 1000) + 'K');
  E.miles = (a, b, c, d) => { const R = 3959, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return Math.round(2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y))); };
  const news = (t, k) => { G.news.unshift({ t, k: k || '', w: G.week, y: G.year }); if (G.news.length > 60) G.news.length = 60; };
  E.season = () => G.year + '-' + String(G.year + 1).slice(2);
  E.members = (c) => D.schools.filter((s) => s.conf === c).map((s) => s.id);
  E.POS = ['PG', 'SG', 'SF', 'PF', 'C'];

  // ---------- people ----------
  const name = () => pick(D.first) + ' ' + pick(D.last);
  const mkPlayer = (target, yr, pos) => { const ovr = Math.round(clamp(target + gauss() * 4.5 - (4 - yr) * 2.2, 40, 97)); return { n: name(), pos: pos || pick(E.POS), yr, ovr, pot: Math.round(clamp(ovr + rnd(1, 4) * (4 - yr) + rnd(0, 4), ovr, 99)) }; };
  E.baseOf = (pres) => 46 + pres * 0.5; E.lowBase = (pres) => 50.5 + pres * 0.42;
  const mkRoster = (pres) => { const b = E.baseOf(pres) + 1.5, out = []; [3, 3, 3, 2, 2].forEach((n, i) => { for (let k = 0; k < n; k++) out.push(mkPlayer(b - k * 5, ri(1, 4), E.POS[i])); }); return out; };
  const mkCoach = (lvl) => { const q = () => Math.round(clamp(lvl + gauss() * 9, 30, 99)); const c = { n: name(), xo: q(), rec: q(), dev: q(), age: ri(36, 64), style: pick(['Pace and space', 'Pack-line defense', 'Full-court pressure', 'Motion offense', 'Four-guard small ball', 'Inside-out power']), yrs: ri(3, 5) }; c.ovr = Math.round((c.xo * 2 + c.rec * 2 + c.dev) / 5); c.sal = +(0.25 * Math.exp((c.ovr - 50) / 14.5)).toFixed(2); return c; };
  E.lineup = () => { const st = []; E.POS.forEach((p) => { const d = G.roster.filter((x) => x.pos === p && !st.includes(x)).sort((a, b) => b.ovr - a.ovr)[0]; if (d) st.push(d); }); const rest = G.roster.filter((x) => !st.includes(x)).sort((a, b) => b.ovr - a.ovr); while (st.length < 5 && rest.length) st.push(rest.shift()); return { st, bench: rest.slice(0, 3), deep: rest.slice(3) }; };
  E.myRating = () => { const l = E.lineup(), avg = (a) => (a.length ? a.reduce((s, p) => s + p.ovr, 0) / a.length : 50); return 0.66 * avg(l.st) + 0.24 * avg(l.bench) + 0.1 * (55 + G.hc.xo * 0.4) + (G.hc.xo - 60) * 0.03; };
  E.rate = (id) => (id === G.me ? E.myRating() : T(id).rt);
  E.value = (p) => +(0.02 * Math.exp((p.ovr - 60) / 9) * (0.35 + T(G.me).pres / 110)).toFixed(3);
  E.payroll = () => G.roster.reduce((s, p) => s + E.value(p), 0);

  // ---------- new game ----------
  E.newGame = (id, goal) => {
    G = { v: 1, me: id, year: 2026, start: 2026, phase: 'schedule', week: 0, t: {}, sched: [], news: [], hist: [], goal: goal || 'bid', titles: 0, ff: 0, s16: 0, bids: 0, ctitles: 0, wins: 0, built: 0, rec: { sell: 0, maxAtt: 0 }, stops: [], seen: {}, owed: [], postRev: 0, oneoff: 0 };
    D.schools.forEach((s) => { G.t[s.id] = { pres: s.pres, conf: s.conf, rt: 0, w: 0, l: 0, cw: 0, cl: 0, rank: 99, net: 99 }; });
    D.low.forEach((s) => { G.t[s.id] = { pres: s.pres, conf: 'LOW', rt: 0, w: 0, l: 0, cw: 0, cl: 0, rank: 199, net: 199 }; });
    seat(id); newSeason(true);
    news('You are introduced as Director of Athletics at ' + S(id).name + '. ' + S(id).arena + ' seats ' + S(id).cap.toLocaleString() + '.', 'you');
    return G;
  };
  function seat(id) {
    const s = S(id), t = T(id); G.me = id; G.stops.push({ id, from: G.year });
    G.roster = mkRoster(t.pres); G.hc = mkCoach(42 + t.pres * 0.45); G.hcYrs = 0;
    G.arena = { name: s.arena, cap: s.cap, lv: { club: t.pres > 75 ? 2 : 1, board: 1, practice: t.pres > 80 ? 2 : 1, conc: 1, locker: 1 }, students: 0.12, court: { floor: 'maple', paint: 'team', logo: 'ball' } };
    G.fan = s.cap * (0.5 + t.pres / 190) * (D.confs[s.conf][3] === 1 ? 1.05 : 0.95);
    G.donor = 55; G.board = 60; G.debt = 0; G.cash = +(1 + t.pres / 30).toFixed(1); G.startPres = t.pres;
    G.bud = { nil: 0, rec: +(0.15 + t.pres / 120).toFixed(2), price: 20, travel: D.confs[s.conf][3] === 1 ? 'mix' : 'bus' };
    G.bud.nil = +(E.payroll() * 0.95).toFixed(2); G.bud.price = Math.round(E.fairPrice()); G.proj = []; G.naming = null;
    G.ops = 0; G.plan = null; G.offers = null;
  }
  function newSeason(first) {
    G.week = 0; G.sched = []; G.ct = null; G.ncaa = null; G.picks = null; G.postRev = 0; G.oneoff = 0; G.gate = 0; G.guarPaid = 0; G.guarGot = 0; G.travelCost = 0; G.homeN = 0; G.attSum = 0; G.sellStreak = G.sellStreak || 0; G.cc = {}; G.ctc = {}; G.rkHist = [];
    (G.roster || []).forEach((p) => { p.s = null; });
    D.schools.concat(D.low).forEach((s) => { const t = T(s.id); t.w = t.l = t.cw = t.cl = 0; t.q = [0, 0, 0, 0, 0, 0, 0, 0]; t.eff = 0; t.gp = 0; t.form = gauss() * 3.2; t.rt = s.low ? E.lowBase(t.pres) + t.form : E.baseOf(t.pres) + t.form; if (s.low) { t.sw = clamp(Math.round(19 + (t.pres - 50) / 3 + gauss() * 2.5), 12, 29); t.sl = 31 - t.sw; } });
    E.mkOffers(); G.plan = { mte: -1, show: [], hh: [], pay: [], fill: 'buy', buy: 0 }; G.buzz = 1; G.young = E.rosterAge().young; G.ncNote = 0;
    rankAll(true);
    if (first) { G.ops = 0; G.subsidy = 0; const f = E.fin(true), room = f.rev - f.exp - 0.2; if (room >= 0.3) G.ops = +room.toFixed(2); else { G.ops = 0.3; G.subsidy = +(0.3 - room).toFixed(2); } }
    G.exp = null;
  }

  // ---------- scheduling: the AD's job ----------
  E.ncSlots = () => 31 - D.confs[S(G.me).conf][1];
  E.rosterAge = () => { const st = E.lineup().st, avg = st.reduce((a, p) => a + p.yr, 0) / Math.max(1, st.length); return { avg, young: avg <= 2.2, vet: avg >= 3 }; };
  E.mkOffers = () => {
    const me = G.me, t = T(me), s = S(me), hi = D.confs[s.conf][3] === 1, others = D.schools.filter((x) => x.conf !== s.conf && x.id !== me), dist = (x) => E.miles(s.lat, s.lon, x.lat, x.lon);
    const near = (x) => Math.abs(T(x.id).pres - t.pres);
    const mte = shuffle(D.mte.map((m, i) => i)).filter((i) => (D.mte[i][5] === 3 ? t.pres >= 62 : D.mte[i][5] === 2 ? t.pres >= 44 : true)).slice(0, 3);
    const show = shuffle(others.filter((x) => T(x.id).pres >= Math.min(70, t.pres - 6) && near(x) < 30)).slice(0, 3).map((x, i) => { const v = D.venues.slice().sort((a, b) => E.miles(s.lat, s.lon, a[2], a[3]) + E.miles(x.lat, x.lon, a[2], a[3]) - E.miles(s.lat, s.lon, b[2], b[3]) - E.miles(x.lat, x.lon, b[2], b[3]))[ri(0, 1)], tv = i === 0 && t.pres >= 58 && T(x.id).pres >= 70; return { opp: x.id, v: D.venues.indexOf(v), pay: +((0.08 + (t.pres + T(x.id).pres) / 500) * (tv ? 2 : 1)).toFixed(2), tv: tv ? 1 : 0 }; });
    const owedIds = (G.owed || []).map((o) => o.opp), free = others.filter((x) => !owedIds.includes(x.id) && !show.some((q) => q.opp === x.id));
    const riv = free.filter((x) => dist(x) < 280 && near(x) < 42).sort((a, b) => dist(a) - dist(b))[0];
    const hh = shuffle(free.filter((x) => near(x) < 22 && x !== riv)).slice(0, 3).map((x, i) => ({ opp: x.id, home: i % 2 === 0 }));
    if (riv) hh.unshift({ opp: riv.id, home: G.year % 2 === 0, riv: 1 });
    const pay = hi ? [] : shuffle(others.filter((x) => D.confs[x.conf][3] === 1 && T(x.id).pres >= t.pres + 10)).slice(0, 3).map((x) => ({ opp: x.id, pay: +(0.09 + T(x.id).pres / 1500).toFixed(2) }));
    G.offers = { mte, show, hh, pay, buyCost: +(hi ? 0.1 : 0.06).toFixed(2) };
  };
  const planFix = () => { const p = G.plan; if (!p.pay) { p.pay = []; for (let i = 0; i < (p.paid || 0); i++) p.pay.push(i); } if (!p.fill) p.fill = 'buy'; p.buy = 0; return p; };
  E.planCount = () => { const p = planFix(); return (p.mte >= 0 ? D.mte[p.mte][6] : 0) + p.show.length + p.hh.length + p.pay.length + (G.owed || []).length; };
  E.planSet = (k, v) => { const p = planFix(), o = G.offers, max = E.ncSlots(), room = () => max - E.planCount();
    if (k === 'mte') { if (v < 0 || p.mte === v) p.mte = -1; else { const was = p.mte; p.mte = -1; if (room() >= D.mte[v][6]) p.mte = v; else { p.mte = was; return 'No room for a ' + D.mte[v][6] + '-game event. Drop a game first.'; } } }
    else if (k === 'show' || k === 'hh' || k === 'pay') { const i = p[k].indexOf(v); if (i >= 0) p[k].splice(i, 1); else if (room() > 0) p[k].push(v); else return 'Every non-conference night is taken. Drop a game first.'; }
    else if (k === 'fill') p.fill = v;
    else if (k === 'preset') { p.mte = -1; p.show = []; p.hh = []; p.pay = []; p.fill = v === 'gauntlet' ? 'mid' : 'buy';
      if (v === 'balanced' || v === 'gauntlet') p.mte = o.mte.length ? o.mte.slice().sort((a, b) => (v === 'gauntlet' ? D.mte[b][5] - D.mte[a][5] : D.mte[a][5] - D.mte[b][5]))[0] : -1;
      if (v === 'cash' && o.mte.length) p.mte = o.mte.slice().sort((a, b) => D.mte[b][4] - D.mte[a][4])[0];
      if (p.mte >= 0 && room() < 0) p.mte = -1;
      const ns = v === 'gauntlet' ? 2 : v === 'balanced' ? 1 : 0; for (let i = 0; i < ns && i < o.show.length && room() > 0; i++) p.show.push(i);
      const nh = v === 'gauntlet' ? 4 : v === 'balanced' ? 2 : 0; for (let i = 0; i < o.hh.length && room() > 0; i++) if (i < nh || (v === 'cupcake' && o.hh[i].riv && o.hh[i].home)) p.hh.push(i);
      if (v === 'cash') for (let i = 0; i < o.pay.length && room() > 0; i++) p.pay.push(i); }
    return ''; };
  E.tripCost = (mi, mode) => { mode = mode || G.bud.travel; const charter = mode === 'charter' || (mode === 'mix' && mi > 500); if (mi < 220 && !charter) return 0.006; return charter ? +(0.045 + mi * 0.00007).toFixed(3) : +(0.018 + mi * 0.000012).toFixed(3); };
  E.fatigue = (mi) => { const m = G.bud.travel; if (m === 'charter' || (m === 'mix' && mi > 500)) return mi > 2200 ? 0.4 : 0; return mi > 1500 ? 2.2 : mi > 600 ? 1.4 : mi > 220 ? 0.6 : 0; };
  E.fillPool = (kind) => { const l = D.low.slice().sort((a, b) => a.pres - b.pres); return kind === 'mid' ? l.slice(-16) : l.slice(0, 34); };
  E.fillCost = (kind) => +(G.offers.buyCost * (kind === 'mid' ? 0.5 : 1)).toFixed(3);
  const CUT = 11.3, CUTSD = 4.8, TAU = 3.5;
  const SEEDS = [33.8, 28, 24.2, 20.6, 17.6, 14.8, 11.8, 8.7, 5.8, 3.3, 1.2, -1], seedOf = (d) => { if (d >= SEEDS[0]) return 1; for (let i = 1; i < 12; i++) if (d >= SEEDS[i]) return i + 1 - (d - SEEDS[i]) / (SEEDS[i - 1] - SEEDS[i]); return 12; };
  const marchOf = (pts) => clamp(0.5 * pts - 0.75, -0.75, 1.5), shakeOf = (losses) => (G.young ? clamp((losses - 3) * 0.35, 0, 1.4) : 0);
  // What the schedule does: record, at-large odds, March-tested, buzz and cash.
  E.planView = () => { const p = planFix(), o = G.offers, s = S(G.me), my = E.myRating(), c = D.confs[s.conf], max = E.ncSlots(), n = E.planCount(), fillN = Math.max(0, max - n);
    const wpf = (rt, hca) => clamp(phi((my - rt + hca) / 10.5), 0.02, 0.99), rows = [];
    const gateOf = (opp) => { const att = Math.min(G.arena.cap, E.demand({ h: G.me, a: opp })); return ((att - Math.min(att, G.arena.cap * G.arena.students) * 0.75) * G.bud.price + att * (5 + G.arena.lv.conc * 2.2)) / 1e6; };
    const add = (r) => { r.n = r.n || 1; const rt = r.rt !== undefined ? r.rt : T(r.opp).rt, net = r.net !== undefined ? r.net : T(r.opp).net, hca = r.site === 'home' ? 4.5 : r.site === 'away' ? -3.5 - E.fatigue(r.mi) : -E.fatigue(r.mi) * 0.5;
      r.w = wpf(rt, hca); r.q = quad(net, r.site); r.tc = r.site === 'home' ? 0 : E.tripCost(r.mi) * (r.trip || 1); r.gate = r.site === 'home' ? gateOf(r.opp || r.sample) * r.n : 0; r.test = net <= 50; r.cash = r.cash || 0; rows.push(r); };
    if (p.mte >= 0) { const m = D.mte[p.mte], lo = m[5] === 3 ? 74 : m[5] === 2 ? 60 : 44; add({ k: 'mte', lab: m[0], where: m[1], site: 'neutral', mi: E.miles(s.lat, s.lon, m[2], m[3]), cash: m[4], n: m[6], rt: E.baseOf(lo + 13), net: m[5] === 3 ? 26 : m[5] === 2 ? 62 : 120, trip: 1.6, tier: m[5] }); }
    p.show.forEach((i) => { const x = o.show[i], v = D.venues[x.v]; add({ k: 'show', lab: (x.tv ? 'TV game · ' : 'Neutral site · ') + v[0], opp: x.opp, site: 'neutral', mi: E.miles(s.lat, s.lon, v[2], v[3]), cash: x.pay, tv: x.tv }); });
    p.hh.forEach((i) => { const x = o.hh[i], os = S(x.opp); add({ k: 'hh', lab: (x.riv ? 'Rivalry · ' : 'Home-and-home · ') + (x.home ? 'they visit' : 'you travel'), opp: x.opp, site: x.home ? 'home' : 'away', mi: E.miles(s.lat, s.lon, os.lat, os.lon), riv: x.riv }); });
    (G.owed || []).forEach((x) => { const os = S(x.opp); add({ k: 'owed', lab: 'Return game owed', opp: x.opp, site: x.home ? 'home' : 'away', mi: E.miles(s.lat, s.lon, os.lat, os.lon) }); });
    p.pay.forEach((i) => { const x = o.pay[i], os = S(x.opp); add({ k: 'pay', lab: 'Guarantee game · you get paid', opp: x.opp, site: 'away', mi: E.miles(s.lat, s.lon, os.lat, os.lon), cash: x.pay }); });
    if (fillN) { const pool = E.fillPool(p.fill), avg = (f) => pool.reduce((a, x) => a + f(T(x.id)), 0) / pool.length; add({ k: 'fill', buy: 1, lab: p.fill === 'mid' ? 'Good mid-majors visit' : 'Buy games', site: 'home', mi: 0, cash: -E.fillCost(p.fill) * fillN, n: fillN, rt: avg((t) => t.rt), net: Math.round(avg((t) => t.net)), sample: pool[pool.length >> 1].id }); }
    let exp = 0, travel = 0, money = 0, gate = 0, home = 0, tests = 0, tp = 0, bz = 0, lq1 = 0, cW = 0; const qW = [0, 0, 0, 0], qL = [0, 0, 0, 0];
    rows.forEach((r) => { exp += r.w * r.n; travel += r.tc; money += r.cash; gate += r.gate; if (r.site === 'home') home += r.n; qW[r.q] += r.w * r.n; qL[r.q] += (1 - r.w) * r.n; if (r.test) { tests += r.n; tp += r.n * (r.w + (1 - r.w) * 0.6); }
      bz += r.k === 'mte' ? (r.tier === 3 ? 1 : r.tier === 2 ? 0.5 : 0) : r.k === 'show' ? (r.tv ? 1 : 0.6) : r.k === 'fill' ? (p.fill === 'mid' ? 0.1 * r.n : -0.4 * Math.max(0, r.n - 6)) : r.site === 'home' && (r.riv || r.test) ? 1 : r.riv ? 0.4 : 0; });
    const ncQ1 = rows.reduce((a, r) => a + (r.q === 0 ? r.n : 0), 0), mates = E.members(s.conf).filter((x) => x !== G.me), share = c[1] / mates.length / 2;
    mates.forEach((x) => { const t = T(x), os = S(x), mi = E.miles(s.lat, s.lon, os.lat, os.lon); [['home', 4.5], ['away', -3.5 - E.fatigue(mi)]].forEach((z) => { const w = wpf(t.rt, z[1]), q = quad(t.net, z[0]); cW += w * share; qW[q] += w * share; qL[q] += (1 - w) * share; if (q === 0) lq1 += share; }); });
    const W = exp + cW, gp = max + c[1], ctW = clamp((cW / c[1] - 0.5) * 5 + 0.5 + marchOf(tp) * 0.3, 0.1, 2.4), sel = (my - 69.2) + ((W + ctW - 0.45 * qW[3]) / (gp + ctW + 0.6) - 0.5) * 20 + 1.9 * qW[0] + 0.9 * qW[1] + 0.15 * qW[2] - 0.3 * qL[1] - 1.2 * qL[2] - 2.2 * qL[3], cutv = G.cut === undefined ? CUT : G.cut * 0.5 + CUT * 0.5;
    const ncL = max - exp, ex = (x) => Math.exp(x / TAU), mw = ex(my + marchOf(tp) - shakeOf(ncL) * 0.5), auto = mw / (mw + mates.map((x) => T(x).rt).sort((a, b) => b - a).slice(0, 7).reduce((a, x) => a + ex(x), 0)), atl = clamp(phi((sel - cutv) / CUTSD), 0.005, 0.995);
    return { rows, n, max, fillN, exp, travel, money, gate, net: money - travel + gate, home, tests, march: marchOf(tp), buzz: 1 + clamp(0.015 * bz, -0.05, 0.08), W, gp, cW, confN: c[1], sel, cut: cutv, atl, auto, odds: clamp(1 - (1 - atl) * (1 - auto), 0.01, 0.99), seed: seedOf(sel - cutv), need: clamp(Math.ceil(W + (cutv - sel) / 1.25), 12, gp - 1), ncQ1, lq1, young: G.young, shaken: shakeOf(ncL), ncL }; };
  // What one offer adds: the slate with it against the slate without it.
  E.planBase = () => { const keep = G.plan; G.plan = { mte: -1, show: [], hh: [], pay: [], fill: 'buy', buy: 0 }; const v = E.planView(); G.plan = keep; return v; };
  E.offerFx = (k, v) => { const keep = JSON.stringify(G.plan), p = planFix(); const set = (on) => { if (k === 'mte') p.mte = on ? v : -1; else if (k === 'fill') p.fill = on ? v : (v === 'mid' ? 'buy' : 'mid'); else { const i = p[k].indexOf(v); if (on && i < 0) p[k].push(v); if (!on && i >= 0) p[k].splice(i, 1); } };
    set(false); const a = E.planView(); set(true); const b = E.planView(), opp = k === 'mte' || k === 'fill' ? null : G.offers[k][v].opp, r = b.rows.find((x) => x.k === k && (!opp || x.opp === opp)); G.plan = JSON.parse(keep); return { r, sure: a.odds >= 0.93 && b.odds >= 0.93, seed: a.seed - b.seed, odds: b.odds - a.odds, net: b.net - a.net, wins: b.W - a.W, march: b.march - a.march, buzz: b.buzz - a.buzz }; };
  // How the non-conference went: tests faced and losses taken.
  E.ncState = () => { let pts = 0, tests = 0, w = 0, l = 0; G.sched.forEach((g) => { if (!g.nc || !g.done || g.post || (g.h !== G.me && g.a !== G.me)) return; const win = (g.h === G.me) === (g.hs > g.as); if (win) w++; else l++; if (g.test) { tests++; pts += win ? 1 : 0.6; } }); return { pts, tests, w, l, march: marchOf(pts), shaken: shakeOf(l) }; };
  E.gameAdj = (g) => { if (!G.sched.length || G.ncNote === undefined) return 0; if (g.post) return E.ncState().march; if (g.conf) return -E.ncState().shaken; return 0; };

  function confSchedule(c) {
    const m = shuffle(E.members(c).slice()), n = m.length, k = D.confs[c][1], out = [], seen = {};
    const add = (a, b) => { const key = a < b ? a + '|' + b : b + '|' + a, second = seen[key]; seen[key] = 1; const h = second ? (second === a ? b : a) : (Math.random() < 0.5 ? a : b); if (!second) seen[key] = h; out.push({ h, a: h === a ? b : a, conf: 1 }); };
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) add(m[i], m[j]);
    let e = k - (n - 1), d = 1; while (e >= 2 && d < n / 2) { for (let i = 0; i < n; i++) add(m[i], m[(i + d) % n]); e -= 2; d++; }
    if (e >= 1 && n % 2 === 0) for (let i = 0; i < n / 2; i++) add(m[i], m[i + n / 2]);
    return out;
  }
  function buildSchedule() {
    const games = [], cnt = {}, wk = {}; const push = (g) => { g.id = games.length; g.done = false; g.hs = g.as = 0; games.push(g); };
    const busy = (id, w) => ((wk[id] || (wk[id] = {}))[w] || 0), take = (id, w) => { wk[id] = wk[id] || {}; wk[id][w] = (wk[id][w] || 0) + 1; };
    const place = (g, lo, hi, cap) => { const ws = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)); let w = ws.find((x) => busy(g.h, x) < cap && busy(g.a, x) < cap); if (w === undefined) w = ws.find((x) => busy(g.h, x) < cap + 1 && busy(g.a, x) < cap + 1); if (w === undefined) w = ws[0]; g.w = w; take(g.h, w); take(g.a, w); };
    // the player's non-conference plan
    const pv0 = E.planView(); G.buzz = pv0.buzz; G.young = E.rosterAge().young; const me = G.me, p = G.plan, o = G.offers, lows = shuffle(D.low.slice().sort((a, b) => a.pres - b.pres).slice(0, 34)), ncAdd = (g, lo, hi) => { g.nc = 1; place(g, lo, hi, 2); push(g); cnt[me] = (cnt[me] || 0) + 1; if (!S(g.h === me ? g.a : g.h).low) { const x = g.h === me ? g.a : g.h; cnt[x] = (cnt[x] || 0) + 1; } };
    if (p.mte >= 0) { const m = D.mte[p.mte], lo = m[5] === 3 ? 74 : m[5] === 2 ? 60 : 44, pool = shuffle(D.schools.filter((x) => x.id !== me && x.conf !== S(me).conf && T(x.id).pres >= lo && T(x.id).pres <= lo + 30)); for (let i = 0; i < m[6]; i++) { const x = pool[i] || D.schools.find((q) => q.id !== me && q.conf !== S(me).conf); const g = { h: me, a: x.id, neu: 1, lab: m[0], where: m[1], mte: p.mte, w: 3 }; take(me, 3); g.nc = 1; push(g); cnt[me] = (cnt[me] || 0) + 1; cnt[x.id] = (cnt[x.id] || 0) + 1; } G.guarGot += m[4]; }
    p.show.forEach((i) => { const x = o.show[i], v = D.venues[x.v]; ncAdd({ h: me, a: x.opp, neu: 1, lab: v[0], where: v[1], ven: x.v }, 1, 6); G.guarGot += x.pay; });
    const owedNext = [];
    p.hh.forEach((i) => { const x = o.hh[i]; ncAdd(x.home ? { h: me, a: x.opp } : { h: x.opp, a: me }, 0, 6); owedNext.push({ opp: x.opp, home: !x.home }); });
    (G.owed || []).forEach((x) => ncAdd(x.home ? { h: me, a: x.opp } : { h: x.opp, a: me }, 0, 6));
    p.pay.forEach((i) => { const x = o.pay[i]; ncAdd({ h: x.opp, a: me, lab: 'Guarantee game' }, 0, 6); G.guarGot += x.pay; });
    { const pool = shuffle(E.fillPool(p.fill).slice()), fc = E.fillCost(p.fill); for (let i = E.planCount(), k = 0; i < E.ncSlots(); i++, k++) { ncAdd({ h: me, a: pool[k % pool.length].id, buy: 1, mid: p.fill === 'mid' ? 1 : 0 }, 0, 6); G.guarPaid += fc; } }
    games.forEach((g) => { if (g.nc) g.test = T(g.h === me ? g.a : g.h).net <= 50; });
    G.owed = owedNext;
    // everyone else's non-conference games
    const open = []; D.schools.forEach((s) => { if (s.id === me) return; const need = 31 - D.confs[s.conf][1] - (cnt[s.id] || 0), hi = D.confs[s.conf][3] === 1, buys = Math.round(need * (hi ? 0.55 : 0.3)); for (let i = 0; i < buys; i++) { const g = { h: s.id, a: pick(lows).id, buy: 1, nc: 1 }; place(g, 0, 6, 3); push(g); } for (let i = buys; i < need; i++) open.push(s.id); });
    shuffle(open); while (open.length > 1) { const a = open.pop(); let j = open.findIndex((b) => b !== a && S(b).conf !== S(a).conf); if (j < 0) j = open.findIndex((b) => b !== a); if (j < 0) break; const b = open.splice(j, 1)[0], r = Math.random(), strong = T(a).pres >= T(b).pres ? a : b, weak = strong === a ? b : a; const g = r < 0.14 ? { h: a, a: b, neu: 1 } : r < 0.7 ? { h: strong, a: weak } : { h: weak, a: strong }; g.nc = 1; place(g, 0, 6, 3); push(g); }
    D.confOrder.forEach((c) => confSchedule(c).forEach((g) => { place(g, 6, 17, 2); push(g); }));
    G.sched = games;
  }
  E.myGames = () => G.sched.filter((g) => g.h === G.me || g.a === G.me).sort((a, b) => a.w - b.w || a.id - b.id);
  E.myNext = () => E.myGames().find((g) => !g.done);

  // ---------- games ----------
  E.atmosphere = (fill) => clamp(38 + fill * 40 + G.arena.students * 90 + G.arena.lv.board * 3, 0, 100);
  E.hca = (g) => { if (g.neu) return 0; if (g.h !== G.me) return 3.5; return 2.6 + E.atmosphere(g.fill === undefined ? E.expFill(g) : g.fill) / 45; };
  E.fairPrice = () => { const t = T(G.me), gp = t.w + t.l, last = G.lastWp === undefined ? 0.55 : G.lastWp, now = gp ? (t.w + 1.5) / (gp + 3) : last; return (8 + 0.045 * Math.pow(t.pres, 1.5)) * (0.78 + 0.44 * (0.5 * last + 0.5 * now)); };
  E.priceMult = (price) => { const x = Math.max(4, price) / E.fairPrice(); return Math.pow(1 / x, x <= 1 ? 0.45 : 0.6 + 1.5 * (x - 1)); };
  E.demand = (g, price) => { const opp = g.h === G.me ? g.a : g.h, o = T(opp), t = T(G.me), wp = t.w + t.l ? (t.w + 1.5) / (t.w + t.l + 3) : G.lastWp || 0.55; return G.fan * (0.74 + 0.5 * wp) * (S(opp).low ? 0.8 : 0.82 + o.pres / 260) * (g.conf ? 1.06 : 1) * E.priceMult(price === undefined ? G.bud.price : price) * (G.buzz || 1) * (1 + (G.arena.lv.conc + G.arena.lv.board - 2) * 0.02); };
  E.seats = () => Math.round(G.arena.cap * (1 - G.arena.students)) ;
  E.expFill = (g) => Math.min(1, E.demand(g) / G.arena.cap);
  E.priceGoodwill = (price) => { const over = (price === undefined ? G.bud.price : price) / E.fairPrice() - 1; return over > 0.1 ? -Math.min(0.08, (over - 0.1) * 0.12) : over < -0.1 ? Math.min(0.015, (-over - 0.1) * 0.05) : 0; };
  E.winProb = (g) => { const home = g.h === G.me, s = S(G.me), os = S(home ? g.a : g.h), mi = g.neu || home || os.low ? 0 : E.miles(s.lat, s.lon, os.lat, os.lon); const m = E.rate(g.h) - E.rate(g.a) + (g.neu ? 0 : home ? E.hca(g) : 3.5 + E.fatigue(mi)) + (home ? 1 : -1) * E.gameAdj(g); return phi((home ? m : -m) / 10.5); };
  function quad(oppNet, site) { const r = oppNet * 1.75, a = site === 'home' ? [30, 75, 160] : site === 'neutral' ? [50, 100, 200] : [75, 135, 240]; return r <= a[0] ? 0 : r <= a[1] ? 1 : r <= a[2] ? 2 : 3; }
  function simGame(g) {
    const mine = g.h === G.me || g.a === G.me, s = S(G.me); let hca = g.neu ? 0 : 3.5, att = 0, lines = [];
    if (mine) { const home = g.h === G.me, os = S(home ? g.a : g.h);
      if (home && !g.neu) { const cap = G.arena.cap; att = Math.round(Math.min(cap, E.demand(g) * rnd(0.94, 1.05))); g.att = att; g.fill = att / cap; hca = E.hca(g); G.homeN++; G.attSum += att; const paid = att - Math.min(att, cap * G.arena.students) * 0.75; G.gate += paid * G.bud.price / 1e6; G.conc = (G.conc || 0) + att * (5 + G.arena.lv.conc * 2.2) / 1e6; if (att >= cap) { G.sellStreak++; G.rec.sell = Math.max(G.rec.sell, G.sellStreak); } else G.sellStreak = 0; G.rec.maxAtt = Math.max(G.rec.maxAtt, att); }
      else if (!g.neu) { const mi = os.low ? 0 : E.miles(s.lat, s.lon, os.lat, os.lon); g.mi = mi; hca = 3.5 + E.fatigue(mi); G.travelCost += E.tripCost(mi); }
      else { const v = g.mte !== undefined ? D.mte[g.mte] : g.ven !== undefined ? D.venues[g.ven] : null, mi = v ? E.miles(s.lat, s.lon, v[2], v[3]) : 400; g.mi = mi; if (!(g.mte !== undefined && G.sched.some((x) => x.mte === g.mte && x.done && x.id !== g.id))) G.travelCost += E.tripCost(mi) * (g.mte !== undefined ? 1.6 : 1); hca = g.h === G.me ? -E.fatigue(mi) * 0.5 : E.fatigue(mi) * 0.5; } }
    const m = E.rate(g.h) - E.rate(g.a) + hca + (mine ? (g.h === G.me ? 1 : -1) * E.gameAdj(g) : 0) + gauss() * 10.5; let tot = Math.round(141 + gauss() * 13), hs = Math.round((tot + m) / 2), as = tot - hs; g.ot = 0; if (hs === as) { g.ot = 1; if (Math.random() < 0.5 + (E.rate(g.h) - E.rate(g.a)) / 80) hs += ri(2, 8); else as += ri(2, 8); hs += 7; as += 7; }
    g.hs = Math.max(38, hs); g.as = Math.max(38, as); if (g.hs === g.as) g.hs++; g.done = true;
    const hw = g.hs > g.as, th = T(g.h), ta = T(g.a), wn = hw ? th : ta, ls = hw ? ta : th; wn.w++; ls.l++; if (g.conf) { wn.cw++; ls.cl++; }
    const mar = clamp(g.hs - g.as, -28, 28); th.eff += mar - (g.neu ? 0 : 3.5) + (ta.rt - 70); th.gp++; ta.eff += -mar + (g.neu ? 0 : 3.5) + (th.rt - 70); ta.gp++;
    g.qh = quad(ta.net, g.neu ? 'neutral' : 'home'); g.qa = quad(th.net, g.neu ? 'neutral' : 'away'); if (th.q) th.q[g.qh * 2 + (hw ? 0 : 1)]++; if (ta.q) ta.q[g.qa * 2 + (hw ? 1 : 0)]++;
    if (mine) { const iw = (g.h === G.me) === hw; if (iw) G.wins++; const fin = g.hs - g.as, reg = g.ot ? 0 : fin, hd = Math.round(reg * rnd(0.25, 0.75) + gauss() * 5), base = Math.round(Math.min(g.hs, g.as) * rnd(0.43, 0.5)); g.half = hd >= 0 ? [base + hd, base] : [base, base - hd]; g.half[0] = Math.min(g.half[0], g.hs - (g.ot ? 9 : 4)); g.half[1] = Math.min(g.half[1], g.as - (g.ot ? 9 : 4));
      const hm = g.half[0] - g.half[1], worm = [0]; let cur = 0; for (let i = 1; i <= 20; i++) { const tgt = i <= 10 ? hm : fin, at = i <= 10 ? 10 : 20; cur += (tgt - cur) / (at - i + 1) + (i === 10 || i === 20 ? 0 : gauss() * 2.8); worm.push(i === 10 ? hm : i === 20 ? fin : Math.round(cur)); } g.worm = worm; mkBox(g); }
  }
  // Box score: points are handed out one basket at a time until they add up to the real score, first to halftime, then to the final.
  const pois = (l) => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
  const wpick = (w) => { let t = w.reduce((a, b) => a + b, 0) * Math.random(); for (let i = 0; i < w.length; i++) { t -= w[i]; if (t <= 0) return i; } return w.length - 1; };
  const USE = { PG: 1.05, SG: 1.15, SF: 1.05, PF: 0.95, C: 0.9 }, REB = { PG: 0.6, SG: 0.7, SF: 1.1, PF: 1.9, C: 2.3 }, AST = { PG: 2.6, SG: 1.3, SF: 1, PF: 0.6, C: 0.5 }, BLK = { PG: 0.2, SG: 0.3, SF: 0.7, PF: 1.6, C: 2.6 };
  function boxSide(ps, half, fin, ot) {
    // row: [name, pos, min, pts, fgm, fga, 3pm, 3pa, ftm, fta, reb, ast, to, stl, blk]
    const tm = ps.reduce((a, p) => a + p.m, 0), tot = 200 + (ot ? 25 : 0), rows = ps.map((p) => [p.n, p.pos, Math.round(p.m / tm * tot), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const w = ps.map((p) => p.m * Math.pow(p.ovr / 70, 3) * USE[p.pos] * rnd(0.55, 1.55)), three = ps.map((p) => (p.pos === 'C' ? 0.1 : p.pos === 'PF' ? 0.24 : 0.4) * rnd(0.6, 1.4));
    const mw = (T2) => ps.map((p) => p.m * T2[p.pos] * rnd(0.6, 1.5));
    const run = (target, frac) => { let sc = rows.reduce((a, r) => a + r[3], 0); while (sc < target) { const left = target - sc, i = wpick(w), r = rows[i]; let v = left === 1 ? 1 : Math.random() < 0.17 ? 1 : Math.random() < three[i] ? 3 : 2; if (v > left) v = left === 2 ? 2 : 1; r[3] += v; sc += v; if (v === 1) { r[8]++; r[9]++; if (Math.random() < 0.38) r[9]++; } else { r[4]++; r[5]++; if (v === 3) { r[6]++; r[7]++; } const miss = pois(v === 3 ? 1.75 : 0.88); r[5] += miss; if (v === 3) r[7] += miss; if (Math.random() < 0.56) { const aw = mw(AST); aw[i] = 0; rows[wpick(aw)][11]++; } } }
      const rb = mw(REB), tw = ps.map((p) => p.m * rnd(0.5, 1.6)), bw = mw(BLK); for (let k = pois(34 * frac); k > 0; k--) rows[wpick(rb)][10]++; for (let k = pois(11 * frac); k > 0; k--) rows[wpick(tw)][12]++; for (let k = pois(6 * frac); k > 0; k--) rows[wpick(tw)][13]++; for (let k = pois(3.4 * frac); k > 0; k--) rows[wpick(bw)][14]++; };
    run(half, 0.5); const h = rows.map((r) => { const c = r.slice(); c[2] = Math.round(r[2] * (ot ? 0.44 : 0.5)); return c; }); run(fin, 0.5 + (ot ? 0.12 : 0));
    return { h, f: rows.map((r) => r.slice()) };
  }
  // A player is hot when his last three games run well above his season average, cold when well below.
  E.streak = (p) => { const x = p.s; if (!x || x.g < 5 || !x.last || x.last.length < 3) return ''; const avg = x.pts / x.g, l3 = x.last.slice(-3).reduce((a, b) => a + b, 0) / 3; return avg >= 5 && l3 >= avg * 1.3 && l3 - avg >= 3 ? 'hot' : avg >= 7 && l3 <= avg * 0.65 ? 'cold' : ''; };
  E.gameScore = (r) => r[3] + 0.7 * r[10] + 0.7 * r[11] + r[13] + r[14] - r[12] - 0.6 * (r[5] - r[4]) - 0.4 * (r[9] - r[8]);
  E.boxTotal = (rows) => rows.reduce((a, r) => { for (let i = 2; i < 15; i++) a[i] += r[i]; return a; }, ['Team', '', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  function mkBox(g) { const home = g.h === G.me, my = home ? g.hs : g.as, op = home ? g.as : g.hs, mh = home ? g.half[0] : g.half[1], oh = home ? g.half[1] : g.half[0], l = E.lineup(), blow = Math.abs(my - op) >= 18;
    const mine = l.st.map((p) => ({ n: p.n, pos: p.pos, ovr: p.ovr, m: rnd(27, 35) - (blow ? 4 : 0) })).concat(l.bench.map((p) => ({ n: p.n, pos: p.pos, ovr: p.ovr, m: rnd(10, 19) })), blow ? l.deep.slice(0, 3).map((p) => ({ n: p.n, pos: p.pos, ovr: p.ovr, m: rnd(3, 8) })) : []);
    const ort = T(home ? g.a : g.h).rt, opp = E.POS.concat(['SG', 'PF', 'PG']).map((pos, i) => ({ n: '', pos, ovr: ort + (i < 5 ? 3 : -6), m: i < 5 ? 31 : 15 }));
    const a = boxSide(mine, mh, my, g.ot), b = boxSide(opp, oh, op, g.ot); g.box = { h: a.h, f: a.f, oh: E.boxTotal(b.h), of: E.boxTotal(b.f) };
    a.f.forEach((r) => { const p = G.roster.find((x) => x.n === r[0]); if (!p) return; const st = p.s || (p.s = { g: 0, min: 0, pts: 0, reb: 0, ast: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 }); st.g++; st.min += r[2]; st.pts += r[3]; st.fgm += r[4]; st.fga += r[5]; st.tpm += r[6]; st.tpa += r[7]; st.ftm += r[8]; st.fta += r[9]; st.reb += r[10]; st.ast += r[11]; (st.last = st.last || []).push(r[3]); if (st.last.length > 5) st.last.shift(); });
    const top = a.f.slice().sort((x, y) => y[3] - x[3])[0]; g.top = { n: top[0] }; g.pts = top[3]; }
  function playWeek(w) { G.sched.filter((g) => g.w === w && !g.done && !g.post).forEach(simGame); rankAll(); G.rkHist.push(T(G.me).rank); }
  E.weekMine = () => G.sched.filter((g) => g.w === G.week && !g.done && !g.post && (g.h === G.me || g.a === G.me)).sort((a, b) => a.id - b.id);
  function rankAll(pre) {
    const all = D.schools.concat(D.low), sc = {};
    all.forEach((s) => { const t = T(s.id), prior = (s.low ? E.lowBase(t.pres) : E.baseOf(t.pres)) - 70, obs = t.gp ? t.eff / t.gp : prior, k = s.low ? 0 : Math.min(1, t.gp / 14); t.ns = s.low ? t.rt - 70 + (t.form || 0) * 0.3 : prior * (1 - k) + obs * k; });
    all.slice().sort((a, b) => T(b.id).ns - T(a.id).ns).forEach((s, i) => (T(s.id).net = i + 1));
    D.schools.forEach((s) => { const t = T(s.id), gp = t.w + t.l; sc[s.id] = t.ns + (gp ? ((t.w - 0.45 * t.q[6]) / gp - 0.5) * 20 + t.q[0] * 1.9 + t.q[2] * 0.9 + t.q[4] * 0.15 - t.q[3] * 0.3 - t.q[5] * 1.2 - t.q[7] * 2.2 : 0); t.sel = sc[s.id]; });
    D.low.forEach((s) => { const t = T(s.id); t.sel = t.ns - 4 + (t.sw - 20) * 0.35; });
    D.schools.slice().sort((a, b) => sc[b.id] - sc[a.id]).forEach((s, i) => (T(s.id).rank = i + 1));
  }
  E.top = (n) => D.schools.slice().sort((a, b) => T(a.id).rank - T(b.id).rank).slice(0, n).map((s) => s.id);
  E.standings = (c) => E.members(c).sort((a, b) => { const x = T(a), y = T(b); return (y.cw - y.cl) - (x.cw - x.cl) || y.cw - x.cw || E.h2h(b, a) || x.net - y.net; });
  E.h2h = (a, b) => { let n = 0; G.sched.forEach((g) => { if (!g.done || g.post) return; if ((g.h === a && g.a === b) || (g.h === b && g.a === a)) n += (g.hs > g.as ? g.h : g.a) === a ? 1 : -1; }); return Math.sign(n); };

  // ---------- March ----------
  const winnerOf = (g) => (g.hs > g.as ? g.h : g.a);
  function postGame(a, b, lab, w, extra) { const hi = T(a).sel >= T(b).sel ? a : b, lo = hi === a ? b : a, g = Object.assign({ id: G.sched.length, h: hi, a: lo, neu: 1, post: lab, w, done: false, hs: 0, as: 0 }, extra || {}); G.sched.push(g); simGame(g); return g; }
  function ctSetup() { G.ct = { round: 0, c: {} }; D.confOrder.forEach((c) => { const st = E.standings(c); G.cc[c] = st[0]; G.ct.c[c] = { alive: st.slice(0, 8), seeds: st.slice(0, 8) }; }); if (G.cc[S(G.me).conf] === G.me) { G.ctitles++; news(S(G.me).name + ' wins the ' + D.confs[S(G.me).conf][0] + ' regular-season title.', 'title'); } }
  function ctRound() { const names = ['Quarterfinal', 'Semifinal', 'Championship'], r = G.ct.round; D.confOrder.forEach((c) => { const x = G.ct.c[c], a = x.alive, nx = []; for (let i = 0; i < a.length / 2; i++) { const g = postGame(a[i], a[a.length - 1 - i], D.confs[c][0] + ' Tournament ' + names[r + (a.length === 8 ? 0 : a.length === 4 ? 1 : 2) - r], 18, { ct: c }); nx.push(winnerOf(g)); } x.alive = nx.sort((p, q) => x.seeds.indexOf(p) - x.seeds.indexOf(q)); if (nx.length === 1) { G.ctc[c] = nx[0]; if (nx[0] === G.me) { G.ctitles++; G.postRev += 0.3; news(S(G.me).name + ' wins the ' + D.confs[c][0] + ' Tournament and the automatic bid.', 'title'); } } }); G.ct.round++; rankAll(); }
  E.ctAlive = () => G.ct && G.ct.c[S(G.me).conf].alive.includes(G.me) && G.ct.c[S(G.me).conf].alive.length > 1;
  E.bubble = () => { const autos = D.confOrder.map((c) => G.ctc[c] || (G.ct ? null : E.standings(c)[0]) || E.standings(c)[0]), leagues = {}; D.low.forEach((s) => { const t = T(s.id); if (!leagues[s.league] || t.sel > T(leagues[s.league]).sel) leagues[s.league] = s.id; }); const lowAutos = Object.values(leagues), nAt = 68 - autos.length - lowAutos.length;
    const pool = D.schools.map((s) => s.id).filter((id) => !autos.includes(id) && (T(id).w > T(id).l || T(id).w + T(id).l < 20)).sort((a, b) => T(b).sel - T(a).sel); return { autos, lowAutos, at: pool.slice(0, nAt), out: pool.slice(nAt, nAt + 8), nAt }; };
  function selection() {
    const b = E.bubble(), field = b.autos.concat(b.lowAutos, b.at), isAuto = (id) => b.autos.includes(id) || b.lowAutos.includes(id), by = (a, c) => T(c).sel - T(a).sel;
    const last4 = b.at.slice(-4), low4 = b.autos.concat(b.lowAutos).sort(by).slice(-4), ff = [];
    [[last4[0], last4[3]], [last4[1], last4[2]], [low4[0], low4[3]], [low4[1], low4[2]]].forEach((p) => { const g = postGame(p[0], p[1], 'First Four', 19, { nc2: 1 }); ff.push({ a: g.h, b: g.a, as: g.hs, bs: g.as, w: winnerOf(g), g: g.id }); });
    const losers = ff.map((x) => (x.w === x.a ? x.b : x.a)), f64 = field.filter((id) => !losers.includes(id)).sort(by), seeds = {}, regions = [[], [], [], []];
    f64.forEach((id, i) => { const line = Math.floor(i / 4), k = i % 4, r = line % 2 ? 3 - k : k; regions[r][line] = id; seeds[id] = line + 1; });
    losers.forEach((id) => (seeds[id] = seeds[ff.find((x) => x.a === id || x.b === id).w]));
    G.cut = T(b.at[b.at.length - 1]).sel; G.ncaa = { field, autos: b.autos.concat(b.lowAutos), out: b.out.slice(0, 4), last4, seeds, regions, ff, rounds: [], round: 0, champ: '', names: shuffle(['East', 'West', 'South', 'Midwest']) };
    const me = G.me, sd = seeds[me]; G.inField = field.includes(me);
    if (G.inField) { G.bids++; G.postRev += 0.35; news('Selection Sunday: ' + S(me).name + ' is in the field as a No. ' + sd + ' seed' + (last4.includes(me) ? ', one of the last four in. You play in the First Four.' : '.'), 'title'); if (losers.includes(me)) { G.result = 'Lost in the First Four'; } }
    else news('Selection Sunday: ' + S(me).name + ' is left out.' + (b.out.includes(me) ? ' You were the ' + ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][b.out.indexOf(me)] + ' team out.' : ''), 'title');
    const ORD = [1, 16, 8, 9, 5, 12, 4, 13, 6, 11, 3, 14, 7, 10, 2, 15]; G.ncaa.cur = regions.map((r) => ORD.map((s) => r[s - 1]));
    G.ncaa.aliveMe = G.inField && !losers.includes(me);
  }
  function ncaaRound() {
    const N = G.ncaa, r = N.round, out = [], me = G.me;
    if (r < 4) N.cur = N.cur.map((list, ri2) => { const nx = []; for (let i = 0; i < list.length; i += 2) { const g = postGame(list[i], list[i + 1], D.rounds[r + 1], 20 + r); const w = winnerOf(g); out.push({ a: list[i], b: list[i + 1], as: g.h === list[i] ? g.hs : g.as, bs: g.h === list[i] ? g.as : g.hs, w, reg: ri2, g: g.id }); nx.push(w); } return nx; });
    else if (r === 4) { const f = N.cur.map((l) => l[0]), nx = []; [[0, 1], [2, 3]].forEach((p) => { const g = postGame(f[p[0]], f[p[1]], D.rounds[5], 24); const w = winnerOf(g); out.push({ a: f[p[0]], b: f[p[1]], as: g.h === f[p[0]] ? g.hs : g.as, bs: g.h === f[p[0]] ? g.as : g.hs, w, reg: -1, g: g.id }); nx.push(w); }); N.f4 = f; N.cur = [nx]; if (f.includes(me)) { G.ff++; news(S(me).name + ' is in the Final Four.', 'title'); } }
    else { const f = N.cur[0], g = postGame(f[0], f[1], D.rounds[6], 25), w = winnerOf(g); out.push({ a: f[0], b: f[1], as: g.h === f[0] ? g.hs : g.as, bs: g.h === f[0] ? g.as : g.hs, w, reg: -1, g: g.id }); N.champ = w; if (w === me) { G.titles++; news(S(me).name + ' wins the national championship.', 'title'); } else news(S(w).name + ' wins the national championship.', ''); }
    N.rounds.push(out); const mine = out.find((x) => x.a === me || x.b === me);
    if (mine) { G.postRev += 0.5; if (mine.w === me) { if (r === 1) G.s16++; G.result = r === 5 ? 'National champions' : 'Won in the ' + D.rounds[r + 1]; } else { N.aliveMe = false; G.result = 'Lost in the ' + D.rounds[r + 1]; } }
    N.round++; if (N.champ) N.aliveMe = false;
  }
  E.setPicks = (ff, champ) => { G.picks = { ff, champ, pts: null }; };
  function scorePicks() { const p = G.picks, N = G.ncaa; if (!p || !N.f4) return; p.hit = p.ff.filter((id) => N.f4.includes(id)).length; p.champHit = p.champ === N.champ; p.pts = p.hit * 10 + (p.champHit ? 30 : 0); if (p.pts) { G.donor = clamp(G.donor + p.hit, 0, 100); news('Your bracket: ' + p.hit + ' of 4 Final Four teams' + (p.champHit ? ' and the champion' : '') + '. ' + p.pts + ' points.', 'you'); } }

  // ---------- money ----------
  E.fin = (cal) => {
    const s = S(G.me), t = T(G.me), c = D.confs[s.conf], mg = E.myGames(), played = mg.some((g) => g.done);
    let gate = G.gate || 0, conc = G.conc || 0, travel = G.travelCost || 0, guarP = G.guarPaid || 0, guarG = G.guarGot || 0;
    if (!G.sched.length) { const empty = E.planCount() === 0, keep = JSON.stringify(G.plan); if (empty) E.planSet('preset', 'balanced'); const pv = E.planView(), auto = 0; if (empty) G.plan = JSON.parse(keep);
      const mates = E.members(s.conf).filter((x) => x !== G.me), avgMi = mates.reduce((a, x) => a + E.miles(s.lat, s.lon, S(x).lat, S(x).lon), 0) / mates.length, hn = c[1] / 2 + pv.home + auto, fake = { h: G.me, a: mates[0], conf: 1 }, att = Math.min(G.arena.cap, E.demand(fake) * 0.97);
      gate = hn * (att - Math.min(att, G.arena.cap * G.arena.students) * 0.75) * G.bud.price / 1e6; conc = hn * att * (5 + G.arena.lv.conc * 2.2) / 1e6; travel = (c[1] / 2) * E.tripCost(avgMi) + pv.travel; guarP = -pv.rows.filter((r) => r.buy).reduce((a, r) => a + r.cash, 0) + auto * G.offers.buyCost; guarG = pv.rows.filter((r) => r.cash > 0).reduce((a, r) => a + r.cash, 0); }
    else mg.filter((g) => !g.done && !g.post).forEach((g) => { if (g.h === G.me && !g.neu) { const att = Math.min(G.arena.cap, E.demand(g)); gate += (att - Math.min(att, G.arena.cap * G.arena.students) * 0.75) * G.bud.price / 1e6; conc += att * (5 + G.arena.lv.conc * 2.2) / 1e6; } else if (!g.neu) { const os = S(g.h); travel += E.tripCost(os.low ? 0 : E.miles(s.lat, s.lon, os.lat, os.lon)); } });
    const rev = { 'Ticket sales': gate, 'Premium seating': G.arena.lv.club * (0.25 + t.pres / 90) * (G.fan / 12000), 'Concessions and merchandise': conc, 'Conference and TV': c[2] * (0.85 + t.pres / 500), 'NCAA tournament': G.postRev || 0, 'Event payouts and guarantees': guarG, 'Donors': (0.3 + t.pres / 28) * (G.donor / 55) * (c[3] === 1 ? 1 : 0.45), 'Sponsors and naming': (G.naming ? G.naming.amt : 0) + G.fan / 22000, 'University support': G.subsidy || 0 };
    const exp = { 'Coaching staff': G.hc.sal * 1.45, 'Player pool': G.bud.nil, 'Recruiting': G.bud.rec, 'Team travel': travel, 'Game guarantees paid': guarP, 'Scholarships and support': 13 * 0.07 + 0.4, 'Arena and operations': G.ops || 0, 'Debt service': G.debt * 0.075 };
    const R = Object.values(rev).reduce((a, b) => a + b, 0), X = Object.values(exp).reduce((a, b) => a + b, 0);
    return { rev: R, exp: X, net: R - X, lines: { rev, exp }, avgAtt: G.homeN ? G.attSum / G.homeN : 0, played };
  };
  E.payDebt = (m) => { m = Math.min(m, G.debt, Math.max(0, G.cash)); if (m <= 0) return 'Nothing to pay.'; G.debt = +(G.debt - m).toFixed(2); G.cash -= m; return ''; };
  E.borrow = (m) => { const room = E.fin().rev * 1.2 - G.debt; if (m > room) return 'The bank will not lend that much.'; G.debt += m; G.cash += m; return ''; };
  E.namingQuote = () => +(0.15 + T(G.me).pres / 60 * (G.fan / 9000)).toFixed(2);
  E.naming = (sponsor) => { if (G.naming) return 'A deal is already in place.'; const amt = E.namingQuote(); G.naming = { amt, left: 8, old: G.arena.name }; G.arena.name = sponsor + ' ' + pick(['Arena', 'Center', 'Pavilion']); G.donor = clamp(G.donor - 3, 0, 100); news('The arena is renamed ' + G.arena.name + ' in an eight-year deal worth ' + E.money(amt) + ' a year.', 'build'); return ''; };

  // ---------- arena ----------
  E.UP = { club: ['Courtside club and suites', 'Premium seating revenue', [3, 7, 14]], board: ['Videoboard and sound', 'Atmosphere and a little demand', [1.5, 4, 8]], practice: ['Practice facility', 'Recruiting and player development', [4, 10, 20]], conc: ['Concourses and concessions', 'More spent per fan', [1.5, 4, 8]], locker: ['Locker room and players’ lounge', 'Recruiting and keeping players', [1, 3, 6]] };
  E.upCost = (k) => { const lv = G.arena.lv[k]; return lv >= 4 ? null : +(E.UP[k][2][lv - 1] * (0.6 + G.arena.cap / 20000)).toFixed(1); };
  E.build = (k, how) => { let cost, label, apply;
    if (E.UP[k]) { cost = E.upCost(k); if (cost === null) return 'Already at the top level.'; label = E.UP[k][0]; apply = { k }; }
    else if (k === 'seats+') { cost = +(1500 * 0.011).toFixed(1); label = 'Add 1,500 seats'; apply = { seats: 1500 }; }
    else if (k === 'seats-') { cost = 1.2; label = 'Remove 1,000 seats for wider rows and a tighter bowl'; apply = { seats: -1000 }; if (G.arena.cap < 3500) return 'The building is already small.'; }
    else return 'Unknown project.';
    if (G.proj.some((p) => p.key === k)) return 'Already under way.';
    if (how === 'cash') { if (G.cash < cost) return 'Not enough cash.'; G.cash -= cost; } else if (how === 'debt') { const e = E.borrow(cost); if (e) return e; G.cash -= cost; } else if (how === 'donor') { if (G.donor < 45) return 'Donors are not in a giving mood.'; const gift = Math.min(cost, +(cost * rnd(0.4, 0.8) * G.donor / 70).toFixed(1)); if (G.cash < cost - gift) return 'The gift covers ' + E.money(gift) + '; you are short the rest.'; G.cash -= cost - gift; G.donor = clamp(G.donor - 12, 0, 100); news('A donor gives ' + E.money(gift) + ' toward ' + label.toLowerCase() + '.', 'build'); }
    G.proj.push(Object.assign({ key: k, label, cost, left: E.UP[k] ? 1 : 1 }, apply)); news('Approved: ' + label + ' (' + E.money(cost) + '). Ready for next season.', 'build'); return ''; };
  function finishProjects() { G.proj.forEach((p) => { if (p.k) G.arena.lv[p.k]++; if (p.seats) { G.arena.cap = Math.max(2000, G.arena.cap + p.seats); } G.built++; news('Finished: ' + p.label + '.', 'build'); }); G.proj = []; }
  E.setStudents = (v) => { G.arena.students = clamp(v, 0.04, 0.3); };
  E.setCourt = (k, v) => { G.arena.court[k] = v; };
  E.rename = (n) => { n = String(n || '').replace(/[<>]/g, '').trim().slice(0, 40); if (!n) return 'Type a name first.'; if (G.naming) return 'A sponsor owns the name for ' + G.naming.left + ' more years.'; G.arena.name = n; return ''; };

  // ---------- recruiting and roster ----------
  E.openSpots = () => 13 - G.roster.length;
  function mkBoard() { const t = T(G.me), base = E.baseOf(t.pres), list = [];
    for (let i = 0; i < 10; i++) { const stars = clamp(Math.round(2.6 + (t.pres - 55) / 22 + gauss() * 0.8), 2, 5), p = mkPlayer(48 + stars * 6.5, 1, E.POS[i % 5]); p.pot = Math.round(clamp(p.ovr + 8 + stars * 2 + rnd(0, 5), p.ovr, 99)); list.push(Object.assign(p, { stars, kind: 'hs', ask: +(0.01 * Math.pow(stars, 2.6) * (0.4 + t.pres / 120)).toFixed(2) })); }
    for (let i = 0; i < 6; i++) { const p = mkPlayer(base + rnd(-4, 7), ri(2, 4), pick(E.POS)); list.push(Object.assign(p, { kind: 'portal', ask: +(E.value(p) * rnd(1.05, 1.5)).toFixed(2) })); }
    list.forEach((p) => { p.odds = E.recOdds(p); }); G.rboard = list; G.targets = []; }
  E.recOdds = (p) => { const t = T(G.me), need = G.roster.filter((x) => x.pos === p.pos && x.ovr >= p.ovr).length; const stars = p.stars || clamp(Math.round((p.ovr - 50) / 7), 2, 5); return clamp(0.5 + (t.pres - 30 - stars * 13) / 70 + (G.hc.rec - 60) / 160 + (G.arena.lv.practice + G.arena.lv.locker - 2) * 0.035 + (G.bud.rec - 0.3) * 0.12 - need * 0.05, 0.04, 0.95); };
  E.committed = () => (G.targets || []).reduce((s, i) => s + G.rboard[i].ask, 0);
  E.nilRoom = () => G.bud.nil - E.payroll() - E.committed();
  E.target = (i) => { const k = G.targets.indexOf(i); if (k >= 0) { G.targets.splice(k, 1); return ''; } if (G.targets.length >= E.openSpots()) return 'No open roster spots left.'; if (G.rboard[i].ask > E.nilRoom() + 1e-9) return 'Not enough room in the player pool. Raise it in Money.'; G.targets.push(i); return ''; };
  E.autoTargets = () => { G.targets = []; G.rboard.map((p, i) => i).sort((a, b) => (G.rboard[b].ovr + G.rboard[b].odds * 12) - (G.rboard[a].ovr + G.rboard[a].odds * 12)).forEach((i) => { if (G.targets.length < E.openSpots() && G.rboard[i].ask <= E.nilRoom() + 1e-9) G.targets.push(i); }); };
  function signing() { const got = []; G.targets.forEach((i) => { const p = G.rboard[i]; if (Math.random() < p.odds && G.roster.length < 13) { const q = { n: p.n, pos: p.pos, yr: p.yr, ovr: p.ovr, pot: p.pot, isNew: 1 }; G.roster.push(q); got.push(p); } });
    const t = T(G.me); while (G.roster.length < 13) { const need = E.POS.slice().sort((a, b) => G.roster.filter((x) => x.pos === a).length - G.roster.filter((x) => x.pos === b).length)[0]; G.roster.push(Object.assign(mkPlayer(E.baseOf(t.pres) - 7 + (G.hc.rec - 60) / 10, ri(1, 2), need), { isNew: 1 })); }
    G.signed = got.map((p) => ({ n: p.n, pos: p.pos, ovr: p.ovr, stars: p.stars, kind: p.kind })); G.missed = G.targets.length - got.length;
    news('Signing period: ' + (got.length ? 'you land ' + got.map((p) => p.n + ' (' + p.pos + ', ' + (p.kind === 'portal' ? 'transfer' : p.stars + '-star') + ')').join(', ') : 'none of your targets signed') + '.' + (G.missed ? ' ' + G.missed + ' went elsewhere.' : ''), 'you'); G.rboard = null; G.targets = []; }
  function turnover() { const st = E.lineup().st, cov = G.bud.nil / Math.max(0.01, E.payroll()), gone = [];
    G.roster = G.roster.filter((p) => { let out = ''; if (p.yr >= 4) out = 'graduated'; else if (p.ovr >= 87 && Math.random() < 0.65) out = 'NBA draft'; else if (Math.random() < (st.includes(p) ? clamp(0.3 * (1 - cov), 0, 0.3) : p.yr >= 2 && p.ovr >= T(G.me).rt - 12 ? 0.22 : 0.08) - (G.arena.lv.locker - 1) * 0.02) out = 'transfer portal'; if (out) gone.push({ n: p.n, pos: p.pos, ovr: p.ovr, why: out }); return !out; });
    G.roster.forEach((p) => { p.yr++; p.isNew = 0; p.ovr = Math.round(clamp(p.ovr + (p.pot - p.ovr) * (0.3 + (G.hc.dev - 50) / 250 + (G.arena.lv.practice - 1) * 0.03 + (st.includes(p) ? 0.08 : 0)) + rnd(-1, 1.5), 40, p.pot)); });
    G.gone = gone; }
  E.coachPool = () => G.cpool || (G.cpool = Array.from({ length: 5 }, (_, i) => mkCoach(40 + T(G.me).pres * 0.45 + (i - 1) * 5)));
  E.hire = (i) => { const c = E.coachPool()[i], buy = G.hc ? +(G.hc.sal * Math.max(0, G.hc.yrs) * 0.6).toFixed(2) : 0; if (G.cash < buy) return 'You cannot cover the ' + E.money(buy) + ' buyout.'; G.cash -= buy; G.oneoff -= buy; news(G.hc.n + ' is out' + (buy ? ' (' + E.money(buy) + ' buyout)' : '') + '. ' + c.n + ' is the new head coach.', 'you'); G.hc = c; G.hcYrs = 0; G.cpool = null; G.board = clamp(G.board + 4, 0, 100); return ''; };

  // ---------- the year ----------
  E.GOALS = { bid: ['Make the NCAA tournament', 'Hear your name on Selection Sunday.'], s16: ['Reach the Sweet 16', 'Win two games in March.'], ff: ['Reach the Final Four', 'Win a region.'], natty: ['Win a national championship', 'Cut down the nets.'], conf: ['Win a conference title', 'Regular season or tournament.'], sell: ['Sell out a full season', 'Every home game at capacity.'] };
  E.goalDone = () => ({ bid: G.bids >= 1, s16: G.s16 >= 1, ff: G.ff >= 1, natty: G.titles >= 1, conf: G.ctitles >= 1, sell: (G.sellSeasons || 0) >= 1 }[G.goal]);
  E.legacy = () => Math.round(G.titles * 150 + G.ff * 60 + G.s16 * 14 + G.bids * 6 + G.ctitles * 12 + G.wins * 0.3 + G.built * 4 + (G.clean || 0) * 3 + (G.legacyBonus || 0) - (G.reds || 0) * 10);
  E.legacyTier = (n) => (n >= 900 ? 'Name on the court' : n >= 500 ? 'Hall of Fame AD' : n >= 250 ? 'Program builder' : n >= 120 ? 'Respected administrator' : n >= 50 ? 'Getting established' : 'New in the chair');
  E.expected = () => { const mg = E.myGames().filter((g) => !g.post); return mg.reduce((a, g) => a + E.winProb(g), 0); };
  function evaluate() { const t = T(G.me), f = E.fin(), perf = t.w - (G.exp || t.w), tour = (G.inField ? 3 + (G.ncaa.rounds.filter((r) => r.some((x) => x.w === G.me)).length) * 3 : 0) - (T(G.me).pres > 85 ? 9 : T(G.me).pres > 70 ? 5 : T(G.me).pres > 58 ? 1 : -2);
    G.board = clamp(G.board * 0.78 + 12 + perf * 1.8 + tour + (f.net - G.oneoff < -0.05 * f.rev ? -8 : 2), 0, 100); G.donor = clamp(G.donor * 0.85 + 8 + perf * 1.2 + (G.inField ? 5 : -2), 0, 100);
    const g = (x) => (x >= 3.7 ? 'A' : x >= 3 ? 'B' : x >= 2 ? 'C' : x >= 1 ? 'D' : 'F'), win = clamp(2.4 + perf * 0.45, 0, 4), mar = G.inField ? clamp(2.6 + G.ncaa.rounds.filter((r) => r.some((x) => x.w === G.me)).length * 0.6, 0, 4) : (G.startPres > 70 ? 0.5 : 1.6), mon = clamp(2.6 + (f.net - G.oneoff) / Math.max(1, f.rev) * 25, 0, 4), bld = clamp(1.6 + (f.avgAtt / G.arena.cap) * 2.4, 0, 4);
    G.card = { Wins: g(win), March: g(mar), Money: g(mon), Building: g(bld), gpa: +((win + mar + mon + bld) / 4).toFixed(2), perf: +perf.toFixed(1) }; }
  function closeYear() {
    const t = T(G.me), f = E.fin(), net = f.net; G.cash += net; if (net - G.oneoff < 0) G.reds = (G.reds || 0) + 1; else G.clean = (G.clean || 0) + 1;
    if (G.cash < 0) { const loan = +(-G.cash * 1.08).toFixed(2); G.debt += loan; G.cash = 0; G.board = clamp(G.board - 8, 0, 100); news('The year closes in the red. The gap becomes a ' + E.money(loan) + ' loan from the university.', 'you'); }
    if (G.homeN && G.attSum / G.homeN >= G.arena.cap * 0.999) G.sellSeasons = (G.sellSeasons || 0) + 1;
    const gw = E.priceGoodwill(); G.fan *= 1 + gw + (t.w / Math.max(1, t.w + t.l) - 0.52) * 0.1 + (G.inField ? 0.02 : 0); if (gw < -0.01) news('Fans are angry about ticket prices. The fan base shrinks ' + Math.round(-gw * 100) + '%.', 'you');
    G.hist.unshift({ y: G.year, s: E.season(), w: t.w, l: t.l, cw: t.cw, cl: t.cl, net: t.net, rank: t.rank, res: G.inField ? G.result || 'NCAA tournament' : 'Missed the tournament', seed: G.inField ? G.ncaa.seeds[G.me] : 0, champ: G.ncaa.champ, sch: G.me, cn: D.confs[S(G.me).conf][0], ct: (G.cc[S(G.me).conf] === G.me ? 1 : 0) + (G.ctc[S(G.me).conf] === G.me ? 1 : 0), rev: +f.rev.toFixed(1), xp: +f.exp.toFixed(1), fin: +net.toFixed(2), att: Math.round(f.avgAtt), cap: G.arena.cap, coach: G.hc.n, gpa: G.card ? G.card.gpa : 0, natl: G.ncaa.champ === G.me ? 1 : 0, f4: G.ncaa.f4 && G.ncaa.f4.includes(G.me) ? 1 : 0 });
    G.lastWp = t.w / Math.max(1, t.w + t.l);
    // prestige moves with results
    D.schools.forEach((s) => { const x = T(s.id), tgt = clamp(100 - x.net * 0.55 + (G.ncaa.field.includes(s.id) ? 4 : 0) + (G.ncaa.champ === s.id ? 8 : 0), 25, 99); x.pres = clamp(x.pres * 0.88 + tgt * 0.12, 25, 99); });
    if (G.naming && --G.naming.left <= 0) { news('The naming deal expires. It is ' + G.naming.old + ' again.', 'build'); G.arena.name = G.naming.old; G.naming = null; }
    G.ops = +(G.ops * 1.02 + Math.max(0, net) * 0.3).toFixed(2);
    G.hc.yrs--; G.hcYrs++; if (G.hc.yrs <= 0) { G.hc.yrs = 3; G.hc.sal = +(G.hc.sal * (t.w >= 22 ? 1.25 : 1.05)).toFixed(2); news(G.hc.n + ' signs a three-year extension at ' + E.money(G.hc.sal) + '.', 'you'); }
    { const cov = clamp(G.bud.nil / Math.max(0.01, E.payroll()), 0.6, 1.3); turnover(); const per = E.payroll() / Math.max(1, G.roster.length); G.bud.nil = +(cov * E.payroll() + E.openSpots() * per * 1.15).toFixed(2); }
    finishProjects(); G.cpool = null;
    if (G.board < 12 && G.year - G.stops[G.stops.length - 1].from >= 1) G.over = { why: 'The president has lost confidence after ' + E.season() + '.' };
    else if (G.debt * 0.075 > f.rev * 0.2) G.over = { why: 'Debt payments passed 20% of the program’s income.' };
    mkJobs();
    G.year++; G.yrs = (G.yrs || 0) + 1; G.result = ''; G.inField = false;
    newSeason(false); mkBoard();
  }
  E.rep = () => clamp(T(G.me).pres + (G.board - 55) * 0.3 + G.titles * 6 + G.ff * 3 + Math.min(10, G.bids) * 0.8, 0, 120);
  // Each spring some AD jobs open. Schools a step above you may call; you can also interview for one opening a year.
  function mkJobs() { const me = G.me, rp = E.rep(), mine = T(me).pres, pool = shuffle(D.schools.filter((s) => s.id !== me)); G.applied = null;
    if (G.over) { G.openings = pool.filter((s) => T(s.id).pres < mine - 4).slice(0, 4).map((s) => s.id); G.jobs = G.openings.slice(0, 3); return; }
    G.openings = pool.filter((s) => T(s.id).pres > mine + 4).slice(0, 4).concat(pool.filter((s) => Math.abs(T(s.id).pres - mine) <= 4).slice(0, 2), pool.filter((s) => T(s.id).pres < mine - 4).slice(0, 1)).map((s) => s.id).sort((a, b) => T(b).pres - T(a).pres);
    G.jobs = G.openings.filter((id) => T(id).pres > mine + 4 && T(id).pres <= rp + 2 && T(id).pres <= mine + 20 && Math.random() < 0.45).slice(0, 2);
    if (G.jobs.length) news(G.jobs.map((j) => S(j).name).join(' and ') + ' ' + (G.jobs.length > 1 ? 'have' : 'has') + ' called about the athletic director job.', 'you'); }
  E.jobOdds = (id) => ((G.jobs || []).includes(id) ? 1 : clamp(0.5 + (E.rep() - T(id).pres) / 26, 0.03, 0.9));
  E.applyJob = (id) => { if (!(G.openings || []).includes(id)) return 'That job is not open.'; if ((G.jobs || []).includes(id)) return ''; if (G.applied) return 'One interview a year. You already sat down with ' + S(G.applied).name + '.'; G.applied = id; if (Math.random() < E.jobOdds(id)) { G.jobs.push(id); news(S(id).name + ' offers you the athletic director job.', 'you'); return ''; } G.board = clamp(G.board - 3, 0, 100); news(S(id).name + ' went another way. Word of the interview got back to campus.', 'you'); return S(id).name + ' went another way.'; };
  E.takeJob = (id) => { if (!(G.jobs || []).includes(id)) return 'That job is not on offer.'; G.stops[G.stops.length - 1].to = G.year; G.over = null; G.jobs = []; G.openings = []; seat(id); newSeason(true); mkBoard(); news('You take the job at ' + S(id).name + '.', 'you'); return ''; };

  E.when = () => { const p = G.phase; if (p === 'recruit') return 'April ' + G.year + ' · signing period'; if (p === 'schedule') return 'Summer ' + G.year + ' · scheduling'; if (p === 'season') { const d = new Date(Date.UTC(G.year, 10, 3 + G.week * 7)); return 'Week ' + (G.week + 1) + ' · ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); } if (p === 'ctourn') return 'Championship Week'; if (p === 'selection') return 'Selection Sunday'; if (p === 'ncaa') return G.ncaa && G.ncaa.round < 6 ? D.rounds[G.ncaa.round + 1] : 'One Shining Moment'; return 'April ' + (G.year + 1); };
  E.weekDate = (w) => new Date(Date.UTC(G.year, 10, 3 + Math.min(w, 26) * 7 + (w >= 18 ? 7 : 0))).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  E.nextLabel = () => { const p = G.phase; if (p === 'recruit') return 'Finish the signing period'; if (p === 'schedule') return 'Lock the schedule and tip off'; if (p === 'season') { const m = E.myGames().find((g) => !g.done && !g.post); if (!m) return 'Finish the regular season'; const home = m.h === G.me, o = S(home ? m.a : m.h); return 'Play ' + (m.neu ? 'vs ' : home ? 'vs ' : 'at ') + o.name; } if (p === 'ctourn') return E.ctAlive() ? 'Play the ' + D.confs[S(G.me).conf][0] + ' Tournament ' + ['quarterfinal', 'semifinal', 'final'][G.ct.round] : 'Sim the conference tournaments'; if (p === 'selection') return 'Go to Selection Sunday'; if (p === 'ncaa') return G.ncaa.aliveMe ? 'Play the ' + D.rounds[G.ncaa.round + 1] : G.ncaa.champ ? 'Close the season' : 'Sim the rest of the tournament'; return 'Start the offseason'; };
  E.advance = () => {
    const p = G.phase;
    if (p === 'recruit') { signing(); G.phase = 'schedule'; }
    else if (p === 'schedule') { G.jobs = []; G.openings = []; buildSchedule(); G.exp = E.expected(); G.phase = 'season'; G.week = 0; rankAll(true); G.rkHist = [T(G.me).rank]; }
    else if (p === 'season') { for (;;) { const m = E.weekMine(); if (m.length > 1) { simGame(m[0]); rankAll(); break; } playWeek(G.week); G.week++; if (G.week === 7 && !G.ncNote) { G.ncNote = 1; const st = E.ncState(); news('Non-conference play is done at ' + st.w + '-' + st.l + '. ' + (st.tests ? st.tests + ' game' + (st.tests > 1 ? 's' : '') + ' against top-50 teams' : 'No games against top-50 teams') + ': ' + (st.march >= 0 ? '+' : '−') + Math.abs(st.march).toFixed(1) + ' in March.' + (st.shaken ? ' ' + st.l + ' losses have shaken a young team: −' + st.shaken.toFixed(1) + ' in league play.' : ''), 'you'); } if (G.week > 17) { G.phase = 'ctourn'; ctSetup(); break; } if (m.length) break; } }
    else if (p === 'ctourn') { ctRound(); while (G.ct.round < 3 && !E.ctAlive()) ctRound(); if (G.ct.round >= 3) G.phase = 'selection'; }
    else if (p === 'selection') { selection(); G.phase = 'ncaa'; }
    else if (p === 'ncaa') { if (G.ncaa.champ) { scorePicks(); evaluate(); G.phase = 'review'; } else { ncaaRound(); while (!G.ncaa.champ && !G.ncaa.aliveMe) ncaaRound(); } }
    else if (p === 'review') { closeYear(); G.phase = G.over ? 'review' : 'recruit'; if (G.over) G.phase = 'fired'; }
    E.scenCheck();
  };
  E.simTo = (what) => { let n = 0; while (n++ < 60) { if (what === 'conf' && (G.phase !== 'season' || G.week >= 6)) break; if (what === 'march' && G.phase !== 'season') break; if (what === 'year' && G.phase === 'review') break; if (G.phase === 'fired') break; if (G.phase === 'recruit') E.autoTargets(); if (G.phase === 'schedule' && E.planCount() === 0) E.planSet('preset', 'balanced'); E.advance(); } };
  E.scenSet = (name, n, diff) => { G.scen = { name, n, diff, start: G.year, by: G.year + n - 1, res: null }; };
  E.scenCheck = () => { const sc = G.scen; if (!sc || sc.res) return; if (E.goalDone()) { const used = G.year - sc.start + 1; sc.res = used <= Math.ceil(sc.n / 2) ? 'gold' : 'silver'; sc.used = used; G.legacyBonus = (G.legacyBonus || 0) + (sc.res === 'gold' ? 60 : 35) * (0.6 + sc.diff * 0.2); } else if (G.phase === 'review' && G.year >= sc.by) { sc.res = 'fail'; sc.used = sc.n; } };
})();
