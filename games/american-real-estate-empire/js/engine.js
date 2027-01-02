'use strict';
/* ============================================================
   AMERICAN REAL ESTATE EMPIRE — simulation engine
   Every dollar moves through G.cash[owner] and the ledger.
   ============================================================ */
let G = null;      // saved game state
let ST = null;     // derived stats (recomputed)
let R = Math.random;
const TILES = {};  // cityId -> tiles (regenerated from seed, not saved)
const SAVE_KEY = 'aree_save_v3', HALL_KEY = 'aree_hall_v1';
const DAILY_KEY = 'aree_daily_v1', DAILY_BEST = 'aree_daily_best_v1', DAILY_MONTHS = 60;   // the daily deal: its own save slot, five game years
const NOWNERS = RIVALS.length + 1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function amort(P, ratePct, n) { const r = ratePct / 1200; if (n <= 0) return P; return r === 0 ? P / n : P * r / (1 - Math.pow(1 + r, -n)); }
function pickW(q, arr) { const tot = arr.reduce((s, a) => s + a[1], 0); let x = q * tot; for (const a of arr) { x -= a[1]; if (x <= 0) return a[0]; } return arr[arr.length - 1][0]; }

/* ---------- formatting ---------- */
function fmt(n, short = true) {
  if (n == null || isNaN(n)) return '—';
  const s = n < 0 ? '-' : ''; n = Math.abs(n);
  if (!short) return s + '$' + Math.round(n).toLocaleString('en-US');
  if (n >= 1e9) return s + '$' + (n / 1e9).toFixed(n >= 1e10 ? 1 : 2) + 'B';
  if (n >= 1e6) return s + '$' + (n / 1e6).toFixed(n >= 1e8 ? 0 : n >= 1e7 ? 1 : 2) + 'M';
  if (n >= 1e4) return s + '$' + (n / 1e3).toFixed(0) + 'K';
  if (n >= 1e3) return s + '$' + (n / 1e3).toFixed(1) + 'K';
  return s + '$' + Math.round(n);
}
const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
function dateOf(day) { const d = new Date(Date.UTC(START_YEAR, 0, 1)); d.setUTCDate(d.getUTCDate() + day); return d; }
function dateStr(day) { const d = dateOf(day); return MON3[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); }
function curYear() { return dateOf(G.day).getUTCFullYear(); }
function curMonth() { return dateOf(G.day).getUTCMonth(); }

/* ---------- event bus to the UI ---------- */
const BUS = { fns: [], on(f) { this.fns.push(f); }, emit(e) { this.fns.forEach(f => f(e)); } };
function toast(text, kind = 'info') { BUS.emit({ type: 'toast', text, kind }); }
function news(text, kind = 'info', city = null) {
  G.news.unshift({ d: G.day, text, kind, city });
  if (G.news.length > 120) G.news.length = 120;
  if (kind === 'good' || kind === 'bad' || kind === 'gold') toast(text, kind);
}
function career(text, kind = 'info') { G.career.unshift({ d: G.day, text, kind }); }
function ownerName(o) { return o === 0 ? (G.name || 'You') : o > 0 ? RIVALS[o - 1].firm : 'Independent owner'; }
function ownerColor(o) { return o === 0 ? '#f5b942' : o > 0 ? RIVALS[o - 1].color : '#8b98a5'; }

/* ============================================================
   CITY GENERATION
   ============================================================ */
const GEO_LABELS = {};
const WATERY = new Set(['water', 'river', 'canal', 'beach', 'pier', 'bridge', 'channel']);
function genTiles(def) {
  const r = mulberry32(def.id.split('').reduce((s, c) => s * 31 + c.charCodeAt(0), 7) ^ (G.seed * 2654435761));
  const tiles = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    tiles.push({ x, y, k: (x % 5 === 2 || y % 5 === 2) ? 'road' : 'lot', des: 0, pid: -1, hood: Math.min(2, Math.floor(y * 3 / N)) * 3 + Math.min(2, Math.floor(x * 3 / N)) });
  const T = (x, y) => (x >= 0 && y >= 0 && x < N && y < N) ? tiles[y * N + x] : null;
  const labels = []; const monuments = [];
  const g = {
    set(x, y, k, o = {}) {
      const t = T(x, y); if (!t) return;
      if (t.k === 'road' || t.k === 'bridge') {
        if (o.keepRoads) return;
        if (o.bridge) {
          const ew = y % 5 === 2, ns = x % 5 === 2;   // east-west road / north-south road
          if (o.bridge === true || (o.bridge === 'x' && ew) || (o.bridge === 'y' && ns)) { t.k = 'bridge'; t.under = k; return; }
        }
      }
      t.k = k; if (o.snow) t.snow = true;
    },
    rect(x0, y0, x1, y1, k, o) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, k, o); },
    path(pts, w, k, o) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * 5);
        for (let s = 0; s <= steps; s++) {
          const px = ax + (bx - ax) * s / steps, py = ay + (by - ay) * s / steps;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const cx = Math.floor(px) + dx, cy = Math.floor(py) + dy;
            if (Math.abs(cx + .5 - px) <= w / 2 && Math.abs(cy + .5 - py) <= w / 2) this.set(cx, cy, k, o);
          }
        }
      }
    },
    poly(pts, k, o) {
      const inside = (px, py) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) c = !c; } return c; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inside(x + .5, y + .5)) this.set(x, y, k, o);
    },
    restore(x0, y0, x1, y1, k = 'lot') { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = T(x, y); if (!t) continue; t.k = (x % 5 === 2 || y % 5 === 2) ? 'road' : k; t.under = null; } },
    span(axis, line, a, b) {
      for (let i = a; i <= b; i++) { const t = axis === 'x' ? T(i, line) : T(line, i); if (!t) continue; if (t.k !== 'road' && t.k !== 'lot' && t.k !== 'bridge') { t.under = t.k; t.k = 'bridge'; } }
    },
    label(text, x, y, style) { labels.push({ text, x, y, style }); },
    monument(kind, x, y, name) { const t = T(x, y); if (!t) return; t.k = 'monument'; t.mon = { kind, name }; t.under = null; monuments.push({ x, y }); labels.push({ text: name, x: x + .5, y: y + .2, style: 'mon' }); },
    freeway(axis, line) { for (let i = 0; i < N; i++) { const t = axis === 'x' ? T(line, i) : T(i, line); if (t && t.k === 'road') t.fw = true; } },
  };
  if (GEO[def.id]) GEO[def.id](g, r);
  GEO_LABELS[def.id] = labels;
  // phoenix: scattered desert lots
  if (def.desert) for (const t of tiles) if (t.k === 'lot' && r() < .1) t.k = 'desert';
  const [cx, cy] = def.center;
  for (const t of tiles) {
    if (t.k !== 'lot') continue;
    let v = def.strip != null ? 1 - (Math.abs(t.x + .5 - def.strip - .5) * 1.7 + Math.abs(t.y - cy) * .45) / 19 : 1 - Math.hypot(t.x - cx, t.y - cy) / 19;
    let nearW = false, nearP = false, nearM = false;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const n = T(t.x + dx, t.y + dy); if (!n) continue;
      if (WATERY.has(n.k)) nearW = true;
      if ((n.k === 'park' || n.k === 'hills') && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) nearP = true;
      if (n.k === 'mountain') nearM = true;
    }
    let mon = 0; for (const m of monuments) { const d = Math.hypot(m.x - t.x, m.y - t.y); if (d <= 3) mon = Math.max(mon, .12 * (1 - d / 3.5)); }
    v += (nearW ? .14 : 0) + (nearP ? .08 : 0) + (nearM ? .05 : 0) + mon + (r() - .5) * .14;
    t.des = clamp(v, .05, 1);
    t.rv = r();
  }
  return tiles;
}

const CORE = { ny: 15, chi: 12, sf: 10, bos: 9, phl: 9, sea: 9, la: 11, dc: 9, mia: 8, hou: 8, atl: 7, dal: 7, den: 6.5, sd: 6, aus: 5.5, nsh: 5.5, phx: 6, lv: 5 };
function typeWeights(def, des, band) {
  const big = clamp(def.mult - .8, 0, 1.3);
  const sun = ['phx', 'dal', 'atl', 'nsh', 'den', 'hou', 'aus', 'lv'].includes(def.id);
  let w;
  if (band === 'prime') w = { office: .2, tower: .03 + big * .07, hotel: .09, luxury: .09, condo: .11, complex: .04, mall: .02, mixed: .06, garage: .07, storefront: .06, land: .06,
    resort: ['mia', 'la', 'phx', 'nsh', 'sd', 'lv'].includes(def.id) ? .04 : 0 };
  else if (band === 'mid') w = { smallapt: .2, condo: .08, complex: .08, storefront: .12, strip: .08, office: .06, hotel: .03, motel: .03, garage: .04, sfh: .06, duplex: .06, mixed: .03, land: .09 };
  else w = { sfh: .26, duplex: .18, smallapt: .12, vacation: .03, strip: .06, motel: .05, warehouse: .08, industrial: .05, complex: .04, mall: .02, land: .1 };
  const mul = (k, m) => { if (w[k]) w[k] *= m; };
  if (sun) { mul('sfh', 1.4); mul('strip', 1.5); mul('warehouse', 1.4); mul('tower', .6); mul('land', 1.3); }
  if (def.id === 'ny') { mul('smallapt', 1.5); mul('tower', 2); mul('sfh', .15); mul('duplex', .4); mul('strip', .3); mul('mall', .2); }
  if (['mia', 'phx', 'la', 'den', 'nsh', 'sd', 'aus', 'lv'].includes(def.id)) { w.vacation = (w.vacation || 0.01) * 3; }
  if (def.id === 'lv' && des > .55) { w.hotel = (w.hotel || .03) * 5; w.resort = (w.resort || .02) * 3; }
  if (def.industrial) { mul('warehouse', 2); mul('industrial', 2.2); }
  if (def.noTowers) { w.tower = 0; mul('office', 1.4); }                 // D.C. Height Act
  if (['sf', 'bos', 'phl', 'sea'].includes(def.id)) { mul('smallapt', 1.3); mul('sfh', .6); }
  if (def.id === 'mia') mul('hotel', 1.6);
  if (def.desert) mul('land', 1.5);
  return Object.entries(w);
}

function unitsFor(type, v, city) {
  const T = TYPES[type]; let u = T.u[0] + Math.round(v * (T.u[1] - T.u[0]));
  if (city === 'ny' && ['smallapt', 'complex', 'luxury', 'condo', 'mixed'].includes(type)) u = Math.round(u * 1.4);
  if (city === 'ny' && type === 'tower') u += 10;
  if (city === 'ny' && type === 'office') u += 4;
  return Math.max(1, u);
}

function newProp(def, t, type, r) {
  const v = r();
  const p = { id: G.props.length, c: def.id, x: t.x, y: t.y, hood: t.hood, type, v, units: type === 'land' ? 0 : unitsFor(type, v, def.id),
    cond: Math.round(30 + Math.pow(r(), .7) * 70), tier: t.des > .78 && r() < .4 ? 1 : (r() < .07 ? 1 : 0),
    owner: -1, occ: .9, rl: 1, forSale: false, ask: 0, deal: null, listed: 0, ttl: 0, offMkt: false, protect: 0,
    loan: null, build: null, reno: null, basis: 0, bought: -1, lastOffer: -999, vm: 1 };
  if (type === 'land') p.cond = 100;
  t.pid = p.id; G.props.push(p);
  return p;
}

function genCityProps(def) {
  const r = mulberry32((G.seed + def.id.length * 977 + def.id.charCodeAt(0) * 131) >>> 0);
  for (const t of TILES[def.id]) {
    if (t.k !== 'lot') continue;
    const [cx, cy] = def.center; const core = CORE[def.id] || 8;
    const dist = def.strip != null ? Math.abs(t.x - def.strip) * 1.6 + Math.abs(t.y - cy) * .35 : Math.hypot(t.x - cx, t.y - cy);
    const dn = dist + (r() - .5) * 2;
    const band = dn < core * .45 ? 'prime' : dn < core ? 'mid' : 'outer';
    const type = pickW(r(), typeWeights(def, t.des, band));
    const p = newProp(def, t, type, r);
    if (p.type !== 'land') p.occ = targetOcc(p);
  }
}

function tileOf(p) { return TILES[p.c][p.y * N + p.x]; }
function desOf(p) { return clamp(tileOf(p).des + (G.hood[p.c][p.hood] || 0) + projBonus(p.c, p.x, p.y), .03, 1); }
function hoodName(p) { const v = p.st && VENUE_ADDR[p.st.vid || p.st.name]; return v ? v[1] : CITY[p.c].hoods[p.hood]; }
function streetOf(p) {
  const def = CITY[p.c];
  let bc = 0, bcd = 99, br = 0, brd = 99;
  ROAD_LINES.forEach((L, i) => { const dx = Math.abs(p.x - L), dy = Math.abs(p.y - L); if (dx < bcd) { bcd = dx; bc = i; } if (dy < brd) { brd = dy; br = i; } });
  return bcd <= brd ? { street: def.cols[bc], n: 100 + p.y * 112 + (p.x < ROAD_LINES[bc] ? 0 : 1) * 2 + (p.id % 7) * 4 }
                    : { street: def.rows[br], n: 100 + p.x * 104 + (p.y < ROAD_LINES[br] ? 1 : 0) * 2 + (p.id % 5) * 4 };
}
function addr(p) { const v = p.st && VENUE_ADDR[p.st.vid || p.st.name]; if (v) return v[0]; const s = streetOf(p); return s.n + ' ' + s.street; }
function propName(p) { if (p.type === 'stadium' && p.st) return p.st.name; if (p.type === 'monument' && p.mon) return p.mon.name; return TYPES[p.build ? p.build.type : p.type].name; }

/* ============================================================
   ECONOMICS
   ============================================================ */
function secF(sector) {
  if (sector === 'mixed') return (G.ec.res + G.ec.retail) / 2;
  if (sector === 'land') return 1;
  return G.ec[sector];
}
function grossAt(p, cond, tier, rl, type) {
  type = type || p.type; const T = TYPES[type], c = CITY[p.c];
  if (type === 'land') return 0;
  const d = desOf(p);
  const desM = .65 + .7 * d, condF = .55 + .45 * cond / 100, tierF = [1, 1.28, 1.6][tier] || 1;
  const sec = secF(T.sector), cityR = Math.pow(G.ci[p.c], .7);
  const base = T.nightly ? T.adr * 30.4 * (c.hotel || 1) : T.rent;
  let distF = 1; if (p.owner === 0 && G._dist && G._dist[p.c] && type !== 'stadium' && type !== 'parking') for (const d of G._dist[p.c]) { const dd = Math.hypot(p.x - d.x, p.y - d.y); if (dd <= 3.2) distF = Math.max(distF, dd <= 1.8 ? 1.25 : 1.15); }
  const venueF = type === 'stadium' && p.st ? (1 + (typeof designMults === 'function' && p.st.design ? designMults(p.st.design).rev : 0)) * (1 + .35 * (p._ten || 0)) : 1;   // design + pro tenants
  return p.units * base * c.mult * desM * G.cpi * condF * tierF * rl * Math.pow(sec, .8) * cityR * powerMult(p.owner, p.c) * venueF * distF;
}
/* market power: landlords who control a big slice of a city can push rents */
function powerTier(o, c) { if (o < 0 || !ST) return 0; const sh = share(o, c); return sh >= .25 ? 3 : sh >= .15 ? 2 : sh >= .07 ? 1 : 0; }
function powerMult(o, c) { return [1, 1.02, 1.045, 1.08][powerTier(o, c)]; }
function targetOcc(p, rl, cond, noSeason, type) {
  type = type || p.type; const T = TYPES[type];
  rl = rl == null ? p.rl : rl; cond = cond == null ? p.cond : cond;
  const base = T.occ || { res: .95, office: .9, retail: .92, hotel: .7, ind: .95, park: .88, mixed: .93 }[T.sector] || .9;
  let o = base * Math.min(1.05, secF(T.sector));
  if (T.nightly && !noSeason) o *= CITY[p.c].season[G.t % 12] * (type === 'vacation' ? 1.1 : 1);
  o += rl < 1 ? .045 : rl > 1 ? -.11 : 0;
  if (cond < 45) o -= (45 - cond) / 150;
  return clamp(o, .1, .99);
}
function opexOf(p, rev, cond, type) {
  type = type || p.type; const T = TYPES[type], c = CITY[p.c];
  if (T.nightly) return rev * T.hopex + p.units * T.fixed * G.cpi * c.mult;
  return p.units * T.opex * G.cpi * c.mult * (1 + (100 - cond) / 220);
}
function capRate(type, rate) { return .035 + (rate == null ? G.rate : rate) * .007 + (TYPES[type].cap || 0) + .014; }
function stabNOI(p, cond, tier, type) {
  type = type || p.type; const units = p.units;
  const g = grossAt(p, cond, tier, 1, type);
  const rev = g * targetOcc(p, 1, cond, true, type);
  return rev - opexOf(p, rev, cond, type);
}
function landVal(p) {
  const d = desOf(p); const c = CITY[p.c];
  return (p.size === 2 ? 4.4 : 1) * 55000 * c.mult * (.3 + 4 * d * d * d) * G.cpi * G.ec.price * G.ci[p.c] * (p.vm || 1);
}
function v100(p) {   // stabilised value at full condition (no renovation discount) — used to size capex
  if (p.type === 'land' || p.build) return 0;
  return Math.max(0, stabNOI(p, 100, p.tier)) * 12 / capRate(p.type) * G.ec.price * Math.pow(G.ci[p.c], .3) * (p.vm || 1);
}
function renoCost(p, fx) {
  if (p.type === 'land' || p.build) return 0;
  const T = TYPES[p.type]; const gap = (100 - p.cond) / 100;
  const byUnit = p.units * T.reno * CITY[p.c].mult * G.cpi * gap;
  return Math.max(byUnit, v100(p) * gap * .3) * (fx ? fx.renoC : 1);
}
function upgradeCost(p, fx) {
  const T = TYPES[p.type];
  const byUnit = p.units * T.reno * CITY[p.c].mult * G.cpi * 1.5;
  return Math.max(byUnit, v100(p) * .24) * (fx ? fx.renoC : 1) + renoCost(p, fx);
}
function value(p) {
  if (p.merged != null) return 0;
  return valueRaw(p) * (p.leases ? .8 + .2 * leasedShare(p) : 1);
}
function valueRaw(p) {
  if (p.type === 'monument') return 0;
  if (p.build) return landVal(p) + p.build.cost * Math.min(1, p.build.m / p.build.total);
  if (p.type === 'land') return landVal(p);
  const cap = capRate(p.type);
  const m = G.ec.price * Math.pow(G.ci[p.c], .3) * (p.vm || 1);
  const v1 = stabNOI(p, p.cond, p.tier) * 12 / cap * m;
  const v100 = stabNOI(p, 100, p.tier) * 12 / cap * m;
  return Math.max(v1, v100 * .82 - renoCost(p), landVal(p) * 1.2);
}
function projectedValue(p, type, units) {
  const tmp = Object.assign({}, p, { type, units, cond: 100, tier: 0, build: null, rl: 1 });
  return value(tmp);
}

/* ---------- staff effects (player only) ---------- */
function staffCount() { return Object.values(G.staff).reduce((a, b) => a + b, 0); }
function staffFx() {
  const s = G.staff, n = ST ? ST.cnt[0] : 0;
  const cap = 5 + 12 * s.pm;
  const over = n > cap ? Math.min(1, (n - cap) / Math.max(1, cap)) : 0;
  const cov = Math.min(1, 15 * s.maint / Math.max(1, n));
  return { cap, over, cov,
    tax: 1 - .05 * Math.min(4, s.acct),
    close: Math.max(.004, .015 - .0025 * s.agent),
    comm: Math.max(.012, .05 - .007 * s.agent),
    buildT: 1 - .12 * Math.min(3, s.cm), buildC: 1 - .04 * s.cm,
    renoC: 1 - .04 * s.cm - .03 * Math.min(1, s.maint),
    projects: 1 + s.cm, analyst: s.analyst };
}
const NEUTRAL_FX = { over: 0, cov: .5, tax: 1, close: .012, comm: .04, buildT: 1, buildC: .97, renoC: 1, projects: 2, analyst: 1 };
function fxFor(o) { return o === 0 ? staffFx() : NEUTRAL_FX; }

/* monthly actual financials for one property */
function fin(p, fx) {
  fx = fx || fxFor(p.owner);
  if (p.type === 'monument') return { gross: 0, rev: 0, opex: 0, tax: 0, noi: 0, debt: 0, cf: 0 };
  if (p.type === 'land' || p.build) { const tax = landVal(p) * .012 / 12 * fx.tax; return { gross: 0, rev: 0, opex: 0, tax, noi: -tax, debt: loanPmt(p), cf: -tax - loanPmt(p) }; }
  const T = TYPES[p.type];
  const g = grossAt(p, p.cond, p.tier, p.rl);   // seasonality lives in occupancy
  const rev = p.leases ? leaseRevenue(p) : g * p.occ;
  const opex = opexOf(p, rev, p.cond) * (1 + .15 * fx.over) * (1 - .06 * fx.cov);
  const tax = value(p) * .014 / 12 * fx.tax;
  const debt = loanPmt(p);
  return { gross: g, rev, opex, tax, noi: rev - opex - tax, debt, cf: rev - opex - tax - debt };
}
function loanPmt(p) { if (!p.loan) return 0; return p.loan.io ? p.loan.bal * p.loan.rate / 1200 : p.loan.pmt; }

/* ============================================================
   LOANS & UNDERWRITING
   ============================================================ */
function rankOf(nw) { let r = 0; RANKS.forEach((k, i) => { if (nw >= k.nw) r = i; }); return r; }
function spreadOf(o) {
  if (o === 0) return Math.max(.2, RANKS[G.rank].spread - (G.spreadBonus || 0));
  const rv = RIVALS[o - 1]; const nw = ST ? ST.nw[o] : 0;
  return RANKS[rankOf(nw)].spread + (rv.style === 'aggr' ? .25 : 0);
}
function loanRate(kind, o) { return G.rate + spreadOf(o) + LOANS[kind].adj; }
function makeLoan(amt, kind, o) {
  const L = LOANS[kind]; const rate = loanRate(kind, o);
  return { bal: amt, rate, kind, term: L.term, io: !!L.io, pmt: L.io ? 0 : amort(amt, rate, L.term), armM: L.arm || 0, orig: amt };
}
function isSmallRes(type) { return ['sfh', 'duplex', 'smallapt', 'condo', 'vacation'].includes(type); }
function uwNOI(p) { return stabNOI(p, Math.max(p.cond, 75), p.tier) - value(p) * .014 / 12; }
function maxLoan(p, price, kind, o, refi) {
  let ltv = p.type === 'land' ? .5 : isSmallRes(p.type) ? .85 : .75;
  if (refi) ltv -= .05;
  if (TYPES[p.type].nightly) ltv -= .05;
  let m = price * ltv; let dscrCapped = false;
  if (p.type !== 'land' && !p.build) {
    const L = LOANS[kind]; const rate = loanRate(kind, o);
    const per = L.io ? rate / 1200 : amort(1, rate, L.term);
    const cap = Math.max(0, uwNOI(p) / (isSmallRes(p.type) ? 1.0 : 1.15) / per);
    if (cap < m) { m = cap; dscrCapped = true; }
  }
  return { amt: Math.max(0, m), ltv, dscrCapped };
}
function loanStep(p, o) {
  const L = p.loan; if (!L) return 0;
  const i = L.bal * L.rate / 1200;
  let pr = 0;
  if (!L.io) pr = Math.min(L.bal, Math.max(0, L.pmt - i));
  G.cash[o] -= i + pr; L.bal -= pr; L.term--;
  if (o === 0) { led('int', i); led('prin', pr); }
  if (L.kind === 'arm' && !L.io) {
    L.armM--;
    if (L.armM <= 0) {
      const old = L.rate; L.rate = G.rate + spreadOf(o) + .5; L.pmt = amort(L.bal, L.rate, Math.max(12, L.term)); L.armM = 12;
      if (o === 0 && Math.abs(old - L.rate) > .05) news(`ARM reset on ${addr(p)}: ${old.toFixed(2)}% → ${L.rate.toFixed(2)}%. New payment ${fmt(L.pmt)}/mo.`, L.rate > old ? 'bad' : 'good');
    }
  }
  if (L.io && L.term <= 0 && L.kind !== 'constr') {
    L.io = false; L.kind = 'fixed30'; L.rate = G.rate + spreadOf(o) + .5; L.term = 360; L.pmt = amort(L.bal, L.rate, 360);
    if (o === 0) news(`Bridge loan matured on ${addr(p)} — converted to 30-yr at ${L.rate.toFixed(2)}%.`, 'bad');
  }
  if (L.bal < 1) p.loan = null;
  return i + pr;
}

/* ============================================================
   LEDGER
   ============================================================ */
function led(k, v) {
  if (!v) return;
  for (const b of ['m', 'y', 'a']) G.led[b][k] = (G.led[b][k] || 0) + v;
}

/* ============================================================
   NEW GAME / SAVE / LOAD
   ============================================================ */
function newGame(name, daily) {
  if (daily) { if (G && !G.daily) save(); } else recordHall();   // a daily deal never touches the saved empire
  R = daily ? mulberry32(daily.seed) : Math.random;
  G = { ver: 3, name: name || 'Your Company', seed: daily ? daily.seed : (Math.random() * 1e9) | 0, day: 0, t: 0,
    cash: [50000, ...RIVALS.map(r => r.cash)], rate: RATES[1995], cpi: 1,
    ec: { price: 1, res: 1, office: 1, retail: 1, hotel: 1, ind: 1, park: 1 },
    ci: {}, hood: {}, props: [], hist: RIVALS.map(() => []).concat([[]]), fcf: [],
    led: { m: {}, y: {}, a: {}, pm: {} }, staff: { pm: 0, maint: 0, acct: 0, agent: 0, cm: 0, analyst: 0 },
    ach: {}, career: [], news: [], offers: [], rmoves: [], mh: [],
    st: { rentMonths: 0, renos: 0, classA: 0, refis: 0, bigCashout: 0, builds: 0, flips: 0, demos: 0, bargains: 0, rares: 0, fromRival: 0, declined: 0, survivor: false, owned2008: false, sales: 0 },
    rank: 0, peak: 50000, od: 0, over: false, fut: { rec: 0, boom: 0, rT: 6 }, struggle: {}, view: 'chi', started: Date.now() };
  if (daily) G.daily = { key: daily.key, label: daily.label, seed: daily.seed, done: false, nw: 0 };
  for (const c of CITIES) { G.ci[c.id] = 1; G.hood[c.id] = Array(9).fill(0); TILES[c.id] = genTiles(c); }
  for (const c of CITIES) genCityProps(c);
  // rivals' starting portfolios
  const r = mulberry32(G.seed ^ 0xabc);
  for (const rv of RIVALS) {
    for (const [city, type, n] of rv.start) {
      for (let i = 0; i < n; i++) {
        let pool = G.props.filter(p => p.c === city && p.owner < 0 && p.type === type);
        if (!pool.length) pool = G.props.filter(p => p.c === city && p.owner < 0 && !['tower', 'resort'].includes(p.type));
        const p = pool[Math.floor(r() * pool.length)]; if (!p) continue;
        if (p.type !== type) { p.type = type; p.units = type === 'land' ? 0 : unitsFor(type, p.v, city); }
        p.owner = rv.id; p.cond = type === 'land' ? 100 : Math.round(65 + r() * 30); p.occ = p.type === 'land' ? 0 : targetOcc(p);
        const v = value(p); p.basis = v; p.bought = 0;
        if (rv.ltv > 0 && p.type !== 'land') p.loan = makeLoan(v * rv.ltv * (.8 + r() * .2), 'fixed30', rv.id);
      }
    }
  }
  computeStats();
  // the starter opportunity: one Chicago duplex, priced to move
  const cand = G.props.filter(p => p.c === 'chi' && p.owner < 0 && p.type === 'duplex' && desOf(p) > .3 && desOf(p) < .65);
  const st = cand.sort((a, b) => Math.abs(desOf(a) - .45) - Math.abs(desOf(b) - .45))[0];
  if (st) { st.cond = 66; st.occ = targetOcc(st); listProp(st, 'bargain', .86); st.protect = 120; st.ttl = 9999; st.starter = true; G.sel = st.id; G.starter = st.id; }
  // populate the market
  for (const c of CITIES) for (let i = 0; i < 9; i++) listOne(c.id);
  topUpMarket(18);
  // a couple of cheap fixer-uppers in Chicago
  G.props.filter(p => p.c === 'chi' && p.owner < 0 && !p.forSale && ['sfh', 'smallapt', 'duplex'].includes(p.type) && p.cond < 60).slice(0, 3).forEach(p => listProp(p, 'fair', .96 + R() * .08));
  news(HEADLINES[0][2], 'info');
  career(`${G.name} founded in Chicago with $50,000.`, 'gold');
  computeStats();
  snapshotMacro();
  G.projects = [];
  placeVenues(); if (typeof initTeams === 'function') initTeams();
  for (const c of CITIES) if (isUnlockedCity(c.id)) { spawnProject(c.id); if (R() < .5) spawnProject(c.id); }
  for (const pr of G.projects) if (!pr.real) pr.ann = Math.max(0, pr.ann - 10);     // a few already public at the start
  G.quests = []; tickQuests();
  save();
}

/* compact save: drop default/derived fields and round floats so 8,000+ properties fit in browser storage */
const PROP_DEFAULTS = { owner: -1, rl: 1, forSale: false, ask: 0, deal: null, listed: 0, ttl: 0, offMkt: false, protect: 0, loan: null, build: null, reno: null, basis: 0, bought: -1, lastOffer: -999, vm: 1, tier: 0, neg: null, starter: false, inv: 0, out: 0, vh: null, leases: null, merged: null, size: undefined, landmark: false, st: null };
function packProp(p) {
  const o = {};
  for (const k in p) {
    if (k[0] === '_' || k === 'id' || k === 'hood') continue;
    const v = p[k];
    if (k in PROP_DEFAULTS && (v === PROP_DEFAULTS[k] || (v == null && PROP_DEFAULTS[k] == null))) continue;
    o[k] = typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1000) / 1000 : v;
  }
  return o;
}
function unpackProp(o, i) { const p = Object.assign({}, PROP_DEFAULTS, o); p.id = i; p.hood = Math.min(2, Math.floor(p.y * 3 / N)) * 3 + Math.min(2, Math.floor(p.x * 3 / N)); return p; }
function save() {
  if (!G) return false;
  try {
    const out = Object.assign({}, G, { props: G.props.map(packProp) });
    localStorage.setItem(G.daily ? DAILY_KEY : SAVE_KEY, JSON.stringify(out, (k, v) => k[0] === '_' ? undefined : v)); G.lastSave = Date.now(); return true;
  } catch (e) { return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function load(key) {
  try {
    const s = localStorage.getItem(key || SAVE_KEY); if (!s) return false;
    const g = JSON.parse(s); if (!g || g.ver !== 3) return false;
    g.props = g.props.map(unpackProp);
    for (const c of CITIES) { if (g.ci[c.id] == null) g.ci[c.id] = 1; if (!g.hood[c.id]) g.hood[c.id] = Array(9).fill(0); }
    G = g; R = Math.random;
    for (const c of CITIES) { TILES[c.id] = genTiles(c); }
    for (const p of G.props) { const t = TILES[p.c][p.y * N + p.x]; t.pid = p.id; if (t.k !== 'lot') { t.k = 'lot'; t.des = t.des || .45; } }
    G.projects = G.projects || []; migrateVenues(); if (!G.projects.some(pr => pr.venue)) placeVenues(); if (!G.teams && typeof initTeams === 'function') initTeams(); repairComplexes(); if (buyableCount() < 10) topUpMarket(14);
    computeStats();
    return true;
  } catch (e) { console.error(e); return false; }
}
function wipeSave() { try { localStorage.removeItem(G && G.daily ? DAILY_KEY : SAVE_KEY); } catch (e) {} }
function dailyInfo() { try { const s = localStorage.getItem(DAILY_KEY); if (!s) return null; const g = JSON.parse(s); return g && g.daily ? { key: g.daily.key, done: g.daily.done, t: g.t } : null; } catch (e) { return null; } }
function dailyBest(key) { try { const b = JSON.parse(localStorage.getItem(DAILY_BEST) || 'null'); return b && b.key === key ? b : null; } catch (e) { return null; } }
function dailyFinish() {
  computeStats(); const d = G.daily; d.done = true; d.nw = ST.nw[0];
  const old = dailyBest(d.key), b = old || { key: d.key, nw: null, tries: 0 }; b.tries++; if (b.nw === null || d.nw > b.nw) b.nw = d.nw; d.tries = b.tries; d.best = b.nw;
  try { localStorage.setItem(DAILY_BEST, JSON.stringify(b)); } catch (e) {}
  if (window.CBShare) CBShare.daily.record('american-real-estate-empire', d.nw, true, fmt(d.nw));
  save(); BUS.emit({ type: 'daily' });
}
function getHall() { try { return JSON.parse(localStorage.getItem(HALL_KEY) || '[]'); } catch (e) { return []; } }
function recordHall() {
  if (!G || G.daily || G.t < 6) return;
  const h = getHall();
  h.push({ name: G.name, years: +(G.t / 12).toFixed(1), end: curYear(), peak: G.peak, nw: ST ? ST.nw[0] : 0, rank: RANKS[G.rank].n, ach: Object.keys(G.ach).length, at: Date.now() });
  h.sort((a, b) => b.peak - a.peak);
  try { localStorage.setItem(HALL_KEY, JSON.stringify(h.slice(0, 12))); } catch (e) {}
}

/* ============================================================
   STATS
   ============================================================ */
function computeStats() {
  const nw = G.cash.slice(), assets = Array(NOWNERS).fill(0), debt = Array(NOWNERS).fill(0), cnt = Array(NOWNERS).fill(0);
  const tot = {}, own = {}, cities = Array.from({ length: NOWNERS }, () => new Set()), types = {};
  for (const c of CITIES) { tot[c.id] = 0; own[c.id] = Array(NOWNERS).fill(0); }
  let projects = 0;
  for (const p of G.props) {
    if (p.merged != null) { p._v = 0; continue; }
    const v = value(p); p._v = v; tot[p.c] += v;
    if (p.owner >= 0) {
      const o = p.owner; assets[o] += v; debt[o] += p.loan ? p.loan.bal : 0; cnt[o]++; own[p.c][o] += v; cities[o].add(p.c);
      if (o === 0) { if (!p.build) types[p.type] = (types[p.type] || 0) + 1; if (p.build) projects++; }
    }
  }
  for (let o = 0; o < NOWNERS; o++) nw[o] += assets[o] - debt[o];
  if (typeof stakesTotal === 'function' && G.projects) { const sv = stakesTotal(); assets[0] += sv; nw[0] += sv; }
  if (typeof teamsValue === 'function' && G.teams) { const tv = teamsValue(); assets[0] += tv; nw[0] += tv; }
  const order = nw.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(a => a[1]);
  ST = { nw, assets, debt, cnt, tot, own, cities: cities.map(s => s.size), citySets: cities, types, order, place: order.indexOf(0) + 1, projects };
  if (G.peak == null || nw[0] > G.peak) G.peak = nw[0];
  return ST;
}
function share(o, city) { return ST.tot[city] > 0 ? ST.own[city][o] / ST.tot[city] : 0; }
function monthlySummary() {
  let rev = 0, opex = 0, tax = 0, int = 0, prin = 0;
  const fx = staffFx();
  for (const p of G.props) {
    if (p.owner !== 0) continue;
    const f = fin(p, fx); rev += f.rev; opex += f.opex; tax += f.tax;
    if (p.loan) { const i = p.loan.bal * p.loan.rate / 1200; int += i; prin += p.loan.io ? 0 : Math.max(0, p.loan.pmt - i); }
  }
  const payroll = payrollOf();
  const exp = opex + tax + int + payroll;
  return { rev, opex, tax, int, prin, payroll, exp, net: rev - exp, fcf: rev - exp - prin };
}
function payrollOf() { let s = 0; for (const k in ROLES) s += G.staff[k] * ROLES[k].sal * G.cpi; return s; }
function isUnlockedCity(id) { return CITY[id].stage <= G.rank; }
function isUnlockedType(t) { return TYPES[t].stage <= G.rank; }

/* ============================================================
   MACRO
   ============================================================ */
const SECT = ['res', 'office', 'retail', 'hotel', 'ind', 'park'];
function kfT(k) { return (k[0] - START_YEAR) * 12 + k[1]; }
function econAt(t) {
  let i = 0; while (i < KF.length - 1 && kfT(KF[i + 1]) < t) i++;
  const a = KF[i], b = KF[Math.min(i + 1, KF.length - 1)];
  const ta = kfT(a), tb = kfT(b); const f = tb > ta ? clamp((t - ta) / (tb - ta), 0, 1) : 0;
  const L = j => a[j] + (b[j] - a[j]) * f;
  return { price: L(2), res: L(3), office: L(4), retail: L(5), hotel: L(6), ind: L(7), park: L(8) };
}
function snapshotMacro() {
  G.mh.push({ t: G.t, rate: G.rate, cpi: G.cpi, ec: Object.assign({}, G.ec), ci: Object.assign({}, G.ci) });
  if (G.mh.length > 14) G.mh.shift();
}
function apprec12(p) {
  const s = G.mh[0]; if (!s || s.t === G.t) return 0;
  const T = TYPES[p.type]; const sec = T.sector;
  const sf = sec === 'land' ? 1 : sec === 'mixed' ? ((G.ec.res + G.ec.retail) / (s.ec.res + s.ec.retail)) : G.ec[sec] / s.ec[sec];
  const capR = p.type === 'land' ? 1 : capRate(p.type, s.rate) / capRate(p.type);
  const r = (G.ec.price / s.ec.price) * Math.pow(sf, .8) * (G.ci[p.c] / s.ci[p.c]) * (G.cpi / s.cpi) * capR;
  return Math.pow(r, 12 / Math.max(1, G.t - s.t)) - 1;
}
function macro() {
  const t = G.t, y = START_YEAR + t / 12;
  const prev = G.ec.price;
  if (t <= kfT(KF[KF.length - 1])) Object.assign(G.ec, econAt(t));
  else futureMacro();
  if (y < 2025) { const y0 = Math.floor(y); G.rate = RATES[y0] + (RATES[y0 + 1] - RATES[y0]) * (y - y0); }
  else {
    if (R() < .012) { G.fut.rT = 3 + R() * 6; news(G.fut.rT > G.rate ? 'Fed turns hawkish — markets brace for higher rates.' : 'Fed signals rate cuts ahead.', 'info'); }
    G.rate = clamp(G.rate + (G.fut.rT - G.rate) * .04 + (R() - .5) * .16, 2.2, 12);
  }
  G.cpi *= 1 + ((y >= 2021 && y < 2023) ? .0055 : .0022);
  const dP = G.ec.price / prev - 1;
  for (const c of CITIES) {
    const g = (y < 2012 ? c.g[0] : c.g[1]) / 12;
    G.ci[c.id] = clamp(G.ci[c.id] * (1 + g + dP * (c.beta - 1) + (R() - .5) * .003), .3, 50);
    for (let i = 0; i < 9; i++) G.hood[c.id][i] *= .997;
  }
  G.econLabel = dP < -.003 ? 'Recession' : dP > .004 ? 'Boom' : 'Steady';
  for (const h of HEADLINES) if ((h[0] - START_YEAR) * 12 + h[1] === t && t > 0) news(h[2], 'macro');
}
function futureMacro() {
  const f = G.fut;
  let target = { price: 1.1, res: 1.01, office: .82, retail: .96, hotel: 1.02, ind: 1.04, park: .97 };
  if (f.rec > 0) { f.rec--; target = { price: .84, res: .95, office: .78, retail: .9, hotel: .78, ind: .95, park: .9 }; }
  else if (f.boom > 0) { f.boom--; target = { price: 1.32, res: 1.03, office: .9, retail: 1.0, hotel: 1.06, ind: 1.07, park: 1.0 }; }
  for (const k in target) G.ec[k] += (target[k] - G.ec[k]) * .06 + (R() - .5) * .004;
  if (f.rec === 0 && f.boom === 0) {
    const q = R();
    if (q < .008) { f.rec = 10 + (R() * 14 | 0); news('RECESSION: layoffs spread, credit tightens, and property values start to slide.', 'bad'); }
    else if (q < .015) { f.boom = 14 + (R() * 18 | 0); news('BOOM: a real estate boom is underway — buyers are lining up and prices are climbing.', 'good'); }
    else if (q < .019) { G.ec.office *= .9; news('Commercial real estate downturn: office vacancies hit record highs.', 'bad'); }
    else if (q < .023) { G.ec.res = Math.min(1.08, G.ec.res * 1.03); news('National housing shortage — apartment demand surges and rents jump.', 'good'); }
  }
}

/* ============================================================
   MARKET LISTINGS
   ============================================================ */
function listProp(p, ...a) { if (inComplex(p)) return; return listProp_(p, ...a); }
function listProp_(p, deal, mult) {
  const v = value(p);
  if (!deal) { const q = R(); const recession = G.econLabel === 'Recession';
    deal = q < (recession ? .2 : .1) ? 'bargain' : q > .72 ? 'over' : 'fair'; }
  if (mult == null) mult = deal === 'bargain' ? .72 + R() * .14 : deal === 'over' ? 1.12 + R() * .22 : deal === 'rare' ? .74 + R() * .12 : .95 + R() * .12;
  p.forSale = true; p.deal = deal; p.ask = Math.round(v * mult / 1000) * 1000; p.listed = 0;
  p.ttl = deal === 'rare' ? 30 : 45 + R() * 90; p.offMkt = false; p.protect = 0;
}
function listOne(city, preferFixer) {
  const pool = G.props.filter(p => p.c === city && p.owner < 0 && !p.forSale && !p.build && !p.landmark && p.merged == null);
  if (!pool.length) return null;
  let p = pool[Math.floor(R() * pool.length)];
  if (isUnlockedCity(city) && R() < .6) { const ok = pool.filter(q => !canBuyHere(q)); if (ok.length) p = ok[Math.floor(R() * ok.length)]; }
  if ((preferFixer || R() < .3)) { const fx = pool.filter(q => q.cond < 55 && (!isUnlockedCity(city) || !canBuyHere(q))); if (fx.length) p = fx[Math.floor(R() * fx.length)]; }
  listProp(p);
  return p;
}
function buyableCount() { let n = 0; for (const p of G.props) if (p.forSale && p.owner < 0 && !canBuyHere(p)) n++; return n; }
function topUpMarket(target = 16) {   // keep enough deals the player is allowed to buy on the market
  const cities = CITIES.filter(c => isUnlockedCity(c.id)); if (!cities.length) return 0;
  let n = buyableCount(), added = 0, guard = 0;
  while (n < target && guard++ < target * 4) {
    const c = cities[Math.floor(R() * cities.length)].id;
    const pool = G.props.filter(q => q.c === c && q.owner < 0 && !q.forSale && !q.build && !q.landmark && q.merged == null && !inComplex(q) && !canBuyHere(q));
    if (!pool.length) continue;
    // spread prices: favour cheaper starter homes while the player is small
    pool.sort((a, b) => value(a) - value(b)); const cut = G.rank <= 1 ? Math.ceil(pool.length * .6) : pool.length;
    const q = pool[Math.floor(R() * cut)]; listProp(q); if (q.forSale) { n++; added++; }
  }
  return added;
}
function delist(p) { p.forSale = false; p.deal = null; p.ask = 0; p.offMkt = false; p.starter = false; p.neg = null; }
function listings(city) { return G.props.filter(p => p.forSale && p.owner < 0 && (!city || p.c === city)); }

function dailyMarket() {
  const byCity = {};
  for (const p of G.props) {
    if (p.neg && p.neg.until < G.day) p.neg = null;
    if (!p.forSale) continue;
    p.listed++;
    if (p.owner >= 0) { delist(p); continue; }
    if (p.listed > p.ttl) { delist(p); continue; }
    (byCity[p.c] = byCity[p.c] || []).push(p);
    // rivals compete for deals
    if (p.protect > p.listed || (p.offMkt && p.listed < 20)) continue;
    const pr = { bargain: .035, rare: .03, fair: .0018, over: 0 }[p.deal] || .002;
    if (R() < pr) rivalSnipe(p);
  }
  for (const c of CITIES) { const n = (byCity[c.id] || []).length; if (n < 10 && R() < .3) listOne(c.id); }
  if (R() < .5) topUpMarket(12);
}

/* ============================================================
   PLAYER ACTIONS  (each returns {ok, msg})
   ============================================================ */
function canBuyHere(p) {
  if (!isUnlockedCity(p.c)) return `${CITY[p.c].name} unlocks at ${RANKS[CITY[p.c].stage].n}.`;
  if (p.landmark) return 'City-owned landmark — not for sale.';
  if (TYPES[p.type].stage >= RANKS.length) return p.owner > 0 ? null : `${TYPES[p.type].name}s can't be bought on the open market.`;
  if (!isUnlockedType(p.type)) return `${TYPES[p.type].name} unlocks at ${RANKS[TYPES[p.type].stage].n}.`;
  return null;
}
function buyCost(p, price, down, o = 0) {
  const fx = fxFor(o); const loan = price * (1 - down); const close = price * fx.close;
  return { loan, close, cashNeeded: price - loan + close };
}
function doBuy(pid, price, down, kind) {
  const p = G.props[pid];
  const blk = canBuyHere(p); if (blk) return { ok: false, msg: blk };
  const negotiated = p.neg && p.neg.price === price;
  if (!negotiated && !(p.forSale && p.owner < 0)) return { ok: false, msg: 'This property is no longer on the market.' };
  const ml = maxLoan(p, price, kind, 0);
  const { loan, close, cashNeeded } = buyCost(p, price, down);
  if (loan > ml.amt + 1) return { ok: false, msg: ml.dscrCapped ? 'The bank won\'t lend that much — the income doesn\'t cover the payment (DSCR).' : 'Loan exceeds the bank\'s max LTV.' };
  if (cashNeeded > G.cash[0]) return { ok: false, msg: 'Not enough cash.' };
  const seller = p.owner;
  transfer(p, 0, price, loan, kind);
  G.st.buys = (G.st.buys || 0) + 1;
  if (p.deal === 'bargain') G.st.bargains++;
  if (p.deal === 'rare') G.st.rares++;
  if (seller > 0) { G.st.fromRival++; G.struggle[seller] = G.struggle[seller] || 0; }
  delist(p); p.neg = null;
  if (!ST.citySets[0].has(p.c)) career(`Entered the ${CITY[p.c].name} market: ${propName(p)} at ${addr(p)}.`, 'info');
  if (price >= 1e7) career(`Closed a ${fmt(price)} deal for ${propName(p)} in ${CITY[p.c].name}.`, 'gold');
  news(`You bought ${propName(p)} at ${addr(p)}, ${CITY[p.c].name} for ${fmt(price)}.`, 'good');
  afterAction();
  return { ok: true };
}
/* ---------- stadium complexes: a stadium + its 3 parking lots always move together ---------- */
function isStadLike(s) { return !!s && (s.type === 'stadium' || (s.build && s.build.type === 'stadium')); }
function stadOf(q) {
  if (!q) return null; if (isStadLike(q)) return q; if (q.type !== 'parking') return null;
  if (q.stad != null) { const s = G.props[q.stad]; if (s && s.c === q.c && isStadLike(s) && (q.x === s.x || q.x === s.x - 1) && (q.y === s.y || q.y === s.y - 1)) return s; }
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = q.x + dx, y = q.y + dy; if (x >= N || y >= N) continue; const t = TILES[q.c][y * N + x]; const s = t && t.pid >= 0 ? G.props[t.pid] : null; if (s && s !== q && isStadLike(s)) { q.stad = s.id; return s; } }
  return null;
}
function complexOf(s) {
  const out = [s]; for (const [dx, dy] of [[-1, 0], [0, -1], [-1, -1]]) { const x = s.x + dx, y = s.y + dy; if (x < 0 || y < 0) continue; const t = TILES[s.c][y * N + x]; const q = t && t.pid >= 0 ? G.props[t.pid] : null; if (q && q.type === 'parking') { q.stad = s.id; out.push(q); } }
  return out;
}
function reservedLots() { const set = new Set(); for (const pr of G.projects || []) if (pr.site && !pr.canceled && !pr.retired) for (const id of pr.site) set.add(id); return set; }
function isComplexLot(q) { return !!q && q.type === 'parking' && !!stadOf(q); }
function inComplex(q) { return isStadLike(q) || isComplexLot(q); }
function stadBuyer(p) {   // who takes a stadium back when you sell it
  const vo = typeof VENUE_OWNER !== 'undefined' && VENUE_OWNER[p.st && (p.st.vid || p.st.name)];
  const city = `the City of ${CITY[p.c].name}`;
  if (!vo) return city;
  const ownTeam = (G.teams || []).some(t => t.owner === 0 && (t.vp === p.id || t.name === vo[1] || vo[1].indexOf(t.name) >= 0));
  if (vo[0] === 'public') return vo[1];
  return ownTeam ? city : vo[1];    // you can't sell it to your own club
}
function repairComplexes() {   // fixes saves damaged by the old stadium bugs
  let fixed = 0;
  for (const q of G.props) if (q.owner === 0 && (q.inv || q.basis || 0) < 1000 && value(q) > 5e4) { q.basis = Math.round(value(q)); q.inv = 0; fixed++; }
  for (const s of G.props) if (isStadLike(s)) for (const q of complexOf(s).slice(1)) { if (q.owner !== s.owner || q.landmark !== (s.owner < 0) || q.forSale) { q.owner = s.owner; q.landmark = s.owner < 0; q.forSale = false; q.deal = null; fixed++; } }
  for (const s of G.props) if (s.type === 'stadium' && s.owner > 0) { s.owner = -1; s.landmark = true; for (const q of complexOf(s).slice(1)) { q.owner = -1; q.landmark = true; } fixed++; }
  for (const t of G.teams || []) if (t.vp != null && !(G.props[t.vp] && G.props[t.vp].type === 'stadium')) { t.vp = null; t.fixed = false; fixed++; }
  G.offers = (G.offers || []).filter(o => !inComplex(G.props[o.pid]));
  return fixed;
}
function transfer(p, buyer, price, loanAmt, kind) {
  if (isStadLike(p) && buyer > 0) buyer = -1;   // stadiums never go to rival developers — they go back to the city
  const seller = p.owner;
  if (seller >= 0) {
    const payoff = p.loan ? p.loan.bal : 0; const comm = price * fxFor(seller).comm;
    G.cash[seller] += price - payoff - comm;
    if (seller === 0) { led('sales', price); led('fees', comm); led('prin', payoff); p.out = (p.out || 0) + price - payoff - comm; recordExit(p, price); }
  }
  p.loan = null;
  if (buyer >= 0) {
    const close = price * fxFor(buyer).close;
    G.cash[buyer] -= price - loanAmt + close;
    if (buyer === 0) { led('purch', price); led('fees', close); led('loanIn', loanAmt); }
    p.loan = loanAmt > 0 ? makeLoan(loanAmt, kind || 'fixed30', buyer) : null;
    p.basis = price + close; p.bought = G.t;
    if (buyer === 0) { p.inv = price - loanAmt + close; p.out = 0; p.vh = []; }
  }
  p.owner = buyer; p.rl = 1; delist(p);
  if (p.size === 2) for (const q of G.props) if (q.merged === p.id) q.owner = buyer;
  if (isStadLike(p)) { p.landmark = buyer < 0; for (const q of complexOf(p).slice(1)) { if (q.owner === 0 && q.loan && buyer !== 0) { G.cash[0] -= q.loan.bal; led('prin', q.loan.bal); } q.loan = buyer === 0 ? q.loan : null; q.owner = buyer; q.landmark = buyer < 0; q.forSale = false; q.deal = null; if (buyer === 0) { q.basis = 0; q.bought = G.t; } } }
}
function offerOdds(p, amount) {
  const v = value(p);
  const need = p.owner > 0 ? (RIVALS[p.owner - 1].style === 'cons' ? 1.5 : 1.3) : 1.06;
  const r = amount / v;
  return clamp((r - need + .16) / .3, 0, 1);
}
function doOffer(pid, amount) {
  const p = G.props[pid]; if (p.landmark) return { ok: false, msg: 'City-owned landmarks are not for sale.' };
  const blk = canBuyHere(p); if (blk) return { ok: false, msg: blk };
  if (G.day - p.lastOffer < 180) return { ok: false, msg: 'The owner already rejected you recently. Try again in a few months.' };
  p.lastOffer = G.day;
  const accepted = R() < offerOdds(p, amount);
  if (accepted) { p.neg = { price: Math.round(amount), until: G.day + 21 }; return { ok: true, accepted: true, msg: `Accepted! You have 21 days to close at ${fmt(amount)}.` }; }
  return { ok: true, accepted: false, msg: `${ownerName(p.owner)} turned you down. They won't talk again for 6 months.` };
}
function doSell(pid) {
  const p = G.props[pid]; if (p.owner !== 0) return { ok: false };
  if (p.build) return { ok: false, msg: 'Finish construction before selling.' };
  const S = stadOf(p); if (S && S !== p) return { ok: false, msg: `This lot is part of ${S.st ? S.st.name : 'a stadium'} — sell the stadium itself.` };
  if (p.type === 'stadium') {
    const lots = complexOf(p).slice(1); const v = Math.round(value(p) + lots.reduce((a, q) => a + value(q), 0)); const gain = v - (p.basis || 0) - lots.reduce((a, q) => a + (q.basis || 0), 0);
    transfer(p, -1, v, 0); G.st.sales++;
    const buyer = stadBuyer(p);
    news(`🏟 Sold ${p.st.name} (with its parking) to ${buyer} for ${fmt(v)}${(G.teams || []).some(t => t.vp === p.id) ? ' — the teams stay on as tenants' : ''}.`, gain >= 0 ? 'good' : 'bad');
    afterAction(); return { ok: true };
  }
  const v = value(p); const gain = v - p.basis;
  if (G.t - p.bought <= 18 && v >= p.basis * 1.2) G.st.flips++;
  transfer(p, -1, v, 0);
  G.st.sales++;
  if (R() < .6) listProp(p, 'fair', 1.02 + R() * .08);
  news(`Sold ${propName(p)} at ${addr(p)} for ${fmt(v)} (${gain >= 0 ? '+' : ''}${fmt(gain)} vs. cost).`, gain >= 0 ? 'good' : 'bad');
  afterAction();
  return { ok: true };
}
function doRenovate(pid, upgrade) {
  const p = G.props[pid]; const fx = staffFx();
  if (isComplexLot(p)) return { ok: false, msg: 'Parking is part of the stadium — renovate the stadium instead.' };
  if (p && p.type === 'stadium' && upgrade) return { ok: false, msg: 'Use “Customize stadium” to upgrade a stadium.' };
  if (p.owner !== 0 || p.reno || p.build || p.type === 'land') return { ok: false };
  if (upgrade && p.tier >= 2) return { ok: false, msg: 'Already Class A.' };
  const cost = upgrade ? upgradeCost(p, fx) : renoCost(p, fx);
  if (cost > G.cash[0]) return { ok: false, msg: 'Not enough cash.' };
  G.cash[0] -= cost; led('reno', cost); p.inv = (p.inv || 0) + cost;
  const units = p.units; const months = upgrade ? (units > 40 ? 6 : 4) : (units > 40 ? 3 : 2);
  p.reno = { m: months, total: months, up: !!upgrade, cost };
  news(`${upgrade ? 'Class upgrade' : 'Renovation'} started at ${addr(p)} — ${fmt(cost)}, ${months} months.`, 'info');
  afterAction();
  return { ok: true };
}
function doRent(pid, rl) { const p = G.props[pid]; if (p.owner === 0) { p.rl = rl; BUS.emit({ type: 'change' }); } }
function doRefi(pid, amount, kind) {
  const p = G.props[pid]; if (p.owner !== 0 || p.build) return { ok: false };
  const v = value(p); const ml = maxLoan(p, v, kind, 0, true);
  if (amount > ml.amt + 1) return { ok: false, msg: 'Exceeds what the bank will lend.' };
  const old = p.loan ? p.loan.bal : 0; const fee = amount * .01;
  const net = amount - old - fee;
  if (net < 0 && -net > G.cash[0]) return { ok: false, msg: 'Not enough cash to pay down to that balance.' };
  G.cash[0] += net; led('loanIn', amount); led('prin', old); led('fees', fee);
  if (net >= 0) p.out = (p.out || 0) + net; else p.inv = (p.inv || 0) - net;
  p.loan = amount > 0 ? makeLoan(amount, kind, 0) : null;
  if (net > 0) { G.st.refis++; if (net >= 1e6) G.st.bigCashout++; }
  news(`Refinanced ${addr(p)}: new ${LOANS[kind].name} of ${fmt(amount)} at ${p.loan ? p.loan.rate.toFixed(2) : '0'}% — ${net >= 0 ? 'cash out ' + fmt(net) : 'paid in ' + fmt(-net)}.`, 'good');
  afterAction();
  return { ok: true };
}
function refiPlan(p, kind, ltvCap) {
  if (!p || p.owner !== 0 || p.build) return null;
  const v = value(p); const ml = maxLoan(p, v, kind, 0, true);
  const amt = Math.max(0, Math.min(ml.amt, v * (ltvCap || 1)));
  const cur = p.loan ? p.loan.bal : 0; const fee = amt * .01; const net = amt - cur - fee;
  const L = LOANS[kind]; const rate = loanRate(kind, 0);
  const pmt = amt > 0 ? (L.io ? amt * rate / 1200 : amort(amt, rate, L.term)) : 0;
  return { p, v, cur, amt, fee, net, pmt, oldPmt: loanPmt(p), rate, capped: ml.dscrCapped && ml.amt < v * (ltvCap || 1) };
}
function doBulkRefi(ids, kind, ltvCap) {
  let n = 0, cash = 0;
  for (const id of ids) {
    const x = refiPlan(G.props[id], kind, ltvCap); if (!x || x.net <= 1000) continue;
    G.cash[0] += x.net; led('loanIn', x.amt); led('prin', x.cur); led('fees', x.fee); x.p.out = (x.p.out || 0) + x.net;
    x.p.loan = makeLoan(x.amt, kind, 0); G.st.refis++; if (x.net >= 1e6) G.st.bigCashout++;
    n++; cash += x.net;
  }
  if (n) news(`Bulk refinance: ${n} propert${n > 1 ? 'ies' : 'y'} re-levered on ${LOANS[kind].name} — ${fmt(cash)} cash out.`, 'good');
  afterAction();
  return { n, cash };
}
function doPaydown(pid, amount) {
  const p = G.props[pid]; if (p.owner !== 0 || !p.loan) return { ok: false };
  amount = Math.min(amount, p.loan.bal, G.cash[0]); if (amount <= 0) return { ok: false, msg: 'Nothing to pay.' };
  G.cash[0] -= amount; led('prin', amount); p.loan.bal -= amount; p.inv = (p.inv || 0) + amount;
  if (p.loan.bal < 1) p.loan = null; else if (!p.loan.io) p.loan.pmt = amort(p.loan.bal, p.loan.rate, Math.max(12, p.loan.term));
  afterAction();
  return { ok: true };
}
function buildOptions(p) {
  const fx = staffFx(); const d = desOf(p);
  return BUILDABLE.map(type => {
    const T = TYPES[type]; const units = Math.round(unitsFor(type, clamp(.35 + d * .5, 0, 1), p.c) * (p.size === 2 ? 4.2 : 1));
    const cost = units * T.bpu * CITY[p.c].mult * .92 * G.cpi * fx.buildC * (p.size === 2 ? .95 : 1);
    const months = Math.max(2, Math.round(T.mo * fx.buildT * (p.size === 2 ? 1.35 : 1)));
    const val = projectedValue(p, type, units);
    const tmp = Object.assign({}, p, { type, units, cond: 100, tier: 0, build: null, rl: 1 });
    const noi = stabNOI(tmp, 100, 0) * 12;
    let lock = null;
    if (G.rank < 2) lock = 'Development unlocks at Property Developer';
    else if (T.stage > G.rank) lock = 'Requires ' + RANKS[T.stage].n;
    else if (T.minDes && d < T.minDes) lock = 'Location not prime enough';
    else if (type === 'tower' && CITY[p.c].noTowers) lock = 'Height Act: no skyscrapers in D.C.';
    else if (p.size === 2 && ['sfh', 'duplex', 'vacation', 'storefront'].includes(type)) lock = 'Too small for an assembled site';
    return { type, units, cost, months, val, noi, yoc: noi / (cost + landVal(p)), lock };
  });
}
function doBuild(pid, type, finPct) {
  const p = G.props[pid]; const fx = staffFx();
  if (p.owner !== 0 || p.type !== 'land' || p.build) return { ok: false };
  if (ST.projects >= fx.projects) return { ok: false, msg: `You can run ${fx.projects} project(s) at once. Hire a Construction Manager for more.` };
  const opt = buildOptions(p).find(o => o.type === type); if (!opt || opt.lock) return { ok: false, msg: opt ? opt.lock : 'Invalid' };
  const loanAmt = opt.cost * clamp(finPct, 0, .65);
  const equity = opt.cost - loanAmt;
  if (equity > G.cash[0]) return { ok: false, msg: 'Not enough cash for the equity.' };
  G.cash[0] -= equity; led('constr', opt.cost); led('loanIn', loanAmt); p.inv = (p.inv || 0) + equity;
  p.build = { type, units: opt.units, cost: opt.cost, total: opt.months, m: 0 };
  if (loanAmt > 0) {
    const bal = (p.loan ? p.loan.bal : 0) + loanAmt;
    p.loan = { bal, rate: G.rate + spreadOf(0) + .75, kind: 'constr', io: true, term: opt.months, pmt: 0, armM: 0, orig: bal };
  }
  news(`Broke ground on a ${TYPES[type].name} at ${addr(p)} — ${fmt(opt.cost)}, ${opt.months} months.`, 'good');
  afterAction();
  return { ok: true };
}
function demoCost(p) { return p.units * 3000 * CITY[p.c].mult * G.cpi + 15000; }
function doDemolish(pid) {
  const p = G.props[pid]; if (p.owner !== 0 || p.type === 'land' || p.build) return { ok: false };
  if (inComplex(p)) return { ok: false, msg: 'Stadiums and their parking can\'t be torn down here — sell the stadium to the city instead.' };
  if (G.rank < 2) return { ok: false, msg: 'Redevelopment unlocks at Property Developer.' };
  const c = demoCost(p); if (c > G.cash[0]) return { ok: false, msg: 'Not enough cash.' };
  G.cash[0] -= c; led('constr', c); p.inv = (p.inv || 0) + c;
  news(`Demolished the ${propName(p)} at ${addr(p)}. The lot is ready for development.`, 'info');
  p.type = 'land'; p.units = 0; p.cond = 100; p.tier = 0; p.reno = null; p.occ = 0; p.rl = 1; p.leases = null;
  G.st.demos++;
  afterAction();
  return { ok: true };
}
function doHire(role) { if (G.staff[role] >= ROLES[role].max) return { ok: false, msg: 'Maxed out.' }; G.staff[role]++; afterAction(); return { ok: true }; }
function doFire(role) { if (G.staff[role] > 0) { G.staff[role]--; afterAction(); } return { ok: true }; }
function answerOffer(idx, accept) {
  const off = G.offers[idx]; if (!off) return;
  G.offers.splice(idx, 1);
  const p = G.props[off.pid];
  if (p.owner !== 0 || p.build) return;
  if (accept) {
    const gain = off.price - p.basis;
    if (G.t - p.bought <= 18 && off.price >= p.basis * 1.2) G.st.flips++;
    const buyer = off.rival || -1;
    if (buyer > 0 && G.cash[buyer] < off.price * .3) { news(`${off.from} couldn't get financing. The deal fell through.`, 'bad'); return; }
    transfer(p, buyer > 0 ? buyer : -1, off.price, buyer > 0 ? off.price * .7 : 0, 'fixed30');
    G.st.sales++;
    news(`Sold ${addr(p)} to ${off.from} for ${fmt(off.price)} (${gain >= 0 ? '+' : ''}${fmt(gain)}).`, 'good');
  } else { G.st.declined++; }
  afterAction();
}
/* ---------- returns math ---------- */
function irr(flows) {                       // annual cash flows, t=0 first; bisection on NPV
  const npv = r => flows.reduce((s, f, t) => s + f / Math.pow(1 + r, t), 0);
  let lo = -.99, hi = 5; if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (npv(lo) * npv(m) <= 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function loanBalanceAfter(P, ratePct, term, months, io) {
  if (io) return P; const r = ratePct / 1200; if (r === 0) return P * (1 - months / term);
  const pmt = amort(P, ratePct, term); return P * Math.pow(1 + r, months) - pmt * (Math.pow(1 + r, months) - 1) / r;
}
function cityGrowth(c) { const y = curYear(); const g = CITY[c].g; return (y < 2012 ? g[0] : g[1]) + .024; }   // real growth + ~inflation
/* 5-year hold underwriting for a purchase. Assumes market rent growth, exit at a cap rate 25bp wider, 5%/3% selling costs. */
function proForma(p, price, down, kind, o = 0) {
  const fx = fxFor(o); const L = LOANS[kind]; const rate = loanRate(kind, o);
  const loan = price * (1 - down); const close = price * fx.close; const cash0 = price - loan + close;
  const g = p.type === 'land' ? cityGrowth(p.c) : cityGrowth(p.c);
  const gross = p.type === 'land' ? 0 : grossAt(p, p.cond, p.tier, 1) * 12;
  const occ = p.type === 'land' ? 0 : targetOcc(p, 1, p.cond, true);
  const egi = gross * occ;
  const opex = p.type === 'land' ? 0 : opexOf(p, egi / 12, p.cond) * 12 * (1 - .06 * fx.cov);
  const tax0 = value(p) * .014 * fx.tax;
  const pmt = loan > 0 ? (L.io ? loan * rate / 1200 : amort(loan, rate, L.term)) * 12 : 0;
  const years = [];
  for (let y = 1; y <= 5; y++) {
    const k = Math.pow(1 + g, y - 1);
    const rev = egi * k, ox = opex * Math.pow(1.025, y - 1), tx = tax0 * Math.pow(1 + g, y - 1);
    const noi = rev - ox - tx; years.push({ y, rev, opex: ox, tax: tx, noi, debt: pmt, cf: noi - pmt });
  }
  const capIn = p.type === 'land' ? 0 : years[0].noi / price;
  const exitV = p.type === 'land' ? landVal(p) * Math.pow(1 + g, 5) : value(p) * Math.pow(1 + g, 5) * capRate(p.type) / (capRate(p.type) + .0025);
  const bal5 = loan > 0 ? loanBalanceAfter(loan, rate, L.term, 60, L.io) : 0;
  const sale = exitV * (1 - fx.comm) - bal5;
  const flows = [-cash0, ...years.map((y, i) => y.cf + (i === 4 ? sale : 0))];
  const totIn = cash0 + years.reduce((s, y) => s + Math.max(0, -y.cf), 0);
  const totOut = years.reduce((s, y) => s + Math.max(0, y.cf), 0) + sale;
  const be = gross > 0 ? (opex + tax0 + pmt) / gross : null;
  return { loan, cash0, rate, pmt, years, capIn, exitV, bal5, sale, flows, irr: irr(flows), mult: totIn > 0 ? totOut / totIn : null,
    profit: flows.reduce((a, b) => a + b, 0), dscr: pmt > 0 ? years[0].noi / pmt : null, coc: years[0].cf / cash0, breakEven: be,
    grm: gross > 0 ? price / gross : null, ppu: p.units ? price / p.units : null, g };
}
/* what an owned property has actually returned: cash in vs cash out + equity today */
function propReturns(p) {
  if (p.owner !== 0) return null;
  const eq = value(p) - (p.loan ? p.loan.bal : 0);
  const inv = Math.max(1, p.inv || p.basis || 1), out = p.out || 0;
  const mult = (out + eq) / inv; const yrs = Math.max(1 / 12, (G.t - (p.bought < 0 ? 0 : p.bought)) / 12);
  const tiny = inv < .02 * Math.max(1, eq + out);   // e.g. a stadium the public mostly paid for
  return { eq, inv, out, mult, tiny, profit: out + eq - inv, ann: yrs >= 1 ? Math.pow(Math.max(.0001, mult), 1 / yrs) - 1 : mult - 1, yrs };
}
function recordExit(p, price) {
  const r = { d: G.day, name: propName(p), addr: addr(p), c: p.c, inv: p.inv || p.basis, out: p.out || 0, price };
  r.mult = r.out / Math.max(1, r.inv); G.exits = G.exits || []; G.exits.unshift(r); if (G.exits.length > 50) G.exits.length = 50;
}

/* ============================================================
   COMMERCIAL LEASES — offices, retail and industrial run on a rent roll.
   Each building has an anchor tenant (50%) and two smaller tenants (30% / 20%).
   Rents are locked at signing with 2.5%/yr bumps; at expiry tenants renew or walk.
   ============================================================ */
const LEASED = new Set(['office', 'tower', 'storefront', 'strip', 'mall', 'warehouse', 'industrial']);
const TENANTS = {
  office: ['Harlan & Pierce LLP', 'Brightline Software', 'Northgate Insurance', 'Meridian Health Partners', 'Crescent Advisory', 'Atlas Engineering', 'Bluewater Capital', 'Summit Staffing', 'Keystone Accounting', 'Orbit Media', 'Pioneer Biotech', 'Lantern Consulting', 'Granite Title Co.', 'Riverbend Architects'],
  retail: ['Corner Grocer', 'Blue Door Café', 'FitLab Gym', 'PharmaPlus', 'Sunny Nails', 'Urban Threads', 'Slice House Pizza', 'Golden Wok', 'Paws & Claws', 'Bookworm Books', 'Quick Cleaners', 'Main St. Hardware', 'Brew Brothers', 'Taqueria El Sol'],
  ind: ['Swift Logistics', 'Midwest Cold Storage', 'Apex Fulfillment', 'Iron Valley Fabrication', 'Harbor Freight Lines', 'Prime Distribution', 'Allied Packaging', 'Northstar Parts Co.'],
};
const LEASE_TERMS = { office: [36, 120], retail: [24, 84], ind: [36, 96], mixed: [36, 84] };
const LEASE_TI = { office: 6, retail: 3.5, ind: 2, mixed: 4 };   // months of rent paid in tenant improvements + commissions on a new lease
function leaseSec(p) { const s = TYPES[p.type].sector; return s === 'ind' ? 'ind' : s === 'retail' ? 'retail' : 'office'; }
function leasedShare(p) { return p.leases ? p.leases.reduce((a, l) => a + (l.on ? l.sh : 0), 0) : 1; }
function leaseRevenue(p) { return p.leases.reduce((a, l) => a + (l.on ? l.rent : 0), 0); }
function marketTrancheRent(p, sh, rl) { return grossAt(p, p.cond, p.tier, rl == null ? 1 : rl) * sh; }
function tenantName(sec) { const a = TENANTS[sec]; return a[Math.floor(R() * a.length)]; }
function newLeaseTerm(p) { const [a, b] = LEASE_TERMS[leaseSec(p)]; return a + Math.floor(R() * (b - a)); }
function ensureLeases(p) {
  if (!LEASED.has(p.type) || p.build) { p.leases = null; return; }
  if (p.leases) return;
  const sec = leaseSec(p); const occ = targetOcc(p, 1, p.cond, true);
  p.leases = [.5, .3, .2].map(sh => {
    const on = R() < occ + .05; const mk = marketTrancheRent(p, sh);
    return { sh, on, name: on ? tenantName(sec) : null, rent: on ? Math.round(mk * (.82 + R() * .22)) : 0, exp: on ? G.t + 3 + Math.floor(R() * newLeaseTerm(p)) : 0, warned: false };
  });
}
function leaseTick(p) {
  ensureLeases(p); if (!p.leases) return;
  const o = p.owner, sec = leaseSec(p), sf = clamp(secF(TYPES[p.type].sector), .5, 1.15);
  const stance = p.rl < 1 ? 1.35 : p.rl > 1 ? .62 : 1;
  for (const l of p.leases) {
    if (l.on) {
      l.rent = Math.round(l.rent * 1.0021);
      if (o === 0 && !l.warned && l.exp - G.t === 3) { l.warned = true; news(`📄 ${l.name}'s lease at ${addr(p)} expires in 3 months (${fmt(l.rent)}/mo, ${pct(l.sh, 0)} of the building).`, 'info'); }
      if (G.t >= l.exp) {
        const mk = marketTrancheRent(p, l.sh, p.rl);
        const pr = clamp(.62 * sf * (p.cond >= 60 ? 1 : .72) * stance, .05, .96);
        if (R() < pr) { const old = l.rent; l.rent = Math.round(mk); l.exp = G.t + newLeaseTerm(p); l.warned = false;
          if (o === 0) news(`✍️ ${l.name} renewed at ${addr(p)}: ${fmt(old)} → ${fmt(mk)}/mo for ${Math.round((l.exp - G.t) / 12)} yrs.`, mk >= old ? 'good' : 'info'); }
        else { if (o === 0) news(`📦 ${l.name} moved out of ${addr(p)} — ${pct(l.sh, 0)} of the building is now vacant.`, l.rent > 3000 ? 'bad' : 'info'); l.on = false; l.rent = 0; l.name = null; }
      }
    } else {
      const pr = clamp(.11 * sf * (p.rl < 1 ? 1.6 : p.rl > 1 ? .55 : 1) * (p.cond >= 60 ? 1 : .55) * (p.reno ? .4 : 1), .01, .5);
      if (R() < pr) {
        const mk = Math.round(marketTrancheRent(p, l.sh, p.rl)); l.on = true; l.name = tenantName(sec); l.rent = mk; l.exp = G.t + newLeaseTerm(p); l.warned = false;
        const ti = mk * (LEASE_TI[sec] || 4);
        if (o >= 0) { G.cash[o] -= ti; p._cf -= ti; if (o === 0) { led('leasing', ti); news(`🤝 Signed ${l.name} at ${addr(p)} — ${fmt(mk)}/mo for ${Math.round((l.exp - G.t) / 12)} yrs (build-out & commissions ${fmt(ti)}).`, 'good'); } }
      }
    }
  }
  p.occ = leasedShare(p);
}
function walt(p) { if (!p.leases) return 0; let s = 0, w = 0; for (const l of p.leases) if (l.on) { s += Math.max(0, l.exp - G.t) * l.rent; w += l.rent; } return w ? s / w / 12 : 0; }

/* ============================================================
   SITE ASSEMBLY — combine four adjacent lots you own into one 2×2 parcel
   ============================================================ */
function squareAt(c, fx, fy) {   // front (south-east) corner fx,fy
  const out = []; for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const x = fx + dx, y = fy + dy; if (x < 0 || y < 0 || x >= N || y >= N) return null; const t = TILES[c][y * N + x]; if (t.k !== 'lot' || t.pid < 0) return null; out.push(G.props[t.pid]); }
  return out;
}
function assemblyOptions(p) {
  const res = [];
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const sq = squareAt(p.c, p.x + dx, p.y + dy); if (!sq) continue;
    if (sq.every(q => q.owner === 0 && !q.build && !q.reno && q.size !== 2 && q.merged == null && !inComplex(q))) {
      const demo = sq.reduce((s, q) => s + (q.type === 'land' ? 0 : demoCost(q)), 0);
      const lost = sq.reduce((s, q) => s + (q.type === 'land' ? 0 : Math.max(0, value(q) - landVal(q))), 0);
      res.push({ front: sq[0], props: sq, demo, lost });
    }
  }
  return res;
}
function doAssemble(frontId) {
  const f = G.props[frontId]; const opt = assemblyOptions(f).find(o => o.front.id === frontId);
  if (G.rank < 2) return { ok: false, msg: 'Site assembly unlocks at Property Developer.' };
  if (!opt) return { ok: false, msg: 'You need to own all four lots in a 2×2 square.' };
  if (opt.demo > G.cash[0]) return { ok: false, msg: 'Not enough cash for demolition.' };
  G.cash[0] -= opt.demo; led('constr', opt.demo); f.inv = (f.inv || 0) + opt.demo;
  let bal = 0, inv = 0, basis = 0;
  for (const q of opt.props) { bal += q.loan ? q.loan.bal : 0; inv += q === f ? 0 : (q.inv || 0); basis += q.basis || 0; }
  for (const q of opt.props) {
    q.type = 'land'; q.units = 0; q.cond = 100; q.tier = 0; q.occ = 0; q.leases = null; q.rl = 1;
    if (q !== f) { q.merged = f.id; q.loan = null; q.vh = null; }
  }
  f.size = 2; f.inv = (f.inv || 0) + inv; f.basis = basis;
  f.loan = bal > 0 ? { bal, rate: G.rate + spreadOf(0) + .5, kind: 'fixed30', io: false, term: 360, pmt: amort(bal, G.rate + spreadOf(0) + .5, 360), armM: 0, orig: bal } : null;
  G.st.assembled = (G.st.assembled || 0) + 1;
  news(`🧩 Assembled a 2×2 development site at ${addr(f)} — ${fmt(landVal(f))} of land, ready for something big.`, 'gold');
  career(`Assembled a 2×2 site in ${CITY[f.c].name}.`, 'gold');
  afterAction(); return { ok: true };
}
function frontOf(p) { return p && p.merged != null ? G.props[p.merged] : p; }

/* ============================================================
   CITY PROJECTS — public works that reshape neighbourhoods.
   Announced years ahead; values near them climb as they get built. Analysts hear rumours first.
   ============================================================ */
const PROJECT_KINDS = [
  { k: 'transit', icon: '🚇', name: s => `${s} Line Extension`, r: 3.2, boost: .16, mo: [30, 54], w: 3 },
  { k: 'hq', icon: '🏢', name: () => `${['Apex', 'Northwind', 'Vantage', 'Lumen', 'Granite', 'Helix'][Math.floor(R() * 6)]} Corporate HQ Campus`, r: 3, boost: .14, mo: [18, 36], w: 2 },
  { k: 'park', icon: '🌳', name: s => `${s} Park & Riverwalk`, r: 2.2, boost: .1, mo: [18, 30], w: 1.6 },
  { k: 'univ', icon: '🎓', name: s => `${s} University Medical Center`, r: 2.6, boost: .11, mo: [36, 60], w: 1.2 },
  { k: 'highway', icon: '🛣', name: s => `${s} Expressway`, r: 1.6, boost: -.09, mo: [24, 40], w: 1 },
  { k: 'jail', icon: '🚧', name: s => `${s} Waste Transfer Station`, r: 1.8, boost: -.1, mo: [12, 24], w: .7 },
];
let PROJ_IDX = null, PROJ_IDX_T = -1, PROJ_IDX_N = -1;
function projIndex() {
  if (PROJ_IDX && PROJ_IDX_T === G.t && PROJ_IDX_N === G.projects.length && PROJ_IDX.g === G) return PROJ_IDX;
  PROJ_IDX = { g: G }; for (const pr of G.projects) if (G.t >= pr.ann && !pr.canceled) (PROJ_IDX[pr.c] = PROJ_IDX[pr.c] || []).push(pr);
  PROJ_IDX_T = G.t; PROJ_IDX_N = G.projects.length; return PROJ_IDX;
}
function projBonus(c, x, y) {
  if (!G || !G.projects || !G.projects.length) return 0; let b = 0;
  const list = projIndex()[c]; if (!list) return 0;
  for (const pr of list) {
    const d = Math.hypot(pr.x - x, pr.y - y); if (d > pr.r) continue;
    const prog = clamp((G.t - pr.ann) / Math.max(1, pr.done - pr.ann), 0, 1);
    b += pr.boost * (1 - d / (pr.r + .5)) * (.3 + .7 * prog);   // 30% priced in on announcement, rest as it's built
  }
  return b;
}
function projStatus(pr) { return pr.canceled ? 'canceled' : pr.sponsor === 0 && !pr.voted ? 'proposal' : G.t < pr.ann ? 'rumor' : G.t < pr.done ? 'building' : 'open'; }
function spawnProject(cityId) {
  const def = CITY[cityId]; const tiles = TILES[cityId];
  const kind = pickW(R(), PROJECT_KINDS.map(k => [k, k.w]));
  const lots = tiles.filter(t => t.k === 'lot' && t.des < .75); if (!lots.length) return;
  const t = lots[Math.floor(R() * lots.length)];
  const p0 = { x: t.x, y: t.y, c: cityId };
  const street = streetOf(Object.assign({ id: t.x * 31 + t.y }, p0)).street.replace(/ (St|Ave|Blvd|Rd|Dr|Way|Ln|Pkwy|Hwy)$/, '');
  const lead = 6 + Math.floor(R() * 8);
  const mo = kind.mo[0] + Math.floor(R() * (kind.mo[1] - kind.mo[0]));
  const pr = { id: Math.random().toString(36).slice(2), c: cityId, k: kind.k, icon: kind.icon, name: kind.name(street), x: t.x + .5, y: t.y + .5, r: kind.r, boost: kind.boost,
    ann: G.t + lead, done: G.t + lead + mo, announced: false, opened: false, hood: def.hoods[t.hood], prob: kind.k === 'park' ? .85 : .55 + R() * .35, lobby: 0 };
  G.projects.push(pr);
  if (G.staff.analyst > 0 && isUnlockedCity(cityId)) news(`🕵️ Your analyst hears a rumor: ${pr.name} may be announced in ${def.name} (${pr.hood}) within ${lead} months.`, 'gold', cityId);
}
function tickProjects() {
  G.projects = G.projects || [];
  for (const pr of G.projects) {
    if (pr.canceled) continue;
    if (!pr.venue && pr.sponsor !== 0 && !isUnlockedCity(pr.c) && !pr.opened) { pr.ann++; pr.done++; if (pr.vote) pr.vote++; continue; }
    // player proposals go to a council vote
    if (pr.sponsor === 0 && !pr.voted && G.t >= pr.vote) {
      pr.voted = true;
      if (R() < pr.prob) { pr.ann = G.t; pr.done = G.t + pr.mo; news(`🏛 APPROVED: ${CITY[pr.c].name} city council voted yes on your ${pr.name}! Construction starts now.`, 'gold'); career(`Won council approval for the ${pr.name} in ${CITY[pr.c].name}.`, 'gold');
        if (pr.k === 'stadium') startPlayerStadium(pr); }
      else { pr.canceled = true; const back = pr.paid * .5; G.cash[0] += back; led('other', back); news(`🏛 REJECTED: the council voted down your ${pr.name}. Half your contribution (${fmt(back)}) is refunded.`, 'bad'); }
      continue;
    }
    if (!pr.announced && G.t >= pr.ann && pr.sponsor !== 0) {
      if (R() > pr.prob + pr.lobby) { pr.canceled = true; if (isUnlockedCity(pr.c) && (G.staff.analyst || pr.lobby)) news(`🏛 Council kills the proposed ${pr.name} in ${CITY[pr.c].name}.${pr.boost > 0 ? ' Speculators take a hit.' : ' Neighbors celebrate.'}`, 'info', pr.c); continue; }
    }
    if (!pr.announced && G.t >= pr.ann) { pr.announced = true; const def = CITY[pr.c];
      news(`${pr.icon} ${def.name} announces the ${pr.name} in ${pr.hood} — opens ${MON3[(pr.done) % 12]} ${START_YEAR + Math.floor(pr.done / 12)}. ${pr.boost > 0 ? 'Nearby values are moving.' : 'Neighbors are not happy.'}`, isUnlockedCity(pr.c) ? (pr.boost > 0 ? 'good' : 'bad') : 'info', pr.c); }
    if (pr.announced && !pr.opened && !pr.real && G.t < pr.done && R() < .01) { const d = 3 + Math.floor(R() * 9); pr.done += d; if (isUnlockedCity(pr.c)) news(`⏳ ${pr.name} delayed ${d} months (cost overruns).`, 'info', pr.c); }
    if (!pr.opened && G.t >= pr.done) { pr.opened = true; news(`${pr.icon} The ${pr.name} is open in ${CITY[pr.c].name}.`, 'info', pr.c);
      if (pr.k === 'stadium' && pr.sponsor !== 0 && !pr.real) cityStadium(pr);
      if (pr.k === 'monument' && pr.sponsor === 0) dedicateMonument(pr); }
  }
  G.projects = G.projects.filter(pr => !pr.canceled || G.t < (pr.vote || pr.ann) + 6);      // keep finished ones on the map for 10 years
  for (const c of CITIES) if (isUnlockedCity(c.id) && R() < .014) spawnProject(c.id);
  PROJ_IDX = null;
}

function lobbyCost(pr) { return Math.round(220000 * CITY[pr.c].mult * G.cpi / 1000) * 1000; }
function doLobby(prId, dir) {
  const pr = G.projects.find(x => x.id === prId); if (!pr || pr.canceled) return { ok: false };
  if (!(projStatus(pr) === 'rumor' || projStatus(pr) === 'proposal')) return { ok: false, msg: 'The vote already happened.' };
  pr.lobbied = (pr.lobbied || 0); if (pr.lobbied >= 3) return { ok: false, msg: 'You\'ve already maxed out your lobbying on this one.' };
  const c = lobbyCost(pr); if (c > G.cash[0]) return { ok: false, msg: 'Not enough cash.' };
  G.cash[0] -= c; led('other', -c); pr.lobbied++;
  const eff = .12 + Math.min(.08, share(0, pr.c) * .6);
  if (pr.sponsor === 0) pr.prob = Math.min(.97, pr.prob + eff); else pr.lobby += dir > 0 ? eff : -eff;
  news(`🗳 You spent ${fmt(c)} lobbying ${dir > 0 ? 'for' : 'against'} the ${pr.name}.`, 'info'); afterAction(); return { ok: true };
}
function challengeCost(pr) { return Math.round(650000 * CITY[pr.c].mult * G.cpi / 1000) * 1000; }
function doChallenge(prId) {
  const pr = G.projects.find(x => x.id === prId); if (!pr || projStatus(pr) !== 'building' || pr.boost >= 0 || pr.challenged) return { ok: false, msg: 'Can\'t challenge this.' };
  const c = challengeCost(pr); if (c > G.cash[0]) return { ok: false, msg: 'Not enough cash.' };
  G.cash[0] -= c; led('other', -c); pr.challenged = true;
  if (R() < .32 + Math.min(.15, share(0, pr.c))) { pr.canceled = true; news(`⚖️ You won! A judge halted the ${pr.name}.`, 'gold'); }
  else news(`⚖️ The court sided with the city — the ${pr.name} goes ahead.`, 'bad');
  afterAction(); return { ok: true };
}
/* proposals the player can pitch from a property they own */
const PROPOSALS = {
  stadium: { k: 'stadium', icon: '🏟', t: 'Stadium', r: 2.6, boost: .14, mo: 30, base: .42, desc: 'Your own ballpark or arena. You own it, earn game-day revenue, and lift every block around it.' },
  hq:      { k: 'hq', icon: '🏢', t: 'Recruit a corporate HQ', r: 3, boost: .14, mo: 20, base: .5, cost: 9e6, desc: 'Incentive package to lure a big employer. Office demand and values jump nearby.' },
  transit: { k: 'transit', icon: '🚇', t: 'Transit station', r: 3.2, boost: .16, mo: 36, base: .4, cost: 14e6, desc: 'Fund a new station. The strongest long-run lift there is.' },
  park:    { k: 'park', icon: '🌳', t: 'Public park', r: 2.2, boost: .1, mo: 12, base: .82, cost: 2.5e6, desc: 'Cheap, quick, nearly always approved. Modest lift.' },
  monument:{ k: 'monument', icon: '🗽', t: 'Commission a monument', r: 2.2, boost: .09, mo: 14, base: .78, cost: 1.6e6, desc: 'A statue, obelisk, fountain or column with your name on the plaque. You donate the lot; the blocks around it become landmark addresses.' },
  univ:    { k: 'univ', icon: '🎓', t: 'Medical center', r: 2.6, boost: .11, mo: 40, base: .5, cost: 11e6, desc: 'Steady jobs and housing demand for decades.' },
};
function stadiumCost(c, seats) { return seats * 1000 * 1400 * CITY[c].mult * G.cpi * .7; }   // your share of a public-private stadium deal
function proposalCost(kind, c, seats) { return kind === 'stadium' ? stadiumCost(c, seats) : PROPOSALS[kind].cost * CITY[c].mult * G.cpi; }
function proposalOdds(kind, c) { return clamp(PROPOSALS[kind].base + share(0, c) * 1.2 + (G.staff.analyst ? .04 : 0) + G.rank * .015, .05, .9); }
function stadiumSite(p) {   // a 2x2 square containing p, preferring p as the front corner
  const res = reservedLots();
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const sq = squareAt(p.c, p.x + dx, p.y + dy); if (sq && sq.every(q => q.merged == null && q.size !== 2 && !q.landmark && !q.build && !inComplex(q) && !res.has(q.id))) return sq; }
  return null;
}
function siteBuyout(sq) { return sq.reduce((s, q) => s + (q.owner === 0 ? 0 : value(q) * 1.25), 0); }
function doPropose(pid, kind, opts = {}) {
  const p = G.props[pid]; if (p.owner !== 0) return { ok: false };
  if (G.rank < 1) return { ok: false, msg: 'City projects unlock at Local Landlord.' };
  if ((G.projects || []).some(x => x.sponsor === 0 && !x.canceled && projStatus(x) !== 'open' && x.c === p.c)) return { ok: false, msg: 'You already have a project in the works in this city.' };
  const K = PROPOSALS[kind]; const seats = clamp(opts.seats || 40, 20, 75);
  let sq = null, buy = 0;
  if (kind === 'stadium') { sq = stadiumSite(p); if (!sq) return { ok: false, msg: 'A stadium needs a 2×2 block of lots (not split by a road) that includes this property.' }; buy = siteBuyout(sq); }
  const dm = kind === 'stadium' && opts.design && typeof designMults === 'function' ? designMults(opts.design).cost : 1;
  const cost = proposalCost(kind, p.c, seats) * dm + buy;
  if (cost > G.cash[0]) return { ok: false, msg: `You need ${fmt(cost)} in cash.` };
  G.cash[0] -= cost; led('constr', cost);
  const def = CITY[p.c];
  const name = kind === 'stadium' ? (opts.name || `${def.name} Stadium`) : kind === 'park' ? `${streetOf(p).street.replace(/ (St|Ave|Blvd|Rd|Dr|Way)$/, '')} Commons` : `${addr(p).split(' ').slice(1).join(' ')} ${K.t.replace('Recruit a ', '').replace('Public ', '')}`;
  const pr = { id: Math.random().toString(36).slice(2), c: p.c, k: K.k, icon: K.icon, name, x: p.x + .5, y: p.y + .5, r: K.r, boost: K.boost,
    sponsor: 0, vote: G.t + 3, voted: false, mo: K.mo, ann: 9e9, done: 9e9, announced: true, opened: false, hood: hoodName(p), prob: proposalOdds(kind, p.c), lobby: 0, paid: cost, pid: p.id };
  if (kind === 'monument') { pr.name = opts.name || 'Founders Monument'; pr.mon = { kind: opts.mon || 'statue', name: pr.name }; }
  if (kind === 'stadium') { pr.st = { name, sport: opts.sport || 'baseball', c1: opts.c1 || '#1f4e9c', c2: opts.c2 || '#d6332a', seats, design: opts.design }; pr.site = sq.map(q => q.id); pr.buyout = buy; pr.x = sq[0].x; pr.y = sq[0].y; }
  G.projects.push(pr); PROJ_IDX = null;
  news(`🏛 You pitched the ${name} to the ${def.name} city council (${fmt(cost)} committed). Vote in 3 months — odds ${pct(pr.prob, 0)}.`, 'gold');
  afterAction(); return { ok: true };
}
function makeStadium(sq, owner, st, opts = {}) {
  const f = sq[0];
  for (const q of sq) {
    if (q.owner >= 0 && q.owner !== owner && !opts.paid) { const pay = value(q) * 1.25; const bal = q.loan ? q.loan.bal : 0; G.cash[q.owner] += pay - bal;
      if (q.owner === 0) { led('sales', pay); led('prin', bal); news(`🏛 Eminent domain: the city took ${addr(q)} for the ${st.name}. You were paid ${fmt(pay)} (125% of value).`, 'gold'); } }
    q.loan = q === f ? q.loan : null; q.forSale = false; q.deal = null; q.leases = null; q.reno = null; q.merged = null; q.size = undefined;
  }
  for (const q of sq.slice(1)) { q.type = 'parking'; q.units = unitsFor('parking', .5, q.c); q.cond = 100; q.tier = 0; q.owner = owner; q.landmark = owner < 0; q.occ = .7; q.stad = f.id; if (q.owner === 0) { q.basis = Math.max(q.basis || 0, Math.round(value(q))); q.inv = Math.max(q.inv || 0, q.basis); } q.loan = owner === 0 ? q.loan : null; }
  f.type = 'stadium'; f.units = st.seats; f.cond = 100; f.tier = 0; f.owner = owner; f.st = st; f.landmark = owner < 0; f.occ = .9; f.build = null; f.rl = 1;
  if (owner === 0) { f.basis = (f.basis || 0) + (opts.cost || 0); f.bought = G.t; f.vh = []; }
  return f;
}
function startPlayerStadium(pr) {
  const sq = pr.site.map(id => G.props[id]);
  for (const q of sq) { if (q.owner !== 0) { const pay = value(q) * 1.25; const bal = q.loan ? q.loan.bal : 0; G.cash[q.owner] += pay - bal; q.owner = 0; q.loan = null; q.forSale = false; q.basis = pay; q.bought = G.t; q.inv = 0; } }
  const f = sq[0];
  for (const q of sq.slice(1)) { q.type = 'parking'; q.units = unitsFor('parking', .5, q.c); q.cond = 100; q.leases = null; q.reno = null; q.stad = sq[0].id; if (q.owner === 0) { q.basis = Math.max(q.basis || 0, Math.round(value(q))); q.inv = Math.max(q.inv || 0, q.basis); } }
  f.leases = null; f.reno = null; f.build = { type: 'stadium', units: pr.st.seats, cost: pr.paid, total: pr.mo, m: 0 }; f.st = pr.st; f.inv = (f.inv || 0) + pr.paid;
  pr.stadiumId = f.id; PROJ_IDX = null;
}
function cityStadium(pr) {
  const t0 = { c: pr.c, x: Math.floor(pr.x), y: Math.floor(pr.y) };
  const p = TILES[pr.c][t0.y * N + t0.x].pid >= 0 ? G.props[TILES[pr.c][t0.y * N + t0.x].pid] : null; if (!p) return;
  const sq = stadiumSite(p); if (!sq) return;
  const def = CITY[pr.c]; const cols = [['#0b2a5b', '#e8b923'], ['#7a1f2b', '#f2f2f2'], ['#14532d', '#f5d76e'], ['#111827', '#ef4444'], ['#1e3a8a', '#f97316'], ['#4c1d95', '#fbbf24']];
  const [c1, c2] = cols[Math.floor(R() * cols.length)];
  const sport = ['baseball', 'football', 'soccer', 'arena'][Math.floor(R() * 4)];
  const st = { name: pr.name.replace(' District', ''), sport, c1, c2, seats: 30 + Math.floor(R() * 35) };
  makeStadium(sq, -1, st); pr.stadiumId = sq[0].id;
}
function dedicateMonument(pr) {
  const p = G.props[pr.pid]; if (!p) return;
  const bal = p.loan ? p.loan.bal : 0; if (p.owner === 0 && bal) { G.cash[0] -= bal; led('prin', bal); }
  Object.assign(p, { type: 'monument', units: 0, owner: -1, landmark: true, loan: null, leases: null, reno: null, build: null, mon: pr.mon, forSale: false, cond: 100 });
  G.st.monuments = (G.st.monuments || 0) + 1;
  G.trophies = G.trophies || []; const tro = { id: 'mon' + pr.id, name: pr.mon.name, city: pr.c, day: G.day, t: G.t, stake: 1, mayor: typeof mayorAt === 'function' ? mayorAt(pr.c, G.t) : 'the Mayor', monument: pr.mon.kind, c1: '#c9a227', c2: '#f5e6b0' };
  G.trophies.push(tro); BUS.emit({ type: 'ribbon', tro });
  career(`Dedicated the ${pr.mon.name} in ${CITY[pr.c].name}.`, 'gold');
}
function migrateVenues() {   // old saves: rename placeholder venues to their real names
  const map = {}; for (const c in VENUES) for (const v of VENUES[c]) if (v[8]) map[v[8]] = v;
  for (const p of G.props) if (p.type === 'stadium' && p.st && map[p.st.name]) { const v = map[p.st.name]; p.st.name = v[3]; p.st.home = v[7]; p.st.sport = v[0]; p.st.c1 = v[5]; p.st.c2 = v[6]; }
  for (const pr of G.projects || []) if (pr.venue && map[pr.name]) pr.name = map[pr.name][3];
}
function designUpgradeCost(p, d) { if (!d || typeof designMults !== 'function') return 0; const old = p.st.design || defaultDesign('', p.st.sport); return Math.max(0, Math.round((designMults(d).cost - designMults(old).cost) * stadiumCost(p.c, p.st.seats) * 1.1)); }
function controlTeam(p) { return (G.teams || []).find(t => t.owner === 0 && t.vp === p.id) || null; }
function canControl(p) { return !!p && p.type === 'stadium' && !!p.st && (p.owner === 0 || !!controlTeam(p)); }
function namingDeal(p) { return Math.round(3.5e6 * (typeof MKT !== 'undefined' ? (MKT[p.c] || 1) : 1) * (p.st.seats / 40) * G.cpi * Math.pow(G.ci[p.c] || 1, .5)); }   // per year
function seatCost(p, seats) { return Math.max(0, Math.round(stadiumCost(p.c, seats - p.st.seats) * 1.2)); }
/* public money: as a tenant team owner you can ask the city to fund part of a renovation. Leverage = a credible relocation threat, market, titles, clout. */
function publicDeal(p) {
  const tm = controlTeam(p); if (!tm || p.owner === 0 || (typeof venueOwner === 'function' && venueOwner(p)[0] !== 'public')) return null;
  const threat = typeof relocTargets === 'function' && relocTargets(tm).some(t => t.city !== tm.city);
  const shareP = clamp(.25 + (threat ? .2 : 0) + ((MKT[p.c] || 1) < 1 ? .1 : 0) + Math.min(.1, tm.titles.length * .03) + share(0, p.c) * .5, .15, .7);
  const odds = clamp(.4 + share(0, p.c) * 1.2 + G.rank * .02 + (threat ? .15 : 0) - (G.st.publicAsks || 0) * .05, .1, .9);
  return { share: shareP, odds, threat };
}
function stadiumBuyPrice(p) { const k = typeof venueOwner === 'function' ? venueOwner(p)[0] : 'public'; return Math.round(Math.max(value(p), stadiumCost(p.c, p.st.seats) * .9) * (k === 'private' ? 1.25 : 1)); }
function doBuyStadium(pid) {
  const p = G.props[pid]; const tm = p && controlTeam(p); if (!tm || p.owner === 0) return { ok: false, msg: 'Only the tenant team can buy it from the city.' };
  const price = stadiumBuyPrice(p); if (price > G.cash[0]) return { ok: false, msg: `The city wants ${fmt(price)}.` };
  G.cash[0] -= price; led('constr', price);
  for (const q of complexOf(p).slice(1)) { q.owner = 0; q.landmark = false; q.basis = Math.round(value(q)); q.inv = 0; q.out = 0; q.bought = G.t; q.forSale = false; q.deal = null; }
  Object.assign(p, { owner: 0, landmark: false, basis: price, bought: G.t, inv: 0, forSale: false });
  const seller = typeof venueOwner === 'function' ? venueOwner(Object.assign({}, p, { owner: -1 }))[1] : 'the city';
  career(`Bought ${p.st.name} from ${seller} for ${fmt(price)}.`, 'gold');
  news(`🔑 Done deal: you bought ${p.st.name} from ${seller} for ${fmt(price)}. Every game-day dollar is yours now — and no more rent.`, 'gold', p.c);
  afterAction(); return { ok: true };
}
function doCustomizeStadium(pid, st) { const p = G.props[pid]; if (!canControl(p)) return { ok: false, msg: 'You need to own the stadium or its team.' };
  const ask = !!st.publicAsk; delete st.publicAsk;
  const own = p.owner === 0; if (!own) delete st.sport;
  const seats = st.seats && st.seats > p.st.seats ? Math.min(80, st.seats) : p.st.seats;
  let cost = designUpgradeCost(p, st.design) + seatCost(p, seats);
  if (ask && cost > 0) { const D = publicDeal(p); G.st.publicAsks = (G.st.publicAsks || 0) + 1;
    if (!D || R() > D.odds) { news(`🏛 The ${CITY[p.c].name} council voted down public money for ${p.st.name}. Nothing was charged — you can pay for it yourself or try again later.`, 'bad', p.c); afterAction(); return { ok: true, denied: true }; }
    const pub = Math.round(cost * D.share); cost -= pub; news(`🏛 Approved: taxpayers cover ${fmt(pub)} (${Math.round(D.share * 100)}%) of the ${p.st.name} renovation${D.threat ? ' — the relocation talk worked' : ''}.`, 'gold', p.c); }
  if (cost > G.cash[0]) return { ok: false, msg: `Your share of the renovation is ${fmt(cost)}.` };
  if (cost) { G.cash[0] -= cost; led('constr', cost); if (own) { p.basis = (p.basis || 0) + cost; p.inv = (p.inv || 0) + cost; } else { const tm = controlTeam(p); tm.paid = (tm.paid || 0) + cost; } }
  const renamed = st.name && st.name !== p.st.name; delete st.seats;
  Object.assign(p.st, st); p.st.seats = seats; p.units = seats; p._sk = null;
  if (renamed) { p.st.custom = true; const pr = (G.projects || []).find(x => x.stadiumId === p.id); if (pr) pr.name = p.st.name;
    if (!own || p.st.nrDeal !== false) { const a = Math.round(namingDeal(p) * (own ? 1 : .5)); p.st.nr = { annual: a, since: G.t }; news(`🏷 Naming rights sold: it's ${p.st.name} now — ${fmt(a)} a year to you${own ? '' : ' (the city keeps the other half)'}.`, 'gold', p.c); } }
  afterAction(); return { ok: true }; }

/* ============================================================
   CONTRACTS — rotating goals with deadlines and payouts
   ============================================================ */
function questCtx() {
  let occ = 0, n = 0; for (const p of G.props) if (p.owner === 0 && !p.build && p.type !== 'land') { occ += p.occ; n++; }
  const ms = monthlySummary();
  return { cnt: ST.cnt[0], nw: ST.nw[0], renos: G.st.renos, builds: G.st.builds, rev: ms.rev, occ: n ? occ / n : 0,
    ltv: ST.assets[0] ? ST.debt[0] / ST.assets[0] : 0, cities: ST.citySets[0], types: ST.types, buys: G.st.buys || 0, bargains: G.st.bargains, fcf: ms.fcf };
}
const QUESTS = [
  c => ({ k: 'buys', t: 'Shopping spree', d: n => `Buy ${n} more propert${n > 1 ? 'ies' : 'y'}`, n: c.cnt < 5 ? 1 : c.cnt < 20 ? 2 : 3, base: c.buys, mo: 9 }),
  c => ({ k: 'renos', t: 'Fix it up', d: n => `Complete ${n} renovation${n > 1 ? 's' : ''}`, n: c.cnt < 6 ? 1 : 2, base: c.renos, mo: 10, need: c.cnt >= 1 }),
  c => ({ k: 'rev', t: 'Grow the rent roll', d: n => `Reach ${fmt(n)}/mo in revenue`, n: Math.max(4000, Math.round(c.rev * 1.3 / 500) * 500), abs: true, mo: 18 }),
  c => ({ k: 'nw', t: 'Paper gains', d: n => `Grow net worth to ${fmt(n)}`, n: Math.round(Math.max(c.nw, 5e4) * 1.4 / 1000) * 1000, abs: true, mo: 24 }),
  c => ({ k: 'occ', t: 'Full house', d: n => `Average occupancy of ${pct(n, 0)}+`, n: .95, abs: true, mo: 8, need: c.cnt >= 3 }),
  c => ({ k: 'ltv', t: 'Deleverage', d: n => `Get portfolio LTV under ${pct(n, 0)}`, n: Math.max(.35, Math.round((c.ltv - .12) * 20) / 20), abs: true, lower: true, mo: 24, need: c.cnt >= 3 && c.ltv > .5 }),
  c => { const opts = CITIES.filter(x => isUnlockedCity(x.id) && !c.cities.has(x.id)); if (!opts.length) return null; const city = opts[Math.floor(R() * opts.length)];
    return { k: 'city', city: city.id, t: 'New market', d: () => `Buy anything in ${city.name}`, n: 1, abs: true, mo: 12 }; },
  c => { const opts = TYPE_ORDER.filter(t => t !== 'land' && isUnlockedType(t) && !c.types[t]); if (!opts.length) return null; const type = opts[Math.floor(R() * opts.length)];
    return { k: 'type', type, t: 'Diversify', d: () => `Own a ${TYPES[type].name}`, n: 1, abs: true, mo: 14 }; },
  c => ({ k: 'bargains', t: 'Deal hunter', d: n => `Buy ${n} Bargain-rated deal${n > 1 ? 's' : ''}`, n: 1, base: c.bargains, mo: 12, need: G.staff.analyst > 0 }),
  c => ({ k: 'builds', t: 'Break ground', d: n => `Complete ${n} development`, n: 1, base: c.builds, mo: 24, need: G.rank >= 2 }),
  c => ({ k: 'fcf', t: 'Cash machine', d: n => `Hit ${fmt(n)}/mo free cash flow`, n: Math.max(1500, Math.round(Math.max(c.fcf, 500) * 1.6 / 250) * 250), abs: true, mo: 18 }),
];
function questValue(q, c) {
  if (q.k === 'city') return c.cities.has(q.city) ? 1 : 0;
  if (q.k === 'type') return c.types[q.type] ? 1 : 0;
  const v = c[q.k]; return q.abs ? v : v - q.base;
}
function questProgress(q, c) { const v = questValue(q, c); return q.lower ? (v <= q.n ? 1 : clamp(1 - (v - q.n) / Math.max(.01, q.start - q.n), 0, .99)) : clamp(v / q.n, 0, 1); }
function questDesc(q) {
  if (q.desc) return q.desc; if (typeof q.d === 'function') return q.d(q.n);
  try { const c = questCtx(); for (const f of QUESTS) { const d = f(c); if (d && d.k === q.k && typeof d.d === 'function') { q.desc = d.d(q.n); return q.desc; } } } catch (e) {}
  return q.t;
}
function newQuest() {
  const c = questCtx(); const have = new Set((G.quests || []).map(q => q.k));
  for (let tries = 0; tries < 30; tries++) {
    const q = QUESTS[Math.floor(R() * QUESTS.length)](c);
    if (!q || q.need === false || have.has(q.k)) continue;
    const nw = Math.max(5e4, ST.nw[0]);
    q.reward = Math.round(Math.max(5000, nw * (.025 + R() * .03)) / 500) * 500;
    q.rate = R() < .3 ? .05 : 0;
    q.until = G.t + q.mo; q.start = questValue(q, c); q.id = Math.random().toString(36).slice(2);
    q.desc = q.d(q.n);   // store text — functions don't survive save/load
    return q;
  }
  return null;
}
function tickQuests() {
  if (!ST) return;
  G.quests = G.quests || []; G.spreadBonus = G.spreadBonus || 0;
  const c = questCtx();
  for (const q of [...G.quests]) {
    if (questProgress(q, c) >= 1) {
      G.cash[0] += q.reward; led('other', q.reward);
      if (q.rate) G.spreadBonus = Math.min(.5, G.spreadBonus + q.rate);
      G.st.quests = (G.st.quests || 0) + 1;
      G.quests = G.quests.filter(x => x !== q);
      BUS.emit({ type: 'quest', q });
      news(`CONTRACT COMPLETE — ${q.t}: +${fmt(q.reward)}${q.rate ? ' and your lenders cut your rate 0.05%' : ''}.`, 'gold');
    } else if (G.t > q.until) { G.quests = G.quests.filter(x => x !== q); news(`Contract expired: ${q.t}.`, 'info'); }
  }
  while (G.quests.length < 3) { const q = newQuest(); if (!q) break; G.quests.push(q); }
}

function afterAction() { computeStats(); checkAch(); tickQuests(); BUS.emit({ type: 'change', map: true }); }

/* ============================================================
   MONTHLY PROPERTY STEP
   ============================================================ */
function stepProp(p, fx) {
  const o = p.owner; p._cf = 0;
  if (p.merged != null || p.type === 'monument') return;
  if (p.build) {
    const b = p.build; b.m++;
    if (o >= 0 && p.loan) { const i = p.loan.bal * p.loan.rate / 1200; G.cash[o] -= i; p._cf -= i; if (o === 0) led('int', i); }
    if (b.m >= b.total) {
      p.type = b.type; p.units = b.units; p.cond = 100; p.tier = 0; p.occ = b.type === 'stadium' ? .9 : .3; p.rl = 1; p.build = null; p.basis += b.cost; p.leases = null;
      if (b.type === 'stadium' && o === 0) { G.st.stadiums = (G.st.stadiums || 0) + 1; G.st.ribbons = (G.st.ribbons || 0) + 1; G.trophies = G.trophies || [];
        const st = p.st || { name: 'Your stadium', sport: 'football', c1: '#1f4e9c', c2: '#d6332a', seats: p.units };
        const tro = { id: 'own' + p.id + '_' + G.t, name: st.name, city: p.c, day: G.day, t: G.t, stake: 1, mayor: typeof mayorAt === 'function' ? mayorAt(p.c, G.t) : 'the Mayor', sport: st.sport, c1: st.c1, c2: st.c2, home: st.home, seats: st.seats, design: st.design, owner: true };
        G.trophies.push(tro); BUS.emit({ type: 'ribbon', tro }); }
      if (p.loan) { p.loan.io = false; p.loan.kind = 'fixed30'; p.loan.rate = G.rate + spreadOf(Math.max(0, o)); p.loan.term = 360; p.loan.pmt = amort(p.loan.bal, p.loan.rate, 360); }
      if (o === 0) { G.st.builds++; news(`Construction complete: ${TYPES[p.type].name} at ${addr(p)}, ${CITY[p.c].name}. Leasing up now.`, 'gold'); career(`Completed a ${TYPES[p.type].name} in ${CITY[p.c].name}.`, 'gold'); }
      else if (o > 0) rivalMove(o, `opened a new ${TYPES[p.type].name} in ${CITY[p.c].name}`, p);
    }
    return;
  }
  if (p.type === 'land') { if (o >= 0) { const tx = landVal(p) * .012 / 12 * (o === 0 ? fx.tax : 1); G.cash[o] -= tx; p._cf -= tx; if (o === 0) led('tax', tx); if (p.loan) p._cf -= loanStep(p, o); } return; }
  // condition decays
  const decay = .32 * (o === 0 ? 1 - .45 * fx.cov : 1);
  p.cond = Math.max(4, p.cond - decay - (R() < .015 ? 4 : 0));
  if (p.reno) {
    p.reno.m--;
    if (p.reno.m <= 0) {
      p.cond = 100; if (p.reno.up) { p.tier = Math.min(2, p.tier + 1); if (o === 0 && p.tier === 2) G.st.classA++; }
      if (o === 0) { G.st.renos++; news(`${p.reno.up ? 'Upgrade' : 'Renovation'} finished at ${addr(p)} — now Class ${'CBA'[p.tier]}, condition 100%.`, 'good'); }
      p.reno = null;
    }
  }
  if (LEASED.has(p.type)) leaseTick(p);
  else {
    let tgt = targetOcc(p) * (p.reno ? .62 : 1);
    if (o === 0) tgt *= 1 - .12 * fx.over;
    p.occ = clamp(p.occ + (tgt - p.occ) * .3 + (R() - .5) * .012, .03, 1);
  }
  if (o < 0) { if (p.cond < 30 && R() < .025) p.cond = 55 + R() * 40; return; }
  const f = fin(p, fx);
  const net = f.rev - f.opex - f.tax;
  G.cash[o] += net; p._cf += net;
  if (o === 0) { led(TYPES[p.type].nightly ? 'hotel' : 'rent', f.rev); led('opex', f.opex); led('tax', f.tax); }
  if (o > 0) G.cash[o] -= f.rev * .06; // rival corporate overhead
  if (p.loan) p._cf -= loanStep(p, o);
  if (o === 0) { if (p._cf >= 0) p.out = (p.out || 0) + p._cf; else p.inv = (p.inv || 0) - p._cf; }
}

/* ============================================================
   RIVAL AI
   ============================================================ */
function rivalCities(o) {
  const rv = RIVALS[o - 1]; const rk = rankOf(ST.nw[o]);
  return CITIES.filter(c => c.stage <= rk + 1 || ST.citySets[o].has(c.id) || (rv.cities && rv.cities.includes(c.id) && c.stage <= rk + 2)).map(c => c.id);
}
function rivalMove(o, text, p) {
  G.rmoves.unshift({ d: G.day, o, text, pid: p ? p.id : null });
  if (G.rmoves.length > 60) G.rmoves.length = 60;
}
function rivalScore(o, p) {
  const rv = RIVALS[o - 1];
  if (p.type === 'land') return (rv.style === 'dev' ? .03 : -.02) + desOf(p) * .03 + (value(p) / p.ask - 1) * .5;
  let s = stabNOI(p, 100, p.tier) * 12 / p.ask - capRate(p.type);
  if (p.deal === 'bargain') s += .03; if (p.deal === 'rare') s += .045; if (p.deal === 'over') s -= .02;
  if (rv.pref.includes(p.type)) s += .012;
  if (rv.style === 'cons' && p.cond < 50) s -= .02;
  if (rv.cities && rv.cities.includes(p.c)) s += .01;
  return s;
}
function rivalCanAfford(o, p) {
  const rv = RIVALS[o - 1];
  return p.ask * (rv.down + .015) <= G.cash[o] * .9 - ST.debt[o] * .06 && TYPES[p.type].stage <= rankOf(ST.nw[o]) + 1;
}
function rivalTake(o, p) {
  const rv = RIVALS[o - 1];
  const ml = maxLoan(p, p.ask, 'fixed30', o).amt;
  const loan = Math.min(ml, p.ask * (1 - rv.down));
  if (p.ask - loan + p.ask * .012 > G.cash[o]) return false;
  const big = p.ask >= 5e6 || p.deal === 'rare';
  transfer(p, o, p.ask, loan, 'fixed30');
  const txt = `bought ${TYPES[p.type].name} at ${addr(p)}, ${CITY[p.c].name} for ${fmt(p.ask || p.basis)}`;
  rivalMove(o, `bought ${TYPES[p.type].name} in ${CITY[p.c].name} for ${fmt(p.basis)}`, p);
  if (big && isUnlockedCity(p.c)) news(`${RIVALS[o - 1].firm} makes an aggressive acquisition: ${TYPES[p.type].name} in ${CITY[p.c].name} for ${fmt(p.basis)}.`, 'rival', p.c);
  return true;
}
function rivalSnipe(p) {
  const opts = RIVALS.map(r => r.id).filter(o => ST && rivalCities(o).includes(p.c) && rivalCanAfford(o, p) && rivalScore(o, p) > 0 && share(o, p.c) < .3);
  if (!opts.length) return;
  const o = opts[Math.floor(R() * opts.length)];
  const wasBargain = p.deal === 'bargain' || p.deal === 'rare';
  if (rivalTake(o, p) && wasBargain && isUnlockedCity(p.c) && R() < .4)
    news(`${RIVALS[o - 1].firm} snapped up a bargain ${TYPES[p.type].name} in ${CITY[p.c].name}.`, 'rival', p.c);
}
function rivalMonthly(o) {
  const rv = RIVALS[o - 1]; const rk = rankOf(ST.nw[o]); const cities = rivalCities(o);
  // speculate near announced projects
  for (const pr of (G.projects || [])) {
    if (projStatus(pr) !== 'building' || pr.boost <= 0 || !cities.includes(pr.c) || R() > (rv.style === 'aggr' || rv.style === 'dev' ? .3 : .15)) continue;
    const near = G.props.filter(q => q.c === pr.c && q.owner < 0 && !q.build && !q.landmark && q.merged == null && Math.hypot(q.x - pr.x, q.y - pr.y) <= pr.r);
    const q = near[Math.floor(R() * near.length)]; if (!q) continue;
    q.ask = Math.round(value(q) * (1.06 + R() * .08) / 1000) * 1000; q.deal = 'fair';
    if (rivalCanAfford(o, q) && rivalTake(o, q)) { if (isUnlockedCity(pr.c) && R() < .4) news(`🏃 ${rv.firm} is buying up blocks around the ${pr.name}.`, 'rival', pr.c); }
  }
  if (G.cash[o] > 0) G.cash[o] -= G.cash[o] * .03; // owner distributions
  const tries = rv.style === 'aggr' ? 2 : 1;
  for (let i = 0; i < tries; i++) {
    if (R() > rv.buyP) continue;
    let best = null, bs = -9;
    for (const p of G.props) {
      if (!p.forSale || p.owner >= 0 || !cities.includes(p.c) || (p.offMkt && p.listed < 20) || p.protect > p.listed) continue;
      if (!rivalCanAfford(o, p) || share(o, p.c) > .3) continue;
      const s = rivalScore(o, p) + R() * .012;
      if (s > bs) { bs = s; best = p; }
    }
    if (best && bs > .004) rivalTake(o, best);
  }
  // develop land
  if (rk >= 2 || rv.style === 'dev') {
    const active = G.props.filter(p => p.owner === o && p.build).length;
    const maxP = rv.style === 'dev' ? 3 : 1;
    if (active < maxP) {
      const land = G.props.find(p => p.owner === o && p.type === 'land' && !p.build);
      if (land && R() < .5) {
        const d = desOf(land);
        const opts = BUILDABLE.filter(t => TYPES[t].stage <= Math.max(rk, 2) && (!TYPES[t].minDes || d >= TYPES[t].minDes))
          .map(type => { const units = unitsFor(type, .4 + d * .4, land.c); const cost = units * TYPES[type].bpu * CITY[land.c].mult * .92 * G.cpi;
            return { type, units, cost, yoc: projectedValue(land, type, units) / (cost + landVal(land)) + (rv.pref.includes(type) ? .08 : 0) + R() * .06 }; })
          .filter(x => x.cost * .35 < G.cash[o] * .8).sort((a, b) => b.yoc - a.yoc);
        const pick = opts[0];
        if (pick && pick.yoc > 1.05) {
          const loanAmt = pick.cost * .65;
          G.cash[o] -= pick.cost - loanAmt;
          land.build = { type: pick.type, units: pick.units, cost: pick.cost, total: TYPES[pick.type].mo, m: 0 };
          land.loan = { bal: (land.loan ? land.loan.bal : 0) + loanAmt, rate: G.rate + spreadOf(o) + .75, kind: 'constr', io: true, term: TYPES[pick.type].mo, pmt: 0, armM: 0 };
          rivalMove(o, `broke ground on a ${TYPES[pick.type].name} in ${CITY[land.c].name}`, land);
        }
      }
    }
  }
  // renovate & refinance
  for (const p of G.props) {
    if (p.owner !== o || p.build || p.type === 'land') continue;
    if (!p.reno && p.cond < 45 && R() < .4) { const c = renoCost(p); if (G.cash[o] > c * 1.3) { G.cash[o] -= c; p.reno = { m: 3, up: false, cost: c }; } }
    if (!p.reno && p.tier < 1 && p.cond > 80 && rv.style === 'trophy' && R() < .05) { const c = upgradeCost(p); if (G.cash[o] > c * 2) { G.cash[o] -= c; p.reno = { m: 4, up: true, cost: c }; } }
    const v = p._v || value(p); const bal = p.loan ? p.loan.bal : 0;
    if (R() < (rv.style === 'aggr' ? .03 : .01) && bal / v < rv.ltv - .25) {
      const ml = maxLoan(p, v, 'fixed30', o, true).amt; const target = Math.min(ml, v * rv.ltv);
      if (target > bal * 1.1) { G.cash[o] += target - bal - target * .01; p.loan = makeLoan(target, 'fixed30', o); }
    }
  }
}
function rivalDistress(o) {
  if (G.cash[o] >= 0) { if (G.struggle[o] > 0) G.struggle[o]--; return; }
  const mine = G.props.filter(p => p.owner === o && !p.build && !inComplex(p)).sort((a, b) => ((b.loan ? b.loan.bal : 0) / b._v) - ((a.loan ? a.loan.bal : 0) / a._v));
  let sold = 0;
  while (G.cash[o] < 0 && mine.length) {
    const p = mine.shift(); const v = value(p) * .88;
    transfer(p, -1, v, 0); listProp(p, R() < .5 ? 'bargain' : 'fair'); sold++;
  }
  if (G.cash[o] < 0) G.cash[o] = 0; // creditors forgive the rest
  G.struggle[o] = 6;
  if (sold) { news(`${RIVALS[o - 1].firm} is in trouble — forced to dump ${sold} propert${sold > 1 ? 'ies' : 'y'} at fire-sale prices.`, 'rival'); rivalMove(o, `was forced to sell ${sold} properties to cover debts`, null); }
}

/* ============================================================
   EVENTS
   ============================================================ */
function playerProps(filter) { return G.props.filter(p => p.owner === 0 && !p.build && p.type !== 'land' && (!filter || filter(p))); }
const DAILY_EVENTS = [
  [6, () => { const ps = playerProps(p => ['office', 'retail', 'ind', 'mixed'].includes(TYPES[p.type].sector) && p.units > 1); if (!ps.length) return;
    const p = ps[Math.floor(R() * ps.length)]; p.occ = Math.max(.15, p.occ - .18 - R() * .15); news(`A major tenant unexpectedly left ${addr(p)} (${CITY[p.c].name}). Occupancy drops to ${pct(p.occ, 0)}.`, 'bad'); }],
  [7, () => { const ps = playerProps(); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const c = Math.round((p.units * 380 + 1200) * G.cpi * CITY[p.c].mult * (.5 + R())); G.cash[0] -= c; led('repairs', c); p.cond = Math.max(5, p.cond - 4);
    news(`Emergency repairs at ${addr(p)} — ${['burst pipes', 'boiler failure', 'roof collapse', 'elevator breakdown', 'electrical fire'][Math.floor(R() * 5)]}. Cost: ${fmt(c)}.`, 'bad'); }],
  [1, () => { const ps = G.props.filter(p => p.owner === 0 && !p.build); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const before = value(p); p.vm = (p.vm || 1) * 2; news(`REZONING WIN: the city upzoned ${addr(p)}. Its value doubled from ${fmt(before)} to ${fmt(value(p))}!`, 'gold'); career(`${addr(p)} doubled in value after a rezoning.`, 'gold'); }],
  [5, () => { const ps = playerProps(); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const c = Math.round(fin(p).rev * (.2 + R() * .3) + 2000); G.cash[0] += c; led('other', c);
    news(`${['A film crew rented', 'A pop-up event leased', 'A cell carrier put an antenna on', 'A billboard company leased the roof of'][Math.floor(R() * 4)]} ${addr(p)} — +${fmt(c)}.`, 'good'); }],
  [4, () => { const ps = playerProps(); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const c = Math.round(value(p) * (.003 + R() * .004)); G.cash[0] -= c; led('tax', c); news(`Special tax assessment on ${addr(p)}: ${fmt(c)}.`, 'bad'); }],
  [3, () => { const ps = playerProps(); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const c = Math.round(Math.min(value(p) * .02, 25000 + R() * 200000 * G.cpi)); G.cash[0] -= c; led('repairs', c); p.cond = Math.max(5, p.cond - 22); p.occ = Math.max(.1, p.occ - .25);
    news(`Fire at ${addr(p)}. Insurance covers most of it, but your deductible is ${fmt(c)} and units are offline.`, 'bad'); }],
  [3, () => { const ps = playerProps(); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    const c = Math.round(Math.min(value(p) * .05, (15000 + R() * 150000) * G.cpi)); G.cash[0] -= c; led('repairs', c); news(`Slip-and-fall lawsuit at ${addr(p)} settled for ${fmt(c)}.`, 'bad'); }],
  [4, () => { const ps = playerProps(p => !TYPES[p.type].nightly); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    p.occ = Math.min(.99, p.occ + .12); news(`A long-term anchor tenant signed at ${addr(p)}. Occupancy climbs to ${pct(p.occ, 0)}.`, 'good'); }],
  [2, () => { const ps = G.props.filter(p => p.owner === 0); if (!ps.length) return; const p = ps[Math.floor(R() * ps.length)];
    G.hood[p.c][p.hood] += .12; news(`${hoodName(p)} (${CITY[p.c].name}) is suddenly the hottest neighborhood in town — rents and values jump.`, 'good'); }],
];
function dailyEvents() {
  if (ST.cnt[0] > 0 && R() < Math.min(1 / 26, (ST.cnt[0] + 1) / 700)) {
    const tot = DAILY_EVENTS.reduce((s, e) => s + e[0], 0); let x = R() * tot;
    for (const e of DAILY_EVENTS) { x -= e[0]; if (x <= 0) { e[1](); break; } }
    computeStats();
  }
}
function monthlyEvents(fx) {
  const m = G.t % 12;
  // city-level events
  if (R() < .025) { const c = CITIES[Math.floor(R() * CITIES.length)]; G.ci[c.id] *= 1.06;
    const co = ['A Fortune 500 company', 'A major tech firm', 'A biotech giant', 'An automaker', 'A national bank'][Math.floor(R() * 5)];
    news(`${co} is moving its headquarters to ${c.name}. Demand for space jumps.`, isUnlockedCity(c.id) ? 'good' : 'info', c.id); }
  if (R() < .03) { const c = CITIES[Math.floor(R() * CITIES.length)]; const h = Math.floor(R() * 9); G.hood[c.id][h] += .15;
    news(`${c.hoods[h]} in ${c.name} becomes extremely desirable. Values in the area surge.`, 'info', c.id); }
  if (R() < .015) { const c = CITIES[Math.floor(R() * CITIES.length)]; const h = Math.floor(R() * 9); G.hood[c.id][h] -= .1;
    news(`A major employer closes in ${c.hoods[h]}, ${c.name}. The neighborhood takes a hit.`, 'info', c.id); }
  const disasters = [['mia', [7, 8, 9], .07, 'Hurricane'], ['chi', [0, 1], .05, 'Polar vortex bursts pipes across'], ['phx', [6], .08, 'Record heat wave fries A/C systems in'], ['bos', [1], .05, 'Nor\'easter batters'], ['la', null, .004, 'Earthquake shakes'], ['dal', [3, 4], .03, 'Hailstorm shreds roofs in']];
  for (const [id, months, pr, label] of disasters) {
    if ((months && !months.includes(m)) || R() > pr) continue;
    let hit = 0, cost = 0;
    for (const p of G.props) { if (p.c !== id || p.type === 'land' || p.build) continue; const dmg = 6 + R() * 14; p.cond = Math.max(4, p.cond - dmg);
      if (p.owner === 0) { const c = value(p) * .005; cost += c; hit++; } else if (p.owner > 0) G.cash[p.owner] -= value(p) * .005; }
    if (cost) { G.cash[0] -= cost; led('repairs', cost); }
    news(`${label} ${CITY[id].name}${label.startsWith('Hurricane') ? ' makes landfall in ' + CITY[id].name : ''}.${hit ? ` ${hit} of your properties damaged — deductibles ${fmt(cost)}.` : ''}`.replace(`Hurricane ${CITY[id].name} makes`, 'Hurricane makes'), hit ? 'bad' : 'info', id);
  }
  // rare acquisitions & development opportunities
  const unlocked = CITIES.filter(c => isUnlockedCity(c.id));
  if (R() < .04 + .03 * fx.analyst) {
    const c = unlocked[Math.floor(R() * unlocked.length)];
    const cap = Math.max(1.5e6, ST.nw[0] * 5);
    const pool = G.props.filter(p => p.c === c.id && p.owner < 0 && !p.forSale && !p.build && p.type !== 'land' && isUnlockedType(p.type) && p._v <= cap).sort((a, b) => b._v - a._v).slice(0, 25);
    const p = pool[Math.floor(R() * pool.length)];
    if (p) { listProp(p, 'rare'); news(`RARE ACQUISITION: ${TYPES[p.type].name} at ${addr(p)}, ${c.name} — listed at ${fmt(p.ask)}. Won't last.`, 'gold', c.id); }
  }
  if (G.rank >= 2 && R() < .025) {
    const c = unlocked[Math.floor(R() * unlocked.length)];
    const pool = G.props.filter(p => p.c === c.id && p.owner < 0 && !p.forSale && p.type === 'land').sort((a, b) => desOf(b) - desOf(a));
    const p = pool[0];
    if (p) { listProp(p, 'rare', .55 + R() * .15); news(`MAJOR DEVELOPMENT OPPORTUNITY: prime land in ${hoodName(p)}, ${c.name} at ${fmt(p.ask)}.`, 'gold', c.id); }
  }
  // agents bring off-market deals
  for (let i = 0; i < G.staff.agent; i++) {
    const c = unlocked[Math.floor(R() * unlocked.length)];
    const p = listOne(c.id); if (p) { p.ask = Math.round(value(p) * (.84 + R() * .12) / 1000) * 1000; p.deal = p.ask < value(p) * .9 ? 'bargain' : 'fair'; p.offMkt = true; p.ttl = 40; }
  }
  // purchase offers on your properties
  const mine = G.props.filter(p => p.owner === 0 && !p.build && p.merged == null && p.type !== 'stadium' && p.type !== 'parking');
  if (mine.length >= 2 && G.offers.length < 2 && R() < Math.min(.09, .03 + mine.length * .002)) {
    const p = mine[Math.floor(R() * mine.length)]; const v = value(p);
    const price = Math.round(v * (1.08 + R() * .24) / 1000) * 1000;
    const riv = RIVALS.filter(r => G.cash[r.id] > price * .3);
    const useRival = riv.length && R() < .6;
    const rv = useRival ? riv[Math.floor(R() * riv.length)] : null;
    G.offers.push({ pid: p.id, price, rival: rv ? rv.id : 0, from: rv ? rv.firm : OUTSIDE_BUYERS[Math.floor(R() * OUTSIDE_BUYERS.length)], d: G.day });
    BUS.emit({ type: 'offer' });
  }
}

/* ============================================================
   ACHIEVEMENTS & RANKS
   ============================================================ */
function achCtx() {
  const debt = ST.debt[0], nw = ST.nw[0];
  let maxShare = 0; for (const c of CITIES) maxShare = Math.max(maxShare, share(0, c.id));
  return { nw, cnt: ST.cnt[0], types: new Proxy(ST.types, { get: (t, k) => t[k] || 0 }), st: G.st, cities: ST.cities[0],
    staff: staffCount(), allRoles: Object.keys(ROLES).every(k => G.staff[k] > 0), debt, de: nw > 0 ? debt / nw : 0,
    place: ST.place, maxShare, gross: (G.led.pm.rent || 0) + (G.led.pm.hotel || 0), rank: G.rank };
}
function checkAch() {
  if (!ST) return;
  const nr = rankOf(ST.nw[0]);
  if (nr > G.rank) {
    const before = CITIES.filter(c => isUnlockedCity(c.id)).map(c => c.id);
    G.rank = nr; const r = RANKS[nr];
    career(`Promoted to ${r.n}.`, 'gold');
    const fresh = CITIES.filter(c => isUnlockedCity(c.id) && !before.includes(c.id));
    let pipe = 0;
    for (const c of fresh) { const n = 1 + (R() < .6 ? 1 : 0) + (R() < .3 ? 1 : 0); for (let i = 0; i < n; i++) spawnProject(c.id); pipe += n;
      const v = (VENUES[c.id] || []).length, m = (TILES[c.id] || []).filter(t => t.k === 'monument').length;
      news(`🔓 ${c.name} UNLOCKED — ${n} city project${n > 1 ? 's' : ''} now in the pipeline${v ? `, ${v} pro venue${v > 1 ? 's' : ''}` : ''}${m ? `, ${m} landmark${m > 1 ? 's' : ''}` : ''}. Get in early.`, 'gold', c.id); }
    PROJ_IDX = null;
    BUS.emit({ type: 'celebrate', title: r.n, text: 'Unlocked: ' + r.perk + (fresh.length ? ` · New markets: ${fresh.map(c => c.name).join(', ')} — ${pipe} projects just hit the rumor mill.` : ''), rank: nr });
  }
  const c = achCtx();
  for (const [id, name, desc, test] of ACH) {
    if (G.ach[id]) continue;
    let ok = false; try { ok = test(c); } catch (e) { ok = false; }
    if (ok) {
      G.ach[id] = G.day + 1;
      career(`Achievement: ${name} — ${desc}.`, 'ach');
      BUS.emit({ type: 'ach', name, desc, big: ['nw1m', 'nw10m', 'nw100m', 'nw1b', 'nw10b', 't_tower', 'c11', 'p100'].includes(id) });
    }
  }
}

/* ============================================================
   TIME
   ============================================================ */
function monthly() {
  G.t++;
  G.led.pm = G.led.m; G.led.m = {};
  if (G.t % 12 === 0) G.led.y = {};
  macro();
  const fx = staffFx();
  const payroll = payrollOf(); G.cash[0] -= payroll; led('payroll', payroll);
  for (const p of G.props) stepProp(p, fx);
  computeStats();
  for (const rv of RIVALS) rivalMonthly(rv.id);
  monthlyEvents(fx);
  // financing distress
  if (G.cash[0] < 0) {
    const odi = -G.cash[0] * (G.rate + 8) / 1200; G.cash[0] -= odi; led('int', odi); G.od++;
    if (G.od === 1) news(`Your account is overdrawn by ${fmt(-G.cash[0])}. The bank is charging ${(G.rate + 8).toFixed(1)}% and watching closely.`, 'bad');
    if (G.od >= 3) {
      const mine = G.props.filter(p => p.owner === 0 && !p.build && !isComplexLot(p)).sort((a, b) => ((b.loan ? b.loan.bal : 0) / value(b)) - ((a.loan ? a.loan.bal : 0) / value(a)));
      if (mine.length) {
        const p = mine[0]; const v = value(p) * .8; transfer(p, -1, v, 0); listProp(p, 'bargain');
        news(`FORECLOSURE: the bank seized ${addr(p)} and sold it for ${fmt(v)} to cover your overdraft.`, 'bad'); career(`Lost ${addr(p)} to foreclosure.`, 'bad'); G.od = 1;
      }
    }
  } else G.od = 0;
  computeStats();
  for (const rv of RIVALS) rivalDistress(rv.id);
  computeStats();
  if (ST.cnt[0] === 0 && G.cash[0] < 0 && G.od >= 3) { G.over = true; career('Went bankrupt.', 'bad'); BUS.emit({ type: 'over' }); }
  if ((G.led.pm.rent || 0) + (G.led.pm.hotel || 0) > 0) G.st.rentMonths++;
  if (G.t === (2008 - START_YEAR) * 12 + 8 && ST.cnt[0] >= 1) G.st.owned2008 = true;
  if (G.t === (2011 - START_YEAR) * 12 && G.st.owned2008 && ST.cnt[0] >= 5) G.st.survivor = true;
  for (let o = 0; o < NOWNERS; o++) G.hist[o].push(Math.round(ST.nw[o]));
  const pm = G.led.pm; const rev = (pm.rent || 0) + (pm.hotel || 0) + (pm.other || 0);
  const exp = (pm.opex || 0) + (pm.tax || 0) + (pm.int || 0) + (pm.payroll || 0) + (pm.repairs || 0);
  G.fcf.push(Math.round(rev - exp - (pm.prin || 0) + 0));
  if (G.fcf.length > 240) G.fcf.shift();
  snapshotMacro();
  if (typeof tickVenues === 'function') tickVenues();
  if (typeof tickTeams === 'function') tickTeams();
  tickProjects();
  for (const p of G.props) if (p.owner === 0) { (p.vh = p.vh || []).push(Math.round(value(p))); if (p.vh.length > 60) p.vh.shift(); }
  const lastF = G.fcf[G.fcf.length - 1];
  G.streak = ST.cnt[0] > 0 && lastF > 0 ? (G.streak || 0) + 1 : 0;
  if (G.streak && G.streak % 12 === 0) { const b = Math.round(Math.max(2500, lastF * (G.streak / 12)) / 100) * 100; G.cash[0] += b; led('other', b); news(`🔥 ${G.streak}-month positive cash flow streak! Tenant loyalty bonus: +${fmt(b)}.`, 'gold'); }
  BUS.emit({ type: 'rentday', rev: (G.led.pm.rent || 0) + (G.led.pm.hotel || 0), fcf: lastF });
  checkAch();
  tickQuests();
  if (G.t % 3 === 0) save();
}
function advanceDay() {
  if (!G || G.over) return;
  const m0 = curMonth();
  G.day++;
  if (G.daily) R = mulberry32((G.daily.seed + G.day * 7919) | 0); else if (R !== Math.random) R = Math.random;   // a daily deal runs the same market for everyone
  if (curMonth() !== m0) monthly();
  dailyMarket();
  dailyEvents();
  if (G.daily && !G.daily.done && G.t >= DAILY_MONTHS) dailyFinish();
}
function advanceDays(n) { for (let i = 0; i < n; i++) { advanceDay(); if (G.over) break; } computeStats(); BUS.emit({ type: 'change', map: true }); }
function advanceToNextMonth() { const m0 = curMonth(); let guard = 0; while (curMonth() === m0 && guard++ < 40) advanceDay(); computeStats(); BUS.emit({ type: 'change', map: true }); }
